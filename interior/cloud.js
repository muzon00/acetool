/* ☁️ 인테리어 견적 — PC · 태블릿 연동 (Firebase, 매출현황 · 근무표와 같은 프로젝트)
   int_db/meta  : 버전 · 조각 수 · 올린 시각 (다른 기기는 이 문서가 바뀌면 받음)
   int_db/bm_N  : 상품 목록 · 같이 산 상품 · 구성 · 재고 · 전산 바코드 전체를 JSON 글자로 25만 자씩 나눔 (문서 하나 1MB 제한)
   int_cfg/pkg  : 욕실 PKG 목록 · 추가 시공비 · 공급자 정보
   int_cfg/setmap : 욕실 세트 · 패키지 구성 ↔ 전산 상품 연결
   int_cfg/hide : 견적에서 뺄 상품코드 (관리자만 씀) — 상품 목록을 다시 올려도 계속 빠짐
   int_cfg/pnote : 상품 특이사항 { items: [{ k: 상품코드 · 낱말, t: 주의 문구 }] } (관리자만 씀, tools.js)
   int_cfg/contract : 📝 계약서 · AS 접수 문구 (계약서 엑셀에서 읽은 것, JSON 글자 j) — 관리자만 씀 (contract.html)
   int_contract/{id} : 고객이 서명한 계약서 (이름 · 주소 · 연락처 · 서명 그림 · 체크 시각 · 보관 기한 keepTo) — 관리자 · 근무표 관리자만
   int_as/{id}   : A/S 접수 (점포 · 고객 · 사유 · 내용 · 사진 최대 3장 · 처리 상태 st · 조치 fix) — 관리자 · 근무표 관리자만
   (contract.html 은 window.INT_LIGHT = 1 로 불러서 상품 목록은 받지 않고 int_cfg/contract 만 받음)
   읽기: 등록된 계정(관리자 · 근무표 관리자)으로 로그인한 기기 / 상품 목록 쓰기: 관리자만 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, writeBatch, onSnapshot, serverTimestamp, runTransaction, collection, query, where, orderBy, limit, getDocs, updateDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const app = initializeApp({ apiKey: 'AIzaSyCIL_n5H8sYTEWb4jhISM5yS_6y_ci5Rnk', authDomain: 'acetool-923f6.firebaseapp.com', projectId: 'acetool-923f6', storageBucket: 'acetool-923f6.firebasestorage.app', messagingSenderId: '961124023870', appId: '1:961124023870:web:8753a14fa706f34255db6f' }, 'int');
const auth = getAuth(app), fs = getFirestore(app);
const C = { user: null, role: null, meta: null, pendingVer: 0, pkgAt: 0 };
window.CLOUD = C;
const emit = (n, d) => window.dispatchEvent(new CustomEvent(n, { detail: d }));
const say = m => { if (typeof window.toast === 'function') window.toast(m); };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
C.canRead = () => !!(C.user && C.role);
C.canWrite = () => C.role === 'admin';
C.logout = () => signOut(auth);
C.canStaff = () => C.role === 'admin' || C.role === 'sch_admin';
/* 🛁 상담 결과 → 매출현황 월 전망 (int_consult/{page_id}): 날짜 · 종류 · 금액 · 결과 · 제목만 — 고객 이름 · 연락처 · 주소는 보내지 않음 */
C.logConsult = r => setDoc(doc(fs, 'int_consult', String(r.id).replace(/[^\w-]/g, '').slice(0, 60)), {
  d: Number(r.d) || 0, kind: r.kind === 'pkg' ? 'pkg' : 'item', total: Math.max(0, Math.round(Number(r.total) || 0)),
  status: ['talk', 'won', 'hold', 'lost'].includes(r.status) ? r.status : 'talk', title: String(r.title || '').slice(0, 60), n: Math.max(0, Number(r.n) || 0),
  at: serverTimestamp(), by: (C.user && C.user.email) || '' });

/* 상품 목록 올리기 (관리자): 목록 전체(바코드 · 재고 포함)를 JSON 글자로 만들어 25만 자씩 int_db/bm_0, bm_1 … 에 나눠 담고, meta에는 버전 · 조각 수만 (v2)
   예전(v1: meta.j + 바코드 조각) 자료도 그대로 읽음 */
const CH = 250000;
C.pushDB = async (DB) => {
  if (!C.canWrite()) throw new Error('상품 목록은 관리자 계정으로 로그인해야 올릴 수 있어요');
  const ver = Date.now(), body = Object.assign({}, DB); delete body.ver;
  const j = JSON.stringify(body), chunks = [];
  for (let i = 0; i < j.length; i += CH) chunks.push(j.slice(i, i + CH));
  if (chunks.length > 99) throw new Error('상품 목록이 너무 커요 (' + Math.round(j.length / 1e6) + 'MB)');
  C.pendingVer = ver;
  const oldN = (C.meta && C.meta.bmN) || 0;
  /* 한 번에 보내는 양(10MB) 제한 때문에 조각은 몇 개씩 나눠 보내고, meta는 맨 마지막에 (다른 기기는 meta가 바뀔 때만 받음) */
  for (let i = 0; i < chunks.length; i += 8) { const b = writeBatch(fs); chunks.slice(i, i + 8).forEach((s, k) => b.set(doc(fs, 'int_db', 'bm_' + (i + k)), { j: s, ver })); await b.commit(); }
  const b = writeBatch(fs);
  for (let i = chunks.length; i < oldN; i++) b.delete(doc(fs, 'int_db', 'bm_' + i));
  b.set(doc(fs, 'int_db', 'meta'), { v: 2, ver, bmN: chunks.length, at: serverTimestamp(), by: (C.user && C.user.email) || '' });
  await b.commit();
  return ver;
};
async function pullDB(m) {
  const parts = await Promise.all(Array.from({ length: m.bmN || 0 }, (_, i) => getDoc(doc(fs, 'int_db', 'bm_' + i))));
  for (const p of parts) if (!p.exists()) throw new Error('상품 목록 일부를 받지 못했어요');
  let body;
  if (m.v === 2) { if (parts.some(p => p.data().ver !== m.ver)) throw new Error('상품 목록이 올라가는 중이에요 — 잠시 뒤 다시 받아요'); body = JSON.parse(parts.map(p => p.data().j).join('')); }
  else { body = JSON.parse(m.j); if (m.bmN) { const bm = {}; for (const p of parts) Object.assign(bm, JSON.parse(p.data().j)); body.bm = bm; } }
  body.ver = m.ver; return body;
}
C.pushPkg = async (cfg) => { if (!C.canRead()) return false; const at = Date.now(); C.pkgAt = at; await setDoc(doc(fs, 'int_cfg', 'pkg'), { j: JSON.stringify(cfg), at, by: (C.user && C.user.email) || '' }); return true; };

/* 세트 구성 ↔ 전산 상품 연결 (int_cfg/setmap): 한 기기에서 🔗 연결하면 모든 기기에 */
C.pushSetmap = async (m) => { if (!C.canRead()) return false; const at = Date.now(); C.setAt = at; await setDoc(doc(fs, 'int_cfg', 'setmap'), { j: JSON.stringify(m), at, by: (C.user && C.user.email) || '' }); return true; };
/* 쇼핑몰 사진 없음 표시 (int_cfg/mallno): 상품코드 → 표시한 시각 */
C.pushMallno = async (m) => { if (!C.canRead()) return false; const at = Date.now(); C.mallAt = at; await setDoc(doc(fs, 'int_cfg', 'mallno'), { j: JSON.stringify(m), at, by: (C.user && C.user.email) || '' }); return true; };
/* ⚠ 상품 특이사항 고치기 (관리자): 지금 서버 값을 읽어 fn(지금 목록) → 새 목록을 저장 (두 기기가 동시에 고쳐도 안 덮임)
   Firestore는 배열 안 배열을 못 담아서 [{k, t}] 처럼 평평하게 */
const pnClean = a => (Array.isArray(a) ? a : []).filter(x => x && typeof x === 'object').map(x => ({ k: String(x.k == null ? '' : x.k).trim().slice(0, 60), t: String(x.t == null ? '' : x.t).trim().slice(0, 300) })).filter(x => x.k && x.t).slice(0, 500);
C.pnoteEdit = async (fn) => {
  if (!C.canWrite()) throw new Error('특이사항은 관리자 계정으로 로그인해야 고칠 수 있어요');
  const r = doc(fs, 'int_cfg', 'pnote');
  return runTransaction(fs, async tx => {
    const s = await tx.get(r), cur = pnClean(s.exists() ? s.data().items : []), items = pnClean(fn(cur.map(x => Object.assign({}, x))));
    tx.set(r, { items, at: Date.now(), by: (C.user && C.user.email) || '' });
    return items;
  });
};
/* 📝 계약서 · 🛠 A/S 접수 (contract.html) — 관리자 · 근무표 관리자만 저장 · 보기. 한 달씩 불러옴 (실시간으로 계속 받지 않음) */
const me = () => (C.user && C.user.email) || '';
const cleanId = id => String(id == null ? '' : id).replace(/[^\w-]/g, '').slice(0, 40);
const rows = s => s.docs.map(d => Object.assign({ id: d.id }, d.data()));
const staffOnly = () => { if (!C.canStaff()) throw new Error('이 계정은 계약서 · AS 권한이 없어요'); };
C.pushContractCfg = async (cfg) => { if (!C.canWrite()) throw new Error('계약서 엑셀은 관리자 계정으로 로그인해야 올릴 수 있어요'); const at = Date.now(); await setDoc(doc(fs, 'int_cfg', 'contract'), { j: JSON.stringify(cfg), at, by: me() }); return at; };
/* 저장: 같은 번호로 두 번 보내도 한 건. 서버가 거절했어도 이미 저장돼 있으면(앞에서 보낸 것이 늦게 성공) 성공으로 봄 */
async function putOnce(col, id, rec) {
  staffOnly(); const r = doc(fs, col, cleanId(id));
  try { await setDoc(r, Object.assign({}, rec, { at: serverTimestamp(), by: me() })); }
  catch (e) { let have = false; try { have = (await getDoc(r)).exists(); } catch (e2) { } if (!have) throw e; }
  return true;
}
const byMonth = async (col, d0, d1) => { staffOnly(); return getDocs(query(collection(fs, col), where('d', '>=', d0), where('d', '<=', d1), orderBy('d', 'desc'))).then(rows); };
C.saveContract = (id, rec) => putOnce('int_contract', id, rec);
C.listContracts = (d0, d1) => byMonth('int_contract', d0, d1);
C.saveAs = (id, rec) => putOnce('int_as', id, rec);
C.listAs = (d0, d1) => byMonth('int_as', d0, d1);
C.listAsOpen = async () => { staffOnly(); return getDocs(query(collection(fs, 'int_as'), where('st', 'in', ['new', 'doing']), limit(300))).then(rows); };
C.updateAs = async (id, o) => { staffOnly(); return updateDoc(doc(fs, 'int_as', cleanId(id)), { st: ['new', 'doing', 'done'].includes(o.st) ? o.st : 'new', fix: String(o.fix == null ? '' : o.fix).slice(0, 2000), fixAt: serverTimestamp(), fixBy: me() }); };
C.delDoc = (col, id) => { if (!C.canWrite()) return Promise.reject(new Error('지우기는 관리자만 할 수 있어요')); if (!['int_contract', 'int_as'].includes(col)) return Promise.reject(new Error('지울 수 없는 자료예요')); return deleteDoc(doc(fs, col, cleanId(id))); };
let unsubs = [];
onAuthStateChanged(auth, async u => {
  unsubs.forEach(f => f()); unsubs = [];
  C.user = u; C.role = null; C.meta = null;
  if (u) { try { const s = await getDoc(doc(fs, 'pos_roles', u.uid)); C.role = s.exists() ? s.data().role : null; } catch (e) { C.role = null; } }
  btn(); emit('cloud-auth', C);
  if (!C.canRead()) return;
  /* 계약서 화면: 상품 목록은 안 받고 계약서 문구만 */
  if (window.INT_LIGHT) { unsubs.push(onSnapshot(doc(fs, 'int_cfg', 'contract'), s => { let v = null; if (s.exists()) { const d = s.data(); try { v = JSON.parse(d.j); if (v) v.at = d.at; } catch (e) { v = null; } } emit('cloud-contract', v); }, () => emit('cloud-contract', null))); return; }
  unsubs.push(onSnapshot(doc(fs, 'int_db', 'meta'), async s => {
    if (!s.exists()) { C.meta = null; btn(); emit('cloud-db', null); return; }
    const m = s.data(); C.meta = m; btn();
    if (m.ver === C.pendingVer || (window.dbVer && window.dbVer() === m.ver)) return;
    try { emit('cloud-db', await pullDB(m)); } catch (e) { say('☁️ 상품 목록을 받지 못했어요: ' + (e.message || e)); }
  }, e => say('☁️ 연동 오류: ' + (/permission/i.test(e.code || '') ? '이 계정은 인테리어 자료를 볼 수 없어요 (Firebase 규칙 확인)' : e.message))));
  unsubs.push(onSnapshot(doc(fs, 'int_cfg', 'hide'), s => { let m = {}; if (s.exists()) { try { m = JSON.parse(s.data().j) || {}; } catch (e) { m = {}; } } try { localStorage.setItem('int.hide', JSON.stringify(m)); } catch (e) { } emit('cloud-hide', m); }, () => { }));
  unsubs.push(onSnapshot(doc(fs, 'int_cfg', 'pnote'), s => { const items = pnClean(s.exists() ? s.data().items : []); try { localStorage.setItem('int.pnote', JSON.stringify({ items })); } catch (e) { } emit('cloud-pnote', { items }); }, () => { }));
  unsubs.push(onSnapshot(doc(fs, 'int_cfg', 'mallno'), s => { if (!s.exists()) return; const d = s.data(); if (d.at === C.mallAt) return; try { emit('cloud-mallno', JSON.parse(d.j)); } catch (e) { } }, () => { }));
  unsubs.push(onSnapshot(doc(fs, 'int_cfg', 'setmap'), s => { if (!s.exists()) return; const d = s.data(); if (d.at === C.setAt) return; try { emit('cloud-setmap', JSON.parse(d.j)); } catch (e) { } }, () => { }));
  unsubs.push(onSnapshot(doc(fs, 'int_cfg', 'pkg'), s => { if (!s.exists()) { emit('cloud-pkg', null); return; } const d = s.data(); if (d.at === C.pkgAt) return; try { emit('cloud-pkg', JSON.parse(d.j)); } catch (e) { } }, () => { }));
});

/* 맨 위 ☁️ 버튼 · 로그인 창 */
function btn() {
  const b = document.getElementById('cloudBtn'); if (!b) return;
  b.textContent = !C.user ? '☁️ 로그인 (기기 연동)' : !C.role ? '☁️ 권한 없는 계정' : '☁️ 연동 중' + (C.meta && C.meta.at && C.meta.at.toDate ? ' · ' + C.meta.at.toDate().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
  b.classList.toggle('on', C.canRead());
}
function openLogin() {
  const box = document.createElement('div'); box.className = 'modal';
  const body = C.user ? '<p>로그인한 계정: <b>' + esc(C.user.email) + '</b> (' + (C.role === 'admin' ? '관리자 — 상품 목록 올리기 가능' : C.role ? '보기 · 견적 쓰기' : '<span style="color:#d71920">권한 없음</span>') + ')</p>' +
      (C.meta ? '<p class="muted">클라우드 상품 목록: ' + esc(C.meta.at && C.meta.at.toDate ? C.meta.at.toDate().toLocaleString('ko-KR') : '') + ' · ' + esc(C.meta.by || '') + '</p>' : '<p class="muted">클라우드에 아직 상품 목록이 없어요. 관리자 계정으로 📥 판매 데이터 + PMS를 올리면 모든 기기에 연동돼요.</p>')
    : '<p class="muted" style="margin-top:0">한 번 로그인하면 이 기기에서 계속 유지돼요. 근무표 관리자 계정으로 로그인하세요.</p><div class="info" style="grid-template-columns:1fr"><div><label>이메일<input type="email" id="clE" autocomplete="username"></label></div><div><label>비밀번호<input type="password" id="clP" autocomplete="current-password"></label></div></div><div id="clM" style="margin-top:8px"></div>';
  box.innerHTML = '<div class="mbox" style="width:min(460px,100%)"><div class="mh"><b>☁️ PC · 태블릿 연동</b><button class="btn sm x" data-cl="x" type="button">닫기 ✕</button></div><div class="mb">' + body + '</div><div class="mf"><span style="margin-left:auto"></span>' +
    (C.user ? '<button class="btn" data-cl="out" type="button">로그아웃</button>' : '<button class="btn pri" data-cl="in" type="button">로그인</button>') + '</div></div>';
  try { const em = localStorage.getItem('int.loginEmail'); if (em && box.querySelector('#clE')) box.querySelector('#clE').value = em; } catch (e) { }
  const go = async () => { const e = box.querySelector('#clE').value.trim(), p = box.querySelector('#clP').value, m = box.querySelector('#clM'); m.textContent = '로그인 중…';
    try { await signInWithEmailAndPassword(auth, e, p); try { localStorage.setItem('int.loginEmail', e); } catch (er) { } box.remove(); say('☁️ 로그인했어요 — 상품 목록을 받는 중'); }
    catch (er) { const c = er.code || ''; m.innerHTML = '<div class="errb">' + (/invalid|wrong|not-found/.test(c) ? '이메일 또는 비밀번호가 틀렸어요' : /too-many/.test(c) ? '시도가 너무 많아요. 잠시 뒤에 해 주세요' : '로그인 실패: ' + esc(er.message)) + '</div>'; } };
  box.addEventListener('click', e => { const b = e.target.closest('[data-cl]'); if (e.target === box || (b && b.dataset.cl === 'x')) box.remove(); else if (b && b.dataset.cl === 'in') go(); else if (b && b.dataset.cl === 'out') { signOut(auth); box.remove(); say('로그아웃했어요 (이 기기의 자료는 남아 있어요)'); } });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'clP') go(); });
  document.body.appendChild(box); const f = box.querySelector('#clE'); if (f) (f.value ? box.querySelector('#clP') : f).focus();
}
document.addEventListener('click', e => { if (e.target.closest('#cloudBtn')) openLogin(); });
btn();
