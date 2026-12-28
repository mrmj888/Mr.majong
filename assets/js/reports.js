    // ===== reconciliation.js =====
    // ==================== 師傅對帳系統計算與 Excel 匯出 ====================

    function calcChairAssemblyFee(chairModel) {
      const ch = String(chairModel || '').trim();
      if (!ch || ch === '無') return 0;
      if (ch.includes('一號椅') || ch.includes('1號椅') || ch.includes('一般椅')) return 500;
      if (ch.includes('二號椅') || ch.includes('2號椅')) return 1000;
      if (ch.includes('六號椅') || ch.includes('6號椅')) return 1000;
      return 0;
    }

    // 對帳只讀成交時的配件及付款方式，避免用現行商品目錄回推舊訂單。
    function reconLighting(o) {
      const list = Array.isArray(o.addons) ? o.addons : [];
      const lights = new Set(list.filter(name => /^(?:LED)?(?:邊框燈條?|燈條|燈帶|桌燈)$/i.test(String(name).replace(/\s/g,''))));
      let n = 0;
      for (const name of lights) n += getAddonQty(name, list, o.addonQuantities);
      return n > 1 ? '桌燈 × ' + n : n ? '桌燈' : '';
    }

    function reconPayment(value) {
      const pay = String(value || '').trim();
      if (['信用卡', '信用卡刷卡'].includes(pay)) return '刷卡';
      if (['轉帳', '匯款'].includes(pay)) return '銀行轉帳';
      if (['信用卡分期', '刷卡分期', '分期付款'].includes(pay)) return '分期';
      return pay;
    }

    const reconMethods = ['現金','刷卡','分期','銀行轉帳'];
    const reconColumns = [
      ['seq','編號',12],['date','日期',13],['customer','客戶名稱',14],['phone','電話',16],['address','地址',44],
      ['gross','實收金額',13],['install','裝機費用',13],['floor','樓層',10],['chair','椅子組裝費',14],
      ['noncash','刷卡/轉帳',14],['net','結帳',13],['tech','裝機人員',12],['accessories','配件',20],['notes','備註',28]
    ];
    const reconMoney = ['gross','install','floor','chair','noncash','net'];
    function reconSums() {
      return {count:0,gross:0,install:0,floor:0,chair:0,noncash:0,net:0};
    }
    function addReconRow(sum, row) {
      sum.count++;
      for(const key of reconMoney) {
        sum[key]+=row[key];
        assertInput(Number.isSafeInteger(sum[key]),'對帳金額超過可計算範圍。');
      }
    }
    function advanceEntries(o){
      if(Array.isArray(o.advanceLedger))return o.advanceLedger.map(entry=>({...entry}));
      if(!o.missingResolvedInfo&&!o.missingAdvanceAmount)return [];
      return [{day:o.missingResolvedDate||o.completedDate||o.date||'',handler:o.missingResolvedBy||'',items:o.missingResolvedInfo||'舊單代墊',amount:Number(o.missingAdvanceAmount||0)}];
    }
    function monthAdvances(o,ym){return advanceEntries(o).filter(x=>x.day.startsWith(ym))}
    function monthMoney(o,ym){return monthAdvances(o,ym).reduce((v,x)=>v+x.amount,0)}
    function reconDetails(o,index) {
      const method=reconPayment(o.payment);
      const gross=Number(o.total);
      const noncash=method==='現金'?0:gross;
      const install=bossSelf(o)?0:calcTechInstallFeeByAddress(o.address);
      const floor=Number(o.floorFee??0);
      const chair=calcChairAssemblyFee(o.chairModel);
      const seat=normalizeChairName(o.chairModel)||(o.addons?.includes('麻將椅')?'麻將椅':'');
      const accessories=[reconLighting(o),seat].filter(Boolean).join('/');
      const address=appendFloorSuffixToAddress(o.address,o.floorAddressSuffix);
      const crossZero=o.techKey==='ajie'&&!bossSelf(o)&&install===0&&detectRegionAndTech(o.address).techKey==='aqi';
      const notes=[crossZero?'跨區裝機費 0 元':'',o.notes,o.kinmenNoWarranty?'金門不保固':''].filter(Boolean).join(' / ');
      return {seq:index+1,date:o.completedDate,customer:o.customerName||'',phone:String(o.phone||''),
        address,gross,install,floor,chair,method,noncash,net:gross-install-floor-chair-noncash,
        tech:getCompletedInstallerName(o),accessories,notes};
    }

    function getCompletedInstallerName(o) {
      if (o.completedByTechName && String(o.completedByTechName).trim()) return String(o.completedByTechName).trim();
      // 派工資料不代表實際裝機人員。管理員代結案與缺少完工紀錄的舊單不猜測姓名。
      return '待確認';
    }

    function toggleTechToolsPanel() {
      const panel = document.getElementById('tech-tools-panel');
      const btn = document.getElementById('tech-tools-toggle');
      if (!panel) return;
      const open = panel.classList.toggle('hidden') === false;
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    function updateTechToolsBadge() {
      const v = document.getElementById('tech-payment-filter-select')?.value || 'ALL';
      const badge = document.getElementById('tech-tools-badge');
      if (badge) badge.classList.toggle('hidden', v === 'ALL');
    }

    // 月份範圍查詢需要的複合索引可能尚未啟用。改用相同師傅範圍加單日等值查詢。
    async function readReconciliationDays(scope, ym, half, session, busy, field = 'completedDate', stillNeeded = null) {
      const [year, month] = ym.split('-').map(Number);
      const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
      const from = half === 'H1' ? 1 : 16;
      const to = half === 'H1' ? 15 : last;
      const byOrder = new Map();
      for (let start = from; start <= to; start += 4) {
        if (!currentSession(session) || (stillNeeded && !stillNeeded())) return [];
        const end = Math.min(start + 3, to);
        busy.update('正在逐日核對 ' + ym + '（' + start + ' 至 ' + end + ' 日）…');
        const batch = [];
        for (let day = start; day <= end; day++) {
          const date = ym + '-' + String(day).padStart(2, '0');
          batch.push(getPages(scope.where(field, '==', date), session, stillNeeded));
        }
        // 任一天失敗就中止整次匯出，避免只拿到部分帳款。
        for (const rows of await Promise.all(batch)) {
          for (const row of rows) byOrder.set(row.id, row);
        }
      }
      return [...byOrder.values()];
    }

    let reconciliationSession = null;
    async function exportTechReconciliationExcel(sourceMode) {
      if(!Ops.can('export'))return showToast('未開放報表匯出');
      const session = epoch;
      if (!currentUser || reconciliationSession === session) return;
      if (sourceMode === 'tech' ? currentUser.role !== 'tech' : !isAdmin()) return;
      reconciliationSession = session;
      hideNotice();
      const busy = showBusyOverlay('正在核對完工訂單…');
      try {
        await runReconciliationExport(sourceMode, session, busy);
      } catch (err) {
        if (!currentSession(session)) return;
        console.warn('對帳未完成', err);
        const code = String(err?.code || '').split('/').pop();
        const hints = {
          'failed-precondition': '對帳查詢未就緒，請管理員核對 Firestore 的師傅與完工日期索引。',
          'permission-denied': '此帳號無法讀取對帳所需的完工單，請管理員確認權限。',
          'unavailable': '暫時無法連線至資料庫，請確認網路後重試。',
          'deadline-exceeded': '讀取逾時，請稍後重試。'
        };
        showAlertModal('對帳未完成，未匯出檔案', (hints[code] || '請稍後重試或聯絡管理員。') + (code ? '（' + code + '）' : ''));
      } finally {
        busy.close();
        if (reconciliationSession === session) reconciliationSession = null;
      }
    }

    async function runReconciliationExport(sourceMode, session, busy) {
      const { y, m, d } = getTodayParts();
      const defaultYM = y + '-' + m;
      let targetMonth = (sourceMode === 'admin' && document.getElementById('settlement-month-picker')?.value)
        ? document.getElementById('settlement-month-picker').value
        : defaultYM;

      let periodMode = 'ALL';
      const manual = sourceMode === 'tech' && isAjieMaster() && byId('aj-period').value !== 'AUTO';
      if (manual) {
        targetMonth = byId('aj-bill-month').value;
        if (!realDate(targetMonth + '-01') || targetMonth < '1900-01') return showAlertModal('請選擇完工月份','月份格式不正確。');
      }
      if (sourceMode === 'admin') {
        periodMode = document.getElementById('settlement-period-select')?.value || 'ALL';
      } else if (sourceMode === 'tech') {
        // 師傅端自動依今日日期判斷上半月（1～15號）或下半月（16號～月底），若無單則自動帶出當月全部完工單
        periodMode = manual ? byId('aj-period').value : (Number(d) <= 15 ? 'H1' : 'H2');
      }

      // 管理端匯出的師傅對帳表只算阿杰（北區＋南區）的單，不算阿齊
      const techFilter = 'ajie';

      const matchMonthAndPeriod = (o, pMode) => {
        if (o.status !== 'completed') return false;
        const compDate = String(o.completedDate || '');
        if (!realDate(compDate) || !compDate.startsWith(targetMonth+'-')) return false;

        if (sourceMode === 'tech' && currentUser && currentUser.role === 'tech') {
          if (currentUser.techLevel === 'sub') {
            if (o.dispatchedToTechId !== currentUser.id) return false;
          } else {
            if (o.techKey !== (currentUser.techKey || 'ajie')) return false;
          }
        } else if (o.techKey !== techFilter) {
          return false;
        }

        const dayNum = parseInt(compDate.slice(8, 10), 10) || 1;
        if (pMode === 'H1') return dayNum >= 1 && dayNum <= 15;
        if (pMode === 'H2') return dayNum >= 16 && dayNum <= 31;
        return true;
      };

      const scope = sourceMode === 'tech' ? scopedOrders().where('status','==','completed') : scopedOrders();
      let exportPool;
      let daily = false;
      try {
        exportPool = await getPages(monthQuery(scope, 'completedDate', targetMonth), session);
      } catch (err) {
        if (!currentSession(session)) return;
        const code = String(err?.code || '').split('/').pop();
        if (sourceMode !== 'tech' || code !== 'failed-precondition') throw err;
        console.warn('對帳月份查詢未就緒，改按完工日讀取。', err);
        daily = true;
        exportPool = [];
        for (const half of periodMode === 'ALL' ? ['H1','H2'] : [periodMode]) {
          const days = await readReconciliationDays(scope, targetMonth, half, session, busy);
          exportPool = exportPool.concat(days);
        }
      }
      if (!currentSession(session)) return;
      let targetOrders = exportPool.filter(o => matchMonthAndPeriod(o, periodMode));
      if (sourceMode === 'tech' && !manual && targetOrders.length === 0) {
        // 延用原本的空期規則，當期無完工單才讀另一個半月。
        if (daily) {
          const other = periodMode === 'H1' ? 'H2' : 'H1';
          exportPool = await readReconciliationDays(scope, targetMonth, other, session, busy);
          if (!currentSession(session)) return;
        }
        periodMode = 'ALL';
        targetOrders = exportPool.filter(o => matchMonthAndPeriod(o, periodMode));
      }
      const uncertain = targetOrders.find(o => {
        const region = detectRegionAndTech(o.address);
        return !bossSelf(o) && (region.unknown || region.isUnsupported);
      });
      if (uncertain) return showAlertModal('請先核對裝機費', uncertain.id + ' 的縣市或服務範圍無法確認，已停止匯出。');

      targetOrders.sort((a, b) => String(a.completedDate || a.date || '').localeCompare(String(b.completedDate || b.date || '')));

      if (targetOrders.length === 0) {
        showAlertModal('沒有可匯出的完工單', targetMonth + ' 這段期間，' + (sourceMode === 'tech' && currentUser ? (currentUser.name || '你') : '阿杰') + '還沒有按過「確認安裝完成」的單。');
        return;
      }

      const invalid = targetOrders.find(o => [o.total, o.floorFee??0].some(v=>{
        return v==null || String(v).trim()==='' || !Number.isSafeInteger(Number(v)) || Number(v)<0;
      }));
      if(invalid)return showAlertModal('請核對金額',invalid.id+' 的應收或樓層費格式不正確。');
      const unknown = targetOrders.find(o=>!reconMethods.includes(reconPayment(o.payment)));
      if (unknown) return showAlertModal('請核對付款方式',unknown.id+' 的付款方式空白或無法辨識，請確認後重新匯出。');
      const periodLabel = periodMode === 'H1' ? '1號至15號' : (periodMode === 'H2' ? '16號至月底' : '整月(1日至月底)');
      const rowCount = targetOrders.length;
      const table = reconTable(targetOrders,targetMonth+' '+periodLabel);
      const finalSettlementAmount = table.totals.net;
      const result = (finalSettlementAmount<0?'應付師傅':'師傅應匯')+' NT$ '+Math.abs(finalSettlementAmount).toLocaleString();
      const whoTag = (sourceMode === 'tech' && currentUser) ? ('_' + currentUser.name) : '';
      const baseName = 'Mr麻將_師傅對帳表_' + targetMonth + '_' + periodLabel + (whoTag || '_阿杰');

      busy.update('正在產生 Excel 檔…');
      let blob;
      try {
        const JSZip = await loadJsZipLib();
        if (!currentSession(session)) return;
        blob = await buildReconXlsxBlob(JSZip, table);
      } catch (err) {
        if (!currentSession(session)) return;
          // 備援：Excel 檔案產生失敗（例如沒網路）時，改下載 CSV（UTF-8 含 BOM，Excel 可直接開啟）
          const csv = reconCsv(table);
          saveBlobToDevice(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), baseName + '.csv');
          showToast('⚠️ Excel 檔案產生失敗，已改匯出 CSV（可用 Excel 開啟）。' + result);
          return;
      }
      if (!currentSession(session)) return;
      saveBlobToDevice(blob, baseName + '.xlsx');
      showToast('已匯出 ' + periodLabel + ' 對帳 Excel，共 ' + rowCount + ' 單，' + result);
    }
    // ===== excel.js =====
    let jsZipLibPromise = null;
    function loadJsZipLib() {
      if (window.JSZip) return Promise.resolve(window.JSZip);
      if (jsZipLibPromise) return jsZipLibPromise;
      const scripts = [
        { src: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', integrity: 'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG' }
      ];
      const tryLoad = (i) => new Promise((resolve, reject) => {
        if (i >= scripts.length) return reject(new Error('load failed'));
        const sc = document.createElement('script');
        const timer = setTimeout(() => { sc.onload = sc.onerror = null; reject(new Error('timeout')); }, 15000);
        sc.src = scripts[i].src;
        sc.integrity = scripts[i].integrity;
        sc.crossOrigin = 'anonymous';
        sc.referrerPolicy = 'no-referrer';
        sc.onload = () => { clearTimeout(timer); window.JSZip ? resolve(window.JSZip) : reject(new Error('missing')); };
        sc.onerror = () => { clearTimeout(timer); tryLoad(i + 1).then(resolve, reject); };
        document.head.appendChild(sc);
      });
      jsZipLibPromise = tryLoad(0).catch(err => { jsZipLibPromise = null; throw err; });
      return jsZipLibPromise;
    }

    // 以 JSZip 直接組出標準 .xlsx（Office Open XML）。不依賴會用到 eval 的大型套件，符合網站 CSP。
    // 同一組明細、分組和總計供 XLSX 與 CSV 共用。Excel 公式另存快取結果，手機預覽也能看。
    function reconTable(orders, label) {
      const totals = reconSums();
      const byMethod = new Map(reconMethods.map(name=>[name,reconSums()]));
      const rows = orders.map((o,index)=>{
        const row = reconDetails(o,index);
        addReconRow(totals, row);
        addReconRow(byMethod.get(row.method), row);
        return row;
      });
      const headings = reconColumns.map(c=>c[1]);
      const groupHeadings = ['付款方式','完工單數',...reconMoney.map(key=>reconColumns.find(c=>c[0]===key)[1])];
      const summary = [...byMethod].map(([name,s])=>[name,s.count,...reconMoney.map(key=>s[key])]);
      const subtotal = '全部完工單　' + label + '　共 ' + totals.count + ' 單';
      const finalLabel = '結帳 ＝ 實收金額 − 裝機費用 − 樓層 − 椅子組裝費 − 刷卡/轉帳（含分期）';
      return {rows, totals, headings, groupHeadings, summary, subtotal, finalLabel};
    }

    function reconCsv(table) {
      const {rows, totals, headings, groupHeadings, summary, subtotal, finalLabel} = table;
      const lines = [headings, ...rows.map(row=>reconColumns.map(([k])=>{
          if(k==='date')return row.date.slice(5,7)+'/'+row.date.slice(8)+'/'+row.date.slice(2,4);
          if(['floor','chair','noncash'].includes(k) && row[k]===0)return '';
          return row[k];
        })),
        reconColumns.map(([k],i)=>i===0 ? subtotal : reconMoney.includes(k) ? totals[k] : ''),
        reconColumns.map(([k],i)=>i===0 ? finalLabel : k==='net' ? totals.net : ''),
        [], groupHeadings, ...summary, ['合計', totals.count, ...reconMoney.map(k=>totals[k])]];
      const csvCell = value=>{
        if (typeof value==='number') return String(value);
        let t=String(value ?? '');
        if (/^\s*[=+\-@]/.test(t)) t="'"+t;
        return '"' + t.replace(/"/g, '""') + '"';
      };
      return '\uFEFF'+lines.map(line=>line.map(csvCell).join(',')).join('\r\n');
    }

    // 客戶名稱黃底。O 欄隱藏付款方式，讓排序、修正實收額後也能依付款方式重算。
    function reconStyles() {
      const font=b=>'<font>'+(b?'<b/>':'')+'<sz val="11"/><name val="Microsoft JhengHei"/></font>';
      const fill=c=>'<fill><patternFill patternType="solid"><fgColor rgb="'+c+'"/><bgColor indexed="64"/></patternFill></fill>';
      const side=['left','right','top','bottom'].map(k=>'<'+k+' style="thin"><color rgb="FFD0D0D0"/></'+k+'>').join('');
      const style=(fmt=0,bold=0,bg=0,align='center')=>
        '<xf numFmtId="'+fmt+'" fontId="'+bold+'" fillId="'+bg+'" borderId="1" xfId="0" applyAlignment="1" applyBorder="1" applyFill="1" applyFont="1" applyNumberFormat="1"><alignment horizontal="'+align+'" vertical="center" wrapText="1"/></xf>';
      const formats=['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
        style(0,1),style(49),style(49,0,2),style(164),style(165),style(1),style(1,1,3),style(0,1,3),style(49,0,0,'left')];
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
        '<numFmts count="2"><numFmt numFmtId="164" formatCode="m/d/yy"/><numFmt numFmtId="165" formatCode="0;-0;;@"/></numFmts>'+
        '<fonts count="2">'+font(false)+font(true)+'</fonts>'+
        '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+fill('FFFFFF00')+fill('FFEAF1F8')+'</fills>'+
        '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>'+side+'<diagonal/></border></borders>'+
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
        '<cellXfs count="'+formats.length+'">'+formats.join('')+'</cellXfs>'+
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    }
    function buildReconXlsxBlob(JSZip,table) {
      const {rows,totals,headings,groupHeadings,summary,subtotal,finalLabel}=table;
      const esc=v=>String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      const letter=i=>String.fromCharCode(65+i);
      const last=rows.length+1,sum=last+1,final=sum+1,group=final+2,end=group+summary.length+1;
      const range=c=>'$'+c+'$2:$'+c+'$'+last;
      const num=(r,s,v,f='')=>'<c r="'+r+'" s="'+s+'">'+(f?'<f>'+esc(f)+'</f>':'')+'<v>'+v+'</v></c>';
      const text=(r,s,v)=>'<c r="'+r+'" s="'+s+'" t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>';
      const line=(n,cells,h=21)=>'<row r="'+n+'" ht="'+h+'" customHeight="1">'+cells.join('')+'</row>';
      const header=(n,labels)=>line(n,labels.map((v,i)=>text(letter(i)+n,1,v)),24);
      const content=[header(1,[...headings,'付款方式'])];
      const lines=(s,w)=>String(s).split(/\r?\n/).reduce((t,l)=>t+Math.max(1,Math.ceil(l.replace(/[^\x00-\x7f]/g,'xx').length/w)),0);
      rows.forEach((o,i)=>{
        const n=i+2;
        const cells=reconColumns.map(([key,,width],j)=>{
          const r=letter(j)+n,v=o[key];
          if(key==='seq')return num(r,6,v);
          if(key==='date')return num(r,4,Math.round(Date.parse(v+'T00:00:00Z')/86400000)+25569);
          if(key==='noncash')return num(r,5,v,'IF(O'+n+'="現金",0,F'+n+')');
          if(key==='net')return num(r,6,v,'F'+n+'-SUM(G'+n+':J'+n+')');
          if(reconMoney.includes(key))return num(r,key==='gross'||key==='install'?6:5,v);
          return text(r,key==='customer'?3:key==='notes'?9:2,v);
        });
        const height=Math.min(400,Math.max(...reconColumns.map(([k,,w])=>lines(o[k],w-2)))*19+2);
        content.push(line(n,[...cells,text('O'+n,2,o.method)],height));
      });
      content.push(line(sum,[text('A'+sum,8,subtotal),...reconMoney.map((k,i)=>
        num(letter(i+5)+sum,7,totals[k],'SUM('+range(letter(i+5))+')'))],26));
      content.push(line(final,[text('A'+final,1,finalLabel),num('K'+final,7,totals.net,'K'+sum)],25));
      content.push(header(group,groupHeadings));
      summary.forEach(([name,count,...values],i)=>{
        const n=group+1+i,criteria=range('O')+',$A'+n;
        content.push(line(n,[text('A'+n,2,name),num('B'+n,6,count,'COUNTIF('+criteria+')'),
          ...values.map((v,j)=>num(letter(j+2)+n,6,v,'SUMIF('+criteria+','+range(letter(j+5))+')'))],i===3?35:22));
      });
      content.push(line(end,[text('A'+end,8,'合計'),...[totals.count,...reconMoney.map(k=>totals[k])].map((v,j)=>{
        const c=letter(j+1);
        return num(c+end,7,v,'SUM('+c+(group+1)+':'+c+(end-1)+')');
      })],25));
      const sheet='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
        '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>'+
        '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" xSplit="3" topLeftCell="D2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>'+
        '<sheetFormatPr defaultRowHeight="20"/><cols>'+reconColumns.map((c,i)=>
          '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+c[2]+'" customWidth="1"/>').join('')+
        '<col min="15" max="15" width="15" hidden="1" customWidth="1"/></cols>'+
        '<sheetData>'+content.join('')+'</sheetData><autoFilter ref="A1:O'+last+'"/>'+
        '<mergeCells count="2"><mergeCell ref="A'+sum+':E'+sum+'"/><mergeCell ref="A'+final+':J'+final+'"/></mergeCells>'+
        '<pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>'+
        '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
      return xlsxPackBlob(JSZip,sheet,'師傅對帳表',reconStyles());
    }

    function xlsxStylesXml() {
      const fn = 'name val="Microsoft JhengHei"';
      const bd = (st, col) => '<' + st[0] + ' style="' + st[1] + '"><color rgb="' + col + '"/></' + st[0] + '>';
      const thinAll = ['left', 'right', 'top', 'bottom'].map(s => bd([s, 'thin'], 'FFCBD5E1')).join('');
      const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<fonts count="4">' +
          '<font><sz val="11"/><color rgb="FF000000"/><' + fn + '/></font>' +
          '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><' + fn + '/></font>' +
          '<font><b/><sz val="11"/><color rgb="FF000000"/><' + fn + '/></font>' +
          '<font><b/><sz val="12"/><color rgb="FF14532D"/><' + fn + '/></font>' +
        '</fonts>' +
        '<fills count="5">' +
          '<fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
          '<fill><patternFill patternType="solid"><fgColor rgb="FF0F2B5B"/><bgColor indexed="64"/></patternFill></fill>' +
          '<fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/><bgColor indexed="64"/></patternFill></fill>' +
          '<fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/><bgColor indexed="64"/></patternFill></fill>' +
        '</fills>' +
        '<borders count="4">' +
          '<border><left/><right/><top/><bottom/><diagonal/></border>' +
          '<border>' + thinAll + '<diagonal/></border>' +
          '<border>' + bd(['left', 'thin'], 'FFCBD5E1') + bd(['right', 'thin'], 'FFCBD5E1') + bd(['top', 'medium'], 'FF0F2B5B') + bd(['bottom', 'medium'], 'FF0F2B5B') + '<diagonal/></border>' +
          '<border>' + bd(['left', 'thin'], 'FFCBD5E1') + bd(['right', 'thin'], 'FFCBD5E1') + bd(['top', 'medium'], 'FF15803D') + bd(['bottom', 'medium'], 'FF15803D') + '<diagonal/></border>' +
        '</borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="10">' +
          '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
          '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
          '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>' +
          '<xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>' +
          '<xf numFmtId="3" fontId="2" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>' +
          '<xf numFmtId="0" fontId="2" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>' +
          '<xf numFmtId="3" fontId="2" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>' +
          '<xf numFmtId="0" fontId="3" fillId="4" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>' +
          '<xf numFmtId="3" fontId="3" fillId="4" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>' +
          '<xf numFmtId="0" fontId="3" fillId="4" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
        '</cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        '</styleSheet>';
      return styles;
    }

    function xlsxPackBlob(JSZip, sheetXml, sheetName, stylesXml) {
      const esc = (v) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const zip = new JSZip();
      const put = (name, data) => zip.file(name, data, { createFolders: false });   // 不產生空的資料夾項目，維持標準 Office 套件結構
      put('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
      put('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
      put('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + esc(sheetName) + '" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>');
      put('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
      put('xl/styles.xml', stylesXml);
      put('xl/worksheets/sheet1.xml', sheetXml);
      return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
    }

    // 一般表格 → .xlsx（表頭＋資料列，數字用千分位、文字（含電話）一律當文字，保留開頭的 0）
    function buildTableXlsxBlob(JSZip, headers, rows, widths, sheetName) {
      const esc = (v) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const colL = (i) => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26));
      let body = '<row r="1" ht="24" customHeight="1">' + headers.map((h, i) =>
        '<c r="' + colL(i) + '1" s="1" t="inlineStr"><is><t xml:space="preserve">' + esc(h) + '</t></is></c>').join('') + '</row>';
      rows.forEach((r, idx) => {
        const no = idx + 2;
        body += '<row r="' + no + '">' + r.map((v, i) => {
          const ref = colL(i) + no;
          return (typeof v === 'number' && isFinite(v))
            ? '<c r="' + ref + '" s="3"><v>' + v + '</v></c>'
            : '<c r="' + ref + '" s="2" t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
        }).join('') + '</row>';
      });
      const lastCol = colL(headers.length - 1);
      const sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
        '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
        '<sheetFormatPr defaultRowHeight="18"/>' +
        '<cols>' + widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>' +
        '<sheetData>' + body + '</sheetData>' +
        '<autoFilter ref="A1:' + lastCol + (rows.length + 1) + '"/>' +
        '<pageMargins left="0.4" right="0.4" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
        '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
        '</worksheet>';
      return xlsxPackBlob(JSZip, sheet, sheetName, xlsxStylesXml());
    }

    async function exportAllOrdersCSV(custom=false){
      if(!Ops.can('export'))return showToast('未開放報表匯出');
      if(!isAdmin())return;
      const from=custom?byId('export-start').value:'',to=custom?byId('export-end').value:'',status=custom?byId('export-status').value:'';
      if(from&&to&&from>to)return showAlertModal('日期不正確','起日不可晚於迄日。');
      const wait=showBusyOverlay('正在逐頁讀取完整訂單…');
      let list;
      try{
        let query=collection();
        if(from)query=query.where('date','>=',from);
        if(to)query=query.where('date','<=',to);
        if(status&&!from&&!to)query=query.where('status','==',status);
        list=(await getPages(query)).filter(o=>!status||o.status===status);
      }catch(e){showFailure(e,'訂單讀取未完成，未匯出');return}finally{wait.close()}
      const counts=Object.entries(statusLabels).map(([k,v])=>v+' '+list.filter(o=>o.status===k).length).join(' · ');
      const headers = ['訂單編號', '建單日期', '月份分類', '顧客姓名', '電話', '安裝地址', '分區', '指派師傅', '狀態', '機型', '顏色', '款式', '桌腳', '麻將椅', '麻將顏色', '加購配件', '運費', '樓層費', '付款方式', '商品總額', '店家簽名', '備註'];
      const rows = list.map(o => [
        o.id, o.date, o.folderName, o.customerName, o.phone, o.address, o.subRegion || '', o.assignedTech,
        statusLabels[o.status]||o.status,
        o.model, o.color, o.style, o.leg, o.chairModel,
        getOrderTilesArray(o).map(t => t || '未選擇').join(' / '),
        formatOrderAddonsDisplay(o),
        o.shippingFee || 0, o.floorFee || 0, o.payment, o.total || 0, o.storeSigner || '',
        (o.notes || '').replace(/\n/g, ' ')
      ]);
      const baseName = (custom?'Mr麻將_指定範圍_':'Mr麻將_全部訂單匯出_') + getTodayParts().y + getTodayParts().m + getTodayParts().d;
      if (!rows.length) { showToast('目前沒有可匯出的訂單'); return; }
      const widths = [18, 12, 12, 14, 14, 40, 10, 10, 10, 12, 10, 10, 10, 14, 30, 26, 10, 10, 12, 12, 12, 30];
      const busy = showBusyOverlay('正在產生 Excel 檔…');
      loadJsZipLib()
        .then(JSZip => buildTableXlsxBlob(JSZip, headers, rows, widths, '全部訂單'))
        .then(blob => {
          saveBlobToDevice(blob, baseName + '.xlsx');
          busy.close();
          showToast('匯出 '+rows.length+' 筆，'+counts);
        })
        .catch(() => {
          // 備援：Excel 檔產生失敗時改下載 CSV（UTF-8 含 BOM）
          const csv = '﻿' + [headers, ...rows].map(r => r.map(v => {
            if (typeof v === 'number') return String(v);
            let t = String(v ?? '');
            if (/^[=+\-@]/.test(t)) t = "'" + t;
            return '"' + t.replace(/"/g, '""') + '"';
          }).join(',')).join('\r\n');
          saveBlobToDevice(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), baseName + '.csv');
          busy.close();
          showToast('⚠️ Excel 檔案產生失敗，已改匯出 CSV（電話開頭的 0 在 Excel 可能會消失）');
        });
    }

    // ===== reports.js =====
    // ==================== 現金結算與業務員業績報表 ====================
    function renderSettlementAndSalesView() {
      const targetMonth = document.getElementById('settlement-month-picker')?.value || (getTodayParts().y + '-' + getTodayParts().m);
      const techFilter = document.getElementById('settlement-tech-select')?.value || 'ALL';
      const monthRows=targetMonth===reportMonth?reportRows:[];
      byId('daily-drilldown-panel').classList.add('hidden');

      const completedMonthOrders = monthRows.filter(o => {
        if (o.status !== 'completed') return false;
        const d = o.completedDate || o.date || '';
        return d.startsWith(targetMonth);
      });



    function renderMissingAdvanceReconciliation(targetMonth) {
      const tbody = document.getElementById('missing-advance-reconciliation-tbody');
      const pendingBadge = document.getElementById('recon-pending-missing-badge');
      const resolvedBadge = document.getElementById('recon-resolved-advance-badge');
      if (!tbody) return;

      const relevantOrders=[...new Map([...orders.filter(o=>o.status==='pending'&&o.missingAccessories?.length),...monthRows].map(o=>[o.id,o])).values()].filter(o=>{
        if (o.status === 'cancelled') return false;
        const hasUnresolved = Array.isArray(o.missingAccessories) && o.missingAccessories.length > 0;
        const advAmt = Number(o.missingAdvanceAmount || 0);
        const hasResolvedLog = !!(o.missingResolvedInfo && String(o.missingResolvedInfo).trim());
        if (!hasUnresolved && advAmt <= 0 && !hasResolvedLog) return false;

        const refDate = o.missingResolvedDate || o.completedDate || o.date || '';
        if (!targetMonth) return true;
        return hasUnresolved||monthAdvances(o,targetMonth).length>0;
      });

      const unresolvedList = relevantOrders.filter(o => Array.isArray(o.missingAccessories) && o.missingAccessories.length > 0);
      const advanceForMonth=o=>monthMoney(o,targetMonth);
      const totalAdvanceAmt=relevantOrders.reduce((sum,o)=>sum+advanceForMonth(o),0);

      if (pendingBadge) pendingBadge.textContent = '待補寄 ' + unresolvedList.length + ' 單';
      if (resolvedBadge) resolvedBadge.textContent = '代墊總額 NT$ ' + totalAdvanceAmt.toLocaleString();

      if (relevantOrders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="py-7 text-center text-slate-400 font-bold">目前尚無缺配件或代墊金額對帳紀錄</td></tr>';
        return;
      }

      tbody.innerHTML = relevantOrders.map(o => {
        const missArr = Array.isArray(o.missingAccessories) ? o.missingAccessories : [];
        const isUnresolved = missArr.length > 0;
        const adv = advanceForMonth(o);
        const statusHtml = isUnresolved
          ? '<span class="px-2 py-0.5 rounded text-xs font-black bg-rose-100 text-rose-800 border border-rose-300">⚠️ 待補寄：' + escapeHtml(missArr.join('、')) + '</span>'
          : '<span class="px-2 py-0.5 rounded text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">✅ 已補寄核銷</span>' +
            (o.missingResolvedInfo ? '<div class="text-[11px] text-slate-600 font-bold mt-1">' + escapeHtml(o.missingResolvedInfo) + '</div>' : '');

        const last=monthAdvances(o,targetMonth).at(-1);
        const handlerLabel = last?.handler ? escapeHtml(last.handler) : (isUnresolved ? '待處理' : '—');
        const dateMatch = String(o.missingResolvedInfo || '').match(/(\d{4}\/\d{2}\/\d{2})/);
        const resolvedDateStr = escapeHtml(last?.day||'—');

        return (
          '<tr class="hover:bg-rose-50/40">' +
            '<td class="py-2.5 px-3 font-mono text-xs font-black text-[#0F2B5B]">' + escapeHtml(o.id) + '<div class="text-[11px] font-sans text-slate-500 font-bold">' + escapeHtml(o.date || '') + '</div></td>' +
            '<td class="py-2.5 px-3 font-black text-slate-900">' + escapeHtml(o.customerName) + '<div class="text-xs font-bold text-slate-500">' + escapeHtml(o.phone) + '</div></td>' +
            '<td class="py-2.5 px-3 font-bold text-slate-700">' + escapeHtml(o.assignedTech || '') + '（' + escapeHtml(o.subRegion || '') + '）</td>' +
            '<td class="py-2.5 px-3">' + statusHtml + '</td>' +
            '<td class="py-2.5 px-3 text-xs font-bold text-slate-700">' + handlerLabel + '<div class="text-[11px] text-slate-400">' + escapeHtml(resolvedDateStr) + '</div></td>' +
            '<td class="py-2.5 px-3 text-right font-black ' + (adv > 0 ? 'text-rose-600' : 'text-slate-400') + '">NT$ ' + adv.toLocaleString() + '</td>' +
          '</tr>'
        );
      }).join('') +
        '<tr class="bg-rose-50/90 border-t-2 border-rose-900 font-black">' +
          '<td colspan="4" class="py-3 px-3 text-[#0F2B5B]">缺件與代墊對帳小計（共 ' + relevantOrders.length + ' 筆相關單據，其中 ' + unresolvedList.length + ' 筆待補寄）</td>' +
          '<td class="py-3 px-3 text-right text-xs text-rose-800">應對帳代墊合計：</td>' +
          '<td class="py-3 px-3 text-right text-base text-rose-700 bg-amber-200/60">NT$ ' + totalAdvanceAmt.toLocaleString() + '</td>' +
        '</tr>';
    }

      renderMissingAdvanceReconciliation(targetMonth);

      const createdMonthOrders = monthRows.filter(o => o.status !== 'cancelled' && (o.date || '').startsWith(targetMonth));

      const adminNamesFromDir = authorizedUsersDirectory.filter(a => a.role !== 'tech').map(a => a.name);
      const signerNames = Array.from(new Set([
        ...adminNamesFromDir,
        ...createdMonthOrders.map(o => o.storeSigner).filter(Boolean),
        ...completedMonthOrders.map(o => o.storeSigner).filter(Boolean)
      ]));

      let grandCreatedCount = 0;
      let grandCurUnits = 0;
      let grandCrossUnits = 0;
      let grandSalesRevenue = 0;

      const salesRowsHtml = signerNames.map(sName => {
        const myCreatedCount = createdMonthOrders.filter(o => o.storeSigner === sName).length;
        const myOrders = completedMonthOrders.filter(o => o.storeSigner === sName);
        const curList = myOrders.filter(o => getDynamicFolderInfo(o, targetMonth, true).folderType === 'current');
        const crossList = myOrders.filter(o => getDynamicFolderInfo(o, targetMonth, true).folderType === 'cross');
        const curRev = curList.reduce((s, o) => s + Number(o.total || 0), 0);
        const crossRev = crossList.reduce((s, o) => s + Number(o.total || 0), 0);
        const personTotalRev = curRev + crossRev;

        grandCreatedCount += myCreatedCount;
        grandCurUnits += curList.length;
        grandCrossUnits += crossList.length;
        grandSalesRevenue += personTotalRev;

        return (
          '<tr class="hover:bg-slate-50">' +
            '<td class="py-2.5 px-3 font-black text-[#0F2B5B] whitespace-nowrap">' + escapeHtml(sName) + '</td>' +
            '<td class="py-2.5 px-3 text-center font-black text-emerald-700 whitespace-nowrap">' + myCreatedCount + ' 單</td>' +
            '<td class="py-2.5 px-3 text-center font-black text-amber-700 whitespace-nowrap">' + curList.length + ' 台</td>' +
            '<td class="py-2.5 px-3 text-center font-black text-indigo-700 whitespace-nowrap">' + crossList.length + ' 台</td>' +
            '<td class="py-2.5 px-3 text-right font-black text-slate-900 whitespace-nowrap">NT$ ' + personTotalRev.toLocaleString() + '</td>' +
          '</tr>'
        );
      }).join('');

      const totalUnitsAllSales = grandCurUnits + grandCrossUnits;
      const salesSummaryFooterRow =
        '<tr class="bg-amber-50 border-t-2 border-[#0F2B5B] font-black">' +
          '<td class="py-3 px-3 text-[#0F2B5B] whitespace-nowrap">合計（已裝 ' + totalUnitsAllSales + ' 台）</td>' +
          '<td class="py-3 px-3 text-center text-emerald-800 whitespace-nowrap">' + grandCreatedCount + ' 單</td>' +
          '<td class="py-3 px-3 text-center text-amber-800 whitespace-nowrap">' + grandCurUnits + ' 台</td>' +
          '<td class="py-3 px-3 text-center text-indigo-800 whitespace-nowrap">' + grandCrossUnits + ' 台</td>' +
          '<td class="py-3 px-3 text-right text-base text-[#0F2B5B] bg-[#FFC800]/40 whitespace-nowrap">NT$ ' + grandSalesRevenue.toLocaleString() + '</td>' +
        '</tr>';

      document.getElementById('sales-performance-tbody').innerHTML =
        (salesRowsHtml || '<tr><td colspan="5" class="py-6 text-center text-slate-400 font-bold">此月份尚無業務員填單或業績紀錄</td></tr>') +
        salesSummaryFooterRow;

      const countByDateMap = {};
      createdMonthOrders.forEach(o => {
        const d = o.date || '';
        if (!d) return;
        if (!countByDateMap[d]) countByDateMap[d] = { date: d, currentCount: 0, crossCount: 0, totalCount: 0 };
        if (getDynamicFolderInfo(o, targetMonth, true).folderType === 'cross') countByDateMap[d].crossCount += 1;
        else countByDateMap[d].currentCount += 1;
        countByDateMap[d].totalCount += 1;
      });
      const countRows = Object.values(countByDateMap).sort((a, b) => b.date.localeCompare(a.date));
      const countTbody = document.getElementById('daily-order-count-tbody');
      if (countTbody) {
        if (countRows.length === 0) {
          countTbody.innerHTML = '<tr><td colspan="4" class="py-6 text-center text-slate-400 font-bold">此月份尚無建檔單數紀錄</td></tr>';
        } else {
          const sumCurrent = countRows.reduce((s, r) => s + r.currentCount, 0);
          const sumCross = countRows.reduce((s, r) => s + r.crossCount, 0);
          const sumAll = countRows.reduce((s, r) => s + r.totalCount, 0);
          countTbody.innerHTML = countRows.map(cr =>
            '<tr class="hover:bg-slate-50"><td class="py-2.5 px-3 font-bold">' + escapeHtml(cr.date) + '</td><td class="py-2.5 px-3 text-center font-black text-amber-700">' + cr.currentCount + ' 單</td><td class="py-2.5 px-3 text-center font-black text-indigo-700">' + cr.crossCount + ' 單</td><td class="py-2.5 px-3 text-center font-black text-[#0F2B5B]">' + cr.totalCount + ' 單</td></tr>'
          ).join('') +
            '<tr class="bg-amber-50 border-t-2 border-[#0F2B5B] font-black"><td class="py-3 px-3 text-[#0F2B5B]">本月建檔總合計（' + escapeHtml(targetMonth) + '）</td><td class="py-3 px-3 text-center text-amber-800">' + sumCurrent + ' 單</td><td class="py-3 px-3 text-center text-indigo-800">' + sumCross + ' 單</td><td class="py-3 px-3 text-center text-base text-[#0F2B5B] bg-[#FFC800]/40">' + sumAll + ' 單</td></tr>';
        }
      }

      const filtered = techFilter === 'ALL' ? completedMonthOrders : completedMonthOrders.filter(o => o.techKey === techFilter);
      const dailyMap = {};
      filtered.forEach(o => {
        const d = o.completedDate || o.date;
        const fType = getDynamicFolderInfo(o, targetMonth, true).folderType === 'cross' ? '跨月單' : '本月單';
        const key = d + '__' + fType + '__' + o.techKey;
        if (!dailyMap[key]) dailyMap[key] = { date: d, fType, techKey: o.techKey, tech: o.assignedTech, units: 0, cashUnits: 0, cashAmt: 0, storeAmt: 0 };
        dailyMap[key].units += 1;
        if (o.payment === '現金') { dailyMap[key].cashUnits += 1; dailyMap[key].cashAmt += Number(o.total || 0); }
        else dailyMap[key].storeAmt += Number(o.total || 0);
      });

      const rows = Object.values(dailyMap).sort((a, b) => b.date.localeCompare(a.date));
      const tbody = document.getElementById('daily-settlement-tbody');
      if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="py-8 text-center text-slate-400 font-bold">此月份尚無已完工的安裝紀錄</td></tr>';
        return;
      }

      tbody.innerHTML = rows.map(r =>
        '<tr class="hover:bg-amber-50/70 cursor-pointer transition" onclick="openDailyDrilldown(\'' + escJs(r.date) + '\', \'' + escJs(r.fType) + '\', \'' + escJs(r.techKey) + '\')">' +
          '<td class="py-2.5 px-3 font-bold">' + escapeHtml(r.date) + '</td>' +
          '<td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded text-xs font-black ' + (r.fType === '本月單' ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-800') + '">' + r.fType + '</span></td>' +
          '<td class="py-2.5 px-3 font-black">' + escapeHtml(r.tech) + '</td>' +
          '<td class="py-2.5 px-3 text-center font-black">' + r.units + ' 台</td>' +
          '<td class="py-2.5 px-3 text-center font-bold text-amber-700">' + r.cashUnits + ' 台</td>' +
          '<td class="py-2.5 px-3 text-right font-black text-rose-600">NT$ ' + r.cashAmt.toLocaleString() + '</td>' +
          '<td class="py-2.5 px-3 text-right font-bold text-emerald-700">NT$ ' + r.storeAmt.toLocaleString() + '</td>' +
          '<td class="py-2.5 px-3 text-center"><button type="button" onclick="event.stopPropagation(); openDailyDrilldown(\'' + escJs(r.date) + '\', \'' + escJs(r.fType) + '\', \'' + escJs(r.techKey) + '\')" class="px-2.5 py-1 rounded-lg bg-[#FFC800] hover:opacity-90 text-[#0F2B5B] border border-[#0F2B5B] font-black text-xs">🔍 查看當日明細</button></td>' +
        '</tr>'
      ).join('') + '<tr class="font-black bg-amber-100"><td colspan="3" class="p-3">整月合計（目前篩選）</td>'+
        ['units','cashUnits','cashAmt','storeAmt'].map((k,i)=>'<td class="p-2 text-center">'+(i>=2?'NT$ ':'')+rows.reduce((n,r)=>n+r[k],0).toLocaleString()+(i<2?' 台':'')+'</td>').join('')+'<td></td></tr>';
    }

    function openDailyDrilldown(dateStr, fTypeLabel, techKey) {
      const targetMonth = document.getElementById('settlement-month-picker')?.value || dateStr.slice(0, 7);
      const monthRows=targetMonth===reportMonth?reportRows:[];
      const panel = document.getElementById('daily-drilldown-panel');
      const titleEl = document.getElementById('drilldown-title');
      const listEl = document.getElementById('drilldown-orders-list');
      if (!panel || !titleEl || !listEl) return;

      const dayOrders = monthRows.filter(o => {
        if (o.status !== 'completed') return false;
        const d = o.completedDate || o.date;
        const fType = getDynamicFolderInfo(o, targetMonth, true).folderType === 'cross' ? '跨月單' : '本月單';
        return d === dateStr && fType === fTypeLabel && o.techKey === techKey;
      });

      const techName = techKey === 'aqi' ? '阿齊' : (techKey === 'boss' ? '老闆' : '阿杰');
      titleEl.textContent = '🔍 ' + dateStr + '【' + fTypeLabel + '】師傅【' + techName + '】當日裝機客人明細（共 ' + dayOrders.length + ' 台）';

      if (dayOrders.length === 0) {
        listEl.innerHTML = '<div class="col-span-full text-xs font-bold text-slate-500 py-4 text-center">查無當日明細資料</div>';
      } else {
        listEl.innerHTML = dayOrders.map(o => {
          const isCash = o.payment === '現金';
          const reg = o.subRegion || detectRegionAndTech(o.address).subRegion;
          return (
            '<div class="bg-white rounded-xl p-3.5 border-2 ' + (isCash ? 'border-amber-400' : 'border-slate-200') + ' shadow-xs space-y-1.5">' +
              '<div class="flex flex-wrap items-center justify-between gap-1"><span class="px-2 py-0.5 rounded text-xs font-black ' + (isCash ? 'bg-amber-300 text-slate-950' : 'bg-emerald-100 text-emerald-800') + '">' + (isCash ? '💵 現金單（師傅代收需繳回）' : '🏢 門市入帳（' + escapeHtml(o.payment) + '）') + '</span><span class="px-2 py-0.5 rounded text-xs font-black bg-[#0F2B5B] text-[#FFC800]">' + escapeHtml(reg) + ' 1台</span></div>' +
              '<div class="flex items-baseline justify-between pt-1"><span class="font-black text-slate-900 text-sm sm:text-base">' + escapeHtml(o.customerName) + ' <span class="text-xs font-mono text-slate-500">(' + escapeHtml(o.id) + ')</span></span><span class="font-black text-base ' + (isCash ? 'text-rose-600' : 'text-emerald-700') + '">NT$ ' + Number(o.total || 0).toLocaleString() + '</span></div>' +
              '<div class="text-xs font-bold text-slate-600">📞 ' + escapeHtml(o.phone) + ' ｜ 📍 ' + escapeHtml(o.address) + '</div>' +
              '<div class="text-xs font-bold text-slate-700">🀄 ' + escapeHtml(o.model) + ' / ' + escapeHtml(o.color) + ' / ' + escapeHtml(o.style) + ' / ' + escapeHtml(o.leg) + '</div>' +
            '</div>'
          );
        }).join('');
      }
      panel.classList.remove('hidden');
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

