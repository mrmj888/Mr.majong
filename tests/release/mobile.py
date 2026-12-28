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
   let cb;const docs=Array.from({length:92},(_,i)=>({id:'n'+i,data:()=>({title:'mock',createdAt:500-i})}));
   const q={where(){return this},orderBy(){return this},limit(){return this},onSnapshot(fn){cb=fn;fn({docs:docs.slice(0,50)})},startAfter(doc){return {get:async()=>({docs:docs.slice(docs.indexOf(doc)+1)})}}};
   firestoreDb={collection:()=>q};
   if(typeof Ops.retry!=='function')throw Error('missing retry handler');startNotificationListener(epoch);await new Promise(r=>setTimeout(r,50));
   if(notificationsList.length!==92)throw Error('history');
   cb({docs:[{id:'new',data:()=>({title:'t',createdAt:501})},...docs.slice(0,49)]});
   if(new Set(notificationsList.map(x=>x.id)).size!==93)throw Error('merge');
   firestoreDb={collection:()=>({where:()=>({limit:()=>({get:async()=>{throw Error('offline')}})})})};
   if(await verifyPhone('0912345678')!==null)throw Error('fail closed');
  }""")
  p.close()
