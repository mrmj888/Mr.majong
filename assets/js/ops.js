'use strict';
const Ops=(()=>{
 const root=()=>currentUser?.role==='super_admin', can=k=>!!currentUser&&(root()||currentUser.rights?.[k]!==false);
 const col=n=>firestoreDb.collection('mr_'+n),escape=v=>escapeHtml(String(v??'')),time=n=>n?new Date(n).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false}):'—';
 const roles={admin:'門市管理員',master:'主師傅',sub:'小師傅',super_admin:'最高權限'};
 const rights={create:'建單',edit:'修改訂單',cancel:'取消及改單號',settings:'商品與系統設定',audit:'修改紀錄',reports:'報表頁面',export:'報表匯出'};
 const rail=['health','issues','jobs','months','access','updates'];
 const titles=['服務與用量','訂單異常','備份重傳','月結鎖定','登入與帳號','更新紀錄'];
 let active='',scan=[],loginCursor=null,pendingDraft=null,dirty=false,saveTimer,gen=0,locks={},loading=false,ready=false;
 const endpoint='https://mrmj-staff-auth.qwe940315.workers.dev/';
 const btn=(name,fn,cls='')=>'<button type="button" class="opbtn '+cls+'" onclick="Ops.'+fn+'">'+escape(name)+'</button>';
 const row=(a,b,c='')=>'<div class="oprow"><div><b>'+escape(a)+'</b><p>'+escape(b)+'</p></div>'+c+'</div>';
 const msg=t=>'<p class="opmsg">'+escape(t)+'</p>';
 const dialog=(title,html)=>{
   const d=document.createElement('dialog');d.className='opdialog';d.innerHTML='<header><b>'+escape(title)+'</b><button type="button" aria-label="關閉">×</button></header><section>'+html+'</section>';
   d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal();return d;
 };
 function reset(){
   viewToken++;tasks=[];jobCursor=null;draftList=[];slot=known="";gen++;clearTimeout(saveTimer);dirty=false;pendingDraft=null;scan=[];locks={};active='';ready=false;loading=false;loginCursor=null;
   for(const d of document.querySelectorAll('dialog.opdialog'))d.close();
   for(const id of ['opbody','opnav','draftbar','accounts-table-tbody'])byId(id)?.replaceChildren();
 }
 function logLogin(restored){
   const u=currentUser,device=/iPhone|iPad/.test(navigator.userAgent)?'iPhone / iPad':/Android/.test(navigator.userAgent)?'Android':/Windows/.test(navigator.userAgent)?'Windows':'其他瀏覽器';
   const k='mr.seen.'+u.id,unusual=!safeStorage.getItem(k);
   const kind=restored?'恢復登入':'密碼登入';
   col('login').add({uid:u.id,name:u.name,device,kind,unusual,at:firebase.firestore.FieldValue.serverTimestamp()}).then(()=>safeStorage.setItem(k,'1')).catch(()=>{if(currentUser===u)showToast('登入紀錄未能儲存')});
 }
 function start(restored){
   const e=epoch;
   logLogin(restored);
   stops.push(col('ops').doc('locks').onSnapshot({includeMetadataChanges:true},s=>{
     if(!currentSession(e)||s.metadata.fromCache)return;
     locks=s.data()||{};ready=true;if(active==='months')show('months');
   },()=>{if(currentSession(e)){ready=false;showToast('無法確認月結鎖定狀態')}}));
   if(isAdmin()){
     byId('tab-btn-settlement').classList.toggle('hidden',!can('reports'));
     byId('tab-btn-create').classList.toggle('hidden',!can('create'));
     for(const el of document.querySelectorAll('[data-admin-btn]')){
       const key=el.dataset.adminBtn;
       el.classList.toggle('hidden',key==='accounts'?!root():key==='audit_log'?!can('audit'):key==='ops'?false:!can('settings'));
     }
     if(can('create'))loadDraft(e);
     if(!can('create'))switchTab('orders');
   }
   resume(e).catch(()=>{if(currentSession(e))showToast('待傳工作讀取失敗')});
 }
 function locked(o,map=locks){
   if(!o)return false;
   const day=(o.status==='completed'?o.completedDate:o.status==='cancelled'?o.cancelledDate:null)||o.date;
   return !!map[String(day).slice(0,7)];
 }
 async function guard(tx,before,after){
   const snap=await tx.get(col('ops').doc('locks')),map=snap.data()||{};
   if(before&&sortedJSON(before.advanceLedger||[])!==sortedJSON(after.advanceLedger||[])){
     const entries=after.advanceLedger||[],previous=advanceEntries(before);
     assertInput(entries.length===previous.length+1&&sortedJSON(entries.slice(0,-1))===sortedJSON(previous),'代墊明細已變更，請重新載入');
     const day=entries.at(-1)?.day;
     assertInput(day===todayISO()&&!locked({date:day},map),'本次代墊所屬月份已鎖定，或日期已變更。請核對月結後再處理。');
   }
   assertInput(!locked(before,map)&&!locked(after,map),'此單涉及已鎖定月份，請先核對月結。');
 }
 async function month(){
   if(!root()||!ready)return;
   const id=byId('opmonth').value,e=epoch;
   if(!realDate(id+'-01'))return showToast('請選擇月份');
   const val=!locks[id];
   if(!await confirmDialogAsync((val?'鎖定':'解除鎖定')+' '+id,'以完工日、取消日或其餘訂單的建單日歸月。鎖定後此月份不能在網站建單、改單或完工，未完工訂單也會受影響。','確認','bg-rose-600 text-white')||!currentSession(e))return;
   try{
     await firestoreDb.runTransaction(async tx=>{
       const ref=col('ops').doc('locks'),s=await tx.get(ref);
       assertInput(currentSession(e)&&root()&&!!s.data()?.[id]!==val,'狀態已變更');
       tx.set(ref,{[id]:val},{merge:true});
       tx.set(col('cases').doc(),{kind:'月結',note:id+(val?' 已鎖定':' 已解除'),actor:currentUser.name,at:Date.now()});
     });
     showToast('月結狀態已更新');
   }catch(err){showFailure(err)}
 }
 let progress={},writing=0;
 let slot='',known='',draftList=[],chain=Promise.resolve();
 const draftRef=()=>col('drafts').doc(currentUser.id);
 const cacheKey=()=> 'mr.pending.'+currentUser.id;
 function unpack(d){
   const items=d?.slots||{};
   if(d?.draft&&!items.legacy)items.legacy=d;
   return Object.fromEntries(Object.entries(items).filter(([id,v])=>v?.draft&&Date.now()-v.at<7*86400000));
 }
 function bar(t){
   const b=byId('draftbar');if(!b)return;
   b.innerHTML='<span>'+escape(t)+'</span>'+btn('草稿清單','listDrafts()')+btn('另開新單','newDraft()');
 }
 function fresh(){progress={};slot=crypto.randomUUID();known='';pendingDraft=null}
 async function loadDraft(e){
   fresh();const token=++gen;
   bar('正在查詢個人草稿…');
   try{
     const s=await draftRef().get(server);
     if(token!==gen||!currentSession(e))return;
     const items=unpack(s.data());
     let local;
     try{local=JSON.parse(sessionStorage.getItem(cacheKey()))}catch{}
     if(local?.draft&&Date.now()-local.at<7*86400000&&!Object.values(items).some(x=>x.rev===local.rev)){
       pendingDraft=local;bar('此分頁有尚未上傳的草稿');
       if(!dirty&&confirm('恢復上次未上傳的填單？')){restore();dirty=true;save();return}
     }
     const count=Object.keys(items).length;
     if(!dirty)bar(count?'有 '+count+' 份個人草稿，繼續填寫將另存新單':'自動保存個人草稿 · 保留 7 天');
   }catch{if(token===gen)bar('草稿查詢失敗，請檢查連線')}
 }
 async function listDrafts(){
   const e=epoch;
   try{
     if(dirty)save();await chain;if(!currentSession(e)||dirty)return showToast('目前草稿尚未存妥，請保留此頁並稍後再試');
     const snap=await draftRef().get(server);
     if(!currentSession(e))return;
     draftList=Object.entries(unpack(snap.data())).sort((a,b)=>b[1].at-a[1].at);
     const d=dialog('個人草稿',msg('保留七天。其他裝置有新變更時會另存副本。')+draftList.map(([id,x],i)=>row(time(x.at),x.fields?.['in-customer-name']||'未命名',btn('恢復','pick('+i+')')+btn('刪除','pick('+i+',true)'))).join(''));
     d.id='draft-picker';
   }catch{showToast('無法取得草稿，請重試')}
 }
 async function pick(i,remove=false){
   const [key,x]=draftList[i],e=epoch;
   if(!confirm(remove?'刪除指定草稿？':'以此草稿取代目前表單？'))return;
   byId('draft-picker')?.close();
   if(remove){
     try{await removeSlot(key,x.rev||'',e);if(currentSession(e)){if(slot===key)fresh();bar('已刪除指定草稿')}}catch{showToast('內容已更新或網路中斷，請重新核對')}
     return;
   }
   if(dirty)return showToast('請等目前草稿儲存後再切換');clearTimeout(saveTimer);gen++;progress={};dirty=false;slot=key;known=x.rev||'';pendingDraft=x;restore();
 }
 async function newDraft(){
   if(!confirm('目前已儲存的草稿會保留。另開新單？'))return;
   const e=epoch;if(dirty)save();if(writing)await chain;if(!currentSession(e)||dirty)return showToast('尚未存妥，請先核對草稿');gen++;fresh();resetOrderForm();bar('新草稿 · 請填寫資料');
 }
 function values(){
   const fields={};
   for(const el of byId('view-create').querySelectorAll('input[id],select[id],textarea[id]')){
     if(!/^(in-|chk-|sel-|parallel-leg-price|paste-template-input)/.test(el.id)||['password','file'].includes(el.type))continue;
     fields[el.id]=el.type==='checkbox'?el.checked:el.value;
   }
   return fields;
 }
 function capture(){
   if(!dirty||!isAdmin()||!can('create'))return;
   const d={at:Date.now(),rev:crypto.randomUUID(),fields:values(),draft:clone(orderDraft),shipping:shippingOverride??null};
   try{sessionStorage.setItem(cacheKey(),JSON.stringify(d))}catch{}
   return d;
 }
 function save(){
   clearTimeout(saveTimer);
   const data=capture();if(!data)return;
   if(!slot)fresh();
   const token=gen,e=epoch,ref=draftRef(),id=slot,base=known,version=progress;
   dirty=false;writing++;bar('草稿儲存中…');
   chain=chain.then(async()=>{
     if(!currentSession(e))return;
     const current=version.id||id,expected=version.rev||base;
     const saved=await firestoreDb.runTransaction(async tx=>{
       const s=await tx.get(ref),slots=unpack(s.data());
       const key=(slots[current]?.rev||'')===expected?current:crypto.randomUUID();
       slots[key]=data;tx.set(ref,{slots});return key;
     });
     if(!currentSession(e))return;
     try{if(JSON.parse(sessionStorage.getItem(cacheKey()))?.rev===data.rev)sessionStorage.removeItem(cacheKey())}catch{}
     version.id=saved;version.rev=data.rev;
     if(token===gen){slot=saved;known=data.rev;if(!dirty)bar(saved!==current?'其他裝置已修改，另存副本':'草稿已儲存 · '+time(data.at))}
   }).catch(()=>{if(token===gen){dirty=true;bar('草稿未上傳，請保留分頁並檢查網路')}}).finally(()=>{writing--});
 }
 function restore(){
   if(!pendingDraft||!isAdmin()||!can('create')||(dirty&&!confirm('用草稿取代目前填單內容？')))return;
   const {draft,fields,shipping}=pendingDraft;
   for(const [id,v] of Object.entries(fields)){
     const el=byId(id);if(!el||!byId('view-create').contains(el)||!(id in values()))continue;
     if(el.type==='checkbox')el.checked=v;else el.value=v;
   }
   orderDraft=clone(draft);shippingOverride=shipping;pendingDraft=null;
   handleSpecificTimeToggle();handleFloorFeeChange(byId('sel-floor-fee').value);handleAddressInput();renderOrderFormControls();
   byId('discount-input-panel').classList.toggle('hidden',!Number(fields['in-discount-amount']));
   bar('已恢復，請核對日期、售價與運費');dirty=false;
 }
 async function removeSlot(id,rev,e){
   if(!id||!currentSession(e))return;
   const ref=draftRef();
   await firestoreDb.runTransaction(async tx=>{
     const snap=await tx.get(ref),slots=unpack(snap.data());
     if(!slots[id])return;
     assertInput((slots[id].rev||'')===rev,'草稿已由其他裝置修改');
     delete slots[id];tx.set(ref,{slots});
   });
 }
 function discard(force=false){
   if(!currentUser||!can('create')||!isAdmin()||(!force&&!confirm('捨棄這份草稿？')))return;
   const id=slot,rev=known,e=epoch,version=progress;
   clearTimeout(saveTimer);gen++;dirty=false;fresh();
   try{sessionStorage.removeItem(cacheKey())}catch{}
   chain=chain.then(()=>removeSlot(version.id||id,version.rev||rev,e)).catch(()=>{if(currentSession(e))bar('保留了其他版本，請核對草稿清單')});
   bar('填單時自動儲存個人草稿');
 }
 function watch(ev){
   if(!currentUser||!isAdmin()||activeTabName!=='create'||!can('create')||ev.target.closest('#draftbar')||!ev.target.closest('#view-create'))return;
   if(ev.type==='click'&&(!ev.target.closest('button')||/resetOrderForm|submitOrderForm|setCreateStep/.test(ev.target.closest('button').getAttribute('onclick')||'')))return;
   dirty=true;clearTimeout(saveTimer);queueMicrotask(capture);saveTimer=setTimeout(save,450);
 }
 for(const ev of ['input','change','click'])document.addEventListener(ev,watch,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
 window.addEventListener('pagehide',save);
 function reason(){
   return new Promise(resolve=>{
     const d=dialog('取消原因','<form><label>請選擇原因<select required><option value="">請選擇</option>'+['客戶取消','重複建單','改單重開','付款問題','配送限制','其他'].map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>補充說明（其他必填）<input maxlength="180"></label><button class="opbtn primary">確認取消訂單</button></form>');
     d.addEventListener('close',()=>resolve(''));
     d.querySelector('form').onsubmit=ev=>{ev.preventDefault();const v=d.querySelector('select').value,n=d.querySelector('input').value.trim();if(v==='其他'&&!n)return d.querySelector('input').focus();resolve(v+(n?' · '+n:''));d.close()};
   });
 }
 let viewToken=0,loginKind=false;
 function strength(v){return Array.from(v||'').length>=12&&/[A-Za-z]/.test(v)&&/\d/.test(v)}
 function warn(){
   const el=byId('opstrong');
   if(el)el.hidden=byId('staff-role').value!=='super_admin'||strength(byId('subtech-pass').value);
 }
 async function staff(uid){
   const e=epoch;if(!root()||uid===currentUser.id)return;
   try{
     const ref=firestoreDb.collection('mr_mahjong_users').doc(uid),old=(await ref.get(server)).data();
     if(!old||!currentSession(e)||!root())return;
     const key=old.role==='tech'?old.techLevel:old.role;
     const isOff=old.disabled===true||old.active===false;
     const d=dialog('編輯人員與權限','<form><label>姓名<input required maxlength="20" name="staffName"></label><label>角色<select name="role">'+Object.entries(roles).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><label id="opteam">派工路線<select name="team"><option value="">選擇路線</option><option value="ajie">阿杰</option><option value="aqi">阿齊</option><option value="boss">老闆</option></select></label><label><input type="checkbox" name="off">暫停 ERP 權限</label><fieldset><legend>可用功能</legend>'+Object.entries(rights).map(([k,v])=>'<label data-right="'+k+'"><input name="'+k+'" type="checkbox">'+v+'</label>').join('')+'</fieldset><p>報表與匯出為網站操作限制，能查閱訂單者仍可看到訂單金額。權限異動後需重新登入。</p><p role="alert"></p><button class="opbtn primary">儲存變更</button></form>');
     const f=d.querySelector('form'),a=f.elements,out=f.querySelector('[role=alert]');
     a.staffName.value=old.name;a.role.value=key;a.team.value=old.techKey||'';a.off.checked=isOff;
     for(const k of Object.keys(rights))a[k].checked=old.rights?.[k]!==false;
     const paint=()=>{
       const tech=['master','sub'].includes(a.role.value);
       byId('opteam').hidden=!tech;a.team.required=tech;
       f.querySelector('fieldset').hidden=a.role.value==='super_admin';
       f.querySelectorAll('[data-right]').forEach(el=>el.hidden=tech&&!['edit','export','cancel'].includes(el.dataset.right));
     };
     a.role.onchange=paint;paint();
     f.onsubmit=async ev=>{
       ev.preventDefault();if(!root()||!currentSession(e))return;
       const k=a.role.value,name=a.staffName.value.trim(),off=a.off.checked,tech=['master','sub'].includes(k);
       if(!name||!Object.hasOwn(roles,k))return out.textContent='請確認姓名與角色';
       if(!confirm('確認將 '+old.name+' 設為「'+name+' · '+roles[k]+' · '+(off?'停權':'啟用')+'」？'+(k==='super_admin'?'此角色可以管理所有人員及訂單。':'')))return;
       const patch={name,role:tech?'tech':k,techKey:tech?a.team.value:'',techLevel:tech?k:'',disabled:off,active:!off,rights:k==='super_admin'?{}:Object.fromEntries(Object.keys(rights).map(r=>[r,a[r].checked]))};
       f.querySelector('button').disabled=true;
       try{
         if(old.role==='tech'&&(off||k!==key||patch.techKey!==old.techKey))await checkAssignments(uid);
         if((await ref.parent.where('name','==',name).limit(2).get(server)).docs.some(x=>x.id!==uid))throw Error('姓名已被使用');
         await firestoreDb.runTransaction(async tx=>{
           const fresh=await tx.get(ref);
           assertInput(currentSession(e)&&root()&&uid!==currentUser.id&&fresh.exists&&sortedJSON(old)===sortedJSON(fresh.data()),'資料已變更，請關閉重開');
           tx.update(ref,patch);
           tx.set(col('cases').doc(),{kind:'人員變更',note:old.name+' → '+name+' · '+roles[k]+(off?' · 停權':' · 啟用'),actor:currentUser.name,at:Date.now()});
         });
         d.close();showToast('人員資料已更新');
       }catch(err){out.textContent=err.code?'更新失敗，請確認權限與連線':err.message}
       finally{f.querySelector('button').disabled=false}
     };
   }catch(err){showFailure(err)}
 }
 async function ticket(account,name){
   const ref=col('cases').doc();
   await ref.set({kind:'待核對建帳',note:name+' · '+account,at:Date.now(),actor:currentUser.name});
   return ref;
 }
 async function resolveCase(id){
   if(!root()||!confirm('確定已核對登入帳號與人員名冊？'))return;
   try{await col('cases').doc(id).update({kind:'已核對建帳',actor:currentUser.name,at:Date.now()});show('access')}catch(err){showFailure(err)}
 }
 const opbody=()=>byId('opbody');
 async function access(more=false){
   if(!root()||active!=='access')return;
   const id=viewToken;
   let query=col('login').orderBy('at','desc').limit(30);
   if(more&&loginCursor)query=query.startAfter(loginCursor);
   const [sessions,cases]=await Promise.all([query.get(server),more?null:col('cases').orderBy('at','desc').limit(60).get(server)]);
   if(viewToken!==id||!root())return;
   loginCursor=sessions.docs.at(-1);
   if(!more){
     const staff=authorizedUsersDirectory;
     const issues=staff.filter(u=>!u.name||!['tech','admin','super_admin'].includes(u.role)||staff.some(v=>v.uid!==u.uid&&v.name===u.name)||(u.role==='tech'&&(!u.techKey||!u.techLevel)));
     opbody().innerHTML='<h3>帳號異常核對</h3>'+msg('檢查同名、角色、派工路線與本版建帳中斷。舊有孤立帳號請至 Firebase 核對。')+issues.map(u=>row(u.name||'未命名','請確認人員資料')).join('')+'<div id="case-open"></div><details><summary>近期管理操作</summary>'+cases.docs.map(d=>{const a=d.data();return row(a.kind+' · '+a.actor,a.note+' · '+time(a.at))}).join('')+'</details><h3>登入紀錄</h3>'+msg('記錄成功登入及恢復工作階段。首次使用此瀏覽器或清除快取會顯示提醒。')+'<div id="logrows"></div>';
     col('cases').where('kind','==','待核對建帳').get(server).then(r=>{
       if(viewToken!==id||!root())return;
       byId('case-open').innerHTML=r.docs.map(d=>row(d.data().note,time(d.data().at),btn('已核對',"resolveCase('"+escJs(d.id)+"')"))).join('')||msg('目前沒有未完成的建帳紀錄');
     }).catch(()=>{if(id===viewToken)showToast('建帳紀錄讀取失敗')});
   }
   byId('opmore')?.remove();
   byId('logrows').insertAdjacentHTML('beforeend',sessions.docs.map(d=>{const x=d.data();return row(x.name+' · '+x.kind+(x.unusual?' · 新瀏覽器提醒':''),time(x.at?.toMillis?.())+' · '+x.device)}).join('')+(sessions.size===30?'<div id="opmore">'+btn('更早紀錄','moreLogin()')+'</div>':msg('已載入全部登入紀錄')));
 }
 async function moreLogin(){if(loginKind)return;loginKind=true;try{await access(true)}catch(err){showFailure(err)}finally{loginKind=false}}
 function anomalies(o){
   const list=[],digits=dialTW(o.phone);
   if(!o.customerName?.trim()||!o.address?.trim())list.push('姓名或地址不完整');
   if(digits.length<7)list.push('電話不足 7 碼');
   else if(o.phoneNormalized!==digits)list.push('電話索引待補正');
   if(o.status==='completed'&&!o.completedDate)list.push('缺少完工日期');
   if(o.status==='cancelled'&&!o.cancelReason)list.push('缺少取消原因');
   if(o.status==='pending'&&o.installDate&&o.installDate<todayISO())list.push('超過預定日期');
   if(o.status==='pending'&&!o.dispatchedToTechId)list.push('未派工');
   if(o.status==='pending'&&o.dispatchedToTechId){
     if(o.isSpecificTime&&((o.installDate&&o.installDate!==o.visitDate)||(o.installTime&&o.installTime!==o.visitTime)))list.push('派工與指定時間不同，請核對');
     const who=authorizedUsersDirectory.find(x=>x.uid===o.dispatchedToTechId);
     if(root()&&authorizedUsersDirectory.length&&(!who||who.disabled||who.active===false||who.techKey!==o.techKey))list.push('請核對派工人員或路線');
   }
   if(!Number.isFinite(o.total)||o.total<0)list.push('金額需核對');
   if(o.missingAccessories?.length)list.push('尚有缺件');
   return list;
 }
 let issuesPage=0;
 function issueRender(page=0){
   issuesPage=page;
   const start=page*25,items=scan.slice(start,start+25),count=scan.filter(s=>s.fix).length;
   byId('oprows').innerHTML=msg('異常 '+scan.length+' 筆 · 可補正電話索引 '+count+' 筆')+(count&&root()?btn('補正電話索引（每次最多 50 筆）','fixPhones()'):'')+items.map(({id,problems},i)=>row(id,problems.join('、'),btn('查看','go('+Number(start+i)+')'))).join('')+(page>0?btn('上一頁','issueRender('+(page-1)+')'):'')+(scan.length>start+25?btn('下一頁','issueRender('+(page+1)+')'):'');
 }
 async function checkOrders(){
   if(!isAdmin()||loading)return;
   const ym=byId('opscan').value,t=viewToken,e=epoch;
   if(!realDate(ym+'-01'))return showToast('請選擇建單月份');
   loading=true;byId('oprows').textContent='核對中…';
   try{
     const q=monthQuery(collection(),'date',ym);
     let cursor;scan=[];
     do{
       const snap=await (cursor?q.startAfter(cursor):q).limit(200).get(server);
       if(!currentSession(e)||t!==viewToken)return;
       for(const d of snap.docs){
         const o=d.data(),problems=anomalies(o);
         if(problems.length)scan.push({id:d.id,problems,fix:problems.includes('電話索引待補正')&&!locked(o)&&/^[+0-9()\s-]+(?:(?:分機|轉|#|ext\.?|x)\s*\d+)?$/i.test(String(o.phone).normalize('NFKC'))});
       }
       cursor=snap.size===200?snap.docs.at(-1):null;
     }while(cursor);
     issueRender();
   }catch{if(t===viewToken)byId('oprows').textContent='查詢失敗，請確認連線與權限'}finally{loading=false}
 }
 async function fixPhones(){
   const e=epoch,t=viewToken,batch=scan.filter(a=>a.fix).slice(0,50);
   if(!root()||!ready||loading||!batch.length||!confirm('將重新核對 '+batch.length+' 筆，僅補正搜尋索引，不更動原電話、金額或已鎖月份。'))return;
   loading=true;
   const busy=showBusyOverlay('補正電話索引…');let done=0;
   try{
     for(const x of batch){
       if(!currentSession(e)||!root()||t!==viewToken)break;
       const ok=await firestoreDb.runTransaction(async tx=>{
         const r=collection().doc(x.id),s=await tx.get(r),o=s.data();
         if(!o||!currentSession(e)||!root()||!anomalies(o).includes('電話索引待補正')||!/^[+0-9()\s-]+(?:(?:分機|轉|#|ext\.?|x)\s*\d+)?$/i.test(String(o.phone).normalize('NFKC')))return false;
         await guard(tx,o,o);
         tx.update(r,{phoneNormalized:dialTW(o.phone)});
         return true;
       });
       if(ok)done++;
     }
   }catch(err){showFailure(err,'部分未完成，請重新查詢')}finally{busy.close();loading=false;if(t===viewToken){showToast('已補正 '+done+' 筆');checkOrders()}}
 }
 function go(i){if(isAdmin()&&scan[i])jumpToAdminOrder(scan[i].id)}
 function job(order,event,mode){
   return {owner:currentUser.id,orderId:order.id,revision:Number(order.revision||0),state:'queued',at:Date.now(),mode,event};
 }
 const jobId=(order,event)=>order.id+'_'+(order.revision||0)+'_'+event;
 function enqueue(tx,order,event){
   if(!validHook(gdriveWebhookUrl)||gdriveUploadMode==='off')return;
   const actual=isAdmin()?event:currentUser.techLevel==='sub'||order.status!=='pending'||event==='drive_only'?'drive_only':order.paymentRevision===order.revision?'payment_changed':event;
   tx.set(col('backups').doc(jobId(order,event)),job(order,actual,gdriveUploadMode));
 }
 const saved=v=>String(v.message||'').startsWith('Drive 已存');
 const busyJob=v=>v.state==='running'&&Date.now()-v.at<180000;
 function category(v){
   if(saved(v))return v.message.includes('回執')?'回執待查':v.message.includes('LINE')?'LINE 待查':'其他待查';
   return busyJob(v)?'傳輸中':v.state==='queued'?'等待傳送':'存檔待查';
 }
 function summary(docs){
   const counts={};let known=0;
   for(const d of docs){const v=d.data(),k=category(v);counts[k]=(counts[k]||0)+1;if(saved(v))known++}
   const count=k=>counts[k]||0;
   return {drive:'存檔待查 '+count('存檔待查')+' · 等待傳送 '+count('等待傳送')+' · 傳輸中 '+count('傳輸中')+' · 已存但另有待辦 '+known+'（回執待查 '+count('回執待查')+'）',line:'LINE 待查 '+count('LINE 待查')};
 }
 async function upload(ref,order,manual=false,expected=null){
   const e=epoch;
   if(!currentUser||!validHook(gdriveWebhookUrl))throw Error('請先設定雲端備份網址');
   const runner=crypto.randomUUID();
   const item=await firestoreDb.runTransaction(async tx=>{
     const snap=await tx.get(ref),v=snap.data();
     if(!currentSession(e)||!v||v.orderId!==order.id||v.revision!==Number(order.revision||0)||(!manual&&v.owner!==currentUser.id))return;
     if(saved(v)||busyJob(v)||!manual&&v.state!=='queued')return;
     if(manual&&(!expected||sortedJSON(expected)!==sortedJSON(v)))throw Error('待辦已變更，請重新整理後核對');
     tx.update(ref,{state:'running',at:Date.now(),runner});return v;
   });
   if(!item||!currentSession(e))return;
   let confirmed='';
   try{
     const driveOnly=manual||(!isAdmin()&&(currentUser.techLevel==='sub'||order.status!=='pending'||item.event==='drive_only'));
     const ev=driveOnly?'drive_only':!isAdmin()&&order.paymentRevision===order.revision?'payment_changed':item.event;
     const data=await deliveryPayload(order,ev,item.mode);
     if(manual&&isAdmin()){data.lookupEvent=item.event;data.lookupOwner=item.owner}
     if(!currentSession(e))return;
     const receipt=await postWebhook(e,gdriveWebhookUrl,data);
     if(!Number.isSafeInteger(receipt.driveCount)||receipt.driveCount<1)throw Error('未確認備份');
     confirmed='Drive 已存 '+receipt.driveCount+' 個檔案，同步回執未保存，勿重傳 PDF';
     if(currentSession(e))safeStorage.setItem('mrDriveOK',String(Date.now()));
     if(receipt.warning){
       const message=confirmed='Drive 已存 '+receipt.driveCount+' 個檔案，'+(receipt.warning==='RECEIPT'?'同步回執未保存':'請另查 LINE 路由或發送結果')+'，勿重傳 PDF';
       await firestoreDb.runTransaction(async tx=>{const s=await tx.get(ref);if(s.data()?.runner===runner)tx.update(ref,{state:'review',at:Date.now(),message})});
       if(currentSession(e))showAlertModal(receipt.warning==='RECEIPT'?'雲端已存，回執待查':'雲端已存，LINE 待查',message);
       return false;
     }
     await firestoreDb.runTransaction(async tx=>{const s=await tx.get(ref);if(s.data()?.runner===runner)tx.delete(ref)});
     if(!currentSession(e))return;
     showToast(order.id+' · 雲端已存 '+receipt.driveCount+' 個檔案');return true;
   }catch(err){
     await firestoreDb.runTransaction(async tx=>{const s=await tx.get(ref);if(s.data()?.runner===runner)tx.update(ref,{state:'review',at:Date.now(),message:confirmed||'未確認結果，請先查 Drive 再補傳'})}).catch(()=>{});
     if(currentSession(e))showAlertModal('備份結果待核對',confirmed||order.id+(isAdmin()?' · 請至設定 → 營運中心 → 備份重傳':' · 請開啟我的備份與異常回報'));
   }
 }
 function dispatch(order,event,queued=false){
   const mode=event==='drive_only'&&gdriveUploadMode==='off'?'both':gdriveUploadMode;
   if(mode==='off')return;
   if(!validHook(gdriveWebhookUrl)){if(event==='drive_only')showToast('請先設定備份網址');return}
   const e=epoch,o=clone(order),ref=event==='drive_only'&&!queued?col('backups').doc():col('backups').doc(jobId(o,event));
   const task=async()=>{
     if(!currentSession(e))return;
     try{
       if(event==='drive_only'&&!queued)await ref.set(job(o,event,mode));
       if(currentSession(e))await upload(ref,o);
     }catch{if(currentSession(e))showAlertModal('備份待核對','請檢查備份重傳清單與連線。')}
   };
   deliveryChain=deliveryChain.then(task,task);return deliveryChain;
 }
 let tasks=[],jobCursor=null;
 async function getTasks(page=false){
   const c=col('backups');
   if(!isAdmin())return c.where('owner','==',currentUser.id).get(server);
   const q=c.orderBy('at','desc');
   return (page&&jobCursor?q.startAfter(jobCursor):q).limit(50).get(server);
 }
 async function classify(d,state,message){
   await firestoreDb.runTransaction(async tx=>{
     const snap=await tx.get(d.ref);
     if(snap.exists&&sortedJSON(snap.data())===sortedJSON(d.data()))tx.update(d.ref,{state,message,at:Date.now()});
   });
 }
 async function resume(e){
   if(!validHook(gdriveWebhookUrl))return;
   const data=await col('backups').where('owner','==',currentUser.id).get(server);
   for(const d of data.docs){
     if(!currentSession(e))return;
     const v=d.data();
     try{
       if(v.state==='running'&&Date.now()-v.at>=180000){
         await classify(d,'review','上次傳輸中斷，請核對回執');continue;
       }
       if(v.state!=='queued'||v.owner!==currentUser.id||(gdriveUploadMode==='off'&&v.event!=='drive_only'))continue;
       const snap=await collection().doc(v.orderId).get(server);
       if(!currentSession(e))return;
       if(!snap.exists||Number(snap.data().revision||0)!==v.revision){
         await classify(d,'review','訂單版本不符，請核對最新出貨單');continue;
       }
       await upload(d.ref,snapshotOrder(snap));
     }catch{if(currentSession(e))await classify(d,'review','讀取失敗，請管理員核對').catch(()=>{})}
   }
 }
 async function techJobs(){
   if(currentUser?.role!=='tech')return;
   const e=epoch,d=dialog('我的備份與異常回報',msg('正在查詢…'));
   try{
     const snap=await getTasks();
     if(!currentSession(e)||!d.open)return;
     const box=d.querySelector('section');box.innerHTML=msg(snap.size?'不確定是否送達時請先核對，回報會顯示在管理員備份待辦。':'目前沒有備份待辦');
     for(const doc of snap.docs){
       const v=doc.data(),el=document.createElement('div');
       el.innerHTML=row(v.orderId+' · v'+v.revision,v.message||(v.state==='running'&&Date.now()-v.at<180000?'傳輸中':'待確認'));
       box.append(el);
       if((v.state==='running'&&Date.now()-v.at<180000)||String(v.message||'').startsWith('Drive 已存'))continue;
       const button=document.createElement('button');button.className='opbtn';button.textContent='回報管理員';
       button.onclick=async()=>{try{button.disabled=true;await classify(doc,'review','師傅已回報，請核對備份');button.textContent='請重新整理核對處理狀態'}catch{button.disabled=false;showToast('回報失敗，請聯絡門市')}};
       const again=document.createElement('button');again.className='opbtn primary';again.textContent='補傳備份';
       again.onclick=async()=>{
         if(!currentSession(e)||!can('edit')||!confirm('請確認 Drive 尚未存檔。只補傳本版本，不重送 LINE。'))return;
         button.disabled=again.disabled=true;
         try{
           const latest=await collection().doc(v.orderId).get(server);
           if(!currentSession(e))return;
           if(!latest.exists||latest.data().revision!==v.revision||latest.data().updatedBy!==currentUser.id)throw Error('版本或操作人已變更，請回報管理員');
           if(await upload(doc.ref,snapshotOrder(latest),true,v)){el.replaceChildren(document.createTextNode('已確認備份'));return}
           showToast('請重新查詢備份狀態');
         }catch{showToast('無法補傳此版本，請回報管理員')}finally{button.disabled=again.disabled=false}
       };
       el.append(button,again);
     }
   }catch{d.querySelector('section').textContent='讀取失敗，請聯絡門市'}
 }
 async function retry(i,clear=false){
   const d=tasks[i],e=epoch;
   if(!d||!isAdmin()||active!=='jobs'||!confirm(clear?'已核對 Drive 和相關 LINE 或回執結果，從待辦移除？不刪訂單及檔案。':'確認 Drive 尚未備份？僅補傳與目前訂單相符的版本，不重發業務通知。'))return;
   try{
     const s=await collection().doc(d.data().orderId).get(server);
     if(!currentSession(e))return;
     if(clear){
       await firestoreDb.runTransaction(async tx=>{
         const fresh=await tx.get(d.ref);
         assertInput(fresh.exists&&sortedJSON(fresh.data())===sortedJSON(d.data()),'狀態已變更，請重新查詢');
         tx.delete(d.ref);
       });
     }else{
       if(!s.exists)throw Error('請核對改單後的新單號');
       if(Number(s.data().revision||0)!==d.data().revision)throw Error('此筆是舊版本，已取消補傳。請先查 Drive 與最新版紀錄。');
       if(tasks.some(x=>x.id!==d.id&&x.data().orderId===d.data().orderId&&x.data().revision===d.data().revision&&(saved(x.data())||busyJob(x.data()))))throw Error('同版本已存或傳輸中，請先核對');
       await upload(d.ref,snapshotOrder(s),true,d.data());
     }
   }catch(err){showFailure(err)}finally{if(currentSession(e)&&active==='jobs')show('jobs')}
 }
 async function show(key='health',append=false){
   if(!isAdmin()||!rail.includes(key)||(!root()&&['months','access'].includes(key)))return;
   const t=++viewToken,e=epoch;active=key;scan=[];if(!append){tasks=[];jobCursor=null}
   byId('opnav').innerHTML=rail.map((v,i)=>!root()&&['months','access'].includes(v)?'':btn(titles[i],"show('"+v+"')",key===v?'primary':'')).join('');
   const out=opbody(),current=()=>t===viewToken&&currentSession(e);
   out.innerHTML=msg('讀取中…');
   try{
     if(key==='access')return await access();
     if(key==='months'){
       const ym=byId('opmonth')?.value||todayISO().slice(0,7);
       out.innerHTML='<h3>月結鎖定</h3>'+msg('完工單依完工月、取消單依取消月，其餘依建單月。請先核對未完成訂單及跨月單。')+'<input type="month" id="opmonth" value="'+escape(ym)+'" onchange="Ops.show(\'months\')">'+(ready?btn(locks[ym]?'解除此月鎖定':'鎖定此月份','month()','primary'):msg('尚未連線'))+msg('已鎖定：'+(Object.keys(locks).filter(k=>locks[k]).sort().join('、')||'無'));
     }
     if(key==='issues'){
       out.innerHTML='<h3>訂單異常與舊電話整理</h3>'+msg('依建單月份檢查逾期、未派工、缺件、金額、聯絡資料與缺少日期等項目。')+'<input id="opscan" type="month" value="'+todayISO().slice(0,7)+'" onchange="Ops.clearScan()">'+btn('開始核對','checkOrders()','primary')+'<div id="oprows"></div>';
     }
     if(key==='updates')out.innerHTML='<h3>網站版本</h3>'+row('2026.12.30 · 07','分開統計 Drive 存檔、LINE 與回執待辦，阻擋舊版本補傳。')+row('2026.12.29 · 06','維修查詢、區間排程、當期對帳、分月代墊檢查、通知隨訂單儲存及備份分頁')+row('2026.12.28 · 05','修補維修通知跳轉、月曆未派工合併、同路線跨區派工檢核、停權人員備份待辦標示與全角色操作指南。')+row('2026.12.28 · 04','跨區零元顯示、補寄逐筆核銷、派工檢查、通知分頁與維修月份')+row('2026.12.28 · 03','備份回執、異常回報、多份草稿、派工月結與通知歷史改進。')+row('2026.12.28 · 02','新增營運中心、個人草稿、人員權限、月結、異常核對、通知搜尋、雲端重傳與逐筆異動紀錄。')+row('2026.12.28 · 01','通知滑動修正、名冊同步、建帳回復與重複電話檢查。')+row('2026.12.27','員工密碼管理與最高權限驗證。');
     if(key==='jobs'){
       const snap=await getTasks(append);if(!current())return;
       jobCursor=snap.docs.at(-1);
       tasks=Array.from(new Map([...tasks,...snap.docs].map(d=>[d.id,d])).values());
       const totals=summary(tasks);
       out.innerHTML='<h3>雲端備份待辦 · 已載入 '+tasks.length+'</h3>'+msg(totals.drive+' · '+totals.line)+msg('關閉網頁後待辦保留。原操作人下次登入會接續未開始的傳輸。結果不明或版本不同請先核對，避免重複上傳。')+btn('重新整理',"show('jobs')")+tasks.map((d,i)=>{
         const a=d.data(),busy=a.state==='running'&&Date.now()-a.at<180000;
         const ownerDoc=authorizedUsersDirectory.find(u=>u.uid===a.owner);
         const ownerNote=a.owner&&a.owner!==currentUser.id&&((ownerDoc&&ownerDoc.disabled)||(root()&&authorizedUsersDirectory.length&&!ownerDoc))?'原操作人已停權或移出（需管理員接手核對） · ':'';
         return row(a.orderId+' · v'+a.revision,time(a.at)+' · '+ownerNote+(a.message?a.message+' · ':'')+category(a),busy?'':(saved(a)||tasks.some(x=>x.data().orderId===a.orderId&&x.data().revision>a.revision)?'':btn('補傳此版本','retry('+i+')'))+btn('已核對','retry('+i+',true)'));
       }).join('')+(snap.docs.length===50?btn('載入較早待辦',"show('jobs',true)"):'');
     }
     if(key==='health'){
       const probe=async path=>{try{const r=await fetch(endpoint+path,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});return r.ok&&(await r.json()).code===(path==='deleteStaffAccount'?'staff-delete-ready':'staff-reset-ready')?'可連線':'未啟用'}catch{return '無法確認'}};
       const [reset,del,db,jobs]=await Promise.all([probe('resetStaffPassword'),probe('deleteStaffAccount'),metaRef().get(server).then(()=>true,()=>false),getTasks().then(x=>({...summary(x.docs),limit:x.size===50?'（僅統計最新 50 筆）':''}),()=>null)]);
       if(!current())return;
       let health=null;
       if(validHook(gdriveWebhookUrl))try{health=await postWebhook(e,gdriveWebhookUrl,{event:'ops_health'})}catch{}
       if(!current())return;
       const last=Number(safeStorage.getItem('mrDriveOK'));
       out.innerHTML='<h3>服務狀態</h3>'+btn('重新檢查',"show('health')")+row('Firebase',db?'伺服器讀取成功':'無法連線')+row('Cloudflare','密碼重設 · '+reset+' ｜ 永久刪除 · '+del)+row('Google Drive',validHook(gdriveWebhookUrl)?(health?.drive?'伺服器可讀資料夾':health?'無法讀取資料夾':'檢查未完成')+' · 本裝置最近成功 '+time(last)+' · '+(jobs?jobs.drive+jobs.limit:'待辦讀取失敗'):'尚未設定')+row('LINE',(jobs?jobs.line+jobs.limit+' · ':'')+(health?.line?'機器人 API 可連線，未測試訊息送達':health?'機器人 API 未通過':'檢查未完成'))+'<h3>Firebase 官方用量</h3>'+msg('以下是目前頁面載入量，專案實際讀寫次數請開啟 Firebase 用量頁核對。')+row('本次載入','訂單 '+orders.length+' 筆 · 通知 '+notificationsList.length+' 則 · 人員 '+authorizedUsersDirectory.length+' 位')+(orders.length>=500?msg('目前已載入至少 500 張訂單，建議縮小查詢範圍。'):'')+'<a class="opbtn" target="_blank" rel="noopener" href="https://console.firebase.google.com/project/mr-majong/firestore/usage">查看專案讀寫用量 ↗</a>';
     }
   }catch(err){if(current())out.innerHTML=msg('讀取失敗，請確認連線與權限。'+(err.code||''))}
 }
 function clearScan(){viewToken++;scan=[];byId('oprows').replaceChildren()}
 function details(id){
   const n=notificationsList.find(x=>x.id===id);if(!n)return;
   const d=dialog(n.title||'通知','<p class="opfull">'+escape(n.body)+'</p>');markNotificationRead(id);
   if(n.orderId){const b=document.createElement('button');b.className='opbtn primary';b.textContent='查看訂單';b.onclick=()=>{d.close();openOrderFromNotification(id)};d.querySelector('section').append(b)}
 }
 function filter(n){
   const q=byId('opfind').value.trim().toLowerCase(),day=byId('opday').value;
   return (!q||[n.title,n.body,n.orderId,n.recordId,n.actorName].join(' ').toLowerCase().includes(q))&&(!day||new Date(Number(n.createdAt)+28800000).toJSON()?.slice(0,10)===day);
 }
 let allRead=false;
 async function allNotices(){
   const p=noticePage,e=epoch;if(!p||allRead||p.error||p.busy)return;
   allRead=true;const b=byId('opall');b.disabled=true;
   try{
     while(currentSession(e)&&p===noticePage&&p.more&&p.cursor){
       const before=p.cursor;await olderNotices(true);
       if(p.cursor===before)throw Error('failed');
     }

   }catch{if(currentSession(e))showToast('尚未讀完，請重試')}finally{b.disabled=false;allRead=false;if(currentSession(e)&&p===noticePage){renderNotifBadge();renderNotifList()}}

 }
 function searchNotices(){
   renderNotifList();
   if(noticePage?.more)byId('opall').textContent='繼續讀取歷史（每次 50 則）';
 }
 return {retry,listDrafts,pick,newDraft,searchNotices,techJobs,can,start,reset,month,show,go,checkOrders,fixPhones,clearScan,issueRender,staff,resolveCase,moreLogin,ticket,locked,guard,save,restore,discard,warn,strength,reason,dispatch,enqueue,details,filter,allNotices};
})();
