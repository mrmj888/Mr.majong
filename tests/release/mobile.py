from playwright.sync_api import sync_playwright
from pathlib import Path
import re
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__("os").environ.get("CHROME_BIN"),args=['--no-sandbox'])
 for width,height in [(375,667),(740,320),(1366,768)]:
  p=b.new_page(viewport={'width':width,'height':height},has_touch=True)
  p.on('pageerror',lambda e:print('ERROR',e))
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
  }""")
  p.close()
