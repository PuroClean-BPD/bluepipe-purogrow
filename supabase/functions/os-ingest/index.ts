import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { makeHandler, type Store } from './core.ts';
const handler=makeHandler({
 secret:()=>Deno.env.get('OS_INGEST_SECRET'),
 cors:{...corsHeaders,'Access-Control-Allow-Headers':`${corsHeaders['Access-Control-Allow-Headers']}, x-os-ingest-secret`},
 store:():Store=>{
  const client=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
  return {
   async start(row){const {data,error}=await client.from('os_sync_runs').insert(row).select('id').single();if(error||!data){console.error('store.start',{table:'os_sync_runs',source:row.source,code:error?.code,message:error?.message,details:error?.details,hint:error?.hint});throw Error('Tracking unavailable');}return data.id;},
   async upsert(table,rows,conflict){const {error}=await client.from(table).upsert(rows,{onConflict:conflict,defaultToNull:false});if(error){console.error('store.upsert',{table,code:error?.code,message:error?.message,details:error?.details,hint:error?.hint});throw Error('Upsert failed');}},
   async finish(id,row){const {error}=await client.from('os_sync_runs').update(row).eq('id',id);if(error){console.error('store.finish',{table:'os_sync_runs',code:error?.code,message:error?.message,details:error?.details,hint:error?.hint});throw Error('Tracking failed');}},
  };
 },
});
Deno.serve(handler);
