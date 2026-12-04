/* =========================================================
   청첩장 편집기 (관리자 페이지 '청첩장 편집' 탭)
   · 왼쪽에서 입력 → 오른쪽 미리보기에 바로 반영 (저장 전)
   · '저장하고 청첩장에 반영' → Firestore config/site 에 저장 → 하객 페이지가 읽어서 적용
   · 항목을 추가하려면 아래 GROUPS 에 한 줄을 더하면 됩니다.
   ========================================================= */
window.WeddingEditor = (function () {
  'use strict';
  const O = window.WEDDING_OPTIONS, B = window.WeddingBackend;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DRAFT = 'wedding-editor-draft';
  const fontOpts = list => list.map(f => [f.id, f.name]);

  /* ---------- 입력 항목 정의 ---------- */
  const person = p => [
    { k: p + '.name', l: '이름' }, { k: p + '.enName', l: '영문 이름' },
    { k: p + '.father', l: '아버지 성함' }, { k: p + '.mother', l: '어머니 성함' },
    { k: p + '.relation', l: '관계 (아들/딸, 장남/차녀 등)' }
  ];
  const account = { t: 'list', add: '사람 추가', tpl: { role: '', name: '', bank: '', number: '', phone: '' }, title: 'role', fields: [
    { k: 'role', l: '구분 (예: 신랑 아버지)' }, { k: 'name', l: '예금주' }, { k: 'bank', l: '은행' }, { k: 'number', l: '계좌번호' }, { k: 'phone', l: '연락처 (선택)' }] };
  const GROUPS = [
    { title: '디자인 (색상 · 글꼴)', fields: [
      { t: 'preset' },
      { k: 'style.colors.main', l: '메인 컬러', t: 'color' }, { k: 'style.colors.sub', l: '서브 컬러', t: 'color' },
      { k: 'style.colors.gold', l: '포인트 (골드)', t: 'color' }, { k: 'style.colors.char', l: '글자 (차콜)', t: 'color' },
      { k: 'style.colors.heart', l: '하트 안쪽', t: 'color' },
      { k: 'style.fonts.en', l: '영문 제목 글꼴', t: 'select', o: fontOpts(O.fonts.en) },
      { k: 'style.fonts.ko', l: '한글 글꼴', t: 'select', o: fontOpts(O.fonts.ko) },
      { k: 'style.fonts.type', l: '하트 안 문구 글꼴', t: 'select', o: fontOpts(O.fonts.type) },
      { k: 'style.reveal', l: '스크롤할 때 부드럽게 나타나기', t: 'toggle' }] },
    { title: '위치 · 크기 조정 (메인 화면)', fields: [
      { t: 'note', l: '슬라이더를 움직이면 오른쪽 미리보기에 바로 반영됩니다. 값은 화면 높이/너비에 대한 % 입니다.' },
      { k: 'style.layout.heroTopY', l: '하트 안 위 문구 높이', t: 'range', min: 12, max: 34, step: .5, unit: '%' },
      { k: 'style.layout.heroPhotoY', l: '메인 사진 높이 (위치)', t: 'range', min: 24, max: 48, step: .5, unit: '%' },
      { k: 'style.layout.heroPhotoH', l: '메인 사진 크기', t: 'range', min: 20, max: 42, step: .5, unit: '%' },
      { k: 'style.layout.heroBottomY', l: '하트 안 아래 문구 높이', t: 'range', min: 58, max: 86, step: .5, unit: '%' },
      { k: 'style.layout.heroPhotoX', l: '사진 안 초점 (좌 ↔ 우)', t: 'range', min: 0, max: 100, step: 1, unit: '%' },
      { k: 'style.layout.heroPhotoFocusY', l: '사진 안 초점 (위 ↕ 아래)', t: 'range', min: 0, max: 100, step: 1, unit: '%' },
      { k: 'style.layout.heroPhotoZoom', l: '사진 확대', t: 'range', min: 1, max: 2, step: .05, unit: '배' },
      { k: 'style.layout.heroInfoGap', l: '하트 아래 이름·일시 간격', t: 'range', min: -60, max: 60, step: 2, unit: 'px' },
      { t: 'reset', l: '위치 · 크기 처음 값으로' }] },
    { title: '섹션 순서 · 표시 · 제목', fields: [{ t: 'sections' }] },
    { title: '오프닝 · 메인 화면', fields: [
      { k: 'opening.enabled', l: '봉투 오프닝 사용', t: 'toggle' },
      { k: 'opening.line1', l: '봉투 위 첫째 줄 (타자 효과)' }, { k: 'opening.line2', l: '봉투 위 둘째 줄 (비우면 영문 이름)' }, { k: 'opening.hint', l: '실링 아래 안내 문구' },
      { k: 'hero.topText', l: '하트 안 사진 위 문구', t: 'area' }, { k: 'hero.bottomText', l: '하트 안 사진 아래 문구', t: 'area' },
      { k: 'hero.photo', l: '메인 사진 (가로 3:2)', t: 'image' }, { k: 'hero.note', l: '하트 아래 추가 문구 (선택)', t: 'area' }] },
    { title: '신랑 · 신부', fields: [{ t: 'sub', l: '신랑' }, ...person('groom'), { t: 'sub', l: '신부' }, ...person('bride')] },
    { title: '예식 일시 · 장소', fields: [
      { k: 'wedding.date', l: '예식 날짜', t: 'date' }, { k: 'wedding.time', l: '예식 시간', t: 'time' },
      { k: 'venue.name', l: '예식장 이름' }, { k: 'venue.hall', l: '홀 · 층' },
      { k: 'venue.address', l: '주소', w: 1 }, { k: 'venue.tel', l: '예식장 전화' },
      { k: 'venue.mapDrawn', l: '약도(그림) 표시', t: 'toggle' }, { k: 'venue.mapEmbed', l: '실제 지도(구글)도 함께 표시', t: 'toggle' }, { k: 'venue.mapQuery', l: '지도에서 찾을 주소', w: 1 },
      { k: 'venue.mapImage', l: '공식 약도 이미지 (선택)', t: 'image' },
      { k: 'venue.links.naver', l: '네이버지도 공유 링크 (선택)', w: 1 }, { k: 'venue.links.kakao', l: '카카오맵 공유 링크 (선택)', w: 1 },
      { k: 'venue.lat', l: '위도 (선택)' }, { k: 'venue.lng', l: '경도 (선택)' }] },
    { title: '교통 안내', fields: [{ k: 'transport', t: 'list', add: '교통편 추가', tpl: { type: '', lines: [] }, title: 'type', fields: [
      { k: 'type', l: '구분 (지하철, 버스, 주차 등)' }, { k: 'lines', l: '안내 (한 줄에 하나씩)', t: 'lines' }] }] },
    { title: '인사말 · 마무리 인사', fields: [{ k: 'greeting', l: '인사말', t: 'area', rows: 7 },
      { k: 'closingBooth.title', l: '인생네컷 프레임 제목' },
      { k: 'closingBooth.photos.0', l: '인생네컷 사진 1', t: 'image' }, { k: 'closingBooth.photos.1', l: '인생네컷 사진 2', t: 'image' },
      { k: 'closingBooth.photos.2', l: '인생네컷 사진 3', t: 'image' }, { k: 'closingBooth.photos.3', l: '인생네컷 사진 4', t: 'image' },
      { k: 'closing', l: '감사 인사 문구', t: 'area', rows: 6 }] },
    { title: '부모님 편지', fields: [{ k: 'parentsLetters', t: 'list', add: '편지 추가', tpl: { from: '', image: '', text: '', seal: '' }, title: 'from', fields: [
      { k: 'from', l: '제목', w: 1 }, { k: 'seal', l: '실링왁스 글자 (예: GROOM / BRIDE)' }, { k: 'image', l: '손편지 스캔 이미지', t: 'image' }, { k: 'text', l: '글로 덧붙일 내용 (선택)', t: 'area' }] }] },
    { title: '인터뷰', fields: [{ k: 'interview', t: 'list', add: '인터뷰 추가', tpl: { label: '', photo: '', scan: '', qa: [] }, title: 'label', fields: [
      { k: 'label', l: '이름표 (신랑/신부)' }, { k: 'photo', l: '사진', t: 'image' }, { k: 'scan', l: '손글씨 스캔 이미지', t: 'image' },
      { k: 'qa', t: 'list', add: '질문 추가', tpl: { q: '', a: '' }, title: 'q', fields: [{ k: 'q', l: '질문', w: 1 }, { k: 'a', l: '답변', t: 'area' }] }] }] },
    { title: '만나게 된 이야기', fields: [{ k: 'story', t: 'list', add: '이야기 추가', tpl: { date: '', title: '', text: '', image: '', photos: [] }, title: 'title', fields: [
      { k: 'date', l: '날짜 표기' }, { k: 'title', l: '제목' }, { k: 'text', l: '내용', t: 'area' }, { k: 'image', l: '대표 사진', t: 'image' },
      { k: 'photos', l: '추가 사진 (한 줄에 하나씩, 예: assets/img/story-1-2.webp)', t: 'lines' }] }] },
    { title: '갤러리 · 영상 · 배경음악', fields: [
      { k: 'gallery.view', l: '갤러리 기본 보기', t: 'select', o: [['slide', '잡지처럼 옆으로 넘기기'], ['grid', '바둑판으로 모아보기']] },
      { k: 'gallery.placeholders', l: '사진이 없을 때 빈 칸 개수', t: 'number', min: 1, max: 12 },
      { t: 'note', l: '갤러리 사진은 photos/gallery 폴더에 넣고 배포하면 개수가 자동으로 계산됩니다.' },
      { k: 'video.youtubeId', l: '식전 영상 유튜브 ID (있으면 우선)', w: 1 }, { k: 'video.src', l: '식전 영상 파일 경로', w: 1 },
      { k: 'video.poster', l: '영상 시작 전 이미지', t: 'image' },
      { k: 'bgm.enabled', l: '배경음악 사용', t: 'toggle' }, { k: 'bgm.src', l: '배경음악 파일 경로' },
      { k: 'bgm.volume', l: '음량 (0.1 ~ 1)', t: 'number', min: 0.1, max: 1, step: 0.1 }] },
    { title: '안내사항', fields: [{ k: 'notices', t: 'list', add: '안내 추가', tpl: { title: '', text: '' }, title: 'title', fields: [{ k: 'title', l: '제목', w: 1 }, { k: 'text', l: '내용', t: 'area' }] }] },
    { title: '참석 여부 · 방명록 · 스냅', fields: [
      { k: 'rsvp.cardTitle', l: '참석 여부 카드 영문 제목' }, { k: 'rsvp.intro', l: '참석 여부 안내 문구', t: 'area' }, { k: 'rsvp.deadline', l: '응답 마감일 (선택)', t: 'date' },
      { k: 'rsvp.maxCompanions', l: '동반 인원 최대 (본인 제외)', t: 'number', min: 0, max: 10 },
      { k: 'guestbookPublic', l: '하객에게 방명록 글 보여주기', t: 'toggle' },
      { k: 'snaps.note', l: '하객 스냅 안내 문구', t: 'area' }, { k: 'snaps.maxFiles', l: '한 번에 보낼 수 있는 사진 수', t: 'number', min: 1, max: 50 }] },
    { title: '계좌 · 연락처', fields: [{ t: 'sub', l: '신랑측' }, { k: 'accounts.groom', ...account }, { t: 'sub', l: '신부측' }, { k: 'accounts.bride', ...account }] },
    { title: '화환', fields: [
      { k: 'wreath.text', l: '안내 문구', t: 'area' }, { k: 'wreath.receiver', l: '받는 분' }, { k: 'wreath.address', l: '배송지', w: 1 },
      { k: 'wreath.link', l: '화환 업체 링크 (선택)', w: 1 }, { k: 'wreath.linkLabel', l: '링크 버튼 글자' }] },
    { title: '공유 (카카오톡 · 링크)', fields: [
      { k: 'share.title', l: '공유 제목 (비우면 자동)', w: 1 }, { k: 'share.description', l: '공유 설명 (비우면 자동)', w: 1 },
      { k: 'share.image', l: '공유 썸네일 (가로 1200×630)', t: 'image' }, { k: 'share.kakaoKey', l: '카카오 JavaScript 키', w: 1 }] }
  ];

  /* ---------- 상태 ---------- */
  let base, saved, state, dirty = false, inited = false, scrollY = 0, openingOnce = false, reloadT;
  const strip = s => { const c = O.clone(s); delete c.backend; return c; };
  const parts = p => String(p).split('.');
  const get = (o, p) => parts(p).reduce((a, k) => (a == null ? undefined : a[k]), o);
  function set(o, p, v) {
    const ks = parts(p); let a = o;
    ks.slice(0, -1).forEach((k, i) => { if (a[k] == null || typeof a[k] !== 'object') a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; });
    a[ks.at(-1)] = v;
  }
  function status(msg, isDirty) { const s = $('#edStatus'); s.textContent = msg; s.classList.toggle('dirty', !!isDirty); }

  /* ---------- 그리기 ---------- */
  const LISTS = {}; let lid = 0;
  function field(f, prefix) {
    const key = prefix ? `${prefix}.${f.k}` : f.k, v = f.k ? get(state, key) : undefined, id = 'f' + (++lid);
    const wide = f.w || ['area', 'lines', 'list', 'image', 'note', 'sub', 'preset', 'sections', 'toggle', 'range', 'reset'].includes(f.t);
    const wrap = (inner, label = true) => `<div class="ef${wide ? ' wide' : ''}">${label ? `<label for="${id}">${esc(f.l)}</label>` : ''}${inner}</div>`;
    switch (f.t) {
      case 'sub': return `<h4 class="ef-sub">${esc(f.l)}</h4>`;
      case 'note': return `<p class="ef-note">${esc(f.l)}</p>`;
      case 'area': return wrap(`<textarea class="inp" id="${id}" rows="${f.rows || 3}" data-path="${esc(key)}">${esc(v)}</textarea>`);
      case 'lines': return wrap(`<textarea class="inp" id="${id}" rows="3" data-path="${esc(key)}" data-type="lines">${esc((v || []).join('\n'))}</textarea>`);
      case 'date': return wrap(`<input class="inp" type="date" id="${id}" data-path="${esc(key)}" value="${esc(v)}">`);
      case 'time': return wrap(`<input class="inp" type="time" id="${id}" data-path="${esc(key)}" value="${esc(v)}">`);
      case 'number': return wrap(`<input class="inp" type="number" id="${id}" data-path="${esc(key)}" data-type="number" value="${esc(v)}" min="${f.min ?? ''}" max="${f.max ?? ''}" step="${f.step ?? 1}">`);
      case 'color': return wrap(`<span class="color"><input type="color" id="${id}" data-path="${esc(key)}" data-type="color" value="${esc(String(v || '#000000').toLowerCase())}"><code>${esc(v)}</code></span>`);
      case 'toggle': return `<div class="ef wide"><label class="switch"><input type="checkbox" data-path="${esc(key)}" data-type="toggle"${v !== false ? ' checked' : ''}><span></span>${esc(f.l)}</label></div>`;
      case 'select': return wrap(`<select class="inp" id="${id}" data-path="${esc(key)}">${f.o.map(([val, name]) => `<option value="${esc(val)}"${String(v) === String(val) ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select>`);
      case 'image': return wrap(`<input class="inp" id="${id}" data-path="${esc(key)}" value="${esc(v)}" placeholder="assets/img/파일이름.webp"><span class="img-st" data-img="${esc(v)}"></span>`);
      case 'range': return wrap(`<span class="range"><input type="range" id="${id}" data-path="${esc(key)}" data-type="number" data-unit="${esc(f.unit || '')}" min="${f.min}" max="${f.max}" step="${f.step}" value="${esc(v)}"><output>${esc(v)}${esc(f.unit || '')}</output></span>`);
      case 'reset': return `<div class="ef wide"><button type="button" class="btn sm" data-act="layoutReset">${esc(f.l)}</button></div>`;
      case 'preset': return presetHtml();
      case 'sections': return sectionsHtml();
      case 'list': {
        const items = Array.isArray(v) ? v : [], ref = 'L' + (++lid); LISTS[ref] = f;
        return `<div class="ef wide">${f.l ? `<label>${esc(f.l)}</label>` : ''}${items.map((it, i) => `
          <div class="li"><div class="li-head"><b>${esc(it[f.title] || `${i + 1}번째`)}</b><span>
            <button type="button" class="mini" data-act="up" data-path="${esc(key)}" data-i="${i}" aria-label="위로">↑</button>
            <button type="button" class="mini" data-act="down" data-path="${esc(key)}" data-i="${i}" aria-label="아래로">↓</button>
            <button type="button" class="mini" data-act="del" data-path="${esc(key)}" data-i="${i}">삭제</button></span></div>
            <div class="ef-grid">${f.fields.map(sf => field(sf, `${key}.${i}`)).join('')}</div></div>`).join('')}
          <button type="button" class="btn sm add" data-act="add" data-path="${esc(key)}" data-ref="${ref}">+ ${esc(f.add)}</button></div>`;
      }
      default: return wrap(`<input class="inp" id="${id}" data-path="${esc(key)}" value="${esc(v)}">`);
    }
  }
  function presetHtml() {
    const cur = get(state, 'style.preset');
    return `<div class="ef wide"><label>테마 색상 (고르면 아래 색상이 함께 바뀌고, 각각 따로 바꿀 수도 있어요)</label><div class="presets">${O.presets.map(p =>
      `<button type="button" class="preset" data-act="preset" data-id="${p.id}" aria-pressed="${cur === p.id}"><span class="sw">${['main', 'sub', 'gold', 'char', 'heart'].map(c => `<i style="background:${p[c]}"></i>`).join('')}</span>${esc(p.name)}</button>`).join('')}</div></div>`;
  }
  function sectionsHtml() {
    const S = state.sections || (state.sections = { order: [], hidden: [], titles: {} });
    const ids = O.sections.map(s => s.id), order = (S.order || []).filter(id => ids.includes(id));
    ids.forEach(id => { if (!order.includes(id)) order.push(id); }); S.order = order; S.hidden = S.hidden || []; S.titles = S.titles || {};
    return `<div class="ef wide"><p class="ef-note">메인 화면은 항상 맨 위에 있습니다. 제목 칸을 비우면 기본 제목이 쓰입니다.</p>${order.map((id, i) => {
      const d = O.sections.find(s => s.id === id), t = S.titles[id] || {};
      return `<div class="secrow${S.hidden.includes(id) ? ' off' : ''}">
        <label class="switch" title="표시"><input type="checkbox" data-act="secvis" data-id="${id}"${S.hidden.includes(id) ? '' : ' checked'}><span></span></label>
        <b>${esc(d.name)}</b>
        <input class="inp" placeholder="${esc(d.en)}" value="${esc(t.en)}" data-path="sections.titles.${id}.en" aria-label="${esc(d.name)} 영문 제목">
        <input class="inp" placeholder="${esc(d.ko)}" value="${esc(t.ko)}" data-path="sections.titles.${id}.ko" aria-label="${esc(d.name)} 한글 제목">
        <span><button type="button" class="mini" data-act="secup" data-i="${i}" aria-label="위로">↑</button><button type="button" class="mini" data-act="secdown" data-i="${i}" aria-label="아래로">↓</button></span></div>`;
    }).join('')}</div>`;
  }
  function render(keepOpen) {
    const open = keepOpen || $$('#edGroups details[open]').map(d => +d.dataset.g);
    $('#edGroups').innerHTML = GROUPS.map((g, gi) => `<details class="eg" data-g="${gi}"${open.includes(gi) ? ' open' : ''}><summary>${esc(g.title)}</summary><div class="eg-body ef-grid">${g.fields.map(f => field(f)).join('')}</div></details>`).join('');
    checkImages();
  }
  function checkImages() {
    $$('#edGroups .img-st').forEach(s => {
      const src = s.previousElementSibling.value.trim();
      if (!src) { s.textContent = '비워두면 빈 자리로 표시됩니다'; s.className = 'img-st'; return; }
      const im = new Image();
      im.onload = () => { s.textContent = '✓ 파일이 있습니다'; s.className = 'img-st ok'; };
      im.onerror = () => { const n = src.replace(/^assets\/img\//, '').replace(/\.webp$/, ''); s.textContent = `아직 파일이 없습니다 → photos/${n}.jpg 로 넣고 배포`; s.className = 'img-st no'; };
      im.src = src;
    });
  }

  /* ---------- 변경 처리 ---------- */
  function sendStyle() {
    const f = frame(); try { f.contentWindow.postMessage({ type: 'wedding-style', style: O.clone(state.style) }, '*'); } catch (e) { /* 미리보기 준비 전 */ }
  }
  // styleOnly: 색·글꼴·위치처럼 새로고침이 필요 없는 변경은 미리보기에 즉시 적용
  function changed(rerender, styleOnly) {
    dirty = true; status('저장하지 않은 변경이 있습니다', true);
    try { localStorage.setItem(DRAFT, JSON.stringify(strip(state))); } catch (e) { /* 무시 */ }
    if (rerender) render();
    if (styleOnly) { sendStyle(); return; }
    clearTimeout(reloadT); reloadT = setTimeout(reloadPreview, 300);
  }
  function onInput(e) {
    const el = e.target, p = el.dataset.path; if (!p) return;
    const ty = el.dataset.type;
    let v = el.value;
    if (ty === 'toggle') v = el.checked;
    else if (ty === 'number') v = el.value === '' ? '' : Number(el.value);
    else if (ty === 'lines') v = el.value.split('\n').map(x => x.trim()).filter(Boolean);
    set(state, p, v);
    if (ty === 'color') { el.nextElementSibling.textContent = v; set(state, 'style.preset', 'custom'); $$('.preset').forEach(b => b.setAttribute('aria-pressed', 'false')); }
    if (el.closest('.ef') && el.nextElementSibling && el.nextElementSibling.classList.contains('img-st')) { clearTimeout(el._t); el._t = setTimeout(checkImages, 600); }
    if (el.type === 'range') el.nextElementSibling.textContent = el.value + (el.dataset.unit || '');
    changed(false, p.startsWith('style.') && p !== 'style.reveal');
  }
  function onClick(e) {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, p = b.dataset.path, i = +b.dataset.i;
    if (act === 'preset') {
      const pr = O.presets.find(x => x.id === b.dataset.id);
      set(state, 'style.preset', pr.id); ['main', 'sub', 'gold', 'char', 'heart'].forEach(c => set(state, 'style.colors.' + c, pr[c]));
      return changed(true, true);
    }
    if (act === 'layoutReset') { set(state, 'style.layout', O.clone(base.style.layout || {})); return changed(true, true); }
    if (act === 'secvis') {
      const H = state.sections.hidden, id = b.dataset.id;
      state.sections.hidden = b.checked ? H.filter(x => x !== id) : H.concat(id);
      b.closest('.secrow').classList.toggle('off', !b.checked); return changed(false);
    }
    if (act === 'secup' || act === 'secdown') {
      const o = state.sections.order, j = act === 'secup' ? i - 1 : i + 1;
      if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; return changed(true);
    }
    let arr = get(state, p); if (!Array.isArray(arr)) { arr = []; set(state, p, arr); }
    if (act === 'add') arr.push(O.clone(LISTS[b.dataset.ref].tpl));
    if (act === 'del') { if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = '한 번 더'; return; } arr.splice(i, 1); }
    if (act === 'up' && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
    if (act === 'down' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
    changed(true);
  }

  /* ---------- 미리보기 ---------- */
  const frame = () => $('#edFrame');
  function reloadPreview() {
    const f = frame(); if (!f) return;
    if (!f.src || f.src === 'about:blank') { f.src = 'index.html#preview'; return; }
    try { f.contentWindow.location.reload(); } catch (e) { f.src = 'index.html#preview'; }
  }
  window.addEventListener('message', e => {
    const f = frame(); if (!f || !state || e.source !== f.contentWindow || !e.data) return;
    if (e.data.type === 'wedding-preview-ready') {
      f.contentWindow.postMessage({ type: 'wedding-draft', settings: strip(state), scrollY: openingOnce ? 0 : scrollY, opening: openingOnce }, '*');
      openingOnce = false;
    }
    if (e.data.type === 'wedding-preview-scroll') scrollY = +e.data.y || 0;
  });

  /* ---------- 저장 · 복원 ---------- */
  async function save() {
    const btn = $('#edSave'); btn.disabled = true; status('저장하는 중…');
    try {
      await B.setConfig('site', { json: JSON.stringify(strip(state)), updatedAt: Date.now() });
      saved = O.clone(state); dirty = false;
      try { localStorage.removeItem(DRAFT); } catch (e) { /* 무시 */ }
      status(B.mode === 'preview' ? '저장됨 (미리보기 모드: 이 브라우저의 청첩장에만 반영)' : '저장됨 · 하객 청첩장에 바로 반영되었습니다');
    } catch (e) { status('저장하지 못했습니다. 로그인 상태와 보안 규칙을 확인해 주세요.', true); }
    btn.disabled = false;
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); status('설정을 복사했습니다. 메모장 등에 붙여넣어 보관하세요.'); }
    catch (e) { $('#edImport').hidden = false; $('#edImportText').value = t; $('#edImportText').select(); status('아래 칸의 내용을 직접 복사해 주세요.'); }
  }

  async function init() {
    if (inited) return; inited = true;
    base = window.WEDDING;
    let over = {};
    try { const s = await B.getConfig('site'); if (s && s.json) over = JSON.parse(s.json); } catch (e) { /* 저장값 없음 */ }
    saved = O.merge(base, over); state = O.clone(saved);
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT));
      if (d && JSON.stringify(O.merge(base, d)) !== JSON.stringify(saved)) { state = O.merge(base, d); dirty = true; }
    } catch (e) { /* 초안 없음 */ }
    render([0]);
    status(dirty ? '저장하지 않은 편집 내용을 이어서 불러왔습니다' : '저장된 설정을 불러왔습니다', dirty);
    const g = $('#edGroups');
    g.addEventListener('input', onInput); g.addEventListener('change', e => { if (e.target.matches('select,[type=checkbox],[type=date],[type=time]')) onInput(e); });
    g.addEventListener('click', onClick);
    $('#edSave').addEventListener('click', save);
    $('#edOpening').addEventListener('click', () => { openingOnce = true; reloadPreview(); });
    $('#edRevert').addEventListener('click', () => { state = O.clone(saved); dirty = false; try { localStorage.removeItem(DRAFT); } catch (e) { /* 무시 */ } render(); reloadPreview(); status('마지막 저장본으로 되돌렸습니다'); $('.ed-more').open = false; });
    $('#edReset').addEventListener('click', () => { state = O.merge(base, {}); render(); changed(false); $('.ed-more').open = false; status('config.js 기본값으로 바꿨습니다. 저장해야 청첩장에 반영됩니다', true); });
    $('#edExport').addEventListener('click', () => { copyText(JSON.stringify(strip(state), null, 1)); $('.ed-more').open = false; });
    $('#edImportBtn').addEventListener('click', () => { $('#edImport').hidden = false; $('#edImportText').value = ''; $('#edImportText').focus(); $('.ed-more').open = false; });
    $('#edImportCancel').addEventListener('click', () => { $('#edImport').hidden = true; });
    $('#edImportApply').addEventListener('click', () => {
      try { state = O.merge(base, JSON.parse($('#edImportText').value)); $('#edImport').hidden = true; changed(true); status('설정을 불러왔습니다. 확인 후 저장하세요', true); }
      catch (e) { status('붙여넣은 내용이 올바른 설정 형식이 아닙니다.', true); }
    });
    window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  }
  function show() { const f = frame(); if (f && (!f.src || f.src === 'about:blank')) reloadPreview(); }

  return { init, show };
})();
