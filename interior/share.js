/* 📤 견적서 보내기 — 화면의 견적서를 그림(JPG)으로 만들어 태블릿 공유 창(카톡 · 문자 · 메일)으로, PC면 다운로드
   그림 만들기 도구: vendor/html2canvas.min.js (처음 누를 때만 불러옴) · 사진은 이 기기 밖으로 직접 보내지 않음 */
(function () {
  'use strict';
  let P = null;
  const load = () => window.html2canvas ? Promise.resolve(window.html2canvas) : (P = P || new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js?v=1.4.1'; s.onload = () => res(window.html2canvas); s.onerror = () => { P = null; rej(new Error('그림 만들기 도구를 불러오지 못했어요')); }; document.head.appendChild(s);
  }));
  const say = m => { if (typeof window.toast === 'function') window.toast(m); };
  const safe = s => String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  /* 인쇄와 비슷하게: 버튼 · 지우기 · 수량 단추는 빼고, 입력칸 테두리 없이 */
  const CAP_CSS = '.cap-on .noprint,.cap-on .del,.cap-on .qtyb button,.cap-on .qbar,.cap-on [data-noshare]{display:none!important}.cap-on input,.cap-on textarea,.cap-on select{border:0!important;background:transparent!important;box-shadow:none!important}.cap-on .qtyb{border:0!important;background:none!important}';   /* 수량 칸: 흰 바탕이 글자 위에 덧그려져 빈칸으로 나오던 것 */
  const MINW = 780, WINW = 1000;   /* 핸드폰에서 만들어도 종이 폭 그대로 — 바코드가 잘리지 않고 고객 정보가 꺾이지 않게 (그림 속에서만, 화면은 그대로) */
  /* 바코드: 사파리가 SVG를 흐리게 줄여 막대가 뭉치던 것 → 막대 한 칸이 그림의 2점(SCALE)이 되게 직접 그려 넣음 (그림 속에서만) */
  const SCALE = 2;
  function sharpBars(doc) {
    doc.querySelectorAll('svg.bc').forEach(v => {
      const b = (v.getAttribute('viewBox') || '').split(' ').map(Number), W = b[2], H = b[3]; if (!W || !H) return;
      const c = doc.createElement('canvas'), n = (e, k) => Number(e.getAttribute(k)); c.width = W * SCALE; c.height = H * SCALE; c.style.cssText = 'display:block;margin:0 auto;width:' + W + 'px;height:' + H + 'px';
      const x = c.getContext('2d'); x.scale(SCALE, SCALE); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#000';
      v.querySelectorAll('g rect').forEach(e => x.fillRect(n(e, 'x'), n(e, 'y'), n(e, 'width'), n(e, 'height')));
      const t = v.querySelector('text'); if (t) { x.font = '10px monospace'; x.textAlign = 'center'; x.fillText(t.textContent, W / 2, n(t, 'y')); }
      v.replaceWith(c);
    });
  }
  /* 만든 그림을 공유 창으로, 안 되는 PC는 다운로드로 (🛁 시공 후 미리보기도 같이 씀) */
  async function give(blob, name, msg) {
    const file = new File([blob], safe(name) + '.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); say('📤 공유 창을 열었어요'); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say(msg);
  }
  async function shoot(el, name) {
    const h2c = await load();
    const canvas = await h2c(el, { scale: SCALE, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: Math.max(WINW, window.innerWidth),
      onclone: (doc, box) => { if (box) box.style.minWidth = MINW + 'px'; const st = doc.createElement('style'); st.textContent = CAP_CSS; doc.head.appendChild(st); doc.body.classList.add('cap-on'); sharpBars(doc);
        /* 입력칸 글자를 그대로 보이게 (날짜 칸 등) */
        /* 여러 줄 칸(비고): 그림 도구가 줄바꿈을 한 줄로 붙여서, 글 상자로 바꿔 적은 줄 그대로 */
        doc.querySelectorAll('textarea').forEach(t => { const d = doc.createElement('div'); d.className = t.className; d.textContent = t.value; d.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;border:0;height:auto'; t.replaceWith(d); });
        doc.querySelectorAll('input').forEach(i => { if (i.type === 'checkbox' || i.type === 'radio' || i.type === 'file') return; const sp = doc.createElement('div'); sp.textContent = i.value; sp.style.cssText = 'display:inline-block;min-width:1em;font:inherit;padding:2px 4px' + (i.closest('.pinfo') ? ';flex:1;min-width:0;padding:2px 8px;overflow-wrap:anywhere' : ''); i.replaceWith(sp); }); } });
    const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.9));
    await give(blob, name, '💾 견적서 그림을 저장했어요 (다운로드) — 카톡에 사진으로 보내면 돼요');
  }
  /* 🛁 시공 후 미리보기에서 [📎 견적서에 붙이기]로 넘어온 사진 (시공 전 · 후) — localStorage 'int.shot', 새 견적을 시작하거나 다른 견적을 열면 지움
     page: 붙일 때 쓰던 견적 화면(item 상품 견적 · pkg 전체 인테리어) — 다른 화면의 견적에는 안 나옴 (남의 사진이 붙지 않게) */
  window.SHOT = {
    get() { try { const v = JSON.parse(localStorage.getItem('int.shot') || 'null'); return v && v.after && (!v.page || v.page === (window.QUOTES && QUOTES.page)) ? v : null; } catch (e) { return null; } },
    clear() { if (!this.get()) return; try { localStorage.removeItem('int.shot'); } catch (e) { } },
    html(withX) {
      const v = this.get(); if (!v) return '';
      const fig = (src, cap) => '<figure style="margin:0;flex:1;min-width:0"><img src="' + src + '" alt="' + cap + '" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px;display:block;background:#eee"><figcaption style="text-align:center;font-weight:800;font-size:12px;margin-top:4px">' + cap + '</figcaption></figure>';
      const e = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      return '<div class="shotblk" style="margin-top:12px;border:1px solid #ddd;border-radius:8px;padding:10px;break-inside:avoid;page-break-inside:avoid">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b>🛁 시공 후 미리보기 (예시)</b><span style="color:#777;font-size:12px">' + e(v.title) + (v.look ? ' · ' + e(v.look) : '') + '</span>' +
        (withX ? '<button type="button" class="btn sm noprint" data-shotx="1" style="margin-left:auto">빼기</button>' : '') + '</div>' +
        '<div style="display:flex;gap:8px">' + (v.before ? fig(v.before, '시공 전') : '') + fig(v.after, v.ai ? '시공 후 (AI 예시)' : '시공 후 (3D 예시)') + '</div>' +
        '<div style="color:#888;font-size:11px;margin-top:6px">※ 예시 그림이에요. 실제 시공 결과 · 제품 모양은 다를 수 있어요.</div></div>';
    }
  };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-shotx]')) { window.SHOT.clear(); if (typeof window.onShotChange === 'function') window.onShotChange(); } });
  window.SHAREDOC = {
    /* 이미 만들어 둔 그림(blob) 보내기 */
    file: give,
    /* 화면에 있는 요소 그대로 */
    el: async (el, name) => { if (!el) return; say('📤 견적서 그림을 만드는 중…'); try { await shoot(el, name); } catch (e) { say('⚠️ ' + (e.message || e)); } },
    /* 인쇄용 HTML을 잠깐 화면 밖에 그려서 */
    html: async (html, name, width) => {
      const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-12000px;top:0;width:' + (width || 820) + 'px;background:#fff;padding:16px;z-index:-1';
      box.innerHTML = html; document.body.appendChild(box); say('📤 견적서 그림을 만드는 중…');
      try { await shoot(box, name); } catch (e) { say('⚠️ ' + (e.message || e)); } finally { box.remove(); }
    }
  };
})();
