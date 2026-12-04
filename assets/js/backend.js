/* =========================================================
   데이터 연동: Firebase(Firestore·로그인) + 구글 드라이브(Apps Script)
   firebase.apiKey가 비어 있거나 연결에 실패하면 '미리보기 모드'
   (이 브라우저의 localStorage에만 저장)로 동작합니다.
   ========================================================= */
(function () {
  'use strict';
  const C = window.WEDDING.backend;
  const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const LS = 'wedding-preview-v2';
  const blank = () => ({ rsvp: [], guestbook: [], snaps: [], config: [] });
  let mem;
  try { mem = Object.assign(blank(), JSON.parse(localStorage.getItem(LS)) || {}); } catch (e) { mem = blank(); }
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(mem)); } catch (e) { /* 저장 불가 브라우저 */ } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const B = { mode: 'preview' };

  const afterLoad = () => new Promise(r => {
    const go = () => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 300));
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  });
  B.ready = (async () => {
    if (!C.firebase || !C.firebase.apiKey) return;
    await afterLoad();   // 첫 화면(오프닝)이 먼저 뜨도록 라이브러리는 나중에
    try {
      const app = await import(FB + 'firebase-app.js');
      B.fs = await import(FB + 'firebase-firestore.js');
      B.app = app.initializeApp(C.firebase);
      B.db = B.fs.getFirestore(B.app);
      B.mode = 'firebase';
    } catch (e) { console.warn('[wedding] Firebase 연결 실패 → 미리보기 모드', e); }
  })();

  const toMs = v => (v && v.toMillis ? v.toMillis() : (typeof v === 'number' ? v : 0));

  /* 새 문서 추가 (자동 ID) */
  B.add = async (col, data) => {
    await B.ready;
    if (B.mode === 'firebase') {
      const { addDoc, collection, serverTimestamp } = B.fs;
      await addDoc(collection(B.db, col), { ...data, createdAt: serverTimestamp() });
      return;
    }
    mem[col].push({ ...data, id: rid(), createdAt: Date.now() }); save(); await sleep(250);
  };

  /* 지정 ID로 '처음 한 번만' 저장 — 이미 있으면 'duplicate' 오류 */
  B.createOnce = async (col, id, data) => {
    await B.ready;
    if (B.mode === 'firebase') {
      const { setDoc, doc, serverTimestamp } = B.fs;
      try { await setDoc(doc(B.db, col, id), { ...data, createdAt: serverTimestamp() }); }
      catch (e) { if (e && e.code === 'permission-denied') throw new Error('duplicate'); throw e; }
      return;
    }
    if (mem[col].some(x => x.id === id)) throw new Error('duplicate');
    mem[col].push({ ...data, id, createdAt: Date.now() }); save(); await sleep(250);
  };

  B.list = async (col, max = 1000) => {
    await B.ready;
    if (B.mode === 'firebase') {
      const { getDocs, query, collection, orderBy, limit } = B.fs;
      const snap = await getDocs(query(collection(B.db, col), orderBy('createdAt', 'desc'), limit(max)));
      return snap.docs.map(d => { const v = d.data(); return { ...v, id: d.id, createdAt: toMs(v.createdAt) }; });
    }
    return [...mem[col]].sort((a, b) => b.createdAt - a.createdAt).slice(0, max);
  };

  B.remove = async (col, id) => {
    await B.ready;
    if (B.mode === 'firebase') { const { deleteDoc, doc } = B.fs; await deleteDoc(doc(B.db, col, id)); return; }
    mem[col] = mem[col].filter(x => x.id !== id); save();
  };

  /* 설정 문서 (관리자 목록) */
  B.getConfig = async id => {
    await B.ready;
    if (B.mode === 'firebase') {
      const { getDoc, doc } = B.fs; const s = await getDoc(doc(B.db, 'config', id));
      return s.exists() ? s.data() : null;
    }
    const f = mem.config.find(x => x.id === id); return f ? f.data : null;
  };
  B.setConfig = async (id, data) => {
    await B.ready;
    if (B.mode === 'firebase') { const { setDoc, doc } = B.fs; await setDoc(doc(B.db, 'config', id), data); return; }
    mem.config = mem.config.filter(x => x.id !== id).concat({ id, data }); save();
  };

  /* 중복 확인용 ID: 성함+연락처를 SHA-256으로 변환 (원문은 ID에 남지 않음) */
  B.hashId = async text => {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
    } catch (e) { // 아주 오래된 브라우저 대비
      let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) | 0; return 'h' + (h >>> 0).toString(16);
    }
  };

  /* 사진 업로드: 긴 변 2400px JPEG로 줄인 뒤 구글 드라이브로 전송 */
  async function shrink(file) {
    try {
      const bmp = await createImageBitmap(file);
      const s = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      return await new Promise(r => cv.toBlob(b => r(b || file), 'image/jpeg', 0.86));
    } catch (e) { return file; }
  }
  const toB64 = blob => new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(',')[1]);
    fr.onerror = rej; fr.readAsDataURL(blob);
  });

  B.canUpload = () => !!C.driveUploadUrl || B.mode === 'preview';
  B.upload = async (file, uploader) => {
    await B.ready;
    const name = (file.name || 'photo').replace(/\.[^.]+$/, '').slice(0, 40) + '.jpg';
    if (!C.driveUploadUrl) { await sleep(300); await B.add('snaps', { uploader, name, fileId: 'preview', url: '' }); return { preview: true }; }
    const blob = await shrink(file);
    const r = await fetch(C.driveUploadUrl, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ name, mimeType: blob.type || 'image/jpeg', data: await toB64(blob), uploader })
    });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'upload failed');
    try { await B.add('snaps', { uploader, name, fileId: String(j.id), url: String(j.url || '') }); } catch (e) { /* 기록 실패해도 사진은 드라이브에 저장됨 */ }
    return { preview: false };
  };

  /* 관리자 로그인 (구글 계정) */
  async function authMod() {
    if (!B.au) { B.au = await import(FB + 'firebase-auth.js'); B.auth = B.au.getAuth(B.app); }
    return B.au;
  }
  B.onAuth = async cb => {
    await B.ready;
    if (B.mode !== 'firebase') { cb(null); return; }
    const au = await authMod(); au.onAuthStateChanged(B.auth, cb);
  };
  B.signIn = async () => {
    await B.ready;
    if (B.mode !== 'firebase') return { email: 'preview@local', preview: true };
    const au = await authMod();
    const p = new au.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { return (await au.signInWithPopup(B.auth, p)).user; }
    catch (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) { await au.signInWithRedirect(B.auth, p); return null; }
      throw e;
    }
  };
  B.signOut = async () => { if (B.mode === 'firebase') { const au = await authMod(); await au.signOut(B.auth); } };

  window.WeddingBackend = B;
})();
