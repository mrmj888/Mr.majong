"""Run from repo root with a fresh demo-erp emulator. No production calls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,urllib.request,json
def seed(path,**values):
 fields={k:{'integerValue' if type(v)==int else 'booleanValue' if type(v)==bool else 'stringValue':v} for k,v in values.items()}
 url='http://127.0.0.1:8464/v1/projects/demo-erp/databases/(default)/documents/'+path
 urllib.request.urlopen(urllib.request.Request(url,data=json.dumps(dict(fields=fields)).encode(),method='PATCH',headers={'Authorization':'Bearer owner','Content-Type':'application/json'})).close()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox'])
 p=b.new_page(bypass_csp=True)
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','http://127.0.0.1:8464/')) else r.abort())
 p.goto(Path('index.html').resolve().as_uri())
 for n in ['app','firestore']:p.add_script_tag(path='node_modules/firebase/firebase-'+n+'-compat.js')
 for i,role in enumerate(['master','sub','admin','super_admin','unassigned','cross','locked','disabled']):
  id='MR-20261228-00'+str(i)
  uid='tester'+str(i)
  seed('mr_mahjong_users/'+uid,name='test',role=role if 'admin' in role else 'tech',techKey='ajie',techLevel='sub' if role in ('sub','unassigned') else 'master',disabled=role=='disabled')
  seed('mr_mahjong_orders/'+id,id=id,techKey='aqi' if role=='cross' else 'ajie',dispatchedToTechId='other' if role=='unassigned' else uid,status='pending',payment='現金',total=5000,revision=1,date='2026-12-28',address='新北市板橋區',phone='0900000000',customerName='test')
  seed('mr_ops/locks',**{'2026-12':role=='locked','2026-11':True})
  result=p.evaluate("""async ([id,uid,role])=>{
   const admin=role.includes('admin');
   currentUser={role:admin?role:'tech',techLevel:role==='sub'?'sub':'master',techKey:'ajie',id:uid,name:'test'};
   firestoreDb=firebase.initializeApp({projectId:'demo-erp'},uid).firestore();
   firestoreDb.useEmulator('127.0.0.1',8464,{mockUserToken:{sub:uid}});
   gdriveWebhookUrl='https://script.google.com/macros/s/test/exec';
   const ref=collection().doc(id), fn=sendTechEditNotification;
   try{
    let original=snapshotOrder(await ref.get());
    if(role==='locked')return await persistOrdersAndSync({...original,notes:'change'},original,false,'tech_edited_order')?'unexpected':'locked';
    const jobs=()=>firestoreDb.collection('mr_backups').where('owner','==',uid).get();
    if(!admin){
      const db=firestoreDb;
      let attempts=0;
      firestoreDb={collection:()=>({doc:()=>({id:'test'})}),batch:()=>({set(){},async commit(){attempts++;throw Object.assign(Error('offline'),{code:'unavailable'})}})};
      const caught=await fn(original,['missingAccessories'],'test').then(()=>false,()=>true);
      firestoreDb=db;
      if(!caught||attempts!==2)throw Error('notification failures hidden');
      await persistOrdersAndSync({...original},original,false,'tech_edited_order');
      if(!(await jobs()).empty)throw Error('phantom backup');
    }else{
      activeTabName='create';const field=byId('in-customer-name');
      for(let j=0;j<2;j++){
        field.value='demo'+j;field.dispatchEvent(new Event('input',{bubbles:true}));Ops.save();
        await Ops.listDrafts();byId('draft-picker').close();await new Promise(r=>setTimeout(r,60));
        if(!j){window.confirm=()=>true;Ops.newDraft()}
      }
      const doc=await firestoreDb.doc('mr_drafts/'+uid).get();
      if(Object.keys(doc.data().slots).length!==2)throw Error('two drafts expected');
      Ops.reset()
    }
    if(!admin){
      const protectedKeys=[{completedByTechId:'other'},{dispatchedToTechId:'other'},{techKey:'other'},{missingAdvanceAmount:10}];
      if(role==='sub')protectedKeys.push(...['customerName','address','phone','notes','missingAccessories'].map(k=>({[k]:'other',payment:'銀行轉帳',paymentRevision:2})),{payment:'刷卡',paymentRevision:2,total:1});
      for(const patch of protectedKeys){
        try{await ref.update({...patch,revision:2,updatedAt:Date.now(),updatedBy:uid});throw Error('protected field allowed')}
        catch(err){if(err.code!=='permission-denied')throw err}
      }
    }else{
      try{await ref.update({missingResolvedDate:'2026-11-12',advanceLedger:[{day:'2026-11-12',amount:5}],missingAdvanceAmount:5});throw Error('locked advance allowed')}
      catch(err){if(err.code!=='permission-denied')throw err}
    }
    const event=admin?'admin_edited_order':'tech_edited_order';
    for(let j=0;j<2;j++){
      original=snapshotOrder(await ref.get());
      let draft={...original,installDate:'2026-12-31',isSpecificTime:true,installTime:'16:00',timeSlots:['中'],notes:'sample'+j,tiles:['10','23'],missingAccessories:[],oldMachineRecycle:'無',installEndTime:'',payment:'銀行轉帳'};
      if(role==='sub'){
        orders=[original];
        const card=document.createElement('div');card.innerHTML=renderTechOrderCard(original,false);
        const edit=card.querySelector('button[onclick^="openEditOrderModal"]');
        if(!card.querySelector('[onclick^="editSubNotes"]')||edit||!card.querySelector('select[aria-label="切換付款方式"]')||card.querySelector('[onchange^="toggleMissingAccessory"]'))throw Error('sub controls');
        draft={...original,payment:j?'銀行轉帳':'刷卡',paySurcharge:j?0:1600,total:j?5000:6600};
      }else if(role==='master'){
        orders=[original];const card=document.createElement('div');card.innerHTML=renderTechOrderCard(original,false);
        const edit=card.querySelector('button[onclick^="openEditOrderModal"]');
        document.body.append(card);edit.click();
        for(const key of ['ed-name','ed-address','ed-phone','ed-pay']){
          if(!byId(key)||byId(key).disabled||byId(key).readOnly)throw Error('Blocked '+key);
        }
        Object.assign(draft,{customerName:'測試客戶'+j,address:'新北市板橋區測試路'+(j+1)+'號',phone:'091234567'+j,payment:j?'現金':'銀行轉帳'});
        closeModal('edit-order-modal');card.remove();
      }
      if(role==='sub'){
        const {total,paySurcharge,formulaStr}=calculateOrderTotal(draft,original).stored;
        Object.assign(draft,{total,paySurcharge,formulaStr});
      }else validateOrder(draft);
      if(!await persistOrdersAndSync(draft,original,false,event))throw Error('save '+role);
      const stored=(await ref.get()).data();
      for(const k of ['customerName','address','phone','payment'])if(stored[k]!==draft[k])throw Error('Not saved '+k);
      deliveryPayload=async()=>({});postWebhook=async()=>{epoch++;return {driveCount:1}};
      await Ops.dispatch(draft,event);
      if(!(await jobs()).empty)throw Error('acknowledged backup not cleared');
    }
    if(role==='sub'){
      const before=snapshotOrder(await ref.get());
      recordMap.set(id,before);editSubNotes(id);
      const dlg=byId('sub-notes');
      dlg.querySelector('textarea').value='到達前請先聯繫';
      renderTechWorkspace=()=>{};queueDelivery=()=>{};
      await dlg.querySelector('button.primary').onclick();
      const after=(await ref.get()).data();
      if(after.notes!=='到達前請先聯繫'||after.total!==before.total||after.payment!==before.payment)throw Error('note edit');
      for(const patch of [{notes:'a'.repeat(1001)},{notes:'ok',address:'changed'}]){
        try{await ref.update({...patch,revision:after.revision+1,updatedAt:Date.now(),updatedBy:uid});throw Error('invalid note accepted')}
        catch(err){if(err.code!=='permission-denied')throw err}
      }
    }
    return 'saved'
   }catch(e){if(e.code==='permission-denied')return 'denied';throw e}
   finally{sendTechEditNotification=fn;await firestoreDb.terminate()}
  }""",[id,uid,role])
  if i==1:
   path='http://127.0.0.1:8464/v1/projects/demo-erp/databases/(default)/documents/mr_mahjong_notifications'
   notices=[d['fields'] for d in json.load(urllib.request.urlopen(urllib.request.Request(path,headers={'Authorization':'Bearer owner'})))['documents']]
   def channels(actor):return sorted(n['targetChannel']['stringValue'] for n in notices if n['actorUid']['stringValue']==actor)
   assert channels('tester0')==['admin']*2
   assert channels('tester1')==['admin']*3+['team:ajie']*3
   assert sorted(n['type']['stringValue'] for n in notices if n['actorUid']['stringValue']=='tester1')==['order_edited']*2+['payment_changed']*4
  print(role,result)
  assert result==('saved' if i<4 else 'locked' if role=='locked' else 'denied')
