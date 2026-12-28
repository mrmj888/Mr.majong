'use strict';
function openStaffDelete(uid){return openStaffReset(uid,true)}
async function openStaffReset(uid,deleting=false){
  const account=authorizedUsersDirectory.find(u=>u.uid===uid);
  const actor=firebaseAuth.currentUser,session=epoch;
  const allowed=()=>currentSession(session)&&currentUser.role==='super_admin'&&
    actor&&actor.uid===currentUser.id&&actor.uid!==uid&&firebaseAuth.currentUser===actor;
  if(!allowed()||!(deleting?['admin','tech','super_admin']:['admin','tech']).includes(account?.role)||document.getElementById('staff-reset'))return;
  const endpoint='https://mrmj-staff-auth.qwe940315.workers.dev/'+(deleting?'deleteStaffAccount':'resetStaffPassword');
  let six=false;
  try{
    if(deleting&&account.role==='tech'){try{await checkAssignments(uid)}catch(e){return showAlertModal('請核對派工',e.code?'無法確認未完成派工，請稍後再試':e.message)}if(!allowed())return}
    const status=await fetch(endpoint,{method:'GET',redirect:'error',cache:'no-store',
      credentials:'omit',signal:AbortSignal.timeout(8000)});
    const policy=await status.json();
    six=policy.minLength===6;
    if(!status.ok||policy.code!==(deleting?'staff-delete-ready':'staff-reset-ready'))throw Error('offline');
  }catch{
    if(allowed()&&deleting)showAlertModal('永久刪除尚未連線','刪除服務未啟用或連線失敗，尚未刪除任何資料。');
    else if(allowed())showAlertModal('重設密碼暫未開放','目前無法連線至密碼重設服務，服務可能尚未啟用或網路中斷。未變更任何密碼。');
    return;
  }
  if(!allowed()||document.getElementById('staff-reset'))return;
  const dialog=document.createElement('dialog');
  dialog.id='staff-reset';
  dialog.style.cssText='margin:auto;width:min(92vw,420px);padding:22px;border:0;border-radius:18px;color:#102c54;background:white;box-shadow:0 8px 65px #102c5455';
  dialog.innerHTML=`<form autocomplete="off">
    <h2 class="font-black text-xl">重設員工密碼</h2>
    <p class="my-2 font-bold"></p>
    <small>僅限內部登入帳號。請核對人員，重設後舊密碼將失效。</small>
    <label>對方登入帳號<input name="login" required maxlength="64" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="不含 @ 後綴"></label>
    <label>你的最高管理員密碼<input name="verify" type="password" required autocomplete="current-password"></label>
    <label>員工新密碼<input name="next" type="password" required minlength="${six?6:12}" maxlength="128" autocomplete="new-password" placeholder="${six?'6 至 128 碼，可用純數字':'12 至 128 碼，包含英文及數字'}"></label>
    <label>再次輸入員工新密碼<input name="repeat" type="password" required autocomplete="new-password"></label>
    <div role="alert" class="text-rose-700 text-sm my-2"></div>
    <div class="flex gap-2"><button type="button" class="p-3 rounded-xl bg-slate-100">取消</button><button type="submit" class="flex-1 p-3 rounded-xl bg-blue-600 text-white font-bold">確認重設密碼</button></div>
  </form>`;
  dialog.querySelector('p').textContent=(account.name||'未命名')+' · UID 末六碼 '+uid.slice(-6);
  const form=dialog.querySelector('form'),err=form.querySelector('[role=alert]');
  if(deleting){
    form.querySelector('h2').textContent='永久刪除'+(account.role==='super_admin'?'最高管理員':'員工帳號');
    form.querySelector('small').textContent='將永久刪除登入帳號與 ERP 權限，無法復原。歷史訂單保留。請輸入對方帳號及你自己的密碼確認。';
    form.elements.next.closest('label').remove();
    form.elements.repeat.closest('label').remove();
    const confirm=form.querySelector('[type=submit]');
    confirm.textContent='確認永久刪除';confirm.style.background='#be123c';
  }
  for(const field of form.querySelectorAll('input'))field.style.cssText='display:block;width:100%;border:1px solid #cbd5e1;padding:10px;border-radius:10px;margin:4px 0 12px;font-size:16px';
  const [cancel,submit]=form.querySelectorAll('button');
  cancel.onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(submit.disabled)e.preventDefault();};
  dialog.onclose=()=>{form.reset();dialog.remove();};
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled||!allowed())return;
    const f=form.elements,login=f.login.value.trim().toLowerCase(),password=f.next?.value;
    if(!/^[a-z0-9._-]{1,64}$/.test(login))return err.textContent='請輸入不含 @ 後綴的內部帳號。';
    if(!deleting){
    if(six?(Array.from(password).length<6||password.length>128):(password.length<12||password.length>128||!/[a-zA-Z]/.test(password)||!/[0-9]/.test(password)))return err.textContent=six?'新密碼需 6 至 128 碼，可用純數字。':'新密碼需 12 至 128 碼並含英文和數字。';
    if(password!==f.repeat.value)return err.textContent='兩次新密碼不同。';
    if(password===f.verify.value)return err.textContent='不可使用你自己的密碼。';
    }
    submit.disabled=cancel.disabled=true;
    err.textContent='驗證身分中…';
    let sent=false;
    try{
      if(deleting&&account.role==='tech'){
        try{await checkAssignments(uid)}catch{err.textContent='請先完成未結案派工核對。';return}
        if(!allowed())return;
      }
      const credential=window.firebase.auth.EmailAuthProvider.credential(actor.email,f.verify.value);
      for(const field of form.querySelectorAll('[type=password]'))field.value='';
      await actor.reauthenticateWithCredential(credential);
      const token=await actor.getIdToken(true);
      if(!allowed())return dialog.close();
      err.textContent=deleting?'正在刪除，請勿重複提交。':'正在重設，請勿重複提交。';
      sent=true;
      const response=await fetch(endpoint,{
        method:'POST',redirect:'error',cache:'no-store',credentials:'omit',
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
        body:JSON.stringify(deleting?{uid,account:login,role:account.role,name:account.name,confirm:'DELETE'}:{uid,account:login,password}),signal:AbortSignal.timeout(60000)
      });
      const {code}=await response.json();
      if(!allowed())return dialog.close();
      if(deleting&&['deleted','cleanup'].includes(code)){
        dialog.close();
        showAlertModal('永久刪除帳號',code==='deleted'?'登入帳號及 ERP 人員權限已刪除。':'登入已刪除，權限文件未確認清除。請核對名冊，必要時點「移出權限」。');
        return;
      }
      const messages={complete:'密碼已更新。請通知對方使用新密碼登入。',changed:'密碼已更新，但撤銷舊工作階段未確認，請管理員檢查。',revoked:'密碼已更新，請檢查操作紀錄是否完整。'};
      if(!deleting&&response.ok&&Object.hasOwn(messages,code)){
        dialog.close();
        showAlertModal('重設員工密碼',messages[code]);
        return;
      }
      err.textContent=({login:'請重新登入最高管理員帳號。',invalid:'請檢查輸入內容。',denied:'無權操作此帳號。',wait:'操作過於頻繁，請等 30 秒。',mismatch:'請核對所選人員與登入帳號，等 30 秒再試。',unavailable:'服務暫時無法使用。'})[code]||'結果未確認，請先核對操作紀錄。';
    }catch{
      err.textContent=sent?'未確認結果。請先檢查後端服務及操作紀錄，勿重複提交。':'管理員驗證失敗，請確認密碼及網路。';
    }finally{submit.disabled=cancel.disabled=false;}
  };
  document.body.append(dialog);
  dialog.showModal();
}


