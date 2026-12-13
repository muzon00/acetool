/* 💬 불편한 점 보내기 (근무표 · 할 일 · 인테리어 · MRO · 장기재고 공통)
   - 직원이 쓴 의견을 Firestore app_feedback 에 "보내기만" 함 (읽기 · 고치기는 관리자만 — 매출현황 관리자 › 💬 직원 의견)
   - 보내는 것: 웹앱 · 화면 이름 · 내용 · 이름(선택) · 기기 종류(PC/iPad/Android/iPhone) · 시간. 고객 정보는 적지 않도록 안내
   - 화면에 [data-fb] 버튼이 있으면 그 버튼으로 열고, 없으면 왼쪽 아래에 작은 「💬 의견」 버튼을 띄움 */
(function () {
  'use strict';
  if (window.ACEFB) return;
  var CFG = { apiKey: 'AIzaSyCIL_n5H8sYTEWb4jhISM5yS_6y_ci5Rnk', authDomain: 'acetool-923f6.firebaseapp.com', projectId: 'acetool-923f6', storageBucket: 'acetool-923f6.firebasestorage.app', messagingSenderId: '961124023870', appId: '1:961124023870:web:8753a14fa706f34255db6f' };
  var V = '10.12.2', G = 'https://www.gstatic.com/firebasejs/' + V + '/';
  var APPS = { sch: '근무표', todo: '할 일', interior: '인테리어 상담', mro: '유프로스 MRO', stock: '장기재고 스캔' };
  var seg = (location.pathname.split('/').filter(Boolean)[0] || ''), app = APPS[seg] ? seg : '';
  if (!app) return;
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  var dev = /iPad|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document ? 'iPad' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'PC';
  var fs = null;
  function store() {
    if (!fs) fs = Promise.all([import(G + 'firebase-app.js'), import(G + 'firebase-firestore.js')]).then(function (m) {
      var A = m[0], F = m[1], a = A.getApps().find(function (x) { return x.name === 'acefb'; }) || A.initializeApp(CFG, 'acefb');
      return { F: F, db: F.getFirestore(a) };
    });
    return fs;
  }
  var css = '.acefb-btn{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:45;border:1px solid rgba(15,37,55,.15);background:#fff;color:#0f2537;border-radius:999px;padding:8px 13px;font:700 13px/1 -apple-system,"Apple SD Gothic Neo",Pretendard,sans-serif;box-shadow:0 4px 14px rgba(15,37,55,.16);cursor:pointer;opacity:.92}' +
    '.acefb-btn:hover{opacity:1}' +
    '.acefb-m{position:fixed;inset:0;z-index:400;background:rgba(10,18,30,.5);display:flex;align-items:center;justify-content:center;padding:14px;font-family:-apple-system,"Apple SD Gothic Neo",Pretendard,"Malgun Gothic",sans-serif}' +
    '.acefb-b{background:#fff;color:#16202c;border-radius:18px;width:min(520px,100%);max-height:92vh;overflow:auto;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,.3)}' +
    '.acefb-b h3{margin:0 0 4px;font-size:18px}.acefb-b p{margin:0 0 12px;color:#5b6472;font-size:13.5px;line-height:1.5}' +
    '.acefb-b textarea,.acefb-b input{width:100%;box-sizing:border-box;border:1px solid #d5dbe4;border-radius:12px;padding:11px 12px;font:inherit;font-size:16px;color:#16202c;background:#f8fafc}' +
    '.acefb-b textarea{min-height:130px;resize:vertical}.acefb-b label{display:block;font-size:13px;font-weight:700;color:#3b4552;margin:10px 0 5px}' +
    '.acefb-r{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}.acefb-r button{border:1px solid #d5dbe4;background:#fff;border-radius:12px;min-height:46px;padding:0 18px;font:inherit;font-weight:800;cursor:pointer;color:#16202c}' +
    '.acefb-r .go{background:#0f2537;border-color:#0f2537;color:#fff}.acefb-r .go:disabled{opacity:.5}' +
    '.acefb-w{background:#fff7ed;color:#9a3412;border-radius:10px;padding:8px 10px;font-size:12.5px;margin-top:10px}.acefb-msg{margin-top:10px;font-size:14px;font-weight:700}' +
    '@media print{.acefb-btn,.acefb-m{display:none!important}}';
  function open() {
    if (document.querySelector('.acefb-m')) return;
    var nm = ''; try { nm = localStorage.getItem('acefb.name') || ''; } catch (e) { }
    var m = document.createElement('div'); m.className = 'acefb-m';
    m.innerHTML = '<div class="acefb-b" role="dialog" aria-modal="true"><h3>💬 불편한 점 보내기</h3><p>' + APPS[app] + ' 화면에서 불편했던 점, 이렇게 바뀌면 좋겠다는 점을 적어 주세요. 점장님께 전달돼요.</p>' +
      '<label for="acefbT">내용</label><textarea id="acefbT" maxlength="1000" placeholder="예) 상품 담기 버튼이 작아서 태블릿에서 잘 안 눌려요"></textarea>' +
      '<label for="acefbN">이름 (안 써도 돼요)</label><input id="acefbN" maxlength="30" value="' + nm.replace(/"/g, '&quot;') + '">' +
      '<div class="acefb-w">⚠️ 고객 이름 · 연락처 · 주소는 적지 말아 주세요.</div><div class="acefb-msg" id="acefbM"></div>' +
      '<div class="acefb-r"><button type="button" data-x>닫기</button><button type="button" class="go" data-go>보내기</button></div></div>';
    document.body.appendChild(m);
    var T = m.querySelector('#acefbT'), N = m.querySelector('#acefbN'), M = m.querySelector('#acefbM'), go = m.querySelector('[data-go]');
    setTimeout(function () { T.focus(); }, 50);
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-x]')) m.remove(); });
    go.addEventListener('click', function () {
      var t = T.value.trim(), n = N.value.trim().slice(0, 30);
      if (t.length < 2) { M.style.color = '#b42318'; M.textContent = '내용을 적어 주세요'; T.focus(); return; }
      go.disabled = true; M.style.color = '#3b4552'; M.textContent = '보내는 중…';
      try { localStorage.setItem('acefb.name', n); } catch (e) { }
      store().then(function (x) {
        return x.F.addDoc(x.F.collection(x.db, 'app_feedback'), { app: app, page: page.slice(0, 40), text: t.slice(0, 1000), name: n, dev: dev, at: x.F.serverTimestamp(), st: 'new' });
      }).then(function () {
        M.style.color = '#0b7a3e'; M.textContent = '✅ 보냈어요. 고맙습니다!'; setTimeout(function () { m.remove(); }, 1300);
      }).catch(function () {
        go.disabled = false; M.style.color = '#b42318'; M.textContent = '⚠️ 보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
      });
    });
  }
  function init() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var own = document.querySelectorAll('[data-fb]');
    if (own.length) own.forEach(function (b) { b.addEventListener('click', open); });
    else { var b = document.createElement('button'); b.type = 'button'; b.className = 'acefb-btn'; b.textContent = '💬 의견'; b.title = '불편한 점 보내기'; b.addEventListener('click', open); document.body.appendChild(b); }
  }
  window.ACEFB = { open: open };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
