// Disposable SQL simulation only: synthetic rows and auth.uid stub never reach Cloud.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { test, expect, beforeAll, afterAll } from 'bun:test';
const db = new PGlite();
const A='11111111-1111-4111-8111-111111111111', D='22222222-2222-4222-8222-222222222222', P='33333333-3333-4333-8333-333333333333', E='44444444-4444-4444-8444-444444444444';
const q=async(sql:string,args:unknown[]=[]) => (await db.query<any>(sql,args)).rows;
const who=(id:string)=>q("select set_config('unit.uid',$1,false)",[id]);
let client='', report='', version='';
const sums={html:'a'.repeat(64),pdf:'b'.repeat(64),content:'c'.repeat(64)};
const bytes={html:30_000_000,pdf:20,content:5};
const create=(kind='monthly',start='2026-11-01T00:00:00Z')=>q("select monthly_admin_create_report($1,$2,'2026-11-30T00:00:00Z','Synthetic November',$3) id",[client,start,kind]);
beforeAll(async()=>{
 await db.exec("create role anon;create role authenticated;create role service_role;create schema auth;create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('unit.uid',true),'')::uuid$$;create table auth.users(id uuid,email text,banned_until timestamptz);create schema storage;create table storage.objects(bucket_id text);alter table storage.objects enable row level security;");
 for(const f of readdirSync('drizzle/migrations').filter(x=>x.endsWith('.sql')).sort()) await db.exec(readFileSync('drizzle/migrations/'+f,'utf8').replaceAll('--> statement-breakpoint',''));
 if (!readdirSync('drizzle/migrations').some(x=>x.includes('monthly_drafter_role'))) await db.exec(readFileSync('supabase/monthly-drafter.sql','utf8'));
 await q("insert into monthly_staff(user_id,role) values($1,'admin'),($2,'drafter'),($3,'approver'),($4,'editor')",[A,D,P,E]);
 await who(A);
 const org=(await q("select monthly_admin_create_org('Synthetic drafter') id"))[0].id;
 client=(await q("select monthly_admin_create_client($1,'syn-drafter','Synthetic Drafter',null) id",[org]))[0].id;
 await who(D);
 report=(await create())[0].id;
});
afterAll(()=>db.close());
test('drafter creates November monthly report idempotently',async()=>{
 await who(D); expect((await create())[0].id).toBe(report);
 expect((await q('select count(*)::int n from monthly_reports where id=$1',[report]))[0].n).toBe(1);
});
test('drafter rejects special reports',async()=>{await who(D);await expect(create('special')).rejects.toThrow('Forbidden');});
test('drafter rejects pre-November reports',async()=>{await who(D);await expect(create('monthly','2026-10-31T00:00:00Z')).rejects.toThrow('Forbidden');});
test('drafter stages only a draft with lease, 30MB payload acceptance and audit',async()=>{
 await who(D);const req=crypto.randomUUID();const s=(await q('select * from monthly_admin_stage_acquire($1,$2,$3,$4,600)',[req,report,JSON.stringify(sums),JSON.stringify(bytes)]))[0];
 expect(s.lease).toBeTruthy();version=(await q("select monthly_admin_stage_commit($1,$2,'{}',null) id",[req,s.lease]))[0].id;
 expect((await q('select state from monthly_report_versions where id=$1',[version]))[0].state).toBe('draft');
 expect((await q("select count(*)::int n from monthly_audit_log where actor=$1 and action='stage_version' and target_id=$2",[D,version]))[0].n).toBe(1);
});
test('drafter cannot transition, grant, revoke, create org/client, provision or manage codes',async()=>{
 await who(D);
 for(const [sql,args] of [
 ["select monthly_transition($1,'approved')",[version]],
 ["select monthly_grant($1,$2,'client_viewer','Synthetic test')",[D,client]],
 ["select monthly_revoke($1)",[crypto.randomUUID()]],
 ["select monthly_admin_create_org('Synthetic forbidden')",[]],
 ["select monthly_admin_create_client($1,'syn-forbidden','Synthetic',null)",[crypto.randomUUID()]],
 ["select monthly_admin_provision_begin($1,'synthetic@example.invalid')",[crypto.randomUUID()]],
 ["select monthly_code_manage('create_synthetic')",[]]
 ] as [string,unknown[]][]) await expect(q(sql,args)).rejects.toThrow('Forbidden');
});
test('drafter can read rows via RLS, but direct writes are denied',async()=>{
 await who(D);await db.exec('set role authenticated');
 try{
  expect((await q('select id from monthly_clients where id=$1',[client]))).toHaveLength(1);
  expect((await q('select id from monthly_reports where id=$1',[report]))).toHaveLength(1);
  expect((await q('select id from monthly_report_versions where id=$1',[version]))).toHaveLength(1);
  await expect(q("insert into monthly_reports(client_id,period_start,period_end,period_label,kind) values($1,'2026-12-01','2026-12-31','Synthetic','monthly')",[client])).rejects.toThrow();
 }finally{await db.exec('reset role');}
});
test('active membership disqualifies drafter staging and reads',async()=>{
 await who(A);await q("select monthly_grant($1,$2,'client_viewer','Synthetic test')",[D,client]);await who(D);
 await expect(q('select monthly_require_stager()')).rejects.toThrow('Forbidden');
 expect((await q('select monthly_can_client($1) allowed',[client]))[0].allowed).toBe(false);
 await db.exec('update monthly_memberships set revoked_at=now()');
});
test('revoked drafter fails closed',async()=>{
 await q('update monthly_staff set revoked_at=now() where user_id=$1',[D]);await who(D);
 await expect(q('select monthly_require_stager()')).rejects.toThrow('Forbidden');
 await q('update monthly_staff set revoked_at=null where user_id=$1',[D]);
});
test('admin retains special and historical creation; approver/editor cannot stage',async()=>{
 await who(A);expect((await create('special','2026-10-05T00:00:00Z'))[0].id).toBeTruthy();
 for(const id of [P,E]){await who(id);await expect(create()).rejects.toThrow('Forbidden');}
});
test('approver approves; editor cannot approve; approver cannot publish',async()=>{
 await who(E);await expect(q("select monthly_transition($1,'approved')",[version])).rejects.toThrow('Forbidden');
 await who(P);await q("select monthly_transition($1,'approved')",[version]);
 await expect(q("select monthly_transition($1,'published')",[version])).rejects.toThrow();
});
test('anonymous cannot stage and former owner JWT cannot read drafts',async()=>{
 await who('');await expect(create()).rejects.toThrow('Forbidden');
 await who('55555555-5555-4555-8555-555555555555');
 expect((await q('select coalesce(monthly_can_version($1),false) allowed',[version]))[0].allowed).toBe(false);
});
test('unique November index rejects a raw duplicate',async()=>{
 await who(A);await expect(q("insert into monthly_reports(client_id,period_start,period_end,period_label,kind) values($1,'2026-11-01','2026-11-30','Duplicate','monthly')",[client])).rejects.toThrow('monthly_one_monthly_report_per_period');
});
test('rollback fails safely even for retained revoked drafter rows',async()=>{
 await who(A);await q('update monthly_staff set revoked_at=now() where user_id=$1',[D]);
 await expect(db.exec(readFileSync('supabase/rollback/20261209_monthly_drafter.down.sql','utf8'))).rejects.toThrow('Rollback blocked');
});
test('exact rollback keeps every synthetic report and version after separately authorized local reclassification',async()=>{
 // Local fixture-only reclassification, never a live user or a suggested Auth bypass.
 await q("update monthly_staff set role='editor' where user_id=$1",[D]);
 const counts=await q('select (select count(*) from monthly_reports)::int reports,(select count(*) from monthly_report_versions)::int versions');
 await db.exec(readFileSync('supabase/rollback/20261209_monthly_drafter.down.sql','utf8'));
 expect(await q('select (select count(*) from monthly_reports)::int reports,(select count(*) from monthly_report_versions)::int versions')).toEqual(counts);
 expect((await q("select to_regprocedure('public.monthly_require_stager()') fn"))[0].fn).toBeNull();
 await who(E);await expect(create()).rejects.toThrow('Forbidden');
});
