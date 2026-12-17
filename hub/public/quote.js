/* 견적서 — 항목·금액을 넣으면 맹그라미 양식 PDF 를 만들어 의뢰 폴더(00_ADMIN/01_CONTRACT_견적계약)에 저장.
   항목은 허브 '견적서' 기록에 남아 다시 열어 고치면 버전만 올려 새 파일로 저장합니다 (예전 파일은 그대로).
   PDF 는 브라우저에서 만듭니다: pdf-lib + fontkit + 나눔스퀘어 (쓰는 글자만 담아 가볍게).
   모양(레이아웃)은 quote-layout.js 에 있고, Claude 커넥터(hub_quote)로 만들 때는 NAS 서버가 같은 파일로 만듭니다. */
(function () {
  const Q = { p: null, base: null, extra: {} };
  const loadJs = (src) => new Promise((ok, no) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src + ' 을 불러오지 못했어요.'));
    document.head.appendChild(s);
  });
  let libs = null;
  async function libs_() {
    if (libs) return libs;
    await loadJs('vendor/pdf-lib.min.js'); await loadJs('vendor/fontkit.umd.min.js');
    // 심볼은 SVG 에서 미리 만든 PNG (서버와 같은 그림 — vendor/mgrm-symbol.png, 1200×334)
    const [r, b, sym] = await Promise.all(['vendor/NanumSquareR.ttf', 'vendor/NanumSquareB.ttf', 'vendor/mgrm-symbol.png']
      .map((u) => fetch(u).then((x) => { if (!x.ok) throw new Error(u + ' 을 불러오지 못했어요.'); return x.arrayBuffer(); })));
    // 1.36.0 MGRM-E 양식 — 직인 · 나눔스퀘어 ExtraBold · Montserrat (없으면 건너뜀)
    const opt = await Promise.all(['vendor/mgrm-stamp.png', 'vendor/NanumSquareEB.ttf', 'vendor/Montserrat-Regular.ttf', 'vendor/Montserrat-SemiBold.ttf']
      .map((u) => fetch(u).then((x) => (x.ok ? x.arrayBuffer() : null)).catch(() => null)));
    libs = { r, b, sym, stamp: opt[0], eb: opt[1], nr: opt[2], nb: opt[3] };
    return libs;
  }
  const L_ = () => window.QuoteLayout;
  const hangulWon = (n) => L_().hangulWon(n);
  const calc = (items, vat) => L_().calc(items, vat);

  // ───────── PDF — 레이아웃은 quote-layout.js (NAS 서버와 같은 파일)
  async function build(q) {
    const L = await libs_();
    return L_().build(q, { PDFLib: window.PDFLib, fontkit: window.fontkit, fontR: L.r, fontB: L.b, symbol: L.sym,
      stamp: L.stamp, fontEB: L.eb, fontNum: L.nr, fontNumB: L.nb,
      company: (WCT.data && WCT.data.companyInfo) || {} });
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
        <div><label>양식</label><select id="qLayout" data-track><option value="mgrm">MGRM-E 견적서 양식 (직인)</option><option value="form">예전 엑셀 양식 (직인)</option><option value="brand">1.0 디자인</option></select></div>
        <div><label>담당 (받는 곳)</label><input id="qPerson" data-track placeholder="예 인력양성지원실 ○○○ 팀장"></div>
        <div><label>부제 (비우면 건명)</label><input id="qSub2" data-track></div>
      </div>
      <div class="row r3">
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
      <div class="qtab"><table><thead><tr><th style="width:9%">구분</th><th style="width:22%">항목</th><th>내용 · 규격</th><th style="width:64px">수량</th><th style="width:58px">단위</th><th style="width:110px">단가</th><th style="width:100px;text-align:right">금액</th><th style="width:28px"></th></tr></thead>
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
    $('qAdd').onclick = () => { const rows = read_().items; rows.push({ group: '', name: '', spec: '', qty: 1, unit: '식', price: '' }); fill_(rows); };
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
      <td><input data-k="group" value="${esc(x.group || '')}" data-track></td>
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
      return { group: g('group').trim(), name: g('name').trim(), spec: g('spec').trim(), qty: g('qty').trim() === '' ? '' : num(g('qty')), unit: g('unit').trim(), price: num(g('price')) };
    });
    return { layout: $('qLayout').value, person: $('qPerson').value.trim(), subtitle: $('qSub2').value.trim(),
      conditions: Q.extra.conditions || [],
      to: $('qTo').value.trim(), date: $('qDate').value, vat: $('qVat').value, title: $('qTitle').value.trim(),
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
    q.no = `${(Q.p.code || 'MGRM').toUpperCase()}-Q${String(verNext()).padStart(2, '0')}-${q.date.slice(2).replace(/-/g, '')}`;   // quote-layout.js quoteNo 와 같은 규칙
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
    $('qLayout').value = base && ['mgrm', 'form', 'brand'].includes(base.layout) ? base.layout : 'mgrm';
    $('qPerson').value = base ? (base.person || '') : '';
    $('qSub2').value = base ? (base.subtitle || '') : '';
    Q.extra = { conditions: base && Array.isArray(base.conditions) ? base.conditions : [] };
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
