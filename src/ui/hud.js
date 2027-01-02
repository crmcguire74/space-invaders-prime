// 🛩 Cockpit instruments and the holographic head-up display. All of it lives in 3D, so desktop and VR share one HUD
import * as THREE from 'three'
import { clockText, clamp, POWER } from '../core/rules.js'
import { createCabin } from './cabin.js'
import { V } from '../core/math.js'

const CY = '#7fe9ff', DIM = 'rgba(127,233,255,.45)', AMB = '#ffb25c', RED = '#ff5a44', WHT = '#eafcff'
const font = (px, w = 600) => `${w} ${px}px Oxanium, sans-serif`
const surface = (w, h, { flip = true } = {}) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d')
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = flip; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter
  return { c, g, t, w, h }
}
const text = (g, s, x, y, px, color = CY, align = 'left', w = 600) => { g.font = font(px, w); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y) }
const line = (g, pts, color = CY, w = 2) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
const bar = (g, x, y, w, h, v, color) => { g.fillStyle = 'rgba(127,233,255,.13)'; g.fillRect(x, y, w, h); g.fillStyle = color; const n = 20, s = w / n; for (let i = 0; i < n * clamp(v); i++) g.fillRect(x + i * s + 1, y, s - 3, h) }
export const wrap = (g, s, max) => s.split(' ').reduce((ls, w) => { const t = ls.at(-1) ? ls.at(-1) + ' ' + w : w; return g.measureText(t).width > max && ls.at(-1) ? [...ls, w] : [...ls.slice(0, -1), t] }, [''])

// 📏 Lines with real thickness, made from quads
const strokes = (segs, w) => {
  const p = []; segs.forEach(([x0, y0, x1, y1]) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; p.push(x0 + nx, y0 + ny, 0, x0 - nx, y0 - ny, 0, x1 - nx, y1 - ny, 0, x0 + nx, y0 + ny, 0, x1 - nx, y1 - ny, 0, x1 + nx, y1 + ny, 0) })
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
}
const arc = (r, a0, a1, n = 20) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; return [Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r] })
const holo = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, blending: THREE.AdditiveBlending })

export const createHud = assets => {
  const group = new THREE.Group(), D = 10
  // 🪟 Main plane
  const main = surface(1280, 720)
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 13.4 * 720 / 1280), new THREE.MeshBasicMaterial({ map: main.t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }))
  plane.position.set(0, .55, -D); plane.renderOrder = 60; plane.frustumCulled = false; group.add(plane)
  // 🎯 Reticle
  const reticle = new THREE.Group(); reticle.position.z = -D
  const mk = (geo, color, op) => { const m = new THREE.Mesh(geo, holo(color, op)); m.renderOrder = 62; m.frustumCulled = false; return m }
  const ring = mk(strokes([...arc(.34, .35, 1.22), ...arc(.34, 1.92, 2.79), ...arc(.34, 3.5, 4.36), ...arc(.34, 5.06, 5.93), [0, .2, 0, .34], [0, -.2, 0, -.34], [.2, 0, .34, 0], [-.2, 0, -.34, 0]], .022), CY, .95)
  const dot = mk(new THREE.CircleGeometry(.026, 12), WHT, 1), hitx = mk(strokes([[.1, .1, .21, .21], [-.1, .1, -.21, .21], [.1, -.1, .21, -.21], [-.1, -.1, -.21, -.21]], .035), '#ffffff', 1)
  reticle.add(ring, dot, hitx); group.add(reticle)
  // 🧭 Hit markers: a thick wedge on the side the shot came from. Blue when the shield took it, red when the hull did
  const wedge = (() => { const g = strokes([...arc(1.6, -.4, .4, 12), ...arc(1.77, -.24, .24, 8)], .12), tip = [1.88, .2, 0, 1.88, -.2, 0, 2.16, 0, 0]; return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...g.attributes.position.array, ...tip], 3)) })()
  const wounds = Array.from({ length: 5 }, () => { const m = mk(wedge, RED, 0); m.material.blending = THREE.NormalBlending; m.position.z = -D; m.visible = false; group.add(m); return { m, t: 0, dir: V(), big: 1 } })
  // 🔲 Target markers
  const corner = (s, k) => [[s, s, s - k, s], [s, s, s, s - k]].flatMap(([a, b, c, d]) => [[a, b, c, d], [-a, b, -c, d], [a, -b, c, -d], [-a, -b, -c, -d]])
  const geos = { box: strokes(corner(1, .45), .07), goal: strokes([[0, 1.25, 1.25, 0], [1.25, 0, 0, -1.25], [0, -1.25, -1.25, 0], [-1.25, 0, 0, 1.25]], .1), lock: strokes([...arc(1.35, 0, 6.283, 36), ...corner(1, .45)], .08), arrow: new THREE.ShapeGeometry(new THREE.Shape([[1, 0], [.1, .8], [.1, .34], [-.9, .34], [-.9, -.34], [.1, -.34], [.1, -.8]].map(([x, y]) => new THREE.Vector2(x, y)))), aim: strokes([...arc(1, 0, 6.283, 20)], .22), lead: strokes([...arc(1, 0, 6.283, 18), [-.25, 0, .25, 0], [0, -.25, 0, .25]], .18) }
  const marks = Array.from({ length: 22 }, () => { const m = mk(geos.box, CY, .9); m.visible = false; group.add(m); return m })
  // 📻 Comms panel, used in VR
  const comm = surface(1024, 200), commMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2 * 200 / 1024), new THREE.MeshBasicMaterial({ map: comm.t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }))
  commMesh.position.set(0, 4.85, -D); commMesh.renderOrder = 61; commMesh.visible = false; group.add(commMesh)

  // 🛩 Cockpit model with three live screens
  const cockpit = assets.make('cockpit'), scr = { L: surface(640, 344, { flip: false }), C: surface(512, 414, { flip: false }), R: surface(640, 344, { flip: false }) }
  const sticks = {}, soft = new Map()
  cockpit.traverse(o => {
    const k = /^screen([CLR])/.exec(o.name)?.[1]
    if (o.isMesh && k) o.material = new THREE.MeshBasicMaterial({ map: scr[k].t, toneMapped: false, side: THREE.DoubleSide, fog: false })
    else if (o.isMesh) { if (!soft.has(o.material)) { const m = o.material.clone(); m.fog = false; if (m.isMeshBasicMaterial) m.color.setScalar(.8); if (m.isMeshStandardMaterial) { m.envMapIntensity = .75 } soft.set(o.material, m) } o.material = soft.get(o.material) }
    if (/^stick[LR]$/.test(o.name)) sticks[o.name.at(-1)] = o
  })
  const rest = Object.fromEntries(Object.entries(sticks).map(([k, o]) => [k, o.quaternion.clone()]))
  const lamp = new THREE.PointLight('#8fdcff', .5, 2.4, 1.6); lamp.position.set(0, -.05, -.45); cockpit.add(lamp); cockpit.position.y = -.1

  const cabin = createCabin(cockpit, assets)
  // 📐 In a headset the cockpit has to be the size of a real one. It was modelled large, which a flat screen hides: 58% gives 25 cm screens, a dashboard 57 cm away and walls an arm's reach apart.
  // Shrinking around the pilot's eye changes nothing on a flat screen. The gloves were modelled at life size, so they keep it.
  // The sight hangs 10 m out. Struts must cover it, or the eyes read the cockpit as larger and further than that
  const head = { on: false, size: 1 }, far = () => [plane, commMesh, ring, dot, hitx, ...marks, ...wounds.map(w => w.m)]
  const headset = (on, size = .58) => {
    Object.assign(head, { on, size: on ? size : 1 }); cockpit.scale.setScalar(head.size); cockpit.position.y = -.1 * head.size; lamp.distance = 2.4 * head.size
    Object.entries(sticks).forEach(([k, o]) => { const m = k === 'L' ? -1 : 1; o.scale.setScalar(on ? .9 / size : 1); on ? o.position.set(m * .3 / size, -.53 / size, -.27 / size) : o.position.set(m * .43, -.72, -.5) }); far().forEach(m => { m.material.depthTest = on }); commMesh.position.y = on ? 3.05 : 4.85; commMesh.scale.setScalar(on ? .84 : 1)
  }
  const state = { gs: 100, gh: 100, t: 0, turn: 0, hit: 0, kill: 0, aspect: 1 }

  // 🧾 Head-up text: compass, throttle arc, target panel, objective
  const drawMain = s => {
    const { g, w, h } = main; g.clearRect(0, 0, w, h); g.shadowColor = 'rgba(0,8,16,.95)'; g.shadowBlur = 7
    const cx = w / 2, hd = ((s.heading % 360) + 360) % 360
    for (let a = Math.ceil((hd - 32) / 5) * 5; a <= hd + 32; a += 5) { const x = cx + (a - hd) * 7, big = a % 15 === 0; line(g, [[x, 34], [x, big ? 50 : 42]], DIM, 2); if (big) text(g, { 0: 'N', 90: 'E', 180: 'S', 270: 'W', 360: 'N' }[(a + 360) % 360] ?? String((a + 360) % 360).padStart(3, '0'), x, 20, 17, DIM, 'center') }
    line(g, [[cx - 7, 60], [cx, 52], [cx + 7, 60]], CY, 3)
    // 🌫 Soft dark plates keep the words readable against ice, suns and the passage
    const plate = (x, y, pw, ph, a = .5) => { const f = g.createLinearGradient(x, 0, x + pw, 0); [[0, 0], [.14, a], [.86, a], [1, 0]].forEach(([k, v]) => f.addColorStop(k, `rgba(2,10,16,${v})`)); g.fillStyle = f; g.fillRect(x, y, pw, ph) }
    plate(cx - 408, 304, 128, 148, .42); plate(cx + 280, 304, 128, 204, .42)
    // ❤️ Life on the left of the sight, flying on the right. The pale part of a bar is what the last hits took
    const gauge = (sx, r, lw, v, color, ghost = 0) => { const a0 = sx < 0 ? Math.PI * .76 : Math.PI * .24, a1 = sx < 0 ? Math.PI * 1.24 : -Math.PI * .24, to = k => a0 + (a1 - a0) * clamp(k), draw = (k, c) => { if (k <= 0) return; g.strokeStyle = c; g.beginPath(); g.arc(cx, 380, r, a0, to(k), sx > 0); g.stroke() }; g.lineWidth = lw; draw(1, 'rgba(4,14,22,.55)'); draw(1, 'rgba(127,233,255,.16)'); if (ghost > v) draw(ghost, '#fff1e6'); draw(v, color) }
    const { shield, hull } = s.vit, beat = Math.sin(state.t * 9) > -.2, hue = hull < 30 ? RED : hull < 60 ? AMB : '#8dffae'
    gauge(-1, 266, 13, shield / 100, CY, state.gs / 100); gauge(-1, 246, 17, hull / 100, hull < 30 && !beat ? '#8a1e12' : hue, state.gh / 100)
    const stat = (sx, y, label, val, c, px = 36) => { const al = sx < 0 ? 'right' : 'left'; text(g, label, cx + sx * 292, y - 27, 16, 'rgba(234,252,255,.8)', al, 700); text(g, val, cx + sx * 292, y, px, c, al, 700) }
    stat(-1, 346, 'SHIELD', shield > 0 ? String(Math.ceil(shield)) : 'DOWN', shield > 0 ? CY : beat ? RED : '#8a1e12'); stat(-1, 428, 'HULL', String(Math.ceil(hull)), hull < 30 && !beat ? '#c23a28' : hue, 44)
    gauge(1, 266, 9, s.vit.energy / 100, s.vit.energy < 25 ? RED : CY); gauge(1, 250, 6, s.speed / 330, s.boosting ? AMB : 'rgba(234,252,255,.75)')
    stat(1, 346, s.boosting ? 'BOOST' : 'SPEED', String(Math.round(s.speed * 3.6 * 2.4)), WHT, 28); stat(1, 418, 'ENERGY', String(Math.round(s.vit.energy)), s.vit.energy < 25 ? RED : CY, 28); stat(1, 486, 'POWER', POWER[s.power].label.toUpperCase(), s.power === 'even' ? 'rgba(234,252,255,.75)' : AMB, 24)
    // objective
    g.save(); if (s.xr) g.translate(0, 62) // the radio panel sits above it in the headset
    if (!s.coach?.card) { g.font = font(18, 500); plate(0, 74, 390, (s.tip ? (s.stageBar != null ? 86 : 68) + wrap(g, s.tip, 290).length * 23 : 76), .46); text(g, s.objective, 40, 96, 25, WHT, 'left', 700); if (s.progress) text(g, s.progress, 40, 126, 20, AMB) }
    if (s.tip && !s.coach?.card) { g.font = font(18, 500); wrap(g, s.tip, 290).forEach((l, i) => text(g, l, 40, (s.stageBar != null ? 172 : 154) + i * 23, 18, 'rgba(234,252,255,.85)', 'left', 500)) }
    if (s.stageBar != null && !s.coach?.card) bar(g, 40, 142, 230, 7, s.stageBar, s.stageBarColor ?? AMB)
    g.restore()
    plate(w - 180, 76, 180, s.score.combo > 1 ? 96 : 68, .42); text(g, 'T-' + clockText(s.clock), w - 40, 96, 22, s.timer != null && s.timer < 12 ? RED : WHT, 'right', 700)
    text(g, s.score.points.toLocaleString('en-US'), w - 40, 126, 20, CY, 'right'); if (s.score.combo > 1) text(g, `x${s.score.combo}`, w - 40, 154, 22, AMB, 'right', 700)
    if (s.timer != null) text(g, s.timer.toFixed(1), cx, 92, 34, s.timer < 8 ? RED : AMB, 'center', 700)
    // ammo, which the cockpit screens show in first person
    if (s.chase) { text(g, `MISSILES ${s.vit.missiles}   EMP ${s.vit.emp}`, w - 40, 664, 19, AMB, 'right') }
    if (s.target) { const x = w - 40, y = s.chase ? 560 : 400; plate(x - 230, y - 18, 270, 70, .42); text(g, s.target.name.toUpperCase(), x, y, 18, s.target.boss ? RED : WHT, 'right', 700); bar(g, x - 190, y + 15, 190, 7, s.target.hp, s.target.shielded ? '#8a7bff' : RED); if (s.target.guard) bar(g, x - 190, y + 6, 190, 5, s.target.guard, '#ff9ad0'); text(g, `${Math.round(s.target.dist)} m${s.target.shielded || s.target.guard ? '  SHIELDED' : ''}`, x, y + 38, 16, DIM, 'right') }
    if (s.warning && Math.floor(state.t * 3.2) % 2 === 0) { g.shadowColor = 'rgba(255,70,40,.8)'; text(g, s.warning, cx, s.chase ? 560 : 500, 26, RED, 'center', 700) }
    if (s.pop) { const k = Math.min(1, s.pop.t * 3), up = (1 - Math.min(1, (1.5 - s.pop.t) * 6)) * 14; g.globalAlpha = k; text(g, s.pop.pts, cx, 452 + up, 34, AMB, 'center', 700); text(g, s.pop.text, cx, 482 + up, 20, WHT, 'center', 600); g.globalAlpha = 1 }
    if (s.xr && s.coach) { const c = s.coach, w0 = 560, x = cx - w0 / 2, y = 150; g.shadowBlur = 0; g.fillStyle = 'rgba(2,10,16,.78)'; g.fillRect(x, y, w0, 150); g.fillStyle = AMB; g.fillRect(x, y + 146, w0 * clamp(c.k ?? 0), 4); text(g, c.title, cx, y + 32, 30, WHT, 'center', 700); if (c.keys) text(g, c.keys.xr ?? '', cx, y + 74, 28, AMB, 'center', 700); g.font = font(19, 500); wrap(g, c.tip, w0 - 50).slice(0, c.keys ? 1 : 3).forEach((l, i) => text(g, l, cx, y + (c.keys ? 114 : 76) + i * 25, 19, WHT, 'center', 500)) }
    // 🧭 One plain sentence: what to do right now. And the name of whatever the sight rests on
    const tell = s.guide?.text, busy = s.banner && s.bannerT > 0 || s.timer != null && s.timer < 8; if (tell && !s.coach && !busy) { const gp = s.xr ? 30 : 25; g.font = font(gp, 700); const tw = g.measureText(tell).width + 44; g.shadowBlur = 0; g.fillStyle = 'rgba(2,10,16,.66)'; g.fillRect(cx - tw / 2, 196, tw, 44); g.fillStyle = s.guide.gold ? '#ffd24a' : s.guide.at ? RED : CY; g.fillRect(cx - tw / 2, 196, 5, 44); text(g, tell, cx, 219, gp, WHT, 'center', 700); g.shadowBlur = 7 }
    if (s.seen && !s.pop) text(g, s.seen, cx, 470, 20, 'rgba(234,252,255,.9)', 'center', 600)
    if (s.banner && !(s.xr && s.coach)) { g.globalAlpha = clamp(s.bannerT); text(g, s.banner.toUpperCase(), cx, 218, 32, WHT, 'center', 700); g.globalAlpha = 1 }
    main.t.needsUpdate = true
  }
  const frame = ({ g, w, h }, title) => { g.fillStyle = '#020a10'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(95,227,255,.35)'; g.lineWidth = 2; g.strokeRect(8, 8, w - 16, h - 16); text(g, title, 30, 40, 20, CY, 'left', 700); line(g, [[30, 58], [w - 30, 58]], 'rgba(95,227,255,.25)', 2) }
  // 📡 Centre screen: where everything is. You are the white arrow, and up is straight ahead
  const drawRadar = s => {
    const S = scr.C, { g, w, h } = S, cx = w / 2, cy = 214, R = 138, n = s.blips.filter(b => b.c !== '#ffd24a').length, beat = .5 + .5 * Math.sin(state.t * 7); frame(S, s.jam ? 'RADAR JAMMED' : 'RADAR'); text(g, n ? `${n} ${n === 1 ? 'ENEMY' : 'ENEMIES'}` : 'CLEAR', w - 30, 40, 22, n ? RED : '#8dffae', 'right', 700)
    g.fillStyle = 'rgba(127,233,255,.16)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, -Math.PI / 2 - .62, -Math.PI / 2 + .62); g.closePath(); g.fill(); text(g, 'AHEAD', cx, cy - R + 20, 15, 'rgba(234,252,255,.75)', 'center', 700)
    ;[1, .55].forEach(k => { g.strokeStyle = 'rgba(95,227,255,.4)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R * k, 0, 6.3); g.stroke() })
    if (s.jam) for (let i = 0; i < 90; i++) { const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * R; g.fillStyle = `rgba(200,160,255,${Math.random() * .6})`; g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 6, 3) }
    s.blips.filter(b => !s.jam || b.on).forEach(b => { const d = Math.hypot(b.x, b.z), k = Math.min(1, d / 1500) ** .6 * R / (d || 1), x = cx + b.x * k, y = cy + b.z * k, z = b.big || b.on ? 9 : 7; g.fillStyle = g.strokeStyle = b.c; if (b.on) { line(g, [[cx, cy], [x, y]], b.c, 3); g.lineWidth = 3; g.beginPath(); g.arc(x, y, 14 + beat * 6, 0, 6.3); g.stroke() } g.beginPath(); b.c === '#ffd24a' ? (g.moveTo(x, y - z - 2), g.lineTo(x + z + 2, y), g.lineTo(x, y + z + 2), g.lineTo(x - z - 2, y)) : g.arc(x, y, z, 0, 6.3); g.fill() })
    g.fillStyle = WHT; g.beginPath(); g.moveTo(cx, cy - 15); g.lineTo(cx + 11, cy + 11); g.lineTo(cx, cy + 5); g.lineTo(cx - 11, cy + 11); g.fill()
    const q = s.guide; text(g, q?.at ? `${q.gold ? 'GOAL' : 'ENEMY'} ${q.side.toUpperCase()}` : n ? '' : 'NO ENEMIES', cx, h - 32, 27, q?.gold ? '#ffd24a' : q?.at ? RED : DIM, 'center', 700); S.t.needsUpdate = true
  }
  // 🛡 Left screen: how the ship is doing, in numbers you can read at a glance
  const drawShip = s => {
    const S = scr.L, { g, w } = S, cx = 138, cy = 196; frame(S, 'YOUR SHIP'); g.save(); g.translate(cx, cy); g.scale(.78, .78); g.translate(-cx, -cy)
    const hue = s.vit.hull < 35 ? RED : s.vit.hull < 70 ? AMB : CY; g.strokeStyle = hue; g.lineWidth = 3; g.fillStyle = 'rgba(95,227,255,.08)'; g.beginPath()
    const P = [[0, -112], [14, -70], [20, -28], [52, 10], [132, 52], [134, 68], [58, 58], [44, 92], [22, 84], [0, 92]]; P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](cx + x, cy + y)); [...P].reverse().forEach(([x, y]) => g.lineTo(cx - x, cy + y)); g.closePath(); g.fill(); g.stroke()
    // burns, where they really are on the ship
    s.spots.forEach(({ x, z, k }) => { const px = cx + x * 14, py = cy + 6 + z * 15, r = 16 + k * 34, a = g.createRadialGradient(px, py, 0, px, py, r); a.addColorStop(0, `rgba(255,70,40,${.5 + k * .5})`); a.addColorStop(1, 'rgba(255,70,40,0)'); g.fillStyle = a; g.fillRect(px - r, py - r, r * 2, r * 2) })
    g.restore()
    ;[['SHIELD', s.vit.shield, CY], ['HULL', s.vit.hull, s.vit.hull < 35 ? RED : '#9dffb8'], ['ENERGY', s.vit.energy, AMB]].forEach(([n, v, c], i) => { const y = 92 + i * 68; text(g, n, 282, y, 24, WHT, 'left', 700); text(g, `${Math.ceil(v)}`, 612, y, 36, c, 'right', 700); bar(g, 282, y + 21, 330, 14, v / 100, c) })
    text(g, `POWER: ${POWER[s.power].label.toUpperCase()}`, 282, 302, 24, s.power === 'even' ? DIM : AMB, 'left', 700); S.t.needsUpdate = true
  }
  // 🔫 Right screen
  const drawArms = s => {
    const S = scr.R, { g, w } = S; frame(S, '')
    ;[['LASER', '∞', 1, CY], ['MISSILE', s.vit.missiles, s.vit.missiles / 24, AMB], ['EMP', s.vit.emp, s.vit.emp / 5, '#b79bff']].forEach(([n, v, k, c], i) => { const y = 94 + i * 62; text(g, n, 44, y, 23, WHT); text(g, String(v), 300, y, 28, c, 'right', 700); bar(g, 44, y + 20, 256, 9, k, c) })
    line(g, [[326, 62], [326, 320]], 'rgba(95,227,255,.25)', 2); text(g, 'TARGET', 350, 84, 18, DIM)
    if (s.target) { text(g, s.target.name.toUpperCase(), 350, 112, 24, RED, 'left', 700); bar(g, 350, 134, 262, 14, s.target.hp, RED); text(g, `${Math.round(s.target.dist)} M`, 350, 172, 22, WHT) } else text(g, 'NONE', 350, 112, 24, DIM)
    if (s.guide?.at) text(g, s.guide.side.toUpperCase(), 350, 200, 21, s.guide.gold ? '#ffd24a' : RED, 'left', 700); text(g, 'SCORE', 350, 236, 18, DIM); text(g, s.score.points.toLocaleString('en-US'), 350, 264, 28, WHT, 'left', 700); text(g, `KILLS ${s.score.kills}`, 350, 292, 20, CY); text(g, `COMBO x${s.score.combo}`, 44, 292, 20, AMB); S.t.needsUpdate = true
  }

  // 📺 Screens tear when the ship is hit, and keep tearing when it is failing
  const tear = ({ g, w, h, t }, k) => { for (let i = 0; i < k * 9; i++) { const y = Math.random() * h, n = 4 + Math.random() * 26, d = (Math.random() - .5) * 70 * k; g.drawImage(g.canvas, 0, y, w, n, d, y, w, n); g.fillStyle = `rgba(160,235,255,${Math.random() * .25 * k})`; g.fillRect(0, y, w, n * .3) } t.needsUpdate = true }
  const E = new THREE.Euler(), Q = new THREE.Quaternion()
  const P = V(), P2 = V(), pickScreen = () => scr['LCR'[Math.floor(Math.random() * 3)]]
  // 🔁 mark list: {dir: rig-local direction, size, kind, color, arrow}
  const placeMarks = (list, eye) => {
    let n = 0
    const put = (geo, x, y, s, color, rot = 0, op = .9) => { const m = marks[n++]; if (!m) return; m.geometry = geo; m.position.set(x, y, -D); m.scale.setScalar(s); m.rotation.z = rot; m.material.color.set(color); m.material.opacity = op; m.visible = true }
    for (const k of list) {
      const z = -k.dir.z, rx = k.dir.x / Math.max(.001, z), ry = k.dir.y / Math.max(.001, z), off = z <= 0 || Math.abs(rx) > state.limX || ry > .62 || ry < -.5
      if (!off) k.only || put(geos[k.kind], eye.x + rx * D, eye.y + ry * D, clamp(k.size * D, k.kind === 'aim' ? .09 : .2, k.kind === 'goal' ? 1.1 : 2.2), k.color)
      else if (k.arrow) { const a = Math.atan2(k.dir.y, k.dir.x); put(geos.arrow, eye.x + Math.cos(a) * 2.05 * state.k, eye.y + Math.sin(a) * 2.05 * state.k, .5 + .1 * Math.sin(state.t * 8), k.color, a, 1) }
    }
    for (; n < marks.length; n++) marks[n].visible = false
  }
  const update = (dt, s, input, { eye = P, every = 1 / 24, aspect = 1.78, xr = false }) => {
    state.t += dt; state.acc = (state.acc ?? 0) + dt; state.limX = xr ? .68 : Math.min(.95, .68 * aspect)
    const k = state.k = Math.min(1, aspect / 1.62) * (head.on ? .84 : 1); plane.scale.setScalar(k); plane.position.y = .55 * k
    placeMarks(s.marks, eye)
    state.hit = Math.max(0, state.hit - dt * 6); state.kill = Math.max(0, state.kill - dt * 3)
    state.gs = s.vit.shield > state.gs ? s.vit.shield : Math.max(s.vit.shield, state.gs - dt * 38); state.gh = s.vit.hull > state.gh ? s.vit.hull : Math.max(s.vit.hull, state.gh - dt * 22)
    wounds.forEach(o => { o.t = Math.max(0, o.t - dt); o.m.visible = o.t > 0; if (!o.m.visible) return; P2.copy(o.dir).applyQuaternion(s.inv); o.m.rotation.z = Math.atan2(P2.y, P2.x); o.m.position.set(eye.x, eye.y, -D); o.m.scale.setScalar(o.big * (1 + Math.max(0, o.t - 1.2) * .5)); o.m.material.opacity = Math.min(1, o.t * 1.6) })
    const ill = s.vit.hull < 30 ? .5 + .5 * Math.sin(state.t * 5) : 0; lamp.color.set(s.hurtT > .1 && !s.hurtHull ? '#5fd0ff' : s.hurtT > .1 || ill ? '#ff4a2a' : '#8fdcff'); lamp.intensity = (.5 + s.hurtT * 2.4 + ill * 1.3) * head.size ** 1.6
    if (cockpit.visible) cabin.update(dt, s)
    hitx.visible = state.hit > 0 || state.kill > 0; hitx.material.color.set(state.kill > 0 ? RED : WHT); hitx.scale.setScalar(1 + state.kill * .9); ring.material.color.set(s.lock >= 1 ? RED : s.onTarget ? AMB : CY); ring.rotation.z = s.lock > 0 && s.lock < 1 ? state.t * 4 : 0
    if (state.acc > every) { state.acc = 0; const i = state.turn++ % 4; i % 2 === 0 ? drawMain(s) : cockpit.visible && [drawRadar, drawShip, drawRadar, drawArms][(state.turn >> 1) % 4](s); const k = Math.max(s.hurtT, s.vit.hull < 30 && Math.random() < .3 ? .4 : 0); if (k > .08 && cockpit.visible) tear(pickScreen(), k) }
    if (sticks.R) { const f = Math.exp(-dt * 12); state.p = (state.p ?? 0) * f + input.pitch * (1 - f); state.y = (state.y ?? 0) * f + input.yaw * (1 - f); state.r = (state.r ?? 0) * f + input.roll * (1 - f); state.th = (state.th ?? 0) * f + (input.boost ? 1 : input.throttle * .6) * (1 - f)
      sticks.R.quaternion.copy(rest.R).premultiply(Q.setFromEuler(E.set(state.p * .26, 0, state.y * .26))); sticks.L.quaternion.copy(rest.L).premultiply(Q.setFromEuler(E.set(-state.th * .28, 0, state.r * .24))) }
  }
  const comms = (line, xr) => {
    commMesh.visible = !!line && !!xr; if (!commMesh.visible) return
    const { g, w, h } = comm; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(2,10,16,.72)'; g.fillRect(0, 0, w, h); g.fillStyle = line.color; g.fillRect(0, 0, 6, h); text(g, line.who, 30, 34, 26, line.color, 'left', 700); g.font = font(31, 500); wrap(g, line.text, w - 60).forEach((l, i) => text(g, l, 30, 82 + i * 38, 31, WHT, 'left', 500)); comm.t.needsUpdate = true
  }
  return Object.freeze({ group, cockpit, update, comms, hit: () => { state.hit = 1 }, hurt: (dir, hull, dmg) => { const o = wounds.find(w => w.t > 0 && w.dir.dot(dir) > .9) ?? wounds.reduce((a, b) => (b.t < a.t ? b : a)); o.dir.copy(dir); o.t = 1.5; o.big = .92 + Math.min(.22, dmg / 90); o.m.material.color.set(hull ? '#ff3b22' : '#58ccff') }, killed: () => { state.kill = 1 }, headset, show: v => { group.visible = v } })
}
