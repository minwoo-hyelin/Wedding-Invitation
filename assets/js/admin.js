/* =========================================================
   관리자 페이지 — 로그인한 관리자만 참석 명단·연락처·방명록·스냅을 봅니다.
   실제 보호는 firebase/firestore.rules 의 데이터베이스 규칙이 담당합니다.
   ========================================================= */
{
  'use strict';
  const W = window.WEDDING, B = window.WeddingBackend;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SIDE = { groom: '신랑측', bride: '신부측' }, ATT = { yes: '참석', no: '불참', maybe: '미정' };
  const phoneFmt = d => { d = String(d || ''); return d.length === 11 ? `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}` : d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : d; };
  const dt = ms => { if (!ms) return ''; const k = new Date(ms + 9 * 36e5); const p = n => String(n).padStart(2, '0'); return `${k.getUTCFullYear()}.${p(k.getUTCMonth() + 1)}.${p(k.getUTCDate())} ${p(k.getUTCHours())}:${p(k.getUTCMinutes())}`; };
  let toastT;
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); };
  const show = id => ['#loginView', '#dash', '#deniedView'].forEach(s => { $(s).hidden = s !== id; });

  $('#admTitle').textContent = `${W.groom.name} ♥ ${W.bride.name} 관리자`;
  let me = null, data = { rsvp: [], guestbook: [], snaps: [] }, admins = [];

  /* ---------- 로그인 · 권한 확인 ---------- */
  async function enter(user) {
    me = user;
    try {
      const cfg = await B.getConfig('admins');
      admins = cfg && Array.isArray(cfg.emails) ? cfg.emails : [];
      if (B.mode === 'preview' && !admins.length) { admins = ['preview@local']; await B.setConfig('admins', { emails: admins }); }
      if (B.mode === 'firebase' && !admins.includes(user.email)) throw new Error('denied');
    } catch (e) {
      $('#deniedText').textContent = `${user.email} 계정은 관리자로 등록되어 있지 않습니다. 처음 설정이라면 안내서의 'Firestore에 관리자 등록' 단계를 확인해 주세요.`;
      show('#deniedView'); return;
    }
    $('#admUser').textContent = B.mode === 'preview' ? '미리보기 계정' : `${user.email} 로그인 중`;
    show('#dash'); await load();
    if (window.WeddingEditor) window.WeddingEditor.init();
  }
  B.ready.then(() => {
    if (B.mode === 'preview') {
      $('#previewBanner').hidden = false;
      $('#loginBtn').textContent = '미리보기로 들어가기';
      show('#loginView');
    } else {
      B.onAuth(u => { if (u) enter(u); else { me = null; show('#loginView'); } });
    }
  });
  $('#loginBtn').addEventListener('click', async () => {
    $('#loginErr').textContent = '';
    try { const u = await B.signIn(); if (u && B.mode === 'preview') enter(u); }
    catch (e) { $('#loginErr').textContent = e && e.code === 'auth/unauthorized-domain' ? '이 주소가 Firebase 승인 도메인에 등록되지 않았습니다. 안내서의 로그인 설정 단계를 확인해 주세요.' : '로그인하지 못했습니다. 다시 시도해 주세요.'; }
  });
  const out = async () => { await B.signOut(); me = null; show('#loginView'); };
  $('#logout').addEventListener('click', out);
  $('#deniedOut').addEventListener('click', out);

  /* ---------- 데이터 불러오기 ---------- */
  async function load() {
    $('#updated').textContent = '불러오는 중…';
    try {
      const [rsvp, guestbook, snaps] = await Promise.all([B.list('rsvp'), B.list('guestbook'), B.list('snaps')]);
      data = { rsvp, guestbook, snaps };
      renderSummary(); renderList(); renderGb(); renderSnaps(); renderAccess();
      $('#updated').textContent = `마지막 업데이트 ${dt(Date.now())}`;
    } catch (e) {
      $('#updated').textContent = '데이터를 불러오지 못했습니다. 권한 또는 네트워크를 확인해 주세요.';
    }
  }
  $('#reload').addEventListener('click', load);

  /* ---------- 탭 ---------- */
  $$('.tabs [role=tab]').forEach(t => t.addEventListener('click', () => {
    $$('.tabs [role=tab]').forEach(x => x.setAttribute('aria-selected', String(x === t)));
    $$('.panel').forEach(p => { p.hidden = p.dataset.panel !== t.dataset.tab; });
    $('.adm').classList.toggle('wide', t.dataset.tab === 'edit');
    if (t.dataset.tab === 'edit' && window.WeddingEditor) window.WeddingEditor.show();
  }));

  /* ---------- 현황 ---------- */
  function stats(rows) {
    const s = { n: rows.length, yes: 0, no: 0, maybe: 0, comp: 0, meals: 0, mPeople: 0, mMeals: 0 };
    rows.forEach(r => {
      if (s[r.attend] !== undefined) s[r.attend]++;
      if (r.attend === 'yes') { s.comp += +r.companions || 0; s.meals += +r.meals || 0; }
      if (r.attend === 'maybe') { s.mPeople += 1 + (+r.companions || 0); s.mMeals += +r.meals || 0; }
    });
    s.people = s.yes + s.comp; return s;
  }
  function renderSummary() {
    const all = stats(data.rsvp), g = stats(data.rsvp.filter(r => r.side === 'groom')), b = stats(data.rsvp.filter(r => r.side === 'bride'));
    $('#kpis').innerHTML = [
      ['참석 예정 인원', all.people + '명', `본인 ${all.yes} + 동반 ${all.comp}`],
      ['식사 예정 인원', all.meals + '명', '참석 응답 기준'],
      ['응답 수', all.n + '건', `참석 ${all.yes} · 불참 ${all.no} · 미정 ${all.maybe}`],
      ['미정 예상 인원', all.mPeople + '명', `식사 ${all.mMeals}명 예상`]
    ].map(([l, v, s]) => `<div class="kpi"><span>${l}</span><b>${v}</b><small>${s}</small></div>`).join('');
    const rows = [['응답 수', 'n', '건'], ['참석', 'yes', '건'], ['불참', 'no', '건'], ['미정', 'maybe', '건'], ['참석 인원 (본인+동반)', 'people', '명'],
      ['└ 동반 인원', 'comp', '명'], ['식사 예정 인원', 'meals', '명'], ['미정 예상 인원', 'mPeople', '명'], ['미정 식사 예상', 'mMeals', '명']];
    $('#sumTable').innerHTML = `<thead><tr><th>구분</th><th class="n">전체</th><th class="n">신랑측</th><th class="n">신부측</th></tr></thead><tbody>${
      rows.map(([l, k, u]) => `<tr><td>${l}</td><td class="n">${all[k]}${u}</td><td class="n">${g[k]}${u}</td><td class="n">${b[k]}${u}</td></tr>`).join('')}</tbody>`;
  }

  /* ---------- 명단 ---------- */
  function filtered() {
    const side = $('#fSide').value, type = $('#fType').value, q = $('#fQ').value.trim().replace(/-/g, '');
    return data.rsvp.filter(r => (!side || r.side === side)
      && (!type || (type === 'meal' ? r.attend === 'yes' && +r.meals > 0 : r.attend === type))
      && (!q || String(r.name).includes(q) || String(r.phone).includes(q)));
  }
  const L = ['측', '성함', '연락처', '참석', '동반', '식사', '전달사항', '응답일시', ''];
  function renderList() {
    const rows = filtered(), s = stats(rows);
    $('#listCount').textContent = `${rows.length}건 · 참석 인원 ${s.people}명 · 식사 ${s.meals}명`;
    $('#listTable').innerHTML = `<thead><tr>${L.map((h, i) => `<th class="${i === 4 || i === 5 ? 'n' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${
      rows.map(r => `<tr>
        <td data-l="측" class="nw">${SIDE[r.side] || ''}</td><td data-l="성함" class="nw"><b>${esc(r.name)}</b></td>
        <td data-l="연락처" class="nw"><a href="tel:${esc(r.phone)}">${esc(phoneFmt(r.phone))}</a></td>
        <td data-l="참석"><span class="tag ${esc(r.attend)}">${ATT[r.attend] || ''}</span></td>
        <td data-l="동반" class="n">${+r.companions || 0}명</td><td data-l="식사" class="n">${+r.meals || 0}명</td>
        <td data-l="전달사항" class="msg">${esc(r.message)}</td><td data-l="응답일시" class="nw">${dt(r.createdAt)}</td>
        <td data-l=""><button class="del" type="button" data-col="rsvp" data-id="${esc(r.id)}">삭제</button></td></tr>`).join('')
      || `<tr><td colspan="9" class="small">해당하는 응답이 없습니다.</td></tr>`}</tbody>`;
  }
  ['#fSide', '#fType'].forEach(s => $(s).addEventListener('change', renderList));
  $('#fQ').addEventListener('input', renderList);
  const table = () => [L.slice(0, 8)].concat(filtered().map(r => [SIDE[r.side], r.name, phoneFmt(r.phone), ATT[r.attend], r.companions, r.meals, r.message || '', dt(r.createdAt)]));
  $('#csvBtn').addEventListener('click', () => {
    const csv = '﻿' + table().map(row => row.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `참석명단_${dt(Date.now()).slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('CSV 파일을 내려받았습니다');
  });
  $('#copyBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(table().map(r => r.map(v => String(v ?? '').replace(/\s+/g, ' ')).join('\t')).join('\n')); toast('표를 복사했습니다. 엑셀에 붙여넣으세요'); }
    catch (e) { toast('복사하지 못했습니다'); }
  });

  /* ---------- 방명록 · 스냅 ---------- */
  function renderGb() {
    $('#gbCount').textContent = `방명록 ${data.guestbook.length}건`;
    $('#admGb').innerHTML = data.guestbook.map(g => `<article class="gb-item"><header><b>${esc(g.name)}</b><span>${dt(g.createdAt)} <button class="del" type="button" data-col="guestbook" data-id="${esc(g.id)}">삭제</button></span></header><p>${esc(g.message)}</p></article>`).join('')
      || '<p class="small">아직 방명록이 없습니다.</p>';
  }
  function renderSnaps() {
    $('#snapCount').textContent = `하객 스냅 ${data.snaps.length}장 (원본은 구글 드라이브 폴더에 저장됩니다)`;
    $('#driveBtn').innerHTML = W.backend.driveFolderUrl ? `<a class="btn sm solid" href="${esc(W.backend.driveFolderUrl)}" target="_blank" rel="noopener">드라이브 폴더 열기</a>` : '';
    $('#snapTable').innerHTML = `<thead><tr><th>보낸 분</th><th>파일</th><th>일시</th><th></th></tr></thead><tbody>${
      data.snaps.map(s => `<tr><td data-l="보낸 분"><b>${esc(s.uploader)}</b></td>
        <td data-l="파일">${/^https:\/\//.test(s.url || '') ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>` : esc(s.name)}</td>
        <td data-l="일시" class="nw">${dt(s.createdAt)}</td><td data-l=""><button class="del" type="button" data-col="snaps" data-id="${esc(s.id)}">기록 삭제</button></td></tr>`).join('')
      || '<tr><td colspan="4" class="small">아직 올라온 사진이 없습니다.</td></tr>'}</tbody>`;
  }

  /* 삭제: 한 번 누르면 확인 상태, 3초 안에 한 번 더 누르면 삭제 */
  document.addEventListener('click', async e => {
    const b = e.target.closest('.del[data-id]'); if (!b) return;
    if (!b.classList.contains('armed')) {
      b.classList.add('armed'); const t = b.textContent; b.textContent = '한 번 더 누르면 삭제';
      setTimeout(() => { if (b.isConnected) { b.classList.remove('armed'); b.textContent = t; } }, 3000); return;
    }
    b.disabled = true;
    try { await B.remove(b.dataset.col, b.dataset.id); data[b.dataset.col] = data[b.dataset.col].filter(x => x.id !== b.dataset.id); renderSummary(); renderList(); renderGb(); renderSnaps(); toast('삭제했습니다'); }
    catch (ex) { b.disabled = false; toast('삭제하지 못했습니다'); }
  });

  /* ---------- 접근 권한 ---------- */
  function renderAccess() {
    $('#emails').innerHTML = admins.map(m => `<li><span>${esc(m)}${me && m === me.email ? ' (나)' : ''}</span>${me && m === me.email ? '' : `<button class="del" type="button" data-rm="${esc(m)}">권한 삭제</button>`}</li>`).join('');
  }
  async function saveAdmins(next) {
    $('#accErr').textContent = '';
    try { await B.setConfig('admins', { emails: next }); admins = next; renderAccess(); toast('저장했습니다'); }
    catch (e) { $('#accErr').textContent = '저장하지 못했습니다. 다시 시도해 주세요.'; }
  }
  $('#emails').addEventListener('click', e => {
    const b = e.target.closest('[data-rm]'); if (!b) return;
    if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = '한 번 더 누르면 삭제'; return; }
    saveAdmins(admins.filter(m => m !== b.dataset.rm));
  });
  $('#addForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#addEmail').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { $('#accErr').textContent = '이메일 주소를 확인해 주세요.'; return; }
    if (admins.includes(v)) { $('#accErr').textContent = '이미 등록된 계정입니다.'; return; }
    if (admins.length >= 10) { $('#accErr').textContent = '관리자는 10명까지 등록할 수 있습니다.'; return; }
    $('#addEmail').value = ''; saveAdmins(admins.concat(v));
  });
}
