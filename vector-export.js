/* ChronoGrid · 矢量导出：真实矢量 PDF / SVG，文字与图形可无限放大 */
(function () {
  'use strict';
  if (typeof el !== 'function' || typeof planLive !== 'function' || typeof rangeDays !== 'function') return;
  const st = document.createElement('style');
  st.textContent = `
#exportMenu .vx{position:relative}
#exportMenu .vx .tagv{margin-left:auto;font-size:10px;font-weight:700;letter-spacing:.4px;padding:2px 7px;border-radius:7px;background:linear-gradient(135deg,#0B57D0,#00A3A3);color:#fff}
#exportMenu .vx.legacy .tagv{background:var(--s4);color:var(--on-var)}
#exportMenu .mnote{padding:8px 16px 10px;font-size:11px;line-height:1.6;color:var(--on-dim);border-top:1px solid var(--outline-var);margin-top:6px}
#exportMenu .mnote b{color:var(--primary)}
`;
  document.head.appendChild(st);
  const DW = 1123, DH = 794, PW = 841.89, PH = 595.28, K = PW / DW;
  const PAD = 28, TOP = 26, DATEW = 78;
  const TITLE_FS = 20, RULER_Y = 62, RULER_H = 20, BODY_Y = 84;
  const LANE = 13, PADY = 2.5, BUDGET = DH - BODY_Y - 46;
  const X = v => v * K, Y = v => PH - v * K, S = v => v * K;
  const f = n => (Math.round(n * 1000) / 1000).toString();
  const hex2rgb = h => { const s = String(h).replace('#', ''); return [parseInt(s.slice(0,2),16)/255, parseInt(s.slice(2,4),16)/255, parseInt(s.slice(4,6),16)/255]; };
  const rg = h => hex2rgb(h).map(v => f(v)).join(' ') + ' rg';
  const RG = h => hex2rgb(h).map(v => f(v)).join(' ') + ' RG';
  const escA = s => String(s).split('\\').join('\\\\').split('(').join('\\(').split(')').join('\\)');
  const hex16 = s => { let o = ''; for (let i = 0; i < s.length; i++) o += s.charCodeAt(i).toString(16).padStart(4,'0'); return o.toUpperCase(); };
  const isA = c => c.charCodeAt(0) >= 32 && c.charCodeAt(0) <= 126;
  const wA = (c, fs) => {
    if (c >= '0' && c <= '9') return fs * .556;
    if (c === ':' || c === '.' || c === ' ' || c === '/') return fs * .278;
    if (c === '-') return fs * .333;
    if (c >= 'A' && c <= 'Z') return fs * .667;
    return fs * .5;
  };
  const measure = (s, fs) => { let w = 0; for (const c of String(s)) w += isA(c) ? wA(c, fs) : fs; return w; };
  function text(x, yBase, fs, str, color, bold) {
    str = String(str == null ? '' : str);
    if (!str) return '';
    let ops = '', cx = x, run = '', mode = null, runX = x;
    const flush = () => {
      if (!run) return;
      const size = f(S(fs)), px = f(X(runX)), py = f(Y(yBase)), col = rg(color);
      if (mode === 'a') ops += `BT ${col} /${bold ? 'F3' : 'F1'} ${size} Tf 1 0 0 1 ${px} ${py} Tm (${escA(run)}) Tj ET\n`;
      else { const b = bold ? `2 Tr ${f(S(fs) * .035)} w ` : ''; ops += `BT ${col} ${RG(color)} /F2 ${size} Tf ${b}1 0 0 1 ${px} ${py} Tm <${hex16(run)}> Tj ${bold ? '0 Tr ' : ''}ET\n`; }
      run = '';
    };
    for (const c of str) { const m = isA(c) ? 'a' : 'c'; if (mode !== m) { flush(); mode = m; runX = cx; } run += c; cx += m === 'a' ? wA(c, fs) : fs; }
    flush();
    return ops;
  }
  const rect = (x, y, w, h, color) => (w <= 0 || h <= 0) ? '' : `${rg(color)} ${f(X(x))} ${f(Y(y + h))} ${f(S(w))} ${f(S(h))} re f\n`;
  const line = (x1, y1, x2, y2, color, lw) => `${RG(color)} ${f(S(lw || .5))} w ${f(X(x1))} ${f(Y(y1))} m ${f(X(x2))} ${f(Y(y2))} l S\n`;
  const clip = (x, y, w, h, inner) => `q ${f(X(x))} ${f(Y(y + h))} ${f(S(w))} ${f(S(h))} re W n\n${inner}Q\n`;
  function model(p) {
    const v = p.view, days = rangeDays(v), b = rangeBounds(v), h0 = b[0], h1 = b[1], hours = h1 - h0;
    const set = new Set(days.map(fmtD));
    const on = k => p.catVis[k] !== false;
    const evs = p.events.filter(e => on(e.cat) && set.has(e.date) && e.end > h0 * 60 && e.start < h1 * 60);
    const rows = days.map(d => {
      const ds = fmtD(d);
      const l = lanesFor(evs.filter(e => e.date === ds).map(e => Object.assign({}, e)));
      return { d, ds, items: l.items, h: Math.max(LANE + PADY * 2, l.lanes * LANE + PADY * 2), wk: d.getDay() === 0 || d.getDay() === 6 };
    });
    const byCat = {};
    evs.forEach(e => byCat[e.cat] = (byCat[e.cat] || 0) + (Math.min(e.end, h1 * 60) - Math.max(e.start, h0 * 60)));
    return { v, days, h0, h1, hours, rows, evs, byCat, trackX: PAD + DATEW, trackW: DW - PAD * 2 - DATEW };
  }
  function paginate(rows) {
    const out = []; let cur = [], used = 0;
    rows.forEach(r => { if (used + r.h > BUDGET && cur.length) { out.push(cur); cur = []; used = 0; } cur.push(r); used += r.h; });
    if (cur.length) out.push(cur);
    return out.length ? out : [[]];
  }
  function pageOps(p, M, rows, pi, total) {
    let o = rect(0, 0, DW, DH, '#FFFFFF');
    o += text(PAD, TOP + TITLE_FS * .82, TITLE_FS, p.name, '#000000', true);
    let y = BODY_Y;
    rows.forEach(r => {
      if (r.ds === TODAY) o += rect(PAD, y, DW - PAD * 2, r.h, '#F0F6FF');
      else if (r.wk) o += rect(PAD, y, DW - PAD * 2, r.h, '#F8F9FA');
      y += r.h;
    });
    const bodyH = y - BODY_Y;
    for (let h = 0; h <= M.hours; h++) {
      const gx = M.trackX + M.trackW * h / M.hours;
      o += line(gx, BODY_Y, gx, BODY_Y + bodyH, h % 6 === 0 ? '#DADCE0' : '#EDEFF1', h % 6 === 0 ? .6 : .4);
    }
    o += line(PAD, BODY_Y - .5, DW - PAD, BODY_Y - .5, '#BDC1C6', .8);
    o += line(M.trackX, BODY_Y, M.trackX, BODY_Y + bodyH, '#DADCE0', .6);
    o += text(PAD + 2, RULER_Y + 13, 8.5, '日期 ↓ / 时间 →', '#5F6368', false);
    for (let h = M.h0; h < M.h1; h++) {
      const gx = M.trackX + M.trackW * (h - M.h0) / M.hours;
      o += line(gx, RULER_Y, gx, RULER_Y + RULER_H, h % 6 === 0 ? '#BDC1C6' : '#E8EAED', .5);
      o += text(gx + 3, RULER_Y + 13, 8, String(h).padStart(2, '0'), h % 6 === 0 ? '#3C4043' : '#5F6368', h % 6 === 0);
    }
    y = BODY_Y;
    rows.forEach(r => {
      o += line(PAD, y + r.h, DW - PAD, y + r.h, '#EDEFF1', .4);
      const cy = y + r.h / 2;
      o += text(PAD + 2, cy + 3, 8, (r.d.getMonth() + 1) + '月', '#80868B', false);
      o += text(PAD + 24, cy + 3.4, 10, String(r.d.getDate()), r.ds === TODAY ? '#1A73E8' : '#202124', true);
      o += text(PAD + 44, cy + 3, 8, WD[r.d.getDay()], '#5F6368', false);
      r.items.forEach(e => {
        const s = clamp(e.start, M.h0 * 60, M.h1 * 60), en = clamp(e.end, M.h0 * 60, M.h1 * 60);
        const bx = M.trackX + M.trackW * (s - M.h0 * 60) / (M.hours * 60);
        const bw = Math.max(1.2, M.trackW * (en - s) / (M.hours * 60) - 1);
        const by = y + PADY + e._lane * LANE, bh = LANE - 2, c = CATS[e.cat].P;
        o += rect(bx, by, bw, bh, c.f);
        o += rect(bx, by, Math.min(1.6, bw), bh, c.a);
        const label = dispTitle(e), tm = min2str(e.start) + '–' + min2str(e.end);
        const tw = measure(tm, 6.6), avail = bw - 6;
        let inner = '';
        if (avail > tw + 14) { inner += text(bx + 4, by + bh / 2 + 2.6, 7.6, label, c.t, true); inner += text(bx + bw - 3 - tw, by + bh / 2 + 2.3, 6.6, tm, c.t, false); }
        else if (avail > 10) inner += text(bx + 4, by + bh / 2 + 2.6, 7.6, label, c.t, true);
        o += clip(bx + 1.6, by, bw - 1.6, bh, inner);
      });
      y += r.h;
    });
    if (pi === 0) {
      let lx = PAD;
      CAT_KEYS.filter(k => M.byCat[k]).forEach(k => {
        o += rect(lx, DH - 42, 7, 7, CATS[k].P.a);
        const lbl = CATS[k].n + ' ' + fmtDurShort(M.byCat[k]);
        o += text(lx + 11, DH - 36, 9, lbl, '#3C4043', false);
        lx += 11 + measure(lbl, 9) + 16;
      });
    }
    const pg = '第 ' + (pi + 1) + ' / ' + total + ' 页';
    o += text(DW - PAD - measure(pg, 8.5), DH - 16, 8.5, pg, '#80868B', false);
    o += text(PAD, DH - 16, 8.5, '矢量导出 · 文字与图形均可无限放大', '#9AA0A6', false);
    return o;
  }
  function buildPdf(p) {
    const M = model(p), pages = paginate(M.rows), objs = [];
    const add = s => { objs.push(s); return objs.length; };
    const catalog = add(''), pagesId = add('');
    const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const f3 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const fd = add('<< /Type /FontDescriptor /FontName /STSong-Light /Flags 4 /FontBBox [-25 -254 1000 880] /ItalicAngle 0 /Ascent 880 /Descent -254 /CapHeight 880 /StemV 93 >>');
    const desc = add('<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 2 >> /FontDescriptor ' + fd + ' 0 R /DW 1000 >>');
    const f2 = add('<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [' + desc + ' 0 R] >>');
    const res = '<< /Font << /F1 ' + f1 + ' 0 R /F2 ' + f2 + ' 0 R /F3 ' + f3 + ' 0 R >> >>';
    const kids = [];
    pages.forEach((rows, i) => {
      const ops = pageOps(p, M, rows, i, pages.length);
      const cid = add('<< /Length ' + ops.length + ' >>\nstream\n' + ops + 'endstream');
      kids.push(add('<< /Type /Page /Parent ' + pagesId + ' 0 R /MediaBox [0 0 ' + f(PW) + ' ' + f(PH) + '] /Resources ' + res + ' /Contents ' + cid + ' 0 R >>'));
    });
    objs[catalog - 1] = '<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>';
    objs[pagesId - 1] = '<< /Type /Pages /Kids [' + kids.map(k => k + ' 0 R').join(' ') + '] /Count ' + kids.length + ' >>';
    let out = '%PDF-1.4\n'; const offs = [];
    objs.forEach((body, i) => { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + body + '\nendobj\n'; });
    const xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
    offs.forEach(o => { out += String(o).padStart(10, '0') + ' 00000 n \n'; });
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + catalog + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    return { bytes: new TextEncoder().encode(out), pages: pages.length, events: M.evs.length };
  }
  function buildSvg(p) {
    const M = model(p), H = BODY_Y + M.rows.reduce((s, r) => s + r.h, 0) + 56;
    const e = s => String(s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;');
    let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + DW + '" height="' + H + '" viewBox="0 0 ' + DW + ' ' + H + '" font-family="Noto Sans SC,PingFang SC,Microsoft YaHei,sans-serif"><rect width="' + DW + '" height="' + H + '" fill="#fff"/>';
    s += '<text x="' + PAD + '" y="' + (TOP + 16) + '" font-size="20" font-weight="700" fill="#000">' + e(p.name) + '</text>';
    s += '<text x="' + (PAD + 2) + '" y="' + (RULER_Y + 13) + '" font-size="8.5" fill="#5F6368">日期 ↓ / 时间 →</text>';
    for (let h = M.h0; h < M.h1; h++) {
      const gx = M.trackX + M.trackW * (h - M.h0) / M.hours;
      s += '<line x1="' + gx + '" y1="' + RULER_Y + '" x2="' + gx + '" y2="' + (RULER_Y + RULER_H) + '" stroke="' + (h % 6 === 0 ? '#BDC1C6' : '#E8EAED') + '" stroke-width=".5"/>';
      s += '<text x="' + (gx + 3) + '" y="' + (RULER_Y + 13) + '" font-size="8" fill="' + (h % 6 === 0 ? '#3C4043' : '#5F6368') + '">' + String(h).padStart(2, '0') + '</text>';
    }
    s += '<line x1="' + PAD + '" y1="' + (BODY_Y - .5) + '" x2="' + (DW - PAD) + '" y2="' + (BODY_Y - .5) + '" stroke="#BDC1C6" stroke-width=".8"/>';
    let y = BODY_Y; const totalH = M.rows.reduce((a, r) => a + r.h, 0);
    M.rows.forEach(r => {
      if (r.ds === TODAY) s += '<rect x="' + PAD + '" y="' + y + '" width="' + (DW - PAD * 2) + '" height="' + r.h + '" fill="#F0F6FF"/>';
      else if (r.wk) s += '<rect x="' + PAD + '" y="' + y + '" width="' + (DW - PAD * 2) + '" height="' + r.h + '" fill="#F8F9FA"/>';
      y += r.h;
    });
    for (let h = 0; h <= M.hours; h++) {
      const gx = M.trackX + M.trackW * h / M.hours;
      s += '<line x1="' + gx + '" y1="' + BODY_Y + '" x2="' + gx + '" y2="' + (BODY_Y + totalH) + '" stroke="' + (h % 6 === 0 ? '#DADCE0' : '#EDEFF1') + '" stroke-width="' + (h % 6 === 0 ? .6 : .4) + '"/>';
    }
    y = BODY_Y; let cid = 0;
    M.rows.forEach(r => {
      s += '<line x1="' + PAD + '" y1="' + (y + r.h) + '" x2="' + (DW - PAD) + '" y2="' + (y + r.h) + '" stroke="#EDEFF1" stroke-width=".4"/>';
      const cy = y + r.h / 2 + 3;
      s += '<text x="' + (PAD + 2) + '" y="' + cy + '" font-size="8" fill="#80868B">' + (r.d.getMonth() + 1) + '月</text>';
      s += '<text x="' + (PAD + 24) + '" y="' + (cy + .4) + '" font-size="10" font-weight="700" fill="' + (r.ds === TODAY ? '#1A73E8' : '#202124') + '">' + r.d.getDate() + '</text>';
      s += '<text x="' + (PAD + 44) + '" y="' + cy + '" font-size="8" fill="#5F6368">' + WD[r.d.getDay()] + '</text>';
      r.items.forEach(ev => {
        const a = clamp(ev.start, M.h0 * 60, M.h1 * 60), b = clamp(ev.end, M.h0 * 60, M.h1 * 60);
        const bx = M.trackX + M.trackW * (a - M.h0 * 60) / (M.hours * 60);
        const bw = Math.max(1.2, M.trackW * (b - a) / (M.hours * 60) - 1);
        const by = y + PADY + ev._lane * LANE, bh = LANE - 2, c = CATS[ev.cat].P, id = 'vc' + (cid++);
        s += '<defs><clipPath id="' + id + '"><rect x="' + (bx + 1.6) + '" y="' + by + '" width="' + Math.max(0, bw - 1.6) + '" height="' + bh + '"/></clipPath></defs>';
        s += '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" fill="' + c.f + '"/><rect x="' + bx + '" y="' + by + '" width="' + Math.min(1.6, bw) + '" height="' + bh + '" fill="' + c.a + '"/>';
        const tm = min2str(ev.start) + '–' + min2str(ev.end), tw = measure(tm, 6.6);
        s += '<g clip-path="url(#' + id + ')"><text x="' + (bx + 4) + '" y="' + (by + bh / 2 + 2.6) + '" font-size="7.6" font-weight="700" fill="' + c.t + '">' + e(dispTitle(ev)) + '</text>';
        if (bw - 6 > tw + 14) s += '<text x="' + (bx + bw - 3 - tw) + '" y="' + (by + bh / 2 + 2.3) + '" font-size="6.6" fill="' + c.t + '">' + tm + '</text>';
        s += '</g>';
      });
      y += r.h;
    });
    let lx = PAD;
    CAT_KEYS.filter(k => M.byCat[k]).forEach(k => {
      const lbl = CATS[k].n + ' ' + fmtDurShort(M.byCat[k]);
      s += '<rect x="' + lx + '" y="' + (H - 40) + '" width="7" height="7" fill="' + CATS[k].P.a + '"/><text x="' + (lx + 11) + '" y="' + (H - 34) + '" font-size="9" fill="#3C4043">' + e(lbl) + '</text>';
      lx += 11 + measure(lbl, 9) + 16;
    });
    s += '<text x="' + PAD + '" y="' + (H - 14) + '" font-size="8.5" fill="#9AA0A6">矢量导出 · 文字与图形均可无限放大</text></svg>';
    return { svg: s, rows: M.rows.length, events: M.evs.length };
  }
  const fname = p => 'ChronoGrid_' + safeName(p.name) + '_' + fmtD(parseD(p.view.start)) + '_' + fmtD(parseD(computeEnd(p.view)));
  function save(name, data, mime) {
    const b = new Blob([data], { type: mime }), u = URL.createObjectURL(b);
    const a = document.createElement('a'); a.href = u; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
  }
  function guard() {
    if (!planLive()) { snack('请先打开一个计划'); return null; }
    if (!plan.events.length) { snack('本计划还没有日程'); return null; }
    return plan;
  }
  function doPrintVec() {
    const p = guard(); if (!p) return;
    if (typeof buildPages === 'function' && typeof openPrintFallback === 'function') {
      openPrintFallback(buildPages(p));
      snack('已打开打印视图 · 点「打印」选「另存为 PDF」，得到字体内嵌的矢量 PDF');
      return;
    }
    const r = buildSvg(p), w = window.open('', '_blank');
    if (!w) { snack('浏览器拦截了新窗口，请允许弹窗'); return; }
    w.document.write('<!DOCTYPE html><meta charset="utf-8"><title>矢量打印</title><style>@page{size:A4 landscape;margin:8mm}body{margin:0;background:#fff}svg{display:block;width:100%;height:auto}.bar{position:sticky;top:0;padding:10px 14px;background:#131314;color:#E3E3E3;font:13px/1.5 system-ui}.bar button{margin-left:12px;height:32px;padding:0 14px;border:0;border-radius:16px;background:#A8C7FA;color:#062E6F;font-weight:600;cursor:pointer}@media print{.bar{display:none}}</style><div class="bar">矢量打印视图 · 选「另存为 PDF」<button onclick="print()">打印 / 另存为 PDF</button></div>' + r.svg);
    w.document.close();
  }
  function doVecPdf() {
    const p = guard(); if (!p) return;
    try {
      const r = buildPdf(p);
      save(fname(p) + '_矢量.pdf', r.bytes, 'application/pdf');
      snack('已导出矢量 PDF · ' + r.pages + ' 页 / ' + r.events + ' 项 · 可无限放大', { label: '中文异常？', fn: doPrintVec });
    } catch (err) { snack('矢量 PDF 失败，已改用打印矢量', { label: '打印矢量', fn: doPrintVec }); }
  }
  function doSvg() {
    const p = guard(); if (!p) return;
    try {
      const r = buildSvg(p);
      save(fname(p) + '.svg', r.svg, 'image/svg+xml;charset=utf-8');
      snack('已导出 SVG · ' + r.rows + ' 天 / ' + r.events + ' 项 · 浏览器打开可无限放大');
    } catch (err) { snack('SVG 导出失败：' + (err && err.message || '未知错误')); }
  }
  function mount() {
    const menu = el('exportMenu');
    if (!menu || el('exPdfVec')) return;
    const legacy = el('exPdf');
    if (legacy && !legacy.classList.contains('vx')) {
      legacy.classList.add('vx', 'legacy');
      legacy.innerHTML = legacy.innerHTML.replace('PDF · A4 横向表格', 'PDF · 位图（兼容）') + '<span class="tagv">位图</span>';
    }
    const mk = (id, label, tag, fn) => {
      const b = document.createElement('button');
      b.type = 'button'; b.id = id; b.className = 'vx';
      b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>' + label + '<span class="tagv">' + tag + '</span>';
      b.addEventListener('click', () => { if (typeof closeMenus === 'function') closeMenus(); fn(); });
      return b;
    };
    const anchor = legacy || menu.querySelector('.mhead');
    anchor.parentNode.insertBefore(mk('exPdfVec', 'PDF · 矢量表格', '无限放大', doVecPdf), anchor);
    anchor.parentNode.insertBefore(mk('exSvg', 'SVG · 矢量长图', '无限放大', doSvg), anchor);
    anchor.parentNode.insertBefore(mk('exPdfPrint', 'PDF · 打印矢量（中文最稳）', '内嵌字体', doPrintVec), anchor);
    const note = document.createElement('div');
    note.className = 'mnote';
    note.innerHTML = '矢量导出的文字与色块都是真实图形，<b>放大到任何倍数都清晰</b>，文字还能选中搜索。位图版仅在需要像素级还原时使用。';
    menu.appendChild(note);
  }
  mount();
  new MutationObserver(mount).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || !e.shiftKey) return;
    if (e.key.toLowerCase() === 'p' && screen === 'planner' && planLive()) { e.preventDefault(); e.stopPropagation(); doVecPdf(); }
  }, true);
})();
