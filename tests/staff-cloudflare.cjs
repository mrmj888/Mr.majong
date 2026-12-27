const {JSDOM}=require('jsdom'),assert=require('node:assert/strict');
const dom=new JSDOM('',{runScripts:'outside-only'}),w=dom.window;
w.HTMLDialogElement.prototype.showModal=function(){};
w.HTMLDialogElement.prototype.close=function(){this.onclose()};
const actor={uid:'actor',reauthenticateWithCredential:async()=>{},getIdToken:async()=> 'mock'};
let mode='offline',posts=0,gets=0,msg='';
Object.assign(w,{firebaseAuth:{currentUser:actor},firebase:{auth:{EmailAuthProvider:{credential:()=>({})}}},epoch:1,currentSession:()=>true,currentUser:{id:'actor',role:'tech'},authorizedUsersDirectory:[{uid:'test',role:'tech',name:'demo'},{uid:'root',role:'super_admin'}],showAlertModal:(t,m)=>msg=m,fetch:async(url,r)=>{
 assert.equal(url,'https://mrmj-staff-auth.qwe940315.workers.dev/resetStaffPassword');
 if(r.method==='GET'){
  gets++;assert(!r.body&&!r.headers);
  return {ok:mode!=='offline',json:async()=>({code:'staff-reset-ready'})};
 }
 assert.equal(JSON.parse(r.body).uid,'test');assert(!r.body.includes('mockAdmin'));assert.equal(r.headers.Authorization,'Bearer mock');
 posts++;return {ok:mode==='complete',json:async()=>({code:mode})}
}});
w.eval(require('fs').readFileSync('assets/js/staff-reset.js','utf8')+';window.openStaffReset=openStaffReset');
(async()=>{
 await w.openStaffReset('test');w.currentUser.role='super_admin';await w.openStaffReset('root');assert.equal(gets,0);
 await w.openStaffReset('test');assert.equal(gets,1);assert.equal(w.document.forms.length,0);assert.match(msg,/未變更/);
 mode='mismatch';await w.openStaffReset('test');const f=w.document.forms[0],e=f.elements;
 const submit=()=>f.onsubmit({preventDefault(){}});
 e.login.value='demo';e.verify.value='mockAdmin';e.next.value='MockOnly12345';
 await submit();assert.equal(posts,0);assert.match(f.querySelector('[role=alert]').textContent,/不同/);
 e.repeat.value=e.next.value;await submit();assert.equal(posts,1);assert.match(f.querySelector('[role=alert]').textContent,/核對/);
 assert.equal(e.verify.value+e.next.value+e.repeat.value,'');
 mode='complete';e.verify.value='mockAdmin';e.repeat.value=e.next.value='MockOnly12345';await submit();
 assert.equal(posts,2);assert.match(msg,/密碼已更新/);assert.equal(w.document.forms.length,0);
 console.log('staff UI checks passed')
})().finally(()=>dom.window.close())
