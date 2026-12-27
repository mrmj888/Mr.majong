const test=require('node:test'),assert=require('node:assert/strict');
const {handler}=require('../functions/reset');
const password='MockOnly12345';
for(const [scenario,expected] of Object.entries({ok:'complete',admin:'denied',tech:'denied',super:'denied',self:'invalid',wrong:'mismatch',weak:'invalid',expired:'login',revoked:'login',disabled:'mismatch',recent:'wait',failedWrite:'unavailable',failedAuth:'unknown',failedRevoke:'changed',failedLog:'revoked'})){
  test(scenario,async()=>{
    const audit=[],writes=[];
    const db={collection:group=>({doc:id=>({id,group,update:data=>{if(scenario==='failedLog')throw Error();audit.push(data)}})}),
      runTransaction:async fn=>fn({get:async ref=>({data:()=>ref.group==='staff_password_limits'?{last:scenario==='recent'?Date.now():0}:{role:ref.id==='actor'?(['admin','tech'].includes(scenario)?scenario:'super_admin'):scenario==='super'?'super_admin':'tech'}}),
      set(){},create(ref,data){if(scenario==='failedWrite')throw Error();audit.push(data)}})};
    const auth={verifyIdToken:async(token,check)=>{assert.equal(check,true);if(scenario==='revoked')throw Error();
      return {uid:'actor',auth_time:Date.now()/1000-(scenario==='expired'?400:1),firebase:{sign_in_provider:'password'}}},
      getUser:async()=>({email:'demo@mrmajong.local',disabled:scenario==='disabled',providerData:[{providerId:'password'}]}),
      updateUser:async(uid,data)=>{if(scenario==='failedAuth')throw Error();writes.push([uid,data])},
      revokeRefreshTokens:async()=>{if(scenario==='failedRevoke')throw Error()}};
    const req={method:'POST',is:()=>true,get:()=> 'Bearer mock',body:{uid:scenario==='self'?'actor':'target',account:scenario==='wrong'?'other':'demo',password:scenario==='weak'?'abc':password}};
    const res={set(){},status(){return this},json:r=>r.code};
    assert.equal(await handler(auth,db)(req,res),expected);
    assert.deepEqual(writes,['complete','changed','revoked'].includes(expected)?[['target',{password}]]:[]);
    assert(!JSON.stringify(audit).includes(password));
    if(scenario==='ok')assert.equal(audit.at(-1).status,'complete');
  });
}
