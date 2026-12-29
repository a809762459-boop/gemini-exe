(() => {
  const SAVE_KEY = 'gemini_pet_save_v1';
  const DEFAULT_SAVE = {
    introCompleted: false,
    exitPromiseMade: false,
    endingsUnlocked: [],
    muted: false,
    reducedFlash: false
  };

  function readSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      return {
        introCompleted: raw.introCompleted === true,
        exitPromiseMade: raw.exitPromiseMade === true,
        endingsUnlocked: Array.isArray(raw.endingsUnlocked) ? [...new Set(raw.endingsUnlocked.filter(Boolean))] : [],
        muted: raw.muted === true,
        reducedFlash: raw.reducedFlash === true
      };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  }

  function writeSave(patch) {
    const next = { ...readSave(), ...(patch && typeof patch === 'object' ? patch : {}) };
    if (Array.isArray(patch?.endingsUnlocked)) {
      next.endingsUnlocked = [...new Set(patch.endingsUnlocked.filter(Boolean))];
    }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(next)); } catch {}
    return next;
  }

  function showExitScreen() {
    let el = document.getElementById('web-exit-screen');
    if (!el) {
      el = document.createElement('div');
      el.id = 'web-exit-screen';
      el.innerHTML = '<h2>已安全退出 Gemini.exe</h2><p>所有记录仅保存在当前浏览器本地，不会上传到任何服务器。</p><div class="exit-actions"><button type="button" id="web-reenter">重新进入</button><button type="button" id="web-reset" class="btn-danger">清空进度重玩</button></div>';
      document.body.appendChild(el);
      el.querySelector('#web-reenter').onclick = () => location.reload();
      el.querySelector('#web-reset').onclick = () => {
        try { localStorage.removeItem(SAVE_KEY); } catch {}
        location.reload();
      };
    }
    el.hidden = false;
  }

  const jsonRes = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

  const origFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const urlStr = typeof input === 'string' ? input : (input?.url || '');
    let pathname = urlStr;
    try { pathname = new URL(urlStr, location.href).pathname; } catch {}

    if (pathname === '/api/session/info') {
      return jsonRes({ ok: true, demo: true, save: readSave() });
    }
    if (pathname === '/api/save') {
      let patch = {};
      try { patch = typeof init.body === 'string' ? JSON.parse(init.body) : {}; } catch {}
      return jsonRes({ ok: true, save: writeSave(patch) });
    }
    if (pathname === '/api/session/desktop-capture') {
      return new Response(null, { status: 204 });
    }
    if (pathname === '/api/session/exit') {
      showExitScreen();
      return jsonRes({ ok: true });
    }
    return origFetch(input, init);
  };

  if (navigator.sendBeacon) {
    const origBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, data) => {
      if (String(url).includes('/api/session/exit')) {
        return true;
      }
      return origBeacon(url, data);
    };
  }

  // Touch adaptations: single-tap opens icons, long-press triggers right-click menu
  let lpTimer = null;
  let lpFired = false;
  let startX = 0, startY = 0, startAt = 0, startTarget = null;

  function clearLP() {
    if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
  }

  function dispatchContextMenu(target, x, y) {
    if (!target) return;
    target.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2
    }));
  }

  window.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    clearLP();
    lpFired = false;
    startX = e.clientX;
    startY = e.clientY;
    startAt = performance.now();
    startTarget = e.target;

    const ctxTarget = e.target?.closest?.('#pet, .mine-cell, .bin-row, #desktop');
    if (ctxTarget && !e.target.closest('input, textarea, select, button.mine-face, header')) {
      lpTimer = setTimeout(() => {
        lpTimer = null;
        lpFired = true;
        navigator.vibrate?.(18);
        dispatchContextMenu(ctxTarget === document.getElementById('desktop') ? e.target : ctxTarget, startX, startY);
      }, 420);
    }
  }, true);

  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch' || !lpTimer) return;
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) clearLP();
  }, true);

  window.addEventListener('pointerup', e => {
    if (e.pointerType !== 'touch') return;
    const hadTimer = !!lpTimer;
    clearLP();
    if (lpFired) {
      e.preventDefault();
      e.stopPropagation();
      lpFired = false;
      return;
    }
    const moved = Math.hypot(e.clientX - startX, e.clientY - startY);
    const elapsed = performance.now() - startAt;
    if (hadTimer || (moved <= 10 && elapsed < 380)) {
      const openTarget = startTarget?.closest?.('.app[data-open], #mail, #clock, .file');
      if (openTarget && !openTarget.hidden) {
        openTarget.dispatchEvent(new MouseEvent('dblclick', {
          bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY
        }));
      }
    }
    startTarget = null;
  }, true);

  window.addEventListener('pointercancel', clearLP, true);

  // Mobile helper bar ([菜单] + [安全退出]) + auto-fit newly opened windows on phones
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.className = 'web-mobile-bar';
    bar.innerHTML = '<button type="button" id="wb-menu">菜单</button><button type="button" id="wb-exit">安全退出</button>';
    document.body.appendChild(bar);

    bar.querySelector('#wb-menu').onclick = () => {
      const pet = document.getElementById('pet');
      const menu = document.getElementById('petmenu');
      if (pet && !pet.hidden) {
        const r = pet.getBoundingClientRect();
        pet.dispatchEvent(new MouseEvent('contextmenu', {
          bubbles: true, cancelable: true, clientX: Math.max(8, r.left - 165), clientY: Math.max(60, r.top - 8), button: 2
        }));
      } else {
        const desktop = document.getElementById('desktop');
        if (desktop && !desktop.hidden) {
          desktop.dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true, cancelable: true, clientX: Math.round(innerWidth * 0.45), clientY: Math.round(innerHeight * 0.45), button: 2
          }));
        } else if (menu) {
          menu.hidden = false;
        }
      }
    };
    bar.querySelector('#wb-exit').onclick = showExitScreen;

    const undoBtn = document.querySelector('#deskmenu [data-desk="undo"]');
    if (undoBtn) {
      undoBtn.addEventListener('touchstart', () => {
        undoBtn.dispatchEvent(new PointerEvent('pointerenter', { bubbles: false }));
      }, { passive: true });
    }

    const windowsEl = document.getElementById('windows');
    if (windowsEl) {
      const clampWin = win => {
        if (innerWidth > 768 || !win.classList?.contains('window')) return;
        const maxW = Math.max(220, innerWidth - 8);
        const maxH = Math.max(180, innerHeight - 86);
        const curW = parseFloat(win.style.width) || win.offsetWidth;
        const curH = parseFloat(win.style.height) || win.offsetHeight;
        win.style.width = Math.min(curW, maxW) + 'px';
        win.style.height = Math.min(curH, maxH) + 'px';
        win.style.left = Math.max(4, Math.round((innerWidth - Math.min(curW, maxW)) / 2)) + 'px';
        win.style.top = '40px';
      };
      new MutationObserver(muts => {
        for (const m of muts) {
          for (const node of m.addedNodes) clampWin(node);
        }
      }).observe(windowsEl, { childList: true });
    }
  });
})();