    // ===== form.js =====
    // ==================== 填單區渲染、套組優惠、運費與明細算式 ====================
    function syncSystemDateToForm() {
      const { y, m, d } = getTodayParts();
      document.getElementById('in-date-y').value = y;
      document.getElementById('in-date-m').value = m;
      document.getElementById('in-date-d').value = d;
    }

    function handleSpecificTimeToggle() {
      const checked = document.getElementById('chk-specific-time').checked;
      orderDraft.isSpecificTime = checked;
      const box = document.getElementById('specific-time-inputs');
      if (checked) box.classList.remove('opacity-50', 'pointer-events-none');
      else box.classList.add('opacity-50', 'pointer-events-none');
      updateLiveNotesPreview();
    }

    function renderOrderFormControls() {
      refreshDraftShipping();
      if(isParallelLeg(orderDraft.leg) && !catalog.legs.some(x=>x.name===orderDraft.leg)){
        const actual=matchCatalogName(catalog.legs,orderDraft.leg);
        if(actual)orderDraft.leg=actual;
      }
      document.getElementById('spec-model-group').innerHTML = catalog.models.map(item => {
        const active = orderDraft.model === item.name;
        return '<button type="button" onclick="selectSpec(\'model\', \'' + escJs(item.name) + '\')" class="opt-pill ' + (active ? 'active' : '') + '">' +
          '<span>' + escapeHtml(item.name) + '</span>' +
          '<span class="text-xs text-slate-500">$' + item.price.toLocaleString() + '</span>' +
        '</button>';
      }).join('');

      document.getElementById('spec-color-group').innerHTML = catalog.colors.map(item => {
        const active = orderDraft.color === item.name;
        return '<button type="button" onclick="selectSpec(\'color\', \'' + escJs(item.name) + '\')" class="opt-pill ' + (active ? 'active' : '') + '">' +
          escapeHtml(item.name) +
        '</button>';
      }).join('');

      const hasLiftTableAddon = orderDraft.addons.some(a => a.includes('升降茶几'));
      const isStyleFolding = String(orderDraft.style || '').includes('折疊') || String(orderDraft.style || '').includes('摺疊');
      const isStyleDining = String(orderDraft.style || '').includes('餐桌');
      const isStyleLift = String(orderDraft.style || '').includes('升降茶几');

      const isLegDisabled = (legName) => {
        const n = String(legName || '');
        const isFoldLeg = isFoldingLeg(n);
        const isDiningLeg = n.includes('餐桌');
        const isLiftLeg = n.includes('升降茶几');
        if (isStyleFolding) return !isFoldLeg;
        if (isStyleDining) return isFoldLeg || isLiftLeg;
        if (isStyleLift) return isFoldLeg || isDiningLeg;
        if (hasLiftTableAddon) return isFoldLeg;
        return false;
      };

      const isStyleDisabled = (styleName) => {
        const n = String(styleName || '');
        if (hasLiftTableAddon && (n.includes('折疊') || n.includes('摺疊'))) return true;
        return false;
      };

      if (isLegDisabled(orderDraft.leg)) {
        const firstValidLeg = catalog.legs.find(l => !isLegDisabled(l.name));
        if (firstValidLeg) orderDraft.leg = firstValidLeg.name;
      }

      document.getElementById('spec-style-group').innerHTML = catalog.styles.map(item => {
        const active = orderDraft.style === item.name;
        const disabled = isStyleDisabled(item.name);
        const extra = item.price > 0 ? ' (+$' + item.price.toLocaleString() + ')' : '';
        if (disabled) {
          return '<button type="button" disabled class="opt-pill opacity-40 !bg-slate-100 !text-slate-400 !border-slate-200 cursor-not-allowed line-through">' +
            escapeHtml(item.name) + extra + '</button>';
        }
        return '<button type="button" onclick="selectSpec(\'style\', \'' + escJs(item.name) + '\')" class="opt-pill ' + (active ? 'active' : '') + '">' +
          escapeHtml(item.name) + extra +
        '</button>';
      }).join('');

      document.getElementById('spec-leg-group').innerHTML = catalog.legs.map(item => {
        const active = orderDraft.leg === item.name;
        const disabled = isLegDisabled(item.name);
        const extra = item.price > 0 ? ' (+$' + item.price.toLocaleString() + ')' : '';
        if (disabled) {
          return '<button type="button" disabled title="目前所選款式不適用此桌腳" class="opt-pill opacity-40 !bg-slate-100 !text-slate-400 !border-slate-200 cursor-not-allowed line-through">' +
            escapeHtml(item.name) + extra + '</button>';
        }
        return '<button type="button" onclick="selectSpec(\'leg\', \'' + escJs(item.name) + '\')" class="opt-pill ' + (active ? 'active' : '') + '">' +
          escapeHtml(item.name) + extra +
        '</button>';
      }).join('');

      byId('parallel-leg-setup').hidden = !isParallelLeg(orderDraft.leg) || catalog.legs.some(x=>x.name===orderDraft.leg);
      renderRouteHint();
      const chairStock = getChairStock(getActiveTechKeyForForm());
      document.getElementById('spec-chair-group').innerHTML = catalog.chairs.map(item => {
        const active = orderDraft.chairModel === item.name;
        const extra = item.price > 0 ? ' (+$' + item.price.toLocaleString() + ')' : '';
        const out = chairStock[item.name] === false;
        return '<button type="button" onclick="selectSpec(\'chairModel\', \'' + escJs(item.name) + '\')" class="opt-pill !py-1 !px-2.5 !text-xs ' + (active ? 'active' : '') + (out ? ' !border-dashed opacity-70' : '') + '">' +
          escapeHtml(item.name) + extra + (out ? ' <span class="text-[10px] font-black text-rose-600">沒貨</span>' : '') +
        '</button>';
      }).join('');

      orderDraft.stdAccessories = [...stdAccessoriesList];
      document.getElementById('spec-std-accessories-group').innerHTML =
        stdAccessoriesList.map(acc =>
          '<div class="text-xs font-extrabold text-slate-800 leading-relaxed">• ' + escapeHtml(acc) + '</div>'
        ).join('') +
        '<div class="pt-1.5 mt-1.5 border-t border-dashed border-slate-200 text-[11px] font-bold text-slate-400">如需增減請至「管理員後台」統一設定</div>';

      document.getElementById('spec-addons-group').innerHTML = catalog.addons.map(item => {
        const countable = isCountableAddon(item.name);
        const qty = getAddonQty(item.name, orderDraft.addons, orderDraft.addonQuantities);
        const active = qty > 0;
        const addonDisabled = item.name.includes('升降茶几') && (isStyleFolding || isStyleDining);
        if (addonDisabled) {
          return '<button type="button" disabled title="目前所選款式不可加購此項目" class="opt-pill !text-xs justify-between opacity-40 !bg-slate-100 !text-slate-400 !border-slate-200 cursor-not-allowed line-through">' +
            '<span>' + escapeHtml(item.name) + '</span><span>+$' + item.price.toLocaleString() + '</span></button>';
        }
        if (countable) {
          return (
            '<div class="opt-pill !text-xs justify-between !py-1.5 !px-2.5 ' + (active ? 'active' : '') + '">' +
              '<button type="button" onclick="changeAddonQty(\'' + escJs(item.name) + '\', ' + (active ? -qty : 1) + ')" class="text-left flex-1 min-w-0">' +
                '<div class="font-black truncate">' + escapeHtml(item.name) + '</div>' +
                '<div class="text-[11px] text-slate-500">+$' + item.price.toLocaleString() + '/組</div>' +
              '</button>' +
              '<div class="inline-flex items-center gap-1 shrink-0 ml-1">' +
                '<button type="button" onclick="changeAddonQty(\'' + escJs(item.name) + '\', -1)" class="w-6 h-6 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-900 font-black flex items-center justify-center">−</button>' +
                '<span class="w-5 text-center font-black text-sm ' + (active ? 'text-emerald-800' : 'text-slate-400') + '">' + qty + '</span>' +
                '<button type="button" onclick="changeAddonQty(\'' + escJs(item.name) + '\', 1)" class="w-6 h-6 rounded-lg bg-[#0F2B5B] hover:opacity-90 text-[#FFC800] font-black flex items-center justify-center">＋</button>' +
              '</div>' +
            '</div>'
          );
        }
        return '<button type="button" onclick="toggleAddon(\'' + escJs(item.name) + '\')" class="opt-pill !text-xs justify-between ' + (active ? 'active' : '') + '">' +
          '<span>' + escapeHtml(item.name) + '</span>' +
          '<span class="text-slate-500">+$' + item.price.toLocaleString() + '</span>' +
        '</button>';
      }).join('');

      document.getElementById('card-surcharge-badge').textContent = '+$' + cardSurcharge.toLocaleString();
      document.getElementById('inst-surcharge-badge').textContent = '+$' + installmentSurcharge.toLocaleString();
      document.querySelectorAll('.pay-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.pay === orderDraft.payment));
      document.querySelectorAll('.slot-btn').forEach(btn => btn.classList.toggle('active', orderDraft.timeSlots.includes(btn.dataset.slot)));

      renderTileSelectors();
      recalculateFormTotals();
      updateLiveNotesPreview();
    }

    function syncTileSlotsLength() {
      const needed = getTotalTileSlots(orderDraft.addons, orderDraft.addonQuantities);
      if (!Array.isArray(orderDraft.tiles)) orderDraft.tiles = [];
      while (orderDraft.tiles.length < needed) orderDraft.tiles.push('');
      if (orderDraft.tiles.length > needed) orderDraft.tiles = orderDraft.tiles.slice(0, needed);
      if (tileClickTarget >= needed) tileClickTarget = 0;
    }

    function renderTileSelectors() {
      syncTileSlotsLength();
      const activeTechKey = getActiveTechKeyForForm();
      const activeTiles = techTilesMap[activeTechKey] || DEFAULT_TILES_23;
      const techLabel = activeTechKey === 'aqi' ? '阿齊（中／宜／指定分區）' : '阿杰（北區／南區）';
      document.getElementById('tile-tech-stock-badge').textContent = '目前顯示：' + techLabel + '隨車庫存';

      let clearedOutOfStock = false;
      orderDraft.tiles = orderDraft.tiles.map(val => {
        if (!val) return '';
        const found = activeTiles.find(t => (t.num + '號 ' + t.name) === val);
        if (found && !found.inStock) { clearedOutOfStock = true; return ''; }
        return val;
      });
      if (clearedOutOfStock) showToast('⚠️ 偵測到所選麻將顏色目前缺貨，已自動重置為未選擇');

      const totalSlots = orderDraft.tiles.length;
      const extraCount = totalSlots - 2;
      const titleEl = document.getElementById('tile-picker-title');
      if (titleEl) {
        titleEl.textContent = '🀄 麻將 23 色選擇（共 ' + totalSlots + ' 副' + (extraCount > 0 ? '，含加購 ' + extraCount + ' 副' : '') + '）';
      }

      const optsHtml = '<option value="">-- 未選擇 --</option>' + activeTiles.map(t => {
        const val = t.num + '號 ' + t.name;
        const label = t.num + '. ' + t.name + (t.inStock ? '' : '（缺貨・已鎖定）');
        return '<option value="' + escapeHtml(val) + '"' + (t.inStock ? '' : ' disabled') + '>' + escapeHtml(label) + '</option>';
      }).join('');

      const container = document.getElementById('tile-slots-container');
      container.innerHTML = orderDraft.tiles.map((selectedVal, idx) => {
        const isCurrentTarget = idx === tileClickTarget;
        const slotTitle = '第 ' + (idx + 1) + ' 副顏色' + (idx >= 2 ? '（加購）' : '');
        return (
          '<div class="rounded-xl p-1.5 ' + (isCurrentTarget ? 'bg-blue-50 ring-2 ring-[#0F2B5B]' : '') + '">' +
            '<label onclick="setTileClickTarget(' + idx + ')" class="block text-xs font-black ' + (isCurrentTarget ? 'text-[#0F2B5B]' : 'text-slate-600') + ' mb-1 cursor-pointer">' +
              slotTitle + (isCurrentTarget ? ' ◀' : '') +
            '</label>' +
            '<select id="sel-tile-' + idx + '" onfocus="setTileClickTarget(' + idx + ')" onchange="handleTileSelectChange(' + idx + ', this.value)" ' +
              'class="w-full px-2 py-2 rounded-xl border-2 border-slate-300 font-black text-xs text-[#0F2B5B] bg-white">' +
              optsHtml +
            '</select>' +
          '</div>'
        );
      }).join('');

      orderDraft.tiles.forEach((val, idx) => {
        const sel = document.getElementById('sel-tile-' + idx);
        if (sel) sel.value = val || '';
      });

      const targetBadge = document.getElementById('tile-next-target');
      if (targetBadge) targetBadge.textContent = '點選：第' + (tileClickTarget + 1) + '副';

      const grid = document.getElementById('tile-palette-grid');
      grid.innerHTML = activeTiles.map(t => {
        const val = t.num + '號 ' + t.name;
        const isSelected = orderDraft.tiles.includes(val);
        if (!t.inStock) {
          return '<button type="button" disabled title="此顏色目前缺貨已鎖定" ' +
            'style="background-color:' + t.hex + '; color:' + (t.textLight ? '#FFFFFF' : '#111827') + ';" ' +
            'class="rounded-xl p-1.5 text-center border border-slate-300 opacity-35 grayscale cursor-not-allowed">' +
            '<div class="text-[10px] font-black leading-tight truncate">' + escapeHtml(t.name) + '</div>' +
            '<div class="text-sm font-black leading-none mt-0.5">' + t.num + '</div>' +
            '<div class="text-[9px] font-black bg-black/80 text-white rounded px-1 mt-0.5">🔒缺貨</div>' +
          '</button>';
        }
        const ring = isSelected ? 'ring-2 ring-[#0F2B5B] scale-[1.03]' : 'opacity-95 hover:opacity-100';
        return '<button type="button" onclick="pickTileFromPalette(\'' + escJs(val) + '\')" ' +
          'style="background-color:' + t.hex + '; color:' + (t.textLight ? '#FFFFFF' : '#111827') + ';" ' +
          'class="rounded-xl p-1.5 text-center border border-slate-400/60 shadow-xs transition cursor-pointer ' + ring + '">' +
          '<div class="text-[10px] font-black leading-tight truncate">' + escapeHtml(t.name) + '</div>' +
          '<div class="text-sm font-black leading-none mt-0.5">' + t.num + '</div>' +
        '</button>';
      }).join('');
    }

    function setTileClickTarget(idx) {
      if (idx >= 0 && idx < orderDraft.tiles.length) { tileClickTarget = idx; renderTileSelectors(); }
    }

    function handleTileSelectChange(idx, val) {
      const activeTechKey = getActiveTechKeyForForm();
      const activeTiles = techTilesMap[activeTechKey] || DEFAULT_TILES_23;
      if (val) {
        const found = activeTiles.find(t => (t.num + '號 ' + t.name) === val);
        if (found && !found.inStock) { showToast('🔒 此顏色目前缺貨，不開放選擇'); renderTileSelectors(); return; }
      }
      orderDraft.tiles[idx] = val;
      renderTileSelectors();
      updateLiveNotesPreview();
    }

    function pickTileFromPalette(val) {
      const activeTechKey = getActiveTechKeyForForm();
      const activeTiles = techTilesMap[activeTechKey] || DEFAULT_TILES_23;
      const found = activeTiles.find(t => (t.num + '號 ' + t.name) === val);
      if (!found || !found.inStock) { showToast('🔒 此顏色目前缺貨，不開放選擇'); return; }
      syncTileSlotsLength();
      orderDraft.tiles[tileClickTarget] = val;
      const nextEmpty = orderDraft.tiles.findIndex((t, i) => i > tileClickTarget && !t);
      tileClickTarget = nextEmpty !== -1 ? nextEmpty : ((tileClickTarget + 1) % orderDraft.tiles.length);
      renderTileSelectors();
      updateLiveNotesPreview();
    }

    function selectSpec(key, val) {
      if (key === 'chairModel' && orderDraft.chairModel === val) orderDraft.chairModel = '';
      else orderDraft[key] = val;
      if (key === 'style' && (String(val).includes('折疊') || String(val).includes('摺疊') || String(val).includes('餐桌'))) {
        orderDraft.addons = orderDraft.addons.filter(a => !a.includes('升降茶几'));
      }
      renderOrderFormControls();
    }

    function toggleAddon(name) {
      const idx = orderDraft.addons.indexOf(name);
      if (idx === -1) { orderDraft.addons.push(name); orderDraft.addonQuantities[name] = 1; }
      else { orderDraft.addons.splice(idx, 1); delete orderDraft.addonQuantities[name]; }
      renderOrderFormControls();
    }

    function changeAddonQty(name, delta) {
      const cur = getAddonQty(name, orderDraft.addons, orderDraft.addonQuantities);
      const next = Math.max(0, Math.min(20, cur + delta));
      if (next === 0) { orderDraft.addons = orderDraft.addons.filter(a => a !== name); delete orderDraft.addonQuantities[name]; }
      else { if (!orderDraft.addons.includes(name)) orderDraft.addons.push(name); orderDraft.addonQuantities[name] = next; }
      syncTileSlotsLength();
      renderOrderFormControls();
    }

    // ===== template.js =====
    // ---------- 貼上客人模板 → 自動帶入 ----------
    // 支援：姓名／電話／地址／付款方式／麻將色（號碼或顏色名）／裝框色／選配／款式／桌型／麻將椅／備註
    // 冒號全形半形都可以；沒有冒號的「付款方式（現金 轉帳 刷卡）選填現金」也能讀
    const TEMPLATE_SYNONYMS = { '平行腳': '平行折疊腳', '平行摺疊腳': '平行折疊腳', '燈條': '邊框燈', '邊框燈條': '邊框燈', 'LED燈條': '邊框燈', '轉帳': '銀行轉帳', '匯款': '銀行轉帳', '信用卡': '刷卡', '白': '白色', '黑': '黑色', '灰': '灰色' };
    const TEMPLATE_FIELDS = [
      ['name', /^(姓名|名字|聯絡人|收件人|客人)/],
      ['phone', /^(電話|手機|聯絡電話|行動電話)/],
      ['address', /^(安裝地址|地址|送貨地址)/],
      ['payment', /^(付款方式|付款|付費)/],
      ['tiles', /^(麻將色|麻將顏色|牌色|麻將牌)/],
      ['color', /^(裝框色|框色|桌框色|外框色|桌子顏色|顏色)/],
      ['options', /^(選配項目|選配|桌腳形式|桌腳|加購|配件|升級)/],
      ['model', /^(款式|機型|型號|機種)/],
      ['style', /^(桌型)/],
      ['chair', /^(麻將椅|椅子|椅)/],
      ['notes', /^(備註|其他|注意)/]
    ];
    function templateValueOf(line, field) {
      const rest=line.replace(field[1],'').trim();
      // 標題括號可能是選項提示，也可能就是客戶填入的答案。優先採用括號後的明確作答。
      const afterHint=rest.match(/^[（(][^）)]*[）)]\s*(?:選填|[：:])\s*[：:]?\s*(.+)$/);
      let value=(afterHint?afterHint[1]:rest).replace(/^(?:選填)?\s*[：:]?\s*(?:選填)?\s*/,'').trim();
      const wrapped=value.match(/^[（(]([^）)]*)[）)]$/);
      if(wrapped)value=wrapped[1].trim();
      if(field[0]==='options')value=value.replace(/[（()）]/g,' ').trim();
      return value;
    }
    function templatePayment(value) {
      const tokens=value.replace(/信用卡分期|刷卡分期|分期付款/g,'分期')
        .replace(/信用卡(?:刷卡)?/g,'刷卡').replace(/銀行轉帳|轉帳|匯款/g,'銀行轉帳')
        .match(/現金|銀行轉帳|刷卡|分期/g)||[];
      const unique=[...new Set(tokens)];
      return unique.length===1 && !/不刷卡|不分期|不要|非現金/.test(value)?unique[0]:'';
    }
    async function registerParallelLeg() {
      if(!isAdmin()||metaBusy||!isParallelLeg(orderDraft.leg))return;
      const price=byId('parallel-leg-price').valueAsNumber;
      if(!Number.isSafeInteger(price)||price<0)return showAlertModal('請輸入平行腳售價','請填入非負整數，若無加價請填 0。');
      if(catalog.legs.some(p=>isParallelLeg(p.name)))return showAlertModal('請選擇桌腳','目錄已有平行腳，請從商品選項確認正確品項。');
      catalog.legs.push({id:newRequestId(),name:'平行折疊腳',price});
      if(!await syncMetaToFirebase())return;
      renderOrderFormControls();
      byId('parallel-leg-price').value='';
      byId('paste-template-result').querySelector('[data-parallel-note]')?.remove();
      showToast('已新增平行折疊腳，售價 NT$ '+price.toLocaleString());
    }
    function matchCatalogName(list, word) {
      // 「摺」「折」視為同一個字，避免設定裡寫法不同就對不到
      const norm = (x) => String(x || '').trim().replace(/摺/g, '折');
      if ((list===catalog.legs || list===catalog.addons) && isParallelLeg(word)) {
        const exact=list.find(x=>norm(x.name)===norm(word));
        const matching=list.filter(x=>isParallelLeg(x.name));
        return exact?.name || (matching.length===1 ? matching[0].name : '');
      }
      const w = norm(TEMPLATE_SYNONYMS[word] || word);
      if (!w || !Array.isArray(list)) return '';
      const hit = list.find(x => norm(x.name) === w) || list.find(x => norm(x.name).replace(/色$/, '') === w.replace(/色$/, '')) ||
        list.find(x => norm(x.name).indexOf(w) !== -1) || list.find(x => w.indexOf(norm(x.name)) !== -1);
      return hit ? hit.name : '';
    }
    function parseCustomerTemplate(text) {
      const out = { unknown: [] };
      String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(line => {
        const label = line.replace(/^[\s・•\-\d.、]+/, '');
        const hit = TEMPLATE_FIELDS.find(f => f[1].test(label));
        if (!hit) { out.unknown.push(line); return; }
        out[hit[0]] = templateValueOf(label,hit);
      });
      return out;
    }
    function applyPastedTemplate() {
      const box = document.getElementById('paste-template-result');
      const raw = document.getElementById('paste-template-input').value;
      if (!raw.trim()) { showAlertModal('沒有內容', '請先把客人填好的資料貼進框裡。'); return; }
      const d = parseCustomerTemplate(raw);
      const done = [], warn = [];
      const liftRequested=[d.model,d.style,d.options].some(value=>
        String(value||'').split(/[、，,／/+＋]+/).some(token=>/^(?:加購|加裝|選配)?升降茶几/.test(token.replace(/\s/g,''))));
      if(d.model || d.style || d.options) orderDraft.pendingLift=false;
      const setInput = (id, val, label) => { if (!val) return; const el = document.getElementById(id); if (el) { el.value = val; done.push(label); } };
      setInput('in-customer-name', d.name, '姓名');
      if(d.phone) {
        const phone=d.phone.normalize('NFKC').trim();
        setInput('in-phone',phone,'電話');
        if(!/^[+\d\s()\-]+(?:(?:分機|轉|#|ext\.?|x)\s*\d+)?$/i.test(phone)||dialTW(phone).length<7)
          warn.push('電話含遮蔽字元或不完整，請核對後再儲存');
      }
      if(d.address) {
        setInput('in-address',d.address,'地址');
        shippingOverride=null;
        handleAddressInput();
        if(byId('sel-shipping-fee').value==='')warn.push(byId('shipping-status').textContent);
        else done.push('運費 '+byId('shipping-status').textContent);
      }

      if ('payment' in d) {
        const pay=templatePayment(d.payment);
        if(pay){orderDraft.payment=pay;done.push('付款方式 '+pay);}
        else warn.push('請確認付款方式，無法從「'+d.payment+'」判斷唯一選項');
      }
      if (d.color) { const c = matchCatalogName(catalog.colors, d.color); if (c) { orderDraft.color = c; done.push('框色'); } else warn.push('框色「' + d.color + '」對不到'); }
      if (d.model) { const m = matchCatalogName(catalog.models, d.model); if (m) { orderDraft.model = m; done.push('款式'); } else warn.push('款式「' + d.model + '」對不到'); }
      if (d.style) { const st = matchCatalogName(catalog.styles, d.style); if (st) { orderDraft.style = st; done.push('桌型'); } else warn.push('桌型「' + d.style + '」對不到'); }
      if (d.chair) { const ch = matchCatalogName(catalog.chairs, normalizeChairName(d.chair) || d.chair); if (ch) { orderDraft.chairModel = ch; done.push('麻將椅'); } else if (!/無|不用|不需要/.test(d.chair)) warn.push('麻將椅「' + d.chair + '」對不到'); }

      if (d.options) {
        d.options.split(/[\s、，,／/+＋]+/).map(x => x.trim()).filter(x => x && !/^(無|沒有|不用)$/.test(x)).forEach(tok => {
          const leg = matchCatalogName(catalog.legs, tok);
          if(!leg && isParallelLeg(tok) && !catalog.addons.some(p=>isParallelLeg(p.name))) {
            orderDraft.leg='平行折疊腳';
            // 價格尚未確定，填單下方會顯示核價操作。
            return;
          }
          const addon = !leg && matchCatalogName(catalog.addons, tok);
          const st = !leg && !addon && matchCatalogName(catalog.styles, tok);
          if (leg) { orderDraft.leg = leg; done.push(leg); }
          else if (addon) { if (!orderDraft.addons.includes(addon)) { orderDraft.addons.push(addon); orderDraft.addonQuantities[addon] = 1; } done.push(addon); }
          else if (st) { orderDraft.style = st; done.push(st); }
          else warn.push('選配「' + tok + '」系統裡沒有這個選項');
        });
      }

      // 餐桌輪這類腳只能配餐桌款（表單本身的規則），選了就順便把桌型換成餐桌款
      const wantedLeg = orderDraft.leg;
      if(d.options && isParallelLeg(wantedLeg) && !d.style && !/[折摺]疊/.test(orderDraft.style)){
        const folding=catalog.styles.find(x=>/[折摺]疊/.test(x.name));
        if(folding){orderDraft.style=folding.name;done.push('桌型 '+folding.name);}
      }
      if (/餐桌/.test(wantedLeg) && /折疊|摺疊/.test(orderDraft.style)) {
        const dining = (catalog.styles || []).find(x => x.name.indexOf('餐桌') !== -1);
        if (dining) { orderDraft.style = dining.name; done.push('桌型改為' + dining.name + '（配' + wantedLeg + '）'); }
      }

      // 客人可能把桌型寫在款式或選配。只接受目錄中唯一相符的品項。
      if(liftRequested && !hasLiftTable(orderDraft)) {
        const alternatives=['model','style'].flatMap(k=>catalog[k+'s']
          .filter(item=>item.name==='升降茶几' && (!d[k] || d[k]==='升降茶几')).map(item=>[k,item.name]));
        if(alternatives.length===1){
          const [key,name]=alternatives[0];
          orderDraft[key]=name;
          done.push(name);
          const idx=warn.findIndex(msg=>msg.includes('「升降茶几」'));
          if(idx>=0)warn.splice(idx,1);
        }
      }
      if((orderDraft.addons.some(a=>a.includes('升降茶几')) || String(orderDraft.leg).includes('升降茶几'))&&/[折摺]疊|餐桌/.test(orderDraft.style)){
        const suitable=catalog.styles.find(p=>p.name.includes('升降茶几'));
        if(suitable && !d.style)orderDraft.style=suitable.name;
        else warn.push('升降茶几與目前桌型不相容，請選擇正確桌型。');
      }
      if (d.tiles) {
        const list = techTilesMap[getActiveTechKeyForForm()] || DEFAULT_TILES_23;
        const body = d.tiles.normalize("NFKC").replace(/^\s*\d+\s*色/, ' ');
        const picks = [];
        (body.match(/\d+|[^\s\d、，,／/號]+/g) || []).forEach(tok => {
          const t = /^\d+$/.test(tok) ? list.find(x => x.num === Number(tok)) : list.find(x => x.name === tok || x.name.indexOf(tok) !== -1);
          if (!t) { warn.push('麻將色「' + tok + '」對不到'); return; }
          if (!t.inStock) { picks.push(""); warn.push('麻將色 ' + t.num + '號 ' + t.name + ' 目前缺貨，沒有帶入'); return; }
          picks.push(t.num + '號 ' + t.name);
        });
        if(picks.length>22){warn.push('最多可選 22 副，請核對加購數量');picks.length=22}
        if (picks.length > 2) {
          const extraName = (catalog.addons.find(a => a.name.indexOf('麻將加購') !== -1) || {}).name;
          if (extraName) { if (!orderDraft.addons.includes(extraName)) orderDraft.addons.push(extraName); orderDraft.addonQuantities[extraName] = Math.min(20,picks.length - 2); }
        }
        syncTileSlotsLength();
        orderDraft.tiles=orderDraft.tiles.map((_,i)=>picks[i]||"");
        if (picks.some(Boolean)) done.push('麻將色 ' + picks.filter(Boolean).join('、'));
      }

      if (d.notes) {
        const n = document.getElementById('in-notes');
        if (n) { n.value = n.value ? n.value + '\n' + d.notes : d.notes; done.push('備註'); }
      }
      if (d.unknown.length) warn.push('看不懂的行（請自己確認）：' + d.unknown.join('／'));

      renderOrderFormControls();
      if(liftRequested && !hasLiftTable(orderDraft)) {
        orderDraft.pendingLift=true;
        warn.push('尚未帶入升降茶几，請確認商品目錄與桌型後再儲存。');
      }
      if (orderDraft.leg !== wantedLeg) warn.push('「' + wantedLeg + '」跟目前的桌型不能一起選，已改回「' + orderDraft.leg + '」，請手動確認');
      try { updateLiveNotesPreview(); } catch (e) {}
      const pendingLeg=!byId('parallel-leg-setup').hidden;
      box.innerHTML = (done.length ? '<div class="text-emerald-700">✅ 已帶入：' + escapeHtml(done.join('、')) + '</div>' : '') +
        (pendingLeg?'<div data-parallel-note class="text-rose-700 mt-1">已辨識平行腳，請在桌腳欄位確認售價。</div>':'') +
        (warn.length ? '<div class="text-rose-700 mt-1">⚠️ ' + warn.map(escapeHtml).join('<br>⚠️ ') + '</div>' : '') +
        '<div class="text-slate-500 mt-1">請檢查下面的出貨單，確認無誤再儲存。</div>';
      showToast(done.length ? '⚡ 已自動帶入 ' + done.length + ' 項，請檢查後再儲存' : '沒有讀到可以帶入的資料');
    }

    // ===== checkout.js =====
    function selectPayment(pay) { orderDraft.payment = pay; renderOrderFormControls(); }
    function toggleDiscountBox() { document.getElementById('discount-input-panel').classList.toggle('hidden'); }
    function handleDiscountChange() {
      orderDraft.discountAmount = Math.max(0, Number(document.getElementById('in-discount-amount').value || 0));
      recalculateFormTotals();
      updateLiveNotesPreview();
    }
    function toggleTimeSlot(slot) {
      const idx = orderDraft.timeSlots.indexOf(slot);
      if (idx === -1) orderDraft.timeSlots.push(slot);
      else orderDraft.timeSlots.splice(idx, 1);
      renderOrderFormControls();
    }

    function getFloorSelectionInfo() {
      const sel = document.getElementById('sel-floor-fee');
      const hasElev = !!document.getElementById('chk-has-elevator')?.checked;
      const val = sel ? sel.value : '0';
      if (val === 'custom') {
        const fee = Math.max(0, Number(document.getElementById('in-custom-floor-fee')?.value || 0));
        const customLbl = (document.getElementById('in-custom-floor-label')?.value || '').trim();
        let suffix = '';
        if (customLbl) {
          suffix = customLbl + (hasElev ? '/有電梯' : '');
        } else if (hasElev) {
          suffix = '有電梯';
        }
        return { fee, hasElevator: hasElev, floorLabel: customLbl, addressSuffix: suffix };
      }
      const numFee = Number(val || 0);
      const opt = sel ? sel.options[sel.selectedIndex] : null;
      const baseFloor = opt ? (opt.getAttribute('data-floor-label') || '') : '';
      let suffix = '';
      if (numFee === 0) {
        suffix = '';   // 不收樓層費：地址後面不加任何樓層標示
      } else {
        suffix = baseFloor + (hasElev ? '/有電梯' : '/無電梯');
      }
      return { fee: numFee, hasElevator: hasElev, floorLabel: baseFloor, addressSuffix: suffix };
    }

    function appendFloorSuffixToAddress(baseAddr, suffix) {
      const cleanAddr = String(baseAddr || '').trim();
      const cleanSuffix = String(suffix || '').trim();
      if (!cleanAddr || !cleanSuffix) return cleanAddr;
      if (cleanAddr.includes(cleanSuffix)) return cleanAddr;
      return cleanAddr + '（' + cleanSuffix + '）';
    }

    function handleElevatorToggle(checked) {
      if (!orderDraft) orderDraft = {};
      orderDraft.hasElevator = !!checked;
      const info = getFloorSelectionInfo();
      orderDraft.floorFee = info.fee;
      orderDraft.floorAddressSuffix = info.addressSuffix;
      recalculateFormTotals();
      updateLiveNotesPreview();
    }

    function handleFloorFeeChange(val) {
      const customWrap = document.getElementById('custom-floor-fee-wrap');
      if (val === 'custom') {
        if (customWrap) customWrap.classList.remove('hidden');
      } else {
        if (customWrap) customWrap.classList.add('hidden');
      }
      const info = getFloorSelectionInfo();
      orderDraft.floorFee = info.fee;
      orderDraft.floorAddressSuffix = info.addressSuffix;
      recalculateFormTotals();
      updateLiveNotesPreview();
    }

    function handleCustomFloorInput(val) {
      const info = getFloorSelectionInfo();
      orderDraft.floorFee = Math.max(0, Number(val || 0));
      orderDraft.floorAddressSuffix = info.addressSuffix;
      recalculateFormTotals();
      updateLiveNotesPreview();
    }

    function handleOldMachineRecycleChange(val) {
      if (!orderDraft) orderDraft = {};
      orderDraft.oldMachineRecycle = (val === '有') ? '有' : '無';
      updateLiveNotesPreview();
    }
    function handleManualTechSelect(val) { orderDraft.manualTech=val; handleAddressInput(); }

    function handleAddressInput() {
      clearFieldError('cell-address');
      refreshDraftShipping();recalculateFormTotals();updateLiveNotesPreview();
      renderRouteHint();
      renderTileSelectors();refreshChairStock();
    }
    function renderRouteHint() {
      const addr=byId('in-address').value.trim();
      const hint=byId('address-region-hint');
      const info=deliveryRoute(addr,orderDraft,orderDraft.manualTech);
      const selector=byId('sel-assigned-tech');
      selector.disabled=info.forced;
      selector.value=info.forced?'ajie':orderDraft.manualTech;
      if (!addr) {
        hint.textContent='請輸入縣市及行政區，以便判斷服務地區。';
        if(info.forced)hint.textContent+=' '+info.reason;
        return;
      }
      if(info.unknown&&!info.isUnsupported){hint.textContent='請在地址前填寫縣市，以便確認師傅和裝機費。'}else if(info.isUnsupported){
        hint.innerHTML = '<span class="text-rose-600 font-black">🚫 警示：無提供「金門以外離島、花蓮、台東（' + escapeHtml(info.unsupportedName) + '）」配送與安裝服務！</span>';
      } else {
        hint.innerHTML = '<span>📍 判定地區：<strong>' + escapeHtml(info.regionLabel) + '</strong> → 師傅：<strong>' + escapeHtml(info.assignedTech) + '</strong> ' + escapeHtml(info.reason) + '</span>';
      }
    }
    function refreshChairStock(){
      const stock=getChairStock(getActiveTechKeyForForm());
      byId('spec-chair-group').querySelectorAll('button').forEach((btn,i)=>{
        const p=catalog.chairs[i]; if(!p)return;
        const out=stock[p.name]===false;btn.classList.toggle('opacity-70',out);
        btn.innerHTML=escapeHtml(p.name)+(p.price>0?' (+$'+p.price.toLocaleString()+')':'')+(out?' <span class="text-xs text-rose-600">沒貨</span>':'');
      });
    }

    function recalculateFormTotals() {
      let result;
      try{result=calculateOrderTotal(orderDraft)}
      catch(err){
        for(const id of ['sum-grand-total','live-total-display'])byId(id).textContent='請核對';
        for(const id of ['sum-formula-detail','live-formula-display'])byId(id).textContent=err.message;
        return null;
      }
      const {machineAndChair,stylePrice,legPrice,addonsPrice,comboRes,shipPrice,floorPrice,paySurcharge,manualDiscount,grandTotal,formulaStr}=result;
      const shipAndFloor=shipPrice+floorPrice;

      const comboBanner = document.getElementById('combo-deal-banner');
      if (comboRes.totalDiscount > 0) {
        comboBanner.textContent = '🎉 已自動套用套組優惠：' + comboRes.appliedNames.join('、') + '，現省 NT$ ' + comboRes.totalDiscount.toLocaleString() + '！';
        comboBanner.classList.remove('hidden');
      } else {
        comboBanner.classList.add('hidden');
      }

      document.getElementById('sum-machine-price').textContent = 'NT$ ' + machineAndChair.toLocaleString();
      document.getElementById('sum-combo-group-price').textContent = 'NT$ ' + (stylePrice + legPrice + addonsPrice).toLocaleString();

      const comboRow = document.getElementById('sum-combo-discount-row');
      if (comboRes.totalDiscount > 0) { comboRow.classList.remove('hidden'); document.getElementById('sum-combo-discount-val').textContent = '-NT$ ' + comboRes.totalDiscount.toLocaleString(); }
      else comboRow.classList.add('hidden');

      const unpricedShipping=byId('in-address').value.trim() && byId('sel-shipping-fee').value==='';
      document.getElementById('sum-ship-floor-price').textContent = unpricedShipping
        ? '運費待確認 · 樓層 NT$ '+floorPrice.toLocaleString() : 'NT$ ' + shipAndFloor.toLocaleString();

      const surRow = document.getElementById('sum-surcharge-row');
      if (paySurcharge > 0) { surRow.classList.remove('hidden'); document.getElementById('sum-surcharge-label').textContent = orderDraft.payment + '加價'; document.getElementById('sum-surcharge-val').textContent = '+NT$ ' + paySurcharge.toLocaleString(); }
      else surRow.classList.add('hidden');

      const discRow = document.getElementById('sum-manual-discount-row');
      if (manualDiscount > 0) { discRow.classList.remove('hidden'); document.getElementById('sum-manual-discount-val').textContent = '-NT$ ' + manualDiscount.toLocaleString(); }
      else discRow.classList.add('hidden');

      document.getElementById('sum-formula-detail').textContent = formulaStr;
      document.getElementById('sum-grand-total').textContent = 'NT$ ' + grandTotal.toLocaleString();
      document.getElementById('live-total-display').textContent = grandTotal.toLocaleString();
      document.getElementById('live-formula-display').textContent = formulaStr;
      if(unpricedShipping) {
        for(const id of ['sum-formula-detail','live-formula-display'])byId(id).textContent='暫計，尚未含運費 · '+formulaStr;
        for(const id of ['sum-grand-total','live-total-display'])byId(id).textContent='暫計 '+byId(id).textContent;
      }

      return result;
    }

    function updateLiveNotesPreview() {
      const box = document.getElementById('live-notes-preview-box');
      if (!box) return;
      const comboRes = calculateComboDiscount(orderDraft.leg, orderDraft.addons);
      const flInfo = getFloorSelectionInfo();
      const tempObj = {
        tiles: [...orderDraft.tiles],
        shippingFee: orderDraft.shippingFee,
        floorFee: orderDraft.floorFee,
        floorAddressSuffix: flInfo.addressSuffix,
        oldMachineRecycle: document.getElementById('sel-old-machine-recycle')?.value || orderDraft.oldMachineRecycle || '無',
        notes: document.getElementById('in-notes')?.value || '',
        appliedCombos: comboRes.appliedNames,
        discountAmount: orderDraft.discountAmount,
        discountReason: document.getElementById('in-discount-reason')?.value || '',
        isSpecificTime: orderDraft.isSpecificTime,
        installDate: document.getElementById('in-install-date')?.value || '',
        timeSlots: orderDraft.timeSlots,
        installTime: document.getElementById('in-install-time')?.value || '',
        installEndTime: document.getElementById('in-install-end-time')?.value || ''
      };
      const { tilePartsList, sf, ff, extraNote, comboNotes, discAmt, discReason, redScheduleLine } = buildStructuredNotes(tempObj);

      let html = '';
      if (extraNote) html += '<div style="margin-bottom:4px; font-weight:700; color:#0F172A;">' + escapeHtml(extraNote) + '</div>';

      const tilesChipsHtml = tilePartsList.map(p =>
        '<div style="text-align:center; line-height:1.25;">' +
          '<div style="font-weight:900; color:' + (p.numLabel === '未選擇' ? '#94A3B8' : '#0F2B5B') + ';">' + escapeHtml(p.numLabel) + '</div>' +
          '<div style="font-size:12px; font-weight:800; color:#334155;">' + (p.colorName ? '(' + escapeHtml(p.colorName) + ')' : '') + '</div>' +
        '</div>'
      ).join('<span style="font-weight:900; color:#64748B;">/</span>');

      html += '<div style="display:flex; flex-wrap:wrap; align-items:flex-start; gap:6px; margin-bottom:4px;"><span style="font-weight:900; white-space:nowrap;">麻將顏色：</span>' + tilesChipsHtml + '</div>';
      if (comboNotes.length > 0) html += '<div style="margin-bottom:3px; font-weight:900; color:#15803D;">🎁 ' + escapeHtml(comboNotes.join('、')) + '</div>';
      if (discAmt > 0) html += '<div style="margin-bottom:3px; font-weight:900; color:#E11D48;">💰 折扣：-$' + discAmt.toLocaleString() + (discReason ? '（' + escapeHtml(discReason) + '）' : '') + '</div>';
      html += '<div style="margin-bottom:3px; font-weight:900; color:#0F2B5B;">♻️ 舊機回收：' + escapeHtml(document.getElementById('sel-old-machine-recycle')?.value || orderDraft.oldMachineRecycle || '無') + '</div>';
      if (sf > 0) html += '<div style="margin-bottom:3px; font-weight:900;">🚛 運費+' + sf + '</div>';
      if (ff > 0) html += '<div style="margin-bottom:3px; font-weight:900;">🏢 樓層+' + ff + '</div>';
      if (redScheduleLine) html += '<div style="color:#DC2626; font-weight:900; margin-top:4px; padding-top:3px; border-top:1px dashed #FCA5A5;">' + escapeHtml(redScheduleLine) + '</div>';
      box.innerHTML = html;
    }

    function clearFieldError(cellId) { const el = document.getElementById(cellId); if (el) el.classList.remove('field-error'); }

    // ---------- 手機版填單三步 ----------
    let createStep = 1;
    function setCreateStep(n) {
      createStep = Math.max(1, Math.min(3, Number(n) || 1));
      const sec = document.getElementById('view-create');
      if (!sec) return;
      sec.setAttribute('data-cur', String(createStep));
      document.querySelectorAll('#create-stepbar .mstep-tab').forEach(t => {
        const k = Number(t.getAttribute('data-go'));
        t.classList.toggle('on', k === createStep);
        t.classList.toggle('done', k < createStep);
      });
      const prev = document.getElementById('mstep-prev');
      const next = document.getElementById('mstep-next');
      if (prev) prev.style.visibility = createStep === 1 ? 'hidden' : 'visible';
      if (next) next.textContent = createStep === 3 ? '前往儲存 ↓' : '下一步 ›';
      if (window.matchMedia && window.matchMedia('(max-width: 767px)').matches) {
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
      }
    }
    function goNextCreateStep() {
      if (createStep === 1) {
        const missing = [];
        if (!document.getElementById('in-customer-name').value.trim()) missing.push('顧客姓名');
        if (!document.getElementById('in-phone').value.trim()) missing.push('聯絡電話');
        if (!document.getElementById('in-address').value.trim()) missing.push('安裝地址');
        if (missing.length) { showAlertModal('還有欄位沒填', '請先填：' + missing.join('、')); return; }
      }
      if (createStep === 3) {
        const saveBtn = document.querySelector('[data-mstep="3"] button[onclick*="saveOnly"]');
        if (saveBtn) saveBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      setCreateStep(createStep + 1);
    }
    function syncCreateStepTotal() {
      const src = document.getElementById('sum-grand-total');
      const dst = document.getElementById('mstep-total');
      if (src && dst) dst.textContent = src.textContent;
    }
    document.addEventListener('DOMContentLoaded', () => {
      const src = document.getElementById('sum-grand-total');
      if (src && window.MutationObserver) new MutationObserver(syncCreateStepTotal).observe(src, { childList: true, characterData: true, subtree: true });
      syncCreateStepTotal();
      setCreateStep(1);
    });

    function resetOrderForm() {
      byId('paste-template-input').value='';byId('paste-template-result').textContent='';byId('paste-template-box').open=false;
      document.getElementById('in-customer-name').value = '';
      document.getElementById('in-phone').value = '';
      document.getElementById('in-address').value = '';
      document.getElementById('chk-specific-time').checked = false;
      document.getElementById('in-install-date').value = '';
      document.getElementById('in-install-time').value = '';
      document.getElementById('in-install-end-time').value = '';
      document.getElementById('in-notes').value = '';
      if (document.getElementById('in-order-source')) document.getElementById('in-order-source').value = '網路單';
      shippingOverride=null;byId('parallel-leg-price').value='';
      document.getElementById('sel-floor-fee').value = '0';
      if (document.getElementById('chk-has-elevator')) document.getElementById('chk-has-elevator').checked = false;
      if (document.getElementById('in-custom-floor-label')) document.getElementById('in-custom-floor-label').value = '';
      if (document.getElementById('sel-old-machine-recycle')) document.getElementById('sel-old-machine-recycle').value = '無';
      document.getElementById('custom-floor-fee-wrap').classList.add('hidden');
      document.getElementById('in-custom-floor-fee').value = '0';
      document.getElementById('in-discount-amount').value = '0';
      document.getElementById('in-discount-reason').value = '';
      document.getElementById('discount-input-panel').classList.add('hidden');
      document.getElementById('sel-assigned-tech').value = 'auto';

      ['cell-customer-name', 'cell-phone', 'cell-address'].forEach(clearFieldError);
      syncSystemDateToForm();

      tileClickTarget = 0;
      orderDraft = {
        model: catalog.models[0]?.name || '過山車',
        color: catalog.colors[0]?.name || '黑色',
        style: catalog.styles[0]?.name || '折疊款',
        leg: catalog.legs[0]?.name || '迷你摺疊腳',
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
      handleSpecificTimeToggle();
      handleAddressInput();
      renderOrderFormControls();
      if (typeof setCreateStep === "function") setCreateStep(1);
    }

    // ==================== 儲存訂單與匯出 A4 PDF ====================
    let pendingDraftOrder = null;

    function buildDraftOrderPayload() {
      const customerName = document.getElementById('in-customer-name').value.trim();
      const phone = document.getElementById('in-phone').value.trim();
      const address = document.getElementById('in-address').value.trim();

      const missing = [];
      if (!customerName) { document.getElementById('cell-customer-name').classList.add('field-error'); missing.push('• 顧客姓名'); }
      if (!phone) { document.getElementById('cell-phone').classList.add('field-error'); missing.push('• 顧客電話'); }
      if (!address) { document.getElementById('cell-address').classList.add('field-error'); missing.push('• 安裝地址'); }
      if (missing.length > 0) { showAlertModal('請填寫必填欄位', '以下欄位尚未填寫，請補齊後再預覽／儲存：\n\n' + missing.join('\n')); return null; }

      const {fee} = refreshDraftShipping();
      const autoInfo=deliveryRoute(address,orderDraft,orderDraft.manualTech);
      if(!autoInfo.isUnsupported && !autoInfo.unknown && fee===null) {
        showAlertModal('請確認客戶運費','此區尚未設定運費。請手動選擇本單運費，免運請選 0 元。');return null;
      }
      if(orderDraft.pendingLift && !hasLiftTable(orderDraft)){
        showAlertModal('請確認升降茶几','客戶填寫了升降茶几，請選擇對應商品。若客人已更改需求，請修正後重新貼上或重填。');return null;
      }
      if(isParallelLeg(orderDraft.leg) && !catalog.legs.some(x=>x.name===orderDraft.leg)) {
        showAlertModal('請確認平行腳售價','請在桌腳欄位設定平行腳售價，或重新選擇正確的桌腳。');return null;
      }
      if (autoInfo.isUnsupported) { showAlertModal('無服務地區提醒', '地址包含「' + autoInfo.unsupportedName + '」，本公司目前無提供金門以外離島、花蓮、台東配送與安裝服務，請確認地址！'); return null; }

      const y=byId('in-date-y').value.trim(),m=byId('in-date-m').value.trim().padStart(2,'0'),d=byId('in-date-d').value.trim().padStart(2,'0');

      const orderDateStr = y + '-' + m + '-' + d;

      const installDateVal = document.getElementById('in-install-date').value || '';
      const folderInfo = classifyOrderMonth(y, m, installDateVal, orderDraft.isSpecificTime);

      const {techKey:finalTechKey,assignedTech:finalTechName,subRegion:finalSubRegion}=autoInfo;

      try { checkFields('view-create');if(byId('sel-floor-fee').value==='custom')money(byId('in-custom-floor-fee').value); calculateOrderTotal(orderDraft); }
      catch(err){showFailure(err,'請核對填單資料');return null}
      const totals=recalculateFormTotals();if(!totals)return null;
      const datePrefix = 'MR-' + y + m + d + '-';
      let maxGlobalSeq = 0;
      orders.forEach(x => {
        if (x.id) {
          const mSeq = String(x.id).match(/-(\d+)$/);
          if (mSeq) { const tail = parseInt(mSeq[1], 10); if (!isNaN(tail) && tail > maxGlobalSeq) maxGlobalSeq = tail; }
        }
      });
      let nextSeq = Math.max(maxGlobalSeq, orders.length) + 1;
      let orderId = datePrefix + String(nextSeq).padStart(3, '0');
      while (orders.some(x => x.id === orderId)) { nextSeq += 1; orderId = datePrefix + String(nextSeq).padStart(3, '0'); }
      const boundSigner = currentUser ? currentUser.name : '管理員';

      const payload={
        quote:totals.quote, requestId:newRequestId(),
        id: orderId,
        dateY: y, dateM: m, dateD: d,
        date: orderDateStr,
        folderType: folderInfo.folderType,
        folderName: folderInfo.folderName,
        customerName: customerName,
        phone: phone,
        address: address,
        regionLabel: autoInfo.regionLabel,kinmenNoWarranty:autoInfo.kinmen,
        subRegion: finalSubRegion,
        assignedTech: finalTechName,
        techKey: finalTechKey,
        isSpecificTime: orderDraft.isSpecificTime,
        installDate: document.getElementById('in-install-date').value || '',
        timeSlots: [...orderDraft.timeSlots],
        installTime: document.getElementById('in-install-time').value || '',
        installEndTime: document.getElementById('in-install-end-time').value || '',
        model: orderDraft.model,
        style: orderDraft.style,
        color: orderDraft.color,
        leg: orderDraft.leg,
        tiles: [...orderDraft.tiles],
        tile1: orderDraft.tiles[0] || '',
        tile2: orderDraft.tiles[1] || '',
        orderSource: document.getElementById('in-order-source')?.value || '網路單',
        chairModel: orderDraft.chairModel || '',
        stdAccessories: [...orderDraft.stdAccessories],
        addons: [...orderDraft.addons],
        addonQuantities: { ...orderDraft.addonQuantities },
        appliedCombos: totals.comboRes.appliedNames,
        comboDiscount: totals.comboRes.totalDiscount,
        shippingFee: totals.shipPrice,
        floorFee: totals.floorPrice,
        floorAddressSuffix: getFloorSelectionInfo().addressSuffix,
        oldMachineRecycle: document.getElementById('sel-old-machine-recycle')?.value || orderDraft.oldMachineRecycle || '無',
        payment: orderDraft.payment,
        paySurcharge: totals.paySurcharge,
        discountAmount: totals.manualDiscount,
        discountReason: document.getElementById('in-discount-reason').value.trim(),
        formulaStr: totals.formulaStr,
        storeSigner: boundSigner,
        notes: document.getElementById('in-notes').value.trim(),
        missingAccessories: [],
        missingResolvedInfo: '',
        status: 'pending',
        completedDate: '',
        total: totals.grandTotal,
        createdAt: Date.now()
      };
      try{return validateOrder(payload)}catch(err){showFailure(err,'請核對填單資料');return null}
    }

    let checkingPhone=false,approvedDuplicates=new Set();
    async function findDuplicatePendingOrders(phoneRaw) {
      const norm=dialTW(phoneRaw);
      if(!norm||norm.length<7||!firestoreDb||!isAdmin())throw Error('phone');
      const rows=await getPages(collection().where('phoneNormalized','==',norm));
      const matches=new Map();
      for(const row of orders){
        if(!row.phoneNormalized&&row.status==='pending'&&dialTW(row.phone)===norm)matches.set(row.id,row);
      }
      for(const row of rows){
        if(row.status==='pending')matches.set(row.id,row);
        else matches.delete(row.id);
      }
      return [...matches.values()];
    }
    async function verifyPhone(phone){
      if(checkingPhone)return null;
      const e=epoch;checkingPhone=true;
      const busy=showBusyOverlay('核對待安裝訂單…');
      try{
        const rows=await findDuplicatePendingOrders(phone);
        return currentSession(e)?rows:null;
      }catch{
        if(currentSession(e))showAlertModal('暫停送單','未能完成電話核對，訂單尚未送出。請確認電話與連線後再試。');
        return null;
      }finally{checkingPhone=false;busy.close()}
    }
    async function submitOrderForm(actionType) {
      const draftOrder = buildDraftOrderPayload(),e=epoch;
      if (!draftOrder) return;
      const dups=await verifyPhone(draftOrder.phone);
      if(!dups)return;
      if (dups.length) {
        const listText = dups.slice(0, 5).map(o =>
          '• ' + o.id + '（' + (o.customerName || '未填姓名') + '・下單日 ' + (o.date || '未知') + '・NT$ ' + Number(o.total || 0).toLocaleString() + '）'
        ).join('\n');
        const ok = await confirmDialogAsync(
          '⚠️ 偵測到相同電話的待安裝訂單',
          '這支電話（' + draftOrder.phone + '）目前還有 ' + dups.length + ' 張尚未安裝的訂單：\n' + listText +
            '\n\n請確認是不是重複填單！如果確定要再建一張新訂單，請點「仍要建立新單」。',
          '仍要建立新單',
          'bg-amber-500 text-[#0F2B5B]'
        );
        if (!ok) return;
      }
      if(!currentSession(e))return;
      approvedDuplicates=new Set(dups.map(o=>o.id));
      pendingDraftOrder = draftOrder;
      openDraftOrderPreviewModal(draftOrder);
    }

    function openDraftOrderPreviewModal(draftOrder) {
      document.getElementById('preview-modal-order-id').textContent = draftOrder.id + '（預覽・單號以儲存結果為準）';
      const holder = document.getElementById('preview-modal-canvas-holder');
      holder.innerHTML = buildPrintablePaperHTML(draftOrder);

      const scaleRatio = Math.min(1, (window.innerWidth - 48) / 794);
      holder.style.transform = scaleRatio < 1 ? 'scale(' + scaleRatio + ')' : 'none';
      const naturalH = holder.scrollHeight || 1150;
      holder.style.marginBottom = scaleRatio < 1 ? '-' + Math.round(naturalH * (1 - scaleRatio)) + 'px' : '0px';

      document.getElementById('preview-modal-pdf-btn').classList.add('hidden');
      document.getElementById('preview-modal-img-btn').classList.add('hidden');
      document.getElementById('preview-modal-footer-actions').classList.remove('hidden');

      const modal = document.getElementById('preview-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    async function confirmDraftOrderAndDispatch(actionType) {
      if(!pendingDraftOrder||syncBusy||!isAdmin())return;
      const preview=pendingDraftOrder,latest=await verifyPhone(preview.phone);
      if(!latest||preview!==pendingDraftOrder||syncBusy)return;
      if(latest.some(o=>!approvedDuplicates.has(o.id))){
        closeModal('preview-modal');pendingDraftOrder=null;
        return showAlertModal('有新訂單','預覽期間新增了相同電話的待安裝單，請重新核對後送出。');
      }
      const finalOrder={...pendingDraftOrder,createdAt:Date.now()};
      if(!await persistOrdersAndSync(finalOrder,null,true))return;
      pendingDraftOrder=null;Ops.discard(true);

      closeModal('preview-modal');
      refreshAllViews();
      resetOrderForm();

      showToast('✅ 訂單 ' + finalOrder.id + ' 已儲存並分配給【' + finalOrder.assignedTech + '（' + finalOrder.subRegion + '）】！');
      queueDelivery(finalOrder,'order_created');

      if (actionType === 'saveAndPdf') setTimeout(() => exportOrderAsPDF(finalOrder.id), 200);
      else if (actionType === 'saveAndImage') setTimeout(() => exportOrderAsImage(finalOrder.id), 200);
    }

    // ===== paper.js =====
    // ==================== 完整不裁切 A4 紙本出貨單 HTML 建構器 ====================
    function svgCheckbox(checked) {
      if (checked) {
        return (
          '<span style="display:inline-flex; align-items:center; justify-content:center; width:20px; height:20px; border:2px solid #15803D; background:#DCFCE7; border-radius:3px; vertical-align:middle; margin-right:6px;">' +
            '<svg width="15" height="15" viewBox="0 0 20 20" fill="none">' +
              '<path d="M4 10.5L8.2 14.5L16.5 5.5" stroke="#15803D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
            '</svg>' +
          '</span>'
        );
      }
      return '<span style="display:inline-block; width:20px; height:20px; border:2px solid #111111; background:#FFFFFF; border-radius:3px; vertical-align:middle; margin-right:6px;"></span>';
    }

    function verticalStack(text) {
      return text.split('').map(ch => '<div>' + escapeHtml(ch) + '</div>').join('');
    }

    function buildPrintablePaperHTML(o) {
      const viewCatalog=orderCatalog(o);
      const { tilePartsList, sf, ff, oldMachineRecycle, floorSuffix, extraNote, comboNotes, discAmt, discReason, redScheduleLine } = buildStructuredNotes(o);
      const extraNoteHtml = (o.kinmenNoWarranty?'<div style="font-size:18px;color:#b42318;font-weight:900;">金門配送・不保固</div>':'') + (extraNote ? '<div style="font-size:17px; font-weight:800; color:#111111; margin-bottom:6px; line-height:1.35;">' + escapeHtml(extraNote) + '</div>' : '');

      const pdfTileChips = tilePartsList.map(p =>
        '<div style="text-align:center; line-height:1.2;">' +
          '<div style="font-weight:900; color:' + (p.numLabel === '未選擇' ? '#94A3B8' : '#0F2B5B') + '; font-size:18px;">' + escapeHtml(p.numLabel) + '</div>' +
          '<div style="font-size:14px; font-weight:800; color:#334155;">' + (p.colorName ? '(' + escapeHtml(p.colorName) + ')' : '') + '</div>' +
        '</div>'
      ).join('<span style="font-weight:900; color:#475569;">/</span>');

      const tileDualLineHtml = '<div style="display:flex; flex-wrap:wrap; align-items:flex-start; gap:8px; margin-bottom:6px; font-size:18px;"><span style="font-weight:900; color:#111111; white-space:nowrap;">麻將顏色：</span>' + pdfTileChips + '</div>';
      const comboHtml = comboNotes.length > 0 ? '<div style="font-size:16px; font-weight:900; color:#15803D; margin-bottom:4px;">🎁 ' + escapeHtml(comboNotes.join('、')) + '</div>' : '';
      const discHtml = discAmt > 0 ? '<div style="font-size:16px; font-weight:900; color:#E11D48; margin-bottom:4px;">💰 折扣：-$' + discAmt.toLocaleString() + (discReason ? '（' + escapeHtml(discReason) + '）' : '') + '</div>' : '';
      const recycleHtml = '<div style="font-size:17px; font-weight:900; color:#0F2B5B; margin-bottom:4px;">♻️ 舊機回收：' + escapeHtml(oldMachineRecycle || '無') + '</div>';
      const shipHtml = sf > 0 ? '<div style="font-size:17px; font-weight:900; color:#111111; margin-bottom:4px;">運費+' + sf + '</div>' : '';
      const floorHtml = ff > 0 ? '<div style="font-size:17px; font-weight:900; color:#111111; margin-bottom:4px;">樓層+' + ff + '</div>' : '';
      const bottomRedScheduleHtml = redScheduleLine ? '<div style="font-size:17px; font-weight:900; color:#DC2626; border-top:1.5px dashed #FCA5A5; padding-top:5px; margin-top:6px;">' + escapeHtml(redScheduleLine) + '</div>' : '';

      const modelOpts = viewCatalog.models.map(m => '<span style="display:inline-flex; align-items:center; margin-right:16px; font-size:19px; font-weight:900;">' + svgCheckbox(o.model === m.name) + escapeHtml(m.name) + '</span>').join('');
      const colorOpts = viewCatalog.colors.map(c => '<span style="display:inline-flex; align-items:center; margin-right:14px; font-size:19px; font-weight:900;">' + svgCheckbox(o.color === c.name) + escapeHtml(c.name) + '</span>').join('');
      const styleOpts = viewCatalog.styles.map(s => '<span style="display:inline-flex; align-items:center; margin-right:16px; font-size:19px; font-weight:900;">' + svgCheckbox(o.style === s.name) + escapeHtml(s.name) + '</span>').join('');
      const legOpts = viewCatalog.legs.map(l => '<span style="display:inline-flex; align-items:center; margin-right:14px; font-size:19px; font-weight:900;">' + svgCheckbox(o.leg === l.name) + escapeHtml(l.name) + '</span>').join('');
      const slipChair = normalizeChairName(o.chairModel);
      const chairOpts = CHAIR_NAMES.map(nm => '<div style="display:flex; align-items:center; margin-bottom:7px; font-size:17px; font-weight:900;">' + svgCheckbox(slipChair === nm) + escapeHtml(nm) + '</div>').join('');

      const activeStdAcc = Array.isArray(o.stdAccessories) ? o.stdAccessories : stdAccessoriesList;
      const stdAccHtml = getAllKnownStdAccessories(o).map(acc => {
        const included = activeStdAcc.includes(acc);
        return '<div style="text-decoration:' + (included ? 'none' : 'line-through') + '; color:' + (included ? '#111111' : '#94A3B8') + ';">• ' + escapeHtml(acc) + '</div>';
      }).join('');

      const addonsOpts = viewCatalog.addons.map(ad => {
        const qty = getAddonQty(ad.name, o.addons, o.addonQuantities);
        const qtyTag = (qty > 0 && (isCountableAddon(ad.name) || qty > 1)) ? (' ×' + qty) : '';
        return '<div style="display:inline-flex; align-items:center; width:48%; margin-bottom:9px; font-size:17px; font-weight:900;">' + svgCheckbox(qty > 0) + escapeHtml(ad.name) + escapeHtml(qtyTag) + '</div>';
      }).join('');

      const payOpts = ['現金', '銀行轉帳', '刷卡', '分期'].map(p => '<div style="display:inline-flex; align-items:center; width:48%; margin-bottom:8px; font-size:18px; font-weight:900;">' + svgCheckbox(o.payment === p) + escapeHtml(p) + '</div>').join('');
      const slotList = ['早', '中', '晚'].map(sl => '<span style="display:inline-flex; align-items:center; margin-right:16px; font-size:18px; font-weight:900;">' + svgCheckbox(o.isSpecificTime && Array.isArray(o.timeSlots) && o.timeSlots.includes(sl)) + sl + '</span>').join('');
      const timeRangeText = (o.isSpecificTime && o.installTime) ? (o.installEndTime ? (o.installTime + ' ~ ' + o.installEndTime) : o.installTime) : '____ : ____ ~ ____ : ____';
      const signerText = escapeHtml(o.storeSigner || '');

      return (
        '<div style="width:794px; background:#FFFFFF; color:#111111; padding:26px 34px 48px 34px; font-family:\'Noto Sans TC\', \'Inter\', sans-serif; box-sizing:border-box;">' +
          '<div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px;">' +
            '<div style="width:118px;"></div>' +
            '<div style="text-align:center; flex:1;">' +
              '<div style="font-size:33px; font-weight:900; letter-spacing:6px; color:#111111;">麻將先生商品出貨單</div>' +
              '<div style="font-size:16px; font-weight:900; color:#0F2B5B; margin-top:4px; letter-spacing:2px;">訂單來源：' + escapeHtml(o.orderSource || '網路單') + '</div>' +
            '</div>' +
            '<div style="width:118px; display:flex; justify-content:flex-end; align-items:center;">' + getMrMahjongLogoSVG(112, false) + '</div>' +
          '</div>' +
          '<div style="display:flex; align-items:flex-end; justify-content:space-between;">' +
            '<div style="background:#E5E7EB; border-top:2px solid #111111; border-left:2px solid #111111; border-right:2px solid #111111; border-top-right-radius:18px; padding:4px 22px; font-size:19px; font-weight:900; letter-spacing:4px;">顧客訊息</div>' +
            '<div style="font-size:18px; font-weight:900; padding-bottom:4px;">建單日期：&nbsp;' + escapeHtml(o.dateY) + '&nbsp;年&nbsp;&nbsp;' + escapeHtml(o.dateM) + '&nbsp;月&nbsp;&nbsp;' + escapeHtml(o.dateD) + '&nbsp;日</div>' +
          '</div>' +
          '<table style="width:100%; border-collapse:collapse; border:2px solid #111111; margin-bottom:14px; table-layout:fixed;">' +
            '<tr>' +
              '<td style="width:120px; border:1.8px solid #111111; background:#F8FAFC; text-align:center; font-size:18px; font-weight:900; padding:9px 6px;">顧客姓名</td>' +
              '<td style="width:250px; border:1.8px solid #111111; font-size:28px; font-weight:900; padding:7px 14px; color:#0F2B5B;">' + escapeHtml(o.customerName) + '</td>' +
              '<td style="width:96px; border:1.8px solid #111111; background:#F8FAFC; text-align:center; font-size:18px; font-weight:900; padding:9px 6px;">電　話</td>' +
              '<td style="border:1.8px solid #111111; font-size:24px; font-weight:900; padding:7px 14px;">' + escapeHtml(o.phone) + '</td>' +
            '</tr>' +
            '<tr>' +
              '<td style="border:1.8px solid #111111; background:#F8FAFC; text-align:center; font-size:18px; font-weight:900; padding:9px 6px;">安裝地址</td>' +
              '<td colspan="3" style="border:1.8px solid #111111; font-size:24px; font-weight:900; padding:8px 14px; line-height:1.3;">' + escapeHtml(appendFloorSuffixToAddress(o.address, floorSuffix)) + '</td>' +
            '</tr>' +
            '<tr>' +
              '<td style="border:1.8px solid #111111; background:#F8FAFC; text-align:center; font-size:18px; font-weight:900; padding:9px 6px;">配送時間</td>' +
              '<td colspan="3" style="border:1.8px solid #111111; padding:8px 14px; font-size:18px; font-weight:900;">' +
                svgCheckbox(!!o.isSpecificTime) + '<span style="margin-right:12px;">指定時間</span>' + slotList + '<span style="margin-left:8px;">' + escapeHtml(timeRangeText) + '</span>' +
              '</td>' +
            '</tr>' +
          '</table>' +
          '<div style="display:inline-block; background:#E5E7EB; border-top:2px solid #111111; border-left:2px solid #111111; border-right:2px solid #111111; border-top-right-radius:18px; padding:4px 22px; font-size:19px; font-weight:900; letter-spacing:4px;">商品內容</div>' +
          '<table style="width:100%; border-collapse:collapse; border:2px solid #111111; margin-bottom:14px; table-layout:fixed;">' +
            '<tr>' +
              '<td style="width:108px; border:1.8px solid #111111; background:#F8FAFC; text-align:center; font-size:18px; font-weight:900; padding:10px 6px;">機　型</td>' +
              '<td style="width:252px; border:1.8px solid #111111; padding:9px 12px;">' + modelOpts + '</td>' +
              '<td style="width:108px; border:1.8px solid #111111; background:#F8FAFC; text-align:center; font-size:18px; font-weight:900; padding:10px 6px;">顏　色</td>' +
              '<td style="border:1.8px solid #111111; padding:9px 10px;">' + colorOpts + '</td>' +
            '</tr>' +
            '<tr>' +
              '<td style="border:1.8px solid #111111; background:#F8FAFC; text-align:center; font-size:18px; font-weight:900; padding:10px 6px;">款　式</td>' +
              '<td style="border:1.8px solid #111111; padding:9px 12px;">' + styleOpts + '</td>' +
              '<td style="border:1.8px solid #111111; background:#F8FAFC; text-align:center; font-size:18px; font-weight:900; padding:10px 6px;">桌腳形式</td>' +
              '<td style="border:1.8px solid #111111; padding:9px 10px;">' + legOpts + '</td>' +
            '</tr>' +
          '</table>' +
          '<table style="width:100%; border-collapse:collapse; table-layout:fixed; margin-bottom:18px;">' +
            '<tr>' +
              '<td style="width:48.5%; vertical-align:top; padding-right:8px;">' +
                '<table style="width:100%; border-collapse:collapse; border:2px solid #111111; margin-bottom:12px;">' +
                  '<tr>' +
                    '<td style="width:44px; border-right:1.8px solid #111111; background:#F8FAFC; text-align:center; vertical-align:middle; font-size:19px; font-weight:900; line-height:2.0; padding:10px 2px;">' + verticalStack('附贈配件') + '</td>' +
                    '<td style="padding:10px 12px; vertical-align:top;">' +
                      '<table style="width:100%; border-collapse:collapse;">' +
                        '<tr>' +
                          '<td style="vertical-align:top; font-size:16px; font-weight:800; line-height:1.72;">' + stdAccHtml + '</td>' +
                          '<td style="width:124px; vertical-align:bottom; border-left:1.5px dashed #CBD5E1; padding-left:10px;">' +
                            '<div style="font-size:16px; font-weight:900; color:#0F2B5B; margin-bottom:8px;">麻將椅</div>' + chairOpts +
                          '</td>' +
                        '</tr>' +
                      '</table>' +
                    '</td>' +
                  '</tr>' +
                '</table>' +
                '<table style="width:100%; border-collapse:collapse; border:2px solid #111111;">' +
                  '<tr>' +
                    '<td style="width:116px; height:76px; border-right:1.8px solid #111111; background:#F8FAFC; text-align:center; font-size:19px; font-weight:900;">商品總額</td>' +
                    '<td style="padding:8px 14px; text-align:right;">' +
                      '<div style="font-size:32px; font-weight:900; color:#0F2B5B;">NT$ ' + Number(o.total || 0).toLocaleString() + '</div>' +
                      (o.quote && o.formulaStr ? '<div style="font-size:11px; font-weight:800; color:#475569; margin-top:2px;">' + escapeHtml(o.formulaStr) + '</div>' : '') +
                    '</td>' +
                  '</tr>' +
                '</table>' +
              '</td>' +
              '<td style="width:51.5%; vertical-align:top; padding-left:8px;">' +
                '<table style="width:100%; border-collapse:collapse; border:2px solid #111111; margin-bottom:12px;">' +
                  '<tr>' +
                    '<td style="width:44px; border-right:1.8px solid #111111; background:#F8FAFC; text-align:center; vertical-align:middle; font-size:19px; font-weight:900; line-height:1.65; padding:10px 2px;">' + verticalStack('加購配件') + '</td>' +
                    '<td style="padding:10px 12px; vertical-align:middle;">' + addonsOpts + '</td>' +
                  '</tr>' +
                '</table>' +
                '<table style="width:100%; border-collapse:collapse; border:2px solid #111111; margin-bottom:12px;">' +
                  '<tr>' +
                    '<td style="width:44px; border-right:1.8px solid #111111; background:#F8FAFC; text-align:center; vertical-align:middle; font-size:19px; font-weight:900; line-height:1.65; padding:10px 2px;">' + verticalStack('付款方式') + '</td>' +
                    '<td style="padding:10px 14px; vertical-align:middle;">' + payOpts + '</td>' +
                  '</tr>' +
                '</table>' +
                '<table style="width:100%; border-collapse:collapse; border:2px solid #111111;">' +
                  '<tr>' +
                    '<td style="width:44px; border-right:1.8px solid #111111; background:#F8FAFC; text-align:center; vertical-align:middle; padding:10px 2px; font-size:19px; font-weight:900; line-height:2.0;">' + verticalStack('備註') + '</td>' +
                    '<td style="min-height:175px; padding:10px 14px; vertical-align:top; word-break:break-all;">' +
                      '<div style="display:flex; flex-direction:column; justify-content:space-between; min-height:155px;">' +
                        '<div>' + extraNoteHtml + tileDualLineHtml + recycleHtml + comboHtml + discHtml + shipHtml + floorHtml + '</div>' +
                        bottomRedScheduleHtml +
                      '</div>' +
                    '</td>' +
                  '</tr>' +
                '</table>' +
              '</td>' +
            '</tr>' +
          '</table>' +
          '<table style="width:100%; border-collapse:collapse; font-size:20px; font-weight:900; color:#111111; table-layout:fixed; margin-top:4px; padding-bottom:12px;">' +
            '<tr>' +
              '<td style="width:48.5%; padding:6px 0 12px 0;">店家簽名：<span style="display:inline-block; width:215px; border-bottom:2.5px solid #111111; text-align:center; font-size:22px; color:#0F2B5B; padding-bottom:3px;">' + signerText + '</span></td>' +
              '<td style="width:3%;"></td>' +
              '<td style="width:48.5%; padding:6px 0 12px 0;">顧客簽名：<span style="display:inline-block; width:215px; border-bottom:2.5px solid #111111; vertical-align:bottom; height:26px;"></span></td>' +
            '</tr>' +
          '</table>' +
        '</div>'
      );
    }

    function buildA4CanvasFromSrc(srcCanvas) {
      const a4Canvas = document.createElement('canvas');
      a4Canvas.width = 1588;
      a4Canvas.height = 2246;
      const ctx = a4Canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, a4Canvas.width, a4Canvas.height);
      const scaleRatio = Math.min(a4Canvas.width / srcCanvas.width, a4Canvas.height / srcCanvas.height);
      const drawW = Math.round(srcCanvas.width * scaleRatio);
      const drawH = Math.round(srcCanvas.height * scaleRatio);
      const offsetX = Math.round((a4Canvas.width - drawW) / 2);
      const offsetY = Math.round((a4Canvas.height - drawH) / 2);
      ctx.drawImage(srcCanvas, offsetX, offsetY, drawW, drawH);
      return a4Canvas;
    }

    // ===== export.js =====
    async function exportOrderAsPDF(orderId) {
      const order = orders.find(x => x.id === orderId);
      if (!order) return;

      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed; inset:0; background:rgba(15,43,91,0.78); z-index:99999; display:flex; align-items:center; justify-content:center; color:#ffffff; padding:16px;';
      overlay.innerHTML = '<div style="background:#0F2B5B; border:2px solid #FFC800; padding:22px 28px; border-radius:16px; text-align:center;"><div style="font-size:16px; font-weight:900; color:#FFC800; margin-bottom:6px;">正在產生完整不裁切 A4 出貨單 PDF...</div><div style="font-size:12px; color:#e2e8f0;">自動適配 A4 比例並保留底部簽名區</div></div>';

      document.body.appendChild(overlay);

      try {
        const canvas = await renderSlipCanvas(order, 2, 250);
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pageW = 210, pageH = 297;
        const scaleRatio = Math.min(pageW / canvas.width, pageH / canvas.height);
        const renderW = canvas.width * scaleRatio, renderH = canvas.height * scaleRatio;
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', (pageW - renderW) / 2, (pageH - renderH) / 2, renderW, renderH);
        const safeName = (order.customerName || '顧客').replace(/[\/:*?"<>|]/g, '');
        pdf.save('麻將先生出貨單_' + order.id + '_' + safeName + '.pdf');
        showToast('📄 已成功匯出完整 A4 出貨單 PDF');
      } catch (err) {
        showToast('PDF 匯出發生異常，請重試');
      } finally {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      }
    }

    let currentPhotoSaveData = { dataUrl: '', blob: null, fileName: '' };
    let currentTodayOrderIds = [];

    function triggerPhotoModalShare() {
      const { blob, fileName } = currentPhotoSaveData;
      if (!blob) { showToast('圖片尚未準備完成，請稍候再試'); return; }
      if (navigator.share && typeof File !== 'undefined') {
        try {
          const fileObj = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
          if (!navigator.canShare || navigator.canShare({ files: [fileObj] })) {
            navigator.share({ files: [fileObj], title: fileName }).catch(() => {});
            return;
          }
        } catch (e) {}
      }
      showToast('此瀏覽器不支援系統分享，請直接長按下方圖片或點「新分頁開啟存圖」！');
    }

    function triggerPhotoModalDownload() {
      const { blob, dataUrl, fileName } = currentPhotoSaveData;
      if (!dataUrl && !blob) return;
      try {
        const href = blob ? URL.createObjectURL(blob) : dataUrl;
        const link = document.createElement('a');
        link.href = href; link.download = fileName || '麻將先生出貨單.jpg'; link.target = '_blank';
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
        if (blob) setTimeout(() => URL.revokeObjectURL(href), 8000);
        showToast('⬇️ 已觸發下載；若手機未自動存檔，請長按下方圖片或點「新分頁開啟存圖」！');
      } catch (e) { openPhotoInNewTab(); }
    }

    function openPhotoInNewTab() {
      const { blob, dataUrl } = currentPhotoSaveData;
      const url = blob ? URL.createObjectURL(blob) : dataUrl;
      if (!url) return;
      const w = window.open(url, '_blank');
      if (!w) showToast('請直接長按下方圖片 → 選擇「儲存影像」存入相簿！');
      if (blob) setTimeout(() => URL.revokeObjectURL(url), 15000);
    }

    // 產生單張出貨單圖片（A4 JPG），回傳 { dataUrl, blob, fileName }
    // 共用：在畫面外把出貨單畫成 canvas（原本四個地方各寫一次，合併成一個）
    let lastCanvas=null;
    function renderSlipCanvas(order,scale,waitMs){
      const key=JSON.stringify([order,catalog,stdAccessoriesList]);
      if(lastCanvas?.key===key)return lastCanvas.promise;
      const promise=drawSlip(order,2,waitMs);
      lastCanvas={key,promise};
      const clear=()=>{if(lastCanvas?.promise===promise)lastCanvas=null};
      promise.then(()=>setTimeout(clear,4500),clear);
      return promise;
    }
    async function drawSlip(order,scale,waitMs){
      const container = document.createElement('div');
      container.style.cssText = 'position:fixed; top:0; left:-10000px; width:794px; background:#ffffff; z-index:99990; pointer-events:none;';
      container.innerHTML = buildPrintablePaperHTML(order);
      document.body.appendChild(container);
      try {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const imgs = Array.from(container.querySelectorAll('img'));
        await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(res => { img.onload = img.onerror = res; })));
        await new Promise(resolve => setTimeout(resolve, waitMs || 250));
        const actualHeight = Math.max(1123, container.scrollHeight + 16);
        return await window.html2canvas(container, { scale: scale || 2, useCORS: true, backgroundColor: '#ffffff', width: 794, height: actualHeight, windowWidth: 794, windowHeight: actualHeight });
      } finally {
        if (container.parentNode) container.parentNode.removeChild(container);
      }
    }

    async function renderOrderImageFile(order) {
      const srcCanvas = await renderSlipCanvas(order, 2, 250);
      const a4Canvas = buildA4CanvasFromSrc(srcCanvas);
      const safeName = (order.customerName || '顧客').replace(/[\/:*?"<>|]/g, '');
      const fileName = '麻將先生出貨單_' + order.id + '_' + safeName + '.jpg';
      const dataUrl = a4Canvas.toDataURL('image/jpeg', 0.95);
      const blob = await new Promise(res => a4Canvas.toBlob(res, 'image/jpeg', 0.95));
      return { dataUrl, blob, fileName };
    }

    // LINE／Facebook／Instagram 內建瀏覽器通常會擋下載；只有這種情況才退回原本的「長按存圖」視窗
    function canDirectDownload() {
      return !/Line\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(navigator.userAgent || '');
    }

    // 直接把檔案存到裝置（電腦會進「下載」資料夾，不會跳出任何視窗）
    function saveBlobToDevice(blob, fileName) {
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href; link.download = fileName; link.style.display = 'none';
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(href), 10000);
    }

    function showBusyOverlay(text) {
      const ov = document.createElement('div');
      ov.style.cssText = 'position:fixed; inset:0; background:rgba(15,43,91,0.78); z-index:99999; display:flex; align-items:center; justify-content:center; color:#fff;';
      const box = document.createElement('div');
      box.style.cssText = 'background:#0F2B5B; border:2px solid #FFC800; padding:22px 28px; border-radius:16px; text-align:center; font-size:16px; font-weight:900;';
      box.textContent = text;
      ov.appendChild(box);
      document.body.appendChild(ov);
      return {
        update(msg) { box.textContent = msg; },
        close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
      };
    }

    function isIOSDevice() {
      const ua = navigator.userAgent || '';
      return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    }
    function blobToFile(blob, fileName) {
      return new File([blob], fileName, { type: (blob && blob.type) || 'image/jpeg' });
    }
    function canShareFiles(files) {
      try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: files })); } catch (e) { return false; }
    }

    // iPhone 無法由網頁「靜默」存進相簿（Apple 限制）。最少步驟的做法：直接開系統分享選單，再點一下「儲存影像」。
    // 一次存多張時，系統選單會顯示「儲存 N 張影像」，一次全部進相簿。
    function promptShareToPhotos(files) {
      return new Promise(function (resolve) {
        const ov = document.createElement('div');
        ov.style.cssText = 'position:fixed; inset:0; background:rgba(15,43,91,0.82); z-index:99999; display:flex; align-items:center; justify-content:center; padding:16px;';
        const box = document.createElement('div');
        box.style.cssText = 'background:#0F2B5B; border:2px solid #FFC800; padding:22px 24px; border-radius:16px; text-align:center; color:#fff; max-width:340px; width:100%;';
        const title = document.createElement('div');
        title.style.cssText = 'font-size:16px; font-weight:900; margin-bottom:14px;';
        title.textContent = '✅ ' + files.length + ' 張出貨單圖片已準備好';
        const go = document.createElement('button');
        go.type = 'button';
        go.style.cssText = 'display:block; width:100%; padding:12px; border-radius:12px; background:#FFC800; color:#0F2B5B; font-weight:900; font-size:16px; margin-bottom:10px;';
        go.textContent = '📲 儲存 ' + files.length + ' 張到相簿';
        const cancel = document.createElement('button');
        cancel.type = 'button';
        cancel.style.cssText = 'display:block; width:100%; padding:8px; border-radius:12px; background:transparent; color:#cbd5e1; font-weight:700; font-size:13px;';
        cancel.textContent = '取消';
        const done = function (ok) { if (ov.parentNode) ov.parentNode.removeChild(ov); resolve(ok); };
        go.onclick = async function () {
          try { await navigator.share({ files: files }); done(true); }
          catch (err) { done(!!(err && err.name === 'AbortError') ? false : null); }
        };
        cancel.onclick = function () { done(false); };
        box.appendChild(title); box.appendChild(go); box.appendChild(cancel); ov.appendChild(box);
        document.body.appendChild(ov);
      });
    }

    async function exportOrderAsImage(orderId, historyRow = null) {
      if (historyRow && (!currentAjieSlip(historyRow) || historyRow.id !== orderId)) return;
      const order = historyRow || orders.find(x => x.id === orderId);
      if (!order) return;
      const busy = showBusyOverlay('📷 正在產生出貨單圖片…');
      const showSaveModal = function (msg) {
        document.getElementById('photo-save-modal-img').src = currentPhotoSaveData.dataUrl;
        const modal = document.getElementById('photo-save-modal');
        modal.classList.remove('hidden'); modal.classList.add('flex');
        showToast(msg);
      };
      try {
        const session = epoch;
        const f = await renderOrderImageFile(order);
        if (!currentSession(session) || (historyRow && !currentAjieSlip(historyRow))) return;
        currentPhotoSaveData = f;
        if (!canDirectDownload()) {
          showSaveModal('📱 此瀏覽器不支援直接下載，請長按圖片存入相簿，或改用 Chrome／Safari 開啟');
          return;
        }
        if (isIOSDevice()) {
          const file = blobToFile(f.blob, f.fileName);
          if (canShareFiles([file])) {
            busy.close();
            try {
              await navigator.share({ files: [file], title: f.fileName });
              showToast('📲 請在選單點「儲存影像」存入相簿');
              return;
            } catch (err) {
              if (err && err.name === 'AbortError') return;   // 使用者自己關掉選單
            }
          }
          showSaveModal('📱 請點「分享／存相簿」，或長按圖片存入相簿');
          return;
        }
        saveBlobToDevice(f.blob, f.fileName);
        showToast('⬇️ 已下載：' + f.fileName);
      } catch (err) {
        showToast('照片匯出發生異常，請重試');
      } finally {
        busy.close();
      }
    }

    // 一次下載「當日安裝訂單」全部出貨單圖片
    // 電腦／Android：逐張直接下載；iPhone：全部產生後，按一下即可一次存進相簿
    async function downloadTodayOrderImages() {
      const list = orders.filter(o => currentTodayOrderIds.indexOf(o.id) !== -1);
      if (list.length === 0) { showToast('目前沒有當日安裝訂單可下載'); return; }
      if (!canDirectDownload()) { showToast('此瀏覽器（例如 LINE 內建瀏覽器）不支援一次下載，請改用 Chrome 或 Safari 開啟網站'); return; }
      const iosShare = isIOSDevice();
      const busy = showBusyOverlay('正在產生 0 / ' + list.length + ' …');
      const shareFiles = [];
      let done = 0;
      const failed = [];
      try {
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          busy.update('正在產生 ' + (i + 1) + ' / ' + list.length + '（' + (o.customerName || o.id) + '）…');
          try {
            const f = await renderOrderImageFile(o);
            if (iosShare) {
              shareFiles.push(blobToFile(f.blob, f.fileName));
            } else {
              saveBlobToDevice(f.blob, f.fileName);
              await new Promise(r => setTimeout(r, 700));   // 間隔一下，避免瀏覽器把連續下載擋掉
            }
            done += 1;
          } catch (err) {
            failed.push(o.id);
          }
        }
        if (iosShare && shareFiles.length > 0) {
          busy.close();
          if (canShareFiles(shareFiles)) {
            const ok = await promptShareToPhotos(shareFiles);
            showToast(ok ? '📲 請在選單點「儲存 ' + shareFiles.length + ' 張影像」' : (ok === null ? '分享失敗，請稍後再試' : '已取消'));
            return;
          }
          // 此裝置不支援一次分享多張：改為逐張下載到「檔案」
          for (const f of shareFiles) { saveBlobToDevice(f, f.name); await new Promise(r => setTimeout(r, 700)); }
        }
        showToast(failed.length === 0
          ? '⬇️ 已下載 ' + done + ' 張出貨單'
          : '已下載 ' + done + ' 張，另有 ' + failed.length + ' 張失敗：' + failed.join('、'));
      } finally {
        busy.close();
      }
    }

    // ===== notifications.js =====
    // 單次傳輸，使用儲存成功的訂單版本。伺服器會再核對 Firebase 身分和訂單。
    const SYNC_API = 'mr-sync-v3';
    let deliveryChain = Promise.resolve();

    function validHook(url) {
      return /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(url);
    }
    function confirmPriceAsync(a,b) {
      return confirmDialogAsync(
        '確認重新計算金額',
        '商品將依目前售價與優惠重算。\n原成交 NT$ ' + Number(a.total).toLocaleString() + ' → 新總額 NT$ ' + Number(b.total).toLocaleString() + '\n確定套用新金額並儲存？',
        '確認套用',
        'bg-[#0F2B5B] text-[#FFC800]'
      );
    }
    function syncError(code) {
      const hints = {
        LOCKED:'訂單月份已鎖定，請聯絡最高管理員。',
        OPEN_REPAIR:'此單已有維修單，請直接調整排程。',CLASH:'該師傅在這個時間已有工作，請改選時段。',
        PRIVATE:'裝機照片資料夾必須關閉連結公開分享。',DATE:'請核對日期與顧客指定的安裝時間。',
        FIRESTORE:'雲端更新失敗，請核對服務帳號寫入權限及最新訂單。',
        AUTH:'請重新登入，並確認 Firebase 專案與員工 UID。',
        DENIED:'沒有此單的同步權限。請門市重新查詢後核對。',
        STALE:'訂單已更新，請重新查詢後同步最新版。',
        FILE:'出貨單檔案不完整或超出大小限制，請重新產生。',
        DRIVE:'雲端存檔未完成。請檢查資料夾權限後補傳。',
        BUSY:'系統忙碌，請稍後核對並重試。',
        CONFIG:'請核對 Apps Script 指令碼屬性與部署版本。'
      };
      return hints[code] || '收件結果未確認，請先核對雲端紀錄，避免重複傳送。';
    }
    async function postWebhook(session,url,data) {
      assertInput(validHook(url) && url===gdriveWebhookUrl,'請確認接收網址。');
      const idToken=await getFirebaseIdTokenSafe();
      assertInput(currentSession(session) && idToken,'登入已失效，請重新登入。');
      const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),75000);
      try {
        const res=await fetch(url,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',
          headers:{'Content-Type':'text/plain;charset=utf-8'},signal:controller.signal,
          body:JSON.stringify({...data,api:SYNC_API,idToken})});
        const receipt=await res.json();
        assertInput(res.ok && receipt.api===SYNC_API,'請確認已部署配套的 Apps Script 版本。');
        assertInput(receipt.ok===true,syncError(receipt.error));
        assertInput(receipt.orderId===data.orderId && receipt.revision===data.revision,'回覆單號或版本不符，請先核對。');
        return receipt;
      } finally { clearTimeout(timer); }
    }

    async function deliveryPayload(o,event,mode) {
      const files=[];
      const data={event,orderId:o.id,revision:Number(o.revision||0),files};
      if(mode==='off') return data;
      const src=await renderSlipCanvas(o,2,250);
      const a4=buildA4CanvasFromSrc(src);
      if(mode==='image'||mode==='both')files.push({mimeType:'image/png',base64:a4.toDataURL('image/png').split(',')[1]});
      if(mode==='pdf'||mode==='both') {
        const pdf=new window.jspdf.jsPDF('p','mm','a4');
        const scale=Math.min(210/src.width,297/src.height);
        const w=src.width*scale,h=src.height*scale;
        pdf.addImage(src.toDataURL('image/jpeg',0.96),'JPEG',(210-w)/2,(297-h)/2,w,h);
        files.push({mimeType:'application/pdf',base64:pdf.output('datauristring').split(',')[1]});
      }
      return data;
    }

    function queueDelivery(order,event){return Ops.dispatch(order,event)}
    function uploadOrderToGoogleDrive(id) {
      const o=recordMap.get(id);
      if(isAdmin() && o)return queueDelivery(o,'drive_only');
    }


let workDate=todayISO();
function rollDate(){
  const day=todayISO();
  if(day===workDate||!currentUser)return;
  const previous=workDate;workDate=day;
  if(isAdmin()){
    if(['y','m','d'].map(k=>byId('in-date-'+k).value).join('-')===previous&&!byId('in-customer-name').value)syncSystemDateToForm();
    startAuthorizedFirestoreListeners(true).catch(e=>showFailure(e));
  }
  refreshAllViews();
}
setInterval(rollDate,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollDate()});

    async function saveGdriveSettings() {
      const urlVal = (document.getElementById('admin-gdrive-url')?.value || '').trim();
      const modeVal = document.getElementById('admin-gdrive-mode')?.value || 'both';
      if(urlVal&&!validHook(urlVal))return showAlertModal('網址格式錯誤','請提供完整的 Google Apps Script /exec 網址。');

      gdriveWebhookUrl = urlVal;
      gdriveUploadMode = modeVal;
      if(!await syncMetaToFirebase())return;
      renderAdminControls();
      showToast(gdriveWebhookUrl ? '☁️ Google 雲端安全存檔設定已儲存！' : '已清除 Google 雲端自動存檔網址');
    }

    // ===== orders.js =====
    function openOrderPreviewModal(orderId, historyRow = null) {
      if (historyRow && (!currentAjieSlip(historyRow) || historyRow.id !== orderId)) return;
      const order = historyRow || orders.find(x => x.id === orderId);
      if (!order) return;
      pendingDraftOrder = null;
      document.getElementById('preview-modal-pdf-btn').classList.toggle('hidden', !!historyRow);
      document.getElementById('preview-modal-img-btn').classList.remove('hidden');
      document.getElementById('preview-modal-footer-actions').classList.add('hidden');
      document.getElementById('preview-modal-order-id').textContent = order.id;
      const holder = document.getElementById('preview-modal-canvas-holder');
      holder.innerHTML = buildPrintablePaperHTML(order);

      const scaleRatio = Math.min(1, (window.innerWidth - 48) / 794);
      holder.style.transform = scaleRatio < 1 ? 'scale(' + scaleRatio + ')' : 'none';
      const naturalH = holder.scrollHeight || 1150;
      holder.style.marginBottom = scaleRatio < 1 ? '-' + Math.round(naturalH * (1 - scaleRatio)) + 'px' : '0px';

      document.getElementById('preview-modal-pdf-btn').onclick = historyRow ? null : () => exportOrderAsPDF(order.id);
      document.getElementById('preview-modal-img-btn').onclick = () => exportOrderAsImage(order.id,historyRow);
      const modal = document.getElementById('preview-modal');
      modal.classList.remove('hidden'); modal.classList.add('flex');
    }

    // ==================== 訂單查詢、缺件一鍵核銷與完整規格編輯 ====================
    function setOrderStatusFilter(status) {
      currentStatusFilter = status;
      pageNo=1; historyScope=null;
      const tabConfigs = [
        { id: 'filter-tab-all', key: 'all', activeCls: 'bg-[#0F2B5B] text-white' },
        { id: 'filter-tab-pending', key: 'pending', activeCls: 'bg-[#0F2B5B] text-white' },
        { id: 'filter-tab-unassigned', key: 'unassigned', activeCls: 'bg-amber-600 text-white' },
        { id: 'filter-tab-completed', key: 'completed', activeCls: 'bg-emerald-600 text-white' },
        { id: 'filter-tab-today', key: 'today', activeCls: 'bg-teal-600 text-white' },
        { id: 'filter-tab-missing', key: 'missing', activeCls: 'bg-rose-600 text-white' },
        { id: 'filter-tab-ajie_north', key: 'ajie_north', activeCls: 'bg-[#FFC800] text-[#0F2B5B] border border-[#0F2B5B]' },
        { id: 'filter-tab-ajie_south', key: 'ajie_south', activeCls: 'bg-[#FFC800] text-[#0F2B5B] border border-[#0F2B5B]' },
        { id: 'filter-tab-aqi', key: 'aqi', activeCls: 'bg-[#FFC800] text-[#0F2B5B] border border-[#0F2B5B]' },
        { id: 'filter-tab-boss', key: 'boss', activeCls: 'bg-[#FFC800] text-[#0F2B5B] border border-[#0F2B5B]' },
        { id: 'filter-tab-current', key: 'current', activeCls: 'bg-[#FFC800] text-[#0F2B5B] border border-[#0F2B5B]' },
        { id: 'filter-tab-cross', key: 'cross', activeCls: 'bg-[#FFC800] text-[#0F2B5B] border border-[#0F2B5B]' },
        { id: 'filter-tab-cancelled', key: 'cancelled', activeCls: 'bg-slate-700 text-white' }
      ];
      tabConfigs.forEach(tc => {
        const el = document.getElementById(tc.id);
        if (!el) return;
        el.className = tc.key === status
          ? ('px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black transition ' + tc.activeCls)
          : 'px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black bg-slate-100 text-slate-700 hover:bg-slate-200 transition';
      });
      renderOrdersGrid();
      // 歷史／取消分頁不再自動整批讀取資料庫；需要舊資料時打開「🔍 查詢以前資料」
      if (status === 'completed' || status === 'cancelled') {
        const panel = document.getElementById('history-query-panel');
        const sel = document.getElementById('history-query-status');
        if (sel) sel.value = status;
        if (panel && panel.classList.contains('hidden')) toggleHistoryQueryPanel();
      }
    }

    function toggleHistoryQueryPanel() {
      const panel = document.getElementById('history-query-panel');
      if (!panel) return;
      panel.classList.toggle('hidden');
      const monthEl = document.getElementById('history-query-month');
      if (monthEl && !monthEl.value) {
        const tp = getTodayParts();
        monthEl.value = tp.y + '-' + tp.m;
      }
    }

    // 按需查詢舊訂單：只讀取指定月份，或最近 30 筆，不會整批讀取整個資料庫
    async function queryHistoryOrders(mode) {
      if(!firestoreDb||!isAdmin())return;const session=epoch,request=++searchSeq;
      const status = document.getElementById('history-query-status')?.value === 'cancelled' ? 'cancelled' : 'completed';
      const dateField = status === 'cancelled' ? 'cancelledDate' : 'completedDate';
      const col = firestoreDb.collection('mr_mahjong_orders');
      try {
        let rows=[];
        if (mode === 'month') {
          const ym = document.getElementById('history-query-month')?.value;
          if (!ym) { showToast('請先選擇月份'); return; }
          rows=await getPages(monthQuery(col,dateField,ym),session);
        } else {
          const recent=col.where(dateField,'>=','0001-01-01').orderBy(dateField,'desc');
          let after=null;
          while(rows.length<30){
            const batch=await (after?recent.startAfter(after):recent).limit(30).get(server);
            if(!currentSession(session)||request!==searchSeq)return;
            rows.push(...batch.docs.map(snapshotOrder).filter(o=>o.status===status));
            if(batch.size<30)break;
            after=batch.docs.at(-1);
          }
          rows=rows.slice(0,30);
        }
        if(!currentSession(session)||request!==searchSeq)return;
        const incoming=rows.filter(o=>o.status===status);
        mergeOrdersIntoMemory(incoming);
        adminTerm='';byId('admin-installer').value='';byId('order-search-input').value='';searchSeq++;
        setOrderStatusFilter(status);historyScope=new Set(incoming.map(o=>o.id));renderOrdersGrid();

        showToast('🔍 找到 ' + incoming.length + ' 筆' + (status === 'cancelled' ? '取消' : '已完工') + '訂單');
      } catch (err) {
        if(!currentSession(session)||request!==searchSeq)return;
        console.warn('queryHistoryOrders error:', err);
        showAlertModal('查詢失敗', '無法讀取以前的訂單，請確認網路或權限。\n(' + (err && err.message ? err.message : String(err)) + ')');
      }
    }

    function formatWarrantyBadge(o) {
      if (o.kinmenNoWarranty || !o.warrantyEndDate || !realDate(o.warrantyEndDate)) return '';
      const endMs = Date.parse(o.warrantyEndDate + 'T00:00:00Z');
      const nowMs = Date.parse(todayISO() + 'T00:00:00Z');
      const daysLeft = Math.round((endMs - nowMs) / 86400000);
      if (daysLeft < 0) {
        return '<span class="px-2 py-0.5 rounded border text-[11px] font-black bg-slate-100 text-slate-600 border-slate-300">🛡️ 已過保（' + escapeHtml(o.warrantyEndDate) + '）</span>';
      }
      if (daysLeft === 0) {
        return '<span class="px-2 py-0.5 rounded border text-[11px] font-black bg-amber-100 text-amber-900 border-amber-400">🛡️ 保固今天到期（' + escapeHtml(o.warrantyEndDate) + '）</span>';
      }
      if (daysLeft <= 30) {
        return '<span class="px-2 py-0.5 rounded border text-[11px] font-black bg-amber-100 text-amber-900 border-amber-400">🛡️ 即將過保・剩 ' + daysLeft + ' 天（至 ' + escapeHtml(o.warrantyEndDate) + '）</span>';
      }
      return '<span class="px-2 py-0.5 rounded border text-[11px] font-black bg-teal-50 text-teal-800 border-teal-300">🛡️ 保固中・剩 ' + daysLeft + ' 天（至 ' + escapeHtml(o.warrantyEndDate) + '）</span>';
    }

    function renderOrdersGrid() {
      const pendingOrders = orders.filter(o => o.status === 'pending');
      document.getElementById('nav-order-count').textContent = pendingOrders.length;

      const kw=adminTerm.toLowerCase(),lo=adminStart(),today=todayISO();
      const installer=o=>String(o.status==='completed'?getCompletedInstallerName(o):o.dispatchedToTechName||o.assignedTech||'未指派');
      const worker=byId('admin-installer'),chosen=worker.value;
      const candidates=orders.filter(o=>{
        if(historyScope)return historyScope.has(o.id);
        if(kw){
          const hay=[o.id,o.customerName,o.phone,o.address,o.assignedTech,o.subRegion,o.storeSigner,o.orderSource,installer(o)].join(' ').normalize('NFKC').toLowerCase();
          const n=dialTW(kw);
          return hay.includes(kw)||!!(n&&/^[+\d(]/.test(kw)&&[o.phoneNormalized,o.phone].some(x=>dialTW(x).includes(n)));
        }
        if(o.status==='pending')return true;
        const day=o.status==='completed'?o.completedDate:o.status==='cancelled'?o.cancelledDate:o.date;
        return day>=lo&&day<=today;
      });
      const pool=!kw&&!historyScope&&!['all','completed','cancelled'].includes(currentStatusFilter)?orders:candidates;
      const names=new Set(pool.map(installer));if(chosen)names.add(chosen);
      worker.replaceChildren(new Option('全部師傅',''),...[...names].sort().map(n=>new Option(n,n)));worker.value=chosen;
      const fits=o=>!chosen||installer(o)===chosen;
      const visible=candidates.filter(fits);
      const baseAll=(kw||historyScope)?visible:orders.filter(fits);
      const basePending=baseAll.filter(o=>o.status==='pending');
      byId('admin-total').textContent=visible.length;
      byId('count-all-orders').textContent=basePending.length;
      if (byId('count-unassigned-orders')) byId('count-unassigned-orders').textContent=basePending.filter(o=>!String(o.dispatchedToTechId||'').trim()).length;
      byId('count-completed-orders').textContent=visible.filter(o=>o.status==='completed').length;
      if (byId('count-today-orders')) byId('count-today-orders').textContent=baseAll.filter(o=>o.status!=='cancelled'&&o.date===today).length;
      if (byId('count-cancelled-orders')) byId('count-cancelled-orders').textContent=visible.filter(o=>o.status==='cancelled').length;
      byId('count-missing-orders').textContent=baseAll.filter(o=>o.status!=='cancelled'&&Array.isArray(o.missingAccessories)&&o.missingAccessories.length>0).length;
      byId('count-ajie-north-orders').textContent=basePending.filter(o=>o.techKey==='ajie'&&o.subRegion==='北區').length;
      byId('count-ajie-south-orders').textContent=basePending.filter(o=>o.techKey==='ajie'&&o.subRegion==='南區').length;
      byId('count-aqi-orders').textContent=basePending.filter(o=>o.techKey==='aqi').length;
      if (byId('count-boss-orders')) byId('count-boss-orders').textContent=basePending.filter(o=>o.techKey==='boss').length;
      byId('count-current-orders').textContent=basePending.filter(o=>getDynamicFolderInfo(o).folderType==='current').length;
      byId('count-cross-orders').textContent=basePending.filter(o=>getDynamicFolderInfo(o).folderType==='cross').length;
      byId('admin-query-note').textContent=kw?'查詢結果「'+adminTerm+'」 · 完整姓名、電話或單號跨月搜尋':historyScope?'指定歷史資料':pool===orders?'待安裝及原有分類不限近 30 天':adminLoading?'讀取近 30 天…':adminPeriod===today?'近 30 天 · 按查詢跨月搜尋，待安裝分頁含更早未裝單':'近 30 天資料未完整載入';
      const filtered=pool.filter(o=>{
        if(!fits(o))return false;
        const hasMissing = Array.isArray(o.missingAccessories) && o.missingAccessories.length > 0;
        const isCompleted = o.status === 'completed';
        const isCancelled = o.status === 'cancelled';
        if(currentStatusFilter==='pending'&&o.status!=='pending')return false;
        if(currentStatusFilter==='unassigned'&&(o.status!=='pending'||!!String(o.dispatchedToTechId||'').trim()))return false;
        if (currentStatusFilter === 'completed' && !isCompleted) return false;
        if (currentStatusFilter === 'today' && (isCancelled || o.date !== today)) return false;
        if (currentStatusFilter === 'cancelled' && !isCancelled) return false;
        if (currentStatusFilter === 'missing' && (isCancelled || !hasMissing)) return false;
        if (currentStatusFilter === 'ajie_north' && (isCompleted || isCancelled || !(o.techKey === 'ajie' && o.subRegion === '北區'))) return false;
        if (currentStatusFilter === 'ajie_south' && (isCompleted || isCancelled || !(o.techKey === 'ajie' && o.subRegion === '南區'))) return false;
        if (currentStatusFilter === 'aqi' && (isCompleted || isCancelled || o.techKey !== 'aqi')) return false;
        if (currentStatusFilter === 'boss' && (isCompleted || isCancelled || o.techKey !== 'boss')) return false;
        const dynFolder = getDynamicFolderInfo(o);
        if (currentStatusFilter === 'current' && (isCompleted || isCancelled || dynFolder.folderType !== 'current')) return false;
        if (currentStatusFilter === 'cross' && (isCompleted || isCancelled || dynFolder.folderType !== 'cross')) return false;

        return true;
      });

      const grid = document.getElementById('orders-grid');
      const pages=Math.max(1,Math.ceil(filtered.length/36));pageNo=Math.max(1,Math.min(pages,pageNo));
      byId('orders-pages').innerHTML='<span>'+ (kw&&currentStatusFilter==='all'?'跨狀態搜尋':'符合條件')+' '+filtered.length+' 筆　每頁 36 筆</span><div class="flex items-center gap-2"><button class="action-small" onclick="changePage(-1)" '+(pageNo<=1?'disabled':'')+'>上一頁</button>'+pageNo+' / '+pages+'<button class="action-small" onclick="changePage(1)" '+(pageNo>=pages?'disabled':'')+'>下一頁</button></div>';
      if (filtered.length === 0) {
        grid.innerHTML = '<div class="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400 font-bold">目前沒有符合條件的訂單資料</div>';
        return;
      }

      const cards=filtered.slice((pageNo-1)*36,pageNo*36).map(o=>{
        const missingList = Array.isArray(o.missingAccessories) ? o.missingAccessories : [];
        const hasMissing = missingList.length > 0;
        const isCompleted = o.status === 'completed';
        const isCancelled = o.status === 'cancelled';
        const safeDomId = o.id.replace(/[^a-zA-Z0-9_-]/g, '_');
        const dynInfo = getDynamicFolderInfo(o);
        const folderBadgeCls = dynInfo.folderType === 'current' ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-indigo-50 text-indigo-800 border-indigo-300';

        return (
          '<div class="bg-white rounded-2xl border-2 ' + (hasMissing ? 'border-rose-400' : (isCompleted ? 'border-emerald-300' : 'border-slate-200')) + ' shadow-sm p-4 flex flex-col justify-between gap-3">' +
            '<div class="space-y-2.5">' +
              '<div class="flex flex-wrap items-center justify-between gap-2">' +
                '<div class="flex flex-wrap items-center gap-1.5">' +
                  '<span class="text-xs font-black text-[#0F2B5B]">' + escapeHtml(o.id) + '</span>' +
                  '<span class="px-2 py-0.5 rounded border text-[11px] font-black bg-sky-50 text-sky-800 border-sky-200">' + escapeHtml(o.orderSource || '網路單') + '</span>' +
                  '<span class="px-2 py-0.5 rounded border text-[11px] font-black ' + folderBadgeCls + '">' + escapeHtml(dynInfo.folderName) + '</span>' +
                  (o.kinmenNoWarranty?'<span class="text-xs font-black text-rose-700">金門・不保固</span>':'') +
                (isCancelled
                    ? '<span class="px-2 py-0.5 rounded text-[11px] font-black bg-slate-600 text-white">❌ 已取消 (' + escapeHtml(o.cancelledDate || '') + ')</span>'
                    : (isCompleted
                        ? '<span class="px-2 py-0.5 rounded text-[11px] font-black bg-emerald-600 text-white">✅ 已完工 (' + escapeHtml(o.completedDate || '') + ')・裝機人員 ' + escapeHtml(getCompletedInstallerName(o)) + '</span>' + formatWarrantyBadge(o)
                        : '<span class="px-2 py-0.5 rounded text-[11px] font-black bg-amber-100 text-amber-800">⏳ 待安裝</span>')) +
                '</div>' +
                (hasMissing
                  ? '<span class="px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-700 border border-rose-300">⚠️ 缺配件 (' + missingList.length + '項)</span>'
                  : '<span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">配件齊全</span>') +
              '</div>' +

              '<div class="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-2">' +
                '<div>' +
                  '<span class="text-lg font-black text-slate-900 mr-2">' + escapeHtml(o.customerName) + '</span>' +
                  '<a href="tel:' + dialTW(o.phone) + '" class="text-sm font-bold text-blue-600 underline">' + escapeHtml(o.phone) + '</a>' +
                '</div>' +
                '<div class="text-lg font-black text-[#0F2B5B]">NT$ ' + Number(o.total || 0).toLocaleString() + '</div>' +
              '</div>' +
              adminExtras(o)+
              '<div class="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-700">' +
                '<span>📍 ' + escapeHtml(o.address) + '</span>' +
                '<a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.address) + '" target="_blank" rel="noopener" class="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-black shrink-0 hover:bg-blue-100">導航</a>' +
              '</div>' +

              (o.missingResolvedInfo ? '<div class="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">📦 補寄核銷紀錄：' + escapeHtml(o.missingResolvedInfo) + '</div>' : '') +

              '<details data-order="'+escapeHtml(o.id)+'" data-missing="'+escapeHtml(missingList.join('|'))+'" class="bg-slate-50 rounded-xl p-2.5 border border-slate-200" ' + (hasMissing ? 'open' : '') + '>' +
                '<summary class="text-xs font-black text-slate-700 cursor-pointer select-none">📦 缺件登記 / 配件核對</summary>' +
                '<div class="check-items flex flex-wrap gap-1.5 mt-2"></div>' +
                (hasMissing
                  ? '<div class="mt-2.5 pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">' +
                      '<div class="flex items-center gap-1.5">' +
                        '<label class="text-[11px] font-black text-slate-600 whitespace-nowrap">代墊金額 NT$</label>' +
                        '<input id="adv-pay-' + safeDomId + '" type="number" min="0" step="1" aria-label="本次新增代墊" value="0" class="w-24 px-2 py-1 rounded-lg border border-slate-300 text-xs font-black bg-white" />' +
                        '<span class="text-[11px] font-bold text-slate-500">處理人：' + escapeHtml(currentUser ? currentUser.name : '管理員') + '</span>' +
                      '</div>' +
                      '<button type="button" onclick="resolveMissingAccessories(\'' + escJs(o.id) + '\')" class="px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white">✅ 缺配件補寄完成（一鍵核銷）</button>' +
                    '</div>'
                  : '') +
              '</details>' +
            '</div>' +

            '<div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">' +
              '<div class="flex flex-wrap gap-1.5">' +
                '<button type="button" onclick="openOrderPreviewModal(\'' + escJs(o.id) + '\')" class="px-3 py-1.5 rounded-xl text-xs font-black bg-slate-100 hover:bg-slate-200 text-slate-800">預覽出貨單</button>' +
                '<button type="button" onclick="exportOrderAsImage(\'' + escJs(o.id) + '\')" class="px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white">🖼️ 匯出照片</button>' +
                '<button type="button" onclick="openEditOrderModal(\'' + escJs(o.id) + '\')" class="px-3 py-1.5 rounded-xl text-xs font-black bg-blue-50 hover:bg-blue-100 text-[#0F2B5B]">更改客人資料</button>' +
                (!isCompleted && !isCancelled ? '<button type="button" onclick="completeOrderById(\'' + escJs(o.id) + '\')" class="px-3 py-1.5 rounded-xl text-xs font-black bg-[#0F2B5B] hover:opacity-90 text-[#FFC800]">✅ 完成訂單</button>' : '') +
                (isCompleted ? '<button type="button" onclick="revertCompletedOrder(\'' + escJs(o.id) + '\')" class="px-3 py-1.5 rounded-xl text-xs font-black bg-amber-100 hover:bg-amber-200 text-amber-900">↩️ 退回待安裝</button>' : '') +
              '</div>' +
              '<div class="flex items-center gap-1">' +
                (!isCancelled
                  ? '<button type="button" onclick="cancelOrderById(\'' + escJs(o.id) + '\')" class="px-2.5 py-1.5 rounded-xl text-xs font-black text-slate-600 hover:bg-slate-100">取消</button>'
                  : '<button type="button" onclick="restoreCancelledOrder(\'' + escJs(o.id) + '\')" class="px-2.5 py-1.5 rounded-xl text-xs font-black text-emerald-700 hover:bg-emerald-50">恢復待安裝</button>') +
                '<button type="button" onclick="archiveOrder(\'' + escJs(o.id) + '\')" class="px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50">封存</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      });
      const oldCards=new Map([...grid.children].map(el=>[el.dataset.card,el]));
      const nodes=cards.map((html,i)=>{
        const row=filtered[(pageNo-1)*36+i],old=oldCards.get(row.id);
        if(old?.cardHTML===html)return old;
        const tmp=document.createElement('template');tmp.innerHTML=html;
        const card=tmp.content.firstElementChild;card.dataset.card=row.id;card.cardHTML=html;
        if(old?.querySelector('details[data-missing]')?.open){const dm=card.querySelector('details[data-missing]');if(dm)dm.open=true;}
        if(old?.querySelector('details[data-audit]')?.open){const da=card.querySelector('details[data-audit]');if(da)da.open=true;}
        const prev=old?.querySelector('[id^="adv-pay-"]'),next=card.querySelector('[id^="adv-pay-"]');
        if(prev&&next)next.value=prev.value;
        return card;
      });
      for(const el of [...grid.children])if(!nodes.includes(el))el.remove();
      nodes.forEach((el,i)=>{
        if(grid.children[i]!==el)grid.insertBefore(el,grid.children[i]||null);
        const dm=el.querySelector('details[data-missing]');if(dm?.open)loadChecklist(dm);
        const da=el.querySelector('details[data-audit]');if(da?.open)showChanges(da);
      });
    }
    let historyScope=null;
    function changePage(n){pageNo+=n;renderOrdersGrid();byId('orders-pages').scrollIntoView({block:'center'})}
    function loadChecklist(d){
      const o=recordMap.get(d.dataset.order),box=d.querySelector('.check-items');
      if(!o||!d.open||!box)return;
      const missingList=o.missingAccessories||[];
      const missingKey=missingList.join('|');
      if(box.children.length&&box.dataset.missing===missingKey)return;
      box.dataset.missing=missingKey;
        const checklistItems = [...getAllKnownStdAccessories(o), ...(Array.isArray(o.addons) ? o.addons : [])];
        const checklistHtml = checklistItems.map(acc => {
          const isMissing = missingList.includes(acc);
          return '<label class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs font-bold cursor-pointer select-none ' +
            (isMissing ? 'bg-rose-100 border-rose-400 text-rose-800' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100') + '">' +
            '<input type="checkbox" ' + (isMissing ? 'checked' : '') + ' onchange="toggleMissingAccessory(\'' + escJs(o.id) + '\', \'' + escJs(acc) + '\')" class="accent-rose-600" />' +
            '<span>' + escapeHtml(acc) + (isMissing ? ' (缺)' : '') + '</span>' +
          '</label>';
        }).join('');
      box.innerHTML=checklistHtml;
    }
    byId('orders-grid').addEventListener('toggle',e=>{if(e.target.matches('details[data-missing]'))loadChecklist(e.target)},true);

    async function toggleMissingAccessory(orderId, accName) {
      const o = draftOf(orderId);
      if (!o) return;
      if (!Array.isArray(o.missingAccessories)) o.missingAccessories = [];
      const idx = o.missingAccessories.indexOf(accName);
      if (idx === -1) o.missingAccessories.push(accName);
      else o.missingAccessories.splice(idx, 1);

      if(!await persistOrdersAndSync(o,undefined,false,isAdmin()?'':'tech_edited_order'))return;
      refreshAllViews();
      if (!isAdmin()) queueDelivery(o, 'tech_edited_order');
      showToast('已更新缺件登記並同步至資料庫');
    }

    async function resolveMissingAccessories(orderId) {
      const o = draftOf(orderId);
      if (!o) return;
      const safeDomId = o.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      const advInput = document.getElementById('adv-pay-' + safeDomId);
      const advAmt=Number(advInput?.value||0);
      if(!Number.isSafeInteger(advAmt)||advAmt<0||advInput?.validity.badInput)return showAlertModal('金額有誤','代墊金額須為非負整數。');
      const { y, m, d } = getTodayParts();
      const handler = currentUser ? currentUser.name : '管理員';
      const resolvedItems = (o.missingAccessories || []).join('、');
      o.missingAccessories = [];
      const prior=Number(o.missingAdvanceAmount??0);
      if(!resolvedItems||!Number.isSafeInteger(prior+advAmt)||prior<0)return showToast('請重新核對缺件和前次代墊');
      const ledger=advanceEntries(o);
      if(ledger.reduce((n,x)=>n+x.amount,0)!==prior)return showToast('歷次代墊合計不符，請先核對');
      ledger.push({day:y+'-'+m+'-'+d,handler,items:resolvedItems,amount:advAmt});
      o.advanceLedger=ledger;
      o.advanceMonths=[...new Set(ledger.map(x=>x.day.slice(0,7)))];
      o.missingAdvanceAmount = prior+advAmt;
      o.missingResolvedBy = handler;
      o.missingResolvedDate = y + '-' + m + '-' + d;
      o.missingResolvedInfo = (o.missingResolvedInfo ? o.missingResolvedInfo+' ｜ ' : prior?'前期代墊 NT$ '+prior+' ｜ ':'') + y + '/' + m + '/' + d + ' 已由【' + handler + '】補寄完成（' + resolvedItems + '）' +
        (advAmt > 0 ? '｜代墊金額：NT$ ' + advAmt.toLocaleString() : '');
      if(!await persistOrdersAndSync(o))return;
      refreshAllViews();
      showToast('✅ 已標記缺配件補寄完成' + (advAmt > 0 ? '（代墊 $' + advAmt.toLocaleString() + '）' : '') + '！');
    }

    function cancelOrderById(orderId) {
      const target = orders.find(x => x.id === orderId);
      if (!target) return;
      if(!Ops.can('cancel'))return showToast('無取消權限');
      openConfirmModal('❌ 確認取消訂單', '確定要取消「' + (target.customerName || '顧客') + '（' + orderId + '）」的訂單嗎？', '確認取消訂單', 'bg-slate-700 text-white hover:bg-slate-800', async () => {
        const o = draftOf(orderId);
        if (!o) return;
        transitionOrder(o,'cancelled');

        if(!await persistOrdersAndSync(o))return;
        historyScope = null;
        refreshAllViews();
        showToast('❌ 已取消訂單 ' + orderId);
      });
    }

    function restoreCancelledOrder(orderId) {
      const target = orders.find(x => x.id === orderId);
      if (!target) return;
      openConfirmModal('↩️ 恢復待安裝', '確定將已取消的「' + (target.customerName || '顧客') + '（' + orderId + '）」恢復為待安裝嗎？', '確認恢復', 'bg-emerald-600 text-white hover:bg-emerald-700', async () => {
        const o = draftOf(orderId);
        if (!o) return;
        transitionOrder(o,'pending');
        if(!await persistOrdersAndSync(o))return;
        historyScope = null;
        refreshAllViews();
        showToast('↩️ 已恢復為待安裝訂單：' + orderId);
      });
    }

    function completeOrderById(orderId) {
      const target = orders.find(x => x.id === orderId);
      if (!target || target.status !== 'pending') return;
      openConfirmModal('✅ 確認完成訂單', '確定將「' + (target.customerName || '顧客') + '（' + orderId + '）」標記為已完成訂單嗎？', '確認完成', 'bg-emerald-600 text-white hover:bg-emerald-700', async () => {
        const o = draftOf(orderId);
        if (!o) return;
        transitionOrder(o, 'completed');
        if (!await persistOrdersAndSync(o)) return;
        historyScope = null;
        refreshAllViews();
        showToast('✅ 已完成訂單：' + orderId);
      });
    }

    function revertCompletedOrder(orderId) {
      const target = orders.find(x => x.id === orderId);
      if (!target) return;
      openConfirmModal('↩️ 退回待安裝', '確定將「' + (target.customerName || '顧客') + '（' + orderId + '）」退回「全部訂單（待安裝）」嗎？', '確認退回', 'bg-amber-500 text-[#0F2B5B] hover:bg-amber-400', async () => {
        const o = draftOf(orderId);
        if (!o) return;
        transitionOrder(o,'pending');
        if(!await persistOrdersAndSync(o))return;
        historyScope = null;
        refreshAllViews();
        showToast('↩️ 已將訂單 ' + orderId + ' 退回「待安裝」');
      });
    }

    // ===== edit.js =====
    // ==================== 更改客人資料與全規格訂單編輯 Modal ====================
    function openEditOrderModal(orderId, rowObj = null) {
      if (!isAdmin() && (currentUser?.role !== 'tech'||currentUser.techLevel!=='master'||!Ops.can('edit'))) return;
      const o = rowObj || orders.find(x => x.id === orderId) || (Array.isArray(ajieHistory?.rows) ? ajieHistory.rows.find(x => x.id === orderId) : null);
      if (!o) return;
      editingOrderId = o.id;
      const viewCatalog=orderCatalog(o);
      adminOriginal=o;

      const modelOpts = viewCatalog.models.map(m => '<option value="' + escapeHtml(m.name) + '" ' + (o.model === m.name ? 'selected' : '') + '>' + escapeHtml(m.name) + ' ($' + m.price.toLocaleString() + ')</option>').join('');
      const colorOpts = viewCatalog.colors.map(c => '<option value="' + escapeHtml(c.name) + '" ' + (o.color === c.name ? 'selected' : '') + '>' + escapeHtml(c.name) + '</option>').join('');
      const styleOpts = viewCatalog.styles.map(s => '<option value="' + escapeHtml(s.name) + '" ' + (o.style === s.name ? 'selected' : '') + '>' + escapeHtml(s.name) + ' (+$' + s.price.toLocaleString() + ')</option>').join('');
      const legOpts = viewCatalog.legs.map(l => '<option value="' + escapeHtml(l.name) + '" ' + (o.leg === l.name ? 'selected' : '') + '>' + escapeHtml(l.name) + ' (+$' + l.price.toLocaleString() + ')</option>').join('');
      const curChair = normalizeChairName(o.chairModel);
      const chairOpts = '<option value="" ' + (!curChair ? 'selected' : '') + '>不選</option>' + viewCatalog.chairs.map(ch => '<option value="' + escapeHtml(ch.name) + '" ' + (curChair === ch.name ? 'selected' : '') + '>' + escapeHtml(ch.name) + ' (+$' + ch.price.toLocaleString() + ')</option>').join('');

      const activeStdAcc = Array.isArray(o.stdAccessories) ? o.stdAccessories : stdAccessoriesList;
      const stdAccCheckboxes = getAllKnownStdAccessories(o).map(acc => {
        const chk = activeStdAcc.includes(acc) ? 'checked' : '';
        return '<label class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border bg-emerald-50/60 border-emerald-200 text-xs font-bold cursor-pointer"><input type="checkbox" name="ed-std-acc" value="' + escapeHtml(acc) + '" ' + chk + ' class="accent-emerald-600" /><span>' + escapeHtml(acc) + '</span></label>';
      }).join('');

      const addonsCheckboxes = viewCatalog.addons.map(ad => {
        const qty = getAddonQty(ad.name, o.addons, o.addonQuantities);
        if (isCountableAddon(ad.name)) {
          return '<div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-slate-50 text-xs font-bold"><span>' + escapeHtml(ad.name) + ' (+$' + ad.price.toLocaleString() + ')</span><input type="number" min="0" max="20" name="ed-addon-qty" data-addon-name="' + escapeHtml(ad.name) + '" value="' + qty + '" oninput="handleEditAddonsChange()" class="w-14 px-1.5 py-0.5 rounded border border-slate-400 text-center font-black bg-white" /></div>';
        }
        const chk = qty > 0 ? 'checked' : '';
        return '<label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-slate-50 text-xs font-bold cursor-pointer"><input type="checkbox" name="ed-addon" value="' + escapeHtml(ad.name) + '" ' + chk + ' onchange="handleEditAddonsChange()" /><span>' + escapeHtml(ad.name) + ' (+$' + ad.price.toLocaleString() + ')</span></label>';
      }).join('');

      const missingList = Array.isArray(o.missingAccessories) ? o.missingAccessories : [];
      const missingCandidates = [...new Set([...getAllKnownStdAccessories(o), ...(Array.isArray(o.addons) ? o.addons : []), ...missingList])].filter(Boolean);
      const missingCheckboxes = missingCandidates.map(acc => {
        const isMiss = missingList.includes(acc);
        return '<label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ' + (isMiss ? 'bg-rose-100 border-rose-400 text-rose-800' : 'bg-white border-slate-200 text-slate-700') + '"><input type="checkbox" name="ed-missing-acc" value="' + escapeHtml(acc) + '" ' + (isMiss ? 'checked' : '') + ' class="accent-rose-600" /><span>' + escapeHtml(acc) + (isMiss ? ' (缺件)' : '') + '</span></label>';
      }).join('');

      const slotsCheckboxes = ['早', '中', '晚'].map(sl => {
        const chk = Array.isArray(o.timeSlots) && o.timeSlots.includes(sl) ? 'checked' : '';
        return '<label class="inline-flex items-center gap-1 px-2 py-1 rounded border bg-white text-xs font-bold cursor-pointer"><input type="checkbox" name="ed-slot" value="' + sl + '" ' + chk + ' /><span>' + sl + '</span></label>';
      }).join('');

      const payOpts = ['現金', '銀行轉帳', '刷卡', '分期'].map(p => '<option value="' + p + '" ' + (o.payment === p ? 'selected' : '') + '>' + p + '</option>').join('');
      const shipOpts = availableShippingFees(Number(o.shippingFee||0)).map(v => '<option value="' + v + '" ' + (Number(o.shippingFee || 0) === v ? 'selected' : '') + '>' + (v === 0 ? '免運費 (+$0)' : '+' + v + '元') + '</option>').join('');

      document.getElementById('edit-order-body').innerHTML =
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          '<div><label class="block text-xs font-black mb-1">顧客姓名</label><input id="ed-name" value="' + escapeHtml(o.customerName) + '" class="w-full px-3 py-2 rounded-xl border font-bold" /></div>' +
          '<div><label class="block text-xs font-black mb-1">訂單來源</label><select id="ed-order-source" class="w-full px-3 py-2 rounded-xl border font-bold">' +
            ['網路單', '門市單', '電話單', 'LINE單', '介紹單'].map(src => '<option value="' + src + '" ' + ((o.orderSource || '網路單') === src ? 'selected' : '') + '>' + src + '</option>').join('') +
          '</select></div>' +
          '<div><label class="block text-xs font-black mb-1">顧客電話</label><input id="ed-phone" value="' + escapeHtml(o.phone) + '" class="w-full px-3 py-2 rounded-xl border font-bold" /></div>' +
          '<div class="sm:col-span-2">' +
            '<label class="block text-xs font-black mb-1">安裝地址（修改後即時重判分區與師傅）</label>' +
            '<input id="ed-address" value="' + escapeHtml(o.address) + '" onchange="renderEditModalTileSlots()" oninput="updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold" />' +
            '<div id="ed-address-hint" class="text-xs font-black text-[#0F2B5B] mt-1"></div>' +
          '</div>' +
          '<div><label class="block text-xs font-black mb-1">建單日期</label><input id="ed-order-date" type="date" value="' + escapeHtml(o.date || '') + '" class="w-full px-3 py-2 rounded-xl border font-bold" /></div>' +
          '<div><label class="block text-xs font-black mb-1">訂單狀態</label><select id="ed-status" class="w-full px-3 py-2 rounded-xl border font-bold">'+['pending','completed','cancelled'].map(key=>{const lockDone=!isAdmin()&&o.status==='pending'&&key==='completed';return '<option value="'+key+'" '+(o.status===key?'selected':'')+(lockDone?' disabled':'')+'>'+statusLabels[key]+(lockDone?'（請用拍照完成安裝）':'')+'</option>'}).join('')+'</select></div>' +
          '<label class="sm:col-span-2 p-3 rounded-lg bg-amber-50 text-sm font-bold"><input id="ed-reprice" type="checkbox" onchange="updateEditModalPreview()"> 依現價重算　<span class="text-xs">只改聯絡資料保留成交價。變更商品規格時會用現價試算。</span></label>' +
          '<div><label class="block text-xs font-black mb-1">機型</label><select id="ed-model" onchange="updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold">' + modelOpts + '</select></div>' +
          '<div><label class="block text-xs font-black mb-1">主機顏色</label><select id="ed-color" onchange="updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold">' + colorOpts + '</select></div>' +
          '<div><label class="block text-xs font-black mb-1">款式</label><select id="ed-style" onchange="updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold">' + styleOpts + '</select></div>' +
          '<div><label class="block text-xs font-black mb-1">桌腳形式</label><select id="ed-leg" onchange="updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold">' + legOpts + '</select></div>' +
          '<div><label class="block text-xs font-black mb-1">麻將椅</label><select id="ed-chair" onchange="updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold">' + chairOpts + '</select></div>' +
          '<div><label class="block text-xs font-black mb-1">負責師傅</label><select id="ed-tech" onchange="renderEditModalTileSlots();updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold"><option value="auto">依地址自動判定</option><option value="ajie" ' + (o.techKey === 'ajie' ? 'selected' : '') + '>阿杰（北區/南區）</option><option value="aqi" ' + (o.techKey === 'aqi' ? 'selected' : '') + '>阿齊（中／宜／指定分區）</option><option value="boss" ' + (o.techKey === 'boss' ? 'selected' : '') + '>老闆</option></select></div>' +
          '<div class="sm:col-span-2"><label class="block text-xs font-black mb-1">麻將顏色選擇（隨麻將加購數量自動增減・缺貨色已鎖定）</label><div id="ed-tiles-container" class="grid grid-cols-1 sm:grid-cols-2 gap-2"></div></div>' +
          '<div class="sm:col-span-2"><label class="block text-xs font-black mb-1">附贈配件（可勾選更改）</label><div class="flex flex-wrap gap-1.5">' + stdAccCheckboxes + '</div></div>' +
          '<div class="sm:col-span-2"><label class="block text-xs font-black mb-1">加購配件（勾選）</label><div class="flex flex-wrap gap-1.5">' + addonsCheckboxes + '</div></div>' +
          '<div class="sm:col-span-2 p-3.5 rounded-xl bg-rose-50/80 border-2 border-rose-300 space-y-2">' +
            '<div class="text-xs font-black text-rose-800">⚠️ 缺件登記（勾選缺少的配件，管理員將安排補寄）：</div>' +
            '<div class="flex flex-wrap gap-1.5">' + missingCheckboxes + '</div>' +
          '</div>' +
          '<div class="sm:col-span-2 p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">' +
            '<label class="inline-flex items-center gap-2 text-xs font-black text-[#0F2B5B] cursor-pointer"><input id="ed-spec-time" type="checkbox" ' + (o.isSpecificTime ? 'checked' : '') + ' /><span>指定裝機時間</span></label>' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<input id="ed-install-date" type="date" value="' + escapeHtml(o.installDate || '') + '" class="px-2.5 py-1.5 rounded-lg border text-xs font-bold bg-white" />' +
              slotsCheckboxes +
              '<input id="ed-install-time" type="time" value="' + escapeHtml(o.installTime || '') + '" class="px-2 py-1 rounded-lg border text-xs font-bold bg-white" />' +
              '<span>~</span>' +
              '<input id="ed-install-end-time" type="time" value="' + escapeHtml(o.installEndTime || '') + '" class="px-2 py-1 rounded-lg border text-xs font-bold bg-white" />' +
            '</div>' +
          '</div>' +
          '<div><label class="block text-xs font-black mb-1">運費設定</label><select id="ed-ship" onchange="updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold">' + shipOpts + '</select></div>' +
          '<div><label class="block text-xs font-black mb-1">樓層費（NT$）</label><input id="ed-floor" type="number" min="0" step="1" value="' + Number(o.floorFee || 0) + '" oninput="clearFloorLabel(this);updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold" /></div>' +
          '<label>出貨單樓層文字<input id="ed-label" maxlength="60" class="w-full p-2 border rounded-xl" value="'+escapeHtml(o.floorAddressSuffix||'')+'" placeholder="3樓/無電梯"></label>' +
          '<div><label class="block text-xs font-black mb-1">♻️ 舊機回收</label><select id="ed-old-machine-recycle" class="w-full px-3 py-2 rounded-xl border font-bold"><option value="無" ' + (o.oldMachineRecycle !== '有' ? 'selected' : '') + '>無</option><option value="有" ' + (o.oldMachineRecycle === '有' ? 'selected' : '') + '>有</option></select></div>' +
          '<div><label class="block text-xs font-black mb-1">付款方式</label><select id="ed-pay" onchange="updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold">' + payOpts + '</select></div>' +
          '<div><label class="block text-xs font-black mb-1">折扣金額（NT$）</label><input id="ed-disc" type="number" min="0" step="1" value="' + Number(o.discountAmount || 0) + '" oninput="updateEditModalPreview()" class="w-full px-3 py-2 rounded-xl border font-bold" /></div>' +
          '<div class="sm:col-span-2"><label class="block text-xs font-black mb-1">折扣說明</label><input id="ed-disc-reason" value="' + escapeHtml(o.discountReason || '') + '" placeholder="折扣說明（選填）" class="w-full px-3 py-2 rounded-xl border font-bold" /></div>' +
          '<div class="sm:col-span-2"><label class="block text-xs font-black mb-1">特殊備註</label><textarea id="ed-notes" rows="2" class="w-full px-3 py-2 rounded-xl border font-bold">' + escapeHtml(o.notes || '') + '</textarea></div>' +
          '<div class="sm:col-span-2 p-3 rounded-xl bg-slate-900 text-white space-y-1">' +
            '<div class="flex items-center justify-between"><span class="text-xs font-bold text-slate-300">修改後即時總額與算式明細：</span><span id="ed-live-total" class="text-xl font-black text-[#FFC800]">NT$ 0</span></div>' +
            '<div id="ed-live-formula" class="text-xs font-bold text-emerald-300 break-all"></div>' +
          '</div>' +
        '</div>';

      window.__editModalTiles = [...getOrderTilesArray(o)];
      byId('ed-ship').dataset.area=resolveShipping(o.address).area;
      if(deliveryRoute(o.address,o).forced)byId('ed-tech').value='auto';
      renderEditModalTileSlots();
      updateEditModalPreview();
      const m = document.getElementById('edit-order-modal');
      m.classList.remove('hidden'); m.classList.add('flex');
    }

    function readEditModalAddons() {
      const selAddons = [];
      const qtyMap = {};
      document.querySelectorAll('input[name="ed-addon"]:checked').forEach(el => { selAddons.push(el.value); qtyMap[el.value] = 1; });
      document.querySelectorAll('input[name="ed-addon-qty"]').forEach(el => {
        const name = el.dataset.addonName;
      const q=Math.max(0,Math.min(20,Math.floor(Number(el.value||0))));
        if (q > 0) { selAddons.push(name); qtyMap[name] = q; }
      });
      return { selAddons, qtyMap };
    }

    function editDeliveryRoute() {
      const fields={model:byId('ed-model').value,style:byId('ed-style').value,
        leg:byId('ed-leg').value,addons:readEditModalAddons().selAddons};
      return deliveryRoute(byId('ed-address').value,fields,byId('ed-tech').value);
    }
    function refreshEditShipping() {
      const address=byId('ed-address').value;
      const rate=resolveShipping(address);
      const select=byId('ed-ship');
      select.disabled=rate.info.city==='金門';
      if(!rate.area)return;
      if(rate.area!==select.dataset.area || select.disabled) {
        const originalArea=resolveShipping(adminOriginal.address).area;
        const value=rate.area===originalArea&&!select.disabled ? Number(adminOriginal.shippingFee||0) : rate.fee;
        if(value===null) {
          if(![...select.options].some(o=>o.value===''))select.add(new Option('請確認運費',''));
          select.value='';
        } else {
          if(![...select.options].some(o=>o.value===String(value)))select.add(new Option(value+'元',String(value)));
          select.value=String(value);
        }
        select.dataset.area=rate.area;
      }
    }

    function renderEditModalTileSlots() {
      const container = document.getElementById('ed-tiles-container');
      if (!container) return;
      const { selAddons, qtyMap } = readEditModalAddons();
      const needed = getTotalTileSlots(selAddons, qtyMap);

      const existingSelects = container.querySelectorAll('select[name="ed-tile-slot"]');
      if (existingSelects.length > 0) window.__editModalTiles = Array.from(existingSelects).map(s => s.value);
      if (!Array.isArray(window.__editModalTiles)) window.__editModalTiles = [];
      while (window.__editModalTiles.length < needed) window.__editModalTiles.push('');
      if (window.__editModalTiles.length > needed) window.__editModalTiles = window.__editModalTiles.slice(0, needed);

      const activeTechKey = editDeliveryRoute().techKey;
      const activeTiles = techTilesMap[activeTechKey] || DEFAULT_TILES_23;

      container.innerHTML = window.__editModalTiles.map((curVal, idx) => {
        const opts = '<option value="">-- 未選擇 --</option>' + activeTiles.map(t => {
          const val = t.num + '號 ' + t.name;
          const isCur = curVal === val;
          const dis = (!t.inStock && !isCur) ? ' disabled' : '';
          return '<option value="' + escapeHtml(val) + '"' + (isCur ? ' selected' : '') + dis + '>' + escapeHtml(t.num + '. ' + t.name + (t.inStock ? '' : '（缺貨・已鎖定）')) + '</option>';
        }).join('');
        return '<div><label class="block text-[11px] font-black text-slate-600 mb-1">第 ' + (idx + 1) + ' 副顏色' + (idx >= 2 ? '（加購）' : '') + '</label><select name="ed-tile-slot" class="w-full px-3 py-2 rounded-xl border font-bold bg-white">' + opts + '</select></div>';
      }).join('');
    }

    function handleEditAddonsChange() { renderEditModalTileSlots(); updateEditModalPreview(); }

    function computeEditModalTotals() {
      const selModel = document.getElementById('ed-model').value;
      const selColor = document.getElementById('ed-color').value;
      const selStyle = document.getElementById('ed-style').value;
      const selLeg = document.getElementById('ed-leg').value;
      const selChair = document.getElementById('ed-chair').value;
      const { selAddons, qtyMap } = readEditModalAddons();
      const selShip = Number(document.getElementById('ed-ship').value || 0);
      const selFloor = Number(document.getElementById('ed-floor').value || 0);
      const selPay = document.getElementById('ed-pay').value;
      const selDisc = Number(document.getElementById('ed-disc').value || 0);

      const input={model:selModel,color:selColor,style:selStyle,leg:selLeg,chairModel:selChair,addons:selAddons,addonQuantities:qtyMap,shippingFee:selShip,floorFee:selFloor,payment:selPay,discountAmount:selDisc};
      const pricing=calculateOrderTotal(input,adminOriginal,byId('ed-reprice').checked);
      return {selModel,selColor,selStyle,selLeg,selChair,selAddons,qtyMap,selShip,selFloor,selPay,selDisc,comboRes:pricing.comboRes,newTotal:pricing.grandTotal,formulaStr:pricing.formulaStr,pricing};
    }

    function updateEditModalPreview() {
      const hintEl = document.getElementById('ed-address-hint');
      if (hintEl) {
        const info=editDeliveryRoute();
        byId('ed-tech').disabled=info.forced;
        if(info.forced)byId('ed-tech').value='auto';
        refreshEditShipping();
        if(hintEl.dataset.key!==info.techKey){hintEl.dataset.key=info.techKey;renderEditModalTileSlots();}
        if (info.isUnsupported) hintEl.innerHTML = '<span class="text-rose-600">🚫 無服務地區（' + escapeHtml(info.unsupportedName) + '）</span>';
        else hintEl.textContent = '📍 判定分區：' + info.regionLabel + ' → 師傅：' + info.assignedTech + '（' + info.subRegion + '） '+info.reason;
      }
      let res;
      try {res=computeEditModalTotals()}catch(err){byId('ed-live-total').textContent='請核對';byId('ed-live-formula').textContent=err.message;return}
      const totalEl = document.getElementById('ed-live-total');
      const formEl = document.getElementById('ed-live-formula');
      if (totalEl) totalEl.textContent = 'NT$ ' + res.newTotal.toLocaleString();
      if (formEl) formEl.textContent = res.formulaStr;
    }

    async function saveEditedOrder() {
      if ((!isAdmin() && (currentUser?.role !== 'tech'||currentUser.techLevel!=='master'||!Ops.can('edit'))) || !editingOrderId) return;
      if(!adminOriginal)return showAlertModal('無法編輯','訂單已移出清單，請重新查詢。');

      const updatedAddr = document.getElementById('ed-address').value.trim();
      const autoRegion=editDeliveryRoute();
      refreshEditShipping();
      if(byId('ed-ship').value==='')return showAlertModal('請確認運費','請選擇此單的客戶運費。');
      if (autoRegion.isUnsupported) { showAlertModal('無服務地區提醒', '地址包含「' + autoRegion.unsupportedName + '」，無提供金門以外離島、花蓮、台東服務！'); return; }

      const {techKey:finalTechKey,assignedTech:finalTechName,subRegion:finalSubRegion}=autoRegion;
      if(adminOriginal.status==='completed' && byId('ed-status').value==='completed'
        && !!adminOriginal.kinmenNoWarranty!==autoRegion.kinmen) {
        return showAlertModal('請核對完工保固','跨金門與本島改址會改變保固，請先轉回待安裝再確認完工。');
      }

      let res;
      try{checkFields('edit-order-body');res=computeEditModalTotals()}catch(e){showFailure(e,'請核對修改');return}
      const selStdAcc = Array.from(document.querySelectorAll('input[name="ed-std-acc"]:checked')).map(el => el.value);
      const selMissing = Array.from(document.querySelectorAll('input[name="ed-missing-acc"]:checked')).map(el => el.value);
      const selSlots = Array.from(document.querySelectorAll('input[name="ed-slot"]:checked')).map(el => el.value);
      const newOrderDate = document.getElementById('ed-order-date').value;
      const dParts = newOrderDate.split('-');
      const edInstallDate = document.getElementById('ed-install-date').value;
      const edSpecTime = document.getElementById('ed-spec-time').checked;
      const folderInfo = dParts.length === 3 ? classifyOrderMonth(dParts[0], dParts[1], edInstallDate, edSpecTime) : { folderType: adminOriginal.folderType, folderName: adminOriginal.folderName };
      const newStatus = document.getElementById('ed-status').value;

      const oldId = adminOriginal.id;
      let newId=oldId; // 改建單日期時保留維修及修改紀錄的關聯。

      const editDraft = {
        ...adminOriginal,
        id: newId,
        date: newOrderDate,
        dateY: dParts[0] || adminOriginal.dateY,
        dateM: dParts[1] || adminOriginal.dateM,
        dateD: dParts[2] || adminOriginal.dateD,
        folderType: folderInfo.folderType,
        folderName: folderInfo.folderName,

        orderSource: document.getElementById('ed-order-source')?.value || adminOriginal.orderSource || '網路單',
        customerName: document.getElementById('ed-name').value.trim(),
        phone: document.getElementById('ed-phone').value.trim(),
        address: updatedAddr,
        regionLabel: autoRegion.regionLabel,kinmenNoWarranty:autoRegion.kinmen,
        subRegion: finalSubRegion,
        assignedTech: finalTechName,
        techKey: finalTechKey,
        model: res.selModel,
        color: res.selColor,
        style: res.selStyle,
        leg: res.selLeg,
        chairModel: res.selChair,
        oldMachineRecycle: document.getElementById('ed-old-machine-recycle')?.value === '有' ? '有' : '無',
        tiles: Array.from(document.querySelectorAll('select[name="ed-tile-slot"]')).map(s => s.value),
        tile1: document.querySelectorAll('select[name="ed-tile-slot"]')[0]?.value || '',
        tile2: document.querySelectorAll('select[name="ed-tile-slot"]')[1]?.value || '',
        stdAccessories: selStdAcc,
        missingAccessories: selMissing,
        addons: res.selAddons,
        addonQuantities: { ...res.qtyMap },
        appliedCombos: res.comboRes.appliedNames,
        comboDiscount: res.comboRes.totalDiscount,
        isSpecificTime: document.getElementById('ed-spec-time').checked,
        installDate: document.getElementById('ed-install-date').value,
        timeSlots: selSlots,
        installTime: document.getElementById('ed-install-time').value,
        installEndTime: document.getElementById('ed-install-end-time').value,
        shippingFee: res.selShip,
        floorFee: res.selFloor,
        floorAddressSuffix:(res.selFloor===0 && adminOriginal.floorFee>0 && byId('ed-label').value===adminOriginal.floorAddressSuffix?'':byId('ed-label').value.trim()).replace(/^[（(](.*)[）)]$/,'$1'),
        payment: res.selPay,

        discountAmount: res.selDisc,
        discountReason: document.getElementById('ed-disc-reason').value.trim(),
        ...res.pricing.stored,

        notes: document.getElementById('ed-notes').value.trim()
      };

      if (!isAdmin() && adminOriginal.status === 'pending' && newStatus === 'completed') {
        showAlertModal('請使用拍照完成安裝', '待安裝訂單必須點卡片上的「拍照完成安裝」上傳現場照片才會結案，不能在修改視窗直接改成已完工。');
        return;
      }
      if(!isAdmin()&&editDraft.techKey!==adminOriginal.techKey)return showAlertModal('需門市確認跨線改單','地址或商品需要更換負責路線，請由門市確認後重新派工。');
      if(!isAdmin()&&adminOriginal.status==='completed'&&newStatus!==adminOriginal.status)return showAlertModal('已完工訂單','可更正訂單內容。如需重開或取消，請聯繫門市。');
      if(!isAdmin()&&newStatus!==adminOriginal.status&&!(newStatus==='cancelled'&&adminOriginal.status==='pending'&&Ops.can('cancel')))return showAlertModal('無法變更狀態','派工與完工請用工作卡片，其他狀態變更請由門市處理。');
      const oldAssignment=adminOriginal.dispatchedToTechId;
      if(newStatus==='pending'&&adminOriginal.dispatchedToTechId&&editDraft.techKey===adminOriginal.techKey){
        const timeChanged=!!editDraft.isSpecificTime!==!!adminOriginal.isSpecificTime||editDraft.isSpecificTime&&(['installDate','installTime','installEndTime'].some(k=>(editDraft[k]||'')!==(adminOriginal[k]||''))||sortedJSON(editDraft.timeSlots||[])!==sortedJSON(adminOriginal.timeSlots||[]));
        const subChanged=(editDraft.subRegion||'')!==(adminOriginal.subRegion||'');
        if(timeChanged||subChanged){
          const why=timeChanged&&subChanged?'指定時段與分區':subChanged?'配送分區':'指定時段';
          if(!isAdmin())return showAlertModal('需要重新派工','請主師傅先收回派工，再修改'+why+'，避免原排程與現場不符。');
          if(!confirm(why+'已變更，儲存後將解除原派工。請通知原師傅並重新派工。'))return;
          Object.assign(editDraft,{dispatchedToTechId:'',dispatchedToTechName:'',dispatchedByTechName:'',dispatchedDate:'',visitDate:'',visitTime:'',visitSlot:'',isTodayInstall:false,todayInstallDate:''});
        }
      }
      if(editDraft.techKey!==adminOriginal.techKey)Object.assign(editDraft,{dispatchedToTechId:'',dispatchedToTechName:'',dispatchedByTechName:'',dispatchedDate:'',visitDate:'',visitTime:'',visitSlot:'',isTodayInstall:false,todayInstallDate:''});
      transitionOrder(editDraft,newStatus);
      try{validateOrder(editDraft)}catch(e){showFailure(e,'請核對修改');return}
      if(!isAdmin()){
        const riskNotes=[];
        if(newStatus!==adminOriginal.status)riskNotes.push('• 訂單狀態將從「'+(statusLabels[adminOriginal.status]||adminOriginal.status)+'」改為「'+(statusLabels[newStatus]||newStatus)+'」');
        if(editDraft.techKey!==adminOriginal.techKey)riskNotes.push('• 負責師傅將變更為「'+(editDraft.assignedTech||editDraft.techKey)+'」（儲存後這張單會移出你的待辦清單）');
        if(riskNotes.length){
          const ok=await confirmDialogAsync('⚠️ 請再次確認這項重要變更',riskNotes.join('\n')+'\n\n確定不是誤觸，要直接儲存嗎？','確定儲存修改','bg-amber-500 text-[#0F2B5B]');
          if(!ok)return;
        }
      }
      if((specKey(adminOriginal)!==specKey(editDraft)||byId('ed-reprice').checked)&&!(await confirmPriceAsync(adminOriginal,editDraft)))return;
      if(!await persistOrdersAndSync(editDraft,adminOriginal,false,isAdmin()?'admin_edited_order':'tech_edited_order'))return;
      newId=editDraft.id;editingOrderId=null;adminOriginal=null;
      if(!isAdmin() && ajieHistory.ready){
        const hIdx = ajieHistory.rows.findIndex(x => x.id === newId);
        if(hIdx !== -1){
          const stillMine = editDraft.techKey === currentUser.techKey &&
            (currentUser.techLevel !== 'sub' || editDraft.dispatchedToTechId === currentUser.id);
          if(stillMine && editDraft.status === ajieHistory.status) ajieHistory.rows[hIdx] = clone(editDraft);
          else ajieHistory.rows.splice(hIdx, 1);
        }
        if(ajiePage === 'history') filterAjieHistory(ajieHistory.page);
      }
      refreshAllViews();
      queueDelivery(editDraft, isAdmin() ? 'admin_edited_order' : 'tech_edited_order');

      closeModal('edit-order-modal');
      if(oldAssignment&&!editDraft.dispatchedToTechId&&editDraft.status==='pending'){showAlertModal('需重新派工',newId+' 已解除原派工，請通知原師傅，並由新路線主師傅在未派工清單安排。');return}
      showToast('✅ 已更新訂單 ' + newId + ' 的完整資料' + (isAdmin() ? '與規格！' : '，請核對通知狀態'));
    }

