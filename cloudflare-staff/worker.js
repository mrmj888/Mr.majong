import {createRemoteJWKSet,jwtVerify,SignJWT,importPKCS8} from 'jose';
const project='mr-majong', origin='https://mrmj888.github.io';
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const oauth='https://oauth2.googleapis.com/token';
const api='https://identitytoolkit.googleapis.com/v1/projects/'+project+'/accounts:';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Cache-Control':'no-store'};
const send=(code,status=200)=>Response.json({code},{status,headers});
async function google(url,opts){
  const r=await fetch(url,{...opts,redirect:'error',signal:AbortSignal.timeout(6000)});
  if(!r.ok)throw Error('upstream');
  return r.json();
}
async function adminToken(secret){
  const account=JSON.parse(secret);
  if(account.client_email!=='mrmj-staff-reset@mr-majong.iam.gserviceaccount.com'||account.project_id!==project)throw Error('project');
  const assertion=await new SignJWT({scope:'https://www.googleapis.com/auth/identitytoolkit'})
    .setProtectedHeader({alg:'RS256',kid:account.private_key_id}).setIssuedAt().setExpirationTime('5m')
    .setIssuer(account.client_email).setAudience(oauth).sign(await importPKCS8(account.private_key,'RS256'));
  const {access_token}=await google(oauth,{method:'POST',body:new URLSearchParams({assertion,grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer'})});
  if(!access_token)throw Error('oauth');
  return access_token;
}
function validUid(s){return typeof s==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(s)}
export default {async fetch(req,env){
  const url=new URL(req.url);
  const deleting=url.pathname==='/deleteStaffAccount';
  if((!deleting&&url.pathname!=='/resetStaffPassword')||url.search)return send('missing',404);
  if(req.headers.get('Origin')!==origin)return send('denied',403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(!env.GOOGLE_SA||env.RESET_ENABLED!=='yes')return send('offline',503);
  if(deleting&&env.DELETE_ENABLED!=='yes')return send('offline',503);
  if(deleting&&req.method==='GET')return send('staff-delete-ready');
  if(req.method==='GET')return Response.json({code:'staff-reset-ready',minLength:6},{headers});
  if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers.get('content-type')||''))return send('invalid',400);
  const token=/^Bearer (\S+)$/.exec(req.headers.get('Authorization')||'')?.[1];
  if(!token)return send('login',401);
  let id;
  try{id=(await jwtVerify(token,keys,{algorithms:['RS256'],issuer:'https://securetoken.google.com/'+project,audience:project,requiredClaims:['exp','iat','sub','auth_time']})).payload}
  catch{return send('login',401)}
  const age=Date.now()/1000-id.auth_time;
  if(!validUid(id.sub)||!Number.isInteger(id.auth_time)||age< -10||age>300||id.firebase?.sign_in_provider!=='password'||id.firebase.tenant)return send('login',401);
  const size=Number(req.headers.get('content-length'));
  if(!size||size>4096)return send('invalid',400);
  const body=await req.json().catch(()=>null);
  const {uid,account,password}=body||{};
  if(!validUid(uid)||uid===id.sub||typeof account!=='string'||!/^[a-z0-9._-]{1,64}$/.test(account)||
    (deleting?(body.confirm!=='DELETE'||!['admin','tech','super_admin'].includes(body.role)||!body.name||typeof body.name!=='string'):
      typeof password!=='string'||Array.from(password).length<6||password.length>128))return send('invalid',400);
  const path=uid=>'https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/mr_mahjong_users/'+uid;
  const headersUser={Authorization:'Bearer '+token};
  const profile=uid=>google(path(uid),{headers:headersUser});
  let stage='gate',guard,ref;
  try{
    const caller=(await profile(id.sub)).fields;
    const active=p=>p.disabled?.booleanValue!==true&&p.active?.booleanValue!==false;
    if(caller.role?.stringValue!=='super_admin'||!active(caller))return send('denied',403);
    guard=env.GUARD.get(env.GUARD.idFromName('audit'));
    const post=(action,data)=>guard.fetch('https://internal/'+action,{method:'POST',body:JSON.stringify(data)});
    ref=crypto.randomUUID();
    const reserve=await post('start',{actor:id.sub,uid,ref,deleting});
    if(!reserve.ok)return send('wait',429);
    stage='check';
    const auth=await adminToken(env.GOOGLE_SA);
    const call=(method,data)=>google(api+method,{method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:JSON.stringify(data)});
    const {users=[]}=await call('lookup',{localId:[id.sub,uid]});
    const actor=users.find(u=>u.localId===id.sub),target=users.find(u=>u.localId===uid);
    const finish=async status=>{if(!(await post('end',{ref,status})).ok)throw Error('audit')};
    if(!actor||actor.disabled||id.auth_time<Number(actor.validSince||0)){
      await finish('login');return send('login',401);
    }
    const doc=await profile(uid),dest=doc.fields;
    if(!target||(!deleting&&target.disabled)||target.email?.toLowerCase()!==account+'@mrmajong.local'||(!deleting&&!active(dest))||(deleting?(!doc.updateTime||body.role!==dest.role?.stringValue||body.name!==dest.name?.stringValue):!['admin','tech'].includes(dest.role?.stringValue))){
      await finish('mismatch');return send('mismatch',403);
    }
    if(deleting){
      for(const collectionId of ['mr_mahjong_orders','mr_mahjong_field_repairs']){
        const filters=[['dispatchedToTechId',uid],['status','pending']].map(([fieldPath,stringValue])=>({fieldFilter:{field:{fieldPath},op:'EQUAL',value:{stringValue}}}));
        const structuredQuery={from:[{collectionId}],select:{fields:[{fieldPath:'__name__'}]},where:{compositeFilter:{op:'AND',filters}},limit:1};
        const rows=await google(path(uid).split('/mr_mahjong_users/')[0]+':runQuery',{method:'POST',headers:{...headersUser,'Content-Type':'application/json'},body:JSON.stringify({structuredQuery})});
        if(!Array.isArray(rows)||!rows.length||rows.some(row=>row.document||row.error||row.skippedResults||!row.readTime)){await finish('assigned');return send('assigned',409)}
      }
      const fresh=(await profile(id.sub)).fields;
      if(fresh.role?.stringValue!=='super_admin'||!active(fresh)){await finish('denied');return send('denied',403)}
      stage='updating';
      await call('delete',{localId:uid});
      stage='cleanup';
      await google(path(uid)+'?currentDocument.updateTime='+encodeURIComponent(doc.updateTime),{method:'DELETE',headers:headersUser});
      await finish('deleted');
      return send('deleted');
    }
    stage='updating';
    await call('update',{localId:uid,password,validSince:String(Math.floor(Date.now()/1000))});
    stage='changed';
    await finish('complete');
    return send('complete');
  }catch{
    if(stage!=='gate')try{await guard.fetch('https://internal/end',{method:'POST',body:JSON.stringify({ref,status:stage})})}catch{}
    if(stage==='cleanup')return send('cleanup');
    if(stage==='changed')return send('revoked');
    return send(stage==='updating'?'unknown':'unavailable',503);
  }
}};
export class Guard {
  constructor(state){this.s=state.storage}
  async fetch(req){
    const {actor,uid,ref,status,deleting}=await req.json(),at=Date.now();
    const ok=await this.s.transaction(async tx=>{
      if(new URL(req.url).pathname==='/start'){
        if(at-(await tx.get('limit:'+actor)||0)<30000)return false;
        if(deleting){
          if(at-(await tx.get('last-delete')||0)<90000)return false;
          await tx.put('last-delete',at);
        }
        await tx.put('limit:'+actor,at);
        await tx.put(ref,{actor,uid,at,operation:deleting?'delete':'reset',status:'pending'});
      }else{
        const audit=await tx.get(ref);
        if(!audit)return false;
        await tx.put(ref,{...audit,status});
      }
      return true;
    });
    return new Response(null,{status:ok?204:429});
  }
}

