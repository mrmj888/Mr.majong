    // ===== admin.js =====

function dialTW(value){
  return String(value||'').normalize('NFKC').split(/分機|轉|#|ext\.?|x/i)[0].replace(/\D/g,'').replace(/^886(?=\d{8,9}$)/,'0');
}
function bossSelf(o){
  return /^老闆(?:\(師傅\))?$/.test(String(o.completedByTechName||'').normalize('NFKC').replace(/\s/g,''));
}
function clearFloorLabel(input){
  if(input.value!=='' && Number(input.value)===0)byId('ed-label').value='';
}
const AUDIT_IGNORED_FIELDS = new Set([
  'revision', 'updatedBy', 'updatedAt', 'createdAt',
  'formulaStr', 'quote', 'phoneNormalized', 'requestId', 'paymentRevision',
  'dateY', 'dateM', 'dateD', 'folderType', 'folderName', 'regionLabel',
  'techKey', 'tile1', 'tile2', 'previousOrderId', 'previousOrderDate',
  'dispatchedToTechId', 'completedByTechId', 'visitSlot',
  'archivedFrom', 'archivedOn', 'warrantyStartDate', 'warrantyYears'
]);
const AUDIT_FIELD_LABELS = {
  id: '訂單編號', date: '建單日期', status: '訂單狀態', orderSource: '訂單來源',
  customerName: '顧客姓名', phone: '聯絡電話', address: '安裝地址', subRegion: '分區',
  assignedTech: '負責師傅', model: '機型', color: '主機顏色', style: '款式',
  leg: '桌腳形式', chairModel: '麻將椅', tiles: '麻將顏色', stdAccessories: '附贈配件',
  addons: '加購配件', addonQuantities: '加購數量', appliedCombos: '套組優惠',
  comboDiscount: '套組折抵', shippingFee: '運費', floorFee: '樓層費',
  floorAddressSuffix: '樓層標示', oldMachineRecycle: '舊機回收', payment: '付款方式',
  paySurcharge: '刷卡／分期加價', discountAmount: '折扣金額', discountReason: '折扣說明',
  total: '商品總額', isSpecificTime: '指定時間', installDate: '指定裝機日',
  timeSlots: '指定時段', installTime: '開始時間', installEndTime: '結束時間',
  cancelReason:'取消原因',notes: '備註', storeSigner: '開單人員', kinmenNoWarranty: '金門不保固',
  missingAccessories: '缺件項目', missingAdvanceAmount: '缺件代墊',
  missingResolvedBy: '補寄處理人', missingResolvedDate: '補寄日期',
  missingResolvedInfo: '補寄核銷紀錄', isTodayInstall: '當日安裝',
  todayInstallDate: '當日安裝日期', dispatchedToTechName: '派工師傅',
  dispatchedByTechName: '派單人', dispatchedDate: '派單日期',
  visitDate: '排定日期', visitTime: '排定時間', completedDate: '完工日期',
  completedByTechName: '裝機人員', cancelledDate: '取消日期', warrantyEndDate: '保固到期'
};
const AUDIT_MONEY_FIELDS = new Set([
  'total', 'shippingFee', 'floorFee', 'paySurcharge',
  'discountAmount', 'comboDiscount', 'missingAdvanceAmount'
]);
const AUDIT_BOOL_FIELDS = new Set(['isSpecificTime', 'isTodayInstall', 'kinmenNoWarranty']);
const AUDIT_KNOWN_KEY_RE = new RegExp('、(?=(?:' + [...AUDIT_IGNORED_FIELDS, ...Object.keys(AUDIT_FIELD_LABELS)].join('|') + ')\\s)');

function formatAuditVal(key, val) {
  if (AUDIT_MONEY_FIELDS.has(key)) {
    const n = Number(val);
    return Number.isFinite(n) ? 'NT$ ' + n.toLocaleString('zh-TW') : 'NT$ 0';
  }
  if (key === 'status') return statusLabels[val] || String(val || '無');
  if (AUDIT_BOOL_FIELDS.has(key) || typeof val === 'boolean') return val ? '是' : '否';
  if (val == null || val === '') return '無';
  if (Array.isArray(val)) {
    const items = val.map(v => String(v ?? '').trim()).filter(Boolean);
    return items.length ? items.join('、') : '無';
  }
  if (typeof val === 'object') {
    const pairs = Object.entries(val).filter(([, q]) => Number(q) > 0).map(([n, q]) => n + ' ×' + q);
    return pairs.length ? pairs.join('、') : '無';
  }
  const s = String(val).replace(/\s+/g, ' ').trim();
  if (!s) return '無';
  return s;
}
function buildAuditChangesText(original, row) {
  const keys = Object.keys({ ...original, ...row }).filter(k =>
    !AUDIT_IGNORED_FIELDS.has(k) && sortedJSON(original[k]) !== sortedJSON(row[k])
  );
  keys.sort((a, b) => (a === 'total') - (b === 'total'));
  const lines = [];
  let addonsHandled = false;
  for (const k of keys) {
    if (k === 'addons' || k === 'addonQuantities') {
      if (addonsHandled) continue;
      addonsHandled = true;
      const before = formatOrderAddonsDisplay(original) || '無';
      const after = formatOrderAddonsDisplay(row) || '無';
      if (before !== after) lines.push('加購配件：' + before + ' → ' + after);
      continue;
    }
    const label = AUDIT_FIELD_LABELS[k] || k;
    const before = formatAuditVal(k, original[k]);
    const after = formatAuditVal(k, row[k]);
    if (before !== after) lines.push(label + '：' + before + ' → ' + after);
  }
  return (lines.length ? lines.join('\n') : '更新訂單資料');
}
function parseAuditTokenVal(rawStr) {
  const s = String(rawStr ?? '').trim();
  if (!s || s === '—' || s === 'undefined' || s === 'null') return '';
  try { return JSON.parse(s); } catch (e) {
    return s.replace(/^"/, '').replace(/"$/, '');
  }
}
function parseAuditChanges(raw) {
  const text = String(raw || '').trim();
  if (!text) return [];
  const byLine = text.split('\n').map(s => s.trim()).filter(Boolean);
  const looksNew = byLine.every(line => /^[^a-zA-Z\s][^：]*：.+ → .+$/.test(line) || line === '更新訂單資料');
  if (looksNew) {
    return byLine.map(line => {
      const m = line.match(/^([^：]+)：(.*) → (.*)$/);
      return m ? { label: m[1].trim(), from: m[2].trim(), to: m[3].trim() } : { text: line };
    });
  }
  const parts = text.split(AUDIT_KNOWN_KEY_RE);
  const items = [];
  for (const part of parts) {
    const m = part.match(/^([a-z][a-zA-Z0-9_]*)\s+([\s\S]*?)\s+→\s+([\s\S]*)$/);
    if (!m) {
      if (part.trim()) items.push({ text: part.trim() });
      continue;
    }
    const [, key, rawOld, rawNew] = m;
    if (AUDIT_IGNORED_FIELDS.has(key)) continue;
    const label = AUDIT_FIELD_LABELS[key] || key;
    const from = formatAuditVal(key, parseAuditTokenVal(rawOld));
    const to = formatAuditVal(key, parseAuditTokenVal(rawNew));
    if (from === to) continue;
    items.push({ key, label, from, to });
  }
  items.sort((a, b) => (a.key === 'total') - (b.key === 'total'));
  return items.length ? items : [{ text: '更新訂單資料' }];
}
function formatAuditTime(ts) {
  const n = Number(ts);
  if (!Number.isFinite(n)) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(new Date(n));
    const v = t => parts.find(p => p.type === t)?.value || '';
    const hh = v('hour') === '24' ? '00' : v('hour');
    return v('year') + '/' + v('month') + '/' + v('day') + ' ' + hh + ':' + v('minute');
  } catch (e) {
    return new Date(n).toLocaleString('zh-TW');
  }
}
function renderAuditEntry(x) {
  const items = parseAuditChanges(x.changes);
  const rowsHtml = items.map(it => {
    if (it.text) {
      return '<div class="text-slate-600 font-bold">' + escapeHtml(it.text) + '</div>';
    }
    return '<div class="flex flex-wrap items-baseline gap-1">' +
      '<span class="font-black text-slate-700">' + escapeHtml(it.label) + '：</span>' +
      '<span class="text-slate-400 line-through">' + escapeHtml(it.from) + '</span>' +
      '<span class="text-slate-400">→</span>' +
      '<span class="font-black text-emerald-700">' + escapeHtml(it.to) + '</span>' +
    '</div>';
  }).join('');
  return (
    '<div class="bg-white rounded-lg border border-slate-200 p-2.5 space-y-1.5">' +
      '<div class="flex flex-wrap items-center justify-between gap-1 text-[11px] border-b border-slate-100 pb-1">' +
        '<span class="font-black text-[#0F2B5B]">👤 ' + escapeHtml(x.actor || '操作人員') + '</span>' +
        '<span class="font-bold text-slate-500">' + escapeHtml(formatAuditTime(x.at)) + '</span>' +
      '</div>' +
      '<div class="space-y-1 text-xs leading-snug" style="overflow-wrap:anywhere;word-break:normal">' +
        rowsHtml +
      '</div>' +
    '</div>'
  );
}
function adminExtras(o){
  if(!isAdmin())return '';
  if(!Ops.can('audit'))return '<div>'+escapeHtml(o.cancelReason||'')+'</div>';
  const who = o.dispatchedToTechName || '尚未派工';
  const when = [fieldDate(o)||o.installDate, fieldTime(o)].filter(Boolean).join(' ');
  const photo = fieldLink(o);
  const rev = Number(o.revision || 0);
  const repairBtn = o.status === 'completed'
    ? '<button type="button" onclick="openOrderRepairs(\'' + escJs(o.id) + '\')" class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-black hover:bg-amber-200 transition">🔧 查維修</button>'
    : '';
  return (
    '<div class="space-y-2">' +
      '<div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">' +
        '<span>🚚 派工：<strong class="text-slate-800">' + escapeHtml(who) + '</strong>' + (when ? ' · ' + escapeHtml(when) : '') + '</span>' +
        ((photo || repairBtn)
          ? '<span class="inline-flex flex-wrap items-center gap-1.5 shrink-0">' +
              (photo ? photo.replace('<a ', '<a class="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-black hover:bg-sky-200" ') : '') +
              repairBtn +
            '</span>'
          : '') +
      '</div>' +
      (o.status==='cancelled'&&o.cancelReason?'<p>取消原因　'+escapeHtml(o.cancelReason)+'</p>':'')+
      '<details data-audit="1" data-order="'+escapeHtml(o.id)+'" data-rev="'+rev+'" ontoggle="showChanges(this)" class="bg-slate-50 rounded-xl p-2.5 border border-slate-200">' +
        '<summary class="text-xs font-black text-slate-700 cursor-pointer select-none">📝 修改紀錄</summary>' +
        '<div class="mt-2 space-y-2"></div>' +
      '</details>' +
    '</div>'
  );
}
async function showChanges(box){
  if(!isAdmin()||!box.open)return;
  const rev = String(box.dataset.rev || '');
  if(box.dataset.loaded === rev && box.dataset.loaded !== '')return;
  const out=box.lastElementChild,e=epoch;
  box.dataset.loaded=rev;
  out.innerHTML='<div class="text-xs font-bold text-slate-400 py-1">讀取修改紀錄中…</div>';
  try{
    const snap=await firestoreDb.collection('mr_mahjong_audit').where('orderId','==',box.dataset.order).get(server);
    if(!currentSession(e))return;
    const rows=snap.docs.map(d=>d.data()).sort((a,b)=>b.at-a.at||b.revision-a.revision);
    let page=0;
    function paint(){
      out.innerHTML=rows.slice(page*20,page*20+20).map(renderAuditEntry).join('')||'尚無修改紀錄';
      for(const [move,label] of [[-1,'上一頁'],[1,'下一頁']]){
        if((page+move)*20>=rows.length||page+move<0)continue;
        const b=document.createElement('button');b.className='opbtn';b.textContent=label;
        b.onclick=()=>{page+=move;paint();box.scrollIntoView({block:'start'})};out.appendChild(b);
      }
    }
    paint();
  }catch(err){
    delete box.dataset.loaded;
    out.innerHTML='<div class="text-xs font-bold text-rose-600 py-1">讀取失敗，請關閉後重新展開</div>';
  }
}
function renderRepairCard(o){
  const done = o.status === 'completed';
  const badge = done
    ? '<span class="px-2 py-0.5 rounded text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">✅ 已完修' + (o.completedDate ? ' · ' + escapeHtml(o.completedDate) : '') + '</span>'
    : '<span class="px-2 py-0.5 rounded text-[11px] font-black bg-amber-100 text-amber-900 border border-amber-300">🔧 待維修</span>';
  const photo = fieldLink(o);
  return (
    '<div class="bg-white rounded-xl border border-slate-200 p-3 space-y-1.5 text-xs">' +
      '<div class="flex flex-wrap items-center justify-between gap-1.5">' +
        '<span class="font-black text-[#0F2B5B]">' + escapeHtml(o.customerName || '未填姓名') + ' <span class="font-mono text-slate-500">(' + escapeHtml(o.sourceOrderId || o.id || '') + ')</span></span>' +
        badge +
      '</div>' +
      '<div class="font-bold text-slate-700">故障說明：' + escapeHtml(o.issue || '—') + '</div>' +
      '<div class="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold text-slate-500">' +
        '<span>建單 ' + escapeHtml(o.date || '—') + ' · 師傅：' + escapeHtml(done ? (o.completedByTechName || o.dispatchedToTechName || '待確認') : (o.dispatchedToTechName || '待派')) + (o.visitDate ? ' · 排程 ' + escapeHtml([o.visitDate, o.visitTime].filter(Boolean).join(' ')) : '') + '</span>' +
        (photo ? photo.replace('<a ', '<a class="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-black hover:bg-sky-200" ') : '') +
      '</div>' +
    '</div>'
  );
}
let repairQuerySeq=0;
function openOrderRepairs(orderId,recordId=''){
  if(!isAdmin()||!orderId)return;
  const box=byId('repair-box'),btn=byId('repair-find-btn');
  if(box){box.open=true;box.scrollIntoView({behavior:'smooth',block:'center'});}
  if(byId('repair-key'))byId('repair-key').value=orderId;
  if(btn)return adminRepairs(btn,orderId,recordId);
}
async function adminRepairs(button, exactOrderId='',recordId=''){
  if(!isAdmin()||!button||(button.disabled&&!exactOrderId))return;
  const seq=++repairQuerySeq;
  const live=()=>seq===repairQuerySeq&&currentSession(e);
  const out=byId('repair-output'),e=epoch;
  const kw=(exactOrderId||byId('repair-key')?.value||'').trim().normalize('NFKC').toUpperCase();
  const isOrderIdQuery=Boolean(exactOrderId) || /^MR-\d{8}-\d{3,}$/.test(kw);
  button.disabled=true;
  out.innerHTML='<div class="text-xs font-bold text-slate-400 py-1">讀取維修紀錄中…</div>';
  try{
    const col=firestoreDb.collection('mr_mahjong_field_repairs');
    const items=[];
    if(isOrderIdQuery){
      const q=col.where('sourceOrderId','==',kw);
      let cursor;
      do{
        const page=await (cursor?q.startAfter(cursor):q).limit(100).get(server);
        if(!live())return;
        for(const doc of page.docs)items.push({...doc.data(),id:doc.id});
        cursor=page.size===100?page.docs.at(-1):null;
      }while(cursor);
    }else{
      const ym=byId('repair-month')?.value;
      if(!ym||!realDate(ym+'-01')){
        out.innerHTML='<div class="text-xs font-bold text-amber-800 py-1">請先選擇建單月份，或輸入完整原訂單編號（例如 MR-20261223-001）直接查詢。</div>';
        return;
      }
      const q=monthQuery(col,'date',ym);
      let last;
      do{
        const snap=await (last?q.startAfter(last):q).limit(100).get(server);
        if(!live())return;
        for(const doc of snap.docs){
          const o={...doc.data(),id:doc.id};
          if(kw&&![o.customerName,o.phone,o.sourceOrderId,doc.id].some(x=>String(x||'').toUpperCase().includes(kw))&&!(/^[+0-9(]/.test(kw)&&dialTW(kw)&&dialTW(o.phone).includes(dialTW(kw))))continue;
          items.push(o);
        }
        last=snap.size===100?snap.docs.at(-1):null;
      }while(last);
    }
    if(!live())return;
    items.sort((a,b)=>Number(b.id===recordId)-Number(a.id===recordId)||String(b.date||'').localeCompare(String(a.date||'')));
    out.innerHTML=items.length
      ? '<div class="text-[11px] font-black text-slate-500">共找到 ' + items.length + ' 筆維修紀錄' + (isOrderIdQuery ? '（跨全部月份查詢原單 ' + escapeHtml(kw) + '）' : '') + '</div>' + items.map(renderRepairCard).join('')
      : '<div class="text-xs font-bold text-slate-400 py-2">查無符合的保固維修紀錄</div>';
  }catch(err){
    if(live())out.innerHTML='<div class="text-xs font-bold text-rose-600 py-1">讀取失敗，請確認月份、連線與權限。</div>';
  }finally{if(seq===repairQuerySeq)button.disabled=false}
}

function openChangePasswordModal(){
  if(byId('cp-submit-btn').disabled)return;
  byId('cp-account').value=byId('login-username').value.trim();
  byId('cp-success').classList.add('hidden');
  for(const id of ['cp-old-pass','cp-new-pass','cp-confirm-pass'])if(byId(id))byId(id).value='';
  const errEl=byId('cp-error');
  if(errEl){errEl.textContent='';errEl.classList.add('hidden');}
  const m=byId('change-password-modal');
  if(m){m.classList.remove('hidden');m.classList.add('flex');}
  byId(byId('cp-account').value?'cp-old-pass':'cp-account').focus();
}
function cancelPasswordChange(){
  if(byId('cp-submit-btn').disabled)return;
  byId('cp-account').form.reset();
  closeModal('change-password-modal');
}
async function submitChangePassword(ev){
  ev.preventDefault();
  const name=byId('cp-account').value.trim();
  const errEl=byId('cp-error'),btn=byId('cp-submit-btn');
  if(!btn||btn.disabled)return;
  const oldPass=byId('cp-old-pass').value;
  const newPass=byId('cp-new-pass').value;
  const confirmPass=byId('cp-confirm-pass').value;
  const showErr=msg=>{errEl.textContent=msg;errEl.classList.remove('hidden');};
  errEl.classList.add('hidden');
  if(!name)return showErr('請輸入登入帳號。');
  if(!oldPass)return showErr('請輸入目前使用的密碼。');
  if(!validSubTechPassword(newPass))return showErr('新密碼至少 6 碼，可用純數字。');
  if(newPass!==confirmPass)return showErr('兩次輸入的新密碼不一樣，請重新確認。');
  if(newPass===oldPass)return showErr('新密碼不可與原本密碼相同。');
  let app;
  btn.disabled=true;btn.textContent='更新中…';
  try{
    const email=name.includes('@')?name:name.toLowerCase()+AUTH_EMAIL_DOMAIN;
    app=window.firebase.initializeApp(CORE_FIREBASE_CONFIG,'self-change-'+Date.now());
    const temp=app.auth();
    await temp.setPersistence(window.firebase.auth.Auth.Persistence.NONE);
    const {user}=await temp.signInWithEmailAndPassword(email,oldPass);
    if(!Ops.strength(newPass)){
      const profile=await app.firestore().collection('mr_mahjong_users').doc(user.uid).get(server);
      if(profile.data()?.role==='super_admin'&&!confirm('這是最高管理員帳號，建議使用至少 12 碼英數混合。仍要使用目前的新密碼？'))return;
    }
    await user.updatePassword(newPass);
    byId('cp-account').form.reset();
    closeModal('change-password-modal');
    byId('login-username').value=name;
    byId('login-password').value='';
    byId('cp-success').classList.remove('hidden');
    byId('login-password').focus();
  }catch(err){
    const code=err?.code||'';
    if(['auth/user-not-found','auth/invalid-email','auth/wrong-password','auth/invalid-credential','auth/invalid-login-credentials','auth/user-disabled'].includes(code))showErr('帳號或目前密碼有誤，請重新確認。');
    else if(code==='auth/weak-password')showErr('新密碼強度不足，請換一組更安全的密碼。');
    else if(code==='auth/too-many-requests')showErr('嘗試次數過多，請稍後幾分鐘再試。');
    else if(code==='auth/requires-recent-login')showErr('請先登出重新登入後再修改密碼。');
    else showErr('修改密碼失敗，請確認網路後再試。');
  }finally{
    if(app){try{await app.auth().signOut()}catch{}try{await app.delete()}catch{}}
    btn.disabled=false;btn.textContent='確認修改密碼';
  }
}
function renderStaffDirectory(){
      if (currentUser && currentUser.role === 'super_admin') {
        renderSubTechSetup();
        const tbody = document.getElementById('accounts-table-tbody');
        if (tbody) {
          tbody.innerHTML = authorizedUsersDirectory.length === 0
            ? '<tr><td colspan="4" class="py-4 text-center text-slate-400 font-bold">載入人員名冊中...</td></tr>'
            : authorizedUsersDirectory.map(acc => {
                const roleLabel = acc.role === 'super_admin' ? '👑 最高權限' : (acc.role === 'admin' ? '📋 門市管理員' : acc.techLevel==='sub'?'🔧 小師傅':'🔧 主師傅');
                const routeLabel = acc.role === 'tech' ? (({ajie:'阿杰線',aqi:'阿齊線',boss:'老闆'}[acc.techKey]||'未設定')) : '全店管理';
                const canRemove = acc.uid !== currentUser.id;
                const actions = [];
                if(canRemove)actions.push('<button type="button" class="opbtn" onclick="Ops.staff(\''+escJs(acc.uid)+'\')">編輯／'+(acc.disabled?'復權':'停權')+'</button>');
                if (canRemove && !acc.disabled && acc.role!=='super_admin') actions.push('<button type="button" onclick="openStaffReset(\'' + escJs(acc.uid) + '\')" class="px-2 py-1 rounded-lg bg-blue-100 hover:bg-blue-50 text-blue-700 font-black text-[11px] whitespace-nowrap">重設密碼</button>');
                if (canRemove) actions.push('<button type="button" onclick="removeUserAccess(\'' + escJs(acc.uid) + '\')" class="px-2 py-1 rounded-lg bg-rose-100 hover:bg-rose-50 text-rose-700 font-black text-[11px] whitespace-nowrap">移出權限</button>');
                if(canRemove)actions.push('<button type="button" onclick="openStaffDelete(\''+escJs(acc.uid)+'\')" class="px-2 py-1 rounded-lg bg-rose-600 text-white font-black text-[11px] whitespace-nowrap">永久刪除帳號</button>');
                return (
                  '<tr>' +

                    '<td class="py-2 px-3 font-black text-[#0F2B5B] whitespace-nowrap">' + escapeHtml(acc.name || '') + '</td>' +
                    '<td class="py-2 px-3 font-bold whitespace-nowrap">' + roleLabel + (acc.disabled?' · 已停權':'') + '</td>' +
                    '<td class="py-2 px-3 font-bold text-slate-600 whitespace-nowrap">' + routeLabel + '</td>' +
                    '<td class="py-2 px-3"><div class="flex flex-wrap gap-1.5">' + (actions.join('') || '<span class="text-slate-400">—</span>') + '</div></td>' +
                  '</tr>'
                );
              }).join('');
        }
      }

}
async function checkAssignments(uid){
  for(const c of [collection(),firestoreDb.collection('mr_mahjong_field_repairs')]){
    const open=await c.where('dispatchedToTechId','==',uid).where('status','==','pending').limit(1).get(server);
    if(open.docs.length)throw Error('仍有派工 '+open.docs[0].id+'，請先收回或轉派所有未結案工作。');
  }
}
async function removeUserAccess(uid){
  const acc=authorizedUsersDirectory.find(u=>u.uid===uid),e=epoch;
  if(!acc||currentUser?.role!=='super_admin'||uid===currentUser.id)return;
  const actor=currentUser.id;
  const ok=await confirmDialogAsync('移出'+(acc.role==='super_admin'?'最高管理員':'人員')+'權限',
    '確定移除「'+acc.name+'」的 ERP 權限？登入帳號仍會保留，不能以同一帳號重建。若要連登入帳號一起刪除，請取消後選「永久刪除帳號」。',
    '確認移出權限','bg-rose-600 text-white');
  if(!ok||!currentSession(e))return;
  const busy=showBusyOverlay('核對權限…');
  try{
    if(acc.role==='tech')await checkAssignments(uid);
    const staff=firestoreDb.collection('mr_mahjong_users');
    await firestoreDb.runTransaction(async tx=>{
      const me=await tx.get(staff.doc(actor)),target=await tx.get(staff.doc(uid));
      if(!currentSession(e)||actor===uid||me.data()?.role!=='super_admin'||me.data()?.disabled===true||
        me.data()?.active===false||!target.exists||target.data().role!==acc.role||target.data().name!==acc.name)throw Error('人員資料已變更');
      tx.delete(target.ref);
    });
    if(currentSession(e))showToast('已移出 '+acc.name+' 的 ERP 權限，登入帳號仍保留');
  }catch(err){if(currentSession(e))showFailure(err,'未能移出權限，請核對名冊')}
  finally{busy.close()}
}
    // ==================== 管理員後台渲染與儲存 ====================
    let adminStockTargetTech = 'ajie';
    function setAdminStockTech(key) {
      adminStockTargetTech = key;
      const bAjie = document.getElementById('admin-stock-tab-ajie');
      const bAqi = document.getElementById('admin-stock-tab-aqi');
      if (bAjie && bAqi) {
        if (key === 'ajie') {
          bAjie.className = 'px-3 py-1.5 rounded-xl text-xs font-black bg-[#0F2B5B] text-[#FFC800]';
          bAqi.className = 'px-3 py-1.5 rounded-xl text-xs font-black bg-slate-100 text-slate-700';
        } else {
          bAqi.className = 'px-3 py-1.5 rounded-xl text-xs font-black bg-[#0F2B5B] text-[#FFC800]';
          bAjie.className = 'px-3 py-1.5 rounded-xl text-xs font-black bg-slate-100 text-slate-700';
        }
      }
      renderAdminTileStockGrid();
    }

    function renderAdminTileStockGrid() {
      const grid = document.getElementById('admin-tiles-stock-grid');
      if (!grid) return;
      const list = techTilesMap[adminStockTargetTech] || DEFAULT_TILES_23;
      grid.innerHTML = list.map((t, idx) =>
        '<button type="button" onclick="toggleAdminTileStock(' + idx + ')" class="p-2 rounded-xl border-2 text-left transition flex items-center justify-between ' + (t.inStock ? 'bg-white border-emerald-500' : 'bg-slate-100 border-slate-300 opacity-60') + '">' +
          '<div class="flex items-center gap-1.5"><span class="w-4 h-4 rounded-full border border-slate-400 shrink-0" style="background:' + (/^#[A-Fa-f0-9]{6}$/.test(t.hex)?t.hex:'#ddd') + ';"></span><span class="text-xs font-black">' + escapeHtml(t.num) + '.' + escapeHtml(t.name) + '</span></div>' +
          '<span class="text-[10px] font-black px-1.5 py-0.5 rounded ' + (t.inStock ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700') + '">' + (t.inStock ? '有貨' : '缺貨') + '</span>' +
        '</button>'
      ).join('');
    }

    async function toggleAdminTileStock(idx) {
      if (!techTilesMap[adminStockTargetTech]) techTilesMap[adminStockTargetTech] = JSON.parse(JSON.stringify(DEFAULT_TILES_23));
      techTilesMap[adminStockTargetTech][idx].inStock = !techTilesMap[adminStockTargetTech][idx].inStock;
      if(!await syncMetaToFirebase())return;
      renderAdminTileStockGrid();
      renderTileSelectors();
      showToast('已更新麻將顏色有貨／缺貨狀態');
    }

    function renderAdminControls() {
      renderShippingSettings();
      document.getElementById('admin-card-surcharge').value = cardSurcharge;
      document.getElementById('admin-installment-surcharge').value = installmentSurcharge;
      document.getElementById('admin-announcement-input').value = announcementText;
      const gdUrlEl = document.getElementById('admin-gdrive-url');
      const gdModeEl = document.getElementById('admin-gdrive-mode');
      const gdBadgeEl = document.getElementById('gdrive-status-badge');
      if (gdUrlEl) gdUrlEl.value = gdriveWebhookUrl || '';
      if (gdModeEl) gdModeEl.value = gdriveUploadMode || 'both';
      if (gdBadgeEl) {
        if (gdriveWebhookUrl) {
          gdBadgeEl.textContent=gdriveUploadMode==='off'?'已設定，僅手動上傳':'已設定自動存檔';
          gdBadgeEl.className = 'px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800';
        } else {
          gdBadgeEl.textContent = '尚未設定';
          gdBadgeEl.className = 'px-2.5 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-600';
        }
      }
      renderAdminTileStockGrid();

      renderStaffDirectory();
      document.getElementById('admin-combo-rules-list').innerHTML = comboRules.map((rule, idx) =>
        '<div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-300 grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">' +
          '<input type="text" value="' + escapeHtml(rule.name) + '" onchange="updateComboRule(' + idx + ',\'name\',this.value)" placeholder="優惠名稱" class="sm:col-span-2 px-2.5 py-1.5 rounded-lg border text-xs font-black bg-white" />' +
          '<select onchange="updateComboRule(' + idx + ',\'legName\',this.value)" class="px-2 py-1.5 rounded-lg border text-xs font-bold bg-white">' +
            catalog.legs.map(l => '<option value="' + escapeHtml(l.name) + '" ' + (rule.legName === l.name ? 'selected' : '') + '>' + escapeHtml(l.name) + '</option>').join('') +
          '</select>' +
          '<select onchange="updateComboRule(' + idx + ',\'addonName\',this.value)" class="px-2 py-1.5 rounded-lg border text-xs font-bold bg-white">' +
            catalog.addons.map(a => '<option value="' + escapeHtml(a.name) + '" ' + (rule.addonName === a.name ? 'selected' : '') + '>' + escapeHtml(a.name) + '</option>').join('') +
          '</select>' +
          '<div class="flex items-center gap-1">' +
            '<span class="text-xs font-black text-emerald-800">合購$</span>' +
            '<input type="number" step="100" value="' + Number(rule.bundlePrice || 0) + '" onchange="updateComboRule(' + idx + ',\'bundlePrice\',this.value)" class="w-20 px-2 py-1.5 rounded-lg border text-xs font-black text-right bg-white" />' +
            '<button type="button" onclick="removeComboRule(' + idx + ')" class="text-rose-600 font-black px-1.5">&times;</button>' +
          '</div>' +
        '</div>'
      ).join('');

      const stdEditorEl = document.getElementById('admin-std-accessories-editor');
      if (stdEditorEl) {
        stdEditorEl.innerHTML = stdAccessoriesList.map((acc, idx) =>
          '<div class="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200">' +
            '<input type="text" value="' + escapeHtml(acc) + '" onchange="adminRenameStdAccessory(' + idx + ', this.value)" class="flex-1 min-w-0 px-2 py-1 rounded-lg border border-slate-300 text-xs font-black bg-white" />' +
            (stdAccessoriesList.length > 1 ? '<button type="button" onclick="adminRemoveStdAccessory(' + idx + ')" class="text-rose-600 font-black px-1.5" title="移除">&times;</button>' : '') +
          '</div>'
        ).join('');
      }

      const groups = [
        { key: 'models', title: '機型（主機基準價）' },
        { key: 'styles', title: '款式加價' },
        { key: 'legs', title: '桌腳形式價格' },
        { key: 'chairs', title: '麻將椅加價（一號椅／二號椅／六號椅）' },
        { key: 'addons', title: '加購配件單價' }
      ];
      document.getElementById('admin-catalog-editor').innerHTML = groups.map(g => {
        const itemsHtml = catalog[g.key].map((item, idx) =>
          '<div class="flex items-center gap-1.5">' +
            '<input type="text" value="' + escapeHtml(item.name) + '" onchange="updateCatalogItem(\'' + g.key + '\',' + idx + ',\'name\',this.value)" class="flex-1 min-w-0 px-2 py-1 rounded-lg border text-xs font-bold" />' +
            '<input type="number" step="100" value="' + item.price + '" onchange="updateCatalogItem(\'' + g.key + '\',' + idx + ',\'price\',this.value)" class="w-20 px-2 py-1 rounded-lg border text-xs font-black text-right" />' +
            '<button type="button" onclick="removeCatalogItem(\'' + g.key + '\',' + idx + ')" class="text-rose-600 font-black px-1">&times;</button>' +
          '</div>'
        ).join('');
        return '<div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"><div class="flex items-center justify-between"><span class="text-xs font-black text-[#0F2B5B]">' + g.title + '</span><button type="button" onclick="addCatalogItem(\'' + g.key + '\')" class="text-xs font-black text-emerald-700 hover:underline">+ 新增</button></div><div class="space-y-1.5">' + itemsHtml + '</div></div>';
      }).join('');
    }

    async function adminAddStdAccessory() {
      const inp = document.getElementById('admin-new-std-acc-input');
      const val = (inp?.value || '').trim();
      if (!val) return;
      addNewStdAccessoryItem(val);
      if (inp) inp.value = '';
      if(!await syncMetaToFirebase())return;
      renderAdminControls();
      renderOrderFormControls();
      showToast('✅ 已新增附贈配件：' + val);
    }

    async function adminRenameStdAccessory(idx, newVal) {
      const cur = stdAccessoriesList[idx];
      if (!cur) return;
      const clean = String(newVal || '').trim();
      if (!clean) { renderAdminControls(); return; }
      renameStdAccessoryItem(cur, clean);
      if(!await syncMetaToFirebase())return;
      renderAdminControls();
      renderOrderFormControls();
      showToast('✅ 已更新附贈配件名稱為：' + clean);
    }

    async function adminRemoveStdAccessory(idx) {
      if (stdAccessoriesList.length <= 1) return;
      const removed = stdAccessoriesList[idx];
      stdAccessoriesList.splice(idx, 1);
      orderDraft.stdAccessories = orderDraft.stdAccessories.filter(x => x !== removed);
      if(!await syncMetaToFirebase())return;
      renderAdminControls();
      renderOrderFormControls();
      showToast('已移除附贈配件：' + removed);
    }

    async function saveSurchargeSettings() {
      try{
        const card=money(byId('admin-card-surcharge').value),inst=money(byId('admin-installment-surcharge').value);
        cardSurcharge=card;installmentSurcharge=inst;
      }catch(err){return showFailure(err)}

      if(!await syncMetaToFirebase())return;
      renderOrderFormControls();
      showToast('✅ 刷卡與分期加價設定已儲存並同步！');
    }

    async function addComboRule() {
      comboRules.push({ id: 'combo_' + Date.now(), name: '新套組優惠', legName: catalog.legs[0]?.name || '', addonName: catalog.addons[0]?.name || '', bundlePrice: 3000 });
      if(!await syncMetaToFirebase())return;
      renderAdminControls();
      recalculateFormTotals();
    }

    async function updateComboRule(idx, field, val) {
      if (!comboRules[idx]) return;
      try{comboRules[idx][field]=field==='bundlePrice'?money(val):val.trim()}catch(err){renderAdminControls();return showFailure(err)}
      if(!await syncMetaToFirebase())return;
      recalculateFormTotals();
      updateLiveNotesPreview();
    }

    async function removeComboRule(idx) {
      comboRules.splice(idx, 1);
      if(!await syncMetaToFirebase())return;
      renderAdminControls();
      recalculateFormTotals();
      updateLiveNotesPreview();
    }

    async function saveAnnouncementText(txt) {
      announcementText = String(txt || '').trim();
      document.getElementById('admin-announcement-input').value = announcementText;
      updateAnnouncementBanner();
      if(!await syncMetaToFirebase())return;
      showToast(announcementText ? '📢 今日公告已發布並同步全店！' : '🧹 已清除公告');
    }

    async function updateCatalogItem(groupKey, idx, field, val) {
      if (!catalog[groupKey][idx]) return;
      const item=catalog[groupKey][idx];ensureProductIds();
      if(field==='price'){
        try{item.price=money(val,'售價')}catch(e){renderAdminControls();return showFailure(e)}
      }else{
        const old=item.name,name=val.trim();
        if(!name||catalog[groupKey].some(p=>p!==item&&p.name===name)){renderAdminControls();return showAlertModal('名稱有誤','請使用不重複的商品名稱。')}
        item.name=name;
        for(const [k,g] of Object.entries(groups))if(g===groupKey&&orderDraft[k]===old)orderDraft[k]=name;
        if(groupKey==='addons'&&orderDraft.addons.includes(old)){
          orderDraft.addons=orderDraft.addons.map(n=>n===old?name:n);
          orderDraft.addonQuantities[name]=orderDraft.addonQuantities[old]||1;delete orderDraft.addonQuantities[old];
        }
        for(const rule of comboRules){
          if(groupKey==='legs'&&rule.legName===old)rule.legName=name;
          if(groupKey==='addons'&&rule.addonName===old)rule.addonName=name;
        }
      }
      if(!await syncMetaToFirebase())return;
      renderOrderFormControls();
    }

    async function addCatalogItem(groupKey) {
      let i=1;while(catalog[groupKey].some(p=>p.name==='新項目'+i))i++;
      catalog[groupKey].push({id:newRequestId(),name:'新項目'+i,price:0});
      if(!await syncMetaToFirebase())return;
      renderAdminControls();
      renderOrderFormControls();
    }

    async function removeCatalogItem(groupKey, idx) {
      if (catalog[groupKey].length <= 1) return;
      catalog[groupKey].splice(idx, 1);
      if(!await syncMetaToFirebase())return;
      renderAdminControls();
      renderOrderFormControls();
    }


const TEAM_LABELS = { ajie: '阿杰組', aqi: '阿齊組', boss: '老闆組' };
const staffChoices={
  sub:['小師傅','可修改派給自己的待安裝及已完工訂單，包括姓名、電話、地址、付款方式與商品規格。'],
  master:['主師傅','可管理所選路線的訂單並派工給小師傅。'],
  admin:['門市管理員','可管理全店訂單，無法管理人員權限。'],
  super_admin:['最高權限','可管理全店資料、新增最高權限帳號及重設員工密碼。需由其他最高管理員移除，請謹慎授權。']
};
function renderSubTechSetup(){
  const select=byId('staff-role');
  if(!select)return;
  if(select.dataset.session!==String(epoch)){
    select.dataset.session=String(epoch);select.value='';byId('subtech-team').value='';
  }
  const key=select.value,tech=key==='master'||key==='sub';
  byId('staff-route').hidden=!tech;
  byId('subtech-team').disabled=!tech;
  if(!tech)byId('subtech-team').value='';
  const recovery=byId('staff-recover');
  recovery.hidden=key!=='sub';
  if(recovery.hidden){recovery.open=false;byId('subtech-uid').value=''}
  const status=byId('subtech-status');
  status.textContent=staffChoices[key]?.[1]||'請選擇人員權限，確認後才會建立帳號。';
  status.style.color=key==='super_admin'?'#be123c':'';
}
const validSubTechPassword = value => {
  const s = String(value || '');
  return Array.from(s).length >= 6;
};
let addingSubTech=false;
function addSubTech(existing){
  if(currentUser?.role!=='super_admin'||addingSubTech)return;
  const session=epoch;
  const name=(byId('subtech-name')?.value||'').trim();
  const key=byId('staff-role').value;
  if(!Object.hasOwn(staffChoices,key)||existing&&key!=='sub')return showToast('請選擇人員權限');
  const tech=key==='sub'||key==='master',team=byId('subtech-team').value;
  const [label,description]=staffChoices[key];
  const account=(byId('subtech-account')?.value||'').trim().toLowerCase();
  const uid=(byId('subtech-uid')?.value||'').trim();
  if(!name||name.length>20)return showToast('請輸入姓名（20 字以內）');
  if(tech&&!Object.hasOwn(TEAM_LABELS,team))return showToast('請選擇派工路線');
  if(existing&&!/^[a-zA-Z0-9_-]{1,128}$/.test(uid))return showToast('請核對 Firebase UID');
  if(!existing&&!/^[a-z0-9._-]{2,32}$/.test(account))return showToast('登入帳號請填 2～32 碼英文或數字');
  if(!existing&&!validSubTechPassword(byId('subtech-pass').value))return showToast('密碼至少 6 碼，可用純數字');
  const teamName = TEAM_LABELS[team] || team;
  openConfirmModal('新增'+label+'：'+name,(existing?'請核對小師傅 UID：'+uid:'登入帳號：'+account)+(tech?'｜'+teamName:'')+'\n'+description,key==='super_admin'?'確認授予最高權限':'確認新增',key==='super_admin'?'bg-rose-600 text-white':'bg-emerald-600 text-white',async()=>{
    if(addingSubTech||!currentSession(session)||currentUser.role!=='super_admin')return;
    addingSubTech=true;
    let ticket,temp,created,committed=false,id=existing?uid:'';
    const password=byId('subtech-pass').value;
    byId('subtech-pass').value='';
    const release=showBusyOverlay('正在設定 '+name+' 的權限…');
    try{
      const staff=firestoreDb.collection('mr_mahjong_users');
      const matches=await staff.where('name','==',name).limit(1).get(server);
      if(!currentSession(session))return;
      if(matches.size)throw Error('duplicate');
      if(!existing){
        if(!validSubTechPassword(password))throw Error('length');
        ticket=await Ops.ticket(account,name);
        if(!currentSession(session))return;
        temp=window.firebase.initializeApp(CORE_FIREBASE_CONFIG,'add-subtech-'+Date.now());
        const auth=temp.auth();
        await auth.setPersistence(window.firebase.auth.Auth.Persistence.NONE);
        if(!currentSession(session))return;
        created=(await auth.createUserWithEmailAndPassword(account+AUTH_EMAIL_DOMAIN,password)).user;
        id=created.uid;
      }
      const profile=tech?{name,role:'tech',techKey:team,techLevel:key}:{name,role:key};
      await firestoreDb.runTransaction(async tx=>{
        const ref=staff.doc(id), snap=await tx.get(ref);
        if(!currentSession(session)||currentUser.role!=='super_admin')throw Error('session');
        if(snap.exists)throw Error('exists');
        tx.set(ref,profile);if(ticket)tx.delete(ticket);
      });
      committed=true;
      if(!currentSession(session))return;
      if(!authorizedUsersDirectory.some(u=>u.uid===id))authorizedUsersDirectory.push({...profile,uid:id});
      byId('staff-role').value='';Ops.warn();
      byId('subtech-name').value='';
      byId('subtech-account').value='';
      byId('subtech-uid').value='';
      renderStaffDirectory();
      showAlertModal('已新增'+label,name+(tech?' · '+teamName:'')+' 已可登入。'+(key==='sub'?'主師傅名冊將自動更新。':''));
    }catch(err){
      let note='';
      if(created&&!committed){
        note='登入帳號狀態待核對，請勿重複建帳。帳號：'+account;
        try{
          if(!currentSession(session)||['unavailable','deadline-exceeded','unknown','internal'].includes(err.code))throw Error();
          const check=await firestoreDb.collection('mr_mahjong_users').doc(created.uid).get(server);
          if(!check.exists&&!check.metadata.fromCache&&!check.metadata.hasPendingWrites&&temp.auth().currentUser?.uid===created.uid){
            await created.delete();note='已撤回此次新建的登入帳號，可以重新建立。';
          }
        }catch{}
      }
      if(!currentSession(session))return;
      if(ticket&&(note.startsWith('已撤回')||err.code==='auth/email-already-in-use'))await ticket.delete().catch(()=>{});
      const reason=err.message==='duplicate'?'已有同名員工，請核對名冊。':err.message==='exists'?'該 UID 已有員工權限，未覆蓋。':
        err.code==='auth/email-already-in-use'?account+' 已有登入帳號，請核對名冊或改用其他帳號。':
        err.message==='length'?'密碼至少 6 碼，可用純數字。':
        '請檢查登入權限、網路和密碼設定。'+(err.code||'');
      showAlertModal('請核對 '+name+' 的帳號',reason+(note?'\n'+note:''));
    }finally{
      if(temp){try{await temp.auth().signOut()}catch(_){}try{await temp.delete()}catch(_){}}
      addingSubTech=false;release.close();
    }
  });
}
    // ==================== 管理員：最近全部修改紀錄總覽 ====================
    let auditOverviewRows = [];
    let auditOverviewCursor = null;
    let auditOverviewLoading = false;
    let auditOverviewHasMore = false;

    function resetAuditOverviewState() {
      auditOverviewRows = [];
      auditOverviewCursor = null;
      auditOverviewLoading = false;
      auditOverviewHasMore = false;
      const sum = byId('audit-log-summary');
      if (sum) sum.textContent = '';
      const more = byId('audit-log-more');
      if (more) more.classList.add('hidden');
    }

    async function loadRecentAuditLog(reset = false) {
      if (!isAdmin() || !firestoreDb || auditOverviewLoading) return;
      const session = epoch;
      auditOverviewLoading = true;
      const listEl = byId('audit-log-list');
      const sumEl = byId('audit-log-summary');
      const moreBtn = byId('audit-log-more');
      if (reset) {
        auditOverviewRows = [];
        auditOverviewCursor = null;
        auditOverviewHasMore = false;
        if (listEl) listEl.innerHTML = '<div class="py-8 text-center text-slate-400 font-bold text-sm">載入最近修改紀錄中…</div>';
      }
      if (moreBtn) { moreBtn.disabled = true; moreBtn.textContent = '載入中…'; }
      try {
        let q = firestoreDb.collection('mr_mahjong_audit').orderBy('at', 'desc').limit(40);
        if (!reset && auditOverviewCursor) q = q.startAfter(auditOverviewCursor);
        const snap = await q.get(server);
        if (!currentSession(session)) return;
        const docs = snap.docs;
        if (docs.length) auditOverviewCursor = docs[docs.length - 1];
        auditOverviewHasMore = docs.length === 40;
        const seen = new Set(auditOverviewRows.map(x => x._docId));
        docs.forEach(d => {
          if (!seen.has(d.id)) auditOverviewRows.push({ _docId: d.id, ...d.data() });
        });
        renderRecentAuditLog();
      } catch (err) {
        if (!currentSession(session)) return;
        console.warn('讀取最近修改紀錄失敗', err);
        if (listEl) listEl.innerHTML = '<div class="py-8 text-center text-rose-600 font-bold text-sm">讀取修改紀錄失敗，請確認網路後按重新整理。</div>';
        if (sumEl) sumEl.textContent = '';
      } finally {
        auditOverviewLoading = false;
        if (moreBtn) {
          moreBtn.disabled = false;
          moreBtn.textContent = '載入更多紀錄';
          moreBtn.classList.toggle('hidden', !auditOverviewHasMore);
        }
      }
    }

    function renderRecentAuditLog() {
      const listEl = byId('audit-log-list');
      const sumEl = byId('audit-log-summary');
      if (!listEl) return;
      const kw = String(byId('audit-log-search')?.value || '').trim().toLowerCase();
      const filtered = auditOverviewRows.filter(item => {
        if (!kw) return true;
        const hay = [item.orderId, item.actor, item.changes].map(v => String(v || '').toLowerCase()).join(' ');
        return hay.includes(kw);
      });
      if (sumEl) sumEl.textContent = '顯示 ' + filtered.length + ' 筆' + (kw ? '符合篩選' : '（共已載入 ' + auditOverviewRows.length + ' 筆）');
      if (!filtered.length) {
        listEl.innerHTML = '<div class="py-10 text-center text-slate-400 font-bold text-sm">' +
          (kw ? '查無符合關鍵字的修改紀錄。' : '目前尚無訂單修改紀錄。') + '</div>';
        return;
      }
      listEl.innerHTML = filtered.map(item => {
        const parsed = typeof parseAuditChanges === 'function' ? parseAuditChanges(item.changes) : [{ text: String(item.changes || '') }];
        const bullets = parsed.map(c => c.label
          ? '<li class="text-xs font-bold text-slate-700"><span class="text-[#0F2B5B] font-black">' + escapeHtml(c.label) + '：</span><span class="text-slate-400 line-through">' + escapeHtml(c.from || '空白') + '</span> → <span class="text-emerald-700 font-black">' + escapeHtml(c.to || '空白') + '</span></li>'
          : '<li class="text-xs font-bold text-slate-700">' + escapeHtml(c.text || '') + '</li>'
        ).join('');
        const timeText = item.at ? new Date(Number(item.at)).toLocaleString('zh-TW', { hour12: false }) : '時間不明';
        const oid = String(item.orderId || '');
        return '<div class="audit-overview-card">' +
          '<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<span class="font-mono text-xs font-black text-[#0F2B5B] bg-amber-100 px-2 py-0.5 rounded-lg">' + escapeHtml(oid || '未記錄單號') + '</span>' +
              '<span class="text-xs font-black text-slate-800">👤 ' + escapeHtml(item.actor || '未知人員') + '</span>' +
              (item.revision ? '<span class="text-[11px] font-bold text-slate-400">第 ' + Number(item.revision) + ' 版</span>' : '') +
            '</div>' +
            '<div class="flex items-center gap-2">' +
              '<span class="text-[11px] font-bold text-slate-400">' + escapeHtml(timeText) + '</span>' +
              (oid ? '<button type="button" onclick="jumpToAdminOrder(\'' + escJs(oid) + '\')" class="px-2.5 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 text-[11px] font-black">查看訂單 →</button>' : '') +
            '</div>' +
          '</div>' +
          '<ul class="mt-2 space-y-1 list-disc pl-5">' + (bullets || '<li class="text-xs text-slate-500">更新訂單資料</li>') + '</ul>' +
        '</div>';
      }).join('');
    }

    // ===== startup.js =====
    // ==================== 啟動初始化 ====================
    function syncStickyHeaderOffset() {
      const hdr = document.getElementById('app-header');
      if (hdr && hdr.offsetHeight > 0) document.documentElement.style.setProperty('--app-header-h', hdr.offsetHeight + 'px');
    }

    function updateResponsiveDeviceLayout() {
      const w = window.innerWidth || document.documentElement.clientWidth || 1024;
      const mode = w < 640 ? 'mobile' : (w < 1024 ? 'tablet' : 'desktop');
      document.documentElement.setAttribute('data-device', mode);
      syncStickyHeaderOffset();
    }

    window.addEventListener('resize', updateResponsiveDeviceLayout);

    async function reloadPending(){
      if(!isAdmin())return;
      try{
        const fresh=await getPages(collection().where('status','==','pending'));
        for(const [id,o] of recordMap)if(o.status==='pending')recordMap.delete(id);
        mergeOrdersIntoMemory(fresh);renderOrdersGrid();showToast('待安裝清單已更新');
      }catch(err){showFailure(err)}
    }

    window.addEventListener('DOMContentLoaded', () => {
      updateResponsiveDeviceLayout();
      if (typeof updateOnlineBanner === 'function') updateOnlineBanner();
      const loginLogoEl = document.getElementById('login-logo-holder');
      if (loginLogoEl) loginLogoEl.innerHTML = getMrMahjongLogoSVG(180, true);
      const paperLogoEl = document.getElementById('paper-header-logo');
      if (paperLogoEl) paperLogoEl.innerHTML = getMrMahjongLogoSVG(74, false);
      safeStorage.removeItem(KEYS.ORDERS);safeStorage.removeItem(KEYS.GDRIVE_TOKEN);
      try{
        initFirebaseServices();
        firebaseAuth.onAuthStateChanged(user=>{
          clearSession();
          if(user)loadUserProfileAndStartSession(user,true);
        });
      }catch(err){showAlertModal('無法啟動登入','請確認網路可載入 Firebase 後重新整理。')}
    });



