    // ===== settings.js =====
    // ==================== 核心 Firebase 設定（無任何硬編碼密碼） ====================
    const CORE_FIREBASE_CONFIG = {
      apiKey: "AIzaSyART2CaesRPI3utRizskKiH3MMx-YyTAKY",
      authDomain: "mr-majong.firebaseapp.com",
      projectId: "mr-majong",
      storageBucket: "mr-majong.firebasestorage.app",
      messagingSenderId: "435057749445",
      appId: "1:435057749445:web:4984470499141f04886fac",
      measurementId: "G-642T0BSMP9"
    };

    const AUTH_EMAIL_DOMAIN = '@mrmajong.local';

    // ==================== 安全儲存層 ====================
    const memoryFallbackStore = {};
    const safeStorage = {
      getItem(key) {
        try { return window.localStorage.getItem(key); } catch (e) { return memoryFallbackStore[key] || null; }
      },
      setItem(key, val) {
        memoryFallbackStore[key] = String(val);
        try { window.localStorage.setItem(key, String(val)); } catch (e) {}
      },
      removeItem(key) {
        delete memoryFallbackStore[key];
        try { window.localStorage.removeItem(key); } catch (e) {}
      }
    };

    const KEYS = {
      ORDERS: 'mrmj_orders_v13',
      GDRIVE_TOKEN: 'mrmj_gdrive_token_v13'
    };

    // ==================== 1～23 號麻將牌色票資料庫 ====================
    const DEFAULT_TILES_23 = [
      { num: 1, name: '紫', hex: '#9D85D6', textLight: true, inStock: true },
      { num: 2, name: '灰', hex: '#7D848D', textLight: true, inStock: true },
      { num: 3, name: '牙黃', hex: '#F3E8C8', textLight: false, inStock: true },
      { num: 4, name: '金黃', hex: '#E5A93B', textLight: false, inStock: true },
      { num: 5, name: '奶茶', hex: '#C2A385', textLight: false, inStock: true },
      { num: 6, name: '藏青', hex: '#1B3B6F', textLight: true, inStock: true },
      { num: 7, name: '粉紫', hex: '#C6B1E1', textLight: false, inStock: true },
      { num: 8, name: '桃粉', hex: '#D95B96', textLight: true, inStock: true },
      { num: 9, name: '碧玉', hex: '#8FD6B8', textLight: false, inStock: true },
      { num: 10, name: '粉玉', hex: '#F4B6D2', textLight: false, inStock: true },
      { num: 11, name: '青玉', hex: '#B5E2E2', textLight: false, inStock: true },
      { num: 12, name: '翠綠', hex: '#239B56', textLight: true, inStock: true },
      { num: 13, name: '果綠', hex: '#82D649', textLight: false, inStock: true },
      { num: 14, name: '粉', hex: '#F7A8C4', textLight: false, inStock: true },
      { num: 15, name: 'Tiffany綠', hex: '#76D7D4', textLight: false, inStock: true },
      { num: 16, name: '藍', hex: '#5482D6', textLight: true, inStock: true },
      { num: 17, name: '綠', hex: '#689F45', textLight: true, inStock: true },
      { num: 18, name: '黑', hex: '#17191C', textLight: true, inStock: true },
      { num: 19, name: '白', hex: '#F8FAFC', textLight: false, inStock: true },
      { num: 20, name: '紅', hex: '#C82829', textLight: true, inStock: true },
      { num: 21, name: '橘', hex: '#F28522', textLight: true, inStock: true },
      { num: 22, name: '藍玉', hex: '#9EC5E8', textLight: false, inStock: true },
      { num: 23, name: '白玉', hex: '#EAECEF', textLight: false, inStock: true }
    ];

    const DEFAULT_CATALOG = {
      models: [
        { name: '過山車', price: 26800 },
        { name: '斜口機', price: 22800 }
      ],
      colors: [
        { name: '黑色', price: 0 },
        { name: '灰色', price: 0 },
        { name: '白色', price: 0 }
      ],
      styles: [
        { name: '折疊款', price: 0 },
        { name: '餐桌款', price: 1000 }
      ],
      legs: [
        { name: '迷你摺疊腳', price: 2500 },
        { name: '餐桌輪', price: 500 }
      ],
      chairs: [
        { name: '一號椅', price: 0 },
        { name: '二號椅', price: 0 },
        { name: '六號椅', price: 1200 }
      ],
      addons: [
        { name: '邊框燈', price: 2000 },
        { name: '麻將椅', price: 1500 },
        { name: '大桌板', price: 1200 },
        { name: '小桌板', price: 800 },
        { name: '旋轉茶几', price: 1800 },
        { name: 'A5', price: 1500 },
        { name: '麻將加購', price: 1000 }
      ]
    };

    const DEFAULT_COMBO_RULES = [
      {
        id: 'combo_1',
        name: '迷你摺疊腳＋邊框燈 兩件套組優惠',
        legName: '迷你摺疊腳',
        addonName: '邊框燈',
        bundlePrice: 3000
      }
    ];

    const DEFAULT_STD_ACCESSORIES = [
      '麻將兩副', '牌尺一副', '撲克牌一副', '抽位卡一副',
      '風向球一顆', '清潔刷一支', '防塵巾一塊', '專用茶几一對',
      '鋼化玻璃桌板', '麻將專用收納袋', '連莊骰一顆', '籌碼一套'
    ];

    let stdAccessoriesList = [...DEFAULT_STD_ACCESSORIES];

    function getAllKnownStdAccessories(orderObj) {
      const merged = [...stdAccessoriesList];
      if (orderObj && Array.isArray(orderObj.stdAccessories)) {
        orderObj.stdAccessories.forEach(item => {
          if (item && !merged.includes(item)) merged.push(item);
        });
      }
      return merged;
    }

    function addNewStdAccessoryItem(rawName) {
      const clean = String(rawName || '').trim();
      if (!clean) return false;
      if (!stdAccessoriesList.includes(clean)) stdAccessoriesList.push(clean);
      if (!orderDraft.stdAccessories.includes(clean)) orderDraft.stdAccessories.push(clean);
      return true;
    }

    function renameStdAccessoryItem(oldName, rawNewName) {
      const nextName = String(rawNewName || '').trim();
      if (!nextName || nextName === oldName) return false;
      const idx = stdAccessoriesList.indexOf(oldName);
      if (idx !== -1) {
        if (stdAccessoriesList.includes(nextName) && stdAccessoriesList[idx] !== nextName) {
          stdAccessoriesList.splice(idx, 1);
        } else {
          stdAccessoriesList[idx] = nextName;
        }
      } else if (!stdAccessoriesList.includes(nextName)) {
        stdAccessoriesList.push(nextName);
      }
      const dIdx = orderDraft.stdAccessories.indexOf(oldName);
      if (dIdx !== -1) {
        if (orderDraft.stdAccessories.includes(nextName) && orderDraft.stdAccessories[dIdx] !== nextName) {
          orderDraft.stdAccessories.splice(dIdx, 1);
        } else {
          orderDraft.stdAccessories[dIdx] = nextName;
        }
      }
      return true;
    }

    // ==================== 全域狀態 ====================
    let authorizedUsersDirectory = [];
    let currentUser = null,explicitLogin=false;
    let cardSurcharge = 1600;
    let installmentSurcharge = 2000;
    let catalog = JSON.parse(JSON.stringify(DEFAULT_CATALOG));
    let comboRules = JSON.parse(JSON.stringify(DEFAULT_COMBO_RULES));
    let techTilesMap = {
      ajie: JSON.parse(JSON.stringify(DEFAULT_TILES_23)),
      aqi: JSON.parse(JSON.stringify(DEFAULT_TILES_23))
    };
    let orders = [];
    let announcementText = '';
    let gdriveWebhookUrl = '';
    let gdriveUploadMode = 'both';
    let tileClickTarget = 0;

    let currentStatusFilter = 'all';
    let activeTabName = 'create';
    let editingOrderId = null;

    let firebaseApp = null;
    let firebaseAuth = null;
    let firestoreDb = null;

    let orderDraft = {
      model: '過山車',
      color: '黑色',
      style: '折疊款',
      leg: '迷你摺疊腳',
      chairModel: '',
      stdAccessories: [...stdAccessoriesList],
      addons: [],
      addonQuantities: {},
      tiles: ['', ''],
      shippingFee: 0,
      floorFee: 0,
      payment: '現金',
      discountAmount: 0,
      isSpecificTime: false,
      timeSlots: [],
      manualTech: 'auto'
    };

    function isCountableAddon(name) {
      const n = String(name || '').trim();
      return n.includes('旋轉茶几') || n.toUpperCase().includes('A5') || n.includes('麻將加購') || n.includes('加購麻將');
    }

    function isMahjongExtraAddon(name) {
      const n = String(name || '').trim();
      return n.includes('麻將加購') || n.includes('加購麻將');
    }

    function getAddonQty(name, addonsArr, qtyMap) {
      if (qtyMap && typeof qtyMap[name] === 'number' && qtyMap[name] > 0) return Math.min(20,Math.floor(qtyMap[name]));
      return (Array.isArray(addonsArr) && addonsArr.includes(name)) ? 1 : 0;
    }

    function getExtraMahjongQty(addonsArr, qtyMap) {
      let extra = 0;
      const seen = new Set();
      if (qtyMap) {
        for (const [k, v] of Object.entries(qtyMap)) {
          if (isMahjongExtraAddon(k) && Number(v) > 0) {
            extra += Math.min(20,Math.floor(Number(v)));
            seen.add(k);
          }
        }
      }
      if (Array.isArray(addonsArr)) {
        for (const name of addonsArr) {
          if (isMahjongExtraAddon(name) && !seen.has(name)) extra += 1;
        }
      }
      return extra;
    }

    function getTotalTileSlots(addonsArr, qtyMap) {
      return 2 + getExtraMahjongQty(addonsArr, qtyMap);
    }

    function getOrderTilesArray(o) {
      if (Array.isArray(o.tiles) && o.tiles.length > 0) return o.tiles;
      return [o.tile1 || '', o.tile2 || ''];
    }

    function formatOrderAddonsDisplay(o) {
      const list = Array.isArray(o.addons) ? o.addons : [];
      if (list.length === 0) return '';
      const qMap = o.addonQuantities || {};
      return list.map(name => {
        const q = getAddonQty(name, list, qMap);
        return (isCountableAddon(name) || q > 1) ? (name + ' x' + q) : name;
      }).join('、');
    }

    // 麻將椅只有三種：一號椅、二號椅、六號椅（舊名稱「一般椅」＝一號椅，「無」＝不選）
    const CHAIR_NAMES = ['一號椅', '二號椅', '六號椅'];
    function normalizeChairName(name) {
      const n = String(name || '').trim();
      if (!n || n === '無') return '';
      if (n === '一般椅' || n === '1號椅') return '一號椅';
      if (n === '2號椅') return '二號椅';
      if (n === '6號椅') return '六號椅';
      return n;
    }
    function normalizeChairCatalog() {
      if (!catalog) return;
      const old = Array.isArray(catalog.chairs) ? catalog.chairs : [];
      const priceOf = (nm) => {
        const hit = old.find(c => normalizeChairName(c && c.name) === nm);
        return hit ? Number(hit.price || 0) : 0;
      };
      catalog.chairs = CHAIR_NAMES.map(nm => ({ ...old.find(c=>normalizeChairName(c.name)===nm),name:nm,price:priceOf(nm) }));
    }
    function getChairStock(techKey) {
      const all = (techTilesMap && techTilesMap.chairStock) || {};
      const mine = all[techKey] || {};
      const out = {};
      CHAIR_NAMES.forEach(nm => { out[nm] = mine[nm] !== false; });
      return out;
    }

    function ensureRequiredAddonsInCatalog() {
      normalizeChairCatalog();
      if (!catalog || !Array.isArray(catalog.addons)) return;
      if (!catalog.addons.some(a => String(a.name).toUpperCase().includes('A5'))) {
        catalog.addons.push({ name: 'A5', price: 1500 });
      }
      if (!catalog.addons.some(a => isMahjongExtraAddon(a.name))) {
        catalog.addons.push({ name: '麻將加購', price: 1000 });
      }
    }

    function getMrMahjongLogoSVG(widthPx = 64, darkBg = false) {
      const filterCss = darkBg ? 'filter: brightness(0) invert(1);' : '';
      return '<img src="./logo.png?v=2" alt="Mr. 麻將 SHOP • SERVICE" style="width:' + Number(widthPx) + 'px; height:auto; display:block; object-fit:contain; ' + filterCss + '" />';
    }

    // 放進 HTML 屬性（例如 onclick="fn('...')"）內的 JS 字串專用：先做 JS 跳脫再做 HTML 跳脫，避免 XSS
    function escJs(str) {
      return escapeHtml(String(str ?? '').replace(/[\\'"\n\r<>&\u2028\u2029]/g, function (c) {
        return '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0');
      }));
    }

    async function getFirebaseIdTokenSafe() {
      try {
        return (firebaseAuth && firebaseAuth.currentUser) ? await firebaseAuth.currentUser.getIdToken() : '';
      } catch (e) { return ''; }
    }

    // ===== pricing.js =====

const byId=id=>document.getElementById(id);
const clone=o=>o && JSON.parse(JSON.stringify(o));
const assertInput=(ok,msg)=>{if(!ok) throw new Error(msg)};
const statusLabels={pending:'待安裝',completed:'已完工',cancelled:'已取消',archived:'已封存'};
function getTodayParts(){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const val=t=>parts.find(p=>p.type===t).value;
  return {y:val('year'),m:val('month'),d:val('day')};
}
function todayISO(){const {y,m,d}=getTodayParts();return [y,m,d].join('-')}
function realDate(day){
  if(!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day))return false;
  const d=new Date(day+'T00:00:00Z');
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===day;
}
function money(v,label='金額'){
  assertInput(v!==null && v!=='' && Number.isSafeInteger(Number(v))&&Number(v)>=0,label+'須為非負整數。');
  return Number(v);
}
function checkFields(root){
  const bad=byId(root).querySelector('input:invalid');
  if(bad){bad.reportValidity();throw Error('請檢查金額、日期或加購數量。')}
}
function validateOrder(o){
  assertInput(o.customerName?.trim()&&o.address?.trim()&&o.phone?.trim(),'請填寫顧客姓名、聯絡電話及安裝地址。');
  o.phone=o.phone.normalize('NFKC');
  assertInput(/^[+\d\s()\-]+(?:(?:分機|轉|#|ext\.?|x)\s*\d+)?$/i.test(o.phone)&&dialTW(o.phone).length>=7,'請確認聯絡電話（至少 7 碼）。');
  assertInput(realDate(o.date),'建單日期不存在，請檢查年月日。');
  const area=detectRegionAndTech(o.address);
  assertInput(!area.isUnsupported&&!area.unknown,'請確認配送地區，並在地址開頭填寫縣市。');
  if(o.isSpecificTime){
    assertInput(realDate(o.installDate),'指定裝機時請填寫有效日期。');
    assertInput(!o.installEndTime || (o.installTime && o.installTime<o.installEndTime),'結束時間必須晚於開始時間。');
  } else { Object.assign(o,{installDate:'',installTime:'',installEndTime:'',timeSlots:[]}); }
  o.phoneNormalized=dialTW(o.phone);
  money(o.total,'總額');
  return o;
}
function isParallelLeg(name) {
  return /^平行(?:式)?(?:[折摺]疊)?(?:桌)?腳$/.test(String(name||'').replace(/\s/g,''));
}
function isFoldingLeg(name) {
  return /折疊|摺疊/.test(name) || isParallelLeg(name);
}
function validateSpec(s){
  const folding=/折疊|摺疊/.test(s.style),foldLeg=isFoldingLeg(s.leg);
  if(folding)assertInput(foldLeg,'折疊款請搭配折疊腳。');
  if(/餐桌/.test(s.style))assertInput(!foldLeg&&!/升降茶几/.test(s.leg),'餐桌款與桌腳不相容。');
  if(/升降茶几/.test(s.style))assertInput(!foldLeg&&!/餐桌/.test(s.leg),'升降茶几與桌腳不相容。');
  if(folding||/餐桌/.test(s.style))assertInput(!(s.addons||[]).some(n=>n.includes('升降茶几')),'所選款式不適用升降茶几。');
}
const groups={model:'models',color:'colors',style:'styles',leg:'legs',chairModel:'chairs'};
function ensureProductIds(){
  for(const [key,list] of Object.entries(catalog)) if(Array.isArray(list)){
    list.forEach(p=>{if(!p.id)p.id=key+'-'+encodeURIComponent(p.name)});
  }
}
function orderCatalog(o){
  const out={};
  for(const [key,group] of [...Object.entries(groups),['addons','addons']]){
    const existing=key==='addons'?(o.addons||[]):[o[key]];
    out[group]=[...catalog[group]];
    for(const name of existing) if(name&&!out[group].some(p=>p.name===name))
      out[group].push({name,price:o.quote?.lines?.find(x=>x.group===group&&x.name===name)?.unit??'原成交價'});
  }
  return out;
}
function quantities(o){
  return (o.addons||[]).map(n=>[n,getAddonQty(n,o.addons,o.addonQuantities)]).sort(([a],[b])=>a.localeCompare(b));
}
function specKey(o){return JSON.stringify([...Object.keys(groups).map(k=>o[k]||''),quantities(o)])}
function paymentFee(payment){
  assertInput(['現金','銀行轉帳','刷卡','分期'].includes(payment),'付款方式無法辨識。');
  return money(payment==='刷卡'?cardSurcharge:payment==='分期'?installmentSurcharge:0,'付款加價');
}
// 只改聯絡資料、付款或樓層時沿用成交基準。更動商品時先試算，再要求確認。
function calculateOrderTotal(input,old=null,reprice=false){
  const same=old && !reprice && specKey(old)===specKey(input);
  const shipPrice=money(input.shippingFee??0,'運費'),floorPrice=money(input.floorFee??0,'樓層費');
  const manualDiscount=money(input.discountAmount??0,'折扣');
  const samePay=old && !reprice && input.payment===old.payment;
  const unknownFee=old && old.paySurcharge==null && ['刷卡','分期'].includes(old.payment);
  if(unknownFee&&!samePay&&!reprice)throw Error('舊單缺少原付款加價。請由門市核對後勾選「依現價重算」。');
  const paySurcharge=samePay?money(old.paySurcharge??0):paymentFee(input.payment);
  let quote, comboRes, machineAndChair=0,stylePrice=0,legPrice=0,addonsPrice=0;
  if(same){
    const net=money(old.total)+money(old.discountAmount??0)-money(old.shippingFee??0)-money(old.floorFee??0)-money(old.paySurcharge??0);
    assertInput(net>=0,'舊單金額與費用不符，請核對後重算。');
    quote={...old.quote,net,legacy:!old.quote||!!old.quote.legacy};
    comboRes={totalDiscount:old.comboDiscount||0,appliedNames:old.appliedCombos||[]};
  }else{
    validateSpec(input);ensureProductIds();
    const lines=[];
    function price(group,name,qty=1){
      const matches=catalog[group].filter(x=>x.name===name);
      assertInput(matches.length===1,'商品「'+(name||group)+'」已變更，請重新選擇。');
      assertInput(Number.isInteger(qty)&&qty>0&&qty<=20,'加購數量限 1 至 20 件。');
      const p=matches[0],unit=money(p.price,'商品單價');
      lines.push({group,id:p.id,name,unit,qty});
      return unit*qty;
    }
    machineAndChair=price('models',input.model)+price('colors',input.color)+(input.chairModel?price('chairs',input.chairModel):0);
    stylePrice=price('styles',input.style);legPrice=price('legs',input.leg);
    for(const [name,q] of quantities(input))addonsPrice+=price('addons',name,q);
    comboRes=calculateComboDiscount(input.leg,input.addons);
    const net=machineAndChair+stylePrice+legPrice+addonsPrice-money(comboRes.totalDiscount);
    quote={net,lines,legacy:false};
  }
  const gross=quote.net+shipPrice+floorPrice+paySurcharge;
  assertInput(manualDiscount<=gross,'折扣不可高於應收金額。');
  const grandTotal=money(gross-manualDiscount);
  const fmt=n=>n.toLocaleString('zh-TW');
  const items=quote.legacy?[quote.net]:[quote.net+Number(comboRes.totalDiscount)];
  const formulaStr=items.map(fmt).join(' + ')+(comboRes.totalDiscount&&!quote.legacy?' − '+fmt(comboRes.totalDiscount):'')+
    ' + '+fmt(shipPrice)+' + '+fmt(floorPrice)+' + '+fmt(paySurcharge)+' − '+fmt(manualDiscount)+' = '+fmt(grandTotal);
  return {quote,machineAndChair,stylePrice,legPrice,addonsPrice,comboRes,shipPrice,floorPrice,paySurcharge,manualDiscount,grandTotal,formulaStr,
    stored:{quote,comboDiscount:comboRes.totalDiscount,appliedCombos:comboRes.appliedNames,total:grandTotal,formulaStr,...(unknownFee&&samePay?{}:{paySurcharge})}};
}
function transitionOrder(o,next){
  if(o.status===next)return o;
  const date=todayISO();
  assertInput(statusLabels[next] && next!=='archived','狀態不正確。');
  Object.assign(o,{status:next,completedDate:'',cancelledDate:'',isTodayInstall:false,todayInstallDate:'',
    warrantyStartDate:'',warrantyEndDate:'',warrantyYears:0,completedByTechId:'',completedByTechName:''});
  if(next==='completed'){
    let end=(Number(date.slice(0,4))+1)+date.slice(4);
    if(!realDate(end))end=end.slice(0,8)+'28';
    Object.assign(o,{completedDate:date,warrantyStartDate:o.kinmenNoWarranty?'':date,
      warrantyEndDate:o.kinmenNoWarranty?'':end,warrantyYears:o.kinmenNoWarranty?0:1,
      completedByTechId:currentUser.role==='tech'?currentUser.id:'',
      completedByTechName:currentUser.role==='tech'?currentUser.name:''});
  } else {
    Object.assign(o,{dispatchedToTechId:'',dispatchedToTechName:'',dispatchedByTechName:'',dispatchedDate:'',visitDate:'',visitTime:'',visitSlot:''});
    if(next==='cancelled')o.cancelledDate=date;
  }
  return o;
}
function isTodayOrder(o){return !!o.isTodayInstall && (o.todayInstallDate||o.dispatchedDate)===todayISO()}

function newRequestId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}

    // ===== ui.js =====
    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    // ==================== 提示訊息與確認視窗 ====================
    function showToast(msg) {
      const box = document.getElementById('toast-box');
      const txt = document.getElementById('toast-msg');
      if (!box || !txt) return;
      txt.textContent = msg;
      if (typeof bottomOffsetForNotices === 'function') box.style.bottom = bottomOffsetForNotices();
      box.classList.remove('hidden');
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => box.classList.add('hidden'), 3600);
    }

    // 一般告知訊息改用下方小提示；內容很長（例如詳細錯誤說明）才用大視窗
    // 手機填單頁底部有「上一步／下一步」列，提示要浮在它上面
    function bottomOffsetForNotices() {
      const sec = document.getElementById('view-create');
      const onCreate = sec && !sec.classList.contains('hidden') && window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
      return onCreate ? 'calc(112px + env(safe-area-inset-bottom,0px))' : 'calc(16px + env(safe-area-inset-bottom,0px))';
    }
    function hideNotice() {
      const box = document.getElementById('notice-box');
      if (box) box.classList.add('hidden');
      clearTimeout(window.__noticeTimer);
    }
    function showAlertModal(title, body) {
      const text = String(body || '');
      const box = document.getElementById('notice-box');
      if (box && text.length <= 160) {
        document.getElementById('notice-title').textContent = title || '';
        document.getElementById('notice-body').textContent = text;
        const tb = document.getElementById('toast-box');
        if (tb) tb.classList.add('hidden');
        box.style.bottom = bottomOffsetForNotices();
        box.classList.remove('hidden');
        clearTimeout(window.__noticeTimer);
        window.__noticeTimer = setTimeout(hideNotice, Math.min(9000, 4000 + text.length * 60));
        return;
      }
      document.getElementById('alert-modal-title').textContent = title;
      document.getElementById('alert-modal-body').textContent = body;
      const m = document.getElementById('alert-modal');
      m.classList.remove('hidden');
      m.classList.add('flex');
    }

    let __confirmCancelResolver = null;
    function openConfirmModal(title, body, okLabel, okCls, onConfirm, onCancel) {
      if (typeof __confirmCancelResolver === 'function') {
        const prev = __confirmCancelResolver;
        __confirmCancelResolver = null;
        prev();
      }
      document.getElementById('confirm-modal-title').textContent = title;
      document.getElementById('confirm-modal-body').textContent = body;
      const okBtn = document.getElementById('confirm-modal-ok-btn');
      okBtn.textContent = okLabel || '確認執行';
      okBtn.className = 'px-5 py-2 rounded-xl font-black text-sm transition ' + (okCls || 'bg-rose-600 text-white hover:bg-rose-700');
      __confirmCancelResolver = typeof onCancel === 'function' ? onCancel : null;
      okBtn.onclick = async () => {
        __confirmCancelResolver = null;
        closeModal('confirm-modal');
        if (typeof onConfirm === 'function') await onConfirm();
      };
      const m = document.getElementById('confirm-modal');
      m.classList.remove('hidden');
      m.classList.add('flex');
    }
    function confirmDialogAsync(title, body, okLabel, okCls) {
      return new Promise(resolve => {
        openConfirmModal(title, body, okLabel, okCls, () => resolve(true), () => resolve(false));
      });
    }

    function closeModal(id) {
      const m = document.getElementById(id);
      if (!m) return;
      m.classList.add('hidden');
      m.classList.remove('flex');
      if(id==='notif-modal')releaseNoticeScroll();
      if (id === 'confirm-modal' && typeof __confirmCancelResolver === 'function') {
        const cancel = __confirmCancelResolver;
        __confirmCancelResolver = null;
        cancel();
      }
    }

    function classifyOrderMonth(y, m, installDate, isSpecificTime) {
      const curYM=todayISO().slice(0,7);

      const yy = String(y).padStart(4, '0');
      const mm = String(m).padStart(2, '0');
      const orderYM = yy + '-' + mm;
      const installYM = (isSpecificTime && installDate) ? String(installDate).slice(0, 7) : '';

      if (orderYM === curYM && (!installYM || installYM === curYM)) {
        return { folderType: 'current', folderName: yy + '年' + mm + '月（本月單）' };
      }
      const tagYM = (installYM && installYM !== curYM) ? installYM.replace('-', '年') + '月' : (yy + '年' + mm + '月');
      return { folderType: 'cross', folderName: '跨月單（' + tagYM + '）' };
    }

    function getDynamicFolderInfo(o, refYM, isSettlement) {
      if (!o) return { folderType: 'current', folderName: '本月單' };
      const targetYM=refYM||todayISO().slice(0,7);

      const yy = o.dateY ? String(o.dateY).padStart(4, '0') : String(o.date || '').slice(0, 4);
      const mm = o.dateM ? String(o.dateM).padStart(2, '0') : String(o.date || '').slice(5, 7);
      const orderYM = (yy && mm) ? (yy + '-' + mm) : '';
      const installYM = (o.isSpecificTime && o.installDate) ? String(o.installDate).slice(0, 7) : '';

      if (o.manualFolderType === 'current') {
        return { folderType: 'current', folderName: (yy && mm ? yy + '年' + mm + '月' : '') + '（本月單）' };
      }
      if (o.manualFolderType === 'cross') {
        return { folderType: 'cross', folderName: '跨月單' + (yy && mm ? '（' + yy + '年' + mm + '月）' : '') };
      }
      if (isSettlement) {
        if (orderYM === targetYM) return { folderType: 'current', folderName: yy + '年' + mm + '月（本月單）' };
        return { folderType: 'cross', folderName: '跨月單（' + (yy && mm ? yy + '年' + mm + '月' : '') + '）' };
      }
      if (orderYM === targetYM && (!installYM || installYM === targetYM)) {
        return { folderType: 'current', folderName: yy + '年' + mm + '月（本月單）' };
      }
      const labelYM = (installYM && installYM !== targetYM)
        ? installYM.slice(0, 4) + '年' + installYM.slice(5, 7) + '月'
        : (yy && mm ? yy + '年' + mm + '月' : '');
      return { folderType: 'cross', folderName: '跨月單' + (labelYM ? '（' + labelYM + '）' : '') };
    }

    // ===== regions.js =====
    // ==================== 台灣縣市與行政區智慧派工判定 ====================
// tw-city-selector 2.1.1 · Denny Kuo · MIT
const districts = {
 "台北市": [
  "中正區",
  "大同區",
  "中山區",
  "松山區",
  "大安區",
  "萬華區",
  "信義區",
  "士林區",
  "北投區",
  "內湖區",
  "南港區",
  "文山區"
 ],
 "基隆市": [
  "仁愛區",
  "信義區",
  "中正區",
  "中山區",
  "安樂區",
  "暖暖區",
  "七堵區"
 ],
 "新北市": [
  "萬里區",
  "金山區",
  "板橋區",
  "汐止區",
  "深坑區",
  "石碇區",
  "瑞芳區",
  "平溪區",
  "雙溪區",
  "貢寮區",
  "新店區",
  "坪林區",
  "烏來區",
  "永和區",
  "中和區",
  "土城區",
  "三峽區",
  "樹林區",
  "鶯歌區",
  "三重區",
  "新莊區",
  "泰山區",
  "林口區",
  "蘆洲區",
  "五股區",
  "八里區",
  "淡水區",
  "三芝區",
  "石門區"
 ],
 "宜蘭縣": [
  "宜蘭市",
  "頭城鎮",
  "礁溪鄉",
  "壯圍鄉",
  "員山鄉",
  "羅東鎮",
  "三星鄉",
  "大同鄉",
  "五結鄉",
  "冬山鄉",
  "蘇澳鎮",
  "南澳鄉",
  "釣魚台列嶼"
 ],
 "桃園市": [
  "中壢區",
  "平鎮區",
  "龍潭區",
  "楊梅區",
  "新屋區",
  "觀音區",
  "桃園區",
  "龜山區",
  "八德區",
  "大溪區",
  "復興區",
  "大園區",
  "蘆竹區"
 ],
 "新竹市": [
  "東區",
  "北區",
  "香山區"
 ],
 "新竹縣": [
  "竹北市",
  "湖口鄉",
  "新豐鄉",
  "新埔鎮",
  "關西鎮",
  "芎林鄉",
  "寶山鄉",
  "竹東鎮",
  "五峰鄉",
  "橫山鄉",
  "尖石鄉",
  "北埔鄉",
  "峨眉鄉"
 ],
 "苗栗縣": [
  "竹南鎮",
  "頭份市",
  "三灣鄉",
  "南庄鄉",
  "獅潭鄉",
  "後龍鎮",
  "通霄鎮",
  "苑裡鎮",
  "苗栗市",
  "造橋鄉",
  "頭屋鄉",
  "公館鄉",
  "大湖鄉",
  "泰安鄉",
  "銅鑼鄉",
  "三義鄉",
  "西湖鄉",
  "卓蘭鎮"
 ],
 "台中市": [
  "中區",
  "東區",
  "南區",
  "西區",
  "北區",
  "北屯區",
  "西屯區",
  "南屯區",
  "太平區",
  "大里區",
  "霧峰區",
  "烏日區",
  "豐原區",
  "后里區",
  "石岡區",
  "東勢區",
  "和平區",
  "新社區",
  "潭子區",
  "大雅區",
  "神岡區",
  "大肚區",
  "沙鹿區",
  "龍井區",
  "梧棲區",
  "清水區",
  "大甲區",
  "外埔區",
  "大安區"
 ],
 "彰化縣": [
  "彰化市",
  "芬園鄉",
  "花壇鄉",
  "秀水鄉",
  "鹿港鎮",
  "福興鄉",
  "線西鄉",
  "和美鎮",
  "伸港鄉",
  "員林市",
  "社頭鄉",
  "永靖鄉",
  "埔心鄉",
  "溪湖鎮",
  "大村鄉",
  "埔鹽鄉",
  "田中鎮",
  "北斗鎮",
  "田尾鄉",
  "埤頭鄉",
  "溪州鄉",
  "竹塘鄉",
  "二林鎮",
  "大城鄉",
  "芳苑鄉",
  "二水鄉"
 ],
 "南投縣": [
  "南投市",
  "中寮鄉",
  "草屯鎮",
  "國姓鄉",
  "埔里鎮",
  "仁愛鄉",
  "名間鄉",
  "集集鎮",
  "水里鄉",
  "魚池鄉",
  "信義鄉",
  "竹山鎮",
  "鹿谷鄉"
 ],
 "嘉義市": [
  "東區",
  "西區"
 ],
 "嘉義縣": [
  "番路鄉",
  "梅山鄉",
  "竹崎鄉",
  "阿里山",
  "中埔鄉",
  "大埔鄉",
  "水上鄉",
  "鹿草鄉",
  "太保市",
  "朴子市",
  "東石鄉",
  "六腳鄉",
  "新港鄉",
  "民雄鄉",
  "大林鎮",
  "溪口鄉",
  "義竹鄉",
  "布袋鎮"
 ],
 "雲林縣": [
  "斗南鎮",
  "大埤鄉",
  "虎尾鎮",
  "土庫鎮",
  "褒忠鄉",
  "東勢鄉",
  "台西鄉",
  "崙背鄉",
  "麥寮鄉",
  "斗六市",
  "林內鄉",
  "古坑鄉",
  "莿桐鄉",
  "西螺鎮",
  "二崙鄉",
  "北港鎮",
  "水林鄉",
  "口湖鄉",
  "四湖鄉",
  "元長鄉"
 ],
 "台南市": [
  "中西區",
  "東區",
  "南區",
  "北區",
  "安平區",
  "安南區",
  "永康區",
  "歸仁區",
  "新化區",
  "左鎮區",
  "玉井區",
  "楠西區",
  "南化區",
  "仁德區",
  "關廟區",
  "龍崎區",
  "官田區",
  "麻豆區",
  "佳里區",
  "西港區",
  "七股區",
  "將軍區",
  "學甲區",
  "北門區",
  "新營區",
  "後壁區",
  "白河區",
  "東山區",
  "六甲區",
  "下營區",
  "柳營區",
  "鹽水區",
  "善化區",
  "大內區",
  "山上區",
  "新市區",
  "安定區"
 ],
 "高雄市": [
  "新興區",
  "前金區",
  "苓雅區",
  "鹽埕區",
  "鼓山區",
  "旗津區",
  "前鎮區",
  "三民區",
  "楠梓區",
  "小港區",
  "左營區",
  "仁武區",
  "大社區",
  "東沙群島",
  "南沙群島",
  "岡山區",
  "路竹區",
  "阿蓮區",
  "田寮區",
  "燕巢區",
  "橋頭區",
  "梓官區",
  "彌陀區",
  "永安區",
  "湖內區",
  "鳳山區",
  "大寮區",
  "林園區",
  "鳥松區",
  "大樹區",
  "旗山區",
  "美濃區",
  "六龜區",
  "內門區",
  "杉林區",
  "甲仙區",
  "桃源區",
  "那瑪夏區",
  "茂林區",
  "茄萣區"
 ],
 "澎湖縣": [
  "馬公市",
  "西嶼鄉",
  "望安鄉",
  "七美鄉",
  "白沙鄉",
  "湖西鄉"
 ],
 "金門縣": [
  "金沙鎮",
  "金湖鎮",
  "金寧鄉",
  "金城鎮",
  "烈嶼鄉",
  "烏坵鄉"
 ],
 "屏東縣": [
  "屏東市",
  "三地門鄉",
  "霧台鄉",
  "瑪家鄉",
  "九如鄉",
  "里港鄉",
  "高樹鄉",
  "鹽埔鄉",
  "長治鄉",
  "麟洛鄉",
  "竹田鄉",
  "內埔鄉",
  "萬丹鄉",
  "潮州鎮",
  "泰武鄉",
  "來義鄉",
  "萬巒鄉",
  "崁頂鄉",
  "新埤鄉",
  "南州鄉",
  "林邊鄉",
  "東港鎮",
  "琉球鄉",
  "佳冬鄉",
  "新園鄉",
  "枋寮鄉",
  "枋山鄉",
  "春日鄉",
  "獅子鄉",
  "車城鄉",
  "牡丹鄉",
  "恆春鎮",
  "滿州鄉"
 ],
 "台東縣": [
  "台東市",
  "綠島鄉",
  "蘭嶼鄉",
  "延平鄉",
  "卑南鄉",
  "鹿野鄉",
  "關山鎮",
  "海端鄉",
  "池上鄉",
  "東河鄉",
  "成功鎮",
  "長濱鄉",
  "太麻里",
  "金峰鄉",
  "大武鄉",
  "達仁鄉"
 ],
 "花蓮縣": [
  "花蓮市",
  "新城鄉",
  "秀林鄉",
  "吉安鄉",
  "壽豐鄉",
  "鳳林鎮",
  "光復鄉",
  "豐濱鄉",
  "瑞穗鄉",
  "萬榮鄉",
  "玉里鎮",
  "卓溪鄉",
  "富里鄉"
 ],
 "連江縣": [
  "南竿鄉",
  "北竿鄉",
  "莒光鄉",
  "東引鄉"
 ]
};

function detectRegionAndTech(address) {
  let text=String(address||'').normalize('NFKC').replace(/\s/g,'').replace(/^(\d{3,6})?(台灣|臺灣)?(\d{3,6})?/,'').replace(/臺/g,'台');
  // 僅補上明確的地區別名，不依路名或備註猜測配送區域。
  text=text.replace(/^((?:屏東縣?)?)恒春/,'$1恆春');
  if(/^(?:屏東縣?)?墾丁/.test(text))text='屏東縣恆春鎮'+text.replace(/^屏東縣?/,'');
  if(/^(?:屏東縣?)?恆春(?!鎮|路|街|巷|段)/.test(text))text=text.replace('恆春','恆春鎮');
  if(/^金門[路街巷段]/.test(text))return {city:'',county:'',district:'',cityLabel:'',unknown:true,isUnsupported:false,regionLabel:'請補上縣市'};
  const names=Object.keys(districts);
  let county=names.find(n=>text.startsWith(n));
  const prefix=county || names.map(n=>n.slice(0,-1)).find(n=>text.startsWith(n));
  const rest=text.slice(prefix?.length||0);
  const candidates=names.filter(n=>!prefix || n.startsWith(prefix));
  let hits=candidates.flatMap(n=>districts[n].filter(d=>rest.startsWith(d)).map(d=>[n,d]));
  if(!hits.length && !prefix) hits=candidates.flatMap(n=>districts[n].filter(d=>d.length>=3 && rest.startsWith(d.slice(0,-1)) && !/^[路街巷段]/.test(rest.slice(d.length-1))).map(d=>[n,d]));
  if(hits.length===1) county=hits[0][0];
  const city=county?.slice(0,-1)||prefix||'';
  const district=hits.length===1?hits[0][1]:'';
  const excluded=/^(花蓮|台東|澎湖|連江)$/.test(city)||/^(小?琉球|綠島|蘭嶼|馬祖|離島|釣魚台|東沙群島|南沙群島)/.test(rest)||/^(東沙群島|南沙群島)/.test(rest.slice(district.length));
  const central=['台中','宜蘭','雲林','苗栗','南投','彰化'].includes(city);
  const south=['嘉義','台南','高雄','屏東','金門'].includes(city);
  const label=(county||city)+district || text.slice(0,6);
  const subRegion=central?(city==='宜蘭'?'宜蘭':'台中'):south?'南區':'北區';
  const fee=central||excluded||city==='金門'?0:city==='屏東'?6000:city==='高雄'?5000:['桃園','台北','新北','基隆'].includes(city)?3000:4000;
  return {city,county:county||"",district,cityLabel:label,subRegion,isUnsupported:excluded,unsupportedName:label,unknown:!city&&!excluded,
    assignedTech:central?'阿齊':'阿杰',techKey:central?'aqi':'ajie',regionLabel:!city?'請補上縣市':subRegion+'（'+label+'）',fee};
}
function calcTechInstallFeeByAddress(address) {
  const x=detectRegionAndTech(address);
  if(x.unknown||x.isUnsupported) throw new Error('無法確認裝機費，請先核對地址「'+address+'」。');
  return x.fee;
}


function hasLiftTable(o) {
  return [o.model,o.style,o.leg,...(Array.isArray(o.addons)?o.addons:[])]
    .some(name=>String(name||'').replace(/\s/g,'').includes('升降茶几'));
}
function deliveryRoute(address,o={},manual='auto') {
  const area=detectRegionAndTech(address);
  const kinmen=area.city==='金門' && !area.isUnsupported;
  const forced=kinmen || hasLiftTable(o);
  const selected=forced?'ajie':manual;
  let {techKey,assignedTech,subRegion}=area;
  if(selected==='ajie') {
    techKey='ajie';assignedTech='阿杰';
    if(subRegion!=='南區')subRegion='北區';
  } else if(selected==='aqi'){
    techKey='aqi';assignedTech='阿齊';
    if(subRegion!=='宜蘭' && subRegion!=='新北')subRegion='台中';
  } else if(selected==='boss'){
    techKey='boss';assignedTech='老闆';
  }
  const reason=kinmen?'金門原價、不保固':forced?'升降茶几由阿杰配送':'';
  const regionLabel=forced && !area.unknown && !area.isUnsupported
    ? subRegion+'（'+area.cityLabel+'）':area.regionLabel;
  return {...area,techKey,assignedTech,subRegion,regionLabel,forced,kinmen,reason};
}
function getActiveTechKeyForForm() {
  const addr=byId('in-address')?.value||'';
  return deliveryRoute(addr,orderDraft,orderDraft.manualTech).techKey||'ajie';
}
// 新單的客戶運費。只從運費設定讀取，絕不使用師傅裝機費。
const shippingCounties = Object.keys(districts).filter(name=>!detectRegionAndTech(name).isUnsupported);
const shippingAreas = new Set(shippingCounties.flatMap(c=>[c,...districts[c]
  .filter(d=>!detectRegionAndTech(c+d).isUnsupported && !d.includes('釣魚台')).map(d=>c+d)]));
const initialShippingRates = Object.entries({
  '基隆市':0,'台北市':0,'新北市':0,'桃園市':0,'台中市':0,'金門縣':0,
  '宜蘭縣':1000,'新竹市':1000,'新竹縣':1000,'苗栗縣':1000,'彰化縣':1000,
  '雲林縣':1000,'南投縣':1000,'台南市':1000,'嘉義市':1000,'嘉義縣':1000,
  '高雄市':1000,'屏東縣':2000,'屏東縣恆春鎮':3000
}).map(([area,fee])=>({area,fee}));
let customerShippingRates = initialShippingRates.slice();
let shippingOverride = null;

function validShippingFee(fee) {
  return Number.isSafeInteger(fee) && fee>=0;
}
function availableShippingFees(fee) {
  return [...new Set([0,1000,2000,3000,fee,...customerShippingRates.map(r=>r.fee)])]
    .filter(validShippingFee).sort((a,b)=>a-b);
}
function resolveShipping(address) {
  const info=detectRegionAndTech(address);
  if(info.isUnsupported || info.unknown) return {info,area:'',fee:null};
  if(info.city==='金門')return {info,area:'金門縣',source:'金門縣',fee:0};
  const names=info.county?[info.county]:shippingCounties.filter(c=>c.startsWith(info.city));
  const rates=new Map(customerShippingRates.map(r=>[r.area,r.fee]));
  // 只在運費判斷補足「高雄楠梓」等簡寫，避開「中山路」等路名。
  const normalized=String(address).normalize('NFKC').replace(/\s/g,'').replace(/臺/g,'台');
  const keys=names.map(c=>{
    if(info.district)return c+info.district;
    const rest=normalized.slice(normalized.indexOf(info.city)+info.city.length).replace(/^[縣市]/,'');
    const hits=districts[c].filter(d=>d.length>=3 && rest.startsWith(d.slice(0,-1))
      && !/^[路街巷段]/.test(rest.slice(d.length-1)));
    return c+(hits.length===1?hits[0]:'');
  });
  const values=names.map((c,i)=>rates.get(keys[i])??rates.get(c));
  const fee=values.length && values.every(v=>validShippingFee(v)&&v===values[0])?values[0]:null;
  const area=names.length===1?keys[0]:info.city;
  const source=names.length===1 && !rates.has(area)?names[0]:area;
  return {info,area,source,fee};
}
function refreshDraftShipping() {
  const address=byId('in-address').value.trim();
  const match=resolveShipping(address);
  if(match.info.city==='金門' || !address || !match.area || shippingOverride?.area!==match.area) shippingOverride=null;
  const fee=shippingOverride?.fee??match.fee;
  const select=byId('sel-shipping-fee');
  select.disabled=match.info.city==='金門';
  const options=availableShippingFees(fee);
  const key=options.join(',');
  if(select.dataset.rates!==key) {
    const placeholder=new Option('請選擇運費','');
    placeholder.disabled=true;
    select.replaceChildren(placeholder,...options.map(n=>new Option(n?'加收運費（+'+n.toLocaleString()+' 元）':'免運費（+$0）',String(n))));
    select.dataset.rates=key;
  }
  select.value=fee===null?'':String(fee);
  const hint=byId('shipping-status');
  const label=fee===0?'免運':'NT$ '+Number(fee).toLocaleString();
  const msg=!address?'輸入地址後自動帶入運費':match.info.isUnsupported?'此地區不提供配送':
    !match.area?'請補上縣市或行政區':shippingOverride?'本單手動設定 · '+label:
    fee===null?match.area+'尚未設定客戶運費，請手動選擇':match.source+'自動帶入 · '+label;
  hint.textContent=msg;
  hint.style.color=fee===null && address?'#b45309':'#047857';
  byId('shipping-auto').hidden=!shippingOverride;
  byId('shipping-address-status').textContent=address&&match.area?'運費　'+msg:'';
  orderDraft.shippingFee=fee??0;
  return {fee,match,msg};
}
function handleShippingFeeChange(value) {
  const {area}=resolveShipping(byId('in-address').value);
  if(area==='金門縣'){shippingOverride=null;refreshDraftShipping();return;}
  if(!area) { refreshDraftShipping();showToast('請先輸入可配送的縣市或行政區。');return; }
  shippingOverride=value!==''&&validShippingFee(Number(value))?{area,fee:Number(value)}:null;
  refreshDraftShipping();
  recalculateFormTotals();updateLiveNotesPreview();
}
function renderShippingSettings() {
  const root=byId('shipping-counties');
  if(!isAdmin() || !root)return;
  const rates=new Map(customerShippingRates.map(r=>[r.area,r.fee]));
  root.replaceChildren();
  for(const name of shippingCounties) {
    const label=document.createElement('label');
    label.className='shipping-city';
    label.append(name);
    const input=rateInput(name,rates.get(name));
    input.dataset.county=name;
    if(name==='金門縣'){input.value='0';input.disabled=true;}
    label.append(input);
    root.append(label);
  }
  byId('shipping-exceptions').replaceChildren();
  for (const {area,fee} of customerShippingRates) {
    if (!shippingCounties.includes(area)) addDeliveryException(area,fee);
  }
  byId('shipping-config-summary').textContent=rates.size?'已設定 '+rates.size+' 筆':'尚未設定';
  byId('shipping-config').dataset.base=sortedJSON(customerShippingRates);
}
function rateInput(name,fee) {
  const input=document.createElement('input');
  input.type='number'; input.min='0';input.step='1';input.inputMode='numeric';
  input.setAttribute('aria-label',name+'客戶運費');
  input.placeholder='未設定';input.value=fee??'';
  return input;
}
function addDeliveryException(area='',fee=null) {
  const row=document.createElement('div');
  row.className='shipping-override';
  const county=document.createElement('select'),district=document.createElement('select');
  county.setAttribute('aria-label','例外縣市');district.setAttribute('aria-label','例外行政區');
  for(const c of shippingCounties.filter(c=>c!=="金門縣"))county.add(new Option(c,c));
  county.value=shippingCounties.find(c=>area.startsWith(c))||shippingCounties[0];
  function loadDistricts() {
    const c=county.value;
    district.replaceChildren(...districts[c].filter(d=>shippingAreas.has(c+d)).map(d=>new Option(d,c+d)));
  }
  county.onchange=loadDistricts; loadDistricts();
  if(area)district.value=area;
  const remove=document.createElement('button');
  remove.type='button';remove.textContent='移除';remove.onclick=()=>row.remove();
  row.append(county,district,rateInput('例外地區',fee),remove);
  byId('shipping-exceptions').append(row);
}
async function saveShippingSettings() {
  if (!isAdmin() || metaBusy) return;
  if (byId('shipping-config').dataset.base!==sortedJSON(customerShippingRates)) {
    renderShippingSettings();
    return showAlertModal('運費設定已更新','已載入其他裝置儲存的費率，請核對後再修改。');
  }
  const rules=[];
  for (const input of byId('shipping-config').querySelectorAll('input')) {
    const area=input.dataset.county||input.parentNode.querySelectorAll('select')[1].value;
    if (input.value==='' && input.dataset.county && !input.validity.badInput) continue;
    if(!input.checkValidity() || !validShippingFee(input.valueAsNumber) || !shippingAreas.has(area) || rules.some(r=>r.area===area)) {
      input.focus();return showAlertModal('請核對地區運費',area+' 的費率空白、重複或不是非負整數。');
    }
    rules.push({area,fee:input.valueAsNumber});
  }
  customerShippingRates=rules;
  if(!await syncMetaToFirebase())return;
  renderShippingSettings();refreshDraftShipping();recalculateFormTotals();updateLiveNotesPreview();
  showToast('已儲存地區運費，既有訂單維持原價。');
}

    // ===== catalog.js =====
    function calculateComboDiscount(legName, addonsList) {
      let totalDiscount = 0;
      const appliedNames = [];
      const activeAddons = Array.isArray(addonsList) ? addonsList : [];
      const seenPairs=new Set();
      for (const rule of comboRules) {
        if (!rule.legName || !rule.addonName) continue;
        if (legName === rule.legName && activeAddons.includes(rule.addonName)) {
          const pair=JSON.stringify([rule.legName,rule.addonName]);if(seenPairs.has(pair))continue;seenPairs.add(pair);
          const legObj = catalog.legs.find(l => l.name === rule.legName);
          const addonObj = catalog.addons.find(a => a.name === rule.addonName);
          const origSum = (legObj ? Number(legObj.price || 0) : 0) + (addonObj ? Number(addonObj.price || 0) : 0);
          const targetBundle = Number(rule.bundlePrice || 0);
          if (origSum > targetBundle) {
            totalDiscount += (origSum - targetBundle);
            appliedNames.push(rule.name + '（兩件優惠 $' + targetBundle.toLocaleString() + '）');
          }
        }
      }
      return { totalDiscount, appliedNames };
    }

    function parseTileDisplayParts(tileStr) {
      const raw = String(tileStr || '').trim();
      const m = raw.match(/^(\d+號)\s*(.+)$/);
      if (m) return { numLabel: m[1], colorName: m[2].trim() };
      return { numLabel: raw, colorName: '' };
    }

    function buildStructuredNotes(o) {
      const tilesArr = getOrderTilesArray(o);
      const tilePartsList = tilesArr.map(t => t ? parseTileDisplayParts(t) : { numLabel: '未選擇', colorName: '' });
      const sf = Number(o.shippingFee || 0);
      const ff = Number(o.floorFee || 0);
      const oldMachineRecycle = (o.oldMachineRecycle === '有') ? '有' : '無';
      // 舊訂單存的是「1樓」或「有電梯」（不收樓層費）：重印時也不顯示，資料庫內容不動
      const rawFloorSuffix = String(o.floorAddressSuffix || '').trim();
      const floorSuffix = (ff === 0 && (rawFloorSuffix === '1樓' || rawFloorSuffix === '有電梯')) ? '' : rawFloorSuffix;
      const extraNote = String(o.notes || '').trim();
      const comboNotes = Array.isArray(o.appliedCombos) ? o.appliedCombos : [];
      const discAmt = Number(o.discountAmount || 0);
      const discReason = String(o.discountReason || '').trim();

      let redScheduleLine = '';
      if (o.isSpecificTime) {
        const timeParts = [];
        if (o.installDate) timeParts.push(o.installDate.replace(/-/g, '/'));
        if (Array.isArray(o.timeSlots) && o.timeSlots.length > 0) timeParts.push(o.timeSlots.join('、'));
        if (o.installTime) timeParts.push(o.installEndTime ? (o.installTime + '~' + o.installEndTime) : o.installTime);
        redScheduleLine = timeParts.length > 0 ? ('★ 指定裝機時間：' + timeParts.join(' ')) : '★ 指定裝機時間（待確認）';
      }
      return { tilePartsList, sf, ff, oldMachineRecycle, floorSuffix, extraNote, comboNotes, discAmt, discReason, redScheduleLine };
    }

    // ===== auth.js =====
    // ==================== Firebase 初始化與安全認證登入 ====================
    function initFirebaseServices() {
      if (firebaseApp) return;
      firebaseApp = window.firebase.apps && window.firebase.apps.length > 0
        ? window.firebase.app()
        : window.firebase.initializeApp(CORE_FIREBASE_CONFIG);
      firebaseAuth = window.firebase.auth(firebaseApp);
      firestoreDb = window.firebase.firestore(firebaseApp);
    }

    async function handleLoginSubmit(e) {
      e.preventDefault();
      const rawUser = document.getElementById('login-username').value.trim();
      const pwd = document.getElementById('login-password').value;
      const remember = document.getElementById('remember-device-check').checked;
      const btn = document.getElementById('login-submit-btn');
      const btnTxt = document.getElementById('login-btn-text');

      if (!rawUser || !pwd) return;
      const email = rawUser.includes('@') ? rawUser : (rawUser.toLowerCase() + AUTH_EMAIL_DOMAIN);

      btn.disabled = true;
      btnTxt.textContent = '驗證身分中...';

      try {
        initFirebaseServices();
        const persistence = remember
          ? window.firebase.auth.Auth.Persistence.LOCAL
          : window.firebase.auth.Auth.Persistence.SESSION;
        await firebaseAuth.setPersistence(persistence);
        explicitLogin=true;try{await firebaseAuth.signInWithEmailAndPassword(email,pwd)}catch(error){explicitLogin=false;throw error}
        // 驗證成功後由 onAuthStateChanged 自動接手載入權限與資料
      } catch (err) {
        let msg = '帳號或密碼錯誤，請重新確認。';
        if (err && err.code === 'auth/too-many-requests') {
          msg = '嘗試登入次數過多，系統已暫時鎖定保護，請稍後幾分鐘再試。';
        } else if (err && err.code === 'auth/network-request-failed') {
          msg = '網路連線異常，請檢查手機或電腦網路後再試。';
        }
        showAlertModal('登入失敗', msg);
      } finally {
        btn.disabled = false;
        btnTxt.textContent = '安全登入系統';
      }
    }

    async function loadUserProfileAndStartSession(fbUser, isAutoRestore) {
      const session=epoch;
      try {
        let profile = null;
        let profileDocId = fbUser.uid;
        const userDoc = await firestoreDb.collection('mr_mahjong_users').doc(fbUser.uid).get(server);
        if (userDoc.exists) {
          profile = userDoc.data();
        }

        if(session!==epoch)return;
        if(profile){
          if(profile.disabled===true||profile.active===false){await firebaseAuth.signOut();showAlertModal('已停權','請聯絡最高管理員。');return}
          assertInput(['admin','super_admin','tech'].includes(profile.role),'帳號角色尚未設定。');
          if(profile.role==='tech')assertInput(['ajie','aqi','boss'].includes(profile.techKey)&&['master','sub'].includes(profile.techLevel),'師傅分區或層級未設定。');
        }
        if (!profile) {
          await firebaseAuth.signOut();
          showAlertModal('權限未設定', '此帳號（UID: ' + fbUser.uid + '）尚未在 mr_mahjong_users 設定權限角色，請聯繫最高管理員。');
          return;
        }
        currentUser = {
          id: fbUser.uid,
          docId: profileDocId,rights:profile.rights||{},
          email: fbUser.email || '',
          name: profile.name || '未命名人員',
          role: profile.role || 'tech',
          techKey: profile.techKey || '',
          techLevel: profile.techLevel || 'master'
        };

        await startAuthorizedFirestoreListeners();if(session!==epoch)return;
        enterAppWorkspace(isAutoRestore);Ops.start(!explicitLogin);explicitLogin=false;
      } catch (err) {
        if(session!==epoch)return;
        console.error('loadUserProfileAndStartSession error:', err);
        await firebaseAuth.signOut();
        showAlertModal('讀取權限失敗', '無法驗證您的角色權限，請確認網路連線或 Firestore 規則設定。\n(' + (err && err.message ? err.message : String(err)) + ')');
      }
    }

    function mapOrderRecord(item) {
      return {
        ...item,
        status: item.status || 'pending',
        subRegion: item.subRegion || detectRegionAndTech(item.address).subRegion,
        missingAccessories: Array.isArray(item.missingAccessories) ? item.missingAccessories : [],
        shippingFee: Number(item.shippingFee || 0),
        floorFee: Number(item.floorFee || 0),
        chairModel: normalizeChairName(item.chairModel)
      };
    }

    function applyMetaSnapshotData(d) {
      if (!d) return;
      customerShippingRates = Array.isArray(d.customerShippingRates)
        ? d.customerShippingRates.filter(r=>r && shippingAreas.has(r.area) && validShippingFee(r.fee))
        : initialShippingRates.slice();
      if (typeof d.cardSurcharge === 'number') { cardSurcharge = d.cardSurcharge; }
      if (typeof d.installmentSurcharge === 'number') { installmentSurcharge = d.installmentSurcharge; }
      if (Array.isArray(d.stdAccessoriesList) && d.stdAccessoriesList.length > 0) { stdAccessoriesList = d.stdAccessoriesList; }
      if (d.catalog && Array.isArray(d.catalog.models)) { catalog = d.catalog; ensureRequiredAddonsInCatalog(); }
      if (Array.isArray(d.comboRules)) { comboRules = d.comboRules; }
      if (d.techTilesMap) { techTilesMap = {...clone(defaultSettings.techTilesMap),...d.techTilesMap}; }
      if (typeof d.announcementText === 'string') { announcementText = d.announcementText; updateAnnouncementBanner(); }
      if (typeof d.gdriveWebhookUrl === 'string') { gdriveWebhookUrl = d.gdriveWebhookUrl; }
      if (typeof d.gdriveUploadMode === 'string') { gdriveUploadMode = d.gdriveUploadMode; }
    }

    // ===== data.js =====

const collection=()=>firestoreDb.collection('mr_mahjong_orders');
const metaRef=()=>firestoreDb.collection('mr_mahjong_meta').doc('settings_v12');
const server={source:'server'};
let epoch=0,stops=[],recordMap=new Map(),pageNo=1,searchSeq=0,reportSeq=0,reportMonth='',reportRows=[],adminOriginal,techOriginal;
let metaOriginal={},syncBusy=false,metaBusy=false,liveReady=false;
const isAdmin=()=>['admin','super_admin'].includes(currentUser?.role);
const activeRecord=o=>o.status!=='archived';
const currentSession=e=>e===epoch && currentUser;
function snapshotOrder(d){return mapOrderRecord({...d.data(),id:d.id})}
function sortedJSON(v){
  return JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype?
    Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
}
function refreshMemory(){
  orders=[...recordMap.values()].filter(activeRecord).sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));
}
function mergeOrdersIntoMemory(rows){
  for(const row of rows)if(row.id)recordMap.set(row.id,mapOrderRecord(row));
  refreshMemory();
}
function draftOf(id){
  const o=recordMap.get(id);
  return o?{...o,missingAccessories:[...o.missingAccessories]}:null;
}
function syncLabel(text,ok=true){
  byId('sync-status-text').textContent=text;
  byId('sync-status-dot').style.background=ok?'#34d399':'#fbbf24';
}
function showFailure(error,title='操作未完成'){
  console.warn(title,error);
  const hints={'permission-denied':'資料庫拒絕操作。請核對角色、派單歸屬和月份，若多張訂單都失敗請回報管理員。',unavailable:'連線中斷，請先重新查單確認結果。',aborted:'有人同時修改，請重新查單。','failed-precondition':'資料狀態或查詢條件不符，請通知管理員檢查。',unauthenticated:'登入已過期，請重新登入。','deadline-exceeded':'等候逾時，請先查單確認是否已儲存。'};
  showAlertModal(title,error?.code?(hints[error.code]||'操作失敗，請回報管理員。')+' ('+error.code+')':error?.message||'請稍後重試。');
}
function stopFirestoreListeners(){
  byId('staff-reset')?.close();
  for(const stop of stops.splice(0))stop();
  clearTimeout(window.__custSearchTimer);clearTimeout(window.__gridTimer);clearTimeout(window.__techTimer);
}
function clearSession(){
  Ops.reset();
  fieldReset();if(typeof resetNotifState==='function')resetNotifState();if(typeof resetAuditOverviewState==='function')resetAuditOverviewState();
  epoch++;searchSeq++;reportSeq++;stopFirestoreListeners();currentUser=null;resetAjieWorkspace();liveReady=false;
  recordMap.clear();orders=[];reportRows=[];reportMonth='';authorizedUsersDirectory=[];currentTodayOrderIds=[];
  for(const k of ['repair-key','repair-month'])byId(k).value='';byId('repair-output').replaceChildren();
  adminOriginal=techOriginal=pendingDraftOrder=editingOrderId=techEditingOrderId=null;
  adminTerm='';adminPeriod='';adminLoading=false;byId('admin-find').disabled=false;byId('admin-find').textContent='查詢';byId('admin-installer').replaceChildren(new Option('全部師傅',''));byId('admin-query-note').textContent='';
  currentStatusFilter='all';pageNo=1;activeTabName='create';techSubRegionFilter='ALL';
  metaOriginal={};gdriveWebhookUrl='';safeStorage.removeItem(KEYS.ORDERS);safeStorage.removeItem(KEYS.GDRIVE_TOKEN);
  byId('app-shell').classList.add('hidden');byId('app-shell').classList.remove('flex');byId('login-screen').classList.remove('hidden');
  for(const dialog of document.querySelectorAll('[id$="-modal"]'))closeModal(dialog.id);
  for(const id of ['order-search-input','tech-order-search-input','login-password','subtech-name','subtech-account','subtech-pass','subtech-uid','login-username','paste-template-input','cp-old-pass','cp-new-pass','cp-confirm-pass','audit-log-search'])if(byId(id))byId(id).value='';
  if(byId('cp-error')){byId('cp-error').textContent='';byId('cp-error').classList.add('hidden');}
  for(const id of ['orders-grid','orders-pages','edit-order-body','tech-modify-body','preview-modal-canvas-holder','drilldown-orders-list','tech-today-orders-list','tech-regional-orders-container','missing-advance-reconciliation-tbody','daily-settlement-tbody','sales-performance-tbody','tech-cross-10days-list','paste-template-result','notif-list','audit-log-list'])if(byId(id))byId(id).replaceChildren();
  byId('confirm-modal-ok-btn').onclick=null;
  for(const id of ['preview-modal-img-btn','preview-modal-pdf-btn'])byId(id).onclick=null;
  for(const id of ['accounts-table-tbody','daily-order-count-tbody','confirm-modal-body','alert-modal-body','notice-body','tech-cross-10days-list','current-user-badge','toast-msg'])if(byId(id))byId(id).replaceChildren();
  for(const id of ['notice-box','toast-box','history-query-panel','super-admin-accounts-panel','super-admin-accounts-btn'])byId(id)?.classList.add('hidden');
  openAdminSection(null);
  for(const id of ['tech-payment-filter-select','export-status','settlement-tech-select','settlement-period-select'])if(byId(id))byId(id).selectedIndex=0;
  for(const id of ['export-start','export-end','history-query-month','admin-gdrive-url','admin-announcement-input'])if(byId(id))byId(id).value='';
  clearTimeout(updateTimer);
  byId('daily-drilldown-panel')?.classList.add('hidden');
  byId('photo-save-modal')?.querySelector('img')?.removeAttribute('src');
  byId('archive-list').replaceChildren();byId('archive-box').open=false;
  if(byId('repair-box'))byId('repair-box').open=false;
  window.__editModalTiles=[];lastCanvas=null;currentPhotoSaveData={};historyScope=null;applyMetaSnapshotData(clone(defaultSettings));
  resetOrderForm();
}
async function logoutSystem(){
  clearSession();
  try{await firebaseAuth?.signOut();showToast('已登出系統')}catch(e){showFailure(e,'登出未完成，請重新連線後再試')}
}
function scopedOrders(){
  if(isAdmin())return collection();
  const u=currentUser;
  assertInput(u?.role==='tech'&&u.techKey,'師傅帳號尚未完成設定。');
  return u.techLevel==='sub'?collection().where('techKey','==',u.techKey).where('dispatchedToTechId','==',u.id):collection().where('techKey','==',u.techKey);
}
async function startAuthorizedFirestoreListeners(restart=false){
  stopFirestoreListeners();
  const e=epoch;
  const staff = firestoreDb.collection('mr_mahjong_users');
  let directory = currentUser.role === 'super_admin' ? staff : staff.where('role','==','tech');
  if (!isAdmin()) directory = currentUser.techLevel === 'sub' ? null :
    directory.where('techLevel','==','sub').where('techKey','==',currentUser.techKey);
  const [meta,users] = await Promise.all([metaRef().get(server), directory ? directory.get(server) : []]);
  if(!currentSession(e))return;
  metaOriginal=meta.exists?meta.data():{};
  applyMetaSnapshotData(clone(metaOriginal));ensureProductIds();
  authorizedUsersDirectory=[];users.forEach(doc=>{const d=doc.data();authorizedUsersDirectory.push({uid:doc.id,disabled:d.disabled===true||d.active===false,name:d.name,role:d.role,techLevel:d.techLevel,techKey:d.techKey})});
  if(directory)stops.push(directory.onSnapshot({includeMetadataChanges:true},snap=>{
    if(!currentSession(e)||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
    authorizedUsersDirectory=snap.docs.map(doc=>{const {name,role,techLevel,techKey}=doc.data();return {uid:doc.id,name,role,techLevel,techKey,disabled:doc.data().disabled===true||doc.data().active===false}});
    if(currentUser.role==='super_admin')renderStaffDirectory();
    const select=byId('fv-person');
    if(select&&currentUser.role==='tech'&&currentUser.techLevel==='master'){
      const chosen=select.value,people=fieldPeople();
      select.replaceChildren(...people.map(p=>new Option(p.name,p.uid)));
      if(!people.some(p=>p.uid===chosen))select.prepend(new Option('請重新選擇師傅',''));
      select.value=people.some(p=>p.uid===chosen)?chosen:'';
      if(byId('fv-agenda')&&fieldDraft)fieldAgenda();
    }
  },()=>{if(currentSession(e))showToast('名冊同步中斷，請重新整理')}));
  stops.push(staff.doc(currentUser.id).onSnapshot({includeMetadataChanges:true},doc=>{
    if(!currentSession(e)||doc.metadata.fromCache||doc.metadata.hasPendingWrites)return;
    const next=doc.data();
    if(!next||next.role!==currentUser.role||next.name!==currentUser.name||sortedJSON(next.rights||{})!==sortedJSON(currentUser.rights||{})||next.disabled===true||next.active===false||
      (next.role==='tech'&&(next.techLevel!==currentUser.techLevel||next.techKey!==currentUser.techKey))){
      logoutSystem();showAlertModal('權限已變更','請重新登入或聯絡最高管理員。');
    }
  },err=>{if(currentSession(e)&&err.code==='permission-denied')logoutSystem()}));
  if(!restart)resetOrderForm();
  const failure=err=>{if(currentSession(e)){liveReady=false;syncLabel('同步中斷',false);showFailure(err,'同步中斷，請重新整理')}};
  stops.push(metaRef().onSnapshot(s=>{
    if(!currentSession(e)||s.metadata.hasPendingWrites||s.metadata.fromCache||!s.exists)return;
    const prev=announcementText;
    metaOriginal=s.data();applyMetaSnapshotData(clone(metaOriginal));ensureProductIds();
    if(announcementText&&prev!==announcementText)showToast('收到新公告');
    if(activeTabName==='create'||activeTabName==='tech')refreshAllViews();
  },failure));
  syncLabel('讀取中',false);
  if(currentUser.role==='tech')fieldWatch(e);
  startNotificationListener(e);
  const pending=scopedOrders().where('status','==','pending');
  stops.push(pending.onSnapshot({includeMetadataChanges:true},snap=>{
    if(!currentSession(e)||snap.metadata.hasPendingWrites)return;
    if(snap.metadata.fromCache){syncLabel('等待連線',false);return}
    const rows=snap.docs.map(snapshotOrder),ids=new Set(rows.map(x=>x.id));
    for(const [id,o] of recordMap)if(o.status==='pending'&&!ids.has(id))recordMap.delete(id);
    mergeOrdersIntoMemory(rows);liveReady=true;syncLabel('已同步');refreshOrderViews();
  },failure));
  if(isAdmin()){
    for(const field of ['date','completedDate','cancelledDate']){
      const stop=collection().where(field,'==',todayISO()).onSnapshot({includeMetadataChanges:true},s=>{
        if(!currentSession(e)||s.metadata.hasPendingWrites||s.metadata.fromCache)return;
        for(const change of s.docChanges())if(change.type==='removed')recheckOrder(change.doc.id,e);
        mergeOrdersIntoMemory(s.docs.map(snapshotOrder));refreshOrderViews();
      },failure);
      stops.push(stop);
    }
    stops.push(collection().where('missingAccessories','>',[]).onSnapshot({includeMetadataChanges:true},s=>{
      if(!currentSession(e)||s.metadata.hasPendingWrites||s.metadata.fromCache)return;
      for(const change of s.docChanges())if(change.type==='removed')recheckOrder(change.doc.id,e);
      mergeOrdersIntoMemory(s.docs.map(snapshotOrder));refreshOrderViews();
    },failure));
  }
}
async function recheckOrder(id,e){
  try{
    const d=await collection().doc(id).get(server);
    if(!currentSession(e))return;
    if(d.exists)recordMap.set(id,snapshotOrder(d));else recordMap.delete(id);
    refreshMemory();refreshOrderViews();
  }catch(err){if(currentSession(e))syncLabel('請重新整理',false)}
}
let updateTimer;
function refreshOrderViews(){
  clearTimeout(updateTimer);
  updateTimer=setTimeout(()=>{
    if(!currentUser)return;
    byId('nav-order-count').textContent=orders.filter(o=>o.status==='pending').length;
    if(activeTabName==='orders')renderOrdersGrid();
    if(activeTabName==='tech')renderTechWorkspace();
    if(activeTabName==='settlement'){
      clearTimeout(reportRefresh29);
      reportRefresh29=setTimeout(()=>{if(isAdmin()&&activeTabName==='settlement')syncAdminOrdersForTab({month:byId('settlement-month-picker').value})},900);
    }
  },90);
}
async function getPages(query,e=epoch,stillNeeded=null){
  const rows=[];
  let last=null;
  do{
    const page=await (last?query.startAfter(last):query).limit(250).get(server);
    assertInput(currentSession(e),'登入狀態已變更。');
    if(stillNeeded && !stillNeeded())return [];
    rows.push(...page.docs.map(snapshotOrder));
    last=page.size===250?page.docs.at(-1):null;
  }while(last);
  return rows;
}
function monthQuery(query,field,ym){
  assertInput(realDate(ym+'-01'),'請指定查詢月份。');
  return query.where(field,'>=',ym+'-01').where(field,'<=',ym+'-31');
}
let reportRefresh29;
async function syncAdminOrdersForTab({month}={}){
  if(!isAdmin()||!Ops.can('reports')||!month)return false;
  clearTimeout(reportRefresh29);
  const seq=++reportSeq, session=epoch, wanted=()=>seq===reportSeq&&currentSession(session);
  const page=q=>getPages(q,session,wanted);
  byId('report-info').textContent='正在核對 '+month+' 的訂單…';
  try{
    const sets=await Promise.all([page(collection().where('advanceMonths','array-contains',month)),...['date','completedDate','missingResolvedDate'].map(k=>page(monthQuery(collection(),k,month))),page(collection().where('missingAccessories','>',[]))]);
    if(!wanted())return false;
    reportRows=[...new Map(sets.flat().map(o=>[o.id,o])).values()].filter(activeRecord);
    reportMonth=month;
    byId('report-info').textContent=month+' 資料已核對';
    if(activeTabName==='settlement')renderSettlementAndSalesView();
    return true;
  }catch(err){
    if(seq===reportSeq){
      reportRows=[];reportMonth='';byId('report-info').textContent='讀取失敗，請按重新整理。';
      renderSettlementAndSalesView();showFailure(err,'月報讀取失敗');
    }
    return false;
  }
}
let adminTerm='',adminPeriod='',adminLoading=false;
function adminStart(){
  const d=new Date(todayISO()+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-29);
  return d.toISOString().slice(0,10);
}
async function loadAdminRecent(){
  const today=todayISO(),session=epoch;
  if(!isAdmin()||adminPeriod===today||adminLoading)return;
  adminLoading=true;
  try{
    const sets=await Promise.all(['completedDate','cancelledDate'].map(field=>
      getPages(collection().where(field,'>=',adminStart()).where(field,'<=',today),session)));
    if(!currentSession(session))return;
    mergeOrdersIntoMemory(sets.flat().filter(o=>!recordMap.has(o.id)||Number(o.revision||0)>=Number(recordMap.get(o.id).revision||0)));
    adminPeriod=today;
  }catch(err){if(currentSession(session))showFailure(err,'近期訂單讀取未完成')}
  finally{if(currentSession(session)){adminLoading=false;renderOrdersGrid()}}
}
function clearAdminQuery(){
  searchSeq++;adminTerm='';byId('admin-find').disabled=false;byId('admin-find').textContent='查詢';
  byId('order-search-input').value='';byId('admin-installer').value='';
  setOrderStatusFilter('all');loadAdminRecent();
}
async function searchCustomerOrdersOnDemand(raw){
  const kw=raw.trim().normalize('NFKC'),btn=byId('admin-find');
  if(!isAdmin()||btn.disabled)return;
  if(!kw){clearAdminQuery();return}
  const seq=++searchSeq,session=epoch;
  btn.disabled=true;btn.textContent='查詢中…';
  try{
    let found=[];
    const digits=dialTW(kw);
    if(/^MR-\d{8}-\d{3,}$/i.test(kw)){
      const d=await collection().doc(kw.toUpperCase()).get(server);
      if(d.exists)found.push(snapshotOrder(d));
    }else if(digits.length>=7&&/^[+\d\s#()\-]+$/.test(kw.split(/分機|轉|#|ext\.?|x/i)[0])){
      const variants=new Set([kw,digits,...(digits.startsWith('0')?['+886'+digits.slice(1)]:[])]);

      if(/^0[2-8]\d{7,8}$/.test(digits)){
        const width=/^0(?:836|826)/.test(digits)?4:/^0(?:37|49|82|89)/.test(digits)?3:2;
        const area=digits.slice(0,width), n=digits.slice(width);
        for(const a of [area,'('+area+')','+886'+area.slice(1),'+886-'+area.slice(1)]){
          for(const sep of ['','-',' '])variants.add(a+sep+n);
          for(const sep of ['-',' '])variants.add(a+sep+n.slice(0,-4)+sep+n.slice(-4));
        }
      }
      if(/^09\d{8}$/.test(digits))for(const sep of ['-',' ']){
        variants.add(digits.slice(0,4)+sep+digits.slice(4));
        variants.add([digits.slice(0,4),digits.slice(4,7),digits.slice(7)].join(sep));
      }
      found=(await Promise.all([getPages(collection().where('phoneNormalized','==',digits),session),
        getPages(collection().where('phone','in',[...variants]),session)])).flat();
    }else if(!/^\d+$/.test(kw))found=await getPages(collection().where('customerName','==',kw),session);
    if(!currentSession(session)||seq!==searchSeq)return;
    mergeOrdersIntoMemory(found);adminTerm=kw;byId('admin-installer').value='';
    setOrderStatusFilter('all');
  }catch(err){if(seq===searchSeq)showFailure(err,'雲端搜尋未完成')}
  finally{if(currentSession(session)){btn.disabled=false;btn.textContent='查詢'}}
}
async function showArchives(){
  if(!isAdmin()||!byId('archive-box').open)return;
  try{
    const rows=await getPages(collection().where('status','==','archived'));
    mergeOrdersIntoMemory(rows);
    byId('archive-list').innerHTML=rows.map(o=>'<div class="flex items-center gap-2 p-2 border-b"><span class="flex-1">'+escapeHtml(o.id+'　'+o.customerName+'　'+o.archivedOn)+'</span><button class="action-small" onclick="archiveOrder(\''+escJs(o.id)+'\',true)">還原</button></div>').join('')||'目前沒有封存訂單';
    renderOrdersGrid();
  }catch(e){showFailure(e)}
}
function archiveOrder(id,restore=false){
  const o=draftOf(id);
  if(!isAdmin()||!o||restore!==(o.status==='archived'))return;
  const verb=restore?'還原':'封存';
  openConfirmModal(verb+'訂單',verb+'「'+o.customerName+'」 '+id+'？'+(restore?'':'封存後會移出派工與報表，可從封存區還原。'),verb,'bg-slate-800 text-white',async()=>{
    if(restore)Object.assign(o,{status:o.archivedFrom||'pending',archivedFrom:'',archivedOn:''});
    else Object.assign(o,{archivedFrom:o.status,status:'archived',archivedOn:todayISO()});
    if(!await persistOrdersAndSync(o))return;
    renderOrdersGrid();await showArchives();showToast('訂單已'+verb);
  });
}
// 一筆交易內讀取舊單、檢查版本與新號，最後才寫入與移除舊文件。
async function persistOrdersAndSync(change,original=recordMap.get(change.id),creating=false,event=''){
  const e=epoch;
  if(syncBusy){showToast('上一筆仍在儲存，請稍後再試');return false}
  syncBusy=true;
  const release=showBusyOverlay('正在核對訂單並儲存…');
  let stage='檢查帳號與輸入';
  try{
    assertInput(currentUser&&firestoreDb,'請先登入。');
    assertInput(creating?isAdmin():!!original,'找不到原始訂單，請重新查詢。');
    assertInput(Ops.can(creating?'create':'edit'),'未開放此項操作');
    const proposed={...change};
    if(proposed.status==='cancelled'&&original?.status!=='cancelled'){
      assertInput(Ops.can('cancel'),'無取消權限');
      release.close();
      const reason=await Ops.reason();
      if(!reason||!currentSession(e))return false;
      proposed.cancelReason=reason;
    }
    const saved=await firestoreDb.runTransaction(async tx=>{
      assertInput(currentSession(e),'登入狀態已變更。');
      stage='檢查月結狀態';await Ops.guard(tx,original,proposed);stage='核對原單及單號';
      const col=collection();
      let raw;
      if(!creating){
        const prev=await tx.get(col.doc(original.id));
        assertInput(prev.exists&&sortedJSON(snapshotOrder(prev))===sortedJSON(original),'訂單已由其他裝置變更，請重新查詢再編輯。');
        raw=prev.data();
      }
      let id=proposed.id;
      if(creating||id!==original.id){
        const match=id.match(/^(MR-\d{8}-)(\d+)$/);
        assertInput(match,'單號格式錯誤。');
        let n=Number(match[2]);
        for(let tries=0;;tries++,n++){
          assertInput(tries<100&&Number.isSafeInteger(n),'無法取得可用單號，請重新查詢。');
          id=match[1]+String(n).padStart(3,'0');
          const target=await tx.get(col.doc(id));
          if(!target.exists)break;
          if(creating&&proposed.requestId&&target.data().requestId===proposed.requestId)return snapshotOrder(target);
        }
      }
      assertInput(currentSession(e),'登入狀態已變更。');
      stage='提交訂單、異動紀錄與備份待辦';
      const row={...proposed,id,revision:Number(original?.revision||0)+1,updatedAt:Date.now(),updatedBy:currentUser.id};
      let auditText = '';
      let techRealKeys = [];
      if (isAdmin()) {
        if (!creating && original.id!==id) {
          row.previousOrderId=original.id;
          row.previousOrderDate=original.date;
        }
        tx.set(col.doc(id),row);
      } else {
        // 以原始文件為底，只套用本次真實變更，避免把 UI 的預設欄位寫回舊單。
        assertInput(!creating && original.id === id,'師傅不可更換單號。');
        if (proposed.payment!==original.payment) row.paymentRevision=row.revision;
        const changed = Object.entries(row).filter(([key,val]) => sortedJSON(val)!==sortedJSON(original[key]));
        const realChanged = changed.filter(([key,val]) => !['revision','updatedAt','updatedBy'].includes(key) && (!(key in raw) ? val !== undefined : sortedJSON(val) !== sortedJSON(raw[key])));
        if (!realChanged.length) return { __noChange: true };
        techRealKeys = realChanged.map(([k]) => k);
        if(currentUser.techLevel==='sub'&&techRealKeys.every(k=>k==='notes')){
          assertInput(canChangeTechPayment(original)&&typeof row.notes==='string'&&row.notes.length<=1000,'請核對派工和備註長度。');
        }else if(currentUser.techLevel==='sub'){
          assertInput(canChangeTechPayment(original)&&row.payment!==original.payment&&
            techRealKeys.every(k=>['payment','paySurcharge','total','formulaStr','paymentRevision'].includes(k)),
            '小師傅只能更改本人待安裝單的付款方式或備註。');
          const calc=calculateOrderTotal({...original,payment:row.payment},original).stored;
          assertInput(row.total===calc.total&&(row.paySurcharge??0)===calc.paySurcharge,'請重新核對付款加價。');
        }
        tx.set(col.doc(id),{...raw,...Object.fromEntries(changed)});
      }

      const action=creating?'order_created':event||'drive_only';
      if(validHook(gdriveWebhookUrl)&&gdriveUploadMode!=='off')Ops.enqueue(tx,row,action);
      if(!creating){
        auditText=buildAuditChangesText(original,row);
        tx.set(firestoreDb.collection('mr_mahjong_audit').doc(id+'_v'+row.revision),
          {orderId:id,uid:row.updatedBy,actor:currentUser.name||row.updatedBy,revision:row.revision,at:row.updatedAt,changes:auditText});
      }
      if(!creating&&currentUser.role==='tech'&&techRealKeys.length)await sendTechEditNotification(row,techRealKeys,auditText,tx);
      if(!creating&&original.id!==id)tx.delete(col.doc(original.id));
      return { __row: row, __auditText: auditText, __techRealKeys: techRealKeys };
    });
    if(!currentSession(e))return false;
    if(saved?.__noChange){showToast('沒有任何修改，不需要儲存');return false;}
    const savedRow = saved?.__row || saved;
    const savedAuditText = saved?.__auditText || '';
    const savedTechKeys = saved?.__techRealKeys || [];
    if(!creating&&original.id!==savedRow.id)recordMap.delete(original.id);
    Object.assign(change,savedRow);
    if(!isAdmin() && (savedRow.status!=='pending'||currentUser.techLevel==='sub'&&savedRow.dispatchedToTechId!==currentUser.id)){
      recordMap.delete(savedRow.id);refreshMemory();
    }else mergeOrdersIntoMemory([savedRow]);
    if(reportMonth){
      const idx=reportRows.findIndex(r=>r.id===savedRow.id);
      if(!activeRecord(savedRow)){ if(idx!==-1) reportRows.splice(idx,1); }
      else if(idx!==-1){ reportRows[idx]=mapOrderRecord(savedRow); }
      else if(String(savedRow.date||'').startsWith(reportMonth)||String(savedRow.completedDate||'').startsWith(reportMonth)||String(savedRow.missingResolvedDate||'').startsWith(reportMonth)){
        reportRows.push(mapOrderRecord(savedRow));
      }
    }
    if(!creating&&!event&&gdriveUploadMode!=='off'&&validHook(gdriveWebhookUrl))Ops.dispatch(savedRow,'drive_only',true);
    syncLabel('已儲存');return true;
  }catch(err){
    if(currentSession(e)){
      if(!creating&&isAdmin())recheckOrder(original.id,e);
      syncLabel('儲存未完成',false);
      if(activeTabName==='orders'||activeTabName==='tech')refreshAllViews();
      showFailure(err,'儲存未完成 · '+stage);
    }
    return false;
  }finally{syncBusy=false;release.close()}
}
async function syncMetaToFirebase(){
  if(isAdmin()&&!Ops.can('settings')){showToast('無設定權限');return false}
  if(metaBusy){showToast('設定正在更新，請稍後重試');return false}
  const e=epoch,prev=clone(metaOriginal);
  metaBusy=true;
  const busy=showBusyOverlay('正在儲存設定…');
  try{
    ensureProductIds();
    const payload=clone(isAdmin()?{customerShippingRates,cardSurcharge,installmentSurcharge,stdAccessoriesList,catalog,comboRules,techTilesMap,announcementText,gdriveWebhookUrl,gdriveUploadMode}:{techTilesMap});
    if (!isAdmin()) {
      const key = currentUser.techKey;
      assertInput(currentUser.techLevel === 'master' && key,'只有主師傅可改庫存。');
      const own = {};
      if (techTilesMap[key]) own[key] = techTilesMap[key];
      if (techTilesMap.chairStock?.[key]) own.chairStock = {[key]:techTilesMap.chairStock[key]};
      payload.techTilesMap = clone(own);
    }
    await firestoreDb.runTransaction(async tx=>{
      const ref=metaRef(),snap=await tx.get(ref);
      assertInput(currentSession(e)&&sortedJSON(snap.exists?snap.data():{})===sortedJSON(prev),'設定已變更，請重新整理後再試。');
      tx.set(ref,{...payload,updatedAt:Date.now()},{merge:true});
    });
    if(!currentSession(e))return false;
    const snap=await metaRef().get(server);
    if(!currentSession(e))return false;
    metaOriginal=snap.data();applyMetaSnapshotData(clone(metaOriginal));return true;
  }catch(err){
    if(currentSession(e)){
      applyMetaSnapshotData({...clone(defaultSettings),...clone(metaOriginal)});refreshAllViews();showFailure(err,'設定未確認，請重新整理');
    }
    return false;
  }finally{metaBusy=false;busy.close()}
}
const defaultSettings=clone({customerShippingRates,cardSurcharge,installmentSurcharge,stdAccessoriesList,catalog,comboRules,techTilesMap,announcementText,gdriveWebhookUrl,gdriveUploadMode});

    // ===== workspace.js =====
    function updateAnnouncementBanner() {
      const b = document.getElementById('global-announcement-banner');
      const t = document.getElementById('global-announcement-text');
      if (!b || !t) return;
      if (announcementText && announcementText.trim()) {
        t.textContent = announcementText.trim();
        b.classList.remove('hidden');
      } else {
        b.classList.add('hidden');
      }
    }

    function enterAppWorkspace(isAuto) {
      document.getElementById('login-screen').classList.add('hidden');
      document.getElementById('app-shell').classList.remove('hidden');
      document.getElementById('app-shell').classList.add('flex');

      const badge = document.getElementById('current-user-badge');
      const adminNavs = document.querySelectorAll('.admin-nav');
      const techNavs = document.querySelectorAll('.tech-nav');

      mountAjieWorkspace();
      if (currentUser.role === 'tech') {
        badge.textContent = '🔧 師傅：' + currentUser.name;
        adminNavs.forEach(el => el.classList.add('hidden'));
        techNavs.forEach(el => el.classList.toggle('hidden', true));
        switchTab('tech');
      } else {
        const roleTag = currentUser.role === 'super_admin' ? '👑 最高權限：' : '📋 管理員：';
        badge.textContent = roleTag + currentUser.name;
        adminNavs.forEach(el => el.classList.remove('hidden'));
        techNavs.forEach(el => el.classList.add('hidden'));

        const superBtn = document.getElementById('super-admin-accounts-btn');
        if (superBtn) superBtn.classList.toggle('hidden', currentUser.role !== 'super_admin');
        const superPanel = document.getElementById('super-admin-accounts-panel');
        if (superPanel) superPanel.classList.add('hidden');

        document.getElementById('bound-store-signer-display').textContent = currentUser.name;
        syncSystemDateToForm();
        const { y, m } = getTodayParts();
        document.getElementById('settlement-month-picker').value = y + '-' + m;
        switchTab('create');
      }

      refreshAllViews();
      if (isAuto) showToast('🔒 已恢復安全登入：' + currentUser.name);
    }

    function applyTechTilesStockPanelState() {
      if (isAjieMaster()) return setTechTilesStockPanel(ajieStockOpen, false);
      let open = false;
      try { open = localStorage.getItem('mr_tiles_panel_open') === '1'; } catch (e) {}
      setTechTilesStockPanel(open, false);
    }
    function setTechTilesStockPanel(open, save) {
      const body = document.getElementById('tech-tiles-stock-body');
      const chev = document.getElementById('tech-tiles-stock-chevron');
      const btn = document.getElementById('tech-tiles-stock-toggle');
      if (!body || !chev || !btn) return;
      body.classList.toggle('hidden', !open);
      chev.textContent = open ? '收合 ▴' : '展開 ▾';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (save && isAjieMaster()) { ajieStockOpen = open; return; }
      if (save) { try { localStorage.setItem('mr_tiles_panel_open', open ? '1' : '0'); } catch (e) {} }
    }
    function toggleTechTilesStockPanel() {
      const body = document.getElementById('tech-tiles-stock-body');
      setTechTilesStockPanel(!!(body && body.classList.contains('hidden')), true);
    }

    const ADMIN_SECTION_TITLES = {
      shipping: '地區運費',
      surcharge: '付款費用加成',
      stock: '麻將庫存設定',
      catalog: '商品價格設定',
      combos: '套組優惠設定',
      std_acc: '附贈配件設定',
      announcement: '每日置頂公告',
      gdrive: '雲端存檔設定',
      audit_log: '最近修改紀錄',
      ops:'營運中心',accounts: '人員與權限'
    };
    let activeAdminSection = null;
    function openAdminSection(key) {
      if(key&&!['ops','accounts','audit_log'].includes(key)&&!Ops.can('settings'))key=null;
      if(key==='audit_log'&&!Ops.can('audit'))key=null;
      if(key==='ops')Ops.show();
      if (key === 'accounts' && currentUser?.role !== 'super_admin') key = null;
      if (key && !Object.prototype.hasOwnProperty.call(ADMIN_SECTION_TITLES, key)) key = null;
      activeAdminSection = key || null;
      const menu = byId('admin-settings-menu');
      const detail = byId('admin-settings-detail');
      const titleEl = byId('admin-section-title');
      if (!menu || !detail) return;
      const panels = detail.querySelectorAll('[data-admin-panel]');
      if (!activeAdminSection) {
        menu.classList.remove('hidden');
        detail.classList.add('hidden');
        panels.forEach(p => p.classList.add('hidden'));
        if (titleEl) titleEl.textContent = '';
        return;
      }
      menu.classList.add('hidden');
      detail.classList.remove('hidden');
      if (titleEl) titleEl.textContent = ADMIN_SECTION_TITLES[activeAdminSection] || '';
      panels.forEach(p => {
        p.classList.toggle('hidden', p.getAttribute('data-admin-panel') !== activeAdminSection);
      });
      if (activeAdminSection === 'audit_log' && typeof loadRecentAuditLog === 'function') {
        loadRecentAuditLog(true);
      }
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    }
    function openRecentAuditOverview() {
      if (!isAdmin()) return;
      switchTab('admin');
      openAdminSection('audit_log');
    }

    function switchTab(tabName) {
      if(!currentUser || (isAdmin()?tabName==='tech':tabName!=='tech'))return;
      if(tabName==='settlement'&&!Ops.can('reports'))return showToast('無報表權限');
      if(tabName==='create'&&!Ops.can('create'))tabName='orders';
      activeTabName = tabName;
      ['create', 'orders', 'settlement', 'admin', 'tech'].forEach(t => {
        const view = document.getElementById('view-' + t);
        const btn = document.getElementById('tab-btn-' + t);
        if (!view || !btn) return;
        if (t === tabName) {
          view.classList.remove('hidden');
          btn.style.backgroundColor = '#FFC800';
          btn.style.color = '#0F2B5B';
        } else {
          view.classList.add('hidden');
          btn.style.backgroundColor = 'transparent';
          btn.style.color = '#E2E8F0';
        }
      });
      if (tabName === 'admin') openAdminSection(null);
      refreshAllViews();
    if(isAdmin()&&tabName==='orders')loadAdminRecent();
    if(isAdmin()&&tabName==='settlement')syncAdminOrdersForTab({month:byId('settlement-month-picker').value});

      syncStickyHeaderOffset();
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    }

    function refreshAllViews() {
      if (!currentUser) return;
      if (currentUser.role === 'tech') {
        renderTechWorkspace();
      } else {
        document.getElementById('bound-store-signer-display').textContent = currentUser.name;
        const pendingCnt = orders.filter(o => o.status !== 'completed' && o.status !== 'cancelled').length;
        const navCntEl = document.getElementById('nav-order-count');
        if (navCntEl) navCntEl.textContent = pendingCnt;
        if (activeTabName === 'create') renderOrderFormControls();
        else if (activeTabName === 'orders') renderOrdersGrid();
        else if (activeTabName === 'settlement') renderSettlementAndSalesView();
        else if (activeTabName === 'admin') renderAdminControls();
        else {
          renderOrderFormControls();
          renderOrdersGrid();
        }
      }
    }

    // ==================== 站內通知小鈴鐺（取代 LINE 通知） ====================
    const NOTIF_COLLECTION = 'mr_mahjong_notifications';
    let notificationsList = [];
    let notifFilterMode = 'all';
    let notifInitialized = false;
    let notifKnownIds = new Set();

    let noticePage=null,noticeLock=null;
    function releaseNoticeScroll(){
      if(!noticeLock)return;
      const {x,y,css,overflow}=noticeLock;
      noticeLock=null;
      document.body.style.cssText=css;
      document.documentElement.style.overflow=overflow;
      window.scrollTo({left:x,top:y,behavior:'instant'});
      byId('notif-bell-btn')?.focus({preventScroll:true});
    }
    function resetNotifState() {
      noticePage=null;
      closeModal('notif-modal');
      notificationsList = [];
      notifFilterMode = 'all';
      notifInitialized = false;
      notifKnownIds = new Set();
      renderNotifBadge();
    }

    function isNotifUnread(n) {
      if (!currentUser || !n) return false;
      return !(Array.isArray(n.readBy) && n.readBy.includes(currentUser.id));
    }

    function formatNotifTime(ts) {
      const n = Number(ts || 0);
      if (!n) return '';
      const diff = Date.now() - n;
      if (diff >= 0 && diff < 60000) return '剛剛';
      if (diff >= 0 && diff < 3600000) return Math.floor(diff / 60000) + ' 分鐘前';
      if (diff >= 0 && diff < 86400000) return Math.floor(diff / 3600000) + ' 小時前';
      const d = new Date(n);
      const pad = v => String(v).padStart(2, '0');
      return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function renderNotifBadge() {
      const unread = notificationsList.filter(isNotifUnread).length;
      const badge = byId('notif-badge');
      const modalBadge = byId('notif-modal-unread');
      if (badge) {
        badge.textContent = unread > 99 ? '99+' : noticePage?.more?(unread?unread+'+':'…'):String(unread);
        badge.title=noticePage?.more?'只計已載入的通知':'未讀通知';
        badge.classList.toggle('hidden', unread === 0&&!noticePage?.more);
      }
      if (modalBadge) {
        modalBadge.textContent = unread + (noticePage?.more?' 則已載入未讀':' 則未讀');
        modalBadge.classList.toggle('hidden', unread === 0);
      }
      const markAllBtn = byId('notif-mark-all-btn');
      if (markAllBtn) markAllBtn.disabled = !unread&&!noticePage?.more;
    }

    function startNotificationListener(e) {
      if (!currentUser || !firestoreDb) return;
      const col = firestoreDb.collection(NOTIF_COLLECTION);
      let q;
      if (isAdmin()) {
        q = col.where('targetChannel', '==', 'admin').orderBy('createdAt', 'desc').limit(50);
      } else if (currentUser.role === 'tech' && currentUser.techLevel === 'master') {
        q = col.where('targetChannel', 'in', ['team:' + currentUser.techKey, 'user:' + currentUser.id]).orderBy('createdAt', 'desc').limit(50);
      } else if (currentUser.role === 'tech' && currentUser.techLevel === 'sub') {
        q = col.where('targetChannel', '==', 'user:' + currentUser.id).orderBy('createdAt', 'desc').limit(50);
      } else {
        return;
      }
      const page=noticePage={q,cursor:null,busy:false,more:false,error:false};
      notificationsList=[];
      notifInitialized = false;
      notifKnownIds = new Set();
      stops.push(q.onSnapshot(snap => {
        if (!currentSession(e)||noticePage!==page) return;
        const rows = snap.docs.map(d => ({ ...d.data(),id:d.id }))
          .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
        if (notifInitialized) {
          for (const item of rows) {
            if (!notifKnownIds.has(item.id) && isNotifUnread(item)) {
              showToast('🔔 ' + (item.title || '收到新通知'));
              break;
            }
          }
        }
        notifKnownIds = new Set(rows.map(x => x.id));
        notifInitialized = true;
        if(!page.paged&&!page.busy){
          page.cursor=snap.docs.at(-1);
          page.more=snap.docs.length===50;
        }
        page.error=false;
        const retained=(page.paged||page.busy)?notificationsList.filter(n=>!notifKnownIds.has(n.id)):[];
        notificationsList=rows.concat(retained);
        // Older pages are fetched only on request.
        renderNotifBadge();
        const modal = byId('notif-modal');
        if (modal && !modal.classList.contains('hidden')) renderNotifList();
      }, err => {
        if(noticePage===page){page.error=true;renderNoticeFoot()}
      }));
    }

    async function sendTechEditNotification(order, changedKeys, auditText,tx=null) {
      if (!currentUser || currentUser.role !== 'tech' || !firestoreDb) return;
      const keys = Array.isArray(changedKeys) ? changedKeys : [];
      // 僅標記「當日安裝」為師傅個人列印標籤，不打擾管理員
      if (!keys.length || keys.every(k => k === 'isTodayInstall' || k === 'todayInstallDate')) return;
      const roleLabel = currentUser.techLevel === 'sub' ? '小師傅' : '大師傅';
      const actorName = String(currentUser.name || '師傅');
      const onlyMissing = keys.every(k => k === 'missingAccessories');
      const onlyPay = keys.includes('payment') && keys.every(k => ['payment', 'paySurcharge', 'total', 'formulaStr', 'paymentRevision'].includes(k));
      const type = onlyMissing ? 'missing_updated' : (onlyPay ? 'payment_changed' : 'order_edited');
      const title = onlyMissing
        ? '📦 ' + roleLabel + ' ' + actorName + ' 更新了缺件登記'
        : onlyPay
          ? '💳 ' + roleLabel + ' ' + actorName + ' 更改了付款方式'
          : '🔧 ' + roleLabel + ' ' + actorName + ' 修改了訂單';
      const summaryLines = String(auditText || '更新訂單資料').split('\n').filter(Boolean).map(s => '• ' + s).join('\n');
      const statusTag = statusLabels[order.status] || order.status || '';
      const body = (order.id + '（' + (order.customerName || '未填姓名') + (statusTag ? '・' + statusTag : '') + '）\n' + summaryLines);
      const baseDoc = {
        type,
        title: title.slice(0, 120),
        body,
        orderId: String(order.id || '').slice(0, 60),
        recordId: String(order.id || '').slice(0, 80),
        orderStatus: ['pending', 'completed', 'cancelled'].includes(order.status) ? order.status : 'pending',
        actorUid: currentUser.id,
        actorName,
        createdAt: Date.now(),
        readBy: []
      };
      const channels = ['admin'];
      if (currentUser.techLevel === 'sub' && currentUser.techKey) {
        channels.push('team:' + currentUser.techKey);
      }
      const col = firestoreDb.collection(NOTIF_COLLECTION);
      const e=epoch,batchId=col.doc().id;
      if(tx){
        channels.forEach((ch,k)=>tx.set(col.doc(batchId+'_'+k),{...baseDoc,targetChannel:ch}));
        return;
      }
      for(let i=0;i<2;i++){
        if(!currentSession(e))return;
        const batch=firestoreDb.batch();
        channels.forEach((ch,k)=>batch.set(col.doc(batchId+'_'+k),{...baseDoc,targetChannel:ch}));
        try{await batch.commit();return}catch(err){
          if(i||!['unavailable','aborted','deadline-exceeded'].includes(err.code))throw err;
          await new Promise(resolve=>setTimeout(resolve,850));
        }
      }
    }

    function renderNoticeFoot(){
      const p=noticePage,b=byId('notif-more');
      if(!b)return;
      b.disabled=!p||p.busy||p.error||!p.more;
      b.textContent=p?.error?'同步失敗，請重新整理':p?.busy?'讀取中…':p?.more?'載入更早通知':'已載入全部通知';
    }
    async function olderNotices(quiet=false){
      const p=noticePage;
      if(!currentUser||!p?.cursor||p.busy||!p.more||p.error)return;
      p.busy=true;renderNoticeFoot();
      try{
        const cursor=p.cursor;
        const snap=await p.q.startAfter(cursor).get(server);
        if(p!==noticePage)return;
        p.paged=true;
        const seen=new Set(notificationsList.map(n=>n.id));
        for(const d of snap.docs)if(!seen.has(d.id))notificationsList.push({...d.data(),id:d.id});
        p.cursor=snap.docs.at(-1);p.more=snap.docs.length===50;
        if(!quiet){renderNotifBadge();renderNotifList()}
      }catch{if(p===noticePage)showToast('舊通知讀取失敗，請重試')}
      finally{p.busy=false;if(p===noticePage)renderNoticeFoot()}
    }
    function openNotifModal() {
      if (!currentUser) return;
      renderNotifBadge();
      const m = byId('notif-modal');
      if (m) {
        if(!noticeLock){
          noticeLock={x:scrollX,y:scrollY,css:document.body.style.cssText,overflow:document.documentElement.style.overflow};
          Object.assign(document.body.style,{position:'fixed',top:-scrollY+'px',left:-scrollX+'px',width:'100%',overflow:'hidden'});
          document.documentElement.style.overflow='hidden';
        }
        byId('opfind').value=byId('opday').value='';byId('opsearch').open=false;setNotifFilter('all');
        m.classList.remove('hidden');
        m.classList.add('flex');
        byId('notif-list').scrollTop=0;
        m.querySelector('[aria-label="關閉通知中心"]').focus({preventScroll:true});
      }
    }

    function setNotifFilter(mode) {
      notifFilterMode = mode === 'unread' ? 'unread' : 'all';
      byId('notif-filter-all')?.classList.toggle('active', notifFilterMode === 'all');
      byId('notif-filter-unread')?.classList.toggle('active', notifFilterMode === 'unread');
      renderNotifList();byId('notif-list').scrollTop=0;
    }

    function renderNotifList() {
      renderNoticeFoot();
      const box = byId('notif-list');
      if (!box) return;
      const list = (notifFilterMode === 'unread' ? notificationsList.filter(isNotifUnread) : notificationsList).filter(Ops.filter);
      if (!list.length) {
        box.innerHTML = '<div class="py-10 text-center text-slate-400 font-bold text-sm">' +
          (byId('opfind').value||byId('opday').value?'已載入的通知沒有符合結果':notifFilterMode === 'unread' ? (noticePage?.more?'已載入的通知均已讀，仍可載入更早通知':'目前沒有未讀通知 👍') : '目前還沒有任何通知紀錄') + '</div>';
        return;
      }
      box.innerHTML = list.map(n => {
        const unread = isNotifUnread(n);
        return '<button type="button" onclick="Ops.details(\'' + escJs(n.id) + '\')" class="notif-item ' + (unread ? 'unread' : '') + '">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<div class="flex items-center gap-2 min-w-0">' +
              (unread ? '<span class="notif-dot" aria-label="未讀"></span>' : '') +
              '<span class="font-black text-[#0F2B5B] text-sm truncate">' + escapeHtml(n.title || '系統通知') + '</span>' +
            '</div>' +
            '<span class="text-[11px] font-bold text-slate-400 shrink-0">' + escapeHtml(formatNotifTime(n.createdAt)) + '</span>' +
          '</div>' +
          '<div class="mt-1.5 text-xs font-bold text-slate-600 whitespace-pre-line leading-relaxed">' + escapeHtml(String(n.body||'').slice(0,160)+(String(n.body||'').length>160?'…':'')) + '</div>' +
          (n.orderId ? '<div class="mt-2 text-[11px] font-black text-sky-700">展開通知 · ' + escapeHtml(n.orderId) + ' →</div>' : '') +
        '</button>';
      }).join('');
    }

    async function markNotificationRead(id) {
      if (!currentUser || !firestoreDb || !id) return;
      const target = notificationsList.find(n => n.id === id);
      if (target && !isNotifUnread(target)) return;
      if (target) {
        target.readBy = Array.isArray(target.readBy) ? [...new Set([...target.readBy, currentUser.id])] : [currentUser.id];
        renderNotifBadge();
      }
      try {
        await firestoreDb.collection(NOTIF_COLLECTION).doc(id).update({
          readBy: firebase.firestore.FieldValue.arrayUnion(currentUser.id)
        });
      } catch (err) {
        if(notificationsList.includes(target)){target.readBy=target.readBy.filter(v=>v!==currentUser?.id);renderNotifBadge();renderNotifList();showToast('未能標為已讀，請重試')}
      }
    }

    async function markAllNotificationsRead() {
      if (!currentUser || !firestoreDb) return;
      const initialPage=noticePage;
      if(initialPage?.more&&!initialPage.error){if(!confirm('將載入較早通知並全部設為已讀，可能需要一點時間。繼續？'))return;await Ops.allNotices()}
      if(initialPage!==noticePage||!currentUser)return;
      if((initialPage?.more||initialPage?.error)&&!confirm('歷史尚未讀完，只標記已載入的通知？'))return;
      const unread = notificationsList.filter(isNotifUnread);
      if (!unread.length) return;
      const uid = currentUser.id;
      const page=noticePage;
      try {
        const col=firestoreDb.collection(NOTIF_COLLECTION);
        for(let i=0;i<unread.length;i+=400){
          if(!currentUser||uid!==currentUser.id||page!==noticePage)return;
          const batch=firestoreDb.batch(),part=unread.slice(i,i+400);
          part.forEach(n=>batch.update(col.doc(n.id),{readBy:firebase.firestore.FieldValue.arrayUnion(uid)}));
          await batch.commit();
          if(page!==noticePage)return;
          const ids=new Set(part.map(n=>n.id));
          notificationsList.forEach(n=>{if(ids.has(n.id)&&isNotifUnread(n))n.readBy=[...(n.readBy||[]),uid]});
          renderNotifBadge();renderNotifList();
        }
        showToast('已將載入的通知設為已讀');
      }catch{if(page===noticePage)showToast('部分通知未能標記，請重試')}
    }

    async function openOrderFromNotification(notifId) {
      const n = notificationsList.find(x => x.id === notifId);
      if (!n) return;
      markNotificationRead(notifId);
      closeModal('notif-modal');
      const orderId = String(n.orderId || '').trim();
      if (!orderId) return;
      if (isAdmin()) {
        if (String(n.recordId || '').startsWith('R-')) {
          switchTab('orders');
          if (typeof openOrderRepairs === 'function') await openOrderRepairs(orderId,n.recordId);
          return;
        }
        await jumpToAdminOrder(orderId);
        return;
      }
      // 師傅點擊通知
      if (String(n.recordId || '').startsWith('R-')) {
        switchTab('tech');
        openAjiePage('repair');
        const sess=epoch, rid=String(n.recordId);
        try{
          const snap=await firestoreDb.collection(fieldCol).doc(rid).get(server);
          if(!currentSession(sess)||ajiePage!=='repair')return;
          if(!snap.exists||snap.data().sourceOrderId!==orderId)throw Error('changed');
          const record=snapshotOrder(snap);
          const area=byId('fv-found');
          if(area)area.innerHTML='<b>通知指定維修單</b>'+(record.status==='pending'&&fieldGet(rid,true)?fieldLine(fieldGet(rid,true),true):'<p>'+fe([rid,record.customerName,record.completedDate||record.visitDate,record.issue].filter(Boolean).join(' · '))+'</p>');
          area?.scrollIntoView({block:'center'});
        }catch{if(currentSession(sess))showToast('目前不能開啟該筆維修，請核對派工或權限')}
        return;
      }
      const inPending = orders.find(o => o.id === orderId);
      if (inPending) {
        switchTab('tech');
        openAjiePage('jobs');
        if (byId('tech-order-search-input')) byId('tech-order-search-input').value = orderId;
        renderTechWorkspace();
        return;
      }
      try {
        const snap = await collection().doc(orderId).get(server);
        if (snap.exists) {
          const row = snapshotOrder(snap);
          openOrderPreviewModal(row.id, row);
        } else {
          showToast('找不到這張訂單，可能已被封存或轉移區域');
        }
      } catch (err) {
        showToast('無法開啟此訂單，請至「訂單查詢」手動搜尋 ' + orderId);
      }
    }

    async function jumpToAdminOrder(orderId) {
      if (!isAdmin() || !orderId) return;
      switchTab('orders');
      if(byId('admin-find').disabled)return showToast('正在查詢，請稍後再點通知');
      byId('order-search-input').value=orderId;
      await searchCustomerOrdersOnDemand(orderId);
    }

    // ==================== 網路斷線橫幅 ＋ 誤關網頁防呆 ====================
    function updateOnlineBanner() {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      const banner = byId('offline-banner');
      if (banner) banner.classList.toggle('hidden', !offline);
      if (offline && currentUser) syncLabel('無網路連線', false);
      else if (!offline && currentUser && liveReady) syncLabel('已連線 · 備份另查');
      if (typeof syncStickyHeaderOffset === 'function') syncStickyHeaderOffset();
    }

    function hasUnsavedWork() {
      if (!currentUser) return false;
      const editModal = byId('edit-order-modal');
      if (editModal && !editModal.classList.contains('hidden')) return true;
      if (isAdmin() && activeTabName === 'create') {
        const fields = ['in-customer-name', 'in-phone', 'in-address'];
        if (fields.some(id => String(byId(id)?.value || '').trim() !== '')) return true;
      }
      return false;
    }

    window.addEventListener('online', () => {
      updateOnlineBanner();
      if (currentUser) showToast('✅ 網路已恢復連線');
    });
    window.addEventListener('offline', () => {
      updateOnlineBanner();
      if (currentUser) showToast('⚠️ 目前沒有網路連線，請暫停儲存');
    });
    window.addEventListener('beforeunload', e => {
      if (hasUnsavedWork()) {
        e.preventDefault();
        e.returnValue = '';
      }
    });


