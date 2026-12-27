import { monthlyClient } from '@/monthly/client';
import type { Database } from '@/integrations/supabase/types';
export const PACKAGES=['Anchor','Riley Alert','Builder','Booster','Dominator'] as const;
export const STAGES=['New Lead','Audit Sent','Call Booked','Proposal Sent','Verbal Yes','Won','Lost'] as const;
type Tables=Database['public']['Tables'];
export type Prospect=Tables['os_prospects']['Row'];
export type Activity=Tables['os_activity_events']['Row'];
export type Revenue=Tables['os_revenue_snapshots']['Row'];
export type SyncRun=Tables['os_sync_runs']['Row'];
export type Client=Pick<Tables['monthly_clients']['Row'],'id'|'slug'|'display_name'|'package'|'status'>;
export type OSData={prospects:Prospect[];activity:Activity[];revenue:Revenue[];sync:SyncRun[];clients:Client[];reports:{id:string;client_id:string}[]};
// A short page is not an end marker: project response caps may be lower than the requested range.
async function readPages<T>(make:(offset:number)=>PromiseLike<{data:unknown[]|null;error:unknown}>):Promise<T[]> {
 const rows:T[]=[];let offset=0;
 for(;;){const {data,error}=await make(offset);if(error)throw Error('Unable to load operations data.');if(!data?.length)return rows;rows.push(...data as T[]);offset+=data.length;}
}
export async function loadOSData():Promise<OSData> {
 const [prospects,activity,revenue,sync,clients,reports]=await Promise.all([
  readPages<Prospect>(o=>monthlyClient.from('os_prospects').select('*').order('id').range(o,o+499)),
  readPages<Activity>(o=>monthlyClient.from('os_activity_events').select('*').order('occurred_at',{ascending:false}).order('id').range(o,o+499)),
  readPages<Revenue>(o=>monthlyClient.from('os_revenue_snapshots').select('*').order('snapshot_date',{ascending:false}).order('id').range(o,o+499)),
  readPages<SyncRun>(o=>monthlyClient.from('os_sync_runs').select('*').order('started_at',{ascending:false}).order('id').range(o,o+499)),
  readPages<Client>(o=>monthlyClient.from('monthly_clients').select('id,slug,display_name,package,status').order('id').range(o,o+499)),
  readPages<{id:string;client_id:string}>(o=>monthlyClient.from('monthly_reports').select('id,client_id').order('id').range(o,o+499)),
 ]);
 return {prospects,activity,revenue,sync,clients,reports};
}
export function centralDay(value:string|Date):string {
 return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
}
export function centralTime(value:string):string {
 return new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(value));
}
export function greeting(now=new Date()):string {
 const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'numeric',hourCycle:'h23'}).format(now));
 return hour<12?'Good morning, Bill':hour<18?'Good afternoon, Bill':'Good evening, Bill';
}
export function openProspects(rows:Prospect[]):Prospect[]{return rows.filter(r=>r.stage!=='Won'&&r.stage!=='Lost');}
export function checkinsDue(events:Activity[],now=new Date()):number {
 return events.filter(e=>{
  if(!['riley_gbp_followups','riley_gbp_posts'].includes(e.source)||!['due','pending'].includes((e.status??'').toLowerCase()))return false;
  const due=(e.detail as {due_at?:string})?.due_at;
  return !due||(!Number.isNaN(Date.parse(due))&&Date.parse(due)<=now.getTime());
 }).length;
}
export type Health='ok'|'stale'|'error'|'never';
export function syncHealth(run:SyncRun|undefined,source:string,now=Date.now()):Health {
 if(!run)return 'never';if(run.status==='error')return 'error';
 const hours=/stripe|prospect/i.test(source)?26:2;
 const completed=Date.parse(run.finished_at??run.started_at);
 return run.status==='ok'&&completed<=now&&now-completed<=hours*3600000?'ok':'stale';
}
export function latestRuns(rows:SyncRun[]):Map<string,SyncRun>{
 const latest=new Map<string,SyncRun>();
 for(const r of rows){const previous=latest.get(r.source);if(!previous||r.started_at>previous.started_at||(r.started_at===previous.started_at&&r.created_at>previous.created_at))latest.set(r.source,r);}
 return latest;
}
export function latestRevenue(rows:Revenue[]):Revenue[]{
 const latest=new Map<string,Revenue>();
 for(const r of rows)if(!latest.has(r.stripe_customer_id)||r.snapshot_date>latest.get(r.stripe_customer_id)!.snapshot_date)latest.set(r.stripe_customer_id,r);
 return [...latest.values()];
}
export function activitySeries(events:Activity[],now=new Date()) {
 const types=[...new Set(events.map(e=>e.event_type))].sort();
 const days=new Map<string,Record<string,string|number>>();
 for(let i=29;i>=0;i--){const day=centralDay(new Date(now.getTime()-i*86400000));days.set(day,{day,...Object.fromEntries(types.map(t=>[t,0]))});}
 for(const e of events){const r=days.get(centralDay(e.occurred_at));if(r)r[e.event_type]=Number(r[e.event_type]??0)+1;}
 return {types,rows:[...days.values()]};
}

export function gbpPostsLast7Days(events:Activity[],now=Date.now()):number {return events.filter(e=>{const time=Date.parse(e.occurred_at);return time>=now-7*86400000&&time<=now&&/^gbp_.*post$/.test(e.event_type);}).length;}
