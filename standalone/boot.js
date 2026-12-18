(function () {
  'use strict'
  const host = window.greenCatHost
  const report = (msg) => { try { if (host) host.log(msg) } catch (e) { /* ignore */ } }
  window.addEventListener('error', (e) => report('window error: ' + (e.message || e.error)))
  window.addEventListener('unhandledrejection', (e) => report('unhandled rejection: ' + ((e.reason && e.reason.message) || e.reason)))

  // Minimal React surface — the only React API used by client.js (PetRow row + its switch).
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
  }

  const mod = window.__catPetModule
  if (mod === undefined) { report('boot: module missing'); return }
  const plugin = mod.factory((name) => (name === 'react' ? React : {}))

  // DSH config form shim: always enabled, subscribers fire synchronously on change.
  const listeners = new Set()
  const formState = { value: { enabled: true }, status: 'ready' }
  const form = {
    getSnapshot: () => formState,
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn) },
    set: async (key, value) => {
      formState.value = Object.assign({}, formState.value, { [key]: value })
      for (const fn of Array.from(listeners)) { try { fn() } catch (e) { /* ignore */ } }
      return true
    },
  }

  const disposers = []
  const ctx = {
    configForms: { get: () => form },
    effect: (fn) => {
      try {
        const dispose = fn()
        if (typeof dispose === 'function') disposers.push(dispose)
      } catch (error) { report('effect error: ' + ((error && error.stack) || error)) }
    },
    locale: { register: () => () => {} },
    slots: {
      inject: (name, fn) => { try { fn() } catch (e) { /* the settings row is DSH-only */ } },
      register: () => () => {},
    },
    logger: console,
  }

  try {
    plugin.apply(ctx)
  } catch (error) {
    report('apply error: ' + ((error && error.stack) || error))
  }

  // ---- click-through: the window ignores the mouse unless the pointer is on the pet / menu / game ----
  let ignoring = true
  const applyIgnore = (next) => {
    if (next === ignoring) return
    ignoring = next
    try { if (host) host.setIgnore(next) } catch (e) { /* ignore */ }
  }
  const probe = (x, y) => {
    let el = null
    try { el = document.elementFromPoint(x, y) } catch (e) { /* ignore */ }
    const interactive = !!el && el !== document.documentElement && el !== document.body
    applyIgnore(!interactive)
  }
  window.addEventListener('mousemove', (event) => probe(event.clientX, event.clientY), true)
  window.addEventListener('pointermove', (event) => probe(event.clientX, event.clientY), true)
  report('boot ok; standalone=' + !!(host && host.isStandalone))
})()
