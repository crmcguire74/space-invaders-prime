// 🎬 Story scenes. A scene is a list of shots, and each shot is plain data: who is in it, where the camera goes, what is said
import * as THREE from 'three'
import VOICES from '../data/voices.json'
import { V, lookQuat, rand } from '../core/math.js'
import { clamp } from '../core/rules.js'
import { KIND } from '../engine/fx.js'
import { SPEAKERS } from '../data/tiers.js'

const NAMES = { ECHO: 'ECHO', 'THE PRIME': 'The Prime', VOSS: 'Voss', MARROW: 'Marrow' }
const vec = p => (p.isVector3 ? p : V(...p)), line = pts => (pts.length === 1 ? { at: () => vec(pts[0]).clone(), dir: () => V(0, 0, -1) } : (() => { const c = pts.length === 2 ? new THREE.LineCurve3(...pts.map(vec)) : new THREE.CatmullRomCurve3(pts.map(vec)); return { at: u => (u > 1 ? c.getPoint(1).addScaledVector(c.getTangent(1), (u - 1) * c.getLength()) : c.getPoint(Math.max(0, u))), dir: u => c.getTangent(clamp(u)) } })())
const secs = l => (VOICES[l.text]?.[1] ?? l.text.length / 14) + .35
const smoother = u => u * u * (3 - 2 * u)
// 🔥 Where each ship's engines sit, in its own metres: x, y, z, width
const ENGINES = { peregrine: [[2.5, 1, 5.3, 2.6], [-2.5, 1, 5.3, 2.6]], sovereign: [[0, 8, 300, 46], [112, 0, 300, 24], [-112, 0, 300, 24]], frigate: [[9, 0, 90, 12], [-9, 0, 90, 12]], freighter: [[6, 0, 51, 6], [-6, 0, 51, 6]] }

export const createCine = ({ game, stage, assets, fx, audio, ui }) => {
  const { G } = game, { scene, camera } = stage
  let run = null
  // 🌑 A lid over the lens, so cuts fade in a headset as well as on a screen
  const lid = new THREE.Mesh(new THREE.SphereGeometry(.45, 16, 12), new THREE.MeshBasicMaterial({ color: '#000', side: THREE.DoubleSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); lid.renderOrder = 70; lid.frustumCulled = false; lid.visible = false; camera.add(lid)
  // 🥽 Words in the headset hang in the air ahead
  const W = 1024, H = 320, pad = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = pad.getContext('2d'), tex = new THREE.CanvasTexture(pad); tex.colorSpace = THREE.SRGBColorSpace
  const words = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); words.position.set(0, -.85, -3.4); words.renderOrder = 72; words.visible = false; G.rig.add(words)
  let painted = ''
  const paint = (say, slate) => {
    const key = [say?.text, slate?.title].join('|'); if (key === painted) return; painted = key; g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 12
    const put = (t, y, px, c, w = 600) => { g.font = `${w} ${px}px Oxanium, sans-serif`; g.fillStyle = c; g.fillText(t, W / 2, y) }
    if (slate) { put(slate.kicker, 60, 34, '#ffb25c'); put(slate.title, 150, 92, '#eef3f6', 800); put(slate.sub, 205, 34, '#cfd8de', 400) }
    else if (say) { put(NAMES[say.who], 60, 34, SPEAKERS[say.who], 700); g.font = '400 38px Oxanium, sans-serif'; const rows = say.text.split(' ').reduce((a, w) => { const t = a.at(-1) ? a.at(-1) + ' ' + w : w; return g.measureText(t).width > W - 60 ? [...a, w] : [...a.slice(0, -1), t] }, ['']); rows.forEach((r, i) => put(r, 112 + i * 48, 38, '#eef3f6', 400)) }
    tex.needsUpdate = true
  }

  // 🎭 Put an actor on stage: one model, or a whole formation that flies the same path
  const enlist = (set, T) => a => {
    const objs = (a.n ?? [[0, 0, 0]]).map(off => { const o = a.make ? a.make() : assets.make(a.m); o.scale.setScalar(a.s ?? 1); a.cast && o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); set.add(o); return { o, off: vec(off), ph: rand(6) } })
    const path = line(a.path ?? [a.at ?? [0, 0, 0]]), [t0, t1] = a.span ?? [0, T], eng = a.flame && (ENGINES[a.m] ?? [[0, 0, a.tail ?? 8, a.wide ?? 4]])
    if (a.skin) objs.forEach(({ o }) => o.traverse(m => m.isMesh && a.skin(m)))
    const me = { a, objs, p: V(), q: new THREE.Quaternion(), dead: false, light: on => objs.forEach(({ o }) => o.traverse(m => { if (m.isMesh && (m.material === assets.materials.glow || m.material === assets.materials.dim)) m.material = assets.materials[on ? 'glow' : 'dim'] })), kill: (r = 14) => { if (me.dead) return; me.dead = true; objs.forEach(({ o }) => { o.visible = false }); fx.explode(me.p.clone(), r); audio.at('boom', me.p) } }
    if (a.dark) me.light(false)
    me.tick = (t, dt) => {
      if (me.dead) return; const on = t >= t0 - .01 && (t <= t1 || !a.span || !!a.stay); objs.forEach(({ o }) => { o.visible = on }); if (!on) return
      const u = (t - t0) / (t1 - t0), e = a.ease ? a.ease(clamp(u)) : u, d = path.dir(e), d2 = path.dir(Math.min(1, e + .05)); me.p.copy(path.at(e))
      if (a.path) { me.q.copy(lookQuat(d)); const turn = clamp(d.x * d2.z - d.z * d2.x, -.5, .5) * (a.bank ?? 5) + (a.roll?.(u) ?? 0); me.q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -turn)) } else me.q.setFromEuler(new THREE.Euler(...(a.rot ?? [0, 0, 0])))
      objs.forEach(({ o, off, ph }) => {
        o.position.copy(off).applyQuaternion(me.q).add(me.p); if (a.path) o.position.y += Math.sin(t * 1.3 + ph) * (a.sway ?? .3); o.quaternion.copy(me.q); if (a.spin) o.rotateOnAxis(V(.3, 1, .2).normalize(), a.spin * t + ph)
        if (eng) { const s = a.s ?? 1, back = V(0, 0, 1).applyQuaternion(me.q), hot = a.burn?.(t) ?? 1; eng.forEach(([x, y, z, w]) => { const p = V(x, y, z).multiplyScalar(s).applyQuaternion(me.q).add(o.position); fx.flame(p, back, w * s * (3.4 * hot + Math.sin(t * 47 + ph) * .2), w * s, a.flame, 1.5); fx.glow(p, w * s * 1.1, a.flame, .9 * hot) }) }
      })
    }
    return me
  }

  const open = shot => {
    const set = new THREE.Group(); scene.add(set); const w = G.world
    const c = { G, w, set, fx, audio, assets, stage, V, KIND, rand }, s = shot(c), talk = (s.lines ?? []).reduce((a, l) => { const t0 = a.length ? a.at(-1).t1 + .2 : s.wait ?? .7; return [...a, { l, t0, t1: t0 + secs(l) }] }, [])
    const T = Math.max(s.t ?? 5, (talk.at(-1)?.t1 ?? 0) + .6); w.root.visible = !s.alone; stage.blackout(!!s.dark); game.haze(!s.dark)
    c.actors = (s.cast ?? []).map(enlist(set, T)); const cam = line(s.cam), look = Array.isArray(s.look) ? line(s.look) : null
    run.now = { s, c, T, t: 0, set, talk, cam, look, said: -1, cues: [...(s.on ?? [])].sort((a, b) => a[0] - b[0]) }; fx.clear(); G.bolts = []
  }
  const close = () => { const n = run?.now; if (!n) return; n.set.removeFromParent(); n.set.traverse(o => o.userData.mine && o.geometry?.dispose()); n.s.end?.(n.c); run.now = null }
  const finish = () => { const r = run; if (!r) return; close(); run = null; fx.clear(); G.bolts = []; if (G.world) G.world.root.visible = true; stage.blackout(false); game.haze(true); G.cine = false; G.ship.p.copy(r.home.p); G.ship.q.copy(r.home.q); camera.up.set(0, 1, 0); if (camera.fov !== 52) { camera.fov = 52; camera.updateProjectionMatrix() } words.visible = false; ui.bars(false); ui.say(null); ui.slate(null); ui.skip(false); audio.hush(); r.done() }

  // ▶️ Play shots in order. A loop runs behind a menu: no bars, no words
  const play = (shots, { loop = false } = {}) => { stop(); return new Promise(done => { run = { shots, loop, done, i: 0, lid: 1, out: false, home: { p: G.ship.p.clone(), q: G.ship.q.clone() } }; G.cine = true; G.parked = true; G.view = 'free'; G.ship.v.set(0, 0, 0); if (!loop) { ui.bars(true); ui.skip(true) } open(shots[0]) }) }
  const stop = () => { if (run) { finish(); lid.material.opacity = 0; lid.visible = false } }
  const skip = () => { if (run && !run.loop) run.out = true }

  const M = new THREE.Matrix4(), E = new THREE.Euler()
  const update = dt => {
    if (!run) { if (lid.visible) { lid.material.opacity = Math.max(0, lid.material.opacity - dt * 2.2); lid.visible = lid.material.opacity > 0 } return }
    const n = run.now, { s, c, T } = n, before = n.t; n.t += dt; const t = n.t, u = clamp(t / T), { rig } = G, xr = !!G.xr
    while (n.cues.length && n.cues[0][0] <= t) n.cues.shift()[1](c, t)
    c.actors.forEach(a => a.tick(t, dt)); s.every?.(c, t, dt, u)
    // 📷 On a screen the camera moves. In a headset it holds still, level, and the world moves past
    const k = s.cut ? u : smoother(u), eye = n.cam.at(xr ? s.hold ?? .4 : s.linear ? u : k), at = typeof s.look === 'number' ? c.actors[s.look].p : typeof s.look === 'function' ? s.look(c, t, u) : n.look.at(k)
    rig.position.copy(s.follow != null && !xr ? eye.add(c.actors[s.follow].p) : s.follow != null ? eye.add(n.anchor ??= c.actors[s.follow].p.clone()) : eye)
    if (xr) { if (n.yaw == null) n.yaw = Math.atan2(rig.position.x - at.x, rig.position.z - at.z); rig.quaternion.setFromEuler(E.set(0, n.yaw, 0)) } else {
      rig.quaternion.setFromRotationMatrix(M.lookAt(rig.position, at, V(0, 1, 0))); const j = (s.shake ?? .15) * .012 + (G.cam.shake ** 2) * .02, sx = (x => Math.sin(t * x) + Math.sin(t * x * 1.7 + 2))
      const fov = s.fov ?? 50, wide = camera.aspect > 1.1; rig.rotateY(sx(1.1) * j + (run.loop && wide ? (s.side ?? .2) * fov / 50 : 0)); rig.rotateX(sx(.9) * j + (run.loop && !wide ? -.16 : 0)); rig.rotateZ((s.roll ?? 0) * (1 - u) + sx(.7) * j * .5)
      camera.position.set(0, 0, 0); camera.quaternion.identity(); const f = Array.isArray(fov) ? fov[0] + (fov[1] - fov[0]) * k : fov, real = f * (wide ? 1 : 1.25); if (Math.abs(camera.fov - real) > .01) { camera.fov = real; camera.updateProjectionMatrix() }
    }
    G.cam.shake = Math.max(0, G.cam.shake - dt * 1.6)
    // 💬 Words
    const idx = n.talk.findIndex(x => t >= x.t0 && t < x.t1); if (idx > n.said) { n.said = idx; audio.speak(n.talk[idx].l.who, n.talk[idx].l.text) }
    const say = idx < 0 ? null : n.talk[idx].l, slate = s.slate && t > (s.slateAt ?? .7) && t < T - .5 ? s.slate : null
    if (!run.loop) { ui.say(say && { name: NAMES[say.who], text: say.text, color: SPEAKERS[say.who] }); ui.slate(slate); words.visible = xr && !!(say || slate); xr && paint(say, slate) }
    // ✂️ Dip to black between shots
    const dip = run.loop ? .8 : .35, near = Math.max(1 - before / dip, 1 - (T - t) / dip); run.lid = run.out ? Math.min(1, run.lid + dt * 4) : clamp(s.flash && t < .5 ? 0 : near); lid.material.opacity = run.lid; lid.visible = run.lid > .005
    if (run.out && run.lid >= 1) return finish()
    if (t >= T) { const next = run.i + 1; close(); if (next >= run.shots.length && !run.loop) return finish(); run.i = next % run.shots.length; run.now = null; open(run.shots[run.i]) }
  }
  return Object.freeze({ play, stop, skip, update, get on() { return !!run }, get loop() { return !!run?.loop }, get run() { return run }, seek: (i, t) => { close(); run.i = i; open(run.shots[i]); while (run?.now && run.now.t < t) update(1 / 30) } })
}
