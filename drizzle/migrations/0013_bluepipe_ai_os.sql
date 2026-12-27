CREATE TABLE public.os_prospects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 source_key text UNIQUE NOT NULL, franchise_business text NOT NULL, owner_name text, city_state text, email text, phone text,
 target_package text CHECK (target_package IS NULL OR target_package IN ('Anchor','Riley Alert','Builder','Booster','Dominator')),
 est_monthly_mrr numeric(12,2), stage text CHECK (stage IS NULL OR stage IN ('New Lead','Audit Sent','Call Booked','Proposal Sent','Verbal Yes','Won','Lost')),
 source text, next_action text, next_follow_up_date date, last_touch_date date, notes text, sheet_row integer, synced_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.os_activity_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 source_key text UNIQUE NOT NULL, source text NOT NULL, event_type text NOT NULL, location_id text, franchise_location text,
 title text, status text, detail jsonb NOT NULL DEFAULT '{}', link_url text, occurred_at timestamptz NOT NULL, synced_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX os_activity_occurred ON public.os_activity_events (occurred_at DESC);
CREATE INDEX os_activity_type_occurred ON public.os_activity_events (event_type, occurred_at DESC);
CREATE TABLE public.os_daily_metrics (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 metric_date date NOT NULL, metric_key text NOT NULL, location_id text NOT NULL DEFAULT '', value numeric NOT NULL,
 detail jsonb NOT NULL DEFAULT '{}', synced_at timestamptz NOT NULL DEFAULT now(), UNIQUE(metric_date,metric_key,location_id)
);
CREATE TABLE public.os_revenue_snapshots (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 snapshot_date date NOT NULL, stripe_customer_id text NOT NULL DEFAULT '', client_slug text, customer_name text,
 package text CHECK (package IS NULL OR package IN ('Anchor','Riley Alert','Builder','Booster','Dominator')),
 mrr numeric(12,2) NOT NULL DEFAULT 0, currency text NOT NULL DEFAULT 'usd', subscription_status text, active_subscriptions integer,
 past_due boolean NOT NULL DEFAULT false, detail jsonb NOT NULL DEFAULT '{}', synced_at timestamptz NOT NULL DEFAULT now(), UNIQUE(snapshot_date,stripe_customer_id)
);
CREATE INDEX os_revenue_date ON public.os_revenue_snapshots(snapshot_date DESC);
CREATE TABLE public.os_sync_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 source text NOT NULL, started_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz,
 status text NOT NULL CHECK (status IN ('running','ok','error')), rows_received integer NOT NULL DEFAULT 0, rows_upserted integer NOT NULL DEFAULT 0,
 error text, detail jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX os_sync_source_started ON public.os_sync_runs(source,started_at DESC);
REVOKE ALL ON public.os_prospects, public.os_activity_events, public.os_daily_metrics, public.os_revenue_snapshots, public.os_sync_runs FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.os_prospects, public.os_activity_events, public.os_daily_metrics, public.os_revenue_snapshots, public.os_sync_runs TO authenticated;
GRANT ALL ON public.os_prospects, public.os_activity_events, public.os_daily_metrics, public.os_revenue_snapshots, public.os_sync_runs TO service_role;
ALTER TABLE public.os_prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.os_activity_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.os_daily_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.os_revenue_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.os_sync_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY os_prospects_admin_read ON public.os_prospects FOR SELECT TO authenticated USING ((SELECT public.monthly_staff_role())='admin');
CREATE POLICY os_activity_admin_read ON public.os_activity_events FOR SELECT TO authenticated USING ((SELECT public.monthly_staff_role())='admin');
CREATE POLICY os_metrics_admin_read ON public.os_daily_metrics FOR SELECT TO authenticated USING ((SELECT public.monthly_staff_role())='admin');
CREATE POLICY os_revenue_admin_read ON public.os_revenue_snapshots FOR SELECT TO authenticated USING ((SELECT public.monthly_staff_role())='admin');
CREATE POLICY os_sync_admin_read ON public.os_sync_runs FOR SELECT TO authenticated USING ((SELECT public.monthly_staff_role())='admin');