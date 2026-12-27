// Isolated synthetic PostgreSQL tests only; no Cloud credentials or identities.
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {beforeAll,afterAll,test,expect} from 'bun:test';
const db=new PGlite();
const tables=['os_prospects','os_activity_events','os_daily_metrics','os_revenue_snapshots','os_sync_runs'];
beforeAll(async()=>{
 await db.exec("create role anon;create role authenticated;create role service_role;create function public.monthly_staff_role() returns text language sql stable as $$select nullif(current_setting('unit.role',true),'')$$;");
 await db.exec(readFileSync('drizzle/migrations/0013_bluepipe_ai_os.sql','utf8'));
 await db.exec("insert into os_prospects(source_key,franchise_business) values('unit','Synthetic');insert into os_activity_events(source_key,source,event_type,occurred_at) values('unit','unit','unit',now());insert into os_daily_metrics(metric_date,metric_key,value) values('2026-12-26','unit',1);insert into os_revenue_snapshots(snapshot_date,mrr) values('2026-12-26',100);insert into os_sync_runs(source,status) values('unit','ok');");
});
afterAll(()=>db.close());
for(const table of tables){
 test(`${table}: anon has no read permission`,async()=>{await db.exec('set role anon');try{await expect(db.query(`select * from ${table}`)).rejects.toThrow('permission denied');}finally{await db.exec('reset role');}});
 test(`${table}: active admin sees synthetic rows`,async()=>{await db.query("select set_config('unit.role','admin',false)");await db.exec('set role authenticated');try{expect((await db.query(`select * from ${table}`)).rows).toHaveLength(1);}finally{await db.exec('reset role');}});
 for(const role of ['approver','editor','drafter',''])test(`${table}: ${role||'revoked/owner'} denied by RLS`,async()=>{await db.query("select set_config('unit.role',$1,false)",[role]);await db.exec('set role authenticated');try{expect((await db.query(`select * from ${table}`)).rows).toHaveLength(0);}finally{await db.exec('reset role');}});
 test(`${table}: admin cannot insert, update or delete directly`,async()=>{await db.query("select set_config('unit.role','admin',false)");await db.exec('set role authenticated');try{await expect(db.query(`insert into ${table} default values`)).rejects.toThrow('permission denied');await expect(db.query(`update ${table} set updated_at=now()`)).rejects.toThrow('permission denied');await expect(db.query(`delete from ${table}`)).rejects.toThrow('permission denied');}finally{await db.exec('reset role');}});
}
test('rollback drops only OS tables and retains unrelated data',async()=>{await db.exec('create table monthly_preservation_unit(value text);insert into monthly_preservation_unit values (\'retain\');');await db.exec(readFileSync('supabase/rollback/20261226_bluepipe_ai_os.down.sql','utf8'));expect((await db.query('select * from monthly_preservation_unit')).rows).toEqual([{value:'retain'}]);});
