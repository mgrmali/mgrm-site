/* 견적서 — 항목·금액을 넣으면 맹그라미 양식 PDF 를 만들어 의뢰 폴더(00_ADMIN/01_CONTRACT_견적계약)에 저장.
   항목은 허브 '견적서' 기록에 남아 다시 열어 고치면 버전만 올려 새 파일로 저장합니다 (예전 파일은 그대로).
   PDF 는 브라우저에서 만듭니다: pdf-lib + fontkit + 나눔스퀘어 (쓰는 글자만 담아 가볍게). */
(function () {
  const Q = { p: null, base: null };
  const loadJs = (src) => new Promise((ok, no) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src + ' 을 불러오지 못했어요.'));
    document.head.appendChild(s);
  });
  let libs = null;
  async function libs_() {
    if (libs) return libs;
    await loadJs('vendor/pdf-lib.min.js'); await loadJs('vendor/fontkit.umd.min.js');
    const [r, b, sym] = await Promise.all(['vendor/NanumSquareR.ttf', 'vendor/NanumSquareB.ttf']
      .map((u) => fetch(u).then((x) => x.arrayBuffer())).concat([symbolPng()]));
    libs = { r, b, sym };
    return libs;
  }
  /** 맹그라미 심볼 SVG → 고해상도 PNG (PDF 에는 그림으로) */
  function symbolPng() {
    return new Promise((ok, no) => {
      const img = new Image();
      img.onload = () => {
        const W = 1200, H = Math.round(W * img.naturalHeight / img.naturalWidth) || 334;
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        c.getContext('2d').drawImage(img, 0, 0, W, H);
        c.toBlob((bl) => bl.arrayBuffer().then(ok), 'image/png');
      };
      img.onerror = () => no(new Error('심볼을 불러오지 못했어요.'));
      img.src = 'mgrm-symbol.svg';
    });
  }

  // ───────── 금액 한글 (일금 ○○원정)
  function hangulWon(n) {
    n = Math.floor(Math.abs(Number(n) || 0));
    if (!n) return '영';
    const D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], S = ['', '십', '백', '천'], B = ['', '만', '억', '조'];
    let out = '', i = 0;
    while (n > 0) {
      const g = n % 10000; n = Math.floor(n / 10000);
      if (g) {
        let t = '', k = 0, x = g;
        while (x > 0) { const d = x % 10; if (d) t = D[d] + S[k] + t; x = Math.floor(x / 10); k++; }
        out = t + B[i] + out;
      }
      i++;
    }
    return out;
  }
  const calc = (items, vat) => {
    const supply = items.reduce((a, x) => a + Math.round((Number(x.qty) || 0) * (Number(x.price) || 0)), 0);
    const tax = vat === '별도' ? Math.floor(supply * 0.1) : 0;
    return { supply, tax, total: supply + tax };
  };

  // ───────── PDF
  async function build(q) {
    const L = await libs_();
    const { PDFDocument, rgb } = window.PDFLib;
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(window.fontkit);
    const R = await pdf.embedFont(L.r, { subset: true }), B = await pdf.embedFont(L.b, { subset: true });
    const sym = await pdf.embedPng(L.sym);
    pdf.setTitle(`견적서 · ${q.title}`); pdf.setAuthor('주식회사 맹그라미'); pdf.setCreator('맹그라미 업무 허브');
    const C = (WCT.data && WCT.data.companyInfo) || {};
    const W = 595.28, H = 841.89, M = 46;
    const ink = rgb(0.1, 0.1, 0.1), dim = rgb(0.42, 0.42, 0.42), faint = rgb(0.62, 0.62, 0.62), line = rgb(0.86, 0.86, 0.88);
    const tint = rgb(0.985, 0.95, 0.97);
    const CI = [[0xE8, 0x42, 0x78], [0xA6, 0x32, 0x85], [0x48, 0x25, 0x83]];
    const grad = (t) => { const s = t < .5 ? 0 : 1, u = t < .5 ? t * 2 : (t - .5) * 2, a = CI[s], b = CI[s + 1];
      return rgb(...[0, 1, 2].map((i) => (a[i] + (b[i] - a[i]) * u) / 255)); };
    const gline = (pg, x, y, w, h) => { const n = 80; for (let i = 0; i < n; i++) pg.drawRectangle({ x: x + w * i / n, y, width: w / n + .4, height: h, color: grad(i / (n - 1)) }); };
    const tw = (f, s, t) => f.widthOfTextAtSize(t, s);
    const text = (pg, t, x, y, o = {}) => {
      const f = o.f || R, s = o.s || 9.5; t = String(t == null ? '' : t);
      if (o.align === 'right') x -= tw(f, s, t); else if (o.align === 'center') x -= tw(f, s, t) / 2;
      pg.drawText(t, { x, y, size: s, font: f, color: o.c || ink });
    };
    const wrap = (t, f, s, w) => {
      const out = [];
      String(t || '').split('\n').forEach((para) => {
        let cur = '';
        for (const ch of para) {
          if (tw(f, s, cur + ch) > w && cur) {
            const k = cur.lastIndexOf(' ');
            if (k > cur.length * .5) { out.push(cur.slice(0, k)); cur = cur.slice(k + 1) + ch; }
            else { out.push(cur); cur = ch; }
          } else cur += ch;
        }
        out.push(cur);
      });
      return out;
    };
    const tot = calc(q.items, q.vat);
    const pages = [];
    const foot = (pg) => {
      pg.drawLine({ start: { x: M, y: 40 }, end: { x: W - M, y: 40 }, thickness: .6, color: line });
      text(pg, `${C['회사명'] || '주식회사 맹그라미'} · 미디어 콘텐츠 그룹 · mgrm.kr · Tel ${C['대표전화'] || '054-853-6231'} · ${C['계산서이메일'] || 'wlsdnr601@mgrm.kr'}`, M, 27, { s: 7.5, c: faint });
    };
    const page = () => { const pg = pdf.addPage([W, H]); pages.push(pg); foot(pg); return pg; };

    // 1쪽 머리
    let pg = page(), y = H - M;
    const sh = 26, sw = sh * sym.width / sym.height;
    pg.drawImage(sym, { x: M, y: y - sh, width: sw, height: sh });
    text(pg, '견 적 서', W - M, y - 20, { f: B, s: 22, align: 'right' });
    text(pg, 'QUOTATION', W - M, y - 33, { s: 7.5, c: faint, align: 'right' });
    y -= sh + 12;
    gline(pg, M, y, W - 2 * M, 1.6);
    y -= 26;

    // 받는 곳 (왼쪽) / 공급자 (오른쪽 상자)
    const colR = W / 2 + 6, boxW = W - M - colR;
    text(pg, `${q.to || ''}  귀하`, M, y, { f: B, s: 14 });
    let ly = y - 22;
    [['견적일', q.date], ['견적번호', q.no], ['건명', q.title], ['유효기간', q.valid]].forEach(([k, v]) => {
      if (!v) return;
      text(pg, k, M, ly, { s: 8.5, c: dim });
      const ls = wrap(v, R, 9.5, colR - M - 70);
      ls.forEach((l, i) => text(pg, l, M + 56, ly - i * 13, { s: 9.5 }));
      ly -= 13 * ls.length + 4;
    });
    text(pg, '아래와 같이 견적합니다.', M, ly - 6, { s: 9, c: dim });
    ly -= 6;
    const sup = [['상호', C['회사명'] || '주식회사 맹그라미'], ['사업자번호', C['사업자번호'] || ''], ['대표', C['대표자'] || ''],
      ['주소', C['사업장주소'] || ''], ['업태 · 종목', [C['업태'], C['종목']].filter(Boolean).join(' · ')],
      ['연락처', [C['대표전화'], C['계산서이메일']].filter(Boolean).join(' · ')]];
    let ry = y + 6, rl = [];
    sup.forEach(([k, v]) => { const ls = wrap(v, R, 8.5, boxW - 78); rl.push([k, ls]); });
    const boxH = rl.reduce((a, [, ls]) => a + ls.length * 11.5 + 3, 0) + 26;
    pg.drawRectangle({ x: colR, y: ry - boxH + 6, width: boxW, height: boxH, borderColor: line, borderWidth: .8 });
    text(pg, '공 급 자', colR + 10, ry - 9, { f: B, s: 8.5, c: dim });
    ry -= 24;
    rl.forEach(([k, ls]) => { text(pg, k, colR + 10, ry, { s: 7.8, c: faint });
      ls.forEach((l, i) => text(pg, l, colR + 72, ry - i * 11.5, { s: 8.5 })); ry -= ls.length * 11.5 + 3; });
    y = Math.min(ly, y + 6 - boxH) - 22;

    // 합계 줄
    pg.drawRectangle({ x: M, y: y - 12, width: W - 2 * M, height: 30, color: tint });
    gline(pg, M, y - 12, 3, 30);
    const vatTxt = q.vat === '별도' ? '부가세 포함' : q.vat === '포함' ? '부가세 포함' : '면세';
    text(pg, `합계 금액 (${vatTxt})`, M + 14, y, { f: B, s: 10 });
    text(pg, `일금 ${hangulWon(tot.total)}원정  (₩ ${won(tot.total)})`, W - M - 12, y, { f: B, s: 12, align: 'right' });
    y -= 42;

    // 항목 표
    const cols = [{ k: 'no', t: 'No', w: 24, a: 'center' }, { k: 'name', t: '항목', w: 120 }, { k: 'spec', t: '내용 · 규격', w: 150 },
      { k: 'qty', t: '수량', w: 38, a: 'right' }, { k: 'unit', t: '단위', w: 32, a: 'center' }, { k: 'price', t: '단가', w: 70, a: 'right' },
      { k: 'amt', t: '금액', w: 0, a: 'right' }];
    cols[cols.length - 1].w = W - 2 * M - cols.slice(0, -1).reduce((a, c) => a + c.w, 0);
    const head = () => {
      pg.drawLine({ start: { x: M, y: y + 12 }, end: { x: W - M, y: y + 12 }, thickness: 1.2, color: ink });
      let x = M; cols.forEach((c) => { text(pg, c.t, c.a === 'right' ? x + c.w - 5 : c.a === 'center' ? x + c.w / 2 : x + 5, y, { f: B, s: 8.3, c: dim, align: c.a }); x += c.w; });
      y -= 8; pg.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: .6, color: line }); y -= 14;
    };
    head();
    q.items.forEach((it, i) => {
      const amt = Math.round((Number(it.qty) || 0) * (Number(it.price) || 0));
      const nm = wrap(it.name, R, 9, cols[1].w - 10), sp = wrap(it.spec, R, 8.5, cols[2].w - 10);
      const n = Math.max(nm.length, sp.length), rh = n * 12 + 9;
      if (y - rh < 150) { pg = page(); y = H - M - 20; head(); }
      const v = { no: String(i + 1), qty: it.qty === '' || it.qty == null ? '' : won(it.qty), unit: it.unit, price: it.price ? won(it.price) : '', amt: amt ? won(amt) : '' };
      let x = M;
      cols.forEach((c) => {
        if (c.k === 'name') nm.forEach((l, j) => text(pg, l, x + 5, y - j * 12, { s: 9 }));
        else if (c.k === 'spec') sp.forEach((l, j) => text(pg, l, x + 5, y - j * 12, { s: 8.5, c: dim }));
        else text(pg, v[c.k], c.a === 'right' ? x + c.w - 5 : c.a === 'center' ? x + c.w / 2 : x + 5, y, { s: 9, align: c.a });
        x += c.w;
      });
      y -= rh - 9; pg.drawLine({ start: { x: M, y: y - 3 }, end: { x: W - M, y: y - 3 }, thickness: .4, color: line }); y -= 15;
    });
    // 소계
    if (y < 190) { pg = page(); y = H - M - 20; }
    const sumRow = (k, v, bold) => { text(pg, k, W - M - 150, y, { f: bold ? B : R, s: bold ? 10 : 9, c: bold ? ink : dim });
      text(pg, v, W - M - 5, y, { f: bold ? B : R, s: bold ? 10.5 : 9, align: 'right' }); y -= bold ? 18 : 15; };
    y -= 4;
    sumRow('공급가액', won(tot.supply) + '원');
    sumRow('부가세', q.vat === '별도' ? won(tot.tax) + '원' : q.vat === '포함' ? '포함' : '면세');
    pg.drawLine({ start: { x: W - M - 155, y: y + 9 }, end: { x: W - M, y: y + 9 }, thickness: .8, color: ink });
    y -= 3;
    sumRow('합계', won(tot.total) + '원', true);

    // 비고
    if (q.note) {
      const ls = wrap(q.note, R, 8.8, W - 2 * M - 16);
      if (y - (ls.length * 13 + 30) < 60) { pg = page(); y = H - M - 20; }
      y -= 10;
      text(pg, '비고', M, y, { f: B, s: 9, c: dim }); y -= 8;
      pg.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: .6, color: line }); y -= 14;
      ls.forEach((l) => { text(pg, l, M + 4, y, { s: 8.8 }); y -= 13; });
    }
    if (pages.length > 1) pages.forEach((p2, i) => text(p2, `${i + 1} / ${pages.length}`, W - M, 27, { s: 7.5, c: faint, align: 'right' }));
    return pdf.save();
  }

  // ───────── 화면
  function dlg_() {
    if ($('qDlg')) return;
    const d = document.createElement('dialog');
    d.id = 'qDlg'; d.style.maxWidth = '920px';
    d.innerHTML = `
      <div style="display:flex;gap:10px;align-items:flex-start">
        <div style="flex:1;min-width:0"><h2 id="qT" style="margin:0">견적서</h2><div class="dim" id="qSub" style="font-size:12px;margin-top:3px"></div></div>
        <button class="g sm" id="qPrev">미리보기</button>
        <button class="b sm" id="qSave">PDF 저장</button>
        <button class="g sm" onclick="closeDlg($('qDlg'))">닫기</button>
      </div>
      <div class="row r3" style="margin-top:4px">
        <div><label>받는 곳 (귀하)</label><input id="qTo" data-track></div>
        <div><label>견적일</label><input type="date" id="qDate" data-track></div>
        <div><label>부가세</label><select id="qVat" data-track><option value="별도">별도 (공급가 + 10%)</option><option value="포함">포함 (금액에 들어 있음)</option><option value="면세">면세</option></select></div>
      </div>
      <div class="row r2">
        <div><label>건명</label><input id="qTitle" data-track></div>
        <div><label>유효기간</label><input id="qValid" data-track></div>
      </div>
      <label style="display:flex;align-items:center;gap:8px">항목 <span class="dim" style="font-weight:400">— 수량 × 단가 = 금액</span><span style="flex:1"></span>
        <select id="qPreset" style="width:auto;font-size:12px;padding:4px 8px"><option value="">자주 쓰는 항목 넣기…</option></select></label>
      <div class="qtab"><table><thead><tr><th style="width:26%">항목</th><th>내용 · 규격</th><th style="width:64px">수량</th><th style="width:58px">단위</th><th style="width:110px">단가</th><th style="width:100px;text-align:right">금액</th><th style="width:28px"></th></tr></thead>
        <tbody id="qRows"></tbody></table></div>
      <button class="g sm" id="qAdd" style="margin-top:8px">＋ 줄 추가</button>
      <div class="qsum" id="qSum"></div>
      <label>비고</label><textarea id="qNote" style="min-height:74px" data-track></textarea>
      <div class="dim" style="font-size:11.5px;margin-top:8px;line-height:1.6" id="qWhere"></div>
      <div class="msg hide" id="qMsg"></div>
      <iframe id="qFrame" class="hide" style="width:100%;height:70vh;border:1px solid var(--line);border-radius:8px;margin-top:12px"></iframe>`;
    document.body.appendChild(d);
    const st = document.createElement('style');
    st.textContent = `#qDlg .qtab{overflow-x:auto}#qDlg td{padding:4px 3px}#qDlg td input{padding:7px 8px;font-size:13px}
      #qDlg td.amt{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;font-size:13px}
      #qDlg .qsum{display:flex;justify-content:flex-end;gap:22px;margin-top:12px;font-size:13px;font-variant-numeric:tabular-nums}
      #qDlg .qsum b{font-size:16px}#qDlg .x{border:0;background:none;color:var(--faint);cursor:pointer;font-size:15px}`;
    document.head.appendChild(st);
    PRESETS.forEach((p, i) => { $('qPreset').innerHTML += `<option value="${i}">${esc(p.name)}</option>`; });
    $('qPreset').onchange = () => { const p = PRESETS[$('qPreset').value]; $('qPreset').value = ''; if (!p) return;
      const rows = read_().items.filter((x) => x.name || x.price); rows.push(Object.assign({}, p)); fill_(rows); mark_(); };
    $('qAdd').onclick = () => { const rows = read_().items; rows.push({ name: '', spec: '', qty: 1, unit: '식', price: '' }); fill_(rows); };
    $('qRows').addEventListener('input', sum_);
    $('qVat').addEventListener('change', sum_);
    $('qRows').addEventListener('click', (e) => { const b = e.target.closest('.x'); if (!b) return;
      const rows = read_().items; rows.splice(+b.dataset.i, 1); fill_(rows.length ? rows : [{ name: '', spec: '', qty: 1, unit: '식', price: '' }]); mark_(); });
    $('qPrev').onclick = preview;
    $('qSave').onclick = save;
  }
  const PRESETS = [
    { name: '기획 · 구성', spec: '기획안 · 구성안 · 콘티', qty: 1, unit: '식', price: '' },
    { name: '촬영', spec: '시네마 카메라 · 조명 · 촬영팀', qty: 1, unit: '일', price: '' },
    { name: 'DIT', spec: '현장 데이터 백업 · 검수 · 라이브 그레이딩', qty: 1, unit: '회차', price: '' },
    { name: '편집', spec: '본편 편집 · 자막', qty: 1, unit: '식', price: '' },
    { name: '색보정 (DI)', spec: 'DaVinci Resolve 컬러 그레이딩', qty: 1, unit: '식', price: '' },
    { name: '사운드 믹싱', spec: '믹싱 · 마스터링', qty: 1, unit: '식', price: '' },
    { name: '모션그래픽', spec: '타이틀 · 인포그래픽', qty: 1, unit: '식', price: '' },
    { name: '납품', spec: '마스터 파일 · 규격별 출력', qty: 1, unit: '식', price: '' },
  ];
  const mark_ = () => { $('qDlg').dataset.dirty = '1'; };
  function fill_(items) {
    $('qRows').innerHTML = items.map((x, i) => `<tr>
      <td><input data-k="name" value="${esc(x.name || '')}" data-track></td>
      <td><input data-k="spec" value="${esc(x.spec || '')}" data-track></td>
      <td><input data-k="qty" inputmode="decimal" value="${esc(x.qty === 0 ? '0' : x.qty || '')}" data-track></td>
      <td><input data-k="unit" value="${esc(x.unit || '')}" data-track></td>
      <td><input data-k="price" inputmode="numeric" data-money value="${x.price ? won(x.price) : ''}" data-track></td>
      <td class="amt"></td><td><button class="x" data-i="${i}" title="이 줄 지우기">✕</button></td></tr>`).join('');
    sum_();
  }
  const num = (v) => Number(String(v || '').replace(/[^0-9.\-]/g, '')) || 0;
  function read_() {
    const items = [...$('qRows').querySelectorAll('tr')].map((tr) => {
      const g = (k) => tr.querySelector(`[data-k="${k}"]`).value;
      return { name: g('name').trim(), spec: g('spec').trim(), qty: g('qty').trim() === '' ? '' : num(g('qty')), unit: g('unit').trim(), price: num(g('price')) };
    });
    return { to: $('qTo').value.trim(), date: $('qDate').value, vat: $('qVat').value, title: $('qTitle').value.trim(),
      valid: $('qValid').value.trim(), note: $('qNote').value.trim(), items };
  }
  function sum_() {
    const q = read_();
    [...$('qRows').querySelectorAll('tr')].forEach((tr, i) => { const x = q.items[i]; const a = Math.round((Number(x.qty) || 0) * x.price);
      tr.querySelector('.amt').textContent = a ? won(a) : ''; });
    const t = calc(q.items, q.vat);
    $('qSum').innerHTML = `<span class="dim">공급가액 ${won(t.supply)}</span><span class="dim">부가세 ${q.vat === '별도' ? won(t.tax) : q.vat}</span><span>합계 <b>${won(t.total)}</b>원</span>`;
  }
  const verNext = () => (WCT.data.quotes || []).filter((x) => x.projectId === Q.p.id).reduce((m, x) => Math.max(m, x.ver), 0) + 1;
  const ready = () => {
    const q = read_();
    q.items = q.items.filter((x) => x.name || x.price);
    if (!q.items.length) throw new Error('항목을 하나 이상 넣어 주세요.');
    if (!q.to) throw new Error('받는 곳을 적어 주세요.');
    q.no = `${(Q.p.code || 'MGRM').toUpperCase()}-Q${String(verNext()).padStart(2, '0')}-${q.date.slice(2).replace(/-/g, '')}`;
    return q;
  };
  async function preview() {
    let q; try { q = ready(); } catch (e) { msg(e.message, 1); return; }
    $('qPrev').disabled = true; $('qPrev').textContent = '만드는 중…';
    try {
      const bytes = await build(q);
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      $('qFrame').src = url; $('qFrame').classList.remove('hide');
      $('qMsg').className = 'msg hide';
      setTimeout(() => $('qFrame').scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    } catch (e) { msg(e.message, 1); }
    finally { $('qPrev').disabled = false; $('qPrev').textContent = '미리보기'; }
  }
  async function save() {
    let q; try { q = ready(); } catch (e) { msg(e.message, 1); return; }
    $('qSave').disabled = true; $('qSave').textContent = '저장 중…';
    try {
      const bytes = await build(q);
      let bin = ''; const u8 = new Uint8Array(bytes);
      for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      const j = await WCT.api('quote.save', { projectId: Q.p.id, quote: q, pdf: btoa(bin) });
      await WCT.load(true);
      delete $('qDlg').dataset.dirty;
      $('qDlg').close();
      toast(j.path ? `v${String(j.ver).padStart(2, '0')} 저장 · ${j.name}` : (j.warn || '저장했어요.'), !!j.warn && !j.path);
      if (typeof Q.after === 'function') Q.after();
    } catch (e) { msg(e.message, 1); }
    finally { $('qSave').disabled = false; $('qSave').textContent = 'PDF 저장'; }
  }
  const msg = (t, bad) => { $('qMsg').className = 'msg ' + (bad ? 'bad' : 'ok'); $('qMsg').textContent = t; };

  /** 견적서 열기 — base 를 주면 그 내용으로 시작 (고쳐서 새 버전) */
  function open(p, base, after) {
    dlg_();
    Q.p = p; Q.after = after;
    const v = verNext();
    $('qT').textContent = base ? `견적서 고치기 → v${String(v).padStart(2, '0')}` : `새 견적서 v${String(v).padStart(2, '0')}`;
    $('qSub').textContent = `${p.code ? `[${p.code}] ` : ''}${p.name}`;
    $('qTo').value = base ? base.to : (p.client || '');
    $('qDate').value = today();
    $('qVat').value = base ? base.vat : '별도';
    $('qTitle').value = base ? base.title : p.name;
    $('qValid').value = base ? base.valid : '견적일로부터 30일';
    $('qNote').value = base ? base.note : '· 촬영 일정 · 회차가 늘어나면 별도 협의합니다.\n· 계약금 50%, 잔금 50% (납품 후 7일 이내)';
    fill_(base && base.items.length ? base.items : [{ name: '', spec: '', qty: 1, unit: '식', price: '' }]);
    $('qWhere').innerHTML = p.folder ? `저장 위치: <b>1. 의뢰/${esc(p.folder)}/00_ADMIN/01_CONTRACT_견적계약/</b>${esc((p.code || 'MGRM').toUpperCase())}_견적서_v${String(v).padStart(2, '0')}_YYMMDD.pdf`
      : '이 프로젝트에 연결된 의뢰 폴더가 없어요. 저장하면 기록만 남고 PDF 는 NAS 에 저장되지 않아요. (미리보기에서 내려받을 수 있어요)';
    $('qMsg').className = 'msg hide'; $('qFrame').classList.add('hide');
    $('qDlg').showModal();
  }
  window.Quote = { open, build, hangulWon };
})();
