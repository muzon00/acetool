/* 🧱 타일 계산 · 🚚 배송 요청 카톡 글 · ⚠ 상품 특이사항 (상품 견적 · 전체 인테리어 견적 공통)
   - 타일: 1.44㎡ 당 장수 = 300×300 16장 / 300×600 8장 / 600×600 4장 / 600×1200 2장. 여유분 10%는 참고로만 (기본 꺼짐)
   - 배송: 받는 분 성함 · 연락처 · 주소 · 배송 요청일 · 비고 + 담은 상품 품명 · 수량 (가격은 넣지 않음) → 카톡 공유 또는 복사
   - 특이사항: 상품코드나 품명 낱말에 맞는 주의 문구 → 처음 담을 때 팝업, 상품 카드에 ⚠ 표시
     저장: 이 기기 localStorage 'int.pnote' ← ☁️ int_cfg/pnote (관리자 계정만 고침)
   화면 위쪽: 넓은 화면은 [⚠️ 시공 주의] 옆, 좁은 화면은 ⋯ 더보기 안 */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var say = function (m) { if (typeof window.toast === 'function') window.toast(m); };
  var nz = function (v) { var n = Number(v); return isFinite(n) && n > 0 && n < 1e7 ? n : 0; };  /* 터무니없이 큰 값(1e200 등)은 0 */

  /* ===== 🧱 타일 계산 ===== */
  var SIZES = [['300x300', '300×300', 16], ['300x600', '300×600', 8], ['600x600', '600×600', 4], ['600x1200', '600×1200', 2]];
  var perOf = function (k) { for (var i = 0; i < SIZES.length; i++) if (SIZES[i][0] === k) return SIZES[i][2]; return 0; };
  /* o = { mode: 'floor' | 'wall', w, h, hgt, minus, size, extra, per }
     바닥: 가로 w(m) × 세로 h(m) / 벽: 둘레 w(m) × 높이 hgt(m) − 빼는 면적 minus(㎡, 문 · 창)
     size: '600x600' 처럼 · extra: true 또는 0.1 (여유분, 참고) · per: 박스당 장수 (있으면 박스 수도)
     → { m2: 면적, pcs: 장수, box: 박스 수 } — 이상한 값은 0 */
  function calc(o) {
    o = o || {};
    var area = o.mode === 'wall' ? nz(o.w) * nz(o.hgt) - nz(o.minus) : nz(o.w) * nz(o.h);
    if (!(area > 0) || !isFinite(area)) area = 0;
    var n = perOf(o.size), tileArea = n ? 1.44 / n : 0;
    var ex = o.extra === true ? 0.1 : nz(o.extra);
    var pcs = tileArea && area ? Math.ceil(+(area * (1 + ex) / tileArea).toFixed(6)) : 0;
    if (!isFinite(pcs)) pcs = 0;
    var per = Math.floor(nz(o.per));
    var box = per && pcs ? Math.ceil(pcs / per) : 0;
    return { m2: Math.round(area * 100) / 100, pcs: pcs, box: box };
  }
  window.TILE = { calc: calc, sizes: SIZES };

  /* 공통 창: Esc · 바깥 누르면 닫힘, 닫으면 누른 버튼으로 포커스 돌려줌 */
  /* opt.sticky: 바깥을 눌러도 안 닫힘 (버튼 · Esc로만) · opt.onClose: 닫힐 때 */
  function modal(id, title, body, foot, wide, opt) {
    opt = opt || {};
    var old = document.getElementById(id); if (old) old.remove();
    var back = document.activeElement;
    var box = document.createElement('div'); box.className = 'modal itl'; box.id = id;
    box.innerHTML = '<div class="mbox" role="dialog" aria-modal="true" aria-labelledby="' + id + 'T" style="width:min(' + (wide || 520) + 'px,100%)"><div class="mh"><b id="' + id + 'T">' + title + '</b><button class="btn sm x" type="button" data-tlx="1">닫기 ✕</button></div><div class="mb">' + body + '</div>' + (foot ? '<div class="itl-f">' + foot + '</div>' : '') + '</div>';
    var close = function () { box.remove(); document.removeEventListener('keydown', key, true); if (opt.onClose) opt.onClose(); if (back && back.focus && document.contains(back)) back.focus(); };
    var key = function (e) { if (e.key !== 'Escape' || !document.contains(box)) return; var ms = document.querySelectorAll('.modal'); if (ms[ms.length - 1] !== box) return; e.stopPropagation(); e.preventDefault(); close(); };  /* 맨 위 창만 */
    document.addEventListener('keydown', key, true);
    box.addEventListener('click', function (e) { if ((e.target === box && !opt.sticky) || e.target.closest('[data-tlx]')) close(); });
    document.body.appendChild(box);
    box.close = close;
    return box;
  }
  var focusFirst = function (box) { setTimeout(function () { var f = box.querySelector('[data-auto]') || box.querySelector('input, select, textarea, button:not([data-tlx])'); if (f) f.focus(); }, 30); };

  function tileModal() {
    var radios = function (name, list, on) { return list.map(function (x) { return '<label class="itl-r"><input type="radio" name="' + name + '" value="' + x[0] + '"' + (x[0] === on ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join(''); };
    var body = '<fieldset class="itl-fs"><legend>타일 크기</legend><div class="itl-rs">' + radios('tsz', SIZES, '600x600') + '</div></fieldset>' +
      '<fieldset class="itl-fs"><legend>어디에 붙이나요</legend><div class="itl-rs">' + radios('tmd', [['floor', '바닥 (가로 × 세로)'], ['wall', '벽 (둘레 × 높이)']], 'floor') + '</div></fieldset>' +
      '<div class="itl-g" data-tm="floor"><label>가로 (m)<input type="number" inputmode="decimal" min="0" step="0.01" data-t="fw" data-auto="1"></label><label>세로 (m)<input type="number" inputmode="decimal" min="0" step="0.01" data-t="fh"></label></div>' +
      '<div class="itl-g" data-tm="wall" hidden><label>벽 둘레 (m)<input type="number" inputmode="decimal" min="0" step="0.01" data-t="ww"></label><label>높이 (m)<input type="number" inputmode="decimal" min="0" step="0.01" data-t="wh"></label><label>빼는 면적 (㎡) <small>문 · 창</small><input type="number" inputmode="decimal" min="0" step="0.01" data-t="minus"></label></div>' +
      '<div class="itl-g"><label>박스당 장수 <small>(모르면 비워 두기)</small><input type="number" inputmode="numeric" min="0" step="1" data-t="per"></label></div>' +
      '<label class="itl-ck"><input type="checkbox" data-t="extra"> 여유분 10% 더하기 <small>(참고)</small></label>' +
      '<div class="itl-res" aria-live="polite"></div>' +
      '<p class="muted itl-note">1.44㎡ 당 300×300 16장 · 300×600 8장 · 600×600 4장 · 600×1200 2장 기준. 깨짐 · 줄눈 · 무늬 맞춤은 현장에 맞게 더해 주세요.</p>';
    var box = modal('tlTile', '🧱 타일 계산', body, '', 560);
    var draw = function () {
      var v = function (k) { var el = box.querySelector('[data-t="' + k + '"]'); return el ? el.value : ''; };
      var mode = (box.querySelector('[name=tmd]:checked') || {}).value || 'floor';
      box.querySelectorAll('[data-tm]').forEach(function (el) { el.hidden = el.dataset.tm !== mode; });
      var r = calc({ mode: mode, w: mode === 'wall' ? v('ww') : v('fw'), h: v('fh'), hgt: v('wh'), minus: v('minus'), per: v('per'), size: (box.querySelector('[name=tsz]:checked') || {}).value, extra: box.querySelector('[data-t=extra]').checked });
      box.querySelector('.itl-res').innerHTML = '<div><span>면적</span><b data-r="m2">' + r.m2.toLocaleString('ko-KR') + '㎡</b></div><div><span>필요 장수</span><b data-r="pcs">' + r.pcs.toLocaleString('ko-KR') + '장</b></div><div><span>박스</span><b data-r="box">' + (r.box ? r.box.toLocaleString('ko-KR') + '박스' : '-') + '</b></div>';
    };
    box.addEventListener('input', draw); box.addEventListener('change', draw);
    draw(); focusFirst(box);
  }

  /* ===== 🚚 배송 요청 카톡 글 ===== */
  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  var dayTxt = function (d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || '')); if (!m) return String(d || ''); var x = new Date(+m[1], +m[2] - 1, +m[3]); return m[1] + '-' + m[2] + '-' + m[3] + ' (' + DAYS[x.getDay()] + ')'; };
  var items = function () { try { var a = typeof window.intCtx === 'function' ? window.intCtx() : []; return Array.isArray(a) ? a.filter(function (x) { return x && String(x.n || '').trim(); }) : []; } catch (e) { return []; } };
  /* o = { name, tel, addr, date, memo, items: [{n, q}] } — 가격은 넣지 않음 */
  function text(o) {
    o = o || {}; var L = ['[배송 요청]'], it = Array.isArray(o.items) ? o.items : items();
    var add = function (k, v) { v = String(v == null ? '' : v).trim(); if (v) L.push(k + ': ' + v); };
    add('받는 분', o.name); add('연락처', o.tel); add('주소', o.addr); add('배송 요청일', dayTxt(o.date));
    if (it.length) { L.push('상품:'); it.forEach(function (x) { var q = Number(x.q); L.push('- ' + String(x.n).trim() + ' × ' + (isFinite(q) && q > 0 ? Math.round(q * 100) / 100 : 1)); }); }
    add('비고', o.memo);
    return L.join('\n');
  }
  function copyOld(t) {
    var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); return ok;
  }
  /* 보내기: 공유(카톡 고르기) → 안 되면 복사 → 그것도 안 되면 옛날 방식 복사 */
  function send(t) {
    var copy = function () {
      var done = function () { say('📋 복사했어요 — 카톡 대화방에 붙여 넣어 주세요'); return 'copy'; };
      var old = function () { if (copyOld(t)) return done(); say('복사하지 못했어요 — 미리보기 글을 길게 눌러 복사해 주세요'); return 'fail'; };
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(done, old);
      return Promise.resolve(old());
    };
    if (navigator.share) {
      return navigator.share({ text: t }).then(function () { say('보냈어요'); return 'share'; }, function (e) { if (e && e.name === 'AbortError') return 'cancel'; return copy(); });
    }
    return copy();
  }
  function delivModal() {
    var it = items();
    var f = function (k, lab, ty, ac) { return '<label>' + lab + '<input data-d="' + k + '" type="' + (ty || 'text') + '"' + (ac ? ' autocomplete="' + ac + '"' : ' autocomplete="off"') + (ty === 'tel' ? ' inputmode="tel"' : '') + (k === 'name' ? ' data-auto="1"' : '') + '></label>'; };
    var body = '<div class="itl-g one">' + f('name', '받는 분 성함') + f('tel', '연락처', 'tel') + f('addr', '주소') + f('date', '배송 요청일', 'date') + '<label>비고<textarea data-d="memo" rows="2" placeholder="예: 엘리베이터 없음 · 오전 배송"></textarea></label></div>' +
      '<div class="itl-sec">담은 상품 ' + (it.length ? it.length + '가지 <small>(가격은 안 넣어요)</small>' : '<small>없음 — 상품 없이 보내요</small>') + '</div>' +
      '<label class="itl-pv">카톡에 보낼 글 (미리보기)<textarea readonly rows="8" data-pv="1"></textarea></label>';
    var box = modal('tlDeliv', '🚚 배송 요청 카톡 글', body, '<span style="margin-left:auto"></span><button class="btn" type="button" data-tlx="1">닫기</button><button class="btn pri" type="button" data-dsend="1">📤 카톡으로 보내기 · 복사</button>', 560);
    var get = function () { var o = { items: it }; box.querySelectorAll('[data-d]').forEach(function (el) { o[el.dataset.d] = el.value; }); return o; };
    var draw = function () { box.querySelector('[data-pv]').value = text(get()); };
    box.addEventListener('input', draw);
    box.addEventListener('click', function (e) { if (e.target.closest('[data-dsend]')) send(text(get())); });
    draw(); focusFirst(box);
  }
  window.DELIV = { text: text, send: send, open: delivModal };

  /* ===== ⚠ 상품 특이사항 ===== */
  var PK = 'int.pnote', SEEN = 'int.pnote.seen';
  var raw0 = null, list0 = [];
  var norm = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ''); };
  function all() {
    var r = null; try { r = localStorage.getItem(PK); } catch (e) { }
    if (r === raw0) return list0;
    raw0 = r; list0 = [];
    try { var j = JSON.parse(r || 'null'); if (j && Array.isArray(j.items)) list0 = j.items.filter(function (x) { return x && norm(x.k) && String(x.t || '').trim(); }).map(function (x) { return { k: String(x.k).trim(), t: String(x.t).trim() }; }); } catch (e) { list0 = []; }
    return list0;
  }
  /* 상품코드가 같거나, 품명에 낱말이 들어 있으면 → 그 주의 문구들 (여러 개면 줄바꿈) */
  function hits(p) {
    if (!p) return []; var L = all(); if (!L.length) return [];
    var c = String(p.c == null ? '' : p.c).trim(), n = norm(p.n);
    return L.filter(function (x) { return (c && x.k === c) || (n && n.indexOf(norm(x.k)) >= 0); });
  }
  function match(p) { var h = hits(p); return h.length ? h.map(function (x) { return x.t; }).join('\n') : ''; }
  function badge(p) { var t = match(p); return t ? '<span class="badge pnb" title="' + esc('주의: ' + t) + '">⚠ 주의</span>' : ''; }
  var seen = function () { try { return JSON.parse(sessionStorage.getItem(SEEN) || '{}') || {}; } catch (e) { return {}; } };
  var keyOf = function (p) { return String(p.c || '') + '|' + String(p.n || ''); };
  /* 처음 담을 때 주의 팝업 (같은 탭에서는 상품마다 한 번). 여러 상품을 한 번에 담으면 주의 상품만 모아서 한 창 */
  /* '본 것' 기록은 [확인] · Esc로 실제로 닫은 뒤에만. 창이 떠 있는 동안 또 담으면 같은 창에 더함 (빠르게 두 번 눌러도 창이 안 닫힘) */
  var pend = null;
  var pnHtml = function (x) { return '<div class="itl-pn"><b>' + esc(x.n) + '</b><p>' + esc(x.t).replace(/\n/g, '<br>') + '</p></div>'; };
  function check(ps) {
    ps = (Array.isArray(ps) ? ps : [ps]).filter(Boolean);
    var open = document.getElementById('tlPn'); if (!open) pend = null;
    var S = seen(), got = [];
    ps.forEach(function (p) { var k = keyOf(p); if (S[k] || (pend && pend[k]) || got.some(function (x) { return x.k === k; })) return; var t = match(p); if (!t) return; got.push({ k: k, n: p.n || p.c, t: t }); });
    if (!got.length) return !!open;
    if (open && pend) { got.forEach(function (x) { pend[x.k] = 1; }); open.querySelector('.mb').insertAdjacentHTML('beforeend', got.map(pnHtml).join('')); return true; }
    pend = {}; got.forEach(function (x) { pend[x.k] = 1; });
    var body = '<p class="muted" style="margin:0 0 8px">담은 상품 중 확인할 것이 있어요.</p>' + got.map(pnHtml).join('');
    var box = modal('tlPn', '⚠ 상품 주의사항', body, '<button class="btn pri itl-wide" type="button" data-tlx="1" data-auto="1">✅ 확인했어요</button>', 520, {
      sticky: true,
      onClose: function () { var S2 = seen(); Object.keys(pend || {}).forEach(function (k) { S2[k] = 1; }); pend = null; try { sessionStorage.setItem(SEEN, JSON.stringify(S2)); } catch (e) { } }
    });
    box.querySelector('.mbox').setAttribute('role', 'alertdialog');
    focusFirst(box);
    return true;
  }
  var canEdit = function () { return !!(window.CLOUD && typeof CLOUD.canWrite === 'function' && CLOUD.canWrite()); };
  function adminModal() {
    if (!canEdit()) { say('특이사항은 관리자 계정으로 로그인해야 고칠 수 있어요'); return; }
    var box = modal('tlPa', '⚠ 상품 특이사항 관리', '', '', 720), editing = -1, busy = false;
    var draw = function () {
      var L = all();
      box.querySelector('.mb').innerHTML = '<p class="muted" style="margin:0 0 8px">상품코드나 품명에 들어가는 낱말을 적으면, 그 상품을 처음 담을 때 주의 문구가 떠요. 모든 기기에 같이 바뀌어요.</p>' +
        (L.length ? '<div class="itl-pl">' + L.map(function (x, i) {
          return i === editing ? '<div class="itl-pe"><label>상품코드 · 낱말<input data-pk="1" value="' + esc(x.k) + '" maxlength="60"></label><label>주의 문구<textarea data-pt="1" rows="2" maxlength="300">' + esc(x.t) + '</textarea></label><div class="itl-pb"><button class="btn sm" type="button" data-pcan="1">취소</button><button class="btn sm pri" type="button" data-psave="' + i + '">저장</button></div></div>'
            : '<div class="itl-pi"><div><b>' + esc(x.k) + '</b><p>' + esc(x.t).replace(/\n/g, '<br>') + '</p></div><div class="itl-pb"><button class="btn sm" type="button" data-pedit="' + i + '">고치기</button><button class="btn sm" type="button" data-pdelx="' + i + '" aria-label="' + esc(x.k) + ' 지우기">지우기</button></div></div>';
        }).join('') + '</div>' : '<p class="muted">아직 등록한 특이사항이 없어요.</p>') +
        '<div class="itl-sec">새로 넣기</div><div class="itl-pe"><label>상품코드 · 낱말<input data-nk="1" maxlength="60" placeholder="예: 원피스 양변기" data-auto="1"></label><label>주의 문구<textarea data-nt="1" rows="2" maxlength="300" placeholder="예: 벽배수인지 현장 사진으로 먼저 확인"></textarea></label><div class="itl-pb"><button class="btn sm pri" type="button" data-padd="1">＋ 넣기</button></div></div>';
    };
    var run = function (fn, ok) {
      if (busy) return; busy = true;
      Promise.resolve().then(function () { return CLOUD.pnoteEdit(fn); }).then(function (items) {
        try { localStorage.setItem(PK, JSON.stringify({ items: items || [] })); } catch (e) { }
        busy = false; editing = -1; draw(); say(ok); window.dispatchEvent(new CustomEvent('cloud-pnote', { detail: { items: items || [] } }));
      }, function (e) { busy = false; say('저장하지 못했어요: ' + ((e && e.message) || e)); });
    };
    var same = function (a, b) { return a.k === b.k && a.t === b.t; };
    box.addEventListener('click', function (e) {
      var t = e.target, L = all(), b;
      if ((b = t.closest('[data-pedit]'))) { editing = +b.dataset.pedit; draw(); var f = box.querySelector('[data-pk]'); if (f) f.focus(); return; }
      if (t.closest('[data-pcan]')) { editing = -1; draw(); return; }
      if ((b = t.closest('[data-psave]'))) {
        var old = L[+b.dataset.psave], k = box.querySelector('[data-pk]').value.trim(), tx = box.querySelector('[data-pt]').value.trim();
        if (!old) return; if (!k || !tx) { say('낱말과 주의 문구를 모두 적어 주세요'); return; }
        run(function (cur) { var hit = false; var r = cur.map(function (x) { if (!hit && same(x, old)) { hit = true; return { k: k, t: tx }; } return x; }); if (!hit) r.push({ k: k, t: tx }); return r; }, '고쳤어요'); return;
      }
      if ((b = t.closest('[data-pdelx]'))) {
        var x = L[+b.dataset.pdelx]; if (!x || !confirm('「' + x.k + '」 특이사항을 지울까요?')) return;
        run(function (cur) { var gone = false; return cur.filter(function (y) { if (!gone && same(y, x)) { gone = true; return false; } return true; }); }, '지웠어요'); return;
      }
      if (t.closest('[data-padd]')) {
        var nk = box.querySelector('[data-nk]').value.trim(), nt = box.querySelector('[data-nt]').value.trim();
        if (!nk || !nt) { say('낱말과 주의 문구를 모두 적어 주세요'); return; }
        run(function (cur) { return cur.concat([{ k: nk, t: nt }]); }, '넣었어요');
      }
    });
    box.redraw = draw; draw(); focusFirst(box);
  }
  window.PNOTE = { all: all, match: match, badge: badge, check: check, admin: adminModal };

  /* ===== 위쪽 버튼 ===== */
  var css = '' +
    '.itl .mb { display: grid; gap: 10px; }' +
    '.itl label { display: grid; gap: 4px; font-size: .86em; font-weight: 700; color: var(--ink2); min-width: 0; }' +
    '.itl label small { font-weight: 500; color: var(--ink3); }' +
    '.itl input[type=number], .itl input[type=text], .itl input[type=tel], .itl input[type=date], .itl input:not([type]), .itl textarea { width: 100%; min-width: 0; min-height: 44px; border: 1px solid var(--line); border-radius: 10px; padding: 8px 12px; font-size: 1.05em; color: var(--ink); background: var(--surface); font-weight: 500; }' +
    '.itl textarea { resize: vertical; line-height: 1.5; }' +
    '.itl-fs { border: 0; margin: 0; padding: 0; min-width: 0; } .itl-fs legend { font-size: .86em; font-weight: 700; color: var(--ink2); padding: 0; margin-bottom: 4px; }' +
    '.itl-rs { display: flex; flex-wrap: wrap; gap: 6px; }' +
    '.itl .itl-r { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); border-radius: 10px; min-height: 44px; padding: 0 12px; background: var(--surface); color: var(--ink); font-size: .95em; cursor: pointer; }' +
    '.itl .itl-r:has(input:checked) { border-color: var(--navy); background: var(--surface2); box-shadow: inset 0 0 0 1px var(--navy); }' +
    '.itl-r input, .itl-ck input { width: 20px; height: 20px; margin: 0; accent-color: var(--navy); }' +
    '.itl-g { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; } .itl-g.one { grid-template-columns: 1fr; } .itl-g[hidden] { display: none; }' +
    '.itl .itl-ck { display: flex; align-items: center; gap: 8px; min-height: 44px; color: var(--ink); }' +
    '.itl-res { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; } .itl-res div { background: var(--surface2); border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; min-width: 0; } .itl-res span { display: block; font-size: .8em; color: var(--ink3); font-weight: 700; } .itl-res b { font-size: 1.25em; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }' +
    '.itl-note { font-size: .82em; margin: 0; line-height: 1.5; }' +
    '.itl-sec { font-weight: 800; font-size: .92em; color: var(--ink2); margin-top: 4px; } .itl-sec small { font-weight: 500; color: var(--ink3); }' +
    '.itl .itl-pv textarea { background: var(--surface2); font-size: .95em; }' +
    '.itl-f { display: flex; gap: 8px; padding: 12px 16px; border-top: 1px solid var(--line); flex-wrap: wrap; align-items: center; }' +
    '.itl-wide { width: 100%; justify-content: center; }' +
    '.itl-pn { border: 1px solid #f3c2c4; background: #fff7f7; border-radius: 10px; padding: 10px 12px; } .itl-pn b { color: var(--ink); } .itl-pn p { margin: 4px 0 0; line-height: 1.55; color: var(--ink2); word-break: keep-all; overflow-wrap: anywhere; }' +
    '.itl-pl { display: grid; gap: 6px; } .itl-pi { display: flex; gap: 8px; align-items: flex-start; border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; } .itl-pi > div:first-child { flex: 1; min-width: 0; } .itl-pi p { margin: 2px 0 0; color: var(--ink2); font-size: .92em; overflow-wrap: anywhere; } .itl-pi b { overflow-wrap: anywhere; }' +
    '.itl-pe { display: grid; gap: 6px; border: 1px dashed var(--line); border-radius: 10px; padding: 8px 10px; } .itl-pb { display: flex; gap: 6px; justify-content: flex-end; flex: none; }' +
    '[data-tl][hidden] { display: none !important; }' +
    '.badge.pnb { display: inline-block; font-size: max(12px, .72em); font-weight: 800; border-radius: 6px; padding: 1px 6px; margin-right: 4px; vertical-align: middle; background: #fff3d6; color: #7a4a00; }' +
    '.itools { display: inline-flex; gap: 6px; flex-wrap: wrap; }' +
    '.itools .btn, .itools-m { transition: transform .12s var(--ease-out, ease-out), background-color .15s ease-out; }' +
    '.itools .btn:active, .itl .btn:active, .itl-r:active { transform: scale(.97); }' +
    '@media (hover: hover) { .itools .btn:hover { background: #f1f5f9; } }' +
    '@media (max-width: 900px) { .itools { display: none !important; } }' +
    '@media (min-width: 901px) { .itools-m { display: none !important; } }' +
    '@media (max-width: 520px) { .itl-pi { flex-direction: column; } .itl-pb { align-self: flex-end; } .itl-res b { font-size: 1.1em; } }' +
    '@media (prefers-reduced-motion: reduce) { .itools .btn, .itools-m { transition: none; } .itools .btn:active, .itl .btn:active, .itl-r:active { transform: none; } }';
  var BTNS = [['tile', '🧱 타일', '타일 장수 계산'], ['deliv', '🚚 배송', '배송 요청 카톡 글 만들기'], ['pnote', '⚠ 특이사항 관리', '상품 주의 문구 넣기 · 고치기 (관리자)']];
  var btnHtml = function (cls) { return BTNS.map(function (b) { return '<button class="btn sm ' + cls + '" type="button" data-tl="' + b[0] + '" title="' + b[2] + '"' + (b[0] === 'pnote' ? ' hidden' : '') + '>' + b[1] + '</button>'; }).join(''); };
  function adminBtns() { var on = canEdit(); document.querySelectorAll('[data-tl=pnote]').forEach(function (b) { b.hidden = !on; }); }
  function init() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var top = document.querySelector('.top'); if (!top) return;
    var w = document.createElement('span'); w.className = 'itools'; w.innerHTML = btnHtml('');
    var nt = top.querySelector('.intntbtn'), tabs = top.querySelector('.apptabs'), at = nt || tabs;
    if (at && at.nextSibling) top.insertBefore(w, at.nextSibling); else top.appendChild(w);
    var menu = top.querySelector('.tmenu');
    if (menu) menu.insertAdjacentHTML('afterbegin', btnHtml('itools-m'));
    adminBtns();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tl]'); if (!b) return;
    var k = b.dataset.tl; if (k === 'tile') tileModal(); else if (k === 'deliv') delivModal(); else if (k === 'pnote') adminModal();
  });
  window.addEventListener('cloud-auth', adminBtns);
  /* 다른 기기에서 고쳤으면 관리 창도 새로 (이 창에서 쓰는 중이면 그대로) */
  window.addEventListener('cloud-pnote', function () { var m = document.getElementById('tlPa'); if (!m || !m.redraw || m.querySelector('[data-pk]')) return; var a = m.querySelector('[data-nk]'), b = m.querySelector('[data-nt]'); if ((a && a.value) || (b && b.value)) return; m.redraw(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
