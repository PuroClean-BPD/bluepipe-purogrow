import { z } from 'npm:zod@3';
import { boundedJson } from '../_shared/bounded-json.ts';
export const PACKAGES = ['Anchor','Riley Alert','Builder','Booster','Dominator'] as const;
export const STAGES = ['New Lead','Audit Sent','Call Booked','Proposal Sent','Verbal Yes','Won','Lost'] as const;
export const BODY_LIMIT = 2_000_000;
const text = z.string().max(2000).nullable().optional();
const key = z.string().trim().min(1).max(200);
const timestamp = z.string().datetime({offset:true});
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v);
const nullableDay = day.nullable().optional();
const detail = z.record(z.unknown()).default({});
const numeric = z.number().finite();
const currencyMoney = numeric.min(-9_999_999_999.99).max(9_999_999_999.99);
const rowSchemas = {
 prospects: z.object({source_key:key,franchise_business:key,owner_name:text,city_state:text,email:z.string().email().max(320).nullable().optional(),phone:text,target_package:z.enum(PACKAGES).nullable().optional(),est_monthly_mrr:currencyMoney.nullable().optional(),stage:z.enum(STAGES).nullable().optional(),source:text,next_action:text,next_follow_up_date:nullableDay,last_touch_date:nullableDay,notes:text,sheet_row:z.number().int().positive().nullable().optional()}).strict(),
 activity: z.object({source_key:key,source:key,event_type:key,location_id:text,franchise_location:text,title:text,status:text,detail,link_url:z.string().url().max(2000).refine(v=>/^https?:\/\//i.test(v)).nullable().optional(),occurred_at:timestamp}).strict(),
 daily_metrics: z.object({metric_date:day,metric_key:key,location_id:z.string().max(200).default(''),value:numeric,detail}).strict(),
 revenue: z.object({snapshot_date:day,stripe_customer_id:z.string().max(200).default(''),client_slug:text,customer_name:text,package:z.enum(PACKAGES).nullable().optional(),mrr:currencyMoney.default(0),currency:z.string().regex(/^[a-z]{3}$/).default('usd'),subscription_status:text,active_subscriptions:z.number().int().nonnegative().nullable().optional(),past_due:z.boolean().default(false),detail}).strict(),
};
export type Kind = keyof typeof rowSchemas;
export const targets: Record<Kind,{table:string;conflict:string}> = {
 prospects:{table:'os_prospects',conflict:'source_key'},activity:{table:'os_activity_events',conflict:'source_key'},daily_metrics:{table:'os_daily_metrics',conflict:'metric_date,metric_key,location_id'},revenue:{table:'os_revenue_snapshots',conflict:'snapshot_date,stripe_customer_id'},
};
const envelope = z.object({source:z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_ -]{0,119}$/),kind:z.enum(['prospects','activity','daily_metrics','revenue']),rows:z.array(z.unknown()).max(1000).optional(),finalize:z.boolean().optional(),run:z.object({started_at:timestamp,status:z.enum(['ok','error']),error:z.string().max(2000).nullable().optional()}).strict()}).strict();
export type Batch = {source:string;kind:Kind;rows:Record<string,unknown>[];run:{started_at:string;status:'ok'|'error';error?:string|null};finalize?:boolean};
export class InvalidBatch extends Error {}
export function validateBatch(raw:unknown):Batch {
 const e=envelope.safeParse(raw);
 if(!e.success) throw new InvalidBatch('Invalid request: source, kind, run, or batch size');
 if(!e.data.rows && !e.data.finalize)throw new InvalidBatch('rows is required unless finalize is true');
 const rows=(e.data.rows??[]).map((row,i)=>{
  const parsed=rowSchemas[e.data.kind].safeParse(row);
  if(!parsed.success)throw new InvalidBatch(`Invalid row ${i+1}: ${[...new Set(parsed.error.issues.map(x=>x.path.join('.')||'row'))].join(', ')}`);
  return parsed.data as Record<string,unknown>;
 });
 const keys=rows.map(row=>targets[e.data.kind].conflict.split(',').map(k=>String(row[k])).join('\u001f'));
 if(new Set(keys).size!==keys.length)throw new InvalidBatch('Duplicate conflict keys in batch');
 if(e.data.run.status==='error'&&rows.length)throw new InvalidBatch('Failed runs must finalize with no rows');
 return {...e.data,rows};
}
export async function secretMatches(a:string,b:string):Promise<boolean> {
 const enc=new TextEncoder();
 const [ah,bh]=await Promise.all([crypto.subtle.digest('SHA-256',enc.encode(a)),crypto.subtle.digest('SHA-256',enc.encode(b))]);
 const x=new Uint8Array(ah),y=new Uint8Array(bh);let different=0;
 for(let i=0;i<32;i++)different|=x[i]^y[i];
 return different===0;
}
export interface Store {start(row:Record<string,unknown>):Promise<string>;upsert(table:string,rows:Record<string,unknown>[],conflict:string):Promise<void>;finish(id:string,row:Record<string,unknown>):Promise<void>}
export function makeHandler(deps:{secret:()=>string|undefined;store:()=>Store;cors:Record<string,string>;now?:()=>string}) {
 const now=deps.now??(()=>new Date().toISOString());
 const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers:{...deps.cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
 return async(req:Request):Promise<Response>=>{
  if(req.method==='OPTIONS')return new Response('ok',{status:200,headers:deps.cors});
  if(req.method!=='POST')return reply(405,{ok:false,error:'Method not allowed'});
  const secret=deps.secret();if(!secret)return reply(503,{ok:false,error:'Ingestion is not configured'});
  const supplied=req.headers.get('x-os-ingest-secret');
  if(!supplied||!(await secretMatches(supplied,secret)))return reply(401,{ok:false,error:'Unauthorized'});
  let raw:unknown,batch:Batch|undefined,validation:string|undefined;
  try{raw=await boundedJson(req,BODY_LIMIT);batch=validateBatch(raw);}catch(e){validation=e instanceof InvalidBatch?e.message:'Invalid JSON or body exceeds 2,000,000 bytes';}
  // Only authenticated ingestion calls may create run records; rejected public callers cannot write.
  let store:Store,id:string;
  try{
   store=deps.store();
   id=await store.start({source:batch?.source??'os-ingest',started_at:batch?.run.started_at??now(),status:'running',rows_received:batch?.rows.length??(Array.isArray((raw as {rows?:unknown})?.rows)?(raw as {rows:unknown[]}).rows.length:0),rows_upserted:0,detail:{kind:batch?.kind??null}});
  }catch{return reply(503,{ok:false,error:'Sync tracking unavailable'});}
  if(validation){
   try{await store.finish(id,{status:'error',finished_at:now(),updated_at:now(),error:validation});}catch{return reply(503,{ok:false,error:'Sync tracking unavailable',sync_run_id:id});}
   return reply(400,{ok:false,error:validation,sync_run_id:id});
  }
  const b=batch!;
  if(b.run.status==='error'){
   // Workflow-supplied error strings can include PII or credentials: never persist them.
   try{await store.finish(id,{status:'error',finished_at:now(),updated_at:now(),error:'Workflow reported a failed sync',rows_upserted:0});}catch{return reply(503,{ok:false,error:'Sync tracking unavailable',sync_run_id:id});}
   return reply(200,{ok:false,kind:b.kind,rows_upserted:0,sync_run_id:id});
  }
  try{if(b.rows.length)await store.upsert(targets[b.kind].table,b.rows.map(row=>({...row,updated_at:now(),synced_at:now()})),targets[b.kind].conflict);}
  catch{
   try{await store.finish(id,{status:'error',finished_at:now(),updated_at:now(),error:'Batch upsert failed',rows_upserted:0});}catch{return reply(503,{ok:false,error:'Sync tracking unavailable',sync_run_id:id});}
   return reply(500,{ok:false,error:'Batch upsert failed',sync_run_id:id});
  }
  try{await store.finish(id,{status:'ok',finished_at:now(),updated_at:now(),rows_upserted:b.rows.length,error:null});}
  catch{return reply(503,{ok:false,error:'Rows saved; sync tracking requires retry',rows_upserted:b.rows.length,sync_run_id:id});}
  return reply(200,{ok:true,kind:b.kind,rows_upserted:b.rows.length,sync_run_id:id});
 };
}
