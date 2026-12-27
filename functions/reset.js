'use strict';
const {FieldValue}=require('firebase-admin/firestore');
const idOK=v=>typeof v==='string' && /^[a-zA-Z0-9_-]{1,128}$/.test(v);
const strong=v=>typeof v==='string' && v.length>=12 && v.length<=128 && /[a-zA-Z]/.test(v) && /[0-9]/.test(v);
exports.handler=(auth,db)=>async(req,res)=>{
  res.set('Cache-Control','no-store');
  const end=(status,code)=>res.status(status).json({code});
  if(req.method!=='POST'||!req.is('application/json')) return end(400,'invalid');
  const bearer=/^Bearer (\S+)$/.exec(req.get('authorization')||'');
  if(!bearer) return end(401,'login');
  let caller;
  try {caller=await auth.verifyIdToken(bearer[1],true);}
  catch {return end(401,'login');}
  const now=Date.now(),age=now/1000-caller.auth_time;
  if(!idOK(caller.uid)||!Number.isFinite(age)||age< -30||age>300||
     caller.firebase?.sign_in_provider!=='password') return end(401,'login');
  const {uid,account,password}=req.body||{};
  if(!idOK(uid)||uid===caller.uid||typeof account!=='string'||
     !/^[a-z0-9._-]{1,64}$/.test(account)||!strong(password)) return end(400,'invalid');
  const actor=caller.uid;
  const profile=id=>db.collection('mr_mahjong_users').doc(id);
  const log=db.collection('staff_password_audit').doc();
  const limit=db.collection('staff_password_limits').doc(actor);
  let stage='gate';
  try {
    const result=await db.runTransaction(async tx=>{
      const admin=(await tx.get(profile(actor))).data();
      if(admin?.role!=='super_admin'||admin.disabled===true||admin.active===false) return 'denied';
      const last=(await tx.get(limit)).data()?.last;
      if(last && now-last<30000) return 'wait';
      const target=(await tx.get(profile(uid))).data();
      if(!['tech','admin'].includes(target?.role)||target.disabled===true||target.active===false) return 'denied';
      tx.set(limit,{last:now});
      tx.create(log,{actor,uid,at:FieldValue.serverTimestamp(),status:'pending'});
      return 'ok';
    });
    if(result!=='ok') return end(result==='wait'?429:403,result);
    stage='check';
    const user=await auth.getUser(uid);
    if(user.disabled||user.email?.toLowerCase()!==account+'@mrmajong.local'||
       !user.providerData.some(p=>p.providerId==='password')){
      await log.update({status:'mismatch'});
      return end(403,'mismatch');
    }
    stage='updating';
    await auth.updateUser(uid,{password});
    stage='changed';
    try { await auth.revokeRefreshTokens(uid); }
    catch { await auth.revokeRefreshTokens(uid); }
    stage='revoked';
    await log.update({status:'complete'});
    return end(200,'complete');
  } catch {
    if(stage!=='gate'){
      try {await log.update({status:stage});} catch {console.error('Staff audit incomplete',log.id);}
    }
    if(stage==='changed'||stage==='revoked') return end(200,stage);
    return end(503,stage==='updating'?'unknown':'unavailable');
  }
};
