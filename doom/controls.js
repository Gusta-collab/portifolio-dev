/* Input for the single-player Chocolate Doom build shipped alongside this file. */
function bindDoomControls(canvas, pad, play) {
  const held = new Map();
  const boot = play.closest('#boot');
  const keyNumbers = {
    Enter: 13, Escape: 27, Backspace: 8, Space: 32, ShiftLeft: 16,
    ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40,
  };

  function send(type, code) {
    let key = code.replace(/^Key|^Digit/, '').toLowerCase();
    const number = keyNumbers[code] || key.toUpperCase().charCodeAt(0);
    if (code in keyNumbers) key = ({ Space: ' ', ShiftLeft: 'Shift' })[code] || code;
    canvas.dispatchEvent(new KeyboardEvent(type, {
      key, code, keyCode: number, which: number, bubbles: true, cancelable: true,
    }));
  }

  function hold(source, code) {
    if (held.has(source) || !code) return;
    if (![...held.values()].includes(code)) send('keydown', code);
    held.set(source, code);
  }

  function release(source) {
    const code = held.get(source);
    if (!code) return;
    held.delete(source);
    if (![...held.values()].includes(code)) send('keyup', code);
  }

  function tap(code) {
    hold('mouse', code);
    release('mouse');
  }

  // Symbols from the bundled WASM's DWARF data and menu_t in src/doom/m_menu.c.
  // Check the initialized MainDef layout before using addresses from this build.
  const symbols = {
    MainDef: 430152, ReadDef1: 430628, ReadDef2: 430676, actualheight: 482196,
    itemOn: 971660, currentMenu: 971664,
    menuactive: 971688, messageToPrint: 971692, saveStringEnter: 971704,
    gamestate: 967380, usergame: 969600,
  };
  let layoutOK = false;
  function menu() {
    const rt = window.Module;
    if (!rt?.HEAP32) return null;
    if (!layoutOK) {
      const firstItem = rt.HEAPU32[(symbols.MainDef + 8) / 4];
      layoutOK = rt.HEAP16[(symbols.MainDef + 16) / 2] === 97 &&
        String.fromCharCode(...rt.HEAPU8.subarray(firstItem + 2, firstItem + 9)) === 'M_NGAME';
      if (!layoutOK) return null;
    }
    if (!rt.HEAP32[symbols.menuactive / 4]) return null;
    const address = rt.HEAPU32[symbols.currentMenu / 4];
    if (!address || address + 24 > rt.HEAPU8.length) return null;
    return {
      x: rt.HEAP16[(address + 16) / 2], y: rt.HEAP16[(address + 18) / 2],
      count: rt.HEAP16[address / 2], items: rt.HEAPU32[(address + 8) / 4],
      help: address === symbols.ReadDef1 || address === symbols.ReadDef2,
      message: !!rt.HEAP32[symbols.messageToPrint / 4],
      editing: !!rt.HEAP32[symbols.saveStringEnter / 4],
    };
  }

  function playingLevel() {
    const heap = window.Module?.HEAP32;
    return layoutOK && heap[symbols.usergame / 4] !== 0 &&
      heap[symbols.gamestate / 4] === 0 && !heap[symbols.menuactive / 4];
  }

  const mouseHint = document.getElementById('mouseHint');
  const defaultHint = mouseHint.textContent;
  const supportsMouseLock = typeof canvas.requestPointerLock === 'function';
  let lockDeclined = false;
  function lockError() {
    lockDeclined = true;
    mouseHint.textContent = 'Captura bloqueada. Clique para tentar de novo ou use o analógico.';
  }
  canvas.addEventListener('pointerdown', async event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !playingLevel() ||
        document.pointerLockElement === canvas || !supportsMouseLock) return;
    // This first press captures the mouse. Subsequent presses reach Doom to fire.
    if (!lockDeclined) event.preventDefault();
    canvas.focus();
    try { await canvas.requestPointerLock(); } catch { lockError(); }
  });
  document.addEventListener('pointerlockerror', lockError);
  document.addEventListener('pointerlockchange', () => {
    lockDeclined = false;
    mouseHint.textContent = defaultHint;
  });

  function menuPoint(event) {
    // CSS contains the canvas inside its box. SDL can then letterbox its 320×200
    // image again inside the backing canvas to correct the pixels' aspect ratio.
    const rect = canvas.getBoundingClientRect();
    const cssScale = Math.min(rect.width / canvas.width, rect.height / canvas.height);
    const height = window.Module.HEAP32[symbols.actualheight / 4];
    const scale = cssScale * Math.min(canvas.width / 320, canvas.height / height);
    if (!(scale > 0) || height <= 0) return null;
    const x = 160 + (event.clientX - rect.left - rect.width / 2) / scale;
    const y = 100 + (event.clientY - rect.top - rect.height / 2) * 200 / (height * scale);
    return x >= 0 && x < 320 && y >= 0 && y < 200 ? { x, y } : null;
  }

  const menuButtons = new Set();
  function mouseInput(event) {
    if (event.type === 'mouseup') {
      // Pair the release with whoever handled the press, even after a menu change.
      if (menuButtons.delete(event.button)) {
        event.stopImmediatePropagation();
        event.preventDefault();
      }
      return;
    }
    if (event.target !== canvas) return;
    const current = menu();
    if (!current) {
      if (event.type === 'mousemove' && playingLevel() && supportsMouseLock &&
          !lockDeclined && document.pointerLockElement !== canvas) {
        event.stopImmediatePropagation();
      }
      return;
    }
    // Suppress the DOS relative-motion handler only while navigating a menu.
    event.stopImmediatePropagation();
    event.preventDefault();
    const click = event.type === 'mousedown';
    if (click) menuButtons.add(event.button);
    const point = menuPoint(event);
    if (!point) return;
    if (click && event.button === 2) {
      tap(current.message ? 'KeyN' : current.editing ? 'Escape' : 'Backspace');
      return;
    }
    if (click && event.button !== 0) return;
    if (current.message || current.editing || current.help) {
      if (click) tap(current.message ? 'KeyY' : 'Enter');
      return;
    }
    const row = Math.floor((point.y - current.y) / 16);
    if (point.x < current.x - 32 || row < 0 || row >= current.count) return;
    // menuitem_t has a 20-byte stride. Status <= 0 means a disabled row or spacer.
    if (window.Module.HEAP16[(current.items + row * 20) / 2] <= 0) return;
    window.Module.HEAP16[symbols.itemOn / 2] = row;
    if (click) tap('Enter');
  }
  for (const type of ['mousemove', 'mousedown', 'mouseup']) {
    window.addEventListener(type, mouseInput, { capture: true, passive: false });
  }

  // Each action has a menu key and a gameplay key from default.cfg.
  const bindings = {
    up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    left: ['ArrowLeft', 'KeyO'], right: ['ArrowRight', 'KeyP'],
    strafeLeft: ['ArrowLeft', 'KeyA'], strafeRight: ['ArrowRight', 'KeyD'],
    fire: ['Enter', 'Space'], use: ['Backspace', 'KeyE'],
    menu: ['Escape', 'Escape'], run: ['ShiftLeft', 'ShiftLeft'],
  };
  function actionKey(action, current) {
    if (current?.message && (action === 'fire' || action === 'Enter')) return 'KeyY';
    if (current?.message && action === 'use') return 'KeyN';
    if (current?.editing && action === 'use') return 'Escape';
    return bindings[action]?.[current ? 0 : 1] || action;
  }

  const stick = document.getElementById('stick');
  const thumb = document.getElementById('stickThumb');
  let stickPointer = null;
  let stickInMenu = false;

  function setStickKey(source, code) {
    if (held.get(source) === code) return;
    release(source);
    if (code) hold(source, code);
  }

  function resetStick() {
    if (stickPointer === null) return;
    const id = stickPointer;
    stickPointer = null;
    if (stick.hasPointerCapture(id)) stick.releasePointerCapture(id);
    for (const source of ['stick-x', 'stick-y', 'stick-run']) release(source);
    stick.classList.remove('active');
    thumb.style.transform = '';
  }

  function moveStick(event) {
    if (event.pointerId !== stickPointer) return;
    const rect = stick.getBoundingClientRect();
    const radius = (rect.width - thumb.offsetWidth) / 2;
    const dx = (event.clientX - rect.left - rect.width / 2) / radius;
    const dy = (event.clientY - rect.top - rect.height / 2) / radius;
    const limit = Math.max(1, Math.hypot(dx, dy));
    const x = dx / limit;
    const y = dy / limit;
    thumb.style.transform = `translate(${x * radius}px, ${y * radius}px)`;

    // In menus a diagonal selects just one direction. During play both axes can act.
    const horizontal = !stickInMenu || Math.abs(x) > Math.abs(y);
    const vertical = !stickInMenu || !horizontal;
    const xThreshold = held.has('stick-x') ? 0.26 : 0.42;
    const yThreshold = held.has('stick-y') ? 0.26 : 0.42;
    const xAction = x < 0 ? 'left' : 'right';
    const yAction = y < 0 ? 'up' : 'down';
    const mode = stickInMenu ? 0 : 1;
    setStickKey('stick-x', horizontal && Math.abs(x) >= xThreshold ? bindings[xAction][mode] : null);
    setStickKey('stick-y', vertical && Math.abs(y) >= yThreshold ? bindings[yAction][mode] : null);
    setStickKey('stick-run', !stickInMenu && Math.abs(y) >= 0.85 ? 'ShiftLeft' : null);
  }

  stick.addEventListener('pointerdown', event => {
    if (stickPointer !== null || event.button !== 0) return;
    event.preventDefault();
    canvas.focus();
    stickPointer = event.pointerId;
    stickInMenu = !!menu();
    stick.setPointerCapture(stickPointer);
    stick.classList.add('active');
    moveStick(event);
  });
  stick.addEventListener('pointermove', moveStick);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stick.addEventListener(type, event => { if (event.pointerId === stickPointer) resetStick(); });
  }

  const touchActions = {
    KeyQ: 'strafeLeft', KeyE: 'strafeRight', Control: 'fire', Space: 'use',
  };
  for (const button of pad.querySelectorAll('[data-key]')) {
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      canvas.focus();
      const action = touchActions[button.dataset.key] || button.dataset.key;
      hold(event.pointerId, actionKey(action, menu()));
      button.classList.add('on');
    });
    button.addEventListener('lostpointercapture', event => {
      release(event.pointerId);
      button.classList.remove('on');
    });
  }
  const run = document.getElementById('runToggle');
  run.addEventListener('click', () => {
    if (held.has('run')) release('run');
    else hold('run', 'ShiftLeft');
    run.classList.toggle('on', held.has('run'));
  });

  const buttons = Object.entries({
    0: 'fire', 1: 'use', 4: 'strafeLeft', 5: 'strafeRight', 7: 'fire',
    9: 'menu', 10: 'run', 12: 'up', 13: 'down', 14: 'left', 15: 'right',
  });
  const directions = [
    [0, -1, 'left'], [0, 1, 'right'], [1, -1, 'up'], [1, 1, 'down'],
  ];
  let previous = new Set();
  function poll() {
    requestAnimationFrame(poll);
    if (document.hidden || !document.hasFocus()) return;
    const current = menu();
    const playing = playingLevel();
    const locked = document.pointerLockElement === canvas;
    canvas.toggleAttribute('data-menu', !!current);
    canvas.toggleAttribute('data-playing', playing);
    mouseHint.toggleAttribute('hidden', !playing || locked || !supportsMouseLock);
    if (!playing && locked) document.exitPointerLock();
    if (stickPointer !== null && stickInMenu !== !!current) resetStick();
    const controller = Array.from(navigator.getGamepads?.() || [])
      .find(device => device?.connected && device.mapping === 'standard');
    const next = new Set();
    if (controller) {
      for (const [index, action] of buttons) {
        if (controller.buttons[index]?.pressed) next.add(action);
      }
      for (const [index, sign, action] of directions) {
        const threshold = previous.has(action) ? 0.35 : 0.60;
        if (controller.axes[index] * sign >= threshold) next.add(action);
      }
    }
    for (const action of previous) {
      if (!next.has(action)) release('pad-' + action);
    }
    const booting = !boot.classList.contains('hidden');
    for (const action of next) {
      if (previous.has(action)) continue;
      if (booting) {
        if (!play.disabled && (action === 'fire' || action === 'menu')) play.click();
      } else {
        hold('pad-' + action, actionKey(action, current));
      }
    }
    previous = next;
  }
  function clear() {
    resetStick();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    menuButtons.clear();
    for (const source of [...held.keys()]) release(source);
    for (const button of pad.querySelectorAll('.on')) button.classList.remove('on');
    previous.clear();
  }
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
  requestAnimationFrame(poll);
}
