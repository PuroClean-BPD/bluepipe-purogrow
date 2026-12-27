import { monthlyClient } from '@/monthly/client';
export type OSAccess = {state:'signed-out'|'admin'|'denied';userId?:string};
export async function checkOSAccess():Promise<OSAccess> {
 const {data,error}=await monthlyClient.auth.getUser();
 if(error||!data.user)return {state:'signed-out'};
 const role=await monthlyClient.rpc('monthly_staff_role');
 return {state:!role.error&&role.data==='admin'?'admin':'denied',userId:data.user.id};
}
