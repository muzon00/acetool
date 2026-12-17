/* 📂 견적 여러 건 저장 · 불러오기 + 상담 결과 (상품 견적 · 전체 인테리어 공통)
   - 이 기기 localStorage 'int.quotes.<page>' 에 최근 견적 보관 (30일 지나면 자동 삭제 — 고객 이름 · 연락처가 태블릿에 오래 남지 않게)
   - 상담 결과(상담 중 · 계약 · 보류 · 안 함)는 로그인돼 있으면 매출현황으로 보냄: int_consult/{page_id}
     보내는 것: 날짜 · 종류 · 금액 · 결과 · 제목(패키지 이름 등). 고객 이름 · 연락처 · 주소는 보내지 않음
   쓰는 법: QUOTES.init({ page, label, host, get, set, fresh, sum, setDate, showTitle })
     showTitle(q): 목록 화면에 보이는 제목만 바꿈 (원가 · 마진 숨김일 때 업체 이름 가리기) — 저장되는 제목 sum.title은 그대로 */
(function () {
  'use strict';
  const DAY = 864e5, KEEP = 30;
  const ST = { talk: ['💬', '상담 중'], won: ['✅', '계약'], hold: ['⏸', '보류'], lost: ['❌', '안 함'] };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const won = n => Math.round(n || 0).toLocaleString('ko-KR') + '원';
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const clone = o => JSON.parse(JSON.stringify(o));
  const toast = m => { if (typeof window.toast === 'function') window.toast(m); };
  let cfg = null, KEY = '', AT = 0;
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const write = L => { try { localStorage.setItem(KEY, JSON.stringify(L)); return true; } catch (e) { toast('⚠️ 저장 공간이 모자라요 — 오래된 견적을 지워 주세요'); return false; } };
  const isEmpty = s => !s.n && !s.name && !s.tel;

  /* 30일 지난 견적은 지움 */
  function purge() {
    const L = read(), keep = L.filter(q => Date.now() - (q.upd || q.at || 0) < KEEP * DAY);
    if (keep.length !== L.length) { write(keep); toast('🧹 30일 지난 견적 ' + (L.length - keep.length) + '건을 지웠어요'); }
    return keep;
  }
  /* 매출현황으로 상담 결과 보내기 (로그인 안 돼 있으면 다음에 보냄) */
  function cloudRec(q) {
    const s = q.sum || {};
    return { id: cfg.page + '_' + q.id, d: Number(String(s.date || today()).replace(/-/g, '')) || 0, kind: cfg.page, total: Math.round(s.total || 0), status: q.status || 'talk', title: String(s.title || '').slice(0, 60), n: s.n || 0 };
  }
  let FL = false;
  async function flush() {
    const C = window.CLOUD; if (!C || !C.logConsult || !C.canRead || !C.canRead()) return;
    if (FL) return;   /* 이미 보내는 중 — 아래에서 건마다 새로 읽으니 그 사이 저장한 견적도 이어서 올라감 */
    FL = true; const skip = new Set(); let q;
    try {
      while ((q = read().find(x => !x.sync && !skip.has(x.id)))) {
        const id = q.id, rec = cloudRec(q), sent = JSON.stringify(rec);
        try { await C.logConsult(rec); } catch (e) { break; }
        /* 보내는 동안 목록이 바뀌었을 수 있어 새로 읽어서, 내용이 그대로인 건에만 표시 (지운 견적이 되살아나거나 고친 내용이 되돌아가지 않게) */
        const L = read(), n = L.find(x => x.id === id);
        if (n && JSON.stringify(cloudRec(n)) === sent) { n.sync = true; if (!write(L)) skip.add(id); }
      }
    } finally { FL = false; }
  }
  window.addEventListener('cloud-auth', () => setTimeout(flush, 1500));

  let FAIL = false;   /* 방금 저장을 못 했는지 (저장 공간) — 못 했으면 화면의 견적을 비우거나 바꾸지 않음 */
  function upsert(state, extra) {
    FAIL = false;
    const s = cfg.sum(state); if (isEmpty(s) && !(extra && extra.force)) return null;
    if (!state.qid) state.qid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const L = read(); let q = L.find(x => x.id === state.qid);
    if (!q) { q = { id: state.qid, at: Date.now(), status: 'talk' }; L.unshift(q); }
    const before = JSON.stringify(cloudRec(q));
    Object.assign(q, { upd: Date.now(), sum: s, state: clone(state) }, extra && extra.status ? { status: extra.status } : {});
    if (JSON.stringify(cloudRec(q)) !== before) q.sync = false;   /* 매출현황에 보내는 값(날짜 · 금액 · 결과 · 제목)이 바뀔 때만 다시 보냄 */
    FAIL = !write(L); if (FAIL) return null;   /* 개수 제한 없음(30일 지나면 지움) · 못 저장하면 write가 알려 줌 */
    if (!q.sync) flush();
    return q;
  }
  const saveNow = quiet => { const st = cfg.get(), q = upsert(st); if (q) { cfg.set(st, true); if (!quiet) toast('💾 견적을 저장했어요 (' + (q.sum.name || '고객명 없음') + ')'); } else if (!quiet && !FAIL) toast('저장할 내용이 없어요'); bar(); return q; };
  function newQuote() {
    saveNow(true); if (FAIL) return;
    cfg.set(cfg.fresh()); bar(); toast('＋ 새 견적 (오늘 날짜)');
  }
  function openQ(id) {
    const other = cfg.get().qid !== id; if (other) { saveNow(true); if (FAIL) return; }
    const q = read().find(x => x.id === id); if (!q) return;
    const shot = other && window.SHOT && SHOT.get(); if (shot) SHOT.clear();   /* 다른 견적이면 앞 고객의 시공 사진을 뺌 */
    cfg.set(clone(q.state)); bar(); toast('📂 ' + (q.sum.name || '고객명 없음') + ' 견적을 열었어요' + (shot ? ' · 앞 고객 사진은 뺐어요' : ''));
  }
  function setStatus(id, s) {
    const L = read(), q = L.find(x => x.id === id); if (!q) return;
    q.status = s; q.upd = Date.now(); q.sync = false; write(L); flush(); bar();
  }
  function del(id) { write(read().filter(x => x.id !== id)); const cur = cfg.get(); if (cur.qid === id) { delete cur.qid; cfg.set(cur, true); } }

  /* 위쪽 막대: [📂 견적 목록] [＋ 새 견적] [상담 결과 ▾] */
  function bar() {
    const h = cfg.host(); if (!h) return;
    let el = h.querySelector('.qbar'); if (!el) { el = document.createElement('span'); el.className = 'qbar'; h.insertBefore(el, h.firstChild); }
    const cur = cfg.get(), q = cur.qid && read().find(x => x.id === cur.qid), n = read().length;
    el.innerHTML = '<button class="btn sm" type="button" data-q="list">📂 견적 목록' + (n ? ' ' + n : '') + '</button><button class="btn sm" type="button" data-q="new">＋ 새 견적</button>' +
      '<select class="qst" data-q="st" title="이 견적의 상담 결과 (관리자 통계에 들어가요)">' + Object.keys(ST).map(k => '<option value="' + k + '"' + ((q ? q.status : 'talk') === k ? ' selected' : '') + '>' + ST[k][0] + ' ' + ST[k][1] + '</option>').join('') + '</select>';
    el.querySelector('[data-q="list"]').onclick = listDlg;
    el.querySelector('[data-q="new"]').onclick = newQuote;
    el.querySelector('[data-q="st"]').onchange = e => { const st = cfg.get(), q2 = upsert(st, { status: e.target.value, force: true }); if (q2) { cfg.set(st, true); toast(ST[e.target.value][0] + ' 「' + ST[e.target.value][1] + '」로 기록했어요'); } bar(); };
  }
  function listDlg() {
    saveNow(true);
    const L = read().sort((a, b) => (b.upd || 0) - (a.upd || 0)), cur = cfg.get().qid;
    const box = document.createElement('div'); box.className = 'modal qmodal';
    const cnt = k => L.filter(q => q.status === k).length;
    box.innerHTML = '<div class="mbox" role="dialog" aria-modal="true" style="width:min(820px,100%)"><div class="mh"><b>📂 ' + esc(cfg.label) + ' 견적 목록</b><span class="muted">이 기기에만 · 30일 지나면 자동 삭제</span><button class="btn sm x" type="button" data-qx="close">닫기 ✕</button></div>' +
      '<div style="padding:10px 14px"><div class="qsum">' + Object.keys(ST).map(k => '<span>' + ST[k][0] + ' ' + ST[k][1] + ' <b>' + cnt(k) + '</b></span>').join('') + '</div>' +
      '<button class="btn pri" type="button" data-qx="new" style="margin:8px 0">＋ 새 견적 시작 (오늘 날짜)</button>' +
      (L.length ? '<div class="qlist">' + L.map(q => { const s = q.sum || {}, tt = cfg.showTitle ? cfg.showTitle(q) : s.title; return '<div class="qrow' + (q.id === cur ? ' cur' : '') + '" data-id="' + q.id + '"><div class="qm"><b>' + esc(s.name || '(고객명 없음)') + '</b>' + (q.id === cur ? ' <span class="qnow">지금 보는 견적</span>' : '') + '<small>' + esc(s.date || '') + (s.addr ? ' · ' + esc(s.addr) : '') + (tt ? ' · ' + esc(tt) : '') + '</small></div>' +
        '<div class="qt">' + won(s.total) + '<small>' + (s.n || 0) + '개 품목</small></div>' +
        '<div class="qs">' + Object.keys(ST).map(k => '<button type="button" data-st="' + k + '"' + (q.status === k ? ' class="on"' : '') + ' title="' + ST[k][1] + '">' + ST[k][0] + '<span>' + ST[k][1] + '</span></button>').join('') + '</div>' +
        '<div class="qb"><button class="btn sm" type="button" data-qx="open">열기</button><button class="btn sm" type="button" data-qx="del" title="지우기">🗑</button></div></div>'; }).join('') + '</div>'
        : '<p class="muted">아직 저장한 견적이 없어요. 견적을 쓰면 자동으로 여기에 모여요.</p>') +
      '<p class="muted" style="margin:10px 0 0">상담 결과(✅ 계약 · ⏸ 보류 · ❌ 안 함)를 눌러 두면 로그인한 기기에서 <b>관리자 통계</b>에 이번 달 상담 · 계약 건수로 들어가요. 고객 이름 · 연락처는 보내지 않아요.</p></div></div>';
    box.addEventListener('click', e => {
      const t = e.target, row = t.closest('.qrow'), id = row && row.dataset.id;
      if (t === box || t.closest('[data-qx="close"]')) { box.remove(); return; }
      if (t.closest('[data-qx="new"]')) { box.remove(); newQuote(); return; }
      const b = t.closest('[data-st]'); if (b && id) { setStatus(id, b.dataset.st); row.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('on', x === b)); return; }
      if (t.closest('[data-qx="open"]') && id) { box.remove(); openQ(id); return; }
      if (t.closest('[data-qx="del"]') && id) { if (confirm('이 견적을 지울까요?')) { del(id); row.remove(); bar(); } return; }
    });
    document.body.appendChild(box);
  }
  /* 지난 날짜 견적이 열려 있으면 알려 줌 (예: 11/8 견적을 오늘 그대로 인쇄하는 일 막기) */
  function staleCheck() {
    const s = cfg.sum(cfg.get()); if (isEmpty(s) || !s.date || s.date >= today()) return;
    const el = document.createElement('div'); el.className = 'qstale';
    el.innerHTML = '<span>📅 지금 견적서는 <b>' + esc(s.date) + '</b> 상담 견적이에요' + (s.name ? ' (' + esc(s.name) + ')' : '') + '.</span><button class="btn sm pri" type="button" data-s="new">목록에 보관하고 새 견적</button><button class="btn sm" type="button" data-s="today">오늘 날짜로 계속</button><button class="btn sm" type="button" data-s="x">닫기</button>';
    el.addEventListener('click', e => { const k = (e.target.closest('[data-s]') || {}).dataset; if (!k) return;
      if (k.s === 'new') newQuote(); else if (k.s === 'today') { const st = cfg.get(); cfg.setDate(st, today()); cfg.set(st); toast('📅 오늘 날짜로 바꿨어요'); }
      el.remove(); });
    document.body.appendChild(el);
  }
  const css = '.qbar{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;margin-right:6px}.qbar .qst{padding:5px 6px;border:1px solid #d6d6d6;border-radius:8px;background:#fff;color:#1e1e1e;font:inherit;font-size:.85em;font-weight:700;min-height:36px}' +
    '.qmodal .qsum{display:flex;gap:12px;flex-wrap:wrap;font-size:.9em}.qlist{border:1px solid #e2e2e2;border-radius:10px;max-height:58vh;overflow:auto}' +
    '.qrow{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid #eee}.qrow.cur{background:#fff7e0}.qrow .qm small{display:block;color:#8b8b8b;font-size:.8em;margin-top:2px}.qnow{font-size:.72em;background:#ffe08a;border-radius:6px;padding:1px 6px}' +
    '.qrow .qt{text-align:right;font-weight:800;white-space:nowrap}.qrow .qt small{display:block;font-weight:500;color:#8b8b8b;font-size:.75em}.qrow .qs{display:flex;gap:3px}.qrow .qs button{border:1px solid #ddd;background:#fff;border-radius:8px;padding:4px 6px;font-size:.8em;display:flex;flex-direction:column;align-items:center;min-width:42px}.qrow .qs button span{font-size:.78em;color:#666}.qrow .qs button.on{background:#1e1e1e;border-color:#1e1e1e;color:#fff}.qrow .qs button.on span{color:#ddd}.qrow .qb{display:flex;gap:4px}' +
    '@media (max-width:640px){.qrow{grid-template-columns:minmax(0,1fr) auto}.qrow .qs,.qrow .qb{grid-column:1/-1}}' +
    '.qstale{position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:95;background:#fff8e1;border:2px solid #f0b400;border-radius:12px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.2);display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:94vw}' +
    '@media print{.qbar,.qstale{display:none!important}}';

  window.QUOTES = {
    init(c) {
      cfg = c; KEY = 'int.quotes.' + c.page;
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      /* 마지막으로 본 견적 화면: 시공 후 미리보기의 [📎 견적서에 붙이기]가 이 화면 견적에만 붙음 */
      const here = () => { if (document.visibilityState === 'visible') try { localStorage.setItem('int.page', c.page); } catch (e) { } };
      here(); window.addEventListener('pageshow', here); window.addEventListener('focus', here); document.addEventListener('visibilitychange', here);
      purge(); bar(); setTimeout(staleCheck, 600); setTimeout(flush, 4000);
    },
    autosave() { clearTimeout(AT); AT = setTimeout(() => { const st = cfg && cfg.get(); if (st && st.qid) upsert(st); }, 2500); },   /* 이미 목록에 있는 견적은 고칠 때마다 목록도 갱신 */
    refresh: () => bar(),
    save: saveNow,
    get page() { return cfg ? cfg.page : ''; }
  };
})();
