/* ⚠️ 시공 전 꼭 확인 (본사 공지) — 상품 견적 · 전체 인테리어 견적 첫 화면에 팝업으로 띄움
   앱(탭)을 새로 열 때마다 한 번 뜨고, [확인했어요]를 눌러야 닫힘. 위쪽 [⚠️ 시공 주의] 버튼으로 언제든 다시 볼 수 있음.
   상담 안내판(board.html)은 고객이 보는 화면이라 넣지 않음 */
(function () {
  var KEY = 'int.notice.ok';
  var css = '' +
    '.intnt{position:fixed;inset:0;z-index:9000;background:rgba(10,18,32,.6);display:flex;align-items:center;justify-content:center;padding:16px;padding-top:max(16px,env(safe-area-inset-top));padding-bottom:max(16px,env(safe-area-inset-bottom))}' +
    '.intnt .bx{background:#fff;color:#172033;border-radius:18px;width:min(640px,100%);max-height:100%;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,.35);overflow:hidden}' +
    '.intnt .hd{background:#d71920;color:#fff;padding:14px 20px;font-weight:900;font-size:1.2em;letter-spacing:-.3px}' +
    '.intnt .hd small{display:block;font-weight:700;font-size:.68em;opacity:.9;margin-top:2px}' +
    '.intnt .bd{padding:6px 20px 4px;overflow:auto;-webkit-overflow-scrolling:touch}' +
    '.intnt .it{display:block;border-bottom:1px solid #e6e9ef;padding:12px 0}.intnt .it:last-child{border-bottom:0}' +
    '.intnt h4{margin:0 0 6px;font-size:1.05em;color:#b3141a;line-height:1.35}' +
    '.intnt p{margin:4px 0;font-size:.95em;line-height:1.6;color:#2b3445;word-break:keep-all}' +
    '.intnt .tg{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}.intnt .tg span{background:#fff1f1;border:1px solid #f3c2c4;color:#9b1218;border-radius:7px;padding:2px 8px;font-size:.86em;font-weight:800}' +
    '.intnt .ft{padding:12px 20px 16px;border-top:1px solid #e6e9ef;background:#f6f8fb}' +
    '.intnt .ft button{width:100%;border:0;border-radius:12px;background:#1d3557;color:#fff;font:inherit;font-weight:900;font-size:1.08em;padding:14px;cursor:pointer}' +
    '.intntbtn{background:#d71920!important;border-color:#d71920!important;color:#fff!important}' +
    '@media (max-width:520px){.intnt{padding:8px;align-items:flex-end}.intnt .hd{padding:12px 16px}.intnt .bd{padding:4px 16px}.intnt .ft{padding:10px 16px 14px}}';
  var html = '' +
    '<div class="bx" role="alertdialog" aria-modal="true" aria-labelledby="intntT">' +
    '<div class="hd" id="intntT">⚠️ 시공 전 꼭 확인해 주세요<small>본사 공지 · 화장실 시공 상담 · 견적 전에 읽어 주세요</small></div>' +
    '<div class="bd">' +
    '<div class="it"><h4>① 현장 \'사진\' 꼭 확인해 주세요</h4>' +
    '<div class="tg"><span>벽배수</span><span>바닥배수</span><span>원피스 양변기</span><span>카운터 세면기</span><span>욕조수전 설치 불가</span><span>세면 겸용수전</span><span>등등</span></div>' +
    '<p>시공 품목에 대한 부분이 잘 확인이 안 되고 있습니다. 사전에 조율되지 않고 당일에 배송하게 되면 매장 퀵 비용도 발생하고, 갑자기 준비하셔야 돼서 어려울 것으로 생각됩니다.</p></div>' +
    '<div class="it"><h4>② 바이오실리콘, 오토편심 챙겨 주세요</h4>' +
    '<p>일부 매장에서 아직까지 지켜지지 않고 있습니다. 담당자분들이 더 잘 알고 계시는 화장실 시공이니만큼 바이오실리콘으로 잘 부탁드립니다.</p></div>' +
    '<div class="it"><h4>③ 시공팀, 외주와 별도로 일정 잡지 말아 주세요</h4>' +
    '<p>관리가 쉽지 않고 나중에 정산할 때 놓칠 수가 있기에, 제가 살아 있다면 카톡으로, 전화로 편하게 말씀해 주시고 죽었거나 연차 중이라면 별도 연락하셔서 꼭 공유를 부탁드립니다.</p></div>' +
    '</div>' +
    '<div class="ft"><button type="button" id="intntOk">✅ 확인했어요</button></div>' +
    '</div>';

  function show() {
    if (document.getElementById('intnt')) return;
    var d = document.createElement('div');
    d.className = 'intnt modal'; /* modal: 열려 있는 동안 새 버전 자동 새로고침을 미룸 */
    d.id = 'intnt'; d.innerHTML = html;
    document.body.appendChild(d);
    var ok = document.getElementById('intntOk');
    ok.onclick = function () { try { sessionStorage.setItem(KEY, '1'); } catch (e) { } d.remove(); };
    setTimeout(function () { ok.focus(); }, 50);
  }
  window.intNotice = show;

  function init() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var top = document.querySelector('.top');
    if (top) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn sm intntbtn'; b.textContent = '⚠️ 시공 주의'; b.title = '본사 시공 공지 다시 보기';
      b.onclick = show;
      var tabs = top.querySelector('.apptabs');
      if (tabs && tabs.nextSibling) top.insertBefore(b, tabs.nextSibling); else top.appendChild(b);
    }
    var seen = false; try { seen = sessionStorage.getItem(KEY) === '1'; } catch (e) { }
    if (!seen) show();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
