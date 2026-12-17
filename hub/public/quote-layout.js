/* 견적서 PDF 레이아웃 — 브라우저(quote.js)와 NAS 서버(server.js)가 같은 파일을 씁니다.
   화면(DOM) 코드는 없고, 받은 라이브러리·글꼴·심볼로 PDF 만 만듭니다.
   이 파일을 고치면 NAS 의 HubData/quote-lib/quote-layout.js 도 같이 바꿔 주세요 (LAYOUT_VER 로 확인).

   build(q, deps)
     q    : { layout('mgrm'|'form'|'brand'), to, person?, date, no, title, subtitle?, valid, vat('별도'|'포함'|'면세'), note,
              conditions?:[{k, v}], items:[{group?, name, spec, qty, unit, price}] }
            layout  mgrm  = MGRM-E 견적서 양식 (기본 · 2026-11 대표 결정 디자인) — 1.1.0
                    form  = 예전 엑셀 견적서 양식 (굵은 제목 상자 · 공급자 표 · 직인) — 1.1.0
                    brand = 1.0.0 디자인 (심볼 · 그라데이션 줄 · 합계 띠)
            group   mgrm 은 '구분' 칸, form 은 왼쪽 묶음 칸 (정기·가족…). 이어진 같은 group 끼리 한 칸
     deps : { PDFLib, fontkit, fontR, fontB (TTF 바이트), symbol (PNG 바이트), company (companyInfo 칸), date? (PDF 만든 시각),
              선택: stamp (직인 PNG), fontEB (나눔스퀘어 ExtraBold), fontNum · fontNumB (Montserrat Regular · SemiBold) } */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QuoteLayout = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const LAYOUT_VER = '1.1.0';
  const won = (n) => Number(n || 0).toLocaleString('ko-KR');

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

  async function build(q, deps) {
    const l = q && q.layout;
    return l === 'form' ? buildForm(q, deps) : l === 'brand' ? buildBrand(q, deps) : buildMgrm(q, deps);
  }

  async function buildBrand(q, deps) {
    const { PDFDocument, rgb } = deps.PDFLib;
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(deps.fontkit);
    const R = await pdf.embedFont(deps.fontR, { subset: true }), B = await pdf.embedFont(deps.fontB, { subset: true });
    const sym = await pdf.embedPng(deps.symbol);
    pdf.setTitle(`견적서 · ${q.title}`); pdf.setAuthor('주식회사 맹그라미'); pdf.setCreator('맹그라미 업무 허브');
    if (deps.date) { pdf.setCreationDate(deps.date); pdf.setModificationDate(deps.date); }
    const C = deps.company || {};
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

  /* ───────── MGRM-E 견적서 양식 (기준: KSP_준공기념영상_견적서_MGRM-E-261120-01.pdf)
     심볼 · 견적번호/견적일 → CI 선 → 「견 적 서」 + 부제 → 받는 곳 | 공급자 → 퍼플 합계 상자 → 세부 내역
     → 공급가액 · 부가세 · 합계 → 조건(또는 비고) → 위와 같이 견적합니다 · 주식회사 맹그라미 (인) + 직인 → 바닥글 */
  async function buildMgrm(q, deps) {
    const { PDFDocument, rgb } = deps.PDFLib;
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(deps.fontkit);
    const emb = async (b, fb) => (b ? pdf.embedFont(b, { subset: true }) : fb);
    const R = await pdf.embedFont(deps.fontR, { subset: true }), B = await pdf.embedFont(deps.fontB, { subset: true });
    const EB = await emb(deps.fontEB, B), NR = await emb(deps.fontNum, R), NB = await emb(deps.fontNumB, B);
    const sym = await pdf.embedPng(deps.symbol);
    let stamp = null;
    if (deps.stamp) { try { stamp = await pdf.embedPng(deps.stamp); } catch (e) { stamp = null; } }
    pdf.setTitle(`견적서 · ${q.title || ''}`); pdf.setAuthor('주식회사 맹그라미'); pdf.setCreator('맹그라미 업무 허브');
    if (deps.date) { pdf.setCreationDate(deps.date); pdf.setModificationDate(deps.date); }
    const C = deps.company || {};
    const mm = 72 / 25.4, W = 595.28, H = 841.89, ML = 15 * mm, X1 = W - 15 * mm, TW = X1 - ML, BOT = 16 * mm;
    const hex = (h) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
    const ink = hex('#1A1A1A'), dim = hex('#6B6B6B'), key = hex('#7A7A7A'), faint = hex('#8A8A8A'), line = hex('#DCDCDC'),
      rowl = hex('#E3E3E3'), headBg = hex('#F1F0F4'), mag = hex('#A63285'), pur = hex('#482583'), seal = hex('#B5B5B5');
    const CI = [[0xE8, 0x42, 0x78], [0xA6, 0x32, 0x85], [0x48, 0x25, 0x83]];
    const grad = (t) => { const s2 = t < .5 ? 0 : 1, u = t < .5 ? t * 2 : (t - .5) * 2, a = CI[s2], b = CI[s2 + 1];
      return rgb(...[0, 1, 2].map((i) => (a[i] + (b[i] - a[i]) * u) / 255)); };
    const tw = (f, sz, t) => f.widthOfTextAtSize(String(t), sz);
    const text = (pg, t, x, y, o = {}) => {
      const f = o.f || R, sz = o.s || 8.6; t = String(t == null ? '' : t);
      if (o.align === 'right') x -= tw(f, sz, t); else if (o.align === 'center') x -= tw(f, sz, t) / 2;
      pg.drawText(t, { x, y, size: sz, font: f, color: o.c || ink });
    };
    const spaced = (pg, t, x, y, f, sz, gap) => { for (const ch of t) { if (ch !== ' ') pg.drawText(ch, { x, y, size: sz, font: f, color: ink }); x += tw(f, sz, ch === ' ' ? '' : ch) + (ch === ' ' ? gap : 0); } };
    const wrap = (t, f, sz, w) => {
      const out = [];
      String(t || '').split('\n').forEach((para) => {
        let cur = '';
        for (const ch of para) {
          if (tw(f, sz, cur + ch) > w && cur) {
            const k = cur.lastIndexOf(' ');
            if (k > cur.length * .5) { out.push(cur.slice(0, k)); cur = cur.slice(k + 1) + ch; } else { out.push(cur); cur = ch; }
          } else cur += ch;
        }
        out.push(cur);
      });
      return out;
    };
    const hl = (pg, x0, x2, y, t, c) => pg.drawLine({ start: { x: x0, y }, end: { x: x2, y }, thickness: t, color: c });
    const amtOf = (it) => Math.round((Number(it.qty) || 0) * (Number(it.price) || 0));
    const supplyAll = q.items.reduce((a, it) => a + amtOf(it), 0);
    let supply, tax, total;
    if (q.vat === '별도') { supply = supplyAll; tax = Math.floor(supplyAll * 0.1); total = supply + tax; }
    else if (q.vat === '포함') { total = supplyAll; supply = Math.round(total / 1.1); tax = total - supply; }
    else { supply = supplyAll; tax = 0; total = supplyAll; }
    const pages = [];
    const page = () => { const pg = pdf.addPage([W, H]); pages.push(pg); return pg; };
    const h2 = (pg, t, x, y) => { pg.drawRectangle({ x, y: y - 2.5, width: 2.25, height: 12.5, color: mag }); text(pg, t, x + 7.4, y, { f: EB, s: 10 }); };
    const kv = (pg, rows, x, w, y) => {   // 위 y 에서 시작, 끝난 y 를 돌려줌
      rows.forEach(([k, v]) => {
        const kw = k ? 68 : 0;
        const ls = wrap(v, R, 8.6, w - kw - 8);
        const rh = ls.length * 12.4 + 8.6;
        if (k) text(pg, k, x + 4.25, y - 13, { s: 8, c: key });
        ls.forEach((l, i) => text(pg, l, x + kw + 4.25, y - 13 - i * 12.4));
        y -= rh; hl(pg, x, x + w, y, .45, line);
      });
      return y;
    };

    // 머리
    let pg = page(), y = H - 13 * mm;
    const sh = 9.5 * mm, sw = sh * sym.width / sym.height;
    pg.drawImage(sym, { x: ML, y: y - sh, width: sw, height: sh });
    const dParts = String(q.date || '').split('-');
    const dateK = dParts.length === 3 ? `${dParts[0]}년 ${Number(dParts[1])}월 ${Number(dParts[2])}일` : String(q.date || '');
    if (q.no) text(pg, `견적번호 ${q.no}`, X1, y - 7, { s: 7.8, c: dim, align: 'right' });
    text(pg, `견적일 ${dateK}`, X1, y - (q.no ? 20 : 7), { s: 7.8, c: dim, align: 'right' });
    y -= sh + 3.2 * mm;
    { const n = 90; for (let i = 0; i < n; i++) pg.drawRectangle({ x: ML + TW * i / n, y: y - 1.2, width: TW / n + .4, height: 1.2, color: grad(i / (n - 1)) }); }
    y -= 4.5 * mm + 19;
    spaced(pg, '견 적 서', ML, y, EB, 19, 9);
    y -= 1 * mm + 13;
    const sub = String(q.subtitle || q.title || '');
    if (sub) { wrap(sub, R, 9, TW).forEach((l) => { text(pg, l, ML, y, { s: 9, c: dim }); y -= 12; }); }
    y -= 5 * mm - 2;

    // 받는 곳 | 공급자
    const gap = 9 * mm, cw = (TW - gap) / 2, xR = ML + cw + gap;
    h2(pg, '받는 곳', ML, y - 10); h2(pg, '공급자', xR, y - 10);
    const yk = y - 10 - 2 * mm - 4;
    const toRows = [['기관', q.to || '']];
    if (q.person) toRows.push(['담당', q.person]);
    if (q.title) toRows.push(['건명', q.title]);
    toRows.push(['유효기간', q.valid || '견적일로부터 30일']);
    const repName = String(C['대표자'] || '박수진, 맹진욱').replace(/\s*\(.*?\)\s*/g, '').split(/\s*[,·]\s*/).filter(Boolean).join(' · ') + ' (공동대표)';
    const addr = String(C['사업장주소'] || '').replace(/\s*\(.*?\)\s*$/, '');
    const supRows = [['상호', C['회사명'] || '주식회사 맹그라미'], ['사업자번호', C['사업자번호'] || ''], ['대표', repName],
      ['주소', addr], ['연락처', [C['대표전화'], C['계산서이메일']].filter(Boolean).join(' · ')]];
    const y1 = kv(pg, toRows, ML, cw, yk), y2 = kv(pg, supRows, xR, cw, yk);
    y = Math.min(y1, y2) - 4.5 * mm;

    // 합계 상자
    const bh = 38, r = 7;
    pg.drawSvgPath(`M ${r} 0 H ${TW - r} A ${r} ${r} 0 0 1 ${TW} ${r} V ${bh - r} A ${r} ${r} 0 0 1 ${TW - r} ${bh} H ${r} A ${r} ${r} 0 0 1 0 ${bh - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`,
      { x: ML, y, borderColor: pur, borderWidth: 1 });
    const vatTxt = q.vat === '면세' ? '면세' : '부가세 포함';
    text(pg, `합계 금액 (${vatTxt})`, ML + 5 * mm, y - bh / 2 - 3, { f: B, s: 8.6 });
    text(pg, `₩ ${won(total)}`, X1 - 5 * mm, y - bh / 2 - 5.5, { f: NB, s: 16, c: pur, align: 'right' });
    y -= bh + 4.5 * mm;

    // 세부 내역
    h2(pg, '세부 내역', ML, y - 10);
    y -= 10 + 2 * mm + 2;
    const hasG = q.items.some((x) => String(x.group || '').trim());
    const showUnit = q.items.some((x) => Number(x.qty) >= 2);
    const cols = [];
    if (hasG) cols.push({ k: 'g', t: '구분', w: TW * .09 });
    cols.push({ k: 'name', t: '항목', w: TW * .19 }, { k: 'spec', t: '내용', w: 0 });
    if (showUnit) cols.push({ k: 'price', t: '단가', w: TW * .11, a: 'right' });
    cols.push({ k: 'qty', t: '수량', w: TW * .08, a: 'center' }, { k: 'amt', t: '금액 (원)', w: TW * .14, a: 'right' });
    cols.find((c) => c.k === 'spec').w = TW - cols.reduce((a, c) => a + c.w, 0);
    { let x = ML; cols.forEach((c) => { c.x = x; x += c.w; }); }
    const pad = 4.25;
    const cx = (c, t, f, sz) => (c.a === 'right' ? c.x + c.w - pad : c.a === 'center' ? c.x + c.w / 2 : c.x + pad);
    const headRow = () => {
      pg.drawRectangle({ x: ML, y: y - 17, width: TW, height: 17, color: headBg });
      cols.forEach((c) => text(pg, c.t, cx(c), y - 11.5, { f: B, s: 8, align: c.a }));
      y -= 17;
    };
    // 한 장에 들어가게 줄 높이를 맞춤 (기본 4.1mm 여백, 많으면 줄임)
    const nameW = cols.find((c) => c.k === 'name').w - 2 * pad, specW = cols.find((c) => c.k === 'spec').w - 2 * pad;
    const lines = q.items.map((it) => Math.max(wrap(it.name, R, 8.6, nameW).length, wrap(it.spec, R, 8.6, specW).length, 1));
    const tail = 70 + (q.conditions && q.conditions.length ? q.conditions.length * 21 + 26 : q.note ? wrap(q.note, R, 8.6, TW - 76).length * 12.4 + 34 : 0) + 62;
    const room = y - 17 - BOT - tail;
    let vp = 8.2;
    const need = (p) => lines.reduce((a, n) => a + n * 11.6 + p, 0);
    while (vp > 3.2 && need(vp) > room) vp -= .5;
    headRow();
    let lastG = null;
    q.items.forEach((it, i) => {
      const nm = wrap(it.name, R, 8.6, nameW), sp = wrap(it.spec, R, 8.6, specW);
      const n = Math.max(nm.length, sp.length, 1), rh = n * 11.6 + vp;
      if (y - rh < BOT + 10) { pg = page(); y = H - 13 * mm; headRow(); lastG = null; }
      const gl = String(it.group || '').trim(), gShow = gl !== lastG; lastG = gl;
      const ty = y - vp / 2 - 9;
      const qty = it.qty === '' || it.qty == null ? '' : `${won(it.qty)}${it.unit || ''}`;
      cols.forEach((c) => {
        if (c.k === 'g') { if (gShow) text(pg, gl, cx(c), ty); }
        else if (c.k === 'name') nm.forEach((l, j) => text(pg, l, cx(c), ty - j * 11.6));
        else if (c.k === 'spec') sp.forEach((l, j) => text(pg, l, cx(c), ty - j * 11.6));
        else if (c.k === 'price') text(pg, it.price ? won(it.price) : '', cx(c), ty, { f: NR, s: 8.6, align: 'right' });
        else if (c.k === 'qty') text(pg, qty, cx(c), ty, { align: 'center' });
        else if (c.k === 'amt') { const a = amtOf(it); text(pg, a ? won(a) : '', cx(c), ty, { f: NR, s: 8.6, align: 'right' }); }
      });
      y -= rh; hl(pg, ML, X1, y, .45, rowl);
    });

    // 공급가액 · 부가세 · 합계
    if (y - 70 < BOT) { pg = page(); y = H - 13 * mm; }
    const amtC = cols[cols.length - 1], labX = amtC.x - pad;
    const sRow = (k, v) => { text(pg, k, labX, y - 12, { f: B, s: 7.8, align: 'right' }); text(pg, v, X1 - pad, y - 12, { f: NB, s: 8.6, align: 'right' }); y -= 19.5; };
    sRow('공급가액', won(supply));
    sRow(q.vat === '면세' ? '부가세' : '부가세 (10%)', q.vat === '면세' ? '면세' : won(tax));
    hl(pg, ML, X1, y, .9, ink);
    text(pg, '합계', labX, y - 17, { f: EB, s: 11, align: 'right' });
    text(pg, won(total), X1 - pad, y - 17, { f: NB, s: 11, align: 'right' });
    y -= 25; hl(pg, ML, X1, y, .45, line);
    y -= 4.5 * mm;

    // 조건 (없으면 비고)
    const cond = (q.conditions || []).map((c) => [String(c.k || c[0] || ''), String(c.v || c[1] || '')]).filter((c) => c[0] || c[1]);
    const block = cond.length ? ['조건', cond] : q.note ? ['비고', [['', q.note]]] : null;
    if (block) {
      const est = block[1].reduce((a, [, v]) => a + wrap(v, R, 8.6, TW - 76).length * 12.4 + 8.6, 0) + 26;
      if (y - est - 62 < BOT) { pg = page(); y = H - 13 * mm; }
      h2(pg, block[0], ML, y - 10);
      y = kv(pg, block[1], ML, TW, y - 10 - 2 * mm - 4);
    }

    // 서명 · 직인
    if (y - 62 < BOT) { pg = page(); y = H - 13 * mm; }
    const cr = 7.5 * mm, ccx = X1 - cr, ccy = y - 5 * mm - cr;
    const dash = 28;
    for (let i = 0; i < dash; i++) {
      const a0 = i / dash * Math.PI * 2, a1 = a0 + Math.PI * 2 / dash * .55;
      pg.drawLine({ start: { x: ccx + cr * Math.cos(a0), y: ccy + cr * Math.sin(a0) }, end: { x: ccx + cr * Math.cos(a1), y: ccy + cr * Math.sin(a1) }, thickness: .6, color: seal });
    }
    text(pg, '(인)', ccx, ccy - 3, { s: 8, c: seal, align: 'center' });
    const co = C['회사명'] || '주식회사 맹그라미';
    const coX = ccx - cr - 4 * mm;
    text(pg, co, coX, ccy - 3.5, { f: EB, s: 9.5, align: 'right' });
    text(pg, '위와 같이 견적합니다.', coX - tw(EB, 9.5, co) - 4 * mm, ccy - 3.5, { s: 9.5, align: 'right' });
    if (stamp) { const ss = 18 * mm; pg.drawImage(stamp, { x: ccx - ss / 2, y: ccy - ss / 2, width: ss, height: ss * stamp.height / stamp.width, opacity: .92 }); }

    // 바닥글
    pages.forEach((p2, i) => {
      text(p2, `견적서 · ${co} · mgrm.kr · ${C['대표전화'] || '054-853-6231'}`, ML, BOT - 20, { s: 7, c: faint });
      text(p2, `${i + 1} / ${pages.length}`, X1, BOT - 20, { f: NR, s: 7, c: faint, align: 'right' });
    });
    return pdf.save();
  }

  /* ───────── 맹그라미 견적서 양식 (예전 엑셀 양식 그대로 — 굵은 제목 상자 · 공급자 표 · 직인 · 품명/수량/단가/합계/비고) */
  async function buildForm(q, deps) {
    const { PDFDocument, rgb } = deps.PDFLib;
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(deps.fontkit);
    const R = await pdf.embedFont(deps.fontR, { subset: true }), B = await pdf.embedFont(deps.fontB, { subset: true });
    let stamp = null;
    if (deps.stamp) { try { stamp = await pdf.embedPng(deps.stamp); } catch (e) { stamp = null; } }
    pdf.setTitle(`견적서 · ${q.title || ''}`); pdf.setAuthor('주식회사 맹그라미'); pdf.setCreator('맹그라미 업무 허브');
    if (deps.date) { pdf.setCreationDate(deps.date); pdf.setModificationDate(deps.date); }
    const C = deps.company || {};
    const W = 595.28, H = 841.89, M = 40, X1 = W - M, TW = W - 2 * M;
    const ink = rgb(0, 0, 0), dim = rgb(0.4, 0.4, 0.4), shade = rgb(0.95, 0.95, 0.95), head = rgb(0.85, 0.85, 0.85);
    const tw = (f, s, t) => f.widthOfTextAtSize(String(t), s);
    const text = (pg, t, x, y, o = {}) => {
      const f = o.f || R, s = o.s || 8.5; t = String(t == null ? '' : t);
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
    const fit = (t, f, s, w) => { t = String(t || ''); while (s > 5.5 && tw(f, s, t) > w) s -= .2; return s; };
    const box = (pg, x, y, w, h, o = {}) => pg.drawRectangle({ x, y, width: w, height: h, borderColor: ink, borderWidth: o.bw || .6, color: o.fill });
    const hl = (pg, x0, x1, y, t = .6) => pg.drawLine({ start: { x: x0, y }, end: { x: x1, y }, thickness: t, color: ink });
    const vl = (pg, x, y0, y1, t = .6) => pg.drawLine({ start: { x, y: y0 }, end: { x, y: y1 }, thickness: t, color: ink });
    const tot = calc(q.items, q.vat);
    const pages = [];
    const page = () => { const pg = pdf.addPage([W, H]); pages.push(pg); return pg; };

    // 제목 상자
    let pg = page(), y = H - M;
    box(pg, M, y - 28, TW, 28, { bw: 1.5 });
    text(pg, '견적서', W / 2, y - 19.5, { f: B, s: 15, align: 'center' });
    y -= 40;

    // 받는 곳 (왼쪽) · 공급자 표 (오른쪽)
    const rh = 15, hh = rh * 6, top = y, bot = y - hh;
    const lw = 180, gx = M + lw + 4, gw = 18, tx = gx + gw;
    const [yy, mm, dd] = String(q.date || '').split('-');
    const vatLabel = q.vat === '별도' ? '합계금액(VAT포함)' : q.vat === '면세' ? '공급가액(면세)' : '공급가액(VAT포함)';
    box(pg, M, bot, lw, hh, { bw: 1 });
    hl(pg, M, M + lw, top - rh * 3); hl(pg, M, M + lw, top - rh * 5);
    text(pg, yy ? `${yy}년  ${Number(mm)}월  ${Number(dd)}일` : '', M + lw / 2, top - 19, { s: 9, align: 'center' });
    const toLines = wrap(`${q.to || ''} 귀하`, B, 9.5, lw - 12).slice(0, 2);
    toLines.forEach((l, i) => text(pg, l, M + lw / 2, top - 34 - i * 11, { f: B, s: 9.5, align: 'center' }));
    text(pg, vatLabel + ':', M + 6, top - rh * 4 + 4.5, { s: 8 });
    text(pg, '₩' + won(tot.total), M + lw - 8, top - rh * 4 + 4.5, { f: B, s: 9, align: 'right' });
    text(pg, '아래와 같이 견적합니다.', M + lw / 2, top - rh * 6 + 4.5, { s: 8.5, align: 'center' });

    box(pg, gx, bot, gw, hh, { bw: 1, fill: head });
    ['공', '급', '자'].forEach((ch, i) => text(pg, ch, gx + gw / 2, top - hh / 2 + 14 - i * 14, { f: B, s: 9, align: 'center' }));
    const tw2 = X1 - tx, kw = 62, kw2 = 34, half = tx + kw + (tw2 - kw) * .5;
    box(pg, tx, bot, tw2, hh, { bw: 1 });
    pg.drawRectangle({ x: tx, y: bot, width: kw, height: hh, color: head });
    [1, 2, 4, 5].forEach((r) => hl(pg, tx, X1, top - rh * r));
    vl(pg, tx + kw, top, bot);
    pg.drawRectangle({ x: half, y: top - rh * 2, width: kw2, height: rh, color: head });
    pg.drawRectangle({ x: half, y: top - rh * 5, width: kw2, height: rh, color: head });
    [[top - rh, top - rh * 2], [top - rh * 4, top - rh * 5]].forEach(([a, b2]) => { vl(pg, half, a, b2); vl(pg, half + kw2, a, b2); });
    const cell = (r, k, v, x0, x1, o = {}) => {
      const yb = top - rh * r - rh + 4.5;
      text(pg, k, (o.kx || tx) + 4, yb, { s: 7.8 });
      const ls = wrap(v, R, o.s || 8.2, x1 - x0 - 8);
      if (ls.length > 1 && o.tall) ls.slice(0, 2).forEach((l, i) => text(pg, l, (x0 + x1) / 2, top - rh * r - 11 - i * 11, { s: 8, align: 'center' }));
      else text(pg, ls[0] || '', (x0 + x1) / 2, yb, { s: o.s || 8.2, align: 'center' });
    };
    const addr = C['사업장주소'] || '';
    // 칸: 0 사업자등록번호 / 1 상호 · 대표자 / 2~3 사업장주소 / 4 업태 · 종목 / 5 전화번호
    cell(0, '사업자등록번호', C['사업자번호'] || '', tx + kw, X1);
    cell(1, '상호(법인명)', C['회사명'] || '주식회사 맹그라미', tx + kw, half);
    text(pg, '대표자', half + 4, top - rh * 2 + 4.5, { s: 7.8 });
    const rep = C['대표자'] || '';
    text(pg, rep, (half + kw2 + X1) / 2, top - rh * 2 + 4.5, { s: fit(rep, R, 8.2, X1 - half - kw2 - 6), align: 'center' });
    text(pg, '사업장주소', tx + 4, top - rh * 3 - 3, { s: 7.8 });
    const al = wrap(addr, R, 8.2, X1 - tx - kw - 8).slice(0, 2);
    al.forEach((l, i) => text(pg, l, (tx + kw + X1) / 2, top - rh * 3 + (al.length > 1 ? 2.5 : -3) - i * 11, { s: 8.2, align: 'center' }));
    cell(4, '업태', C['업태'] || '', tx + kw, half, { s: 7.6 });
    text(pg, '종목', half + 4, top - rh * 5 + 4.5, { s: 7.8 });
    const item = C['종목'] || '';
    text(pg, item, (half + kw2 + X1) / 2, top - rh * 5 + 4.5, { s: fit(item, R, 7.6, X1 - half - kw2 - 6), align: 'center' });
    cell(5, '전화번호', C['대표전화'] || '', tx + kw, X1);
    if (stamp) { const sh = 54, sw = sh * stamp.width / stamp.height; pg.drawImage(stamp, { x: X1 - sw + 6, y: top - rh * 2 - sh / 2 + 4, width: sw, height: sh }); }
    y = bot - 8;

    // 건명 · 견적번호 · 유효기간 (작게)
    const info = [q.title && `건명  ${q.title}`, q.no && `견적번호  ${q.no}`, q.valid && `유효기간  ${q.valid}`].filter(Boolean).join('     ');
    if (info) { text(pg, info, M + 2, y - 6, { s: 7.8, c: dim }); y -= 16; } else y -= 4;

    // 항목 표
    const grouped = q.items.some((x) => String(x.group || '').trim());
    const gW = grouped ? 46 : 0;
    const cols = [{ k: 'name', t: '품명', w: 0 }, { k: 'qty', t: '수량', w: 32 }, { k: 'price', t: '단가', w: 78 }, { k: 'amt', t: '합계', w: 86 }, { k: 'spec', t: '비고', w: 116 }];
    cols[0].w = TW - gW - cols.slice(1).reduce((a, c) => a + c.w, 0);
    const xs = []; { let x = M + gW; cols.forEach((c) => { xs.push(x); x += c.w; }); }
    const tableTop = [];
    const headRow = () => {
      const h2 = 17;
      pg.drawRectangle({ x: M, y: y - h2, width: TW, height: h2, color: head });
      hl(pg, M, X1, y, 1.2); hl(pg, M, X1, y - h2);
      if (grouped) { text(pg, '구분', M + gW / 2, y - 12, { f: B, s: 8.5, align: 'center' }); vl(pg, M + gW, y, y - h2); }
      cols.forEach((c, i) => text(pg, c.t, xs[i] + c.w / 2, y - 12, { f: B, s: 8.5, align: 'center' }));
      tableTop.push({ pg, y });
      y -= h2;
    };
    const vlines = (pg2, y0, y1) => {
      vl(pg2, M, y0, y1, 1.2); vl(pg2, X1, y0, y1, 1.2);
      xs.slice(1).forEach((x) => vl(pg2, x, y0, y1));
    };
    headRow();
    const groupMarks = [];   // { pg, top, bottom, label }
    let g = null, gi = -1;
    const closeGroup = () => { if (g) { groupMarks.push(g); g = null; } };
    const pageEnd = [];
    q.items.forEach((it, i) => {
      const amt = Math.round((Number(it.qty) || 0) * (Number(it.price) || 0));
      const lab = String(it.group || '').trim();
      const nx0 = grouped && !lab ? M : xs[0], nw = cols[0].w + (grouped && !lab ? gW : 0);
      const nm = wrap(it.name, R, 8.6, nw - 8), sp = wrap(it.spec, R, 7.8, cols[4].w - 8);
      const n = Math.max(nm.length, sp.length), h2 = Math.max(16.5, n * 10 + 7);
      if (y - h2 < (i === q.items.length - 1 ? 40 + (q.vat === '별도' ? 38 : 0) : 30)) {   // 다음 쪽 — 구분 칸은 이어서 다시 씀
        closeGroup(); pageEnd.push({ pg, y }); hl(pg, M, X1, y, 1.2);
        pg = page(); y = H - M; headRow();
      }
      if (grouped && (!g || g.label !== lab || g.pg !== pg)) {
        if (!g || g.label !== lab) gi++;
        closeGroup(); g = { pg, top: y, bottom: y, label: lab, odd: gi % 2 === 1 };
      }
      if (grouped && g.odd && lab) pg.drawRectangle({ x: M + .7, y: y - h2 + .4, width: TW - 1.4, height: h2 - .8, color: shade });
      const mid = y - h2 / 2;
      nm.forEach((l, j) => text(pg, l, nx0 + nw / 2, mid + (nm.length - 1) * 10 / 2 - 3 - j * 10, { s: 8.6, align: 'center' }));
      sp.forEach((l, j) => text(pg, l, xs[4] + cols[4].w / 2, mid + (sp.length - 1) * 10 / 2 - 3 - j * 10, { s: 7.8, align: 'center' }));
      text(pg, it.qty === '' || it.qty == null ? '' : won(it.qty), xs[1] + cols[1].w / 2, mid - 3, { s: 8.6, align: 'center' });
      if (it.price) { text(pg, '₩', xs[2] + 4, mid - 3, { s: 8.6 }); text(pg, won(it.price), xs[2] + cols[2].w - 5, mid - 3, { s: 8.6, align: 'right' }); }
      if (amt) { text(pg, '₩', xs[3] + 4, mid - 3, { s: 8.6 }); text(pg, won(amt), xs[3] + cols[3].w - 5, mid - 3, { s: 8.6, align: 'right' }); }
      y -= h2;
      hl(pg, grouped && lab ? M + gW : M, X1, y);
      if (grouped) g.bottom = y;
    });
    closeGroup();
    // 구분 칸 글자 · 묶음 끝 줄
    groupMarks.forEach((m) => {
      if (!m.label) return;
      hl(m.pg, M, M + gW, m.bottom); hl(m.pg, M, M + gW, m.top); vl(m.pg, M + gW, m.top, m.bottom);
      const ls = wrap(m.label, B, 8.5, gW - 6);
      const c = (m.top + m.bottom) / 2 + (ls.length - 1) * 5.5 - 3;
      ls.forEach((l, j) => text(m.pg, l, M + gW / 2, c - j * 11, { f: B, s: 8.5, align: 'center' }));
    });
    // 합계 줄
    if (y < 40 + (q.vat === '별도' ? 38 : 0)) { pageEnd.push({ pg, y }); hl(pg, M, X1, y, 1.2); pg = page(); y = H - M; tableTop.push({ pg, y, noHead: true }); hl(pg, M, X1, y, 1.2); }
    const lastTop = y;
    if (q.vat === '별도') {
      [['공급가액', tot.supply], ['부가세 (10%)', tot.tax]].forEach(([k, v]) => {
        text(pg, k, xs[2] - 6, y - 13, { s: 8.6, align: 'right' });
        text(pg, '₩', xs[3] + 4, y - 13, { s: 8.6 }); text(pg, won(v), xs[3] + cols[3].w - 5, y - 13, { s: 8.6, align: 'right' });
        y -= 19; hl(pg, M, X1, y);
      });
    }
    const vatTail = q.vat === '면세' ? '(면세)' : '부가세포함';
    text(pg, `합계 : 금${hangulWon(tot.total)}원정(${won(tot.total)}원) ${vatTail}`, X1 - 14, y - 17, { f: B, s: 9.5, align: 'right' });
    y -= 26;
    hl(pg, M, X1, y, 1.2); vl(pg, M, lastTop, y, 1.2); vl(pg, X1, lastTop, y, 1.2);
    pageEnd.push({ pg, y: lastTop });
    // 표 세로줄 (쪽마다 머리줄 위 ~ 그 쪽 마지막 항목)
    tableTop.forEach((t, i) => { const e = pageEnd[i]; if (e && !t.noHead) vlines(t.pg, t.y, e.y); });

    // 비고
    if (q.note) {
      const ls = wrap(q.note, R, 8.6, TW - 20);
      if (y - (ls.length * 12.5 + 38) < 26) { pg = page(); y = H - M; }
      y -= 12;
      const bh = ls.length * 12.5 + 26;
      box(pg, M, y - bh, TW, bh, { bw: 1 });
      text(pg, '비고', M + 8, y - 14, { f: B, s: 8.6 });
      ls.forEach((l, j) => text(pg, l, M + 10, y - 30 - j * 12.5, { s: 8.6 }));
      y -= bh;
    }
    if (pages.length > 1) pages.forEach((p2, i) => text(p2, `${i + 1} / ${pages.length}`, W / 2, 24, { s: 7.5, c: dim, align: 'center' }));
    return pdf.save();
  }

  /** 견적번호 — 화면·서버 같은 규칙: 코드-Q버전-YYMMDD */
  const quoteNo = (code, ver, date) => `${(code || 'MGRM').toUpperCase()}-Q${String(ver).padStart(2, '0')}-${String(date || '').slice(2).replace(/-/g, '')}`;

  return { LAYOUT_VER, LAYOUTS: ['mgrm', 'form', 'brand'], build, buildMgrm, buildForm, buildBrand, hangulWon, calc, quoteNo, won };
});
