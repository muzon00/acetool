/* 이름 없는 입력칸에 화면 읽어주기용 이름(aria-label)을 붙임 — 모든 웹앱 공통 (2026-12-16 점검)
   찾는 순서: title → placeholder → 표 제목 칸 → 앞에 있는 글. 화면 모양 · 저장되는 값은 바뀌지 않음 */
(function () {
  'use strict';
  var SEL = 'input:not([type=hidden]):not([type=file]),select,textarea';
  var clean = function (s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 40); };
  function nameOf(el) {
    var t = clean(el.title) || clean(el.placeholder); if (t) return t;
    var td = el.closest('td,th'), tb = td && td.closest('table');
    if (tb) { var hr = tb.rows[0], h = hr && hr !== td.parentNode && hr.cells.length === td.parentNode.cells.length && hr.cells[td.cellIndex]; t = h ? clean(h.textContent) : ''; if (t) return t; }
    var br = el.closest('.brow'), bh = br && br.parentNode.querySelector('.bhead');
    if (bh) { var i = [].findIndex.call(br.children, function (c) { return c.contains(el); }), b = bh.children[i]; t = b ? clean(b.textContent) : ''; if (t) return t; }
    for (var p = el, n = 0; p && n < 3; p = p.parentElement, n++) {
      for (var s = p.previousSibling; s; s = s.previousSibling) { if (s.nodeType === 1 && /^(SCRIPT|STYLE)$/.test(s.tagName)) continue; t = clean(s.textContent); if (t) return t; }
    }
    return '';
  }
  function label(el) {
    if (el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby') || (el.labels && el.labels.length && clean(el.labels[0].textContent))) return;
    if (/^(button|submit|reset|image)$/.test(el.type)) return;
    var t = nameOf(el); if (t) el.setAttribute('aria-label', t);
  }
  function all() { document.querySelectorAll(SEL).forEach(label); }
  var tm = 0, later = function () { clearTimeout(tm); tm = setTimeout(function () { (window.requestIdleCallback || setTimeout)(all); }, 900); };
  document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches(SEL)) label(e.target); });
  document.addEventListener('click', later);
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
})();
