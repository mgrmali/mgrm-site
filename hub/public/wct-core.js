/* wct-core.js · v2.0.0 · 2026-11-09
   변경: 저장소를 구글 시트에서 NAS 로 옮김. 로그인은 QNAP 계정(쿠키), 요청은 /api/rpc 로.
   개인키는 NAS 가 관리자에게만 내려줍니다 (비밀번호로 풀 필요 없음). */
/* ══════════════════════════════════════════════════════════
   wct-core.js — 모든 페이지가 함께 쓰는 코어

   여기 한 곳만 고치면 전 페이지에 반영됩니다.
   페이지마다 복사해 두지 마세요.
   ══════════════════════════════════════════════════════════ */

const API = '/api';   // hub.mgrm.kr Worker → NAS 저장 서버

/* 아이패드 창 모드 (1.32.0) — 홈 화면 앱을 창으로 띄우면 왼쪽 위에 창 버튼(점 세 개)이 머리줄을 덮어서,
   그때만 머리줄 왼쪽을 비워 둠. 전체 화면일 땐 그대로. */
(() => {
  const ipad = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const app = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  if (!ipad || !app) return;
  const fit = () => {
    const sw = screen.width, sh = screen.height, land = innerWidth > innerHeight;
    const full = Math.abs(innerWidth - (land ? Math.max(sw, sh) : Math.min(sw, sh))) < 4;
    document.documentElement.classList.toggle('ipadwin', !full);
  };
  fit(); addEventListener('resize', fit);
})();

const ITER = 600000;
const IDLE_LIMIT = 30 * 60 * 1000;   // 30분 무활동 시 자동 잠금

const $ = (id) => document.getElementById(id);
const won = (n) => Number(n || 0).toLocaleString('ko-KR');
const b64e = (b) => {
  const u = new Uint8Array(b); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
};
const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** HTML 이스케이프 — 게시판 등 사용자 입력을 화면에 넣을 때 반드시 통과시킬 것 */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const WCT = {
  auth: '', priv: null, pub: '', data: null, role: 'admin', me: null,

  isAdmin() { return WCT.role === 'admin'; },

  // ────────── 통신
  /* 앱스스크립트는 요청이 겹치면 서로 밀립니다.
     같은 조회가 이미 돌고 있으면 새로 보내지 않고 그 결과를 함께 씁니다. */
  _inflight: {},

  async api(action, body = {}) {
    const dedupe = action === 'bootstrap' || action === 'envelope';
    const sig = dedupe ? action + ':' + JSON.stringify(body) : null;
    if (sig && WCT._inflight[sig]) return WCT._inflight[sig];

    const run = (async () => {
      const r = await fetch(API + '/rpc', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ action }, body)),
      });
      const j = await r.json();
      if (j.relogin || r.status === 401) {
        sessionStorage.removeItem('wct'); sessionStorage.removeItem('wct_data');
        location.href = 'login?next=' + encodeURIComponent(location.pathname.split('/').pop() || 'admin.html');
        throw new Error('다시 로그인해 주세요.');
      }
      if (!j.ok) throw new Error(j.error || '요청에 실패했습니다.');
      return j;
    })();

    if (sig) {
      WCT._inflight[sig] = run;
      run.finally(() => { delete WCT._inflight[sig]; });
    }
    return run;
  },

  async status() {
    return (await fetch(API + '/public', { method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'status' }) })).json();
  },

  // ────────── 비밀번호 → 키
  async derive(pw, salt, mode) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw),
      'PBKDF2', false, ['deriveBits', 'deriveKey']);
    const p = { name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' };
    if (mode === 'auth') return b64e(await crypto.subtle.deriveBits(p, base, 256));
    return crypto.subtle.deriveKey(p, base, { name: 'AES-GCM', length: 256 },
      false, ['encrypt', 'decrypt']);
  },

  /** PD 계정 토큰 — 아이디+비밀번호를 서버가 준 솔트로 늘려 만든다.
      비밀번호 자체는 절대 전송되지 않고, 이 토큰으로는 개인키를 열 수 없다. */
  async userToken(userId, pw, saltB64) {
    const base = await crypto.subtle.importKey('raw',
      new TextEncoder().encode(String(userId).trim().toLowerCase() + '\u0000' + pw),
      'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: b64d(saltB64), iterations: ITER, hash: 'SHA-256' }, base, 256);
    return b64e(bits);
  },

  newSalt() { return b64e(crypto.getRandomValues(new Uint8Array(16))); },

  /* ── 복구 코드
     사람이 옮겨 적기 쉽도록 헷갈리는 글자(I,O,0,1)를 뺀 20자를
     4자씩 끊어 씁니다. 대소문자와 하이픈은 무시합니다. */
  newRecoveryCode() {
    const cs = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const a = crypto.getRandomValues(new Uint8Array(20));
    const s = Array.from(a, (n) => cs[n % cs.length]).join('');
    return s.match(/.{1,4}/g).join('-');
  },

  normalizeCode(code) {
    return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  },

  /** 개인키(pkcs8)를 주어진 비밀문구로 감싼다 */
  async wrapKey(pkcs8, secret, saltB64) {
    const key = await WCT.derive(secret, b64d(saltB64), 'key');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, pkcs8);
    return { wrapped: b64e(wrapped), iv: b64e(iv) };
  },

  /** 감싸인 개인키를 비밀문구로 푼다. 실패하면 null */
  async unwrapKey(wrappedB64, ivB64, secret, saltB64) {
    try {
      const key = await WCT.derive(secret, b64d(saltB64), 'key');
      return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(ivB64) },
        key, b64d(wrappedB64));
    } catch { return null; }
  },

  // ────────── 봉투
  async seal(payload, pubB64) {
    const pub = await crypto.subtle.importKey('spki', b64d(pubB64 || WCT.pub),
      { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    const aes = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes,
      new TextEncoder().encode(JSON.stringify(payload)));
    const wk = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub,
      await crypto.subtle.exportKey('raw', aes));
    return { v: 1, kind: payload.kind || 'record', alg: 'RSA-OAEP-256+AES-256-GCM',
             wk: b64e(wk), iv: b64e(iv), ct: b64e(ct) };
  },

  async open(env) {
    const rawAes = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, WCT.priv, b64d(env.wk));
    const aes = await crypto.subtle.importKey('raw', rawAes, 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(env.iv) },
      aes, b64d(env.ct));
    return JSON.parse(new TextDecoder().decode(plain));
  },

  // ────────── 세션 (탭 안에서만 유지, 탭 닫으면 소멸)
  async saveSession(pkcs8B64) {
    sessionStorage.setItem('wct', JSON.stringify({
      auth: WCT.auth, pub: WCT.pub, priv: pkcs8B64 || '',
      role: WCT.role, me: WCT.me, at: Date.now(),
    }));
  },

  touch() {
    const raw = sessionStorage.getItem('wct');
    if (!raw) return;
    const s = JSON.parse(raw);
    s.at = Date.now();
    sessionStorage.setItem('wct', JSON.stringify(s));
  },

  /** 로그인 쿠키로 서버에 내 정보(역할·개인키)를 받아 탭 세션을 채웁니다 */
  async fetchMe() {
    const r = await fetch(API + '/rpc', { method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'me' }) });
    if (r.status === 401) return false;
    const j = await r.json();
    if (!j.ok) return false;
    WCT.auth = 'cookie';
    WCT.role = j.role || 'pd';
    WCT.me = j.me || null;
    WCT.pub = j.pub || '';
    WCT.priv = j.pkcs8
      ? await crypto.subtle.importKey('pkcs8', b64d(j.pkcs8),
          { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt'])
      : null;
    await WCT.saveSession(j.pkcs8 || '');
    return true;
  },

  async restore() {
    const raw = sessionStorage.getItem('wct');
    if (!raw) { try { return await WCT.fetchMe(); } catch { return false; } }
    let s;
    try { s = JSON.parse(raw); } catch { return false; }
    if (!s.auth || Date.now() - (s.at || 0) > IDLE_LIMIT) {
      sessionStorage.removeItem('wct');
      return false;
    }
    try {
      // PD 계정에는 개인키가 없습니다 (주민번호·계좌를 열 수 없음)
      WCT.priv = s.priv
        ? await crypto.subtle.importKey('pkcs8', b64d(s.priv),
            { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt'])
        : null;
      WCT.auth = s.auth;
      WCT.pub = s.pub || '';
      WCT.role = s.role || 'admin';
      WCT.me = s.me || null;
      WCT.touch();
      return true;
    } catch {
      sessionStorage.removeItem('wct');
      return false;
    }
  },

  lock() {
    sessionStorage.removeItem('wct');
    sessionStorage.removeItem('wct_data');
    WCT.priv = null; WCT.auth = ''; WCT.data = null;
    WCT.role = 'admin'; WCT.me = null; WCT._cache = {}; WCT._fpKey = null;
    fetch(API + '/logout', { method: 'POST', credentials: 'same-origin' })
      .catch(() => {}).finally(() => { location.href = 'login'; });
  },

  /** 하위 페이지 진입점. 잠겨 있으면 허브로 돌려보낸다.
      adminOnly=true 인 페이지는 PD 가 들어오면 되돌린다. */
  async requireAuth(adminOnly = false) {
    if (!await WCT.restore()) {
      location.href = 'login?next=' + encodeURIComponent(location.pathname.split('/').pop());
      return false;
    }
    if (adminOnly && !WCT.isAdmin()) {
      location.href = 'admin.html?denied=1';
      return false;
    }
    return true;
  },

  /* 주민번호 지문(blind index)
       같은 번호 → 같은 지문, 지문 → 원본 복원 불가.
       키는 마스터 비밀번호에서 유도하므로 서버에는 절대 없다.
       덕분에 시트만 털려도 지문으로 주민번호를 알아낼 수 없다. */
  _fpKey: null,

  async fpKey() {
    if (WCT._fpKey) return WCT._fpKey;
    // 개인키를 재료로 삼는다 — 이 브라우저에서 잠금을 푼 사람만 만들 수 있다
    const seed = sessionStorage.getItem('wct');
    if (!seed) throw new Error('잠금이 풀려 있지 않습니다.');
    const priv = JSON.parse(seed).priv;
    const bits = await crypto.subtle.digest('SHA-256',
      new TextEncoder().encode('wct-fp-v1:' + priv));
    WCT._fpKey = await crypto.subtle.importKey('raw', bits,
      { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return WCT._fpKey;
  },

  /** 주민번호 → 지문 문자열 (숫자만 남겨 정규화 후 HMAC) */
  async fingerprint(rrn) {
    const digits = String(rrn || '').replace(/\D/g, '');
    if (digits.length !== 13) return '';
    const key = await WCT.fpKey();
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(digits));
    return b64e(sig).replace(/[+/=]/g, '').slice(0, 22);
  },

  /** 봉투 여러 개를 한 번에 열어 캐시에 채웁니다.
      명세서·영수증처럼 여러 사람을 한꺼번에 다룰 때 씁니다. */
  async revealMany(list) {
    const need = list.filter((p) => p && p.envFileId && !WCT._cache[p.envFileId]);
    if (!need.length) return;
    const ids = [...new Set(need.map((p) => p.envFileId))];
    const r = await WCT.api('envelopes', { fileIds: ids });
    for (const id of ids) {
      const env = r.envelopes[id];
      if (!env) continue;
      try { WCT._cache[id] = await WCT.open(env); } catch (e) {}
    }
  },

  /** 인력 봉투를 열어 계좌·주민번호 등 원본을 꺼낸다.
      한 번 연 것은 탭이 살아 있는 동안 재사용한다(매번 서버를 두드리지 않도록). */
  _cache: {},
  async reveal(person) {
    if (!person || !person.envFileId) throw new Error('저장된 정보가 없습니다.');
    if (WCT._cache[person.envFileId]) return WCT._cache[person.envFileId];
    const env = (await WCT.api('envelope', { fileId: person.envFileId })).envelope;
    const data = await WCT.open(env);
    WCT._cache[person.envFileId] = data;
    return data;
  },

  /* 페이지를 옮겨도 방금 받은 데이터를 다시 씁니다.
     force=true 는 내가 뭔가 바꾼 직후에만 쓰세요. */
  DATA_TTL: 90 * 1000,

  /* 저장 직후 전체를 다시 읽으면 느립니다.
     화면에 이미 반영해 둔 경우에는 이걸 써서 뒤에서 조용히 맞춥니다. */
  _pending: null,
  syncLater() {
    clearTimeout(WCT._pending);
    WCT._pending = setTimeout(function () {
      WCT.load(true).catch(function () {});
    }, 1500);
  },

  async load(force = false) {
    if (!force) {
      if (WCT.data) { WCT.touch(); return WCT.data; }
      try {
        const raw = sessionStorage.getItem('wct_data');
        if (raw) {
          const c = JSON.parse(raw);
          if (Date.now() - c.at < WCT.DATA_TTL) {
            WCT.data = c.d; WCT.touch(); return WCT.data;
          }
        }
      } catch {}
    }
    WCT.data = await WCT.api('bootstrap', force ? { fresh: true } : {});
    if (WCT.data.role) WCT.role = WCT.data.role;
    try { sideUpdate(WCT.data); } catch {}
    if (WCT.data.me) WCT.me = WCT.data.me;
    try {
      sessionStorage.setItem('wct_data', JSON.stringify({ at: Date.now(), d: WCT.data }));
    } catch {}
    WCT.touch();
    return WCT.data;
  },

  /* 화면을 먼저 그리고 데이터는 뒤에서 갱신.
     캐시가 신선하면 조회를 아예 하지 않습니다.
     예전에는 캐시로 한 번, 최신으로 또 한 번 불러 요청이 두 배였습니다. */
  async loadThenRefresh(render) {
    const fresh = WCT.data ||
      (() => { try {
        const c = JSON.parse(sessionStorage.getItem('wct_data') || 'null');
        return c && Date.now() - c.at < WCT.DATA_TTL ? c.d : null;
      } catch { return null; } })();

    if (fresh) {
      WCT.data = fresh;
      try { sideUpdate(WCT.data); } catch {}
      render();
      // 캐시가 꽤 지났을 때만 뒤에서 한 번 갱신합니다
      const raw = sessionStorage.getItem('wct_data');
      let age = Infinity;
      try { age = Date.now() - JSON.parse(raw).at; } catch {}
      if (age > 30 * 1000) {
        const before = JSON.stringify(WCT.data);
        try {
          await WCT.load(true);
          if (JSON.stringify(WCT.data) !== before) render();
        } catch {}
      }
      return;
    }
    await WCT.load(false);
    render();
  },
};

/** 클립보드 복사 — https 가 아닌 환경까지 대비한 폴백 포함 */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    document.body.removeChild(ta);
    return ok;
  }
}

/** 화면 하단에 잠깐 뜨는 알림 */
/* 금액 칸: 치는 동안 1,000,000 처럼 쉼표를 넣어 보여 줌 (input[data-money], 1.27.0)
   읽는 쪽은 모두 숫자만 뽑아 쓰므로 쉼표가 있어도 됨 */
document.addEventListener('input', (e) => {
  const el = e.target;
  if (!el || !el.matches || !el.matches('input[data-money]')) return;
  const v = el.value, pos = el.selectionStart == null ? v.length : el.selectionStart;
  const before = v.slice(0, pos).replace(/[^\d]/g, '').length;
  const d = v.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '');
  const f = d ? Number(d).toLocaleString('ko-KR') : '';
  if (f === v) return;
  el.value = f;
  let i = 0, n = 0;
  while (i < f.length && n < before) { if (/\d/.test(f[i])) n++; i++; }
  try { el.setSelectionRange(i, i); } catch {}
}, true);
const moneyIn = (n) => (Number(n) ? Number(n).toLocaleString('ko-KR') : '');

function toast(text, bad = false) {
  // 프로젝트 방 안에 띄운 화면(embed)이면 알림은 바깥 화면에 (안쪽 화면 맨 아래는 안 보일 수 있어서)
  if (document.body && document.body.classList.contains('embed') && window.parent !== window) {
    try { window.parent.postMessage({ mgrm: 'toast', t: String(text), bad: !!bad }, location.origin); return; } catch {}
  }
  let el = document.getElementById('__toast');
  if (!el) {
    el = document.createElement('div');
    el.id = '__toast';
    // 오른쪽 아래 가장자리 (가운데 아래에 떠서 표 합계·버튼을 가리던 것 정리, 1.26.0)
    el.style.cssText = 'position:fixed;right:20px;bottom:20px;max-width:min(380px,calc(100vw - 24px));' +
      'padding:12px 20px;border-radius:4px;font-size:13px;z-index:999;' +
      'box-shadow:0 6px 24px rgba(0,0,0,.5);transition:opacity .25s;pointer-events:none';
    document.body.appendChild(el);
  }
  el.style.background = bad ? '#2a1614' : '#132318';
  el.style.border = '1px solid ' + (bad ? '#e2564a' : '#4ea87a');
  el.style.color = bad ? '#f0a89f' : '#9fd9bb';
  el.textContent = text;
  el.style.opacity = '1';
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.style.opacity = '0'; }, 1800);
}

/** 계좌를 은행·번호·예금주까지 붙여 한 줄로 */
function accountLine(bank, account, holder) {
  return [bank, account, holder ? `(${holder})` : ''].filter(Boolean).join(' ');
}

// 활동 감지 — 마우스/키보드가 움직이면 잠금 시계를 되돌린다
['click', 'keydown', 'scroll'].forEach((e) =>
  window.addEventListener(e, () => WCT.touch(), { passive: true }));

/* ══════════════ 세액 계산 ══════════════ */

function trunc(v, u) { return Math.floor(v / u) * u; }

/* 소득구분
   biz   사업소득 3.3%  — 계속·반복적 인적용역 (프리랜서)
   other 기타소득 8.8%  — 일시적 인적용역 (단기 알바, 강연 등)     */
const INCOME_TYPES = {
  biz:   { label: '사업소득 3.3%', code: 'A25', short: '프리랜서' },
  other: { label: '기타소득 8.8%', code: 'A40', short: '일반·학생' },
};

/** 사업소득 3.3% — 소득세 1,000원 미만이면 소액부징수(징수 X, 신고 O) */
function calcBizTax(gross, unit = 10) {
  gross = Math.round(Number(gross) || 0);
  if (gross <= 0) return null;
  const it = trunc(gross * 0.03, unit);
  if (it < 1000) {
    return { type: 'biz', gross, base: gross, incomeTax: 0, localTax: 0,
             net: gross, exempt: '소액부징수' };
  }
  const lt = trunc(it * 0.1, unit);
  return { type: 'biz', gross, base: gross, incomeTax: it, localTax: lt,
           net: gross - it - lt, exempt: '' };
}

/** 기타소득 8.8% — 필요경비 60% 차감 후 20%.
    기타소득금액(=지급액의 40%)이 5만원 이하면 과세최저한으로 비과세.
    즉 지급액 125,000원 이하는 세금이 0원입니다. */
function calcOtherTax(gross, unit = 10, expenseRate = 0.6) {
  gross = Math.round(Number(gross) || 0);
  if (gross <= 0) return null;
  const base = Math.round(gross * (1 - expenseRate));
  if (base <= 50000) {
    return { type: 'other', gross, base, incomeTax: 0, localTax: 0,
             net: gross, exempt: '과세최저한' };
  }
  const it = trunc(base * 0.2, unit);
  const lt = trunc(it * 0.1, unit);
  return { type: 'other', gross, base, incomeTax: it, localTax: lt,
           net: gross - it - lt, exempt: '' };
}

/** 소득구분에 맞는 계산기를 고른다 */
function calcTax(gross, unit = 10, type = 'biz') {
  return type === 'other' ? calcOtherTax(gross, unit) : calcBizTax(gross, unit);
}

/** 실지급액에서 세전 금액 역산 */
function calcFromNet(net, type = 'biz') {
  net = Math.round(Number(net) || 0);
  const g0 = Math.round(net / (type === 'other' ? 0.912 : 0.967));
  for (let d = 0; d < 600; d++) {
    for (const g of (d ? [g0 + d, g0 - d] : [g0])) {
      if (g <= 0) continue;
      const r = calcTax(g, 10, type);
      if (r && r.net === net) return r;
    }
  }
  return calcTax(g0, 10, type);
}

/* 4대보험 근로자 부담분
   계산값은 참고치입니다. 공단 고지서 금액이 정답이며 화면에서 덮어쓸 수 있습니다.
      국민연금은 기준소득월액 등급으로 부과되어 단순 비율과 다를 수 있습니다. */
function calcInsurance(gross, opt = {}) {
  const g = Math.round(Number(gross) || 0);
  const r = (WCT.data && WCT.data.rates) || {};
  const num = (k, d) => Number(r[k] != null ? r[k] : d) || 0;
  // 공단은 통상 10원 미만을 버립니다. 고지서와 다르면 설정에서 단위를 바꾸세요.
  const unit = Math.max(1, num('요율_절사단위', 10));
  const floor = (v) => Math.floor(v / unit) * unit;

  const np = opt.np === false ? 0 : floor(g * num('요율_국민연금', 4.75) / 100);
  const hi = opt.hi === false ? 0 : floor(g * num('요율_건강보험', 3.595) / 100);
  const ltc = hi ? floor(hi * num('요율_장기요양', 13.14) / 100) : 0;
  const ei = opt.ei === true ? floor(g * num('요율_고용보험', 0.9) / 100) : 0;
  return { np, hi, ltc, ei, total: np + hi + ltc + ei };
}

/** 부가세 — 공급가액 기준 10% */
function calcVat(supply) {
  const s = Math.round(Number(supply) || 0);
  return { supply: s, vat: Math.floor(s * 0.1), total: s + Math.floor(s * 0.1) };
}

/** 합계금액에서 공급가액·부가세 역산 */
function vatFromTotal(total) {
  const t = Math.round(Number(total) || 0);
  const supply = Math.round(t / 1.1);
  return { supply, vat: t - supply, total: t };
}

/* ══════════════ 마스킹 ══════════════ */

const maskRrn = (v) => {
  const d = String(v || '').replace(/\D/g, '');
  return d.length === 13 ? `${d.slice(0, 6)}-${d[6]}******` : '-';
};
const maskAcc = (v) => {
  const d = String(v || '').replace(/\D/g, '');
  return d.length < 5 ? '-' : '*'.repeat(d.length - 4) + d.slice(-4);
};

/* 계좌번호에서 숫자만 남깁니다.
   제출자가 은행명·하이픈·공백을 섞어 적어도 은행 홈페이지 입력칸에
   그대로 붙여넣을 수 있는 형태로 만들어 줍니다.
   예: '국민 1002-123-456789' → '1002123456789' */
const accDigits = (v) => String(v || '').replace(/\D/g, '');

/* ══════════════ 날짜 · 기한 ══════════════ */

/* 날짜는 반드시 '한국 시간 기준'으로 뽑습니다.
   toISOString() 은 UTC라서 오전 9시 이전에 쓰면 하루 전날이 나옵니다.
   (매월 1일 아침이면 귀속월까지 지난달로 잡히는 사고가 납니다) */
const _pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${_pad(d.getMonth() + 1)}-${_pad(d.getDate())}`;
const today = () => ymd(new Date());
const thisYm = () => today().slice(0, 7);

/** 원천세: 지급월의 다음 달 10일 */
function whtDeadline(payYm) {
  const [y, m] = payYm.split('-').map(Number);
  return new Date(m === 12 ? y + 1 : y, m === 12 ? 0 : m, 10);
}

/** 간이지급명세서(사업·기타소득): 지급월의 '다음 달 말일' (소득세법: 소득 지급일이 속하는 달의 다음 달 말일)
    new Date(y, monthIndex, 0) 은 monthIndex 직전 달의 말일을 준다.
    m 이 1~12 이므로 다음 달 말일은 monthIndex = m + 1 이다.
    (예: 2026-08 지급 → new Date(2026, 9, 0) = 2026-09-30) */
function stmtDeadline(ym) {
  const [y, m] = ym.split('-').map(Number);
  return m === 12 ? new Date(y + 1, 1, 0) : new Date(y, m + 1, 0);
}

/** 지급 한 건이 신고에 잡히는 달 = 실제 지급일의 달 (지급일이 비어 있으면 귀속월로 대신) */
const payMonth = (p) => (p.payDate || '').slice(0, 7) || p.ym || '';

function dday(date) {
  const left = Math.ceil((date - new Date()) / 86400000);
  return {
    left,
    text: left < 0 ? `${-left}일 지남` : left === 0 ? '오늘' : `D-${left}`,
    color: left < 0 ? 'var(--bad)' : left <= 3 ? 'var(--warn)' : 'var(--dim)',
  };
}

/** 원천세 집계 — '지급일'이 속한 달 기준 (귀속월 아님)
    사업소득(A25)과 기타소득(A40)은 신고서에서 칸이 다르므로 나눠서 낸다 */
function whtAggregate(payYm) {
  const all = (WCT.data.payments || []).filter(
    (p) => (p.payDate || '').slice(0, 7) === payYm && p.status !== '예정');
  const part = (type) => {
    const list = all.filter((p) => (p.incomeType || 'biz') === type);
    return { list, count: new Set(list.map((p) => p.personId)).size,
      gross: list.reduce((a, p) => a + p.gross, 0),
      tax: list.reduce((a, p) => a + p.incomeTax, 0),
      local: list.reduce((a, p) => a + p.localTax, 0) };
  };
  const biz = part('biz'), other = part('other');
  return {
    list: all, biz, other,
    count: new Set(all.map((p) => p.personId)).size,
    gross: biz.gross + other.gross,
    tax: biz.tax + other.tax,
    local: biz.local + other.local,
    accrual: [...new Set(all.map((p) => p.ym))].sort(),
  };
}

/* ══════════════ 캘린더에 보낼 일정 ══════════════
   key 를 기준으로 갱신하므로 여러 번 눌러도 일정이 늘어나지 않습니다. */

function vatDeadlines(year) {
  return [
    { key: `vat-${year}-1`, date: `${year}-04-25`, title: '부가세 · 1기 예정 (1~3월)' },
    { key: `vat-${year}-2`, date: `${year}-07-25`, title: '부가세 · 1기 확정 (4~6월)' },
    { key: `vat-${year}-3`, date: `${year}-10-25`, title: '부가세 · 2기 예정 (7~9월)' },
    { key: `vat-${year}-4`, date: `${year + 1}-01-25`, title: '부가세 · 2기 확정 (10~12월)' },
  ];
}

/** 캘린더 제목용 짧은 월 표기. 올해면 '8월', 다른 해면 '25년 8월' */
function shortYm(ym, baseYear) {
  const [y, m] = ym.split('-').map(Number);
  return y === baseYear ? `${m}월` : `${String(y).slice(2)}년 ${m}월`;
}

function buildCalendarEvents(D) {
  const ev = [];
  const now = new Date();
  const Y = now.getFullYear();

  // 원천세 — 지급월 기준 (급여만 있어도 신고 대상)
  const paid = (D.payments || []).filter((p) => p.status !== '예정')
    .map((p) => (p.payDate || '').slice(0, 7)).filter(Boolean);
  const wage = (D.payroll || []).map((r) => r.ym);
  [...new Set([...paid, ...wage])].sort().forEach((m) => {
    ev.push({ key: `wht-${m}`, date: ymd(whtDeadline(m)), remind: 3,
      title: `원천세 · ${shortYm(m, Y)} 지급분`,
      desc: '홈택스(소득세)와 위택스(지방소득세)를 둘 다 하셔야 합니다.\n' +
            '업무 허브 → 원천징수 → 원천세 탭 → [신고 순서 보기]' });
  });

  // 간이지급명세서 — 지급월 기준, 다음 달 말일 (원천세는 다음 달 10일)
  [...new Set((D.payments || []).filter((p) => p.status === '지급완료')
    .map(payMonth).filter(Boolean))].sort().forEach((m) => {
    ev.push({ key: `stmt-${m}`, date: ymd(stmtDeadline(m)), remind: 3,
      title: `지급명세서 · ${shortYm(m, Y)} 지급분`,
      desc: '업무 허브 → 원천징수 → 월별 신고 탭 → [엑셀 만들기]' });
  });

  // 부가세 · 법인세
  const y = now.getFullYear();
  [y - 1, y, y + 1].forEach((yy) => vatDeadlines(yy).forEach((v) =>
    ev.push(Object.assign({ remind: 5,
      desc: '업무 허브 → 세금계산서 → 부가세 탭' }, v))));
  [y, y + 1].forEach((yy) => ev.push({ key: `corp-${yy}`, date: `${yy}-03-31`,
    remind: 14, title: `법인세 · ${yy - 1}년 귀속`,
    desc: '결산·세무조정이 필요합니다. 세무사에게 맡기세요.' }));

  // 프로젝트 마감
  const projById = {};
  (D.projects || []).forEach((p) => { projById[p.id] = p; });
  (D.projects || []).filter((p) => p.active !== false && p.due && p.stage !== '완료')
    .forEach((p) => {
      ev.push({ key: `proj-${p.id}`, date: p.due, remind: 3,
        title: p.code ? `[${p.code}] 마감_${p.name}` : `마감 · ${p.name}`,
        desc: (p.client ? `클라이언트: ${p.client}\n` : '') + `단계: ${p.stage}` });
    });

  /* 작업 — 캘린더를 켠 것만 넣습니다.
     마감일이 없거나, 이미 완료했거나, 프로젝트가 끝났으면 넣지 않습니다. */
  (D.tasks || []).filter((t) => t.cal && t.due && !t.done).forEach((t) => {
    const p = projById[t.projectId];
    if (!p || p.active === false || p.stage === '완료') return;
    ev.push({ key: `task-${t.id}`, date: t.due, remind: 2,
      title: p.code ? `[${p.code}] ${t.title}` : `${t.title} · ${p.name}`,
      desc: `프로젝트: ${p.name}\n단계: ${t.stage}` +
            (t.assignee ? `\n담당: ${t.assignee}` : '') });
  });

  // 1년 넘게 지난 것은 만들지 않습니다
  const cut = ymd(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()));
  return ev.filter((e) => e.date >= cut);
}

/* ══════════════ 타임라인 (2.0) — 홈 2주 · 프로젝트 목록 · 프로젝트 방이 같이 씀
   heads: [{h: 칸 머리 html, off}] · lanes: [{t: 줄 이름, clips: [{a, b, cls, t, h, title}]}] (a·b 는 0~칸 수, b 는 끝 칸 다음)
   겹치지 않는 클립은 한 줄에 담음 · now: 재생선 위치(칸) */
function timeline(heads, lanes, now) {
  const n = heads.length;
  const line = (l) => {
    const rows = [];
    l.clips.slice().sort((x, y) => x.a - y.a || x.b - y.b).forEach((c) => {
      const r = rows.find((q) => q[q.length - 1].b <= c.a); if (r) r.push(c); else rows.push([c]);
    });
    return rows.map((r, i) => `<div class="ln gr">${i ? '' : `<em>${esc(l.t)}</em>`}${r.map((c) =>
      `<a class="clip ${c.cls || ''}" style="grid-row:1;grid-column:${c.a + 1}/${c.b + 1}" href="${esc(c.h || '#')}" title="${esc(c.title || c.t)}"><span>${esc(c.t)}</span></a>`).join('')}</div>`);
  };
  return `<div class="tl" style="--n:${n}"><div class="gr">${heads.map((h) => `<div class="th${h.off ? ' off' : ''}">${h.h}</div>`).join('')}</div>
    <div class="lanes"><div class="bgr gr" aria-hidden="true">${'<span></span>'.repeat(n)}</div>${lanes.flatMap(line).join('')}</div>
    ${now == null ? '' : `<div class="ph" aria-hidden="true" style="left:calc(52px + (100% - 52px) * ${now / n})"></div>`}</div>`;
}
const dayAdd = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
const mdS = (s) => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`;
const leftS = (s) => { const n = dayDiff(today(), s); return n < 0 ? `${-n}일 지남` : n === 0 ? '오늘' : n === 1 ? '내일' : `${n}일 남음`; };
/** 지금 단계에서 다음에 할 일 + 지난 단계에 안 끝난 일 */
const STAGE_ORDER = ['프리', '프로덕션', '포스트', '완료'];
function projNext(p, D) {
  const ts = (D.tasks || []).filter((t) => t.projectId === p.id && !t.done).sort((a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) || a.order - b.order || a.id - b.id);
  const at = STAGE_ORDER.indexOf(p.stage || '프리');
  return { left: ts.length, next: ts.find((t) => t.stage === p.stage) || ts.find((t) => STAGE_ORDER.indexOf(t.stage) > at) || ts[0], old: ts.filter((t) => STAGE_ORDER.indexOf(t.stage) < at) };
}

/* ══════════════ 왼쪽 메뉴 (모든 허브 화면 공통) ══════════════
   카테고리를 왼쪽에 세로로, 오른쪽은 그 화면 내용. 좁은 화면(900px 아래)에서는 ☰ 로 여닫음.
   알림(분홍 글자)은 홈에서 계산해 두고 다른 화면에서도 그대로 보여 줌 (sessionStorage) */
const SIDE_MENU = [
  { items: [{ h: 'admin.html', t: '홈', b: 'badgeHome' }] },
  { g: '업무', items: [
    { h: 'projects.html', t: '프로젝트', b: 'badgeProj' },
    { h: 'reviews.html?inq', t: '문의 · 문진', b: 'badgeInq', a: 1 },
    { h: 'board.html', t: '게시판', b: 'badgeBoard' },
    { h: 'find.html', t: '자료 찾기' }] },
  { g: '사람', a: 1, items: [
    { h: 'contacts.html', t: '연락처', b: 'badgeCon' }] },
  { g: '경영 · 세무', a: 1, items: [
    { h: 'invoices.html', t: '세금계산서', b: 'badgeInv' },
    { h: 'withholding.html', t: '원천징수', b: 'badgeWht' },
    { h: 'papers.html', t: '회사 서류', b: 'badgePap' },
    { h: 'vault.html', t: '금고', b: 'badgeVault' }] },
  // 1.27.0: 테이크 체크·리뷰·납품은 프로젝트 방 › 외부 접속에서 (메뉴에는 홈페이지 문의·문진만)
  { g: '도구', items: [
    { h: 'https://diary.mgrm.kr/', t: '컬러 다이어리', ext: 1 }] },
];
function mountSide() {
  if ($('__side')) return;
  const here = (location.pathname.split('/').pop() || 'admin.html').replace(/^$/, 'admin.html');
  const admin = WCT.isAdmin();
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem('wct.side') || '{}'); } catch {}
  const nav = document.createElement('nav');
  nav.className = 'side'; nav.id = '__side';
  nav.innerHTML = `
    <a class="sbrand" href="admin.html" title="허브 홈"><img src="logo.png" alt="맹그라미"><span>업무 허브</span></a>
    <button class="sfind" id="__find" type="button"><span>찾기</span><kbd>${/Mac|iP/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd></button>
    <div class="sgroups">${SIDE_MENU.filter((g) => admin || !g.a).map((g) => `
      <div class="sg">${g.g ? `<div class="sgh">${esc(g.g)}</div>` : ''}
        ${g.items.filter((x) => admin || !x.a).map((x) => `<a class="si${x.h.split('?')[0] === here && (x.h.includes('?') === /[?&]inq/.test(location.search)) ? ' on' : ''}" href="${x.h}"${x.ext ? ' target="_blank" rel="noopener"' : ''}>
          <b>${esc(x.t)}${x.ext ? ' <i class="ext">↗</i>' : ''}</b>${x.b ? `<em id="${x.b}">${saved[x.b] || ''}</em>` : ''}</a>${x.h === 'projects.html' ? '<div class="ssub" id="__sproj"></div>' : ''}`).join('')}
      </div>`).join('')}
    </div>
    <div class="sfoot">
      <span class="sme">${WCT.me && WCT.me.name ? esc(WCT.me.name) : ''}</span>
      <button class="g sm" id="__lock">로그아웃</button>
    </div>`;
  document.body.insertBefore(nav, document.body.firstChild);
  const dim = document.createElement('div'); dim.className = 'sdim'; dim.onclick = () => document.body.classList.remove('side-open');
  document.body.insertBefore(dim, nav.nextSibling);
  document.body.classList.add('has-side');
  $('__lock').onclick = () => WCT.lock();
  $('__find').onclick = () => quickFind();
  const D = WCT.data || (() => { try { return JSON.parse(sessionStorage.getItem('wct_data') || 'null').d; } catch { return null; } })();
  if (D) { try { sideUpdate(D); } catch {} }
}

/* ───────── 왼쪽 메뉴 알림 — 어느 화면에서든 같은 계산 (예전엔 홈에서만 계산) */
const _dd = (s) => dday(new Date(s + 'T00:00:00'));
const _bd = (txt, hot) => `<span class="badge${hot ? ' ' + hot : ''}">${txt}</span>`;
/* ───────── 결정할 일 (1.26.0) — 프로젝트 방 개요와 홈 '결정할 일 모음'이 같은 계산을 씀
   go: { t: 버튼 글자, tab: 프로젝트 방 탭 | href: 주소 | link: 이 프로젝트에 묶을 리뷰 키 | el: 방 안에서 스크롤할 칸 id } */
const _normT = (x) => String(x || '').replace(/[\s_·\-()（）]/g, '').toLowerCase();
function projMoney(p, D) {
  const mine = (l) => (l || []).filter((x) => x.projectId === p.id);
  const sales = mine(D.sales), pur = mine(D.purchases), pays = mine(D.payments);
  const spent = pays.reduce((a, x) => a + (x.gross || 0), 0) + pur.reduce((a, x) => a + (x.supply || 0), 0);
  const billed = sales.reduce((a, x) => a + (x.supply || 0), 0);
  const inn = sales.filter((x) => x.status === '입금완료').reduce((a, x) => a + (x.supply || 0), 0);
  const plan = (p.plan || []).reduce((a, x) => a + (Number(x.amount) || 0), 0);
  return { sales, pur, pays, spent, billed, inn, plan, budget: p.amount || 0 };
}
function projectDecide(p, D, take) {
  const out = [], t0 = today(), admin = WCT.isAdmin(), done = p.stage === '완료';
  const ts = (D.tasks || []).filter((t) => t.projectId === p.id && !t.done);
  if (!done) {
    const late = ts.filter((t) => t.due && t.due < t0).sort((a, b) => a.due.localeCompare(b.due));
    if (late.length) out.push({ k: 'task', kn: '작업', t: `마감이 지난 작업 ${late.length}개`, s: `가장 오래된 것: ${late[0].title} (${late[0].due})`, go: { t: '작업 보기', tab: 'task' } });
    const soon = ts.filter((t) => t.due && t.due >= t0 && _dd(t.due).left <= 3);
    if (soon.length) out.push({ k: 'task', kn: '작업', t: `3일 안에 마감인 작업 ${soon.length}개`, s: soon.slice(0, 3).map((t) => t.title).join(' · '), go: { t: '작업 보기', tab: 'task' } });
    if (p.due && _dd(p.due).left <= 3) out.push({ k: 'task', kn: '마감', t: `프로젝트 마감 ${_dd(p.due).text}`, s: p.due });
    if (!p.folder) out.push({ k: '', kn: '폴더', t: '의뢰 폴더가 연결되지 않았어요', s: '파일 탭과 자료 찾기에 쓰여요', go: { t: '폴더 연결', tab: 'ov', el: 'dFolder' } });
  }
  if (!admin) return out;
  const R = D.reviews || {}, revs = (R.projects || []).filter((r) => r.projectId === p.id), keys = revs.map((r) => r.key);
  const nc = (R.comments || []).filter((c) => keys.includes(c.key) && !c.read);
  if (nc.length) out.push({ k: 'rev', kn: '리뷰', t: `새 리뷰 코멘트 ${nc.length}개`, s: nc.slice(0, 2).map((c) => `${c.who || '익명'}: ${c.txt}`).join(' / ').slice(0, 90), go: { t: '코멘트 보기', tab: 'rev' }, read: { ids: nc.map((c) => c.id) } });
  (R.records || []).filter((c) => keys.includes(c.key) && !c.read).forEach((c) =>
    out.push({ k: 'dlv', kn: '납품', t: `${c.who}${c.org ? ` (${c.org})` : ''} 님이 납품 파일을 받았어요`, s: [c.at, c.files].filter(Boolean).join(' · '), go: { t: '기록 보기', tab: 'rev' }, read: { kinds: ['records'], key: c.key, who: c.who } }));
  revs.forEach((r) => {
    if ((r.newFiles || []).length) out.push({ k: 'dlv', kn: '납품', t: `납품 폴더에 새 파일 ${r.newFiles.length}개 — 아직 납품 목록에 연결 안 됨`, s: `Web/delivery/${r.key} · ${r.newFiles.slice(0, 2).join(' · ')}${r.newFiles.length > 2 ? ' …' : ''}`, go: { t: '연결하기', href: `reviews.html?files=${encodeURIComponent(r.key)}` } });
    else if (r.deliver && !(R.files || []).some((f) => f.key === r.key && f.active))
      out.push({ k: 'dlv', kn: '납품', t: `'${r.title}' 납품이 열려 있는데 연결한 파일이 없어요`, s: `납품 폴더 Web/delivery/${r.key}`, go: { t: '파일 연결', href: `reviews.html?files=${encodeURIComponent(r.key)}` } });
    if (r.active && r.until && r.until < t0) out.push({ k: 'rev', kn: '만료', t: `'${r.title}' 리뷰 링크가 만료됐어요 (${r.until})`, s: '연장하거나 닫아 주세요', go: { t: '편집', href: `reviews.html?open=${encodeURIComponent(r.key)}` } });
  });
  if (!revs.length && !done && p.stage !== '프리') {
    const n1 = _normT(p.name), c1 = _normT(p.code);
    (R.projects || []).filter((r) => !r.projectId && r.active && n1 && (_normT(r.title).includes(n1) || n1.includes(_normT(r.title)) || (c1 && _normT(r.title).includes(c1))))
      .slice(0, 2).forEach((r) => out.push({ k: 'rev', kn: '리뷰', t: `리뷰 '${r.title} ${r.ver}' 을 이 프로젝트에 연결할까요?`, s: `리뷰 키 ${r.key}`, go: { t: '연결', link: r.key } }));
  }
  if (take && take.unread) out.push({ k: 'take', kn: '테이크', t: `테이크 체크 새 코멘트 ${take.unread}개`, s: take.title, go: { t: '열기', tab: 'take' } });
  // 시안 확인 (1.33.0)
  ((D.proposals || {}).links || []).filter((x) => x.projectId === p.id).forEach((x) => {
    if (x.approval && !x.approval.read) out.push({ k: 'rev', kn: '시안', t: `'${x.title}' ${x.approval.label} 승인됐어요`, s: `${x.approval.name} · ${x.approval.org} · ${x.approval.at}`, go: { t: '보기', tab: 'prop' } });
    if (x.unread) out.push({ k: 'rev', kn: '시안', t: `시안 새 의견 ${x.unread}개`, s: x.title, go: { t: '의견 보기', tab: 'prop' } });
    if (x.active && !x.approval && x.state === 'expired') out.push({ k: 'rev', kn: '시안', t: `'${x.title}' 시안 확인 링크가 만료됐어요 (${x.until})`, s: '연장하거나 닫아 주세요', go: { t: '편집', tab: 'prop' } });
  });
  // 예산
  const M = projMoney(p, D), dd = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
  M.sales.filter((x) => x.status === '발행예정' && x.date && dd(t0, x.date) <= 3).forEach((x) =>
    out.push({ k: 'bud', kn: '예산', t: `세금계산서 발행할 때예요${x.date < t0 ? ` (${x.date} 지남)` : ` (${x.date})`}`, s: `${x.item || x.client} · ${won(x.supply)}원`, go: { t: '예산 보기', tab: 'bud' } }));
  M.sales.filter((x) => x.status === '발행완료' && x.issuedAt && dd(x.issuedAt, t0) > 30).forEach((x) =>
    out.push({ k: 'bud', kn: '예산', t: `입금이 아직이에요 (발행 ${dd(x.issuedAt, t0)}일 지남)`, s: `${x.item || x.client} · ${won(x.total)}원 · 발행 ${x.issuedAt}`, go: { t: '예산 보기', tab: 'bud' } }));
  if (done && M.budget && M.billed < M.budget) out.push({ k: 'bud', kn: '예산', t: `계약금액 중 ${won(M.budget - M.billed)}원이 아직 계산서로 안 잡혔어요`, s: `계약 ${won(M.budget)}원 · 계산서 ${won(M.billed)}원`, go: { t: '예산 보기', tab: 'bud' } });
  const cap = M.plan || M.budget;
  if (cap && M.spent > cap) out.push({ k: 'bud', kn: '예산', t: `쓴 돈이 ${M.plan ? '지출 계획' : '예산'}을 넘었어요`, s: `쓴 돈 ${won(M.spent)}원 / ${M.plan ? '계획' : '예산'} ${won(cap)}원`, go: { t: '예산 보기', tab: 'bud' } });
  return out;
}
function decideAll(D) {
  const tk = (D.scripter && D.scripter.byProject) || [];
  return (D.projects || []).filter((p) => p.active !== false)
    .map((p) => ({ p, items: projectDecide(p, D, tk.find((x) => x.projectId === p.id && x.active)) }))
    .filter((x) => x.items.length)
    .sort((a, b) => (a.p.stage === '완료') - (b.p.stage === '완료') || (a.p.due || '9999').localeCompare(b.p.due || '9999'));
}
function sideBadges(D) {
  const o = {}, admin = WCT.isAdmin();
  try { const n = decideAll(D).reduce((a, x) => a + x.items.length, 0); o.badgeHome = n ? _bd(`확인할 것 ${n}`, 'hot') : ''; } catch { o.badgeHome = ''; }
  const act = (D.projects || []).filter((p) => p.active !== false && p.stage !== '완료');
  const soon = act.filter((p) => p.due && _dd(p.due).left <= 7);
  o.badgeProj = soon.length ? _bd(soon.some((p) => _dd(p.due).left < 0) ? '마감 초과' : `마감 임박 ${soon.length}건`,
    soon.some((p) => _dd(p.due).left < 0) ? 'bad' : 'hot') : act.length ? _bd(`진행 ${act.length}`) : '';
  o.badgeBoard = (D.board || []).some((p) => p.pinned) ? _bd('고정 글', 'hot') : '';
  const s = D.scripter || {};
  o.badgeScr = s.unread ? _bd(`새 코멘트 ${s.unread}`, 'hot') : s.pages ? _bd(`${s.pages}개 열림`) : '';
  const u = (D.reviews && D.reviews.unread) || {}, parts = [];
  if (u.comments) parts.push(`코멘트 ${u.comments}`);
  if (u.records) parts.push(`수령 ${u.records}`);
  if (u.intakes) parts.push(`문진 ${u.intakes}`);
  if (u.inquiries) parts.push(`문의 ${u.inquiries}`);
  const open = ((D.reviews && D.reviews.projects) || []).filter((p) => p.active).length;
  o.badgeRev = parts.length ? _bd(`새 ${parts.join(' · ')}`, 'hot') : open ? _bd(`리뷰 ${open}건 열림`) : '';
  if (s.unread) parts.push(`테이크 ${s.unread}`);
  o.badgeExt = parts.length ? _bd(`새 ${parts.join(' · ')}`, 'hot') : (open || s.pages) ? _bd(`리뷰 ${open} · 테이크 ${s.pages || 0}`) : '';
  o.badgeVault = (D.vault || []).length ? _bd(`${D.vault.length}개`) : '';
  const unpaid = (D.sales || []).filter((x) => x.status === '발행완료');
  const plan = (D.sales || []).filter((x) => x.status === '발행예정');
  const newMail = (D.taxMails || []).filter((m) => m.status === '새로').length;
  o.badgeInv = newMail ? _bd(`새 계산서 메일 ${newMail}`, 'hot') : plan.length ? _bd(`미발행 ${plan.length}건`, 'bad')
    : unpaid.length ? _bd(`미수 ${won(unpaid.reduce((a, x) => a + x.total, 0))}원`, 'hot') : '';
  o.badgeCon = (D.persons || []).length || (D.vendors || []).length ? _bd(`사람 ${(D.persons || []).length} · 거래처 ${(D.vendors || []).length}`) : '';
  o.badgeInq = (u.intakes || u.inquiries) ? _bd(`새 ${[u.intakes ? `문진 ${u.intakes}` : '', u.inquiries ? `문의 ${u.inquiries}` : ''].filter(Boolean).join(' · ')}`, 'hot') : '';
  if (admin) {
    const items = [];
    const done = new Set((D.wht || []).filter((w) => w.hometax).map((w) => w.payYm));
    [...new Set((D.payments || []).filter((p) => p.status !== '예정').map((p) => (p.payDate || '').slice(0, 7)).filter(Boolean))]
      .filter((m) => !done.has(m)).forEach((m) => items.push(dday(whtDeadline(m))));
    const un = {};
    (D.payments || []).filter((p) => p.status === '지급완료').forEach((p) => { const m = payMonth(p); if (m) un[m] = 1; });
    Object.keys(un).forEach((ym) => items.push(dday(stmtDeadline(ym))));
    const urgent = items.filter((d) => d.left <= 7);
    o.badgeWht = urgent.length ? _bd(urgent.some((d) => d.left < 0) ? '기한 초과' : `마감 임박 ${urgent.length}건`,
      urgent.some((d) => d.left < 0) ? 'bad' : 'hot') : '';
  }
  return o;
}
function sideUpdate(D) {
  if (!D || !$('__side')) return;
  const o = sideBadges(D);
  Object.keys(o).forEach((k) => { if ($(k)) $(k).innerHTML = o[k]; });
  try { sessionStorage.setItem('wct.side', JSON.stringify(o)); } catch {}
  // 진행 중 프로젝트 바로가기 (마감 가까운 순, 최대 7개)
  const box = $('__sproj');
  if (!box) return;
  const cur = location.pathname.endsWith('projects.html') ? (location.hash.match(/^#p(\d+)/) || [])[1] : '';
  const act = (D.projects || []).filter((p) => p.active !== false && p.stage !== '완료')
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || b.id - a.id);
  box.innerHTML = act.slice(0, 7).map((p) => {
    const d = p.due ? _dd(p.due) : null;
    return `<a class="sp${String(p.id) === cur ? ' on' : ''}" href="projects.html#p${p.id}" title="${esc(p.name)}">
      <span>${p.code ? `<i>${esc(p.code)}</i>` : ''}${esc(p.name)}</span>${d && d.left <= 7 ? `<em style="color:${d.color}">${d.text}</em>` : ''}</a>`;
  }).join('') + (act.length > 7 ? `<a class="sp more" href="projects.html">＋ ${act.length - 7}개 더</a>` : '');
}

/* ───────── 빠른 찾기 (⌘K / Ctrl+K) — 메뉴 · 프로젝트 · 거래처 · NAS 파일 */
function quickFind() {
  let d = $('__qk');
  if (!d) {
    d = document.createElement('dialog');
    d.id = '__qk'; d.className = 'qk';
    d.innerHTML = `<input id="__qki" placeholder="메뉴 · 프로젝트 · 거래처 · 서버 파일 이름" autocomplete="off" spellcheck="false">
      <div class="qkl" id="__qkl"></div>
      <div class="qkh"><span>↑↓ 고르기</span><span>Enter 열기</span><span>Esc 닫기</span></div>`;
    document.body.appendChild(d);
    const inp = $('__qki');
    let sel = 0, list = [], tm, seq = 0;
    const draw = () => {
      $('__qkl').innerHTML = list.length ? list.map((x, i) => (x.hd ? `<div class="qkg">${esc(x.hd)}</div>` : '') +
        `<a class="qki${i === sel ? ' on' : ''}" data-i="${i}" href="${x.h}"${x.ext ? ' target="_blank" rel="noopener"' : ''}>
          <b>${esc(x.t)}</b><span>${esc(x.s || '')}</span></a>`).join('')
        : `<div class="qke">${inp.value.trim() ? '찾는 중이거나 결과가 없어요.' : '무엇이든 이름으로 찾아요.'}</div>`;
      const on = $('__qkl').querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
    };
    const local = (q) => {
      const D = WCT.data || {}, admin = WCT.isAdmin(), out = [];
      const hit = (...t) => !q || t.join(' ').toLowerCase().includes(q);
      const pages = [];
      SIDE_MENU.forEach((g) => { if (g.a && !admin) return; g.items.forEach((x) => { if (x.a && !admin) return;
        if (hit(x.t, g.g || '')) pages.push({ t: x.t, s: g.g || '', h: x.h, ext: x.ext }); }); });
      pages.slice(0, q ? 6 : 4).forEach((x, i) => out.push(Object.assign(i ? {} : { hd: '메뉴' }, x)));
      const pr = (D.projects || []).filter((p) => hit(p.name, p.client, p.code))
        .sort((a, b) => ((b.active !== false && b.stage !== '완료') - (a.active !== false && a.stage !== '완료')) || b.id - a.id).slice(0, 6);
      pr.forEach((p, i) => out.push(Object.assign(i ? {} : { hd: '프로젝트' }, { t: (p.code ? `[${p.code}] ` : '') + p.name,
        s: [p.client, p.stage].filter(Boolean).join(' · '), h: 'projects.html#p' + p.id })));
      if (admin && q) (D.vendors || []).filter((v) => hit(v.company, v.manager, v.email, v.phone || '')).slice(0, 4)
        .forEach((v, i) => out.push(Object.assign(i ? {} : { hd: '거래처' }, { t: v.company,
          s: [v.manager, v.phone, v.email].filter(Boolean).join(' · '), h: 'contacts.html#v' + v.id })));
      return out;
    };
    const run = () => {
      const q = inp.value.trim().toLowerCase();
      list = local(q); sel = 0; draw();
      clearTimeout(tm);
      if (q.length < 2) return;
      const my = ++seq;
      tm = setTimeout(async () => {
        try {
          const j = await WCT.api('find.search', { q, limit: 8 });
          if (my !== seq) return;
          (j.items || []).slice(0, 8).forEach((f, i) => {
            const dir = f.isdir ? f.path : (f.dir || f.path.split('/').slice(0, -1).join('/'));
            list.push(Object.assign(i ? {} : { hd: '서버 파일' }, { t: (f.isdir ? '[폴더] ' : '') + f.name, s: dir,
              h: 'find.html?' + new URLSearchParams(f.isdir ? { dir: f.path } : { q: f.name, dir }) }));
          });
          draw();
        } catch {}
      }, 250);
    };
    inp.addEventListener('input', run);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault();
        sel = Math.max(0, Math.min(list.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); draw(); }
      else if (e.key === 'Enter' && list[sel]) { e.preventDefault(); const x = list[sel];
        if (x.ext) window.open(x.h, '_blank'); else { d.close(); location.href = x.h; } }
    });
    $('__qkl').addEventListener('click', () => d.close());
    d._run = run;
  }
  if (d.open) return;
  $('__qki').value = '';
  d.showModal(); d._run(); $('__qki').focus();
}
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K') && $('__side')) { e.preventDefault(); quickFind(); }
});
/** 홈에서 계산한 알림을 다른 화면에서도 보이게 저장 */
function saveSideBadges() {
  const o = {};
  SIDE_MENU.forEach((g) => g.items.forEach((x) => { if (x.b && $(x.b)) o[x.b] = $(x.b).innerHTML; }));
  try { sessionStorage.setItem('wct.side', JSON.stringify(o)); } catch {}
}

/* ══════════════ 공통 헤더 ══════════════ */

function mountHeader(title, backTo = 'admin.html') {
  mountSide();
  const el = document.createElement('div');
  el.className = 'appbar';
  el.innerHTML = `
    <button class="g sm sburger" id="__burger" aria-label="메뉴">☰</button>
    <span class="apptitle">${esc(title)}</span>
    <span class="appx" id="__appx"></span>
    <button class="g sm" id="__reload">새로고침</button>`;
  const side = $('__side');
  document.body.insertBefore(el, side.nextSibling.nextSibling);
  // 위 제목줄 높이 — 프로젝트 방 탭 줄이 그 아래에 붙도록 (겹침 정리, 1.26.0)
  const apph = () => document.documentElement.style.setProperty('--apph', el.offsetHeight + 'px');
  apph(); window.addEventListener('resize', apph);
  $('__burger').onclick = () => document.body.classList.toggle('side-open');
  $('__reload').onclick = async () => {
    const b = $('__reload');
    b.disabled = true; b.textContent = '갱신 중…';
    try {
      await WCT.load(true);
      if (typeof window.__onReload === 'function') window.__onReload();
      toast('최신 정보로 갱신했습니다.');
    } catch (e) { toast(e.message, true); }
    finally { b.disabled = false; b.textContent = '새로고침'; }
  };
}

/* ───────── 팝업 공통 (모든 허브 화면)
   · 팝업 바깥(어두운 곳)을 누르거나 Esc 를 누르면 닫힘
   · data-track 붙은 칸을 고친 뒤 저장하지 않았으면 닫기 전에 한 번 물어봄
   · 누르는 즉시 저장되는 것(작업 체크 등)은 data-track 을 안 붙여서 묻지 않음
   · 팝업에 data-ask="문구" 를 붙이면 (예: 한 번만 보여 주는 비밀번호) 닫기 전에 그 문구로 물어봄 */
const DIRTY_ASK = '저장하지 않은 변경이 있어요. 저장하지 않고 닫을까요?';
function dlgAsk(d) { return d.dataset.ask || (d.dataset.dirty ? DIRTY_ASK : ''); }
function closeDlg(d) {
  const ask = dlgAsk(d);
  if (ask && !confirm(ask)) return false;
  delete d.dataset.dirty; delete d.dataset.ask; d.close(); return true;
}
(function () {
  if (typeof HTMLDialogElement === 'undefined') return;
  const open0 = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () { delete this.dataset.dirty; delete this.dataset.ask; return open0.apply(this, arguments); };
  const mark = (e) => {
    const t = e.target;
    if (t && t.matches && t.matches('[data-track]')) { const d = t.closest('dialog'); if (d) d.dataset.dirty = '1'; }
  };
  document.addEventListener('input', mark, true);
  document.addEventListener('change', mark, true);
  const outside = (d, e) => { const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  let downOn = null;   // 바깥에서 눌렀다 바깥에서 뗀 경우만 (글자 드래그하다 밖에서 떼는 건 무시)
  document.addEventListener('mousedown', (e) => {
    downOn = e.target && e.target.tagName === 'DIALOG' && e.target.open && outside(e.target, e) ? e.target : null;
  }, true);
  document.addEventListener('click', (e) => {
    const d = e.target;
    if (!d || d.tagName !== 'DIALOG' || !d.open || downOn !== d || !outside(d, e)) return;
    downOn = null; closeDlg(d);
  });
  document.addEventListener('cancel', (e) => {     // Esc
    const d = e.target;
    if (!d || d.tagName !== 'DIALOG') return;
    const ask = dlgAsk(d);
    if (ask && !confirm(ask)) e.preventDefault(); else { delete d.dataset.dirty; delete d.dataset.ask; }
  }, true);
})();
window.addEventListener('hashchange', () => { try { sideUpdate(WCT.data); } catch {} });
