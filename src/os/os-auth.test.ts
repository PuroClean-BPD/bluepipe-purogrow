import {describe,it,expect,vi,beforeEach} from 'vitest';
const mocks=vi.hoisted(()=>({getUser:vi.fn(),rpc:vi.fn()}));
vi.mock('@/monthly/client',()=>({monthlyClient:{auth:{getUser:mocks.getUser},rpc:mocks.rpc}}));
import {checkOSAccess} from './os-auth';
beforeEach(()=>{vi.resetAllMocks();mocks.getUser.mockResolvedValue({data:{user:{id:'unit'}},error:null});});
describe('OS admin-only display gate',()=>{
 it('requires admin from live staff RPC',async()=>{mocks.rpc.mockResolvedValue({data:'admin',error:null});expect((await checkOSAccess()).state).toBe('admin');expect(mocks.rpc).toHaveBeenCalledWith('monthly_staff_role');});
 for(const role of ['approver','editor','drafter',null])it(`denies ${role??'owner'}`,async()=>{mocks.rpc.mockResolvedValue({data:role,error:null});expect((await checkOSAccess()).state).toBe('denied');});
 it('fails closed on role error or revoked staff',async()=>{mocks.rpc.mockResolvedValue({data:'admin',error:{message:'denied'}});expect((await checkOSAccess()).state).toBe('denied');});
 it('signed out never reads OS role or data',async()=>{mocks.getUser.mockResolvedValue({data:{user:null},error:null});expect((await checkOSAccess()).state).toBe('signed-out');expect(mocks.rpc).not.toHaveBeenCalled();});
});
