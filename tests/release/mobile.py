from playwright.sync_api import sync_playwright
from pathlib import Path
import re
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__("os").environ.get("CHROME_BIN"),args=['--no-sandbox'])
 for width,height in [(375,667),(740,320),(1366,768)]:
  p=b.new_page(viewport={'width':width,'height':height},has_touch=True)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/*',lambda r:r.abort() if not r.request.url.startswith('file:') else r.continue_())
  p.goto(Path('index.html').resolve().as_uri())
  p.evaluate("""()=>{
    for(const d of document.querySelectorAll('[id$="-modal"]'))closeModal(d.id);
    currentUser={role:'super_admin',id:'me',name:'Demo'};
    document.body.style.minHeight='4000px';window.scrollTo(0,900);
    notificationsList=Array.from({length:100},(_,i)=>({id:'n'+i,createdAt:Date.now(),body:'測試'.repeat(50),title:'通知'+i}));
    openNotifModal()
  }""")
  print(width,p.evaluate("""()=>{const el=byId('notif-list'),r=el.getBoundingClientRect();return [r.top,r.bottom,el.clientHeight,el.scrollHeight,document.body.style.position,byId('notif-foot').getBoundingClientRect().bottom]}"""))
  assert p.evaluate("byId('notif-list').clientHeight>0&&byId('notif-foot').getBoundingClientRect().bottom<=innerHeight&&document.body.style.position==='fixed'")
  print(p.evaluate("byId('notice-title').textContent"))
  print(p.evaluate("document.elementsFromPoint(innerWidth/2,innerHeight/2).slice(0,7).map(el=>[el.tagName,el.id,el.className.slice(0,28)])"))
  p.mouse.move(width//2,height//2);p.mouse.wheel(0,570)
  for _ in range(45):
   if p.evaluate("byId('notif-list').scrollTop>0"):break
   p.evaluate("()=>new Promise(r=>requestAnimationFrame(r))")
  assert p.evaluate("byId('notif-list').scrollTop>0");assert p.evaluate("document.body.style.top==='-900px'")
  p.evaluate("byId('notif-list').scrollTop=999999")
  p.get_by_text('回頂端',exact=True).click(timeout=2000)
  assert p.evaluate("byId('notif-list').scrollTop===0")
  p.evaluate("closeModal('notif-modal')")
  assert p.evaluate('scrollY===900')
  p.evaluate("""async()=>{
    const id='sample-multiple',saved=persistOrdersAndSync,refresh=refreshAllViews;
    const input=document.createElement('input');input.id='adv-pay-'+id;input.type='number';document.body.append(input);
    try {
      refreshAllViews=()=>{};
      persistOrdersAndSync=async row=>{
        const before=recordMap.get(id);
        if((before.advanceLedger||[]).length!==row.advanceLedger.length-1)throw Error('source modified before commit');
        recordMap.set(id,row);return true;
      };
      recordMap.set(id,{id,missingAccessories:['配件一']});
      input.value=300;await resolveMissingAccessories(id);
      const first=recordMap.get(id);
      recordMap.set(id,{...first,missingAccessories:['配件二']});
      input.value=500;await resolveMissingAccessories(id);
      const last=recordMap.get(id);
      if(first.advanceLedger.length!==1||last.advanceLedger.length!==2||last.missingAdvanceAmount!==800)throw Error('two advances');
    } finally {input.remove();recordMap.delete(id);persistOrdersAndSync=saved;refreshAllViews=refresh}
  }""")
  p.evaluate("""()=>{
    const base={techKey:'ajie',payment:'現金',completedDate:'2026-12-14',total:15000,addons:[],chairModel:'無',model:'升降茶几'};
    const rows=['台中市北屯區','宜蘭縣宜蘭市','苗栗縣苗栗市','雲林縣斗六市','南投縣南投市','彰化縣彰化市'].map(address=>({...base,address}));
    const table=reconTable(rows,'12月');
    if(table.rows.some(x=>x.install!==0||x.net!==15000||!x.notes.includes('跨區裝機費 0 元')))throw Error('cross region');
    const pack=xlsxPackBlob;
    try {
      xlsxPackBlob=(_,xml)=>xml;
      const xml=buildReconXlsxBlob(null,table);
      if(!xml.includes('<c r="G2" s="6"><v>0</v></c>'))throw Error('fee display');
    } finally {xlsxPackBlob=pack}
    const legacy={missingAdvanceAmount:300,missingResolvedDate:'2026-11-30'};
    const both={advanceLedger:[...advanceEntries(legacy),{day:'2026-12-01',amount:500}]};
    if(monthMoney(both,'2026-11')!==300||monthMoney(both,'2026-12')!==500)throw Error('ledger');
    if(reconDetails({...base,address:'新北市板橋區'},0).install!==3000)throw Error('normal fee');
  }""")
  p.evaluate("""async()=>{
   let cb;const docs=Array.from({length:92},(_,i)=>({id:'n'+i,data:()=>({title:'mock',createdAt:500-i})}));
   const q={where(){return this},orderBy(){return this},limit(){return this},onSnapshot(fn){cb=fn;fn({docs:docs.slice(0,50)})},startAfter(doc){return {get:async()=>({docs:docs.slice(docs.indexOf(doc)+1)})}}};
   firestoreDb={collection:()=>q};
   if(typeof Ops.retry!=='function')throw Error('missing retry handler');startNotificationListener(epoch);await new Promise(r=>setTimeout(r,50));
   if(notificationsList.length!==50)throw Error('page limit');await Ops.allNotices();
   if(notificationsList.length!==92)throw Error('history');
   cb({docs:[{id:'new',data:()=>({title:'t',createdAt:501})},...docs.slice(0,49)]});
   if(new Set(notificationsList.map(x=>x.id)).size!==93)throw Error('merge');
   firestoreDb={collection:()=>({where:()=>({limit:()=>({get:async()=>{throw Error('offline')}})})})};
   if(await verifyPhone('0912345678')!==null)throw Error('fail closed');
   byId('opfind').value='R-0001';
   if(!Ops.filter({recordId:'R-0001'}))throw Error('repair id');
   byId('opfind').value='';
   if(!appointmentClash('14:00','16:00','15:00','')||appointmentClash('14:00','16:00','16:00',''))throw Error('appointment window');
   if(fieldTime({dispatchedToTechId:'x',isSpecificTime:true,installTime:'16:00'})!=='16:00')throw Error('time fallback');
   const pending=[];
   firestoreDb={collection:()=>({where(){return this},limit(){return this},get:()=>new Promise(done=>pending.push(done))})};
   const first=openOrderRepairs('MR-20261229-001'),second=openOrderRepairs('MR-20261229-002');
   pending[1]({docs:[],size:0});await second;
   const expected=byId('repair-output').textContent;
   pending[0]({docs:[{id:'old',data:()=>({})}],size:1});await first;
   if(!expected.includes('查無')||byId('repair-output').textContent!==expected)throw Error('stale repair response');
   const origOpenRepairs=openOrderRepairs,origSwitch=switchTab,origMark=markNotificationRead;
   let jumped='';
   try{
    currentUser={role:'super_admin',id:'me',name:'Demo'};
    switchTab=()=>{};markNotificationRead=()=>{};
    openOrderRepairs=id=>{jumped=id};
    notificationsList=[{id:'nr1',orderId:'MR-20261228-001',recordId:'R-20261228-001',readBy:[]}];
    await openOrderFromNotification('nr1');
    if(jumped!=='MR-20261228-001')throw Error('repair notification jump');
   }finally{openOrderRepairs=origOpenRepairs;switchTab=origSwitch;markNotificationRead=origMark}
   currentUser={role:'tech',techLevel:'master',techKey:'ajie',id:'m1',name:'阿杰'};
   visitDay='2026-12-28';visitWho='';visitPlan=0;
   orders=[
    {id:'MR-20261228-101',status:'pending',techKey:'ajie',isSpecificTime:true,installDate:'2026-12-28',customerName:'新單'},
    {id:'MR-20261228-102',status:'pending',techKey:'ajie',dispatchedToTechId:'',isSpecificTime:true,installDate:'2026-12-28',customerName:'收回單'}
   ];
   fieldCalendar();
   const unassignedHeaders=[...byId('aj-calendar').querySelectorAll('.row > b')].filter(el=>el.textContent==='尚未指定師傅');
   if(unassignedHeaders.length!==1)throw Error('duplicate unassigned calendar groups: '+unassignedHeaders.length);
   currentUser={role:'super_admin',id:'me',name:'Demo'};
   authorizedUsersDirectory=[{uid:'me',name:'Demo',role:'super_admin',disabled:false},{uid:'off1',name:'離職師傅',role:'tech',techKey:'ajie',techLevel:'sub',disabled:true}];
   firestoreDb={collection:()=>({orderBy(){return this},limit(){return this},get:async()=>({docs:[{id:'j1',data:()=>({owner:'off1',orderId:'MR-20261228-101',revision:2,state:'queued',at:Date.now()})}]})})};
   await Ops.show('jobs');
   if(!byId('opbody').textContent.includes('原操作人已停權或移出'))throw Error('disabled owner job note');
  }""")
  gp=b.new_page(viewport={'width':width,'height':height},has_touch=True)
  gerrs=[]
  gp.on('pageerror',lambda e:gerrs.append(str(e)))
  gp.goto(Path('guide.html').resolve().as_uri())
  assert not gerrs, gerrs
  assert gp.locator('details').count()==25
  gp.fill('#q','補寄')
  assert gp.locator('details:not([hidden])').count()>=2
  gp.fill('#q','完全不存在關鍵字xyz999')
  assert gp.locator('details:not([hidden])').count()==0 and not gp.locator('#empty').is_hidden()
  gp.click('#expand')
  assert gp.locator('details[open]').count()==25
  printed=gp.evaluate("()=>{let n=0;window.print=()=>{n++};document.querySelector('#print').click();return [n,document.querySelectorAll('details[open]').length]}")
  assert printed==[1,25], printed
  gp.close()
  assert not errors,errors
  p.close()

