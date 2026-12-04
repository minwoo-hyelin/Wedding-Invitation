/* =========================================================
   선택 가능한 스타일 옵션 + 설정 합치기 (하객 페이지·편집기 공용)
   ========================================================= */
window.WEDDING_OPTIONS = (function () {
  'use strict';
  const sections = [
    { id: 'greeting', name: '인사말', en: 'We are Getting Married !', ko: '초대합니다' },
    { id: 'parents', name: '부모님 편지', en: 'What Our Parents Say', ko: '부모님의 편지' },
    { id: 'interview', name: '인터뷰', en: 'Interview', ko: '신랑 신부 인터뷰' },
    { id: 'story', name: '만나게 된 이야기', en: 'Our Story', ko: '우리가 만나게 된 이야기' },
    { id: 'gallery', name: '갤러리', en: 'Gallery', ko: '갤러리' },
    { id: 'video', name: '식전 영상', en: 'Our Film', ko: '식전 영상' },
    { id: 'date', name: '예식 일시·D-Day', en: 'Save the Date', ko: '예식 일시' },
    { id: 'location', name: '오시는 길', en: 'Location', ko: '오시는 길' },
    { id: 'rsvp', name: '참석 여부', en: 'R.S.V.P.', ko: '참석 여부 전달' },
    { id: 'guestbook', name: '방명록', en: 'Guest Book', ko: '방명록' },
    { id: 'account', name: '마음 전하실 곳', en: 'With Heart', ko: '마음 전하실 곳' },
    { id: 'wreath', name: '화환', en: 'Flowers', ko: '화환 보내실 곳' },
    { id: 'notice', name: '안내사항', en: 'Notice', ko: '안내사항' },
    { id: 'snaps', name: '하객 스냅', en: 'Guest Snap', ko: '하객 스냅 공유' },
    { id: 'closing', name: '마무리 인사', en: 'Thank You', ko: '감사합니다' }
  ];

  const presets = [
    { id: 'burgundy', name: '버건디 클래식', main: '#48161d', sub: '#e0ddd4', gold: '#B99A6A', char: '#34332F', heart: '#cec6bf' },
    { id: 'forest', name: '포레스트 그린', main: '#23392d', sub: '#e2e0d5', gold: '#b29a68', char: '#2f332f', heart: '#f7f6f0' },
    { id: 'navy', name: '미드나잇 네이비', main: '#1d2a45', sub: '#e1e0db', gold: '#b59e6b', char: '#2e3038', heart: '#f8f7f3' },
    { id: 'rose', name: '더스티 로즈', main: '#7f4450', sub: '#ebe2de', gold: '#b8956f', char: '#3b3335', heart: '#fbf8f6' },
    { id: 'mono', name: '차콜 모노', main: '#33322e', sub: '#e3e1dc', gold: '#a8916d', char: '#2a2926', heart: '#faf9f6' }
  ];

  const fonts = {
    en: [
      { id: 'zenserif', name: '젠 세리프 (ZEN SERIF)', css: "'ZEN SERIF', 'Nanum Myeongjo', serif", g: '' },
      { id: 'tagesschrift', name: 'Tagesschrift (기본)', css: "'Tagesschrift', 'Courier Prime', serif", g: '' },
      { id: 'courier', name: 'Courier Prime (타자기, 기본)', css: "'Courier Prime', 'Courier New', monospace", g: 'Courier+Prime:wght@400;700' },
      { id: 'romantice', name: 'ROMANTICE (폰트 파일 필요, 없으면 Pinyon Script)', css: "'Romantice', 'Pinyon Script', cursive", g: 'Pinyon+Script' },
      { id: 'pinyon', name: 'Pinyon Script', css: "'Pinyon Script', cursive", g: 'Pinyon+Script' },
      { id: 'greatvibes', name: 'Great Vibes', css: "'Great Vibes', cursive", g: 'Great+Vibes' },
      { id: 'parisienne', name: 'Parisienne', css: "'Parisienne', cursive", g: 'Parisienne' },
      { id: 'cormorant', name: 'Cormorant Garamond (클래식 세리프)', css: "'Cormorant Garamond', serif", g: 'Cormorant+Garamond:ital,wght@0,500;1,500' }
    ],
    ko: [
      { id: 'zenserif', name: '젠 세리프 (ZEN SERIF)', css: "'ZEN SERIF', 'Nanum Myeongjo', serif", g: '' },
      { id: 'pretendard', name: '프리텐다드 (기본)', css: "'Pretendard', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif", g: '' },
      { id: 'nanummyeongjo', name: '나눔명조', css: "'Nanum Myeongjo', serif", g: 'Nanum+Myeongjo:wght@400;700;800' },
      { id: 'gowunbatang', name: '고운바탕', css: "'Gowun Batang', serif", g: 'Gowun+Batang:wght@400;700' },
      { id: 'notoserif', name: 'Noto Serif KR', css: "'Noto Serif KR', serif", g: 'Noto+Serif+KR:wght@400;700' },
      { id: 'gowundodum', name: '고운돋움', css: "'Gowun Dodum', sans-serif", g: 'Gowun+Dodum' },
      { id: 'nanumgothic', name: '나눔고딕', css: "'Nanum Gothic', sans-serif", g: 'Nanum+Gothic:wght@400;700' }
    ],
    type: [
      { id: 'zenserif', name: '젠 세리프 (ZEN SERIF)', css: "'ZEN SERIF', 'Nanum Myeongjo', serif", g: '' },
      { id: 'tagesschrift', name: 'Tagesschrift', css: "'Tagesschrift', 'Courier Prime', serif", g: '' },
      { id: 'courier', name: 'Courier Prime (타자기)', css: "'Courier Prime', 'Courier New', monospace", g: 'Courier+Prime:wght@400;700' },
      { id: 'specialelite', name: 'Special Elite (빈티지 타자기)', css: "'Special Elite', 'Courier New', monospace", g: 'Special+Elite' },
      { id: 'cormorant', name: 'Cormorant Garamond', css: "'Cormorant Garamond', serif", g: 'Cormorant+Garamond:ital,wght@0,500;1,500' },
      { id: 'nanummyeongjo', name: '나눔명조', css: "'Nanum Myeongjo', serif", g: 'Nanum+Myeongjo:wght@400;700;800' }
    ]
  };

  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  /* 기본값(config.js) 위에 저장된 설정을 덮어씀. 배열은 통째로 교체, backend 는 항상 config.js 값 사용 */
  function merge(base, over) {
    const out = Array.isArray(base) ? base.slice() : { ...base };
    if (!isObj(over)) return out;
    for (const k of Object.keys(over)) {
      if (k === 'backend') continue;
      out[k] = isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : over[k];
    }
    return out;
  }
  const clone = v => JSON.parse(JSON.stringify(v));
  const pick = (list, id) => list.find(x => x.id === id) || list[0];

  /* 색상·글꼴을 페이지에 적용 */
  function applyStyle(W, doc) {
    doc = doc || document;
    const st = W.style || {}, c = st.colors || {}, f = st.fonts || {}, r = doc.documentElement.style;
    const set = (k, v) => { if (/^#[0-9a-f]{3,8}$/i.test(String(v || ''))) r.setProperty(k, v); };
    set('--main', c.main); set('--sub', c.sub); set('--gold', c.gold); set('--char', c.char); set('--ivory', c.heart);
    const en = pick(fonts.en, f.en), ko = pick(fonts.ko, f.ko), ty = pick(fonts.type, f.type);
    r.setProperty('--en', en.css); r.setProperty('--ko', ko.css); r.setProperty('--type', ty.css);
    const fam = [...new Set([en.g, ko.g, ty.g])].filter(Boolean).map(g => 'family=' + g).join('&');
    let link = doc.getElementById('font-dyn');
    if (!link) { link = doc.createElement('link'); link.id = 'font-dyn'; link.rel = 'stylesheet'; doc.head.appendChild(link); }
    const href = fam ? `https://fonts.googleapis.com/css2?${fam}&display=swap` : '';
    if (href && link.href !== href) link.href = href; else if (!href) link.removeAttribute('href');
    // 위치·크기 조정 (관리자 편집기의 슬라이더)
    const L = st.layout || {}, num = v => typeof v === 'number' && isFinite(v);
    [['--hero-top-y', L.heroTopY, '%'], ['--hero-bot-y', L.heroBottomY, '%'], ['--hero-photo-y', L.heroPhotoY, '%'], ['--hero-photo-h', L.heroPhotoH, '%'],
     ['--hero-photo-x', L.heroPhotoX, '%'], ['--hero-photo-yy', L.heroPhotoFocusY, '%'], ['--hero-photo-zoom', L.heroPhotoZoom, ''], ['--hero-info-gap', L.heroInfoGap, 'px']]
      .forEach(([k, v, u]) => { if (num(v)) r.setProperty(k, v + u); else r.removeProperty(k); });
    const meta = doc.querySelector('meta[name=theme-color]'); if (meta && c.main) meta.content = c.main;
  }

  return { sections, presets, fonts, merge, clone, applyStyle };
})();
