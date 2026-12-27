-- Additive drafter staging; existing admin/approver/editor branches remain unchanged.
ALTER TABLE public.monthly_staff DROP CONSTRAINT monthly_staff_role_check;
ALTER TABLE public.monthly_staff ADD CONSTRAINT monthly_staff_role_check CHECK (role IN ('admin','approver','editor','drafter'));
CREATE OR REPLACE FUNCTION public.monthly_require_stager() RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO public, pg_temp AS $$
DECLARE a uuid:=auth.uid(); sr text:=public.monthly_staff_role();
BEGIN
 IF a IS NULL OR sr IS NULL OR sr NOT IN ('admin','drafter') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF sr='drafter' AND EXISTS(SELECT 1 FROM public.monthly_memberships WHERE user_id=a AND revoked_at IS NULL) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN a;
END $$;
REVOKE ALL ON FUNCTION public.monthly_require_stager() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.monthly_require_stager() TO authenticated, service_role;
CREATE UNIQUE INDEX monthly_one_monthly_report_per_period ON public.monthly_reports(client_id,period_start,period_end)
 WHERE kind='monthly' AND period_start>='2026-11-01 00:00:00+00'::timestamptz;
CREATE OR REPLACE FUNCTION public.monthly_admin_create_report(p_client uuid, p_start timestamp with time zone, p_end timestamp with time zone, p_label text, p_kind text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE a uuid:=public.monthly_require_stager(); rid uuid;
BEGIN
 IF p_end<=p_start OR p_kind NOT IN ('monthly','special') THEN RAISE EXCEPTION 'Invalid report'; END IF;
 IF public.monthly_staff_role()='drafter' AND (p_kind='monthly' AND p_start>='2026-11-01 00:00:00+00'::timestamptz AND EXISTS(SELECT 1 FROM public.monthly_clients WHERE id=p_client AND status='active' AND retired_at IS NULL)) IS NOT TRUE THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_kind='monthly' AND p_start>='2026-11-01 00:00:00+00'::timestamptz THEN
  -- Serialize only matching periods, without changing or relabelling existing rows.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_client::text||'|'||p_start::text||'|'||p_end::text,0));
  SELECT id INTO rid FROM public.monthly_reports WHERE client_id=p_client AND period_start=p_start AND period_end=p_end AND kind='monthly';
  IF rid IS NOT NULL THEN
   INSERT INTO public.monthly_audit_log(actor,action,target_table,target_id,client_id,detail) VALUES(a,'create_report_existing','monthly_reports',rid,p_client,jsonb_build_object('period_label',p_label));
   RETURN rid;
  END IF;
 END IF;
 INSERT INTO public.monthly_reports(client_id,period_start,period_end,period_label,kind) VALUES(p_client,p_start,p_end,p_label,p_kind)
 ON CONFLICT (client_id,period_start,period_end) WHERE kind='monthly' AND period_start>='2026-11-01 00:00:00+00'::timestamptz DO NOTHING RETURNING id INTO rid;
 IF rid IS NULL THEN
  SELECT id INTO rid FROM public.monthly_reports WHERE client_id=p_client AND period_start=p_start AND period_end=p_end AND kind='monthly';
  IF rid IS NULL THEN RAISE EXCEPTION 'Report conflict'; END IF;
  INSERT INTO public.monthly_audit_log(actor,action,target_table,target_id,client_id,detail) VALUES(a,'create_report_existing','monthly_reports',rid,p_client,jsonb_build_object('period_label',p_label));
  RETURN rid;
 END IF;
 INSERT INTO public.monthly_audit_log(actor,action,target_table,target_id,client_id,detail) VALUES(a,'create_report','monthly_reports',rid,p_client,jsonb_build_object('period_label',p_label));
 RETURN rid;
END $function$;
CREATE OR REPLACE FUNCTION public.monthly_admin_reserve_version(p_request uuid, p_report uuid)
 RETURNS TABLE(version integer, base_path text, state text, version_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE a uuid:=public.monthly_require_stager(); s public.monthly_staging; cid uuid; nv integer;
BEGIN
 SELECT * INTO s FROM public.monthly_staging x WHERE x.request_id=p_request;
 IF FOUND THEN
  IF s.report_id<>p_report OR s.created_by<>a THEN RAISE EXCEPTION 'Request id conflict' USING ERRCODE='42501'; END IF;
  RETURN QUERY SELECT s.version,s.base_path,s.state,s.version_id; RETURN;
 END IF;
 SELECT r.client_id INTO cid FROM public.monthly_reports r WHERE r.id=p_report FOR UPDATE;
 IF cid IS NULL THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
 SELECT GREATEST(COALESCE((SELECT max(v.version) FROM public.monthly_report_versions v WHERE v.report_id=p_report),0),COALESCE((SELECT max(x.version) FROM public.monthly_staging x WHERE x.report_id=p_report),0))+1 INTO nv;
 INSERT INTO public.monthly_staging(request_id,report_id,client_id,version,base_path,created_by)
  VALUES(p_request,p_report,cid,nv,'monthly/'||cid||'/'||p_report||'/v'||nv||'-'||p_request,a) RETURNING * INTO s;
 INSERT INTO public.monthly_audit_log(actor,action,target_table,target_id,client_id,detail) VALUES(a,'stage_reserved','monthly_reports',p_report,cid,jsonb_build_object('request_id',p_request,'version',nv));
 RETURN QUERY SELECT s.version,s.base_path,s.state,s.version_id;
END $function$;
CREATE OR REPLACE FUNCTION public.monthly_admin_commit_version(p_request uuid, p_dataset jsonb, p_sha text, p_detail jsonb, p_notes text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE a uuid:=public.monthly_require_stager(); s public.monthly_staging; vid uuid;
BEGIN
 SELECT * INTO s FROM public.monthly_staging x WHERE x.request_id=p_request FOR UPDATE;
 IF NOT FOUND OR s.created_by<>a THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF s.state='committed' THEN RETURN s.version_id; END IF;
 IF s.state<>'reserved' THEN RAISE EXCEPTION 'Staging not reserved'; END IF;
 INSERT INTO public.monthly_report_versions(report_id,version,state,dataset,dataset_sha256,html_path,pdf_path,created_by,notes)
  VALUES(s.report_id,s.version,'draft',p_dataset,p_sha,s.base_path||'/report.html',s.base_path||'/report.pdf',a,p_notes) RETURNING id INTO vid;
 UPDATE public.monthly_staging x SET state='committed',version_id=vid WHERE x.request_id=p_request;
 INSERT INTO public.monthly_audit_log(actor,action,target_table,target_id,client_id,detail) VALUES(a,'stage_version','monthly_report_versions',vid,s.client_id,COALESCE(p_detail,'{}'::jsonb)||jsonb_build_object('request_id',p_request,'version',s.version));
 RETURN vid;
END $function$;
CREATE OR REPLACE FUNCTION public.monthly_admin_fail_staging(p_request uuid, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE a uuid:=public.monthly_require_stager(); s public.monthly_staging;
BEGIN
 SELECT * INTO s FROM public.monthly_staging x WHERE x.request_id=p_request FOR UPDATE;
 IF NOT FOUND OR s.created_by<>a OR s.state<>'reserved' THEN RETURN; END IF;
 UPDATE public.monthly_staging x SET state='failed',failure=left(p_reason,200) WHERE x.request_id=p_request;
 INSERT INTO public.monthly_audit_log(actor,action,target_table,target_id,client_id,detail) VALUES(a,'stage_failed','monthly_reports',s.report_id,s.client_id,jsonb_build_object('request_id',p_request,'reason',left(p_reason,200)));
END $function$;
CREATE OR REPLACE FUNCTION public.monthly_admin_stage_acquire(p_request uuid, p_report uuid, p_sums jsonb, p_bytes jsonb, p_lease_seconds integer DEFAULT 120)
 RETURNS TABLE(version integer, base_path text, state text, version_id uuid, lease uuid, sums jsonb, bytes jsonb)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE a uuid:=public.monthly_require_stager(); s public.monthly_staging; cid uuid; nv integer; fp text; tok uuid:=gen_random_uuid();
BEGIN
 IF a IS NULL OR p_request IS NULL OR p_report IS NULL THEN RAISE EXCEPTION 'Invalid request' USING ERRCODE='22023'; END IF;
 IF public.monthly_stage_payload_ok(p_sums,p_bytes) IS NOT TRUE THEN RAISE EXCEPTION 'Invalid payload' USING ERRCODE='22023'; END IF;
 IF p_lease_seconds IS NULL OR NOT (p_lease_seconds BETWEEN 30 AND 600) THEN RAISE EXCEPTION 'Invalid lease' USING ERRCODE='22023'; END IF;
 fp:=public.monthly_stage_fingerprint(p_sums,p_bytes);
 IF fp IS NULL THEN RAISE EXCEPTION 'Invalid payload' USING ERRCODE='22023'; END IF;
 SELECT * INTO s FROM public.monthly_staging x WHERE x.request_id=p_request FOR UPDATE;
 IF FOUND THEN
  IF s.report_id IS DISTINCT FROM p_report OR s.created_by IS DISTINCT FROM a THEN RAISE EXCEPTION 'Request id conflict' USING ERRCODE='42501'; END IF;
  IF s.fingerprint IS DISTINCT FROM fp THEN RAISE EXCEPTION 'Payload mismatch' USING ERRCODE='22023'; END IF;
  IF s.state IS DISTINCT FROM 'reserved' THEN RETURN QUERY SELECT s.version,s.base_path,s.state,s.version_id,NULL::uuid,s.sums,s.bytes; RETURN; END IF;
  IF s.lease_token IS NOT NULL AND COALESCE(s.lease_expires_at>now(),true) THEN RAISE EXCEPTION 'Busy' USING ERRCODE='55P03'; END IF;
  UPDATE public.monthly_staging x SET lease_token=tok,lease_expires_at=now()+make_interval(secs=>p_lease_seconds),attempts=x.attempts+1 WHERE x.request_id=p_request RETURNING * INTO s;
  INSERT INTO public.monthly_audit_log(actor,action,target_table,target_id,client_id,detail) VALUES(a,'stage_lease','monthly_reports',s.report_id,s.client_id,jsonb_build_object('request_id',p_request,'attempt',s.attempts));
  RETURN QUERY SELECT s.version,s.base_path,s.state,s.version_id,tok,s.sums,s.bytes; RETURN;
 END IF;
 SELECT r.client_id INTO cid FROM public.monthly_reports r WHERE r.id=p_report FOR UPDATE;
 IF cid IS NULL THEN RAISE EXCEPTION 'Not found' USING ERRCODE='P0002'; END IF;
 SELECT GREATEST(COALESCE((SELECT max(v.version) FROM public.monthly_report_versions v WHERE v.report_id=p_report),0),COALESCE((SELECT max(x.version) FROM public.monthly_staging x WHERE x.report_id=p_report),0))+1 INTO nv;
 INSERT INTO public.monthly_staging(request_id,report_id,client_id,version,base_path,created_by,fingerprint,sums,bytes,lease_token,lease_expires_at,attempts)
  VALUES(p_request,p_report,cid,nv,'monthly/'||cid||'/'||p_report||'/v'||nv||'-'||p_request,a,fp,p_sums,p_bytes,tok,now()+make_interval(secs=>p_lease_seconds),1) RETURNING * INTO s;
 INSERT INTO public.monthly_audit_log(actor,action,target_table,target_id,client_id,detail) VALUES(a,'stage_reserved','monthly_reports',p_report,cid,jsonb_build_object('request_id',p_request,'version',nv,'sha256',p_sums,'bytes',p_bytes));
 RETURN QUERY SELECT s.version,s.base_path,s.state,s.version_id,tok,s.sums,s.bytes;
END $function$;
CREATE OR REPLACE FUNCTION public.monthly_admin_stage_release(p_request uuid, p_lease uuid, p_reason text, p_fatal boolean, p_orphans jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE a uuid:=public.monthly_require_stager(); s public.monthly_staging; fatal boolean:=COALESCE(p_fatal,true);
BEGIN
 IF a IS NULL OR p_request IS NULL OR p_lease IS NULL THEN RETURN false; END IF;
 SELECT * INTO s FROM public.monthly_staging x WHERE x.request_id=p_request FOR UPDATE;
 IF NOT FOUND OR (s.created_by=a AND s.state='reserved' AND s.lease_token IS NOT NULL AND s.lease_token=p_lease) IS NOT TRUE THEN RETURN false; END IF;
 UPDATE public.monthly_staging x SET lease_token=NULL,lease_expires_at=NULL,state=CASE WHEN fatal THEN 'failed' ELSE 'reserved' END,failure=left(COALESCE(p_reason,'unspecified'),200) WHERE x.request_id=p_request;
 INSERT INTO public.monthly_audit_log(actor,action,target_table,target_id,client_id,detail) VALUES(a,CASE WHEN fatal THEN 'stage_failed' ELSE 'stage_attempt_failed' END,'monthly_reports',s.report_id,s.client_id,jsonb_build_object('request_id',p_request,'reason',left(COALESCE(p_reason,'unspecified'),200),'orphan_candidates',COALESCE(p_orphans,'[]'::jsonb),'attempt',s.attempts));
 RETURN true;
END $function$;
CREATE OR REPLACE FUNCTION public.monthly_admin_stage_commit(p_request uuid, p_lease uuid, p_dataset jsonb, p_notes text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE a uuid:=public.monthly_require_stager(); s public.monthly_staging; vid uuid;
BEGIN
 IF a IS NULL OR p_request IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO s FROM public.monthly_staging x WHERE x.request_id=p_request FOR UPDATE;
 IF NOT FOUND OR s.created_by IS DISTINCT FROM a THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF s.state='committed' AND s.version_id IS NOT NULL THEN RETURN s.version_id; END IF;
 -- Positive form: commit only when every condition is definitely TRUE; any NULL fails closed.
 IF (s.state='reserved' AND p_lease IS NOT NULL AND s.lease_token IS NOT NULL AND s.lease_token=p_lease
     AND s.lease_expires_at IS NOT NULL AND s.lease_expires_at>now()) IS NOT TRUE THEN
  RAISE EXCEPTION 'Lease lost' USING ERRCODE='55P03'; END IF;
 INSERT INTO public.monthly_report_versions(report_id,version,state,dataset,dataset_sha256,html_path,pdf_path,created_by,notes)
  VALUES(s.report_id,s.version,'draft',p_dataset,s.sums->>'content',s.base_path||'/report.html',s.base_path||'/report.pdf',a,p_notes) RETURNING id INTO vid;
 UPDATE public.monthly_staging x SET state='committed',version_id=vid,lease_token=NULL,lease_expires_at=NULL WHERE x.request_id=p_request;
 INSERT INTO public.monthly_audit_log(actor,action,target_table,target_id,client_id,detail) VALUES(a,'stage_version','monthly_report_versions',vid,s.client_id,jsonb_build_object('request_id',p_request,'version',s.version,'sha256',s.sums,'bytes',s.bytes,'attempt',s.attempts));
 RETURN vid;
END $function$;
CREATE OR REPLACE FUNCTION public.monthly_assert_import_client(p_client uuid)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
 IF public.monthly_staff_role()='drafter' THEN
  PERFORM public.monthly_require_stager();
  IF NOT EXISTS(SELECT 1 FROM public.monthly_clients WHERE id=p_client AND status='active' AND retired_at IS NULL) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
  RETURN;
 END IF;
 PERFORM monthly_require_admin();
 IF NOT EXISTS(SELECT 1 FROM monthly_clients WHERE id=p_client AND slug ~ '^(test-|syn-)') THEN
  PERFORM monthly_require_real_admin();
 END IF;
END $function$;
CREATE OR REPLACE FUNCTION public.monthly_import_scope_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE sr text:=public.monthly_staff_role(); cid uuid;
BEGIN
 IF TG_TABLE_NAME='monthly_report_versions' AND TG_OP='UPDATE' THEN
  IF (NEW.report_id=OLD.report_id AND NEW.version=OLD.version
      AND NEW.dataset=OLD.dataset AND NEW.dataset_sha256=OLD.dataset_sha256
      AND NEW.html_path=OLD.html_path AND NEW.pdf_path=OLD.pdf_path
      AND NEW.created_by=OLD.created_by AND NEW.notes IS NOT DISTINCT FROM OLD.notes
      AND ((OLD.state='draft' AND NEW.state='approved' AND sr IN ('admin','approver'))
        OR (OLD.state='approved' AND NEW.state='published' AND sr='admin')
        OR (OLD.state='published' AND NEW.state='withdrawn' AND sr='admin'))) IS NOT TRUE THEN
   RAISE EXCEPTION 'Forbidden transition' USING ERRCODE='42501';
  END IF;
  SELECT client_id INTO cid FROM monthly_reports WHERE id=NEW.report_id;
  IF NOT EXISTS(SELECT 1 FROM monthly_clients WHERE id=cid AND slug ~ '^(test-|syn-)')
     AND NOT EXISTS(SELECT 1 FROM monthly_staff WHERE user_id=auth.uid() AND synthetic=false AND role IN ('admin','approver')) THEN
   RAISE EXCEPTION 'Real staff required' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
 END IF;
 IF sr='drafter' AND ((TG_OP='INSERT' AND TG_TABLE_NAME IN ('monthly_reports','monthly_report_versions')) OR (TG_TABLE_NAME='monthly_staging' AND TG_OP IN ('INSERT','UPDATE'))) THEN
  PERFORM public.monthly_require_stager();
  IF TG_TABLE_NAME='monthly_report_versions' THEN
   PERFORM public.monthly_assert_import_client((SELECT client_id FROM public.monthly_reports WHERE id=NEW.report_id));
   IF NEW.state IS DISTINCT FROM 'draft' THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
  ELSE
   PERFORM public.monthly_assert_import_client(NEW.client_id);
   IF TG_TABLE_NAME='monthly_staging' THEN
    IF NEW.created_by IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
   END IF;
   IF TG_TABLE_NAME='monthly_reports' THEN
    IF (NEW.kind='monthly' AND NEW.period_start>='2026-11-01 00:00:00+00'::timestamptz) IS NOT TRUE THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
   END IF;
  END IF;
  RETURN NEW;
 END IF;
 PERFORM monthly_require_admin();
 IF TG_TABLE_NAME='monthly_organizations' THEN
  IF NEW.name !~* '^(syn-|test-|synthetic)' THEN PERFORM monthly_require_real_admin(); END IF;
 ELSIF TG_TABLE_NAME='monthly_clients' THEN
  IF NEW.slug='rocklin-ca' THEN RAISE EXCEPTION 'Excluded location'; END IF;
  IF NEW.slug !~ '^(test-|syn-)' THEN PERFORM monthly_require_real_admin(); END IF;
 ELSIF TG_TABLE_NAME IN ('monthly_reports','monthly_staging') THEN PERFORM monthly_assert_import_client(NEW.client_id);
 ELSIF TG_TABLE_NAME='monthly_report_versions' THEN
  PERFORM monthly_assert_import_client((SELECT client_id FROM monthly_reports WHERE id=NEW.report_id));
 END IF;
 RETURN NEW;
END $function$;
CREATE OR REPLACE FUNCTION public.monthly_can_client(cid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ SELECT (monthly_staff_role() IN ('admin','approver','editor') OR (monthly_staff_role()='drafter' AND NOT EXISTS(SELECT 1 FROM public.monthly_memberships WHERE user_id=auth.uid() AND revoked_at IS NULL))) AND EXISTS(SELECT 1 FROM monthly_clients WHERE id=cid AND retired_at IS NULL) $function$;
CREATE OR REPLACE FUNCTION public.monthly_can_version(vid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ SELECT (monthly_staff_role() IN ('admin','approver','editor') OR (monthly_staff_role()='drafter' AND NOT EXISTS(SELECT 1 FROM public.monthly_memberships WHERE user_id=auth.uid() AND revoked_at IS NULL))) AND EXISTS(SELECT 1 FROM monthly_report_versions v JOIN monthly_reports r ON r.id=v.report_id JOIN monthly_clients c ON c.id=r.client_id WHERE v.id=vid AND c.retired_at IS NULL) $function$;
CREATE OR REPLACE FUNCTION public.monthly_stage_payload_ok(p_sums jsonb, p_bytes jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
 SELECT COALESCE(
  jsonb_typeof(p_sums)='object' AND jsonb_typeof(p_bytes)='object'
  AND (SELECT bool_and(COALESCE(jsonb_typeof(p_sums->k)='string' AND (p_sums->>k) ~ '^[0-9a-f]{64}$',false)
        AND COALESCE(jsonb_typeof(p_bytes->k)='number' AND (p_bytes->>k) ~ '^[1-9][0-9]{0,8}$'
          AND (p_bytes->>k)::bigint <= CASE k WHEN 'html' THEN 30000000 WHEN 'pdf' THEN 30000000 ELSE 5000000 END,false))
       FROM unnest(ARRAY['html','pdf','content']) k),false) $function$;
