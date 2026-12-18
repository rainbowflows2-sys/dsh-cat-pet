(function () {
  'use strict'
  // Mobile extras for the Android WebView build: long-press menu + on-screen D-pad for trainings.

  // ---- 1) Long-press the pet => same menu as desktop right-click ----
  let pressTimer = null
  let pressX = 0
  let pressY = 0
  const findPet = (t) => (t && t.closest) ? t.closest('img[alt="绿猫"]') : null

  document.addEventListener('pointerdown', (e) => {
    if (!findPet(e.target)) return
    pressX = e.clientX
    pressY = e.clientY
    if (pressTimer) clearTimeout(pressTimer)
    pressTimer = setTimeout(() => {
      pressTimer = null
      const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: pressX, clientY: pressY })
      e.target.dispatchEvent(ev)
      try { if (navigator.vibrate) navigator.vibrate(15) } catch (_) { /* ignore */ }
    }, 550)
  }, true)
  const cancelPress = () => { if (pressTimer) { clearTimeout(pressTimer); pressTimer = null } }
  document.addEventListener('pointerup', cancelPress, true)
  document.addEventListener('pointercancel', cancelPress, true)
  document.addEventListener('pointermove', (e) => {
    if (pressTimer && (Math.abs(e.clientX - pressX) > 12 || Math.abs(e.clientY - pressY) > 12)) cancelPress()
  }, true)

  // ---- 2) On-screen D-pad (arrow keys) shown while the mini-game canvas is visible ----
  const pad = document.createElement('div')
  pad.id = 'gc-dpad'
  pad.style.cssText = [
    'position:fixed', 'right:14px', 'bottom:22px', 'z-index:2147483600', 'display:none',
    'grid-template-columns:repeat(3,52px)', 'grid-template-rows:repeat(2,52px)', 'gap:6px',
    'touch-action:none', 'user-select:none', '-webkit-user-select:none',
  ].join(';')

  const sendKey = (type, key) => {
    window.dispatchEvent(new KeyboardEvent(type, { key: key, code: key, bubbles: true, cancelable: true }))
  }
  const makeButton = (key, label, col, row) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.style.cssText = [
      'grid-column:' + col, 'grid-row:' + row, 'width:52px', 'height:52px', 'padding:0',
      'border-radius:14px', 'border:1px solid rgba(200,255,216,.55)',
      'background:rgba(15,59,46,.82)', 'color:#C8FFD8', 'font-size:20px', 'line-height:52px',
      'text-align:center', 'touch-action:none', 'user-select:none', '-webkit-user-select:none',
      '-webkit-tap-highlight-color:transparent',
    ].join(';')
    const down = (e) => {
      e.preventDefault()
      e.stopPropagation()
      b.style.background = 'rgba(200,255,216,.4)'
      sendKey('keydown', key)
    }
    const up = (e) => {
      e.preventDefault()
      b.style.background = 'rgba(15,59,46,.82)'
      sendKey('keyup', key)
    }
    b.addEventListener('pointerdown', down)
    b.addEventListener('pointerup', up)
    b.addEventListener('pointercancel', up)
    b.addEventListener('pointerleave', up)
    b.addEventListener('contextmenu', (e) => e.preventDefault())
    pad.append(b)
  }
  makeButton('ArrowUp', '▲', 2, 1)
  makeButton('ArrowLeft', '◀', 1, 2)
  makeButton('ArrowDown', '▼', 2, 2)
  makeButton('ArrowRight', '▶', 3, 2)

  const tick = () => {
    const dlg = document.querySelector('dialog.dsh-cat-game')
    if (!dlg) { pad.style.display = 'none'; return }
    if (pad.parentElement !== dlg) dlg.appendChild(pad)
    const canvas = dlg.querySelector('canvas')
    const visible = !!(dlg.open && canvas && canvas.getBoundingClientRect().width > 0)
    pad.style.display = visible ? 'grid' : 'none'
  }
  window.setInterval(tick, 300)
  tick()

  // Suppress the WebView's own long-press context menu everywhere except on the pet.
  document.addEventListener('contextmenu', (e) => {
    if (!findPet(e.target)) e.preventDefault()
  })

  // ---- 3) On a phone there is no space bar: reword the canvas prompt "按 空格键 开始" ----
  const origFillText = CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText = function (text, x, y, maxWidth) {
    if (typeof text === 'string') {
      text = text
        .replace('按 空格键 开始', '轻点画面开始')
        .replace('Press SPACE to start', 'Tap to start')
        .replace('スペースキーで開始', 'タップで開始')
    }
    // NOTE: 'use strict' means `arguments` is not aliased to `text`, so pass the replaced text explicitly.
    if (arguments.length >= 4) return origFillText.call(this, text, x, y, maxWidth)
    return origFillText.call(this, text, x, y)
  }

  // ---- 4) Android overlay bridge: report interactive state + pet rect ----
  const bridge = window.androidBridge
  const overlayPage = /[?&]overlay=1/.test(location.search || '')
  if (overlayPage) {
    // floating mode: the WebView window must be fully transparent
    document.documentElement.style.background = 'transparent'
    document.documentElement.style.backgroundColor = 'transparent'
    document.body.style.background = 'transparent'
    document.body.style.backgroundColor = 'transparent'
  }

  // Synthetic pointer events coming from the overlay touch-pad window.
  window.__androidPointer = function (type, x, y) {
    const names = { down: 'pointerdown', move: 'pointermove', up: 'pointerup' }
    const evName = names[type]
    if (!evName) return
    const el = document.elementFromPoint(x, y) || document.body
    el.dispatchEvent(new PointerEvent(evName, {
      bubbles: true, cancelable: true,
      clientX: x, clientY: y,
      pointerId: 101, pointerType: 'touch', isPrimary: true,
      button: 0, buttons: type === 'up' ? 0 : 1,
    }))
  }

  if (bridge && overlayPage) {
    const petImg = () => document.querySelector('img[alt="绿猫"]')
    const isFullInteraction = () => {
      const dlg = document.querySelector('dialog.dsh-cat-game')
      if (dlg && dlg.open) return true
      if (document.querySelector('.dsh-contract-shade, .dsh-restart-shade')) return true
      const img = petImg()
      const wrap = img && img.parentElement
      if (wrap && wrap.children[2]) {
        const menu = wrap.children[2]
        if (getComputedStyle(menu).display !== 'none' && (menu.innerText || '').trim()) return true
      }
      return false
    }
    let lastFull = null
    let lastRect = ''
    window.setInterval(() => {
      try {
        const full = isFullInteraction()
        if (full !== lastFull && typeof bridge.setInteractive === 'function') {
          lastFull = full
          bridge.setInteractive(full ? '1' : '0')
        }
        const img = petImg()
        if (img && typeof bridge.setPetRect === 'function') {
          const r = img.getBoundingClientRect()
          const key = Math.round(r.x) + ',' + Math.round(r.y) + ',' + Math.round(r.width) + ',' + Math.round(r.height)
          if (key !== lastRect) {
            lastRect = key
            bridge.setPetRect(Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height))
          }
        }
      } catch (err) { /* bridge unavailable */ }
    }, 250)
  }

  // ---- 5) "悬浮窗模式" chip (in-app page only) ----
  if (bridge && !overlayPage && bridge.startOverlay) {
    const chip = document.createElement('button')
    chip.id = 'gc-overlay-chip'
    chip.type = 'button'
    chip.style.cssText = [
      'position:fixed', 'left:12px', 'top:12px', 'z-index:2147483647',
      'padding:8px 12px', 'border-radius:999px',
      'border:1px solid rgba(200,255,216,.55)', 'background:rgba(15,59,46,.86)',
      'color:#C8FFD8', 'font-size:13px', 'line-height:1.2', 'white-space:nowrap',
      'cursor:pointer', 'touch-action:manipulation', '-webkit-tap-highlight-color:transparent',
    ].join(';')
    let overlayRunning = false
    const updateChip = () => {
      try {
        overlayRunning = typeof bridge.isOverlayRunning === 'function' ? !!bridge.isOverlayRunning() : false
      } catch (err) { overlayRunning = false }
      chip.textContent = overlayRunning ? '关闭悬浮窗' : '悬浮窗模式'
    }
    chip.addEventListener('click', (e) => {
      e.stopPropagation()
      e.preventDefault()
      updateChip()
      try {
        if (overlayRunning) bridge.stopOverlay(); else bridge.startOverlay()
      } catch (err) { /* ignore */ }
      setTimeout(updateChip, 500)
    })
    document.body.appendChild(chip)
    updateChip()
    window.setInterval(updateChip, 1500)
  }
})()
