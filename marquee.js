/* ChronoGrid · 圈选 + 批量改写 (marquee select + bulk rewrite) */
(function () {
  'use strict';
  if (typeof el !== 'function' || typeof renderBulk !== 'function' || typeof tlInner === 'undefined') return;

  const style = document.createElement('style');
  style.textContent = `
:root{--mq:#FF2D46;--mq-line:#FF7387;--mq-soft:rgba(255,45,70,.15);--mq-ink:#FFFFFF}
body.mq-on #tlInner{cursor:crosshair;touch-action:none}
body.mq-on .tev{cursor:crosshair}
body.mq-on .tev.sel{outline:2px solid var(--mq);outline-offset:1px;box-shadow:0 0 0 3px rgba(255,45,70,.20)}
body.mq-dragging{cursor:crosshair!important;user-select:none;-webkit-user-select:none}
body.mq-dragging #tlWrap,body.mq-dragging #tlInner{touch-action:none;overscroll-behavior:contain}
body.mq-dragging .tev{transition:none}
.mq-box{position:absolute;z-index:13;pointer-events:none;border:1.5px solid var(--mq);border-radius:5px;background:var(--mq-soft);box-shadow:0 8px 26px rgba(255,45,70,.20),0 0 0 1px rgba(0,0,0,.22) inset}
.mq-box::before{content:'';position:absolute;inset:0;border-radius:5px;background-image:repeating-linear-gradient(45deg,rgba(255,45,70,.11) 0 9px,transparent 9px 18px)}
.mq-badge{position:absolute;top:-12px;left:-2px;background:var(--mq);color:var(--mq-ink);font-size:11px;font-weight:700;padding:2px 9px;border-radius:9px;box-shadow:var(--e2);white-space:nowrap;letter-spacing:.3px}
#btnMarquee.on{background:rgba(255,45,70,.16);border-color:var(--mq);color:var(--mq-line)}
#btnSelect.on{background:rgba(255,45,70,.16);border-color:var(--mq);color:var(--mq-line)}
#bulkEdit{border-color:var(--mq);color:var(--mq-line)}
#bulkEdit:disabled{border-color:var(--outline-var);color:var(--on-var)}
.ed-row{display:flex;gap:10px;align-items:center;padding:8px 12px;border-bottom:1px solid var(--hair-soft);font-size:12px}
.ed-row:last-child{border-bottom:none}
.ed-row .dt{width:100px;flex:none;font-weight:500}
.ed-row .dt em{font-style:normal;color:var(--mq-line);font-size:10px;margin-left:4px}
.ed-row .dt i{font-style:normal;display:block;color:var(--on-dim);font-size:10px;font-weight:400}
.ed-row .cd{width:9px;height:9px;border-radius:3px;flex:none;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
.ed-row .mn{flex:1;min-width:0}
.ed-row .mn b{display:block;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ed-row .mn span{display:block;color:var(--on-dim);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ed-row .old{opacity:.62;text-decoration:line-through}
.ed-row.more{justify-content:center;color:var(--on-dim);font-size:11.5px}
.ed-num{width:78px;background:none;border:none;color:var(--on);font-size:13px;font-weight:500;height:34px;text-align:center}
.ed-num:focus{outline:none;color:var(--primary)}
#edCats .chip{gap:7px}
#edCats .chip .cd{width:10px;height:10px;border-radius:3px;flex:none}
#edCats .chip.off{opacity:.45}
#edCats .chip .n{font-size:11px;color:var(--on-dim)}
@media (max-width:760px){.ed-row .dt{width:88px}.ed-num{width:64px}}
#dlgEdit .dlg-panel{display:flex;flex-direction:column;max-height:88dvh;overflow:hidden;padding:0}
#dlgEdit .dlg-scroll{flex:1;min-height:0;overflow-y:auto;padding:22px 24px 10px;overscroll-behavior:contain}
#dlgEdit .dlg-actions{flex:none;display:flex;justify-content:flex-end;gap:8px;margin:0;padding:14px 24px 18px;border-top:1px solid var(--hair-soft);background:var(--s2);position:relative;z-index:3}
#dlgEdit .dlg-x{position:absolute;top:12px;right:12px;z-index:4}
#dlgEdit h2{padding-right:44px}
#dlgEdit .bt-list{overscroll-behavior:contain}
@media (max-width:760px){#dlgEdit .dlg-scroll{padding:18px 16px 8px}#dlgEdit .dlg-actions{padding:12px 16px 16px}#dlgEdit .dlg-actions .btn{flex:1}}
`;
  document.head.appendChild(style);

  const P = {
    marquee: 'M3 3h4v2H5v2H3V3zm6 0h4v2H9V3zm6 0h4v4h-2V5h-2V3zM3 9h2v4H3V9zm16 0h2v4h-2V9zM3 15h2v2h2v2H3v-4zm16 0h2v4h-4v-2h2v-2zM9 17h4v2H9v-2z',
    editNote: 'M3 10h11v2H3v-2zm0-4h11v2H3V6zm0 8h7v2H3v-2zm15.01-3.13l.71-.71c.39-.39 1.02-.39 1.41 0l.71.71c.39.39.39 1.02 0 1.41l-.71.71-2.12-2.12zm-.71.71l-5.3 5.3V21h2.12l5.3-5.3-2.12-2.12z',
    x: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    caret: 'M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z'
  };
  const svg = d => `<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
  const cssNum = (n, d) => { const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)); return isFinite(v) && v > 0 ? v : d; };
  const LW = () => cssNum('--labelW', 106), HH = () => cssNum('--headH', 46);

  let MQ = false, mq = null, ED = null;

  const btnMQ = document.createElement('button');
  btnMQ.id = 'btnMarquee'; btnMQ.type = 'button'; btnMQ.className = 'tbtn st';
  btnMQ.setAttribute('aria-pressed', 'false');
  btnMQ.title = '圈选：拖出橙框批量选中 (Q)';
  btnMQ.innerHTML = svg(P.marquee) + '圈选';
  const anchorSel = el('btnSelect');
  if (anchorSel && anchorSel.parentNode) { btnMQ.style.display = 'none'; anchorSel.title = '多选：按住拖出红框批量选中 (Q)'; }

  const btnED = document.createElement('button');
  btnED.id = 'bulkEdit'; btnED.type = 'button'; btnED.className = 'bbtn st'; btnED.disabled = true;
  btnED.innerHTML = svg(P.editNote) + '批量改写';
  const anchorDel = el('bulkDel');
  if (anchorDel && anchorDel.parentNode) anchorDel.parentNode.insertBefore(btnED, anchorDel);

  const hostBulk = window.renderBulk;
  window.renderBulk = function () { hostBulk(); const b = el('bulkEdit'); if (b) b.disabled = !sel.size; };

  function pt(cx, cy) { const r = tlInner.getBoundingClientRect(); return { x: cx - r.left, y: cy - r.top }; }
  function collect() {
    const r = tlInner.getBoundingClientRect();
    return $$('#tlInner .tev').map(n => { const b = n.getBoundingClientRect(); return { id: n.dataset.id, n, x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height }; });
  }
  function setMQ(on) {
    if (MQ === on) return;
    MQ = on;
    document.body.classList.toggle('mq-on', on);
    btnMQ.classList.toggle('on', on);
    btnMQ.setAttribute('aria-pressed', String(on));
    if (on) {
      selectMode = true; document.body.classList.add('selecting');
      renderTimeline({}); renderBulk(); syncControls();
      snack('圈选已开启 · 拖出红框选中日程，按住 Shift 追加');
    } else { endMQ(false); renderBulk(); }
  }
  function startMQ(e) {
    const p = pt(e.clientX, e.clientY);
    const box = document.createElement('div');
    box.className = 'mq-box'; box.innerHTML = '<b class="mq-badge num">0 项</b>';
    tlInner.appendChild(box);
    mq = { pid: e.pointerId, sx: p.x, sy: p.y, cx: e.clientX, cy: e.clientY, items: collect(), base: new Set(e.shiftKey ? [...sel] : []), moved: false, box, raf: 0, n: $$('#tlInner .tev').length };
    document.body.classList.add('mq-dragging');
    try { tlInner.setPointerCapture(e.pointerId); } catch (_) {}
    mq.raf = requestAnimationFrame(tick);
    update();
    e.preventDefault(); e.stopPropagation();
  }
  function update() {
    if (!mq) return;
    const cnt = $$('#tlInner .tev').length;
    if (cnt !== mq.n) { mq.items = collect(); mq.n = cnt; }
    const p = pt(mq.cx, mq.cy), lw = LW(), hh = HH();
    const maxX = tlInner.clientWidth, maxY = tlInner.scrollHeight;
    const x0 = clamp(Math.min(mq.sx, p.x), lw, maxX), x1 = clamp(Math.max(mq.sx, p.x), lw, maxX);
    const y0 = clamp(Math.min(mq.sy, p.y), hh, maxY), y1 = clamp(Math.max(mq.sy, p.y), hh, maxY);
    mq.rect = { x0, y0, x1, y1 };
    mq.box.style.left = x0 + 'px'; mq.box.style.top = y0 + 'px';
    mq.box.style.width = Math.max(0, x1 - x0) + 'px'; mq.box.style.height = Math.max(0, y1 - y0) + 'px';
    if (x1 - x0 > 4 || y1 - y0 > 4) mq.moved = true;
    const next = new Set(mq.base);
    for (const it of mq.items) {
      if (it.x < x1 && it.x + it.w > x0 && it.y < y1 && it.y + it.h > y0) next.add(it.id);
      it.n.classList.toggle('sel', next.has(it.id));
    }
    sel.clear(); next.forEach(id => sel.add(id));
    mq.box.querySelector('.mq-badge').textContent = sel.size + ' 项';
    renderBulk();
  }
  function tick() {
    if (!mq) return;
    const r = tlWrap.getBoundingClientRect(), lw = LW(), hh = HH();
    const top = r.top + hh + 10, bot = r.bottom - 12, left = r.left + lw + 10, right = r.right - 12;
    let dy = 0, dx = 0;
    if (mq.cy < top) dy = -Math.min(32, (top - mq.cy) * .34);
    else if (mq.cy > bot) dy = Math.min(32, (mq.cy - bot) * .34);
    if (mq.cx < left) dx = -Math.min(32, (left - mq.cx) * .34);
    else if (mq.cx > right) dx = Math.min(32, (mq.cx - right) * .34);
    if (dy || dx) {
      const t0 = tlWrap.scrollTop, l0 = tlWrap.scrollLeft;
      tlWrap.scrollTop += dy; tlWrap.scrollLeft += dx;
      if (tlWrap.scrollTop !== t0 || tlWrap.scrollLeft !== l0) update();
    }
    mq.raf = requestAnimationFrame(tick);
  }
  function endMQ(announce) {
    if (!mq) return;
    cancelAnimationFrame(mq.raf);
    const moved = mq.moved, rect = mq.rect, items = mq.items, base = mq.base;
    mq.box.remove(); mq = null;
    document.body.classList.remove('mq-dragging');
    if (!moved && rect) {
      const cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2;
      const hitItem = items.find(it => cx >= it.x && cx <= it.x + it.w && cy >= it.y && cy <= it.y + it.h);
      sel.clear(); base.forEach(id => sel.add(id));
      if (hitItem) { sel.has(hitItem.id) ? sel.delete(hitItem.id) : sel.add(hitItem.id); }
      items.forEach(it => it.n.classList.toggle('sel', sel.has(it.id)));
    }
    renderBulk();
    if (announce && moved) snack(sel.size ? `已圈选 ${sel.size} 项 · 可统一调整时间、颜色与内容` : '框内没有日程', sel.size ? { label: '批量改写', fn: openED } : null);
  }

  tlWrap.addEventListener('pointerdown', e => {
    if (!MQ || !planLive() || screen !== 'planner') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    startMQ(e);
  }, true);
  window.addEventListener('pointermove', e => { if (mq && e.pointerId === mq.pid) { mq.cx = e.clientX; mq.cy = e.clientY; update(); e.preventDefault(); } }, true);
  window.addEventListener('pointerup', e => { if (mq && e.pointerId === mq.pid) endMQ(true); }, true);
  window.addEventListener('pointercancel', e => { if (mq && e.pointerId === mq.pid) endMQ(false); }, true);
  tlWrap.addEventListener('touchmove', e => { if (mq && e.cancelable) e.preventDefault(); }, { passive: false });
  tlWrap.addEventListener('dblclick', e => { if (MQ) { e.preventDefault(); e.stopPropagation(); } }, true);
  btnMQ.addEventListener('click', () => { if (!planLive()) { snack('请先打开一个计划'); return; } setMQ(!MQ); });

  const hostExit = window.exitSelect;
  window.exitSelect = function () { if (MQ) setMQ(false); endMQ(false); hostExit(); };
  const hostToggle = window.toggleSelectMode;
  window.toggleSelectMode = function (f) { const v = (f === undefined || f === null) ? !selectMode : f; hostToggle(f); setMQ(v && planLive()); };

  const dlg = document.createElement('div');
  dlg.className = 'dlg'; dlg.id = 'dlgEdit'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', '批量改写');
  dlg.innerHTML = `
<div class="dlg-scrim"></div>
<div class="dlg-panel" style="width:min(720px,100%)">
  <button class="ib st dlg-x" id="edClose" type="button" title="关闭">${svg(P.x)}</button>
  <div class="dlg-scroll">
  <h2>批量改写</h2>
  <p class="sub">对圈选或多选中的日程统一调整<b>时间、颜色与内容</b>。先按颜色筛出要动的部分，改动实时预览，应用后可一键撤销。</p>
  <div class="bt-sec first">
    <div class="bt-h"><span class="bt-n">1</span>按颜色筛选要改写的日程</div>
    <div class="jump-chips" style="margin-top:0">
      <button class="st" id="edCatAll" type="button">全选</button>
      <button class="st" id="edCatNone" type="button">全不选</button>
      <button class="st" id="edCatInv" type="button">反选</button>
    </div>
    <div class="chips" id="edCats" style="margin-top:10px"></div>
  </div>
  <div class="bt-sec">
    <div class="bt-h"><span class="bt-n">2</span>时间</div>
    <div class="seg" id="edTimeMode">
      <button data-tm="keep" class="st on" type="button">不变</button>
      <button data-tm="shift" class="st" type="button">整体平移</button>
      <button data-tm="set" class="st" type="button">设为时段</button>
      <button data-tm="dur" class="st" type="button">统一时长</button>
    </div>
    <div class="bt-body" id="edShiftWrap" hidden>
      <div class="bt-opts"><div class="ctl"><span class="cl">平移</span><input type="number" id="edShift" class="ed-num" step="5" value="0"><span class="cl">分钟</span></div></div>
      <div class="jump-chips" id="edShiftQuick">
        <button class="st" type="button" data-d="-120">−2h</button><button class="st" type="button" data-d="-60">−1h</button>
        <button class="st" type="button" data-d="-30">−30m</button><button class="st" type="button" data-d="-15">−15m</button>
        <button class="st" type="button" data-d="15">+15m</button><button class="st" type="button" data-d="30">+30m</button>
        <button class="st" type="button" data-d="60">+1h</button><button class="st" type="button" data-d="120">+2h</button>
      </div>
    </div>
    <div class="bt-body" id="edSetWrap" hidden>
      <div class="two">
        <div><span class="flabel">开始</span><div class="sfield"><select id="edFrom"></select><i>${svg(P.caret)}</i></div></div>
        <div><span class="flabel">结束</span><div class="sfield"><select id="edTo"></select><i>${svg(P.caret)}</i></div></div>
      </div>
    </div>
    <div class="bt-body" id="edDurWrap" hidden>
      <div class="bt-opts"><div class="ctl"><span class="cl">时长</span><input type="number" id="edDur" class="ed-num" min="5" step="5" value="60"><span class="cl">分钟</span></div></div>
      <div class="jump-chips" id="edDurQuick">
        <button class="st" type="button" data-v="30">30分</button><button class="st" type="button" data-v="60">1小时</button>
        <button class="st" type="button" data-v="90">1.5小时</button><button class="st" type="button" data-v="120">2小时</button>
        <button class="st" type="button" data-v="240">4小时</button><button class="st" type="button" data-v="480">8小时</button>
      </div>
    </div>
    <div class="bt-body">
      <div class="bt-opts"><div class="ctl"><span class="cl">日期偏移</span><input type="number" id="edDay" class="ed-num" step="1" value="0"><span class="cl">天</span></div></div>
      <p class="bt-note">正数往后、负数往前，0 表示不改日期。时间平移与日期偏移可叠加使用。</p>
    </div>
  </div>
  <div class="bt-sec">
    <div class="bt-h"><span class="bt-n">3</span>颜色与内容</div>
    <div class="bt-opts">
      <div class="ctl"><span class="cl">分类颜色</span><span class="selwrap"><select id="edCat"></select><i>${svg(P.caret)}</i></span></div>
      <div class="ctl"><span class="cl">标题</span><span class="selwrap"><select id="edTitleMode">
        <option value="keep">不变</option><option value="set">替换为</option><option value="pre">加前缀</option><option value="suf">加后缀</option><option value="rep">查找替换</option>
      </select><i>${svg(P.caret)}</i></span></div>
    </div>
    <div class="bt-body" id="edTitleWrap" hidden><div class="ofield"><input type="text" id="edTitle" maxlength="60" placeholder=" "><label for="edTitle">标题文本</label></div></div>
    <div class="bt-body" id="edFindWrap" hidden>
      <div class="two">
        <div class="ofield"><input type="text" id="edFind" maxlength="60" placeholder=" "><label for="edFind">查找</label></div>
        <div class="ofield"><input type="text" id="edRepl" maxlength="60" placeholder=" "><label for="edRepl">替换为</label></div>
      </div>
    </div>
    <div class="bt-body">
      <div class="bt-opts"><div class="ctl"><span class="cl">备注</span><span class="selwrap"><select id="edNoteMode">
        <option value="keep">不变</option><option value="set">替换为</option><option value="app">追加一行</option>
      </select><i>${svg(P.caret)}</i></span></div></div>
      <div class="ofield" id="edNoteWrap" hidden style="margin-top:10px"><textarea id="edNote" rows="2" placeholder=" "></textarea><label for="edNote">备注文本</label></div>
    </div>
  </div>
  <div class="bt-sec">
    <div class="bt-h"><span class="bt-n">4</span>预览</div>
    <div class="bt-summary" id="edSummary"></div>
    <div class="bt-list" id="edList" style="max-height:230px"></div>
  </div>
  </div>
  <div class="dlg-actions">
    <button class="btn btn-text st" id="edCancel" type="button">取消</button>
    <button class="btn btn-filled st" id="edApply" type="button">${svg(P.editNote)}<span id="edApplyLabel">改写</span></button>
  </div>
</div>`;
  document.body.appendChild(dlg);
  dlg.querySelector('.dlg-scrim').addEventListener('click', closeDlg);

  function timeOptions(s, val, isEnd) {
    const o = [];
    for (let m = isEnd ? 5 : 0; m <= (isEnd ? 1440 : 1435); m += 5) o.push(m);
    if (!o.includes(val)) { o.push(val); o.sort((a, b) => a - b); }
    s.innerHTML = o.map(m => `<option value="${m}">${min2str(m)}</option>`).join('');
    s.value = String(val);
  }
  function openED() {
    if (!planLive()) { snack('请先打开一个计划'); return; }
    if (!sel.size) { snack('先圈选或多选一些日程'); return; }
    const inSel = plan.events.filter(e => sel.has(e.id));
    const present = CAT_KEYS.filter(k => inSel.some(e => e.cat === k));
    ED = { cats: new Set(present), tm: 'keep', shift: 0, from: 540, to: 600, dur: 60, day: 0, cat: '', ttm: 'keep', title: '', find: '', repl: '', nm: 'keep', note: '' };
    const first = inSel.slice().sort((a, b) => a.start - b.start)[0];
    if (first) { ED.from = first.start; ED.to = first.end; ED.dur = Math.max(5, first.end - first.start); }
    timeOptions(el('edFrom'), ED.from, false); timeOptions(el('edTo'), ED.to, true);
    el('edShift').value = 0; el('edDur').value = ED.dur; el('edDay').value = 0;
    el('edCat').innerHTML = '<option value="">保持不变</option>' + CAT_KEYS.map(k => `<option value="${k}">统一为「${CATS[k].n}」</option>`).join('');
    el('edCat').value = ''; el('edTitleMode').value = 'keep'; el('edNoteMode').value = 'keep';
    el('edTitle').value = ''; el('edFind').value = ''; el('edRepl').value = ''; el('edNote').value = '';
    $$('#edTimeMode button').forEach(b => b.classList.toggle('on', b.dataset.tm === 'keep'));
    edSync(); openDlg('dlgEdit');
  }
  function edTargets() { return planLive() ? plan.events.filter(e => sel.has(e.id) && ED.cats.has(e.cat)) : []; }
  function edCalc(e) {
    let s = e.start, en = e.end, dur = en - s, skipped = false;
    if (ED.tm === 'shift') { const d = ED.shift | 0; s = clamp(s + d, 0, 1439); en = clamp(s + dur, 1, 1440); if (en <= s) en = Math.min(1440, s + 5); }
    else if (ED.tm === 'set') { s = ED.from; en = ED.to > s ? ED.to : Math.min(1440, s + 15); }
    else if (ED.tm === 'dur') { en = clamp(s + Math.max(5, ED.dur | 0), 1, 1440); }
    let date = e.date;
    if (ED.day) { const nd = addDays(parseD(e.date), ED.day | 0); if (nd.getFullYear() >= 1 && nd.getFullYear() <= 9999) date = fmtD(nd); else skipped = true; }
    let title = e.title || '';
    if (ED.ttm === 'set') title = ED.title;
    else if (ED.ttm === 'pre') title = (ED.title + title).slice(0, 60);
    else if (ED.ttm === 'suf') title = (title + ED.title).slice(0, 60);
    else if (ED.ttm === 'rep' && ED.find) title = title.split(ED.find).join(ED.repl).slice(0, 60);
    let note = e.note || '';
    if (ED.nm === 'set') note = ED.note;
    else if (ED.nm === 'app') note = ED.note ? (note ? note + '\n' : '') + ED.note : note;
    return { date, start: s, end: en, cat: ED.cat || e.cat, title, note, skipped };
  }
  function edSync() {
    if (!ED || !planLive()) return;
    const inSel = plan.events.filter(e => sel.has(e.id));
    const counts = {}; inSel.forEach(e => counts[e.cat] = (counts[e.cat] || 0) + 1);
    el('edCats').innerHTML = CAT_KEYS.filter(k => counts[k]).map(k => {
      const on = ED.cats.has(k);
      return `<button class="chip st${on ? ' on' : ' off'}" type="button" data-edcat="${k}" aria-pressed="${on}"><span class="cd" style="background:${pal(k).a}"></span>${CATS[k].n}<span class="n">${counts[k]}</span></button>`;
    }).join('') || '<span class="chip-empty">没有选中的日程</span>';
    el('edShiftWrap').hidden = ED.tm !== 'shift';
    el('edSetWrap').hidden = ED.tm !== 'set';
    el('edDurWrap').hidden = ED.tm !== 'dur';
    el('edTitleWrap').hidden = !(ED.ttm === 'set' || ED.ttm === 'pre' || ED.ttm === 'suf');
    el('edFindWrap').hidden = ED.ttm !== 'rep';
    el('edNoteWrap').hidden = ED.nm === 'keep';
    const tg = edTargets();
    let nT = 0, nC = 0, nX = 0, nD = 0, skip = 0;
    const calc = tg.map(e => {
      const r = edCalc(e);
      if (r.start !== e.start || r.end !== e.end) nT++;
      if (r.cat !== e.cat) nC++;
      if ((r.title || '') !== (e.title || '')) nX++;
      if (r.date !== e.date) nD++;
      if (r.skipped) skip++;
      return { e, r };
    });
    const rows = calc.slice(0, 80).map(({ e, r }) => {
      const tCh = r.start !== e.start || r.end !== e.end, cCh = r.cat !== e.cat, xCh = (r.title || '') !== (e.title || ''), dCh = r.date !== e.date;
      const d = parseD(r.date);
      return `<div class="ed-row">
        <span class="dt num">${r.date}${dCh ? '<em>偏移</em>' : ''}<i>${WD[d.getDay()]}</i></span>
        <span class="cd" style="background:${pal(r.cat).a}"></span>
        <span class="mn">
          <b>${xCh ? `<span class="old">${esc(dispTitle(e))}</span> → ${esc(r.title || '（无标题）')}` : esc(dispTitle(e))}</b>
          <span class="num">${tCh ? `<span class="old">${min2str(e.start)}–${min2str(e.end)}</span> → ${min2str(r.start)}–${min2str(r.end)} · ${fmtDur(r.end - r.start)}` : `${min2str(e.start)}–${min2str(e.end)} · ${fmtDur(e.end - e.start)}`}${cCh ? ` · ${CATS[e.cat].n} → ${CATS[r.cat].n}` : ''}</span>
        </span></div>`;
    }).join('');
    el('edList').innerHTML = rows + (calc.length > 80 ? `<div class="ed-row more">仅预览前 80 项，共 ${calc.length} 项</div>` : '');
    const filtered = inSel.length - tg.length;
    el('edSummary').innerHTML = tg.length
      ? `<span>将改写 <b class="num">${tg.length}</b> 项</span><span>已选 <span class="num">${inSel.length}</span> 项</span>`
        + (filtered ? `<span>颜色筛掉 <span class="num">${filtered}</span></span>` : '')
        + (nT ? `<span>改时间 <b class="num">${nT}</b></span>` : '')
        + (nD ? `<span>改日期 <b class="num">${nD}</b></span>` : '')
        + (nC ? `<span>换颜色 <b class="num">${nC}</b></span>` : '')
        + (nX ? `<span>改标题 <b class="num">${nX}</b></span>` : '')
        + (skip ? `<span class="warn">${skip} 项超出年份范围，日期保持不变</span>` : '')
        + (!nT && !nC && !nX && !nD && ED.nm === 'keep' ? '<span class="warn">当前设置不会改变任何内容</span>' : '')
      : '<span class="err">没有匹配的日程 —— 请在上方勾选至少一种颜色</span>';
    const changed = tg.length && (nT || nC || nX || nD || ED.nm !== 'keep');
    el('edApply').disabled = !changed;
    el('edApplyLabel').textContent = changed ? `改写 ${tg.length} 项` : '改写';
  }
  function applyED() {
    const tg = edTargets();
    if (!tg.length) { snack('没有匹配的日程'); return; }
    pushHistory();
    let n = 0;
    tg.forEach(e => {
      const r = edCalc(e);
      e.date = r.date; e.start = r.start; e.end = r.end; e.cat = r.cat; e.title = r.title; e.note = r.note;
      ensureRangeFor(plan, r.date); n++;
    });
    touch(); closeDlg(); render();
    snack(`已批量改写 ${n} 项日程`, { label: '撤销', fn: undo });
  }

  btnED.addEventListener('click', openED);
  el('edClose').addEventListener('click', closeDlg);
  el('edCancel').addEventListener('click', closeDlg);
  el('edApply').addEventListener('click', applyED);
  el('edCats').addEventListener('click', e => { const b = e.target.closest('[data-edcat]'); if (!b) return; const k = b.dataset.edcat; ED.cats.has(k) ? ED.cats.delete(k) : ED.cats.add(k); edSync(); });
  el('edCatAll').addEventListener('click', () => { plan.events.filter(x => sel.has(x.id)).forEach(x => ED.cats.add(x.cat)); edSync(); });
  el('edCatNone').addEventListener('click', () => { ED.cats.clear(); edSync(); });
  el('edCatInv').addEventListener('click', () => { const ks = [...new Set(plan.events.filter(x => sel.has(x.id)).map(x => x.cat))]; ks.forEach(k => ED.cats.has(k) ? ED.cats.delete(k) : ED.cats.add(k)); edSync(); });
  el('edTimeMode').addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (!b) return; ED.tm = b.dataset.tm; $$('#edTimeMode button').forEach(x => x.classList.toggle('on', x === b)); edSync(); });
  el('edShift').addEventListener('input', e => { ED.shift = parseInt(e.target.value, 10) || 0; edSync(); });
  el('edShiftQuick').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; ED.shift = (ED.shift | 0) + (+b.dataset.d); el('edShift').value = ED.shift; edSync(); });
  el('edFrom').addEventListener('change', e => { ED.from = +e.target.value; edSync(); });
  el('edTo').addEventListener('change', e => { ED.to = +e.target.value; edSync(); });
  el('edDur').addEventListener('input', e => { ED.dur = Math.max(5, parseInt(e.target.value, 10) || 5); edSync(); });
  el('edDurQuick').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; ED.dur = +b.dataset.v; el('edDur').value = ED.dur; edSync(); });
  el('edDay').addEventListener('input', e => { ED.day = parseInt(e.target.value, 10) || 0; edSync(); });
  el('edCat').addEventListener('change', e => { ED.cat = e.target.value; edSync(); });
  el('edTitleMode').addEventListener('change', e => { ED.ttm = e.target.value; edSync(); });
  el('edTitle').addEventListener('input', e => { ED.title = e.target.value; edSync(); });
  el('edFind').addEventListener('input', e => { ED.find = e.target.value; edSync(); });
  el('edRepl').addEventListener('input', e => { ED.repl = e.target.value; edSync(); });
  el('edNoteMode').addEventListener('change', e => { ED.nm = e.target.value; edSync(); });
  el('edNote').addEventListener('input', e => { ED.note = e.target.value; edSync(); });

  document.addEventListener('keydown', e => {
    const t = (document.activeElement && document.activeElement.tagName) || '';
    if (e.key === 'Escape' && mq) { endMQ(false); e.stopPropagation(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(t) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (currentDlg && currentDlg !== 'dlgEdit') return;
    if (e.key === 'q' || e.key === 'Q') { if (screen === 'planner' && planLive()) { setMQ(!MQ); e.preventDefault(); } }
    if ((e.key === 'e' || e.key === 'E') && screen === 'planner' && sel.size && !currentDlg) { openED(); e.preventDefault(); }
  }, true);

  const helpCol = document.querySelector('#dlgHelp .help-cols > div');
  if (helpCol && !el('mqHelpRow')) {
    const h = document.createElement('div');
    h.id = 'mqHelpRow';
    h.innerHTML = `<h3 style="margin-top:16px">圈选与批量改写</h3>
      <div class="krow"><span>工具条「多选」或按 <kbd>Q</kbd>，拖出红框选中日程</span></div>
      <div class="krow"><span>按住 <kbd>Shift</kbd> 拖框可追加到已有选择</span></div>
      <div class="krow"><span>拖到边缘会自动连续滚动，松手才停</span></div>
      <div class="krow"><span>选中后点「批量改写」或按 <kbd>E</kbd>：按颜色筛选，统一改时间·颜色·内容</span></div>`;
    helpCol.appendChild(h);
  }
  renderBulk();
})();
