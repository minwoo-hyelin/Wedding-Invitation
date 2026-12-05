/* =========================================================
   하객용 청첩장 화면 — 내용은 config.js에서 수정하세요.
   ========================================================= */
{
  'use strict';
  const B = window.WeddingBackend, O = window.WEDDING_OPTIONS;
  const PREVIEW = location.hash === '#preview';   // 관리자 편집기 안의 미리보기
  if (location.hash === '#admin') location.replace('admin.html');   // 주소 끝에 #admin → 관리자 페이지
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl = s => esc(s).replace(/\n/g, '<br>');
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 무시 */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* 무시 */ } }
  };
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 앱 내 브라우저(카카오톡 등)는 열리는 동안 화면 크기가 계속 바뀝니다 → 크기가 0.25초간 그대로일 때까지 기다림 (최대 1.6초)
  const viewportStable = new Promise(res => {
    const t0 = Date.now(); let w = innerWidth, h = innerHeight, same = Date.now();
    (function tick() {
      if (innerWidth !== w || innerHeight !== h) { w = innerWidth; h = innerHeight; same = Date.now(); }
      if (Date.now() - same >= 250 || Date.now() - t0 >= 1600) return res();
      setTimeout(tick, 50);
    })();
  });
  const fontReady = Promise.race([
    (document.fonts && document.fonts.load) ? Promise.all(['26px "ZEN SERIF"', '52px "ZEN SERIF"'].map(f => document.fonts.load(f))).catch(() => {}) : Promise.resolve(),
    new Promise(r => setTimeout(r, 1500))
  ]);

  /* ---------- 공통 도우미 ---------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200);
  }
  async function copy(text, label = '복사되었습니다') {
    try { await navigator.clipboard.writeText(text); toast(label); return; } catch (e) { /* 아래 대체 방식 */ }
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove(); toast(ok ? label : '복사하지 못했어요. 길게 눌러 직접 복사해 주세요.');
  }
  /* 이미지 자리: 파일이 없거나 불러오지 못하면 placeholder 표시 */
  function pic(src, label, cls = '', lazy = true) {
    return `<div class="pic ${cls}${src ? '' : ' empty'}">${src ? `<img src="${esc(src)}" alt="" draggable="false" decoding="async"${lazy ? ' loading="lazy"' : ''}>` : ''}<span class="ph">${nl(label)}</span></div>`;
  }
  function bindPics(root) {
    $$('.pic img', root).forEach(im => {
      const box = im.parentElement;
      const fail = () => { if (box.classList.contains('optional')) box.remove(); else box.classList.add('empty'); };
      const ok = () => box.classList.add('loaded');
      im.addEventListener('error', fail, { once: true });
      im.addEventListener('load', ok, { once: true });
      if (im.complete) (im.naturalWidth ? ok : fail)();
    });
  }
  const has = v => v !== undefined && v !== null && String(v).trim() !== '';


  /* ---------- 설정 불러오기: config.js 기본값 + 편집기에서 저장한 값 ---------- */
  let previewInfo = { scrollY: 0, opening: false };
  async function loadSettings() {
    const base = window.WEDDING;
    if (PREVIEW && window.parent !== window) {
      const d = await new Promise(res => {
        const t = setTimeout(() => res(null), 1500);
        window.addEventListener('message', e => {
          if (e.source === window.parent && e.data && e.data.type === 'wedding-draft') { clearTimeout(t); res(e.data); }
        });
        window.parent.postMessage({ type: 'wedding-preview-ready' }, '*');
      });
      if (d && d.settings) { previewInfo = { scrollY: +d.scrollY || 0, opening: !!d.opening }; return O.merge(base, d.settings); }
    }
    // 관리자 편집기에서 저장한 설정: 이 기기에 저장된 것이 있으면 기다리지 않고 바로 시작하고, 최신 설정은 뒤에서 받아 다음 방문에 반영
    const KEY = 'wedding-site-cache';
    let cached = null; try { cached = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* 저장 불가 */ }
    const fb = (base.backend || {}).firebase || {};
    const remote = (async () => {
      if (PREVIEW || !fb.apiKey || !fb.projectId) return null;
      const r = await fetch(`https://firestore.googleapis.com/v1/projects/${fb.projectId}/databases/(default)/documents/config/site?key=${fb.apiKey}`, { cache: 'no-store' });
      const j = r.ok ? await r.json() : null;
      const v = j && j.fields && j.fields.json && j.fields.json.stringValue || '';
      try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* 저장 불가 */ }
      return v;
    })().catch(() => null);
    let json = cached;
    if (cached === null) json = await Promise.race([remote, new Promise(r => setTimeout(() => r(null), 1200))]);
    if (json) { try { return O.merge(base, JSON.parse(json)); } catch (e) { /* 잘못된 설정 → 기본값 */ } }
    return O.merge(base, {});
  }
  loadSettings().then(boot).catch(e => { console.error(e); boot(O.merge(window.WEDDING, {})); });

  function boot(W) {
  O.applyStyle(W);
  applySections(W);

  /* ---------- 날짜 (한국 시간 기준) ---------- */
  const [Y, M, D] = W.wedding.date.split('-').map(Number);
  const [HH, MM] = W.wedding.time.split(':').map(Number);
  const target = Date.UTC(Y, M - 1, D, HH - 9, MM);                // KST → UTC
  const wd = new Date(Date.UTC(Y, M - 1, D)).getUTCDay();
  const KO_W = ['일', '월', '화', '수', '목', '금', '토'];
  const EN_M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const timeKo = `${HH < 12 ? '오전' : '오후'} ${HH % 12 || 12}시${MM ? ` ${MM}분` : ''}`;
  const dateKo = `${Y}년 ${M}월 ${D}일 ${KO_W[wd]}요일 ${timeKo}`;
  const G = W.groom, R = W.bride, V = W.venue;

  /* ---------- 1. 오프닝 + 배경음악 ---------- */
  const audio = $('#bgm'), bgmBtn = $('#bgmBtn');
  let bgmOn = false, bgmAvailable = !!(W.bgm && W.bgm.enabled !== false && has(W.bgm.src)) && !PREVIEW, resumeAfterVideo = false;
  if (bgmAvailable) {
    // bgm.mp4 가 없으면 같은 이름의 mp3 → m4a 순서로 찾아봅니다
    const base = W.bgm.src.replace(/\.[a-z0-9]+$/i, '');
    const tries = [W.bgm.src, ...['.mp3', '.m4a', '.mp4'].map(x => base + x)].filter((v, i, a) => a.indexOf(v) === i);
    // 봉투를 누르기 전에 미리 있는 파일을 찾아 두어야 터치와 동시에 재생됩니다
    audio.volume = W.bgm.volume ?? 0.5; audio.preload = 'auto';
    (async () => {
      for (const u of tries) {
        try { const r = await fetch(u, { method: 'HEAD', cache: 'no-store' }); if (r.ok) { audio.src = u; autoStart(); return; } } catch (e) { /* 다음 후보 */ }
      }
      bgmAvailable = false; bgmBtn.hidden = true;
    })();
    audio.addEventListener('error', () => { if (audio.getAttribute('src')) { bgmAvailable = false; bgmBtn.hidden = true; } });
  }
  function setBgm(on) {
    bgmOn = on;
    bgmBtn.classList.toggle('on', on);
    bgmBtn.setAttribute('aria-pressed', String(on));
    bgmBtn.setAttribute('aria-label', on ? '배경음악 끄기' : '배경음악 켜기');
  }
  async function playBgm() {
    if (!bgmAvailable) return false;
    try { await audio.play(); setBgm(true); return true; } catch (e) { setBgm(false); return false; }
  }
  // 자동 재생: 브라우저가 허용하면 바로, 아니면 화면을 처음 만지는 순간(봉투 터치·스크롤 터치·클릭) 바로 재생
  // (iPhone·카카오톡 등은 첫 터치 전에는 소리 재생을 막기 때문에 첫 터치에 맞춰 시작합니다)
  let userOff = false;
  function autoStart() {
    if (!bgmAvailable || userOff || bgmOn) return;
    audio.play().then(() => { setBgm(true); bgmBtn.hidden = false; }).catch(() => {});
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(t =>
    document.addEventListener(t, ev => { if (!ev.target.closest || !ev.target.closest('#bgmBtn')) autoStart(); }, { capture: true, passive: true }));
  bgmBtn.addEventListener('click', () => {
    if (bgmOn) { userOff = true; audio.pause(); setBgm(false); } else { userOff = false; playBgm(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && bgmOn) audio.pause();
    else if (!document.hidden && bgmOn) audio.play().catch(() => setBgm(false));
  });
  function showBanner() {
    if (store.get('wedding-bgm-banner')) return;
    store.set('wedding-bgm-banner', '1');
    const b = $('#musicBanner'); b.hidden = false;
    requestAnimationFrame(() => b.classList.add('on'));
    setTimeout(() => { b.classList.remove('on'); setTimeout(() => { b.hidden = true; }, 500); }, 5000);
  }

  /* 1. 오프닝: 타자 문구 → 터치 → 덮개 열림 → 메인 페이지가 봉투에서 꺼내짐 */
  const OP = W.opening || {};
  const opening = $('#opening'), opStage = $('#stage'), letter = $('#letter');
  const line1 = has(OP.line1) ? OP.line1 : 'A WEDDING INVITATION FROM';
  const line2 = has(OP.line2) ? OP.line2 : `${W.groom.enName} & ${W.bride.enName}`;
  $$('.op-hint').forEach(el => { el.textContent = OP.hint || 'OPEN THE INVITATION'; });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let opened = false, skipType = false;
  // 실링왁스를 봉투 덮개 꼭짓점(그림 좌표 450, 940)에 맞춰 배치
  function placeLace() {
    const svg = $$('.e-flap .env-svg').find(v => getComputedStyle(v).display !== 'none'), seal = $('#seal'); if (!svg || !seal) return;
    const m = svg.getScreenCTM(), r = opStage.getBoundingClientRect(); if (!m) return;
    const [tx, ty] = svg.dataset.tip.split(' ').map(Number);
    seal.style.left = `${m.a * tx + m.e - r.left}px`; seal.style.top = `${m.d * ty + m.f - r.top}px`;
    const size = Math.max(100, Math.min(140, m.a * 240)); seal.style.width = seal.style.height = `${size}px`;
    // 'OPEN THE INVITATION'은 화면 비율과 상관없이 항상 실링왁스 바로 아래에
    const pocket = $$('.e-pocket .env-svg').find(v => getComputedStyle(v).display !== 'none');
    const hint = pocket && $('.op-hint', pocket);
    if (hint) hint.setAttribute('y', (ty + (size / 2 + 34) / m.d).toFixed(1));
  }
  // 세로/가로 봉투 두 벌의 글씨를 동시에 타자 효과로
  async function typeText(els, text, speed) {
    const NS = 'http://www.w3.org/2000/svg';
    const parts = els.map(el => {
      const t = document.createElementNS(NS, 'tspan'), c = document.createElementNS(NS, 'tspan');
      c.setAttribute('class', 'caret'); c.textContent = '|'; el.textContent = ''; el.append(t, c); return t;
    });
    for (const ch of text) { if (skipType) break; parts.forEach(t => { t.textContent += ch; }); await wait(speed); }
    els.forEach(el => { el.textContent = text; });
  }
  async function intro() {        // 약 3초 안에 끝남
    if (reduce) skipType = true;
    await wait(skipType ? 0 : 300);
    await typeText($$('.op-line1'), line1, 42);
    await wait(skipType ? 0 : 150);
    await typeText($$('.op-line2'), line2, 65);
    $$('.op-hint').forEach(el => el.classList.add('on'));
  }
  async function openEnvelope() {
    if (opened) return; opened = true; skipType = true;
    // 사용자가 터치한 순간 재생해야 iPhone·Android에서도 음악이 나옵니다
    playBgm().then(ok => { if (bgmAvailable) { bgmBtn.hidden = false; if (ok) showBanner(); } });
    // 봉투 안 종이 = 지금 메인 화면과 똑같은 복제본
    window.scrollTo(0, 0);
    const copy = $('#main').cloneNode(true);
    copy.removeAttribute('id'); $$('[id]', copy).forEach(el => el.removeAttribute('id'));
    letter.appendChild(copy);
    const step = reduce ? 0 : 1;
    opening.classList.add('o1'); await wait(450 * step);
    opening.classList.add('o2'); await wait(650 * step);
    opening.classList.add('o3'); await wait(650 * step);
    opening.classList.add('o4'); await wait(1000 * step);
    opening.classList.add('done'); document.body.classList.remove('locked');
    window.removeEventListener('resize', placeLace);
    setTimeout(() => opening.remove(), 300);
  }
  const useOpening = PREVIEW ? previewInfo.opening : OP.enabled !== false;
  if (!useOpening) {
    // 오프닝을 끈 경우: 첫 터치에 음악 시작 (브라우저 자동재생 정책)
    opening.remove(); document.body.classList.remove('locked');
    if (bgmAvailable) {
      bgmBtn.hidden = false; setBgm(false);
      const first = () => { playBgm().then(ok => { if (ok) showBanner(); }); };
      document.addEventListener('pointerdown', first, { once: true, capture: true });
    }
  } else {
    window.addEventListener('resize', placeLace);
    if (window.visualViewport) visualViewport.addEventListener('resize', placeLace);
    if (window.ResizeObserver) new ResizeObserver(() => placeLace()).observe(opStage);
    // 혹시 크기 변화 알림이 오지 않는 환경 대비: 봉투가 열리기 전까지 0.3초마다 위치 확인
    let lastSz = '';
    const sealWatch = setInterval(() => {
      if (opened || !opening.isConnected) return clearInterval(sealWatch);
      const r = opStage.getBoundingClientRect(), k = `${r.width}x${r.height}`;
      if (k !== lastSz) { lastSz = k; placeLace(); }
    }, 300);
    Promise.all([viewportStable, fontReady]).then(() => {
      placeLace();
      requestAnimationFrame(() => { placeLace(); opening.classList.add('ready'); setTimeout(intro, 200); });
    });
    opening.addEventListener('click', openEnvelope);
    opening.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnvelope(); } });
  }

  /* ---------- 2. 메인 ---------- */
  const H = W.hero || {};
  $('#heroTop').innerHTML = nl(H.topText);
  $('#heroBot').innerHTML = nl(H.bottomText);
  $('#heroPhoto').innerHTML = pic(H.photo, '메인 사진\n(가로)', '', false);
  const given = n => { n = String(n || '').trim(); return n.length >= 3 ? n.slice(1) : n; };   // 성을 뺀 이름 (송민우 → 민우)
  $('#heroNames').innerHTML = `${esc(given(G.name))}<span class="amp hrt">♥</span>${esc(given(R.name))}`;
  $('#heroEn').textContent = `${G.enName} & ${R.enName}`;
  $('#heroWhen').textContent = dateKo;
  $('#heroWhere').innerHTML = [V.name, V.hall].filter(has).map(esc).join('<br>');
  if (has(H.note)) $('#heroNote').innerHTML = nl(H.note); else $('#heroNote').remove();
  // 휴대폰 첫 화면에는 이름까지만 보이고, 날짜·장소는 살짝 내려야 보이도록 (화면 높이에 맞춰 자동)
  const heroInfo = $('.hero-info');
  // 휴대폰 첫 화면: 하트 + 이름(국문·영문)까지 다 보이고, 날짜는 스크롤해야 보이도록.
  // 카카오톡·사파리는 스크롤할 때 주소창이 접히며 화면 높이가 바뀌므로, 주소창이 보일 때의 높이(100svh)를 기준으로 한 번만 계산합니다.
  const svhProbe = document.createElement('div');
  svhProbe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  document.body.appendChild(svhProbe);
  const heartBox = $('.heart-box', $('#main'));
  let fitW = 0, fitH = 0;
  function fitHeroFold(force) {
    // 폭이 그대로이고 화면이 커지기만 했으면(주소창 접힘) 다시 계산하지 않음 → 스크롤해도 간격이 변하지 않음
    if (!force && innerWidth === fitW && innerHeight >= fitH - 1) return;
    fitW = innerWidth;
    heroInfo.style.paddingTop = '0px';
    if (heartBox) { heartBox.style.width = ''; heartBox.style.marginLeft = ''; }
    if (innerWidth > 600) return;
    const H = Math.min(svhProbe.getBoundingClientRect().height || innerHeight, innerHeight); fitH = H;
    const top = el => el.getBoundingClientRect().top + scrollY;
    // 이름 아래 끝이 첫 화면 안(아래 여백 18px)에 들어오도록 하트 크기를 줄임 (양옆으로 넘치는 모양은 유지)
    if (heartBox) {
      const W = innerWidth, hbH = heartBox.getBoundingClientRect().height;
      const over = ($('#heroEn').getBoundingClientRect().bottom + scrollY) - (H - 18);
      if (over > 0) {
        const nh = Math.max(hbH - over, W * 0.9 * 390 / 400), nw = nh * 400 / 390;
        heartBox.style.width = `${nw}px`; heartBox.style.marginLeft = `${(W - nw) / 2}px`;
      }
    }
    const extra = Math.round(H + 12 - top($('#heroWhen')));
    heroInfo.style.paddingTop = `${Math.max(0, Math.min(extra, 140))}px`;
  }
  fitHeroFold(true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitHeroFold(true));
  let fitT; window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => fitHeroFold(false), 150); });

  /* ---------- 3. 인사말 ---------- */
  $('#greetText').innerHTML = nl(W.greeting);
  $('#parentsLine').innerHTML = [G, R].map(p =>
    `<p><b>${esc(p.father)} · ${esc(p.mother)}</b><small>의 ${esc(p.relation)}</small><b>${esc(p.name)}</b></p>`).join('');

  /* ---------- 4. 부모님 편지: 버건디 바탕 + 하얀 질감 메모지 + 실링왁스(GROOM / BRIDE) ---------- */
  // 실링왁스: 밝기를 높이로 삼아 빛을 비추는 방식(오프닝 실링왁스와 같은 방법)으로 입체감을 냅니다.
  const ROSE = `<g fill="#e6e6e6" stroke="#e6e6e6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M100 66c-13 0-23 9-23 20 0 6 3 11 8 14 4 3 10 4 15 4s11-1 15-4c5-3 8-8 8-14 0-11-10-20-23-20z" fill="#bdbdbd" stroke-width="2"/>
      <path d="M87 88c2-9 9-14 16-13 7 1 11 7 10 13M92 92c1-6 6-10 11-9 5 1 7 5 6 9M97 89c2-3 5-4 7-2" fill="none" stroke="#f4f4f4" stroke-width="2.6"/>
      <path d="M79 84c-4 7-2 16 6 20M121 84c4 7 2 16-6 20M86 100c5 4 23 4 28 0" fill="none" stroke="#f4f4f4" stroke-width="2.4"/>
      <path d="M100 104c0 12-2 24-7 36" fill="none" stroke-width="3"/>
      <path d="M98 120c-10-6-21-5-26 2 8 5 19 4 26-2z" stroke-width="1.5"/><path d="M84 121l12-1" fill="none" stroke="#9a9a9a" stroke-width="1.2"/>
      <path d="M96 131c9-7 20-8 26-2-7 6-18 7-26 2z" stroke-width="1.5"/><path d="M110 130l-11 1" fill="none" stroke="#9a9a9a" stroke-width="1.2"/>
      <path d="M95 112l-5-3M97 126l5-2" fill="none" stroke-width="1.6"/></g>`;
  function waxSeal(word, uid) {
    const pts = [];
    for (let i = 0; i < 120; i++) {
      const t = i / 120 * Math.PI * 2;
      const r = 86 + 3.2 * Math.sin(t * 7 + .6) + 2.2 * Math.sin(t * 11 + 2.1) + 1.4 * Math.sin(t * 17);
      pts.push(`${(100 + r * Math.cos(t)).toFixed(1)} ${(100 + r * Math.sin(t)).toFixed(1)}`);
    }
    const dots = [], leaves = [];
    for (let i = 0; i < 28; i++) {
      const t = i / 28 * Math.PI * 2, x = 100 + 55 * Math.cos(t), y = 100 + 55 * Math.sin(t);
      dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 ? 1.3 : 2.2}"/>`);
      const a = t * 180 / Math.PI + 90;
      if (i % 2 === 0) leaves.push(`<path transform="translate(${(100 + 61 * Math.cos(t + .11)).toFixed(1)} ${(100 + 61 * Math.sin(t + .11)).toFixed(1)}) rotate(${a.toFixed(0)})" d="M-4 0C-2-3 2-3 4 0C2 1.5-2 1.5-4 0Z"/>`);
    }
    const fs = word.length > 4 ? 30 : 34;
    return `<svg viewBox="0 0 200 200" aria-hidden="true">
      <defs><filter id="wl${uid}" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
        <feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="h0"/><feGaussianBlur in="h0" stdDeviation="1.3" result="h"/>
        <feDiffuseLighting in="h" surfaceScale="8" diffuseConstant=".95" lighting-color="#fff" result="diff"><feDistantLight azimuth="235" elevation="48"/></feDiffuseLighting>
        <feSpecularLighting in="h" surfaceScale="8" specularConstant="1.1" specularExponent="30" lighting-color="#f1bfc6" result="spec"><feDistantLight azimuth="235" elevation="55"/></feSpecularLighting>
        <feFlood flood-color="#5a1a24" result="col"/><feComposite in="col" in2="SourceAlpha" operator="in" result="base"/>
        <feBlend in="base" in2="diff" mode="multiply" result="lit"/><feComposite in="spec" in2="SourceAlpha" operator="in" result="sp"/>
        <feComposite in="lit" in2="sp" operator="arithmetic" k1="0" k2="1" k3=".45" k4="0" result="o"/><feComposite in="o" in2="SourceAlpha" operator="in"/></filter>
        <filter id="ws${uid}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter></defs>
      <ellipse cx="103" cy="108" rx="84" ry="80" fill="#1a0507" opacity=".5" filter="url(#ws${uid})"/>
      <g filter="url(#wl${uid})">
        <path d="M${pts.join(' ')}Z" fill="#e8e8e8"/>
        <circle cx="100" cy="100" r="72" fill="none" stroke="#fff" stroke-width="9"/>
        <circle cx="100" cy="100" r="66" fill="#808080"/>
        <circle cx="100" cy="100" r="64" fill="none" stroke="#d0d0d0" stroke-width="1.6"/>
        <g fill="#d4d4d4">${dots.join('')}${leaves.join('')}</g>
        <circle cx="100" cy="100" r="49" fill="none" stroke="#d0d0d0" stroke-width="1.6"/>
        ${word === 'ROSE' ? ROSE : `<text x="100" y="${(100 + fs * .36).toFixed(1)}" text-anchor="middle" textLength="${word.length > 4 ? 86 : 72}" lengthAdjust="spacingAndGlyphs" font-family="'UnifrakturMaguntia','Old English Text MT',serif" font-size="${fs}" fill="#fff" stroke="#fff" stroke-width=".8">${esc(word)}</text>
        <path d="M100 124l2 4.6 4.8.4-3.7 3 1.2 4.7-4.3-2.6-4.3 2.6 1.2-4.7-3.7-3 4.8-.4z" fill="#dcdcdc"/>
        <path d="M84 129c-2 2-2 5 0 6 2-1 2-4 0-6zM116 129c-2 2-2 5 0 6 2-1 2-4 0-6z" fill="#d4d4d4"/>
        <path d="M86 74q14-8 28 0M92 70q8-4 16 0" fill="none" stroke="#d4d4d4" stroke-width="1.6" stroke-linecap="round"/>`}
      </g></svg>`;
  }
  $('#letters').innerHTML = W.parentsLetters.map((l, i) => {
    const word = has(l.seal) ? String(l.seal).trim().toUpperCase() : (i === 0 ? 'GROOM' : 'BRIDE');
    return `
    <article class="note-wrap">
      <h3 class="letter-title">${esc(l.from)}</h3>
      <div class="note">
        <span class="note-seal">${waxSeal(word, i)}</span>
        ${pic(l.image, '손글씨 편지 스캔 이미지\n(사진을 올리면 이 메모지 안에 들어갑니다)', 'note-scan protect')}
        ${has(l.text) ? `<p class="letter-text">${nl(l.text)}</p>` : ''}
      </div>
    </article>`;
  }).join('');

  /* ---------- 5. 인터뷰 ---------- */
  $('#interviews').innerHTML = W.interview.map(v => {
    const qa = (v.qa || []).filter(x => has(x.a));
    return `<article class="card">
      <div class="iv-top">${pic(v.photo, v.label + ' 사진', 'protect')}<p class="who">Interview<b>${esc(v.label)}</b></p></div>
      ${pic(v.scan, v.label + ' 손글씨 인터뷰\n스캔 이미지', 'scan protect')}
      ${qa.length ? `<dl class="qa">${qa.map(x => `<dt>Q. ${esc(x.q)}</dt><dd>${nl(x.a)}</dd>`).join('')}</dl>` : ''}
    </article>`;
  }).join('');

  /* ---------- 6. 스토리 ---------- */
  // 대표 사진 + 추가 사진(여러 장). 사진 파일이 아직 없으면 빈 액자로 보입니다.
  $('#timeline').innerHTML = (W.story || []).map((s, i) => {
    const extra = (Array.isArray(s.photos) ? s.photos : String(s.photos || '').split('\n')).map(x => String(x).trim()).filter(Boolean);
    const main = has(s.image) ? s.image : (extra.length ? '' : `assets/img/story-${i + 1}.webp`);
    const shots = [main, ...extra].filter(Boolean);
    return `
    <div class="tl"><i class="tl-dot" aria-hidden="true"><svg viewBox="0 0 400 390"><use href="#heart"/></svg></i><span class="d">${esc(s.date)}</span><h3>${esc(s.title)}</h3>
      ${has(s.text) ? `<p>${nl(s.text)}</p>` : '<p class="small">이야기를 입력해 주세요</p>'}
      ${shots.length ? `<div class="tl-pics n${Math.min(shots.length, 3)}">${shots.map((src, k) => pic(src, `${s.title || '이야기'}\n사진 ${k + 1}`, 'protect')).join('')}</div>` : ''}</div>`;
  }).join('') + '<i class="tl-line" aria-hidden="true"></i>';

  /* ---------- 7. 갤러리 ---------- */
  const mag = $('#mag'), grid = $('#grid');
  let photos = [], gi = 0;
  function renderGallery(list) {
    photos = list.length ? list.slice(0, W.gallery.max || 100)
      : Array.from({ length: W.gallery.placeholders || 6 }, () => ({ src: '', thumb: '' }));
    const n = photos.length, pad = i => String(i + 1).padStart(2, '0');
    mag.innerHTML = photos.map((p, i) => `
      <figure data-i="${i}">${pic(p.thumb || p.src, '웨딩 사진 ' + (i + 1), '', i > 1)}</figure>`).join('');
    bindPics(mag);
    grid.innerHTML = '';
    updateCount();
    requestAnimationFrame(() => goTo(0, false));   // 첫 사진도 가운데에
    if (W.gallery.view === 'grid') {          // 바둑판 보기를 기본으로
      mag.hidden = true; $('.gal-ctrl').hidden = true; $('#gridToggle').parentElement.hidden = true;
      $('#gridToggle').click();
    }
  }
  const figs = () => $$('figure', mag);
  function updateCount() { $('#galCount').textContent = `${gi + 1} / ${photos.length}`; }
  function goTo(i, smooth = true) {
    const n = photos.length; gi = (i + n) % n;      // 마지막 → 처음, 처음 → 마지막
    const f = figs()[gi]; if (!f) return;
    mag.scrollTo({ left: f.offsetLeft - (mag.clientWidth - f.offsetWidth) / 2, behavior: smooth && !reduce ? 'smooth' : 'auto' });
    updateCount();
  }
  let magRaf;
  mag.addEventListener('scroll', () => {
    cancelAnimationFrame(magRaf);
    magRaf = requestAnimationFrame(() => {
      const c = mag.scrollLeft + mag.clientWidth / 2; let best = 0, bd = Infinity;
      figs().forEach((f, i) => { const d = Math.abs(f.offsetLeft + f.offsetWidth / 2 - c); if (d < bd) { bd = d; best = i; } });
      gi = best; updateCount();
    });
  }, { passive: true });
  // 끝에서 한 번 더 넘기면 반대쪽 끝으로
  let tx0 = null;
  mag.addEventListener('touchstart', e => { tx0 = e.touches[0].clientX; }, { passive: true });
  mag.addEventListener('touchend', e => {
    if (tx0 === null) return; const dx = e.changedTouches[0].clientX - tx0; tx0 = null;
    if (gi === photos.length - 1 && dx < -50) goTo(0);
    else if (gi === 0 && dx > 50) goTo(photos.length - 1);
  }, { passive: true });
  $('#galPrev').addEventListener('click', () => goTo(gi - 1));
  $('#galNext').addEventListener('click', () => goTo(gi + 1));
  mag.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(gi + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(gi - 1); }
  });
  mag.addEventListener('click', e => { const f = e.target.closest('figure'); if (f) openLb(+f.dataset.i); });
  $('#gridToggle').addEventListener('click', e => {
    const open = grid.hidden;
    if (open && !grid.innerHTML) {
      grid.innerHTML = photos.map((p, i) => `<button type="button" class="gbtn" data-i="${i}" aria-label="사진 ${i + 1} 크게 보기">${pic(p.thumb || p.src, String(i + 1))}</button>`).join('');
      bindPics(grid);
    }
    grid.hidden = !open; e.currentTarget.setAttribute('aria-expanded', String(open));
    e.currentTarget.textContent = open ? '모아보기 닫기' : '사진 모아보기';
  });
  grid.addEventListener('click', e => { const b = e.target.closest('.gbtn'); if (b) openLb(+b.dataset.i); });
  fetch('assets/img/gallery/gallery.json', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : null)).catch(() => null)
    .then(j => renderGallery(j && Array.isArray(j.items) ? j.items : []));

  /* 크게 보기: 스와이프 · 두 손가락 확대 · 두 번 탭 확대 · 처음/끝 순환 */
  const lb = $('#lb'), stage = $('#lbStage');
  let li = 0, sc = 1, ox = 0, oy = 0, img = null, lastTap = 0, pinch = null, drag = null;
  const pts = new Map();
  function lbRender() {
    const p = photos[li];
    stage.innerHTML = pic(p.src, '웨딩 사진 ' + (li + 1), '', false); bindPics(stage);
    img = $('img', stage); sc = 1; ox = oy = 0; apply();
    $('#lbCount').textContent = `${li + 1} / ${photos.length}`;
    const nx = photos[(li + 1) % photos.length]; if (nx && nx.src) { const pre = new Image(); pre.src = nx.src; }
  }
  function apply(anim = true) { if (img) { img.style.transition = anim ? '' : 'none'; img.style.transform = `translate(${ox}px,${oy}px) scale(${sc})`; } }
  function openLb(i) { li = i; lbRender(); lb.classList.add('on'); document.body.classList.add('noscroll'); $('#lbClose').focus(); }
  function closeLb() { lb.classList.remove('on'); document.body.classList.remove('noscroll'); goTo(li, false); }
  const lbGo = d => { li = (li + d + photos.length) % photos.length; lbRender(); };
  $('#lbClose').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', () => lbGo(-1));
  $('#lbNext').addEventListener('click', () => lbGo(1));
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('on')) return;
    if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowRight') lbGo(1); if (e.key === 'ArrowLeft') lbGo(-1);
  });
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  stage.addEventListener('pointerdown', e => {
    stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, ox, oy, t: Date.now() };
    if (pts.size === 2) { pinch = { d: dist(), sc }; drag = null; }
  });
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) { sc = Math.min(4, Math.max(1, pinch.sc * dist() / pinch.d)); apply(false); return; }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (sc > 1.01) { ox = drag.ox + dx; oy = drag.oy + dy; } else { ox = dx; oy = 0; }
    apply(false);
  });
  function endPtr(e) {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size || !drag) { if (sc <= 1.01) { sc = 1; ox = oy = 0; apply(); } return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = null;
    if (sc <= 1.01) {
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { lbGo(dx < 0 ? 1 : -1); return; }
      ox = oy = 0; apply();
    }
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      const now = Date.now();
      if (now - lastTap < 300) { if (sc > 1) { sc = 1; ox = oy = 0; } else sc = 2.5; apply(); lastTap = 0; }
      else lastTap = now;
    }
  }
  stage.addEventListener('pointerup', endPtr);
  stage.addEventListener('pointercancel', endPtr);

  /* 사진 저장 방지 (길게 누르기·우클릭·끌어다 놓기) */
  ['contextmenu', 'dragstart', 'selectstart'].forEach(t =>
    document.addEventListener(t, e => { if (e.target.closest && e.target.closest('.protect')) e.preventDefault(); }));

  /* ---------- 8. 영상 ---------- */
  const vb = $('#videoBox'), VI = W.video || {};
  if (has(VI.youtubeId)) {
    vb.insertAdjacentHTML('beforeend', `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(VI.youtubeId)}?rel=0&playsinline=1" title="식전 영상" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`);
  } else if (has(VI.src)) {
    const v = document.createElement('video');
    v.controls = true; v.playsInline = true; v.preload = 'metadata';
    v.setAttribute('controlslist', 'nodownload'); v.disablePictureInPicture = true;
    if (has(VI.poster)) v.poster = VI.poster;
    v.addEventListener('error', () => { vb.classList.add('empty'); }, { once: true });
    v.addEventListener('play', () => { if (bgmOn) { audio.pause(); setBgm(false); resumeAfterVideo = true; } });
    const resume = () => { if (resumeAfterVideo) { resumeAfterVideo = false; playBgm(); } };
    v.addEventListener('pause', resume); v.addEventListener('ended', resume);
    v.addEventListener('contextmenu', e => e.preventDefault());
    // 세로 영상이면 상자도 세로 비율로 (화면 높이를 넘지 않게)
    v.addEventListener('loadedmetadata', () => {
      if (v.videoWidth && v.videoHeight) { vb.style.aspectRatio = `${v.videoWidth} / ${v.videoHeight}`; vb.classList.toggle('portrait', v.videoHeight > v.videoWidth); }
    });
    v.src = VI.src; vb.appendChild(v);
  } else vb.classList.add('empty');

  /* ---------- 9. 달력 + D-Day ---------- */
  $('#dateText').innerHTML = `${esc(dateKo)}<br>${[V.name, V.hall].filter(has).map(esc).join('<br>')}`;
  (function calendar() {
    const first = new Date(Date.UTC(Y, M - 1, 1)).getUTCDay(), days = new Date(Date.UTC(Y, M, 0)).getUTCDate();
    const cells = Array(first).fill('').concat(Array.from({ length: days }, (_, i) => i + 1));
    while (cells.length % 7) cells.push('');
    let rows = '';
    for (let r = 0; r < cells.length; r += 7) {
      rows += '<tr>' + cells.slice(r, r + 7).map((d, c) => {
        if (!d) return '<td></td>';
        if (d === D) return `<td class="wd" aria-label="예식일 ${d}일"><svg viewBox="0 0 400 390" aria-hidden="true"><use href="#heart"/></svg><span>${d}</span></td>`;
        return `<td class="${c === 0 ? 'sun' : c === 6 ? 'sat' : ''}">${d}</td>`;
      }).join('') + '</tr>';
    }
    $('#calendar').innerHTML = `<div class="ym"><span class="en">${EN_M[M - 1]}</span><span>${Y}년 ${M}월</span></div>
      <table><thead><tr>${KO_W.map((w, i) => `<th class="${i === 0 ? 'sun' : ''}">${w}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  })();
  const ddayEl = $('#dday'), dmsg = $('#dmsg');
  ddayEl.innerHTML = ['일', '시간', '분', '초'].map(u => `<div><b>0</b><small>${u}</small></div>`).join('');
  const dB = $$('b', ddayEl);
  function tick() {
    const now = Date.now(), diff = Math.max(0, target - now);
    const v = [Math.floor(diff / 864e5), Math.floor(diff / 36e5) % 24, Math.floor(diff / 6e4) % 60, Math.floor(diff / 1e3) % 60];
    v.forEach((x, i) => { const t = i ? String(x).padStart(2, '0') : String(x); if (dB[i].textContent !== t) dB[i].textContent = t; });
    // 날짜 차이는 한국 날짜 기준으로 계산
    const k = new Date(now + 9 * 36e5), today = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate());
    const dd = Math.round((Date.UTC(Y, M - 1, D) - today) / 864e5);
    const who = `${esc(G.name)} ♥ ${esc(R.name)}의 결혼식이`;
    const html = dd > 0 ? `<span class="dtag">D-${dd}</span><br>${who} <b>${dd}일</b> 남았습니다.`
      : dd === 0 ? `<span class="dtag">D-DAY</span><br>오늘은 ${esc(G.name)} ♥ ${esc(R.name)}의 결혼식 날입니다.`
        : `<span class="dtag">D+${-dd}</span><br>${who} <b>${-dd}일</b> 지났습니다. 축복해 주셔서 감사합니다.`;
    if (dmsg.innerHTML !== html) dmsg.innerHTML = html;
  }
  tick(); setInterval(tick, 1000);

  /* ---------- 10. 오시는 길 ---------- */
  // 약도: 실제 지도(구글 지도 임베드, 키 필요 없음) + 공식 약도 이미지가 있으면 아래에 함께
  const mapQ = V.mapQuery || V.address;
  const mapFallback = () => {
    const box = $('.map-embed'); if (!box || $('.map-fallback', box)) return;
    const fr = $('iframe', box); if (fr) fr.remove();
    box.insertAdjacentHTML('beforeend', `<div class="map-fallback"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C8 2 5 5 5 9c0 5.2 6 12 6.3 12.3.4.4 1 .4 1.4 0C13 21 19 14.2 19 9c0-4-3-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg><b>${esc(V.name)}</b><span>${esc(V.address)}</span><span>이 화면에서는 지도를 불러올 수 없어 아래 지도 앱 버튼을 이용해 주세요.</span></div>`);
  };
  document.addEventListener('securitypolicyviolation', e => { if (/google/.test(e.blockedURI || '')) mapFallback(); });
  const MAP_SVG = `<svg class="map-svg" viewBox="34 8 262 272" role="img" aria-label="메리빌리아 더 프레스티지 2층 가든홀 약도: 수원역 2·3번 출구에서 롯데몰 앞을 지나 도보 8분">
  <defs><marker id="mapArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--main)"/></marker></defs>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="#a99d8f" stroke-width="9">
      <path d="M40 56H277M258 16L246 56M48 98L110 110H277M168 110V215M92 110V157L105 170L88 215M105 170H168M114 170V215M66 182L78 215M40 215H262Q277 215 277 200"/>
      <path d="M277 14V282" stroke-width="12"/>
    </g>
    <g stroke="#ebe6de" stroke-width="6.5">
      <path d="M40 56H277M258 16L246 56M48 98L110 110H277M168 110V215M92 110V157L105 170L88 215M105 170H168M114 170V215M66 182L78 215M40 215H262Q277 215 277 200"/>
      <path d="M277 14V282" stroke-width="9.5"/>
    </g>
    <path d="M40 73H271" stroke="#6b625a" stroke-width="4"/>
    <path d="M40 73H271" stroke="#ebe6de" stroke-width="2" stroke-dasharray="5 5"/>
  </g>
  <path d="M127 56A40 34 0 0 1 207 56Z" fill="#bdb3a6"/>
  <text x="167" y="44" class="m-t" text-anchor="middle">수원역 광장</text>
  <rect x="72" y="210" width="81" height="10" rx="2" fill="#8f857a"/>
  <text x="112.5" y="218" class="m-s m-light" text-anchor="middle">화서지하차도</text>
  <path d="M175 105V116Q175 112 182 112H222V170H231" fill="none" style="stroke:var(--main)" stroke-width="2.2" stroke-dasharray="4 3" marker-end="url(#mapArrow)"/>
  <text x="199" y="106" class="m-s m-main" text-anchor="middle">도보 8분</text>
  <circle cx="167" cy="73" r="17" style="fill:var(--ivory);stroke:var(--main)" stroke-width="2.5"/>
  <text x="167" y="71" class="m-b m-main" text-anchor="middle">수원역</text>
  <text x="167" y="81.5" class="m-s m-main" text-anchor="middle">1호선</text>
  <circle cx="160" cy="99" r="5.6" style="fill:var(--main)"/><text x="160" y="101.8" class="m-s m-light" text-anchor="middle">2</text>
  <circle cx="175.5" cy="99" r="5.6" style="fill:var(--main)"/><text x="175.5" y="101.8" class="m-s m-light" text-anchor="middle">3</text>
  <circle cx="205" cy="166" r="2.4" fill="#5a524a"/>
  <text x="200" y="138" class="m-s" text-anchor="middle">롯데백화점 &amp;</text>
  <text x="200" y="148" class="m-s" text-anchor="middle">타임빌라스</text>
  <text x="200" y="158" class="m-s" text-anchor="middle">(구. 롯데몰)</text>
  <circle cx="156" cy="165" r="2.4" fill="#5a524a"/><text x="140" y="160" class="m-s" text-anchor="middle">수원메쎄</text>
  <circle cx="139" cy="205" r="2.4" fill="#5a524a"/><text x="140" y="197" class="m-s" text-anchor="middle">한라비발디퍼스트</text>
  <text x="62" y="176" class="m-s" text-anchor="middle">과천·의왕 방향</text>
  <text x="80" y="233" class="m-s" text-anchor="middle">◀ 화서역 방향</text>
  <text x="30" y="-286" class="m-s" transform="rotate(90)">◀ 수원시청 방향</text>
  <text x="196" y="-286" class="m-s" transform="rotate(90)">호매실IC 방향 ▶</text>
  <circle cx="242" cy="172" r="8" style="fill:var(--ivory);stroke:var(--main)" stroke-width="2.2"/>
  <circle cx="242" cy="172" r="3.8" style="fill:var(--main)"/>
  <path d="M242 180L222 232" style="stroke:var(--main)" stroke-width="1.4"/>
  <rect x="140" y="231" width="132" height="42" rx="4" style="fill:var(--main)"/>
  <text x="206" y="248" class="m-b m-light" text-anchor="middle">메리빌리아 더 프레스티지</text>
  <text x="206" y="263" class="m-s m-light" text-anchor="middle">${esc([V.hall, '세화로 116'].filter(has).join(' · '))}</text>
</svg>`;
  $('#mapPic').innerHTML = (V.mapDrawn !== false ? `<div class="doily map-frame"><div class="map-drawn">${MAP_SVG}</div></div>` : '') + (V.mapEmbed === true && has(mapQ)
    ? `<div class="doily map-frame"><div class="map-embed"><span class="ph">지도를 불러오는 중입니다</span><iframe src="https://maps.google.com/maps?q=${encodeURIComponent(mapQ)}&z=16&hl=ko&output=embed" title="예식장 위치 지도" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div></div>`
    : '') + (has(V.mapImage) ? pic(V.mapImage, '약도 이미지', (V.mapEmbed === true || V.mapDrawn !== false) ? 'map optional' : 'map') : '');
  $('#venueName').innerHTML = [V.name, V.hall].filter(has).map(esc).join('<br>');
  $('#venueAddr').textContent = V.address + (has(V.tel) ? ` · ${V.tel}` : '');
  const q = encodeURIComponent((V.name || V.address).replace(/\s+/g, ''));
  const kakao = V.links.kakao || (has(V.lat) && has(V.lng) ? `https://map.kakao.com/link/map/${q},${V.lat},${V.lng}` : `https://map.kakao.com/link/search/${q}`);
  const naver = V.links.naver || `https://map.naver.com/p/search/${q}`;
  $('#mapBtns').innerHTML = `
    <a class="btn sm" href="${esc(naver)}" target="_blank" rel="noopener">네이버지도</a>
    <a class="btn sm" href="${esc(kakao)}" target="_blank" rel="noopener">카카오맵</a>
    <button class="btn sm" type="button" id="copyAddr">주소 복사</button>
    ${has(V.tel) ? `<a class="btn sm" href="tel:${esc(V.tel.replace(/[^0-9+]/g, ''))}">예식장 전화</a>` : ''}`;
  $('#copyAddr').addEventListener('click', () => copy(V.address, '주소가 복사되었습니다'));
  $('#route').innerHTML = W.transport.map(t =>
    `<section><h3>${esc(t.type)}</h3><ul>${(t.lines || []).map(l => { const m = String(l).match(/^(.{1,6}?)\s*:\s*(.+)$/); return String(l).startsWith('## ') ? `<li class="sub">${esc(String(l).slice(3))}</li>` : m ? `<li class="kv-line"><b>${esc(m[1])}</b><span>${m[2].split(/,\s*/).map(x => `<i>${esc(x)}</i>`).join(', ')}</span></li>` : `<li>${esc(l)}</li>`; }).join('')}</ul></section>`).join('');
  bindPics(document);

  /* ---------- 11. 안내사항 ---------- */
  // 안내사항: 부모님 편지와 같은 종이를 가로로 길게, 가장자리는 손으로 찢은 듯 거칠게 + 장미 실링왁스
  const deckleFor = sd => {
    let seed = sd * 7919 + 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pts = [], j = () => (rnd() * 1.1 + rnd() * 0.6).toFixed(2);
    for (let x = 0; x <= 100; x += 2) pts.push(`${x}% ${j()}%`);
    for (let y = 0; y <= 100; y += 4) pts.push(`calc(100% - ${(rnd() * 1.6).toFixed(2)}%) ${y}%`);
    for (let x = 100; x >= 0; x -= 2) pts.push(`${x}% calc(100% - ${j()}%)`);
    for (let y = 100; y >= 0; y -= 4) pts.push(`${(rnd() * 1.6).toFixed(2)}% ${y}%`);
    return `polygon(${pts.join(',')})`;
  };
  const deckle = (() => {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pts = [], j = () => (rnd() * 0.9 + rnd() * 0.5).toFixed(2);
    for (let x = 0; x <= 100; x += 1.25) pts.push(`${x}% ${j()}%`);
    for (let y = 0; y <= 100; y += 1.6) pts.push(`calc(100% - ${j()}%) ${y}%`);
    for (let x = 100; x >= 0; x -= 1.25) pts.push(`${x}% calc(100% - ${j()}%)`);
    for (let y = 100; y >= 0; y -= 1.6) pts.push(`${j()}% ${y}%`);
    return `polygon(${pts.join(',')})`;
  })();
  $('#notices').innerHTML = `<div class="nnote-wrap"><span class="note-seal nnote-seal">${waxSeal('ROSE', 'n')}</span>
    <article class="nnote" style="clip-path:${deckle}">
      ${W.notices.map(n => `<div class="nn-item"><h3 class="nn-title">${esc(n.title)}</h3><p class="nn-text">${nl(n.text)}</p></div>`).join('')}
    </article></div>`;

  /* ---------- 12. RSVP ---------- */
  const RS = W.rsvp || {}, RKEY = 'wedding-rsvp-done';
  $('#rsvpIntro').innerHTML = nl(RS.intro) + (has(RS.deadline) ? `<br><span class="deadline">${(() => { const [y, m, d] = RS.deadline.split('-').map(Number); return `${m}월 ${d}일`; })()}까지 알려주시면 감사하겠습니다.</span>` : '');
  const form = $('#rsvpForm'), comp = $('#rComp'), meal = $('#rMeal'), phone = $('#rPhone');
  const maxC = RS.maxCompanions ?? 5;
  comp.innerHTML = Array.from({ length: maxC + 1 }, (_, i) => `<option value="${i}">${i}명</option>`).join('');
  // 식사 인원은 '본인 + 동반 인원' 이하로만 선택 가능, 0명 = 식사 안 함, 불참이면 둘 다 비활성화
  let mealTouched = false;
  function syncMeals() {
    const off = form.attend.value === 'no';
    comp.disabled = meal.disabled = off;
    if (off) comp.value = '0';
    const max = off ? 0 : +comp.value + 1;
    const cur = mealTouched ? Math.min(+meal.value || 0, max) : max;
    meal.innerHTML = Array.from({ length: max + 1 }, (_, i) => `<option value="${i}">${i === 0 ? '식사 안 함 (0명)' : i + '명'}</option>`).join('');
    meal.value = String(cur);
    form.classList.toggle('is-no', off);
  }
  meal.addEventListener('change', () => { mealTouched = true; });
  comp.addEventListener('change', syncMeals);
  $$('input[name=attend]', form).forEach(r => r.addEventListener('change', () => { mealTouched = false; syncMeals(); }));
  syncMeals();
  phone.addEventListener('input', () => {
    const d = phone.value.replace(/\D/g, '').slice(0, 11);
    phone.value = d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : d.length < 11 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  });
  const ATT = { yes: '참석', no: '불참', maybe: '미정' };
  function showRsvpDone(info) {
    $('#rsvpCard').innerHTML = `<div class="done-msg"><span class="en">Thank you</span>
      <p>${esc(info.name)}님, 참석 여부가 전달되었습니다.</p>
      <p class="small">${info.side === 'groom' ? '신랑측' : '신부측'} · ${ATT[info.attend]}${info.attend !== 'no' ? ` · 동반 ${info.companions}명 · 식사 ${info.meals}명` : ''}</p>
      <p class="small">변경이 필요하시면 신랑·신부에게 연락 부탁드립니다.</p>
      <button class="btn sm" type="button" id="rsvpAgain">다른 분 응답 추가하기</button></div>`;
    $('#rsvpAgain').addEventListener('click', () => { store.del(RKEY); location.hash = 'rsvp'; location.reload(); });
  }
  try { const saved = JSON.parse(store.get(RKEY)); if (saved && saved.name) showRsvpDone(saved); } catch (e) { /* 없음 */ }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#rErr'); err.textContent = '';
    const name = $('#rName').value.trim().replace(/\s+/g, ' '), digits = phone.value.replace(/\D/g, '');
    if (!name) { err.textContent = '성함을 입력해 주세요.'; $('#rName').focus(); return; }
    if (!/^0\d{8,10}$/.test(digits)) { err.textContent = '연락처를 정확히 입력해 주세요.'; phone.focus(); return; }
    if (!$('#rAgree').checked) { err.textContent = '개인정보 수집 및 이용에 동의해 주세요.'; return; }
    const attend = form.attend.value;
    const data = {
      side: form.side.value, name, phone: digits, attend,
      companions: attend === 'no' ? 0 : +comp.value,
      meals: attend === 'no' ? 0 : Math.min(+meal.value, +comp.value + 1),
      message: $('#rMsg').value.trim().slice(0, 300), agree: true
    };
    const btn = $('#rSubmit'); btn.disabled = true; btn.textContent = '전달하는 중…';
    try {
      const id = await B.hashId(`${name.replace(/\s/g, '')}|${digits}`);
      await B.createOnce('rsvp', id, data);
      const info = { name, side: data.side, attend, companions: data.companions, meals: data.meals };
      store.set(RKEY, JSON.stringify(info)); showRsvpDone(info);
      toast(B.mode === 'preview' ? '미리보기 모드: 이 브라우저에만 저장되었습니다' : '전달되었습니다. 감사합니다');
    } catch (ex) {
      err.textContent = ex.message === 'duplicate'
        ? '같은 성함과 연락처로 이미 전달된 응답이 있습니다. 변경이 필요하시면 신랑·신부에게 연락 부탁드립니다.'
        : '전달하지 못했습니다. 잠시 후 다시 시도해 주세요.';
      btn.disabled = false; btn.textContent = '참석 여부 전달하기';
    }
  });

  /* 참석 여부 카드: 오목한 모서리의 메뉴 카드 모양 (크기에 맞춰 다시 그림) */
  $('.mc-title').textContent = RS.cardTitle || 'Will you join us?';
  const mcard = $('.menu-card');
  function drawMenuCard() {
    const w = mcard.offsetWidth, h = mcard.offsetHeight, r = 22, d = 10, R = r + d, k = Math.sqrt(R * R - d * d);
    const svg = $('.mc-bg', mcard); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    $('.mc-fill', svg).setAttribute('d', `M${r} 0H${w - r}A${r} ${r} 0 0 0 ${w} ${r}V${h - r}A${r} ${r} 0 0 0 ${w - r} ${h}H${r}A${r} ${r} 0 0 0 0 ${h - r}V${r}A${r} ${r} 0 0 0 ${r} 0Z`);
    $('.mc-line', svg).setAttribute('d', `M${k} ${d}H${w - k}A${R} ${R} 0 0 0 ${w - d} ${k}V${h - k}A${R} ${R} 0 0 0 ${w - k} ${h - d}H${k}A${R} ${R} 0 0 0 ${d} ${h - k}V${k}A${R} ${R} 0 0 0 ${k} ${d}Z`);
  }
  if ('ResizeObserver' in window) { const mro = new ResizeObserver(drawMenuCard); mro.observe(mcard); } else drawMenuCard();

  /* ---------- 13. 계좌 + 연락처 ---------- */
  const accRow = a => `
    <div class="acc-row">
      <div><small>${esc(a.role)}</small> <b>${has(a.name) ? esc(a.name) : ''}</b><br>
        ${has(a.number) ? `<span class="num">${esc(a.bank)} ${esc(a.number)}</span>` : '<span class="small">계좌 정보를 입력해 주세요</span>'}</div>
      <div class="acc-btns">
        ${has(a.number) ? `<button class="btn sm" type="button" data-copy="${esc(`${a.bank} ${a.number}`)}">복사</button>` : ''}
        ${has(a.phone) ? `<a class="icon-btn" href="tel:${esc(a.phone.replace(/\D/g, ''))}" aria-label="${esc(a.role)}에게 전화"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/></svg></a>
          <a class="icon-btn" href="sms:${esc(a.phone.replace(/\D/g, ''))}" aria-label="${esc(a.role)}에게 문자"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5h16v11H8l-4 4z"/></svg></a>` : ''}
      </div>
    </div>`;
  $('#accounts').innerHTML = [['groom', '신랑측'], ['bride', '신부측']].map(([k, t]) =>
    `<details class="acc"><summary>${t} 계좌번호 · 연락처</summary>${W.accounts[k].map(accRow).join('')}</details>`).join('');
  $('#accounts').addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copy(b.dataset.copy, '계좌번호가 복사되었습니다'); });

  /* ---------- 14. 방명록 ---------- */
  const gbList = $('#gbList'), gbMore = $('#gbMore');
  // 무료 한도(하루 읽기 5만 건) 보호: 방명록 칸에 가까워졌을 때만, 필요한 만큼만 불러옵니다.
  let gbAll = [], gbShown = 5, gbFetched = 0, gbBusy = false;
  const GB_STEP = 15;
  async function gbLoad(n) {
    if (gbBusy) return; gbBusy = true;
    try { gbAll = await B.list('guestbook', n); gbFetched = n; drawGb(); }
    catch (e) { gbList.innerHTML = '<p class="small center">방명록을 불러오지 못했습니다.</p>'; }
    gbBusy = false;
  }
  const fmt = ms => { if (!ms) return ''; const k = new Date(ms + 9 * 36e5); return `${k.getUTCFullYear()}.${String(k.getUTCMonth() + 1).padStart(2, '0')}.${String(k.getUTCDate()).padStart(2, '0')}`; };
  function drawGb() {
    gbList.innerHTML = gbAll.slice(0, gbShown).map((g, i) => `<div class="gbn-wrap"><article class="gbn" style="clip-path:${deckleFor(i + 3)}"><p class="gbn-msg">${esc(g.message)}</p><p class="gbn-by">${esc(g.name)}</p></article></div>`).join('')
      || '<p class="small center">첫 번째 축하 메시지를 남겨주세요.</p>';
    gbMore.hidden = gbAll.length <= gbShown && gbAll.length < gbFetched;
  }
  if (W.guestbookPublic) {
    $('#gbNote').remove();
    const gbSec = $('#guestbook') || gbList;
    if ('IntersectionObserver' in window) {
      const gio = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { gio.disconnect(); gbLoad(GB_STEP); } }, { rootMargin: '600px 0px' });
      gio.observe(gbSec);
    } else gbLoad(GB_STEP);
  } else { $('#gbNote').textContent = '남겨주신 메시지는 신랑·신부에게만 전달됩니다.'; }
  gbMore.addEventListener('click', async () => {
    gbShown += 10;
    if (gbShown > gbAll.length && gbAll.length >= gbFetched) await gbLoad(gbFetched + GB_STEP);
    else drawGb();
  });
  $('#gbForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#gName').value.trim(), message = $('#gMsg').value.trim(), err = $('#gErr'), btn = $('#gSubmit');
    err.textContent = '';
    if (!name) { err.textContent = '성함을 입력해 주세요.'; return; }
    if (!message) { err.textContent = '메시지를 입력해 주세요.'; return; }
    btn.disabled = true;
    try {
      await B.add('guestbook', { name: name.slice(0, 20), message: message.slice(0, 500) });
      $('#gMsg').value = '';
      if (W.guestbookPublic) { gbAll.unshift({ name, message, createdAt: Date.now() }); drawGb(); }
      toast('방명록이 등록되었습니다');
      setTimeout(() => { btn.disabled = false; }, 5000);     // 연속 등록 방지
    } catch (ex) { err.textContent = '등록하지 못했습니다. 잠시 후 다시 시도해 주세요.'; btn.disabled = false; }
  });

  /* ---------- 15. 화환 ---------- */
  const WR = W.wreath || {};
  $('#wreathCard').innerHTML = `<p class="card-text">${nl(WR.text)}</p>
    ${has(WR.receiver) || has(WR.address) ? `<dl class="kv">${has(WR.receiver) ? `<dt>받는 분</dt><dd>${esc(WR.receiver)}</dd>` : ''}${has(WR.address) ? `<dt>배송지</dt><dd>${esc(WR.address)}</dd>` : ''}</dl>` : '<p class="small">받는 분과 배송지 정보를 입력해 주세요</p>'}
    <div class="btns">${has(WR.address) ? '<button class="btn sm" type="button" id="wrCopy">배송지 복사</button>' : ''}${has(WR.link) ? `<a class="btn sm solid" href="${esc(WR.link)}" target="_blank" rel="noopener">${esc(WR.linkLabel || '화환 보내기')}</a>` : ''}</div>`;
  if ($('#wrCopy')) $('#wrCopy').addEventListener('click', () => copy(`${WR.receiver || ''} ${WR.address}`.trim(), '배송지가 복사되었습니다'));

  /* ---------- 16. 하객 스냅 ---------- */
  const SN = W.snaps || {}, sFiles = $('#sFiles'), sThumbs = $('#sThumbs'), sBtn = $('#sUpload'), sErr = $('#sErr');
  $('#snapNote').innerHTML = nl(SN.note);
  let queue = [];
  function drawQueue() {
    sThumbs.innerHTML = queue.map((q2, i) => `<div><img src="${q2.url}" alt=""><button type="button" data-rm="${i}" aria-label="사진 빼기">×</button></div>`).join('');
    sBtn.disabled = !queue.length;
    sBtn.textContent = queue.length ? `사진 ${queue.length}장 보내기` : '사진 보내기';
  }
  sFiles.addEventListener('change', () => {
    sErr.textContent = '';
    const room = (SN.maxFiles || 30) - queue.length;
    const add = [...sFiles.files].filter(f => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name));
    if (add.length > room) sErr.textContent = `한 번에 ${SN.maxFiles || 30}장까지 보낼 수 있어요.`;
    add.slice(0, Math.max(0, room)).forEach(f => queue.push({ f, url: URL.createObjectURL(f) }));
    sFiles.value = ''; drawQueue();
  });
  sThumbs.addEventListener('click', e => {
    const b = e.target.closest('[data-rm]'); if (!b) return;
    const [r] = queue.splice(+b.dataset.rm, 1); URL.revokeObjectURL(r.url); drawQueue();
  });
  sBtn.addEventListener('click', async () => {
    const who = $('#sName').value.trim(); sErr.textContent = '';
    if (!who) { sErr.textContent = '보내시는 분 성함을 입력해 주세요.'; $('#sName').focus(); return; }
    if (!B.canUpload()) { sErr.textContent = '사진 업로드가 아직 준비되지 않았습니다.'; return; }
    const prog = $('#sProg'), bar = $('i', prog); prog.hidden = false; sBtn.disabled = true; sFiles.disabled = true;
    let done = 0, fail = 0, preview = false;
    for (const item of [...queue]) {
      sBtn.textContent = `보내는 중… ${done + fail + 1} / ${queue.length}`;
      try { const r = await B.upload(item.f, who.slice(0, 20)); preview = r.preview; done++; } catch (ex) { fail++; }
      bar.style.width = `${Math.round((done + fail) / queue.length * 100)}%`;
    }
    queue.forEach(x => URL.revokeObjectURL(x.url)); queue = []; drawQueue();
    sFiles.disabled = false; setTimeout(() => { prog.hidden = true; bar.style.width = '0'; }, 800);
    if (fail) sErr.textContent = `${fail}장은 보내지 못했습니다. 다시 시도해 주세요.`;
    if (done) toast(preview ? `미리보기 모드: ${done}장 업로드를 흉내만 냈어요` : `${done}장의 사진이 전달되었습니다. 감사합니다`);
  });

  /* ---------- 17. 마무리 + 공유 ---------- */
  // 인생네컷 프레임
  const BO = W.closingBooth || {};
  $('#boothGrid').innerHTML = (BO.photos || ['', '', '', '']).slice(0, 4).map((src, i) => pic(src, `사진 ${i + 1}`)).join('');
  $('#boothDate').textContent = `${Y}.${String(M).padStart(2, '0')}.${String(D).padStart(2, '0')}`;
  $('#boothFoot').textContent = `${G.enName} & ${R.enName}`;
  bindPics($('#booth'));
  $('#closingText').innerHTML = nl(W.closing);
  $('#closingSign').textContent = `${G.enName} & ${R.enName}`;
  $('#foot').textContent = `${G.name} ♥ ${R.name} · ${Y}.${String(M).padStart(2, '0')}.${String(D).padStart(2, '0')}`;
  const SH = W.share || {};
  const pageUrl = () => location.href.split('#')[0];
  const shareTitle = SH.title || `${G.name} ♥ ${R.name} 결혼합니다`;
  const shareDesc = SH.description || `${dateKo} · ${[V.name, V.hall].filter(has).join(' ')}`.trim();
  $('#shareLink').addEventListener('click', () => copy(pageUrl(), '청첩장 링크가 복사되었습니다'));
  // 카카오톡 공유: SDK를 미리 불러두고(실패하면 다른 주소로 재시도), 누르는 순간 바로 공유 창을 엽니다
  let kakaoReady = null;
  const KAKAO_SRC = ['https://t1.kakaocdn.net/kakao_js_sdk/2.8.4/kakao.min.js', 'https://developers.kakao.com/sdk/js/kakao.min.js'];
  function loadKakao() {
    if (window.Kakao && window.Kakao.Share) { try { if (!Kakao.isInitialized()) Kakao.init(SH.kakaoKey); return Promise.resolve(Kakao); } catch (e) { return Promise.reject(e); } }
    if (kakaoReady) return kakaoReady;
    kakaoReady = new Promise((res, rej) => {
      if (!has(SH.kakaoKey)) { rej(new Error('no-key')); return; }
      const tryLoad = i => {
        const s = document.createElement('script');
        s.src = KAKAO_SRC[i]; s.async = true;
        s.onload = () => { try { if (!window.Kakao.isInitialized()) window.Kakao.init(SH.kakaoKey); res(window.Kakao); } catch (e) { rej(e); } };
        s.onerror = () => (i + 1 < KAKAO_SRC.length ? tryLoad(i + 1) : rej(new Error('sdk-load')));
        document.head.appendChild(s);
      };
      tryLoad(0);
    });
    kakaoReady.catch(() => { kakaoReady = null; });
    return kakaoReady;
  }
  if (has(SH.kakaoKey)) loadKakao().catch(() => {});
  function kakaoSend(K) {
    const url = pageUrl().split('?')[0];
    const img = new URL(SH.image || 'assets/img/og.jpg', url).href;
    const r = K.Share.sendDefault({
      objectType: 'feed',
      content: { title: shareTitle, description: shareDesc, imageUrl: img, imageWidth: 1200, imageHeight: 630, link: { mobileWebUrl: url, webUrl: url } },
      buttons: [{ title: '청첩장 보기', link: { mobileWebUrl: url, webUrl: url } }]
    });
    if (r && typeof r.catch === 'function') r.catch(e => fallbackShare(e));
  }
  async function fallbackShare(e) {
    const code = String((e && (e.code || e.message)) || e || '').slice(0, 40);
    try { localStorage.setItem('wedding-share-error', `${new Date().toISOString()} ${code}`); } catch (x) { /* 저장 불가 */ }
    console.warn('[wedding] 카카오톡 공유 실패', e);
    if (navigator.share) { try { await navigator.share({ title: shareTitle, text: shareDesc, url: pageUrl() }); return; } catch (x) { if (x && x.name === 'AbortError') return; } }
    copy(pageUrl(), `카카오톡 공유를 열지 못해 링크를 복사했습니다${code ? ` (${code})` : ''}`);
  }
  $('#shareKakao').addEventListener('click', () => {
    // 이미 준비돼 있으면 기다리지 않고 바로(터치 직후) 공유 → 아이폰에서도 막히지 않음
    if (window.Kakao && window.Kakao.Share && window.Kakao.isInitialized && window.Kakao.isInitialized()) {
      try { kakaoSend(window.Kakao); } catch (e) { fallbackShare(e); }
      return;
    }
    loadKakao().then(K => kakaoSend(K)).catch(fallbackShare);
  });

  /* ---------- 스크롤 효과 1: 글씨만 아래에서 위로 올라오기 ---------- */
  const TEXT = ['.head .en', '.head h2', 'p', 'h3', 'li', 'dt', 'dd', '.d', '.letter-title', '.card-title', '.venue-name', '.venue-addr',
    '.dday div', '.cal .ym', '.gb-item', '.acc summary', '.acc-row', '.route h3', '.parents-line p', '.count'];
  const motion = 'IntersectionObserver' in window && !reduce && W.style.reveal !== false && !PREVIEW;
  if (motion) {
    const io = new IntersectionObserver(es => es.forEach(x => {
      if (!x.isIntersecting) return;
      // 같은 묶음 안에서는 순서대로 살짝씩 늦게
      const sib = x.target.parentElement ? [...x.target.parentElement.children].filter(c => c.classList.contains('tx')) : [];
      x.target.style.transitionDelay = `${Math.min(sib.indexOf(x.target), 6) * 70}ms`;
      x.target.classList.add('in'); io.unobserve(x.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.sec').forEach(sec => $$(TEXT.join(','), sec).forEach(el => {
      if (el.closest('form, .tx, .lb, .thumbs') || el.classList.contains('tx')) return;
      el.classList.add('tx'); io.observe(el);
    }));
  }
  $$('.rv').forEach(el => el.classList.add('in'));   // 섹션 전체는 고정, 글씨만 움직임

  /* ---------- 스크롤 효과 2: 우리의 이야기 — 선이 내려가며 동그라미가 버건디 하트로 ---------- */
  // 화면 기준선(높이 55%)이 지나가는 이야기의 하트만 버건디로 채워지고,
  // 이미 지나온 하트는 같은 모양에서 골드로, 아직 오지 않은 하트는 테두리만 보입니다.
  const tlBox = $('#timeline'), tlLine = $('.tl-line', tlBox), tlDots = $$('.tl-dot', tlBox), tlItems = $$('.tl', tlBox);
  function tlProgress() {
    const r = tlBox.getBoundingClientRect(), mark = window.innerHeight * 0.55;
    const raw = mark - r.top, y = Math.max(0, Math.min(r.height, raw));
    tlLine.style.height = `${y}px`;
    let active = -1;
    tlItems.forEach((it, i) => { if (it.offsetTop + 10 <= raw) active = i; });
    if (active === tlItems.length - 1) {          // 마지막 이야기가 화면 위로 다 지나가면 모두 '지나온' 색
      const last = tlItems[active];
      if (raw > last.offsetTop + last.offsetHeight + 40) active = tlItems.length;
    }
    tlDots.forEach((d, i) => {
      d.classList.toggle('on', i === active);
      d.classList.toggle('past', i < active);
    });
  }
  if (tlBox && tlLine) {
    let tlRaf;
    const onScroll = () => { cancelAnimationFrame(tlRaf); tlRaf = requestAnimationFrame(tlProgress); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    tlProgress();
  }

  /* ---------- 편집기 미리보기: 스크롤 위치 유지 + 색·글꼴·위치는 새로고침 없이 즉시 적용 ---------- */
  if (PREVIEW && window.parent !== window) {
    window.addEventListener('message', e => {
      if (e.source === window.parent && e.data && e.data.type === 'wedding-style' && e.data.style) O.applyStyle({ style: e.data.style });
    });
    requestAnimationFrame(() => window.scrollTo(0, previewInfo.scrollY));
    let st;
    window.addEventListener('scroll', () => {
      clearTimeout(st);
      st = setTimeout(() => window.parent.postMessage({ type: 'wedding-preview-scroll', y: window.scrollY }, '*'), 150);
    }, { passive: true });
  }
  } // boot 끝

  /* ---------- 섹션 순서 · 숨김 · 제목 · 배경 번갈이 ---------- */
  function applySections(W) {
    const S = W.sections || {}, ids = O.sections.map(x => x.id);
    const order = (S.order || []).filter(id => ids.includes(id));
    ids.forEach(id => { if (!order.includes(id)) order.push(id); });
    const wrap = $('#wrap'), foot = $('#foot');
    order.forEach(id => { const el = document.getElementById(id); if (el) wrap.insertBefore(el, foot); });
    const hidden = S.hidden || [], titles = S.titles || {};
    let k = 0;
    order.forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      el.hidden = hidden.includes(id);
      const t = titles[id] || {};
      if (has(t.en)) $('.head .en', el).textContent = t.en;
      if (has(t.ko)) $('.head h2', el).textContent = t.ko;
      if (el.hidden) return;
      const tone = (S.tones || {})[id] || (el.dataset.tone) || (k % 2 ? 'ivory' : 'beige');
      if (!el.dataset.tone) el.dataset.tone = el.classList.contains('dark') ? 'burgundy' : '';
      el.classList.toggle('dark', tone === 'burgundy');
      el.classList.toggle('alt', tone === 'ivory');
      el.classList.toggle('paper', tone === 'beige');
      if (tone !== 'burgundy') k++;
    });
    // 페이지가 바뀌는 곳마다 레이스: 밝은 페이지에는 버건디 레이스, 버건디 페이지에는 하얀 레이스
    $$('.lace-div', wrap).forEach(x => x.remove());
    $$('.has-lace-div', wrap).forEach(x => x.classList.remove('has-lace-div'));
    const seq = [$('#main'), ...order.map(id => document.getElementById(id))].filter(el => el && !el.hidden);
    seq.forEach((el, i) => {
      if (i === 0) return;
      const prev = seq[i - 1];
      if (el.classList.contains('lace-sec')) return;   // 레이스 액자 페이지는 자체 레이스 사용
      const d = document.createElement('i');
      // 위 페이지의 천이 아래로 이어지는 느낌: 위가 버건디면 버건디 레이스, 아이보리면 아이보리, 베이지면 베이지 레이스
      const tone = prev.classList.contains('lace-sec') ? 'red frame' : (prev.classList.contains('dark') || prev.id === 'main') ? 'red' : prev.classList.contains('alt') ? 'ivory' : 'beige';
      d.className = 'lace-div ' + tone;
      d.setAttribute('aria-hidden', 'true');
      el.prepend(d); el.classList.add('has-lace-div');
    });
  }
}
