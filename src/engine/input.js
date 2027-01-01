// 🎮 Turns keyboard, mouse, gamepad, touch and VR controllers into one frozen intent per frame
import { clamp } from '../core/rules.js'
const dead = (v, d = .14) => (Math.abs(v) < d ? 0 : Math.sign(v) * (Math.abs(v) - d) / (1 - d))
const curve = v => Math.sign(v) * Math.abs(v) ** 1.45
export const IDLE = Object.freeze({ pitch: 0, yaw: 0, roll: 0, throttle: 0, set: null, boost: false, fire: false, missile: false, emp: false, target: false, look: null, view: false, skip: false, pause: false, recenter: false, power: null, device: 'mouse' })

export const createInput = (canvas, touchRoot) => {
  const keys = new Set(), edge = new Set(), rest = new Map(), m = { dx: 0, dy: 0, l: false, seen: false }, touch = { x: 0, y: 0, on: false, id: null, held: new Set() }, held = {}
  const opts = { invert: false, sens: 1 }
  let device = 'mouse'
  addEventListener('keydown', e => { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code) && e.target === document.body) e.preventDefault(); if (!e.repeat) edge.add(e.code); keys.add(e.code); device = device === 'pad' || device === 'touch' ? 'mouse' : device })
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); m.l = false })
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; m.dx += e.movementX ?? 0; m.dy += e.movementY ?? 0; if (e.movementX || e.movementY) device = 'mouse' }) // 🖱 Only movement counts, never where the pointer rests, so a still mouse flies straight
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; e.button === 0 ? (m.l = true) : e.button === 2 ? edge.add('RMB') : edge.add('MMB') })
  addEventListener('pointerup', e => { if (e.button === 0) m.l = false }); canvas.addEventListener('contextmenu', e => e.preventDefault())

  // 👆 Touch: left thumb steers, right thumb has buttons
  const pad = touchRoot?.querySelector('.stick'), nub = pad?.firstElementChild
  const move = e => { const r = pad.getBoundingClientRect(), k = r.width / 2; touch.x = clamp((e.clientX - r.left - k) / k, -1, 1); touch.y = clamp((e.clientY - r.top - k) / k, -1, 1); nub.style.transform = `translate(${touch.x * k * .6}px,${touch.y * k * .6}px)` }
  pad?.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); touch.on = true; device = 'touch'; move(e) })
  pad?.addEventListener('pointermove', e => touch.on && move(e))
  ;['pointerup', 'pointercancel'].forEach(t => pad?.addEventListener(t, () => { touch.on = false; touch.x = touch.y = 0; nub.style.transform = '' }))
  touchRoot?.querySelectorAll('[data-act]').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); device = 'touch'; b.setPointerCapture(e.pointerId); touch.held.add(b.dataset.act); edge.add('T' + b.dataset.act) }); ['pointerup', 'pointercancel'].forEach(t => b.addEventListener(t, () => touch.held.delete(b.dataset.act))) })

  const once = (name, down) => { const r = down && !held[name]; held[name] = down; return r }
  const k = (...c) => c.some(x => keys.has(x)), hit = (...c) => c.some(x => edge.has(x))
  const flip = () => (opts.invert ? -1 : 1)

  // 🎯 Worn sticks rest a little off centre. What a stick reads when first seen is taken as its zero
  const axis = (id, v) => { if (!rest.has(id)) rest.set(id, Math.abs(v) < .3 ? v : 0); return v - rest.get(id) }
  const readPad = () => {
    const p = [...(navigator.getGamepads?.() ?? [])].find(g => g && g.connected && g.mapping === 'standard'); if (!p) return null
    const b = i => p.buttons[i]?.pressed, active = p.buttons.some(x => x.pressed) || p.axes.some(a => Math.abs(a) > .25); if (active) device = 'pad'
    return { yaw: -curve(dead(axis('p0' + p.id, p.axes[0]), .16)), pitch: -curve(dead(axis('p1' + p.id, p.axes[1]), .16)) * flip(), roll: -dead(p.axes[2]), throttle: -dead(p.axes[3]), boost: b(6) || b(10), fire: (p.buttons[7]?.value ?? 0) > .3 || b(0), missile: once('pm', b(5) || b(2)), emp: once('pe', b(3) || b(4)), target: once('pt', b(1)), view: once('pv', b(8)), power: once('p1', b(14)) ? 'engines' : once('p2', b(12)) ? 'guns' : once('p3', b(15)) ? 'shields' : once('p4', b(13)) ? 'even' : null, pause: once('pp', b(9)) }
  }
  // 🥽 Left controller: throttle and roll. Right controller: steer, fire
  const readXR = session => {
    const src = h => [...session.inputSources].find(i => i.handedness === h && i.gamepad)?.gamepad, L = src('left'), R = src('right'); if (!L && !R) return null
    const ax = (g, i) => g?.axes[i] ?? g?.axes[i - 2] ?? 0, b = (g, i) => !!g?.buttons[i]?.pressed, v = (g, i) => g?.buttons[i]?.value ?? 0
    return { yaw: -curve(dead(axis('x0', ax(R, 2)), .16)), pitch: -curve(dead(axis('x1', ax(R, 3)), .16)) * flip(), roll: -dead(ax(L, 2), .25), throttle: -dead(ax(L, 3), .2), fire: v(R, 0) > .25, missile: once('xm', v(L, 0) > .5), emp: once('xe', b(R, 4)), target: once('xt', b(R, 5)), boost: v(L, 1) > .4 || v(R, 1) > .4, pause: once('xp', b(L, 4)), power: once('xw', b(L, 5)) ? 'next' : null, recenter: once('xr', b(L, 3)) || once('xr2', b(R, 3)) }
  }
  const read = session => {
    let o
    if (session) o = { ...IDLE, ...readXR(session), device: 'xr' }
    else {
      const g = readPad(), ky = (k('ArrowLeft') ? 1 : 0) - (k('ArrowRight') ? 1 : 0), kp = ((k('ArrowDown') ? 1 : 0) - (k('ArrowUp') ? 1 : 0))
      const kb = { roll: (k('KeyA') ? 1 : 0) - (k('KeyD') ? 1 : 0), throttle: (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0), boost: k('ShiftLeft', 'ShiftRight'), fire: m.l || k('Space'), missile: hit('RMB', 'KeyF'), emp: hit('MMB', 'KeyE', 'KeyQ'), target: hit('KeyT', 'Tab'), view: hit('KeyC'), power: hit('Digit1') ? 'engines' : hit('Digit2') ? 'guns' : hit('Digit3') ? 'shields' : hit('Digit4') ? 'even' : null, skip: hit('Enter', 'NumpadEnter'), pause: hit('Escape', 'KeyP') }
      const look = m.dx || m.dy ? { x: m.dx * .0023 * opts.sens, y: m.dy * .0023 * opts.sens * flip() } : null; m.dx = m.dy = 0
      const t = device === 'touch' ? { yaw: -curve(touch.x), pitch: -curve(touch.y) * flip(), fire: touch.held.has('fire'), boost: touch.held.has('boost'), missile: hit('Tmissile'), emp: hit('Temp'), pause: hit('Tpause'), view: hit('Tview'), target: hit('Tfind'), power: hit('Tpower') ? 'next' : null, skip: hit('Tskip') } : null
      const a = { yaw: ky, pitch: kp * flip(), look, ...kb }
      const mix = (x, y) => ({ ...x, ...Object.fromEntries(Object.entries(y).filter(([, v]) => v)) })
      o = { ...IDLE, ...[a, t, g].filter(Boolean).reduce(mix), device }
    }
    edge.clear()
    return Object.freeze({ ...o, yaw: clamp(o.yaw, -1, 1), pitch: clamp(o.pitch, -1, 1) })
  }
  return Object.freeze({ read, opts, mouse: m, device: () => device, flush: () => { edge.clear(); m.l = false; m.dx = m.dy = 0; touch.held.clear() } })
}
