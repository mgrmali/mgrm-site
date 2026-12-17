/* 견적서 PDF 레이아웃 — 브라우저(quote.js)와 NAS 서버(server.js)가 같은 파일을 씁니다.
   화면(DOM) 코드는 없고, 받은 라이브러리·글꼴·심볼로 PDF 만 만듭니다.
   이 파일을 고치면 NAS 의 HubData/quote-lib/quote-layout.js 도 같이 바꿔 주세요 (LAYOUT_VER 로 확인).

   build(q, deps)
     q    : { to, date, no, title, valid, vat('별도'|'포함'|'면세'), note, items:[{name, spec, qty, unit, price}] }
     deps : { PDFLib, fontkit, fontR, fontB (TTF 바이트), symbol (PNG 바이트), company (companyInfo 칸), date? (PDF 만든 시각) } */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QuoteLayout = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const LAYOUT_VER = '1.0.0';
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

  /** 견적번호 — 화면·서버 같은 규칙: 코드-Q버전-YYMMDD */
  const quoteNo = (code, ver, date) => `${(code || 'MGRM').toUpperCase()}-Q${String(ver).padStart(2, '0')}-${String(date || '').slice(2).replace(/-/g, '')}`;

  return { LAYOUT_VER, build, hangulWon, calc, quoteNo, won };
});
