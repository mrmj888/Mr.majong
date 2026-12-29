    // ===== tech.js =====
    // ==================== 師傅專屬作業區 ====================
    function getMergedTechDirectory(){return authorizedUsersDirectory}
    function isOrderDispatchedToCurrentTech(o,user){return user?.role==='tech'&&o.status==='pending'&&o.dispatchedToTechId===user.id}

    function renderTechWorkspace() {
      if (!currentUser || currentUser.role !== 'tech') return;
      const myTechKey = currentUser.techKey || 'ajie';
      const isSubTech = currentUser.techLevel === 'sub';
      const stockSec = document.getElementById('tech-tiles-stock-section');
      if (stockSec) stockSec.classList.toggle('hidden', isSubTech);
      const myPending = isSubTech
        ? orders.filter(o => isOrderDispatchedToCurrentTech(o, currentUser))
        : orders.filter(o => o.status !== 'completed' && o.status !== 'cancelled' && o.techKey === myTechKey);
      document.getElementById('nav-tech-count').textContent = myPending.length;
      fieldRender();byId('aj-jobs-count').textContent = myPending.length;

      const southAlert = document.getElementById('tech-south-5-alert');
      if (!isSubTech && myTechKey === 'ajie') {
        const southOrders = myPending.filter(o => o.subRegion === '南區');
        if (southOrders.length >= 5) {
          southAlert.classList.remove('hidden');
          document.getElementById('tech-south-5-title').textContent = '🎉 通知阿杰：南部單已滿 ' + southOrders.length + ' 單，南部單可以裝機嘍！';
        } else southAlert.classList.add('hidden');
      } else southAlert.classList.add('hidden');

      const todayMs = new Date().setHours(0, 0, 0, 0);
      const tenDaysMs = 10 * 24 * 60 * 60 * 1000;
      const urgentCrossOrders = myPending.filter(o => {
        if (getDynamicFolderInfo(o).folderType !== 'cross') return false;
        const targetDateStr = o.installDate || o.date;
        if (!targetDateStr) return false;
        const targetMs = new Date(targetDateStr).setHours(0, 0, 0, 0);
        return (targetMs - todayMs) <= tenDaysMs;
      });

      const crossAlert = document.getElementById('tech-cross-10days-alert');
      if (!isSubTech && urgentCrossOrders.length > 0) {
        crossAlert.classList.remove('hidden');
        document.getElementById('tech-cross-10days-list').innerHTML = urgentCrossOrders.map(o =>
          '<div>• 【' + escapeHtml(o.subRegion || '') + '】' + escapeHtml(o.customerName) + '（' + escapeHtml(o.phone) + '）— 預計/指定日期：' + escapeHtml(o.installDate || o.date) + '</div>'
        ).join('');
      } else crossAlert.classList.add('hidden');

      const myTiles = techTilesMap[myTechKey] || DEFAULT_TILES_23;
      document.getElementById('tech-tiles-stock-grid').innerHTML = myTiles.map((t, idx) =>
        '<button type="button" onclick="toggleTechTileStock(' + idx + ')" class="p-2 rounded-xl border-2 text-left transition flex items-center justify-between ' + (t.inStock ? 'bg-white border-emerald-500' : 'bg-slate-100 border-slate-300 opacity-60') + '">' +
          '<div class="flex items-center gap-1.5"><span class="w-4 h-4 rounded-full border border-slate-400 shrink-0" style="background:' + (/^#[A-Fa-f0-9]{6}$/.test(t.hex)?t.hex:'#ddd') + ';"></span><span class="text-xs font-black">' + escapeHtml(t.num) + '.' + escapeHtml(t.name) + '</span></div>' +
          '<span class="text-[10px] font-black px-1.5 py-0.5 rounded ' + (t.inStock ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700') + '">' + (t.inStock ? '有貨' : '沒貨') + '</span>' +
        '</button>'
      ).join('');

      {
        const sumEl = document.getElementById('tech-tiles-stock-summary');
        if (sumEl) {
          const outs = myTiles.filter(t => !t.inStock);
          sumEl.textContent = outs.length === 0
            ? '全部有貨（' + myTiles.length + ' 色）'
            : '沒貨 ' + outs.length + ' 色：' + outs.slice(0, 5).map(t => t.num).join('、') + (outs.length > 5 ? '…' : '') + '　｜有貨 ' + (myTiles.length - outs.length) + ' 色';
        }
        applyTechTilesStockPanelState();
      }

      {
        const chairSec = document.getElementById('tech-chairs-stock-section');
        if (chairSec) chairSec.classList.toggle('hidden', isSubTech);
        const cs = getChairStock(myTechKey);
        document.getElementById('tech-chairs-stock-grid').innerHTML = CHAIR_NAMES.map(nm =>
          '<button type="button" onclick="toggleTechChairStock(\'' + escJs(nm) + '\')" class="p-2 rounded-xl border-2 text-left transition flex items-center justify-between ' + (cs[nm] ? 'bg-white border-emerald-500' : 'bg-slate-100 border-slate-300 opacity-60') + '">' +
            '<span class="text-xs font-black">' + escapeHtml(nm) + '</span>' +
            '<span class="text-[10px] font-black px-1.5 py-0.5 rounded ' + (cs[nm] ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700') + '">' + (cs[nm] ? '有貨' : '沒貨') + '</span>' +
          '</button>'
        ).join('');
        const outs = CHAIR_NAMES.filter(nm => !cs[nm]);
        document.getElementById('tech-chairs-stock-summary').textContent = outs.length === 0
          ? '全部有貨（' + CHAIR_NAMES.length + ' 款）'
          : '沒貨 ' + outs.length + ' 款：' + outs.join('、') + '｜有貨 ' + (CHAIR_NAMES.length - outs.length) + ' 款';
      }

      const ajieBar = document.getElementById('tech-ajie-controls-bar');
      if (ajieBar) {
        const showAjieBar = !isSubTech && myTechKey === 'ajie';
        ajieBar.classList.toggle('hidden', !showAjieBar);
      }
      const payFilterVal = (!isSubTech && myTechKey === 'ajie')
        ? (document.getElementById('tech-payment-filter-select')?.value || 'ALL')
        : 'ALL';
      const kw = (document.getElementById('tech-order-search-input')?.value || '').trim().toLowerCase();
      const visiblePending = fieldFilter(myPending).filter(o => {
        if (!isSubTech && myTechKey === 'ajie' && techSubRegionFilter !== 'ALL') {
          if ((o.subRegion || '北區') !== techSubRegionFilter) return false;
        }
        if (payFilterVal !== 'ALL' && (o.payment || '') !== payFilterVal) return false;
        if (kw) {
          const hay = [o.customerName, o.address, o.phone, o.id].join(' ').toLowerCase().includes(kw);
          if (!hay) return false;
        }
        return true;
      });

      const todayOrders=visiblePending.filter(isTodayOrder);
      currentTodayOrderIds = todayOrders.map(o => o.id);
      const dlBar = document.getElementById('tech-today-download-bar');
      if (dlBar) dlBar.classList.toggle('hidden', todayOrders.length === 0);
      const todayTitleEl = document.getElementById('tech-today-section-title');
      const todayHintEl = document.getElementById('tech-today-section-hint');
      const todayBadge = document.getElementById('tech-today-count-badge');
      const todayListEl = document.getElementById('tech-today-orders-list');
      if (todayTitleEl) todayTitleEl.textContent = isSubTech ? '📅 當日配發訂單' : '📅 當日安裝訂單';
      if (todayHintEl) todayHintEl.textContent = isSubTech ? '顯示師傅今日派發給您的安裝訂單' : '於下方待安裝訂單點擊「＋當日」或排程為今日即可加入此區';
      if (todayBadge) todayBadge.textContent = todayOrders.length + ' 單';
      if (todayListEl) {
        todayListEl.innerHTML = todayOrders.length === 0
          ? '<div class="col-span-full text-xs text-slate-400 font-bold py-4 text-center">' + (isSubTech ? '目前尚未收到師傅派發的當日訂單' : '尚未加入當日安裝訂單') + '</div>'
          : todayOrders.map(o => renderTechOrderCard(o, true)).join('');
      }

      const container = document.getElementById('tech-regional-orders-container');
      if(isSubTech){container.classList.remove('hidden');const older=visiblePending.filter(o=>!isTodayOrder(o));container.innerHTML=older.length?'<h3 class="font-black">其他待安裝派單</h3>'+older.map(o=>renderTechOrderCard(o,false)).join(''):'';return}
      container.classList.remove('hidden');

      if (myTechKey === 'aqi'||myTechKey==='boss') {
        const curOrders = visiblePending.filter(o => getDynamicFolderInfo(o).folderType === 'current');
        const crossOrders = visiblePending.filter(o => getDynamicFolderInfo(o).folderType === 'cross');
        container.innerHTML =
          '<div class="bg-white rounded-2xl border-2 border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3"><h3 class="text-lg font-black text-[#0F2B5B]">🚚 待安裝訂單總覽（共 ' + visiblePending.length + ' 單）</h3></div>' +
            '<div class="space-y-3"><div class="text-xs font-black text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">📅 本月單（' + curOrders.length + ' 單）</div>' +
              (curOrders.length === 0 ? '<div class="text-xs text-slate-400 font-bold py-2 px-2">尚無符合的本月單</div>' : '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' + curOrders.map(o => renderTechOrderCard(o, false)).join('') + '</div>') +
            '</div>' +
            '<div class="space-y-3 pt-2 border-t border-slate-100"><div class="text-xs font-black text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-200">🗓️ 跨月單（' + crossOrders.length + ' 單・前10天自動提醒聯絡客人）</div>' +
              (crossOrders.length === 0 ? '<div class="text-xs text-slate-400 font-bold py-2 px-2">尚無符合的跨月單</div>' : '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' + crossOrders.map(o => renderTechOrderCard(o, false)).join('') + '</div>') +
            '</div>' +
          '</div>';
      } else {
        const subRegions = ['北區', '南區'];
        container.innerHTML = subRegions.map(reg => {
          const regOrders = visiblePending.filter(o => (o.subRegion || '北區') === reg);
          const curOrders = regOrders.filter(o => getDynamicFolderInfo(o).folderType === 'current');
          const crossOrders = regOrders.filter(o => getDynamicFolderInfo(o).folderType === 'cross');
          const southProgressBadge = (reg === '南區')
            ? '<span class="ml-2 px-2.5 py-0.5 rounded-full text-xs font-black ' + (regOrders.length >= 5 ? 'bg-rose-600 text-white' : 'bg-amber-100 text-amber-900') + '">' + (regOrders.length >= 5 ? '🎉 已滿 5 單可裝機！' : '目前 ' + regOrders.length + ' / 5 單') + '</span>'
            : '';

          return (
            '<div class="bg-white rounded-2xl border-2 border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">' +
              '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3"><div class="flex items-center"><h3 class="text-lg font-black text-[#0F2B5B]">📍 ' + reg + '待安裝任務（共 ' + regOrders.length + ' 單）</h3>' + southProgressBadge + '</div></div>' +
              '<div class="space-y-3"><div class="text-xs font-black text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">📅 本月單（' + curOrders.length + ' 單）</div>' +
                (curOrders.length === 0 ? '<div class="text-xs text-slate-400 font-bold py-2 px-2">尚無本月單</div>' : '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' + curOrders.map(o => renderTechOrderCard(o)).join('') + '</div>') +
              '</div>' +
              '<div class="space-y-3 pt-2 border-t border-slate-100"><div class="text-xs font-black text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-200">🗓️ 跨月單（' + crossOrders.length + ' 單・前10天自動提醒聯絡客人）</div>' +
                (crossOrders.length === 0 ? '<div class="text-xs text-slate-400 font-bold py-2 px-2">尚無跨月單</div>' : '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' + crossOrders.map(o => renderTechOrderCard(o)).join('') + '</div>') +
              '</div>' +
            '</div>'
          );
        }).join('');
      }
    }

    let techSubRegionFilter = 'ALL';
    function setTechSubRegionFilter(subReg, redraw = true) {
      techSubRegionFilter = subReg || 'ALL';
      ['ALL', '北區', '南區'].forEach(k => {
        const btn = document.getElementById('tech-subreg-btn-' + k);
        if (!btn) return;
        btn.className = (k === techSubRegionFilter)
          ? 'px-3 py-1.5 rounded-xl text-xs font-black bg-[#0F2B5B] text-[#FFC800]'
          : 'px-3 py-1.5 rounded-xl text-xs font-black bg-slate-100 text-slate-700 hover:bg-amber-50';
      });
      if (redraw) renderTechWorkspace();
    }

    function canChangeTechPayment(o) {
      return !!o && Ops.can('edit') && currentUser?.role === 'tech'
        && !!currentUser.techKey && currentUser.techKey === o.techKey && o.status === 'pending'
        && (currentUser.techLevel === 'master' || (currentUser.techLevel === 'sub' && o.dispatchedToTechId === currentUser.id));
    }

    function editSubNotes(id){
      const orig=recordMap.get(id),session=epoch;
      if(currentUser?.techLevel!=='sub'||!canChangeTechPayment(orig)||byId('sub-notes'))return;
      const dialog=document.createElement('dialog');
      dialog.className='opdialog';dialog.id='sub-notes';
      dialog.setAttribute('aria-label','編輯訂單備註');
      dialog.innerHTML='<header>編輯訂單備註</header><section><label>訂單備註（最多 1,000 字）<textarea rows="5" maxlength="1000" class="w-full border rounded-xl p-3 text-base"></textarea></label><p>備註會顯示在出貨單，儲存後會通知管理員及同組主師傅。</p><p role="alert" class="text-rose-700"></p><div class="flex justify-end gap-2 mt-3"><button class="opbtn">取消</button><button class="opbtn primary">儲存備註</button></div></section>';
      const box=dialog.querySelector('textarea'),[cancel,save]=dialog.querySelectorAll('button');
      box.value=orig.notes||'';
      cancel.onclick=()=>dialog.close();
      dialog.onclose=()=>dialog.remove();
      dialog.oncancel=e=>{if(save.disabled)e.preventDefault()};
      save.onclick=async()=>{
        if(save.disabled)return;
        if(!currentSession(session)||!canChangeTechPayment(orig))return dialog.close();
        const notes=box.value.trim();
        if(notes===(orig.notes||'').trim())return dialog.close();
        save.disabled=cancel.disabled=box.disabled=true;
        try{
          const o={...orig,notes};
          if(!await persistOrdersAndSync(o,orig,false,'tech_edited_order')){
            dialog.querySelector('[role=alert]').textContent='尚未儲存。請先複製備註，再關閉並核對訂單狀態。';return;
          }
          dialog.close();renderTechWorkspace();showToast('備註已儲存並通知管理員及主師傅');
          queueDelivery(o,'tech_edited_order');
        }finally{save.disabled=cancel.disabled=box.disabled=false}
      };
      document.body.append(dialog);dialog.showModal();box.focus();
    }

    async function techQuickSwitchPayment(orderId, newPay) {
      const orig=recordMap.get(orderId);
      if(!canChangeTechPayment(orig)||!newPay||orig.payment===newPay)return;
      if(!['現金','銀行轉帳','刷卡','分期'].includes(orig.payment)||
          (['現金','銀行轉帳'].includes(orig.payment) && Number(orig.paySurcharge??0)!==0)){
        renderTechWorkspace();
        return showAlertModal('付款紀錄需核對','請門市先確認這張訂單的原付款方式及加價。');
      }
      try{
        const o={...orig,payment:newPay};
        const {total,paySurcharge,formulaStr}=calculateOrderTotal(o,orig).stored;
        Object.assign(o,{total,paySurcharge,formulaStr});
        if(await persistOrdersAndSync(o,orig,false,'payment_changed')){
          showToast('已改為'+newPay+'，應收 NT$ '+o.total.toLocaleString()+'');
          queueDelivery(o,'payment_changed');
        }
      }catch(err){showFailure(err)}finally{renderTechWorkspace()}
    }

    function subTechReturnDispatchOrder(id){fieldRelease(id,false)}
    function clearTechSearch() {
      const inp = document.getElementById('tech-order-search-input');
      if (inp) inp.value = '';
      renderTechWorkspace();
    }

    async function toggleTechTodayInstall(orderId, shouldJump) {
      const o = draftOf(orderId);
      if (!o) return;
      o.isTodayInstall=!isTodayOrder(o);o.todayInstallDate=o.isTodayInstall?todayISO():'';
      if(!await persistOrdersAndSync(o))return;
      renderTechWorkspace();
      if (o.isTodayInstall) {
        showToast('📅 已將 ' + (o.customerName || orderId) + ' 加入「當日安裝訂單」');
        if (shouldJump) { const sec = document.getElementById('tech-today-orders-section'); if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      } else showToast('已從「當日安裝訂單」移出');
    }

    function renderTechOrderCard(o, inTodaySection) {
      const isCash = o.payment === '現金';
      const isToday=isTodayOrder(o);
      const isSubTech = currentUser && currentUser.techLevel === 'sub';
      const finishButton=fieldControls(o,false);

      const floorFeeVal = Number(o.floorFee || 0);
      const whenText = o.isSpecificTime
        ? '⏰ 指定 ' + escapeHtml(o.installDate || '') + ' ' + escapeHtml((o.timeSlots || []).join('') || ((o.installTime || '') + (o.installEndTime ? '~' + o.installEndTime : '')))
        : '建單 ' + escapeHtml(o.date || '');
      const tilesText = (Array.isArray(o.tiles) ? o.tiles : []).filter(Boolean).join('／') || '未選';
      const specText = [o.model, o.color, o.style, o.leg].filter(Boolean).join('／');
      const tagText = [o.subRegion, o.kinmenNoWarranty?'金門不保固':'', (!isSubTech && o.dispatchedToTechName) ? '派給 ' + o.dispatchedToTechName : ''].filter(Boolean).join('・');
      const telDigits = dialTW(o.phone);

      return (
        '<div class="rounded-2xl border-2 border-slate-200 bg-white overflow-hidden">' +
          // 重點區：時間、姓名、地址、導航、撥號
          '<div class="p-3.5 space-y-2">' +
            '<span class="inline-block text-xs font-black px-2 py-0.5 rounded-md ' + (o.isSpecificTime ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600') + '">' + whenText + '</span>' +
            '<div class="flex items-baseline justify-between gap-2"><span class="text-lg font-black text-[#0F2B5B]">' + escapeHtml(o.customerName) + '</span>' +
              (tagText ? '<span class="text-xs font-black text-slate-500 shrink-0">' + escapeHtml(tagText) + '</span>' : '') + '</div>' +
            '<div class="text-[15px] font-extrabold text-slate-900 leading-snug">' + escapeHtml(o.address) + '</div>' +
            '<div class="grid grid-cols-2 gap-2">' +
              '<a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.address) + '" target="_blank" rel="noopener" class="py-2 rounded-xl bg-indigo-100 text-indigo-900 text-sm font-black text-center">🧭 導航</a>' +
              '<a href="tel:' + escapeHtml(telDigits) + '" class="py-2 rounded-xl bg-emerald-100 text-emerald-800 text-sm font-black text-center whitespace-nowrap">📞 ' + escapeHtml(o.phone) + '</a>' +
            '</div>' +
          '</div>' +
          // 次要資訊：小字放下面
          '<div class="px-3.5 py-2.5 border-t border-slate-100 bg-slate-50/70 text-xs text-slate-500 leading-relaxed space-y-0.5">' +
            (specText ? '<div><b class="text-slate-700">規格</b> ' + escapeHtml(specText) + '</div>' : '') +
            '<div><b class="text-slate-700">麻將</b> ' + escapeHtml(tilesText) + '　<b class="text-slate-700">麻將椅</b> ' + escapeHtml(o.chairModel && o.chairModel !== '無' ? o.chairModel : '未選') + '</div>' +
            '<div><b class="text-slate-700">舊機回收</b> ' + (o.oldMachineRecycle === '有' ? '有' : '無') + '　<b class="text-slate-700">樓層費</b> NT$ ' + floorFeeVal.toLocaleString() + '</div>' +
            (o.notes ? '<div class="text-amber-900"><b>備註</b> ' + escapeHtml(o.notes) + '</div>' : '') +
            '<div class="flex flex-wrap items-center gap-1.5 pt-0.5"><b class="text-slate-700">付款</b> ' +
              (canChangeTechPayment(o)
                ? '<select aria-label="切換付款方式" onchange="techQuickSwitchPayment(\'' + escJs(o.id) + '\', this.value)" class="px-1.5 py-0.5 rounded-md border border-slate-300 bg-white text-[#0F2B5B] text-xs font-black">' +
                    ['現金', '銀行轉帳', '刷卡', '分期'].map(p => '<option value="' + p + '" ' + (o.payment === p ? 'selected' : '') + '>' + p + '</option>').join('') +
                  '</select>'
                : escapeHtml(o.payment)) +
              '<span>' + (isCash ? '現場收現金' : '門市入帳') + '</span>' +
              '<span class="ml-auto text-sm font-black text-[#0F2B5B]">NT$ ' + Number(o.total || 0).toLocaleString() + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="px-3.5 pb-3.5 space-y-2">' +
          (Array.isArray(o.missingAccessories) && o.missingAccessories.length > 0 ? '<div class="text-xs font-black text-rose-700 bg-rose-50 border border-rose-300 px-2.5 py-1.5 rounded-xl">⚠️ 已登記缺件（待管理員補寄）：' + escapeHtml(o.missingAccessories.join('、')) + '</div>' : '') +
          (isSubTech
            ? ('<div class="space-y-2">' + finishButton +
                (canChangeTechPayment(o)?'<button type="button" class="opbtn w-full" onclick="editSubNotes(\''+escJs(o.id)+'\')">編輯訂單備註</button>':'')+
                '<div class="grid grid-cols-2 gap-1.5">' +
                  '<button type="button" onclick="openOrderPreviewModal(\'' + escJs(o.id) + '\')" class="px-2 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-800 border border-sky-300 font-black text-xs whitespace-nowrap transition">📄 預覽出貨單</button>' +
                  '<button type="button" onclick="subTechReturnDispatchOrder(\'' + escJs(o.id) + '\')" class="px-2 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-black text-xs whitespace-nowrap transition">↩️ 退回派單</button>' +
                '</div>' +
              '</div>')
            : (function() {
                const assigned = !!o.dispatchedToTechId;
                const slotText = [o.visitDate || o.todayInstallDate, o.visitTime].filter(Boolean).join(' ');
                const escId = escJs(o.id);
                return '<div class="space-y-2 pt-1">' +
                  '<div class="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold text-slate-500">' +
                    '<span>' +
                      (assigned
                        ? '🚚 已派給 <strong class="text-slate-700">' + escapeHtml(o.dispatchedToTechName || '師傅') + '</strong>' + (slotText ? ' · ' + escapeHtml(slotText) : '')
                        : '📌 尚未派工') +
                      ' <span class="font-mono text-slate-400">' + escapeHtml(o.id) + '</span>' +
                    '</span>' +
                    '<span class="inline-flex items-center gap-1.5 shrink-0">' +
                      (assigned ? '<button type="button" onclick="fieldRelease(\'' + escId + '\',false)" class="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-black">收回</button>' : '') +
                      '<button type="button" onclick="toggleTechTodayInstall(\'' + escId + '\', ' + (!isToday) + ')" class="px-2 py-0.5 rounded-lg font-black ' + (isToday ? 'bg-slate-200 hover:bg-slate-300 text-slate-700' : 'bg-[#0F2B5B] text-[#FFC800]') + '">' + (isToday ? '移出當日' : '＋當日') + '</button>' +
                    '</span>' +
                  '</div>' +
                  '<div class="grid grid-cols-2 gap-1.5">' +
                    '<button type="button" onclick="openOrderPreviewModal(\'' + escId + '\')" class="px-2 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-800 border border-sky-300 font-black text-xs whitespace-nowrap transition">📄 預覽出貨單</button>' +
                    '<button type="button" onclick="fieldAssign(\'' + escId + '\',false)" class="px-2 py-2 rounded-xl bg-[#FFC800] hover:bg-amber-400 text-[#0F2B5B] font-black text-xs whitespace-nowrap transition">📅 調整排程</button>' +
                    '<button type="button" onclick="fieldPhoto(\'' + escId + '\',false)" class="px-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs whitespace-nowrap transition">📷 拍照完成安裝</button>' +
                    '<button type="button" onclick="openEditOrderModal(\'' + escId + '\')" class="px-2 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-[#0F2B5B] border border-amber-400 font-black text-xs whitespace-nowrap transition">✏️ 修改及缺件</button>' +
                  '</div>' +
                '</div>';
              })()) +
          '</div>' +
        '</div>'
      );
    }

    async function toggleTechTileStock(idx) {
      if (!currentUser || currentUser.role !== 'tech' || currentUser.techLevel === 'sub') return;
      const key = currentUser.techKey || 'ajie';
      if (!Array.isArray(techTilesMap[key])) {
        techTilesMap[key] = JSON.parse(JSON.stringify(DEFAULT_TILES_23));
      }
      if (!techTilesMap[key][idx]) return;
      techTilesMap[key][idx].inStock = !techTilesMap[key][idx].inStock;
      if(!await syncMetaToFirebase())return;
      renderTechWorkspace();
      showToast('已更新麻將顏色庫存並同步至門市！');
    }

    // 大師傅切換麻將椅庫存：存在 techTilesMap.chairStock，跟麻將庫存一起同步到門市
    async function toggleTechChairStock(name) {
      if (!currentUser || currentUser.role !== 'tech' || currentUser.techLevel === 'sub') return;
      if (CHAIR_NAMES.indexOf(name) === -1) return;
      const key = currentUser.techKey || 'ajie';
      if (!techTilesMap.chairStock) techTilesMap.chairStock = {};
      const cur = getChairStock(key);
      cur[name] = !cur[name];
      techTilesMap.chairStock[key] = cur;
      if(!await syncMetaToFirebase())return;
      renderTechWorkspace();
      showToast('已更新麻將椅庫存並同步至門市！');
    }

    let techEditingOrderId = null;

    function openTechModifyModal(orderId) {
      return openEditOrderModal(orderId);
    }

    function saveTechModifiedOrder() { return saveEditedOrder(); }

    function techMarkCompleted(id){fieldPhoto(id,false)}
    // ===== ajie.js — 只供阿杰主師傅使用，歷史資料不放進派工清單 =====
const isAjieMaster = () => currentUser?.role === 'tech' &&
  currentUser.techLevel === 'master' && currentUser.techKey === 'ajie';
const ajieTabs = ['jobs','calendar','stock','repair','bill','history'];
let ajiePage = 'jobs', ajieStockOpen = true;
const ajieHistory = { request:0, status:'completed', rows:[], page:1, ready:false, month:'' };

function resetAjieWorkspace() {
  ajiePage = 'jobs';
  ajieStockOpen = true;
  Object.assign(ajieHistory, { request:ajieHistory.request+1, status:'completed', rows:[], page:1, ready:false, month:'' });
  for (const id of ['aj-list','aj-pages','aj-summary']) byId(id).replaceChildren();
  for (const id of ['aj-month','aj-key','aj-bill-month']) byId(id).value = '';
  byId('aj-submit').disabled = false;
  byId('aj-period').value = 'AUTO';
  byId('tech-tools-panel').classList.add('hidden');
  byId('tech-tools-toggle').setAttribute('aria-expanded','false');
  byId('tech-tools-badge').classList.add('hidden');
  setTechSubRegionFilter('ALL', false);
  mountAjieWorkspace();
}
function mountAjieWorkspace() {
  const ajie = isAjieMaster();
  const isTech = currentUser?.role === 'tech';
  byId('aj-nav').hidden = !isTech;
  byId('aj-tab-history').hidden = !isTech;
  for(const k of ['stock','bill'])byId('aj-tab-'+k).hidden=!ajie;
  if (byId('aj-cancelled')) byId('aj-cancelled').hidden = !ajie;
  if (byId('aj-history-scope')) {
    byId('aj-history-scope').textContent = ajie
      ? '阿杰負責區域・可查詢與修改'
      : (currentUser?.techLevel === 'sub' ? '我負責的歷史訂單・僅供查詢' : '我的負責區域・可查詢與修改');
  }
  byId('tech-export-original').hidden = ajie;
  // 保留單一組庫存按鈕，讓其他角色沿用原本的篩選工具。
  const host = byId(ajie ? 'aj-stock-host' : 'tech-original-stock');
  host.append(byId('tech-tiles-stock-section'), byId('tech-chairs-stock-section'));
  byId('tech-original-stock').hidden = ajie;
  if (isTech) byId('aj-month').value = todayISO().slice(0,7);
  if (ajie) {
    byId('aj-bill-month').value = todayISO().slice(0,7);
    updateAjiePeriod();
  }
  paintAjieTabs();
}
function paintAjieTabs() {
  for (const name of ajieTabs) {
    const active = name === ajiePage;
    byId('aj-' + name).hidden = !active;
    byId('aj-tab-' + name).setAttribute('aria-current', active ? 'page' : 'false');
  }
}
function openAjiePage(name) {
  if (currentUser?.role!=='tech'||(!isAjieMaster()&&!['jobs','calendar','repair','history'].includes(name)) || !ajieTabs.includes(name)) return;
  if (ajiePage === 'history' && name !== 'history') ++ajieHistory.request;
  ajiePage = name;
  paintAjieTabs();
  if (name === 'history') loadAjieHistory();
  if (name === 'bill') {
    if (byId('aj-period').value === 'AUTO') byId('aj-bill-month').value = todayISO().slice(0,7);
    updateAjiePeriod();
  }
  fieldRender();
  syncStickyHeaderOffset();
  window.scrollTo(0,0);
}
function updateAjiePeriod() {
  const isCurrent = byId('aj-bill-month').value === todayISO().slice(0,7);
  const period = byId('aj-period');
  period.options[0].disabled = !isCurrent;
  if (!isCurrent && period.value === 'AUTO') period.value = 'ALL';
  setAjiePeriodHint();
  if(ajiePage==="bill")fieldReport();
}
function setAjiePeriodHint() {
  const half = Number(getTodayParts().d) <= 15 ? '上半月' : '下半月';
  byId('aj-bill-hint').textContent = byId('aj-period').value === 'AUTO'
    ? '本期為' + half + '，若沒有完工單會自動改查整月。'
    : '僅匯出所選期間的完工單。';
}
function stepAjieMonth(offset) {
  const el = byId('aj-month');
  const base = realDate(el.value+'-01') ? el.value : todayISO().slice(0,7);
  const [year, month] = base.split('-').map(Number);
  const date = new Date(Date.UTC(year,month-1+offset,1));
  if (date.getUTCFullYear()<1900 || date.getUTCFullYear()>9999) return;
  el.value = date.toISOString().slice(0,7);
  loadAjieHistory();
}
async function loadAjieHistory(status = ajieHistory.status) {
  if (currentUser?.role !== 'tech' || ajiePage !== 'history') return;
  if (!isAjieMaster() || !['completed','cancelled'].includes(status)) status = 'completed';
  const request = ++ajieHistory.request, session = epoch;
  const valid = () => request === ajieHistory.request && currentSession(session) && currentUser?.role === 'tech' && ajiePage === 'history';
  const month = byId('aj-month').value, field = status === 'completed' ? 'completedDate' : 'cancelledDate';
  Object.assign(ajieHistory, {status,rows:[],page:1,ready:false,month});
  byId('aj-finished').setAttribute('aria-pressed',String(status==='completed'));
  byId('aj-cancelled').setAttribute('aria-pressed',String(status==='cancelled'));
  byId('aj-list').replaceChildren();
  byId('aj-pages').replaceChildren();
  const summary = byId('aj-summary'), submit = byId('aj-submit');
  summary.classList.remove('aj-error');
  if (!realDate(month+'-01') || month<'1900-01') {
    submit.disabled = false;
    summary.textContent = '請選擇有效月份。';
    return;
  }
  summary.textContent = '正在查詢 ' + month + ' 的訂單…';
  submit.disabled = true;
  try {
    const scope = scopedOrders().where('status','==',status);
    let rows;
    try {
      rows = await getPages(monthQuery(scope,field,month),session,valid);
    } catch(err) {
      if (!valid()) return;
      if (String(err?.code).split('/').pop() !== 'failed-precondition') throw err;
      // 沿用對帳的單日查詢，維持原本的師傅歸屬範圍。
      rows = [];
      for (const half of ['H1','H2']) {
        if (!valid()) return;
        const progress = {update(text){if (valid()) summary.textContent = text;}};
        const days = await readReconciliationDays(scope,month,half,session,progress,field,valid);
        rows = rows.concat(days);
      }
    }
    if (!valid()) return;
    const unique = new Map();
    for (const row of rows) {
      const owned = row.techKey === currentUser.techKey &&
        (currentUser.techLevel !== 'sub' || row.dispatchedToTechId === currentUser.id);
      if (owned && row.status === status && String(row[field] || '').startsWith(month+'-')) unique.set(row.id,row);
    }
    ajieHistory.rows = [...unique.values()].sort((a,b) => String(b[field]).localeCompare(a[field]) || b.id.localeCompare(a.id));
    ajieHistory.ready = true;
    filterAjieHistory();
  } catch(err) {
    if (!valid()) return;
    console.warn('歷史訂單查詢失敗',err);
    summary.classList.add('aj-error');
    const code = String(err?.code || '').split('/').pop();
    summary.textContent = code === 'permission-denied' ? '目前沒有讀取這類訂單的權限，請聯絡管理員。'
      : code === 'failed-precondition' ? '查詢索引尚未就緒，請管理員確認師傅與日期索引。'
      : '查詢未完成，請確認網路後按「查詢以前訂單」重試。';
  } finally {
    if (valid()) submit.disabled = false;
  }
}
function filterAjieHistory(page = 1) {
  if (currentUser?.role !== 'tech' || !ajieHistory.ready || ajiePage !== 'history') return;
  const clean = v => String(v || '').normalize('NFKC').toLowerCase().replace(/\s/g,'').replace(/臺/g,'台');
  const kw = clean(byId('aj-key').value);
  const digits = /^[+()0-9-]+$/.test(kw) ? kw.replace(/\D/g,'') : '';
  const found = ajieHistory.rows.filter(o => !kw ||
    [o.id,o.customerName,o.address,o.phone].some(v=>clean(v).includes(kw)) ||
    (digits && String(o.phone||'').replace(/\D/g,'').includes(digits)));
  const size = 12, pages = Math.max(1,Math.ceil(found.length / size));
  page = ajieHistory.page = Math.min(pages,Math.max(1,page));
  const status = ajieHistory.status === 'completed' ? '完工' : '取消';
  byId('aj-summary').textContent = '依' + status + '日排序　·　共 ' + found.length + ' 筆' + (kw ? '符合搜尋' : '');
  const visible = found.slice((page-1)*size,page*size);
  const list = byId('aj-list');
  list.innerHTML = visible.length ? visible.map(ajieCard).join('') :
    '<p class="aj-empty">' + (kw ? '查無符合的訂單，請換個關鍵字。' : '這個月沒有已' + status + '的訂單。') + '</p>';
  list.querySelectorAll('.aj-slip').forEach((bar,i) => {
    const order = visible[i];
    bar.querySelector('.aj-preview').onclick = () => openOrderPreviewModal(order.id,order);
    bar.querySelector('.aj-jpg').onclick = () => exportOrderAsImage(order.id,order);
    if(bar.querySelector('.aj-edit'))bar.querySelector('.aj-edit').onclick = () => openEditOrderModal(order.id,order);
  });
  const pager = byId('aj-pages');
  pager.replaceChildren();
  if (pages > 1) {
    const turn = (text,delta,disabled) => {
      const button = document.createElement('button');
      button.textContent = text; button.disabled = disabled;
      button.onclick = () => {filterAjieHistory(page+delta);window.scrollTo(0,0);};
      return button;
    };
    pager.append(turn('上一頁',-1,page===1), page+' / '+pages, turn('下一頁',1,page===pages));
  }
}
function ajieCard(o) {
  const e = escapeHtml, done = o.status === 'completed';
  const amount = o.total != null && o.total !== '' && Number.isFinite(+o.total) ? 'NT$ '+Number(o.total).toLocaleString('zh-TW') : '金額未填';
  const date = done ? o.completedDate : o.cancelledDate;
  const info = [
    ['訂單編號',o.id],['建單日期',o.date],['商品規格',[o.model,o.color,o.style,o.leg].filter(Boolean).join(' / ')],
    ['麻將顏色',getOrderTilesArray(o).filter(Boolean).join('、')],['麻將椅',o.chairModel],
    ['加購配件',formatOrderAddonsDisplay(o)],['付款方式',o.payment],
    ['安裝師傅',done ? getCompletedInstallerName(o) : ''],['保固到期',o.kinmenNoWarranty?'金門不保固':done ? o.warrantyEndDate : ''],['備註',o.notes]
  ].filter(([,v])=>v).map(([k,v])=>'<dt>'+k+'</dt><dd>'+e(v)+'</dd>').join('');
  return '<article class="aj-panel aj-card"><div class="aj-line"><span class="aj-state '+(done?'':'aj-cancel')+'">'+(done?'已完工':'已取消')+'</span><time>'+e(date)+'</time></div>'+
    '<div class="aj-line"><h3>'+e(o.customerName||'未填姓名')+'</h3><strong>'+e(amount)+'</strong></div>'+
    '<p><svg class="aj-ico" aria-hidden="true"><use href="#aji-phone"/></svg>'+e(o.phone||'未填電話')+'</p>'+
    '<p><svg class="aj-ico" aria-hidden="true"><use href="#aji-pin"/></svg>'+e(o.address||'未填地址')+'</p>'+
    fieldLink(o)+'<div class="aj-slip"><button type="button" class="aj-preview">預覽出貨單</button>'+
    '<button type="button" class="aj-jpg">下載照片</button>'+ (currentUser.techLevel==='master'&&Ops.can('edit')?'<button type="button" class="aj-edit">修改完整訂單</button>':'')+'</div><details><summary>查看訂單明細</summary><dl>'+info+'</dl></details></article>';
}


function currentAjieSlip(row) {
  return currentUser?.role === 'tech' && ajiePage==='history' && ajieHistory.ready &&
    row.techKey===currentUser.techKey && (currentUser.techLevel !== 'sub' || row.dispatchedToTechId === currentUser.id) &&
    row.status===ajieHistory.status && ajieHistory.rows.includes(row);
}
// v4 / 派工與完工。正式版以 Apps Script 回覆及 Firestore 訂閱為準。
const fieldCol='mr_mahjong_field_repairs',fe=escapeHtml;
let visits=[],visitError='',visitDay='',visitWho='',visitPlan=0,jobFilter=0,fieldSeq=0,fieldDraft=null,fieldBusy=false,fieldHistory=[],reportSeq4=0;
function fieldReset(){
  ++fieldSeq;++reportSeq4;visits=[];fieldHistory=[];visitError=visitDay=visitWho='';visitPlan=jobFilter=0;fieldDraft=null;fieldBusy=false;
  byId('fv-popup')?.close();
  for(const k of ['fv-popup','aj-calendar','aj-repair','fv-report','fv-filters'])byId(k)?.replaceChildren();
}
const fieldMaster=()=>currentUser?.techLevel==='master';
const fieldPeople=()=>[{uid:currentUser.id,name:currentUser.name},...(fieldMaster()?getMergedTechDirectory().filter(p=>!p.disabled&&p.role==='tech'&&p.techKey===currentUser.techKey&&p.techLevel==='sub'):[])];
const fieldJobs=()=>orders.filter(o=>o.status==='pending'&&o.techKey===currentUser.techKey&&(fieldMaster()||o.dispatchedToTechId===currentUser.id));
const fieldGet=(id,r)=>(r?visits:fieldJobs()).find(o=>o.id===id);
function fieldScope(){
 let q=firestoreDb.collection(fieldCol).where('techKey','==',currentUser.techKey);
 return fieldMaster()?q:q.where('dispatchedToTechId','==',currentUser.id)
}
function fieldWatch(e){
 stops.push(fieldScope().where('status','==','pending').onSnapshot(s=>{
   if(!currentSession(e))return;
   visits=s.docs.map(snapshotOrder);visitError=s.metadata.fromCache?'資料同步中':'';fieldRender();
 },()=>{if(currentSession(e)){visits=[];visitError='維修單讀取失敗，請核對 Firestore 規則並重新整理。';fieldRender()}}))
}
function fieldRender(){
 if(currentUser?.role!=='tech')return;
 if(!visitDay)visitDay=todayISO();
 if(ajiePage==='calendar')fieldCalendar();
 if(ajiePage==='repair')fieldRepairs();
}
const fb4=(label,fn,c='')=>'<button type="button" class="'+c+'" onclick="'+fn+'">'+fe(label)+'</button>';
function fieldFilter(a){
 const sets=[a,a.filter(o=>!o.dispatchedToTechId),a.filter(o=>o.dispatchedToTechId),a.filter(o=>o.isSpecificTime)];
 if(!fieldMaster())sets[1]=a.filter(isTodayOrder);
 byId('fv-filters').innerHTML='<div class="four">'+['全部待辦',fieldMaster()?'待派單':'今天','已排程','指定時間訂單'].map((v,i)=>'<button type="button" class="'+(i===jobFilter?'active':'')+'" onclick="jobFilter='+i+';renderTechWorkspace()">'+v+'<b>'+sets[i].length+'</b></button>').join('')+'</div>';
 return sets[jobFilter]
}
function fieldLink(o){
 return /^[A-Za-z0-9_-]+$/.test(o.photoFileId||'')?'<a target="_blank" rel="noopener noreferrer" href="https://drive.google.com/open?id='+o.photoFileId+'">查看完工照片（依 Drive 權限）</a>':''
}
function fieldControls(o,r){
 const args="'"+escJs(o.id)+"',"+r,assigned=!!o.dispatchedToTechId;
 return '<div class="fv col-span-2">'+(assigned?'<small>已派給 '+fe(o.dispatchedToTechName||'師傅')+'　'+fe([o.visitDate||o.todayInstallDate,o.visitTime].filter(Boolean).join(' '))+'</small>':'')+
 '<div class="bar">'+(fieldMaster()?fb4(assigned?'調整排程':'安排派單','fieldAssign('+args+')','gold'):'')+
 (assigned&&(r||fieldMaster())?fb4(fieldMaster()?'收回':'退回','fieldRelease('+args+')'):'')+
 fb4(r?'拍照完成維修':'拍照完成安裝','fieldPhoto('+args+')','ok')+'</div></div>'
}
function fieldModal(title,html,object){
 const el=byId('fv-popup');fieldDraft=object;
 el.innerHTML='<div class="bar"><h2>'+fe(title)+'</h2>'+fb4('關閉',"byId('fv-popup').close()")+'</div>'+html+'<p id="fv-error" role="alert"></p>';
 el.oncancel=e=>{if(fieldBusy)e.preventDefault()};
 el.onclose=()=>{if(!el.open){fieldDraft=null;el.replaceChildren()}};
 el.showModal();el.scrollTop=0;
}
function fieldRelease(id,r){
 const o=fieldGet(id,r);if(!o)return;
 fieldModal('確認'+(fieldMaster()?'收回':'退回')+'派單','<p class="row">'+fe(o.customerName)+' · '+fe(o.id)+'</p>'+fb4('確認解除排程',"fieldSubmit('release')",'gold'),{o,r})
}
function fieldAssign(id,r,create=false){
 const o=create?fieldHistory.find(x=>x.id===id):fieldGet(id,r);
 if(!o||!fieldMaster()||fieldBusy)return;
 const fixed=!r&&o.isSpecificTime,day=fixed&&o.installDate||(!create&&o.visitDate)||((visitDay>=todayISO()&&ajiePage==='calendar')?visitDay:todayISO());
 const time=fixed&&o.installTime||(!create&&o.visitTime)||'';
 const options=fieldPeople().map(p=>'<option value="'+fe(p.uid)+'" '+(!create&&p.uid===o.dispatchedToTechId?'selected':'')+'>'+fe(p.name)+'</option>').join('');
 fieldModal((r?'維修':'新機')+' · '+o.customerName,'<small>'+fe(o.id)+'　'+fe(o.address)+'</small>'+
 (create?'<label>故障說明</label><textarea id="fv-issue" maxlength="500"></textarea>':'')+
 (fixed?'<small>指定 '+fe([o.installDate,...(o.timeSlots||[]),o.installTime,o.installEndTime].filter(Boolean).join(' '))+'</small>':'')+
 '<label>執行師傅</label><select id="fv-person" onchange="fieldAgenda()">'+options+'</select><label>日期</label><input id="fv-day" type="date" min="'+todayISO()+'" value="'+fe(day)+'" onchange="fieldAgenda()"><label for="fv-time">到場時間'+(r?'（必填）':fixed&&o.installTime?'（客戶指定）':'（選填）')+'</label><input type="time" id="fv-time" '+(fixed&&o.installTime?'readonly':'')+' value="'+fe(time)+'"><small id="fv-agenda"></small>'+
 fb4(create?'建立維修單並派工':'確認派單',create?"fieldSubmit('repair')":"fieldSubmit('assign')",'gold'),{o,r,create});fieldAgenda()
}
const fieldDate=o=>o.dispatchedToTechId&&o.visitDate||o.isTodayInstall&&o.todayInstallDate||o.isSpecificTime&&o.installDate||'';
const fieldTime=o=>o.dispatchedToTechId?(o.visitTime||(o.isSpecificTime&&(!o.visitDate||o.visitDate===o.installDate)?o.installTime:'')||''):(o.isSpecificTime&&o.installTime||'');
function appointmentClash(a,b,c,d){
 const end=(x,y)=>y&&y>x?y:x;
 if(!a||!c)return false;
 return a===c||(a<c?c<end(a,b):a<end(c,d));
}
const fieldAll=()=>[...fieldJobs(),...visits].sort((a,b)=>(fieldDate(a)+fieldTime(a)).localeCompare(fieldDate(b)+fieldTime(b)));
function fieldAgenda(){
 byId('fv-agenda').textContent='當天其他安排 · '+(fieldAll().filter(o=>o.id!==fieldDraft.o.id&&o.dispatchedToTechId===byId('fv-person').value&&fieldDate(o)===byId('fv-day').value).map(o=>[fieldTime(o),o.customerName].filter(Boolean).join(' ')).join('、')||'無')
}
function fieldPhoto(id,r){
 const o=fieldGet(id,r);if(!o||fieldBusy)return;
 fieldModal(r?'拍照完成維修':'拍照完成安裝','<p class="row">'+fe(o.customerName)+' · '+fe(o.id)+'</p><p>完工人員　'+fe(currentUser.name)+'</p><small>至少一張現場照片。照片存入 Drive 後才會結案。</small>'+
 '<div class="pair">'+fb4('拍照上傳',"byId('fv-cam').click()",'ok')+fb4('選擇照片',"byId('fv-file').click()")+'</div>'+
 '<input hidden id="fv-cam" type="file" accept="image/*" capture="environment" onchange="fieldImage(this)"><input hidden id="fv-file" type="file" accept="image/*" onchange="fieldImage(this)"><img hidden id="fv-preview" style="max-height:230px;margin:10px auto"><button id="fv-save" disabled class="gold" onclick="fieldSubmit(\'finish\')">上傳並確認完工</button>',{o,r})
}
async function fieldImage(input){
 const file=input.files[0],draft=fieldDraft;if(!file||!draft)return;
 const token=++fieldSeq;draft.photo='';byId('fv-save').disabled=true;byId('fv-preview').hidden=true;
 const url=URL.createObjectURL(file);byId('fv-error').textContent='正在處理照片…';
 try{
   const looksImage = !file.type || /^image\//i.test(file.type) || /\.(jpe?g|png|webp|heic|heif|gif|bmp)$/i.test(file.name || '');
   assertInput(looksImage && file.size > 0 && file.size < 32000000,'請選擇 32 MB 以內的圖片檔案。');
   const img=new Image();img.src=url;await img.decode();
   if(draft!==fieldDraft||token!==fieldSeq)return;
   const scale=Math.min(1,1920/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
   c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale);
   assertInput(Math.min(c.width,c.height)>=160,'照片尺寸太小，請重拍。');
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);
   const src=c.toDataURL('image/jpeg',.82);
   assertInput(src.length<5500000,'照片太大，請重拍。');
   draft.photo=src.split(',')[1];byId('fv-preview').src=src;byId('fv-preview').hidden=false;byId('fv-save').disabled=false;byId('fv-error').textContent='';
 }catch(err){
   if(fieldDraft===draft&&token===fieldSeq){
     const isHeic = /heic|heif/i.test(String(file.type||'')+String(file.name||'')) || err.name==='EncodingError';
     byId('fv-error').textContent = isHeic
       ? '這張照片格式（如 iPhone HEIC）目前瀏覽器無法讀取，請改用「拍照上傳」直接現拍，或先截圖再選取。'
       : (err.message || '無法讀取照片，請重選或重拍。');
   }
 }
 finally{URL.revokeObjectURL(url);try{input.value='';}catch(_){}}
}
async function fieldSubmit(action){
 if(!fieldDraft||fieldBusy)return;
 const draft=fieldDraft,{o,r}=draft,e=epoch,el=byId('fv-popup');
 const data={event:'field_v4',action,kind:r?'repair':'install',orderId:o.id,revision:Number(o.revision||0)};
 try{
   assertInput(Ops.can('edit'),'尚未開放修改權限');
   fieldBusy=true;
   {
     const lockSnap=await firestoreDb.collection('mr_ops').doc('locks').get(server);
     const latest=lockSnap.data()||{};
     assertInput(currentSession(e)&&fieldDraft===draft,'登入或操作已變動，請重新確認');
     assertInput((action==='repair'||!Ops.locked(o,latest))&&!Ops.locked({date:todayISO()},latest),'月份已鎖定，請聯絡最高管理員');
   }
   assertInput((action==='repair'||!Ops.locked(o))&&!Ops.locked({date:todayISO()}),'月份已鎖定，請聯絡最高管理員');
   if(action==='finish'){assertInput(draft.photo,'請先補上完工照片');data.photo=draft.photo}
   if(action==='assign'||action==='repair'){
     Object.assign(data,{target:byId('fv-person').value,day:byId('fv-day').value,time:byId('fv-time').value,issue:byId('fv-issue')?.value.trim()||''});
     assertInput(data.target&&fieldPeople().some(p=>p.uid===data.target),'請重新選擇有效的師傅');
     assertInput(action!=='repair'||data.issue,'請輸入故障說明');
     assertInput(realDate(data.day)&&data.day>=todayISO(),'請選擇今天或以後的日期');
     assertInput(!r||data.time,'請選擇維修到場時間');
     if(!r&&o.isSpecificTime)assertInput((!o.installDate||o.installDate===data.day)&&(!o.installTime||o.installTime===data.time),'請依指定時間安排，改期請先修改原訂單。');
     assertInput(!data.time||!fieldAll().some(x=>x.id!==o.id&&x.dispatchedToTechId===data.target&&fieldDate(x)===data.day&&appointmentClash(fieldTime(x),x.isSpecificTime?x.installEndTime:'',data.time,!r&&o.isSpecificTime?o.installEndTime:'')),'同一師傅此時間已有派單。');
   }
   if((action==='assign'||action==='repair')&&(!data.time||fieldAll().some(x=>x.id!==o.id&&x.dispatchedToTechId===data.target&&fieldDate(x)===data.day&&!fieldTime(x)))&&!confirm('當日有未定時間的工作，請確認不會撞期再派工。'))return;
   fieldBusy=true;el.querySelectorAll('button,input,textarea,select').forEach(x=>x.disabled=true);
   byId('fv-error').textContent=action==='finish'?'正在上傳，請勿關閉頁面…':'正在儲存…';
   const result=await postWebhook(e,gdriveWebhookUrl,data);
   if(!currentSession(e))return;
   assertInput(result.patch?.revision&&result.recordId,'請確認 Apps Script 已更新。');
   if(!r){
     const updated={...o,...result.patch};
     if(updated.status==='completed'||(!fieldMaster()&&!updated.dispatchedToTechId)){recordMap.delete(o.id);refreshMemory()}
     else if((recordMap.get(o.id)?.revision||0)<=updated.revision)mergeOrdersIntoMemory([updated]);
   }
   if(data.day)visitDay=data.day;
   el.close();jobFilter=0;renderTechWorkspace();
   if(action==='repair'){fieldHistory=[];byId('fv-found')?.replaceChildren();fieldRender()}
   showToast(action==='finish'?'完工已登記 · '+currentUser.name:'派工已更新')
 }catch(err){
   if(currentSession(e)&&fieldDraft===draft){byId('fv-error').textContent=err.message+'（未確認時請重新查單）';el.querySelectorAll('button,input,textarea,select').forEach(x=>x.disabled=false);if(byId('fv-save'))byId('fv-save').disabled=!draft.photo}
 }finally{if(currentSession(e))fieldBusy=false}
}
function fieldLine(o,r){
 return '<div class="row"><b>'+fe([fieldDate(o)||'日期待定',fieldTime(o),o.dispatchedToTechId&&!o.visitTime&&fieldTime(o)?'（原約定，請確認）':!fieldTime(o)?'時間未定':''].filter(Boolean).join(' '))+' · '+(r?'維修':'裝機')+' · '+fe(o.customerName)+'</b><small>'+fe(o.id)+'　'+fe(o.phone)+'　'+fe(o.address)+'</small>'+
 (r?'<p>'+fe(o.issue)+'</p><small>原單 '+fe(o.sourceOrderId)+' · '+fieldWarranty(o)+'</small>':'<small>'+fe([o.isSpecificTime?'指定時間':'',...(o.timeSlots||[]),o.installEndTime?'至 '+o.installEndTime:'',getDynamicFolderInfo(o).folderType==='cross'?'跨月單':''].filter(Boolean).join(' · '))+'</small>')+
 fieldControls(o,r)+'</div>'
}
function fieldWarranty(o){return o.kinmenNoWarranty?'金門不保固':!o.warrantyEndDate?'保固待確認':(o.warrantyEndDate<todayISO()?'已過保 · ':'保固至 ')+fe(o.warrantyEndDate)}
function fieldCalendar(){
 const el=byId('aj-calendar'),all=fieldAll(),ym=visitDay.slice(0,7),[y,m]=ym.split('-').map(Number);
 const pre=fieldJobs().filter(o=>o.isSpecificTime||getDynamicFolderInfo(o).folderType==='cross').sort((a,b)=>String(a.installDate||a.date).localeCompare(b.installDate||b.date));
 const top='<div class="pair">'+fb4('月曆與時刻表','visitPlan=0;fieldCalendar()',!visitPlan?'active':'')+fb4('預定行程 · '+pre.length,'visitPlan=1;fieldCalendar()',visitPlan?'active':'')+'</div><small>'+fe(visitError)+'</small>';
 if(visitPlan){
  const list=pre.filter(o=>!visitWho||o.dispatchedToTechId===visitWho).filter(o=>visitPlan===1||(visitPlan===2?getDynamicFolderInfo(o).folderType==='cross':o.isSpecificTime));
  el.innerHTML=top+'<div class="panel"><div class="bar">'+['全部','跨月單','指定時間'].map((t,i)=>fb4(t,'visitPlan='+(i+1)+';fieldCalendar()',visitPlan===i+1?'active':'')).join('')+'</div>'+(list.map(o=>fieldLine(o,false)).join('')||'沒有待安排訂單')+'</div>';return
 }
 const a=all.filter(o=>!visitWho||o.dispatchedToTechId===visitWho);
 let grid=[...'日一二三四五六'].map(x=>'<small>'+x+'</small>').join('')+'<div></div>'.repeat(new Date(y,m-1,1).getDay());
 for(let i=1;i<=new Date(y,m,0).getDate();i++){
   const date=ym+'-'+String(i).padStart(2,'0'),count=a.filter(o=>fieldDate(o)===date).length;
   grid+='<button type="button" class="'+(date===visitDay?'active ':'')+(date===todayISO()?'today':'')+'" onclick="visitDay=\''+date+'\';fieldCalendar()">'+i+'<i>'+(count?count+'單':'')+'</i></button>'
 }
 const list=a.filter(o=>fieldDate(o)===visitDay);
 const groups=new Map(fieldPeople().filter(p=>!visitWho||p.uid===visitWho).map(p=>[p.uid,p.name]));
 for(const o of list){const tid=o.dispatchedToTechId||'';if(!groups.has(tid))groups.set(tid,o.dispatchedToTechName||'尚未指定師傅');}
 el.innerHTML=top+'<div class="panel"><div class="bar">'+fb4('‹','fieldStep(-1)')+'<h2>'+ym+'</h2>'+fb4('今天','visitDay=todayISO();fieldCalendar()')+fb4('›','fieldStep(1)')+'</div><div class="cal">'+grid+'</div><small>待執行行程 · 黃框為今天</small></div><div class="panel"><div class="bar"><h2>'+visitDay+' 時刻表</h2><select aria-label="篩選師傅" onchange="visitWho=this.value;fieldCalendar()"><option value="">所有師傅</option>'+fieldPeople().map(p=>'<option value="'+fe(p.uid)+'" '+(visitWho===p.uid?'selected':'')+'>'+fe(p.name)+'</option>').join('')+'</select></div>'+
 [...groups].map(([id,n])=>'<div class="row"><b>'+fe(n)+'</b>'+(list.filter(o=>(o.dispatchedToTechId||'')===id).map(o=>fieldLine(o,!!o.sourceOrderId)).join('')||'<small>當日無排程</small>')+'</div>').join('')+'</div>'
}
function fieldStep(delta){
 const [y,m]=visitDay.split('-').map(Number);visitDay=new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,10);fieldCalendar()
}
function fieldRepairs(){
 const el=byId('aj-repair');
 if(!el.querySelector('#fv-open'))el.innerHTML='<div class="panel"><div class="bar"><h2>保固維修</h2>'+fb4('查詢維修紀錄','fieldLookup(true)')+'</div><small>查原訂單請選裝機完工月份，查維修紀錄請選維修完工月份。</small><div class="bar"><input aria-label="月份" type="month" id="fv-month" value="'+todayISO().slice(0,7)+'">'+(fieldMaster()?fb4('＋ 選客戶訂單','fieldLookup(false)','gold'):'')+'</div><div id="fv-found"></div></div><div class="panel" id="fv-open"></div>';
 byId('fv-open').innerHTML='<h2>待維修 · '+visits.length+'</h2><small>'+fe(visitError)+'</small>'+visits.slice().sort((a,b)=>(a.visitDate+a.visitTime).localeCompare(b.visitDate+b.visitTime)).map(o=>fieldLine(o,true)).join('')
}
async function fieldMonth(q,ym,e){
 try{return await getPages(monthQuery(q,'completedDate',ym),e)}
 catch(err){
   if(!String(err.code).includes('failed-precondition'))throw err;
   let rows=[];for(const half of ['H1','H2'])rows.push(...await readReconciliationDays(q,ym,half,e,{update(){}}));return rows
 }
}
let fieldLookupSeq=0;
async function fieldLookup(repairs){
 const e=epoch,seq=++fieldLookupSeq,el=byId('fv-found'),ym=byId('fv-month').value;
 if(!repairs&&!fieldMaster())return;
 el.textContent='讀取中…';fieldHistory=[];
 try{
  const rows=await fieldMonth((repairs?fieldScope():scopedOrders()).where('status','==','completed'),ym,e);
  if(!currentSession(e)||seq!==fieldLookupSeq)return;
  fieldHistory=rows;
  el.innerHTML='<input id="fv-key" type="search" style="width:100%;margin-top:12px" placeholder="姓名、電話、單號或地址" oninput="fieldFound('+repairs+')"><div id="fv-list"></div>';
  fieldFound(repairs)
 }catch(err){if(currentSession(e)&&seq===fieldLookupSeq)el.textContent='查詢失敗，請確認月份、連線與權限。'}
}
function fieldFound(repairs){
 const q=byId('fv-key').value.trim(),rows=fieldHistory.filter(o=>[o.id,o.customerName,o.phone,o.address,o.sourceOrderId].join(' ').includes(q));
 byId('fv-list').innerHTML='<small>共 '+rows.length+' 筆</small>'+rows.map(o=>'<div class="row"><b>'+fe(o.customerName)+' · '+fe(o.id)+'</b><small>'+fe(o.phone)+' '+fe(o.address)+' · '+fieldWarranty(o)+'</small>'+(repairs?fe(o.issue)+' · '+fe(o.completedDate)+' · '+fe(getCompletedInstallerName(o))+' '+fieldLink(o):visits.some(x=>x.sourceOrderId===o.id)?'已有未結案維修':fb4('建立維修派單',"fieldAssign('"+escJs(o.id)+"',true,true)",'ok'))+'</div>').join('')
}
async function fieldReport(){
 if(!isAjieMaster())return;
 const ym=byId('aj-bill-month').value,e=epoch,seq=++reportSeq4,el=byId('fv-report');
 if(!realDate(ym+'-01')){el.textContent='請選擇月份';return}
 el.innerHTML='<div class="panel">正在核對缺配件與人員統計…</div>';
 try{
  const q=scopedOrders().where('status','==','completed');
  const [done,repairs]=await Promise.all([fieldReportOrders(q,ym,e),fieldMonth(fieldScope().where('status','==','completed'),ym,e)]);
  if(!currentSession(e)||seq!==reportSeq4)return;
  const all=[...new Map([...fieldJobs(),...done].map(o=>[o.id,o])).values()],missing=all.filter(o=>o.missingAccessories?.length);
  const counts=new Map();for(const o of missing)for(const item of new Set(o.missingAccessories))counts.set(item,(counts.get(item)||0)+1);
  const resolved=all.filter(o=>monthAdvances(o,ym).length);
  const stats=new Map(fieldPeople().map(p=>[p.uid,{name:p.name,install:0,repair:0,todo:0}]));
  function add(o,k){const task=k==='todo',name=task?o.dispatchedToTechName:getCompletedInstallerName(o),id=(task?o.dispatchedToTechId:o.completedByTechId)||'legacy-'+name;
   if(!stats.has(id))stats.set(id,{name:name||'待確認',install:0,repair:0,todo:0});stats.get(id)[k]++}
  for(const o of done)if(o.completedDate?.startsWith(ym))add(o,'install');
  for(const o of repairs)add(o,'repair');
  for(const o of fieldAll())if(o.dispatchedToTechId&&fieldDate(o).startsWith(ym))add(o,'todo');
  el.innerHTML='<div class="panel"><div class="bar"><h2>缺配件統計</h2>'+fb4('重新整理','fieldReport()')+'</div><small>跨月未補寄 · '+missing.length+' 單（同一品項每單計一次）</small>'+([...counts].map(([k,v])=>fe(k)+' × '+v).join('　')||'無缺件')+
   '<details class="row"><summary>待補寄明細</summary>'+missing.map(o=>'<p>'+fe(o.customerName)+' · '+fe(o.id)+' · '+fe(o.missingAccessories.join('、'))+'</p>').join('')+'</details>'+
   '<details class="row"><summary>'+ym+' 補寄 '+resolved.length+' 單 · 代墊 $'+resolved.reduce((n,o)=>n+monthMoney(o,ym),0).toLocaleString()+'</summary>'+resolved.map(o=>'<p>'+fe([o.customerName,o.id,...monthAdvances(o,ym).map(x=>x.day+' '+x.handler+' '+x.items+' $'+x.amount)].join(' · '))+'</p>').join('')+'</details></div>'+
   '<div class="panel"><h2>'+ym+' 師傅工作統計</h2><small>按實際完工人歸屬，待執行按排定月份。對帳期間只影響上方 Excel。</small>'+[...stats].map(([id,s])=>'<div class="row"><div class="bar"><b>'+fe(s.name)+'</b>'+(fieldPeople().some(p=>p.uid===id)?fb4('查看排程',"fieldPerson('"+escJs(id)+"')"):'')+'</div><p>裝機 '+s.install+'　維修 '+s.repair+'　待執行 '+s.todo+'</p></div>').join('')+'</div>'
 }catch(err){if(currentSession(e)&&seq===reportSeq4)el.textContent='統計讀取失敗，請核對維修權限與連線。'}
}
function fieldPerson(id){
 const ym=byId('aj-bill-month').value;
 visitWho=id;visitDay=fieldDate(fieldAll().find(o=>o.dispatchedToTechId===id&&fieldDate(o).startsWith(ym))||{})||ym+'-01';
 visitPlan=0;openAjiePage('calendar')
}

// 未補寄不受完工月份限制。舊專案缺複合索引時保留同組範圍，完整分頁讀取。
async function fieldReportOrders(q,ym,e){
 try{
  const sets=await Promise.all([getPages(monthQuery(q,'completedDate',ym),e),
    getPages(q.where('advanceMonths','array-contains',ym),e),getPages(monthQuery(q,'missingResolvedDate',ym),e),getPages(q.where('missingAccessories','>',[]),e)]);
  return [...new Map(sets.flat().map(o=>[o.id,o])).values()]
 }catch(err){
  if(!String(err.code).includes('failed-precondition'))throw err;
  return getPages(q,e)
 }
}
