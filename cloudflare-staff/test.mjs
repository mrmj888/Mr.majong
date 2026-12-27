import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker,{Guard} from './worker.js';
const origin='https://mrmj888.github.io';
const url='https://local.test/resetStaffPassword';
const req=(body,token)=>new Request(url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Authorization:token?'Bearer mock':'','Content-Length':'100'},body:JSON.stringify(body)});
let env={GOOGLE_SA:'mock',RESET_ENABLED:'yes'};
assert.equal((await worker.fetch(req({}),{})).status,503);
assert.equal((await worker.fetch(req({}),env)).status,401);
assert.equal((await worker.fetch(new Request(url),env)).status,403);
const store=new Map(),guard=new Guard({storage:{transaction:f=>f({get:k=>store.get(k),put:(k,v)=>store.set(k,v)})}});
const start=()=>guard.fetch(new Request('https://internal/start',{method:'POST',body:JSON.stringify({actor:'x',uid:'y',ref:'1'})}));
assert.equal((await start()).status,204);
assert.equal((await start()).status,429);
console.log('5 boundary checks passed');
const src=fs.readFileSync('worker.js','utf8').replace(/^import .*$/m,'').replace(/^const keys=.*$/m,'const keys=null;').replace('async function adminToken(secret)','async function adminToken(secret){return "mock"} async function unused(secret)').replace('export default','return').replace('export class Guard','class Guard');
const body={uid:'recipient',password:'TestOnly2026!',account:'demo'};
for(const [mode,want] of Object.entries({ok:'complete',expired:'login',revoked:'login',wrong:'mismatch',admin:'denied',self:'invalid',weak:'invalid',protected:'mismatch',disabled:'mismatch',timeout:'unknown',blocked:'wait',error:'unavailable'})){
  const at=Math.floor(Date.now()/1000),log=[],calls=[];
  const fake=async(u,r)=>{
    if(u.includes('firestore'))return Response.json({fields:{role:{stringValue:u.endsWith('/actor')?(mode==='admin'?'admin':'super_admin'):mode==='protected'?'super_admin':'tech'}}});
    if(u.endsWith(':lookup'))return Response.json({users:[{localId:'actor',validSince:mode==='revoked'?at+1:0},{localId:'recipient',disabled:mode==='disabled',email:'demo@mrmajong.local'}]});
    if(u.endsWith(':update')){calls.push(JSON.parse(r.body));if(mode==='timeout')throw Error();return Response.json({})}
    throw Error();
  };
  const api=Function('jwtVerify','fetch',src)(async()=>({payload:{sub:'actor',auth_time:at-(mode==='expired'?600:0),firebase:{sign_in_provider:'password'}}}),fake);
  env.GUARD={idFromName:()=>0,get:()=>({fetch:async(u,r)=>{if(mode==='error')throw Error();log.push(r.body);return {ok:mode!=='blocked'}}})};
  const r=await api.fetch(req({...body,...({wrong:{account:'another'},self:{uid:'actor'},weak:{password:'weak'}}[mode]||{})},true),env);
  assert.equal((await r.json()).code,want,mode);
  assert.equal(calls.length,['ok','timeout'].includes(mode)?1:0);
  assert(!log.join('').includes(body.password));
}
console.log('12 mocked workflow checks passed');
