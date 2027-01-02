// 🌌 Level geometry for each tier. Every builder returns {root, update, collide, ray, bounds, ...}
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, rand, seeded, fbm, noise, smooth, lookQuat, onSphere, pick } from '../core/math.js'
import { KIND } from '../engine/fx.js'

const mat4 = (p, q, s) => new THREE.Matrix4().compose(p, q, typeof s === 'number' ? V(s, s, s) : s)
const place = (assets, name, p, { s = 1, rot = [0, 0, 0] } = {}) => { const o = assets.make(name); o.position.copy(p); o.rotation.set(...rot); o.scale.setScalar(s); return o }
const spin = r => new THREE.Quaternion(r() - .5, r() - .5, r() - .5, r() - .5).normalize()

// 🪨 Asteroid and debris fields share five plus four instanced models
export const scatter = (assets, names, list) => {
  const g = new THREE.Group(), tint = new THREE.Color()
  names.forEach((n, k) => { const mine = list.filter((_, i) => i % names.length === k); if (!mine.length) return; const o = assets.instanced(n, mine.map(a => mat4(a.p, a.q, a.s)), i => tint.setScalar(.75 + (i * 37 % 50) / 100)); g.add(o)
    // Each piece can be taken away when it is shot to bits
    mine.forEach((a, i) => { a.hide = () => o.traverse(m => { if (m.isInstancedMesh) { m.setMatrixAt(i, mat4(a.p, a.q, 0)); m.instanceMatrix.needsUpdate = true } }) }) })
  return g
}
const ROCKS = [1, 2, 3, 4, 5].map(i => 'asteroid_' + i), JUNK = ['debris_plate', 'debris_girder', 'debris_engine', 'debris_cabin']
export const field = (r, n, pos, size, keep = () => true) => { const out = []; for (let i = 0; i < n * 6 && out.length < n; i++) { const p = pos(r), s = size(r); if (keep(p, s * 10)) out.push({ p, q: spin(r), s, r: s * 9.2 }) } return out }

// 🧱 Exact collision against big models. One short ray per frame is cheap
const solidRay = meshes => {
  const rc = new THREE.Raycaster()
  return (o, d, len) => { rc.set(o, d); rc.far = len; const h = rc.intersectObjects(meshes, true)[0]; return h ? { dist: h.distance, n: h.face.normal.clone().transformDirection(h.object.matrixWorld), p: h.point } : null }
}
const DIRS = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0)]
export const base = (root, { rocks = [], solids = [], name = '', rockName = 'Debris', bounds = { c: V(), r: 3000 }, update = () => {}, extra = () => null }) => {
  root.updateMatrixWorld(true)
  const near = [], cast = solidRay(solids); let t = 9, k = 0
  const refresh = (p, dt) => { t += dt; if (t > .25) { t = 0; near.length = 0; for (const a of rocks) if (!a.dead && a.p.distanceToSquared(p) < (900 + a.r) ** 2) near.push(a) } }
  // 💢 Player contact: returns {n, depth}
  const collide = (p, vel, dt, r = 5) => {
    const e = extra(p, r); if (e) return e
    for (const a of near) { if (a.dead) continue; const d = p.distanceTo(a.p), m = a.r * .9 + r; if (d < m) return { n: p.clone().sub(a.p).normalize(), depth: m - d } }
    if (solids.length) {
      const sp = vel.length(), h = sp > 1 && cast(p, vel.clone().normalize(), sp * dt + r + 3); if (h) return { n: h.n.dot(vel) > 0 ? h.n.negate() : h.n, depth: Math.max(.5, r + 3 - h.dist) }
      const d = DIRS[k++ % 4], s = cast(p, d, r + 1); if (s) return { n: d.clone().negate(), depth: r + 1 - s.dist }
    }
    return null
  }
  // 🔫 How far a bolt can travel before it meets scenery
  // `struck` says what the last one met: a piece that can break, or something solid
  const struck = { rock: null, solid: false }
  const ray = (o, d, len) => {
    let best = len; struck.rock = null; struck.solid = false
    for (const a of near) { if (a.dead) continue; const oc = a.p.clone().sub(o), b = oc.dot(d); if (b < 0 || b > best + a.r) continue; const q = oc.lengthSq() - b * b; if (q < a.r * a.r) { const k = Math.max(0, b - Math.sqrt(a.r * a.r - q)); if (k < best) { best = k; struck.rock = a } } }
    if (solids.length) { const h = cast(o, d, best); if (h) { best = h.dist; struck.rock = null; struck.solid = true } }
    return best
  }
  return { root, rocks, near, bounds, collide, ray, cast, struck, name, rockName, update: (dt, p) => { refresh(p, dt); update(dt, p) } }
}

// 🛰 A war going on in the distance: capital ships out of reach, trading fire with someone. Nothing here can hurt anyone
export const warfare = (G0, ships, home, { every = .5, out = '#ff5a2a', back = '#7fd8ff' } = {}) => { let t = 1, burst = null; return (dt, G) => { t -= dt; if (!burst && t < 0) { const s = pick(ships), fromUs = Math.random() < .45; burst = { a: fromUs ? home : s, b: fromUs ? s : home, n: 3 + Math.floor(rand(6)), us: fromUs }; t = rand(every, every * 3) } if (!burst || (burst.w = (burst.w ?? 0) - dt) > 0) return; burst.w = .12; const from = (burst.a.position ?? burst.a).clone().add(onSphere(60)), to = (burst.b.position ?? burst.b).clone().add(onSphere(90)); G.tracer(from, to, burst.us ? back : out); if (--burst.n <= 0) { const c = to.clone(); G.after(from.distanceTo(to) / 1500, () => { G0.spawn(KIND.glow, c, { size: 260, life: .35, color: '#ffb070', power: 2 }); G0.spawn(KIND.fire, c, { size: 90, grow: 2.2, life: 1.1, color: '#ff7a2a', power: 1.6 }) }); burst = null } } }

// 🎆 Tier 1: Ringhold Station above Haven
const station = ({ assets, fx }) => {
  const r = seeded(11), root = new THREE.Group(), st = place(assets, 'station', V(0, -30, -620), { s: 1.5 }); root.add(st)
  const junk = field(r, 60, q => V((q() - .5) * 2600, (q() - .5) * 1100, 200 - q() * 2400), q => 1 + q() * 2.2, p => p.distanceTo(st.position) > 380)
  root.add(scatter(assets, JUNK, junk)); let t = 0
  const armada = [[-1900, 420, -4300, 5], [300, 900, -5200, 6], [2100, 260, -4000, 4.4]].map(([x, y, z, s]) => place(assets, 'bulwark', V(x, y, z), { s, rot: [0, Math.PI + x * .0002, 0] })); root.add(...armada); const war = warfare(fx, armada, st)
  return { war, far: armada, ...base(root, { name: 'Ringhold Station: friendly, protect it', rocks: junk.map(j => ({ ...j, r: j.s * 4 })), solids: [st], bounds: { c: V(0, 0, -600), r: 2300 }, update: dt => {
    st.rotation.y += dt * .01; t -= dt
    if (t < 0) { t = rand(.7, 2); const p = V(rand(-900, 900), rand(-700, -320), rand(-1500, -500)), c = pick(['#ffd27a', '#7fe9ff', '#ff8ac0', '#a6ff9a']); fx.spawn(KIND.glow, p, { size: 130, life: .5, color: c, power: 1.4 }); for (let i = 0; i < 16; i++) fx.spawn(KIND.spark, p, { vel: onSphere(rand(45, 75)), size: 7, life: rand(.8, 1.5), color: c, power: 2, drag: .9 }) }
  } }), station: st }
}

// 🌑 Tier 2: a gate race through the broken moon, then an open killing ground
const belt = ({ assets }) => {
  const r = seeded(23), root = new THREE.Group()
  const curve = new THREE.CatmullRomCurve3([[0, 0, 300], [0, 0, -150], [150, 60, -620], [-140, -70, -1120], [-330, 90, -1600], [60, 210, -2080], [380, 40, -2520], [240, -170, -3020], [-160, -60, -3500], [-120, 110, -3980], [140, 40, -4420]].map(p => V(...p)))
  const pts = curve.getSpacedPoints(160), end = V(140, 40, -5300)
  const clear = (p, rad) => pts.every(q => q.distanceTo(p) > rad + 46) && p.distanceTo(end) > 260
  const tube = field(r, assets.lite ? 260 : 430, q => { const c = pts[Math.floor(q() * 160)], a = q() * 6.283, d = 60 + q() ** 1.5 * 520; return V(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d * .75, c.z + (q() - .5) * 90) }, q => .7 + q() ** 3 * 7, clear)
  const arena = field(r, 90, q => end.clone().add(V(q() - .5, (q() - .5) * .6, q() - .5).normalize().multiplyScalar(330 + q() * 1100)), q => 1.2 + q() ** 2 * 8, clear)
  const rocks = [...tube, ...arena]; root.add(scatter(assets, ROCKS, rocks))
  const gates = Array.from({ length: 13 }, (_, i) => { const u = (i + 1.4) / 14.4, p = curve.getPointAt(u), d = curve.getTangentAt(u), o = place(assets, 'navgate', p, { s: 1.5 }); o.quaternion.copy(lookQuat(d)); root.add(o); return { p, d, o, state: 'wait' } })
  return { ...base(root, { rocks, rockName: 'Rock', bounds: { c: V(0, 0, -2600), r: 3900 } }), gates, arena: end }
}

// 🏜 Land carved by noise around a winding path. Kharos is sandstone; the ice moon uses the same builder with its own shape and paint
const pathX = z => 190 * Math.sin(z / 560) + 85 * Math.sin(z / 247 + 1)
const PYLONS = [-1700, -3500, -5300]
const basin = z => Math.max(...PYLONS.map(p => 1 - smooth(120, 420, Math.abs(z - p))))
const ground = (x, z) => {
  const d = Math.abs(x - pathX(z)), w = 92 + 46 * noise(z / 210, 3) + basin(z) * 130, n = fbm(x / 130, z / 130, 4)
  const wall = smooth(w * .78, w + 105, d), terrace = Math.floor(wall * 4 + n * .8) / 4
  return n * 20 - 8 + (wall * .72 + terrace * .28) * (225 + 120 * noise(x / 300 + 9, z / 300)) + smooth(300, 1400, d) * 190 * n
}
const LAYERS = `float wob=nn(vW*.018)*26.+nn(vW*.07)*6.,st=nn(vec3(0.,(vW.y+wob)*.16,0.)),fi=nn(vec3(0.,(vW.y+wob)*.85,3.)),flat_=smoothstep(.55,.9,vUp.y);
diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*.62,.6);vec3 rock=mix(vec3(.62,.34,.24),vec3(1.5,1.18,.92),smoothstep(.25,.75,st));rock*=.72+.5*fi;rock*=1.-.5*smoothstep(.09,.0,abs(st-.5));rock*=.8+.4*nn(vW*.35);
diffuseColor.rgb*=mix(rock,vec3(1.35,1.02,.78)*(.85+.3*nn(vW*.12)),flat_);`
export const terrain = ({ assets, fx, sun }, { pathX, ground, strips = 20, z0: top = 1000, paint, rough = '', shine = '', lo: LO, hi: HI, dk: DK, dust, rocks: mkRocks, solids = [], rockName, bounds, extraRoot, update: also = () => {} }) => {
  // 🌞 Sunlight is traced once per terrain point, so the walls throw real shadows across the canyon floor
  const lit = (x, y, z) => { let k = 1; for (let s = 14, i = 0; i < 9; i++, s *= 1.5) { const h = ground(x + sun.x * s, z + sun.z * s) - (y + sun.y * s); k = Math.min(k, 1 - smooth(-s * .05, s * .06, h)) } return k }
  const root = extraRoot ?? new THREE.Group(), us = [-3200, -2100, -1400, -950, -680, -500, -400]; for (let u = -330; u <= 330; u += assets.lite ? 15 : 9.5) us.push(u); us.push(400, 500, 680, 950, 1400, 2100, 3200)
  const mat = assets.materials.rock.clone(); mat.vertexColors = true; mat.envMapIntensity = .4; mat.normalScale.set(.55, .55); mat.map = mat.map.clone(); mat.normalMap = mat.normalMap.clone(); [mat.map, mat.normalMap].forEach(t => { t.repeat.set(.42, .42); t.needsUpdate = true })
  // 🪨 Layered sandstone, drawn per pixel: hard and soft bands, dark seams, dust on the ledges, and a fine grain up close
  mat.customProgramCacheKey = () => paint + rough + shine; mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vUp=normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying vec3 vUp;float hh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${paint}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${shine}`) }
  const lo = new THREE.Color(LO), hi = new THREE.Color(HI), dk = new THREE.Color(DK), c = new THREE.Color(), L = 400, step = assets.lite ? 20 : 12.5, nz = L / step
  for (let k = 0; k < strips; k++) {
    const z0 = top - k * L, pos = [], uv = [], col = [], idx = []
    for (let j = 0; j <= nz; j++) { const z = z0 - j * step; let arc = 0, px = null, py = 0
      us.forEach(u => { const x = pathX(z) + u, y = ground(x, z); if (px != null) arc += Math.hypot(x - px, y - py); px = x; py = y; pos.push(x, y, z); uv.push(arc / 30, z / 30)
        const band = .5 + .5 * Math.sin(y * .11 + fbm(x / 90, z / 90, 2) * 5); c.copy(lo).lerp(hi, band * .55 + y / 800).lerp(dk, y < 14 ? .35 : 0); const shade = .42 + .58 * lit(x, y + 2, z); c.multiplyScalar(shade); if (shade < .9) c.b *= 1 + (1 - shade) * .5; col.push(c.r, c.g, c.b) }) }
    for (let j = 0; j < nz; j++) for (let i = 0; i < us.length - 1; i++) { const a = j * us.length + i, b = a + us.length; idx.push(a, a + 1, b, b, a + 1, b + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); root.add(new THREE.Mesh(g, mat))
  }
  const rocks = mkRocks(root)
  const normal = p => V(ground(p.x - 3, p.z) - ground(p.x + 3, p.z), 6, ground(p.x, p.z - 3) - ground(p.x, p.z + 3)).normalize(); let t = 0
  const extra = (p, rad) => { const h = ground(p.x, p.z) + rad; return p.y < h ? { n: normal(p), depth: (h - p.y) * .8, soft: true } : null }
  const w = base(root, { rocks, rockName, solids, extra, bounds, update: (dt, p) => { also(dt, p); t += dt; if (t > .07) { t = 0; fx.spawn(KIND.smoke, V(p.x + rand(-160, 160), p.y + rand(-50, 60), p.z - rand(120, 420)), { size: rand(14, 40), life: 2.4, color: dust, alpha: .16, vel: V(rand(12, 30), 2, 0) }) } } })
  const ray = (o, d, len) => { let b = w.ray(o, d, len); const p = V(); for (let s = 20; s < b; s += 24) { p.copy(o).addScaledVector(d, s); if (p.y < ground(p.x, p.z)) { w.struck.rock = null; w.struck.solid = false; return s - 12 } } return b }
  return { ...w, ray, pathX, ground, ceiling: 300, dispose: () => root.children.forEach(m => m.geometry?.attributes.uv && m.material === mat && m.geometry.dispose()) }
}

// 🌉 Stone or ice grown right across a canyon, high enough to fly under
export const arches = (path, zs, { y: Y = 232, r: R = 15, chip = 16 } = {}) => mergeGeometries(zs.map((z, i) => { const x = path(z), y = Y + (i % 2) * 16, c = new THREE.CatmullRomCurve3([V(x - 250, y - 105, z - 30), V(x - 130, y - 18, z + 10), V(x, y + 12, z + 24), V(x + 130, y - 14, z), V(x + 260, y - 100, z - 26)]), g = new THREE.TubeGeometry(c, 40, R, 9), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const q = V().fromBufferAttribute(p, k), b = fbm(q.x / 22 + 9, q.z / 22 + q.y / 15, 3); p.setXYZ(k, q.x + (b - .45) * chip, q.y - Math.max(0, b - .3) * 34, q.z + (b - .45) * chip) } const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat }))

const canyon = ctx => {
  const extraRoot = new THREE.Group(), stone = new THREE.Mesh(arches(pathX, [-700, -2350, -2900, -4300], { r: 21, chip: 24 }), new THREE.MeshStandardMaterial({ color: '#a4532c', roughness: .95, flatShading: true })); extraRoot.add(stone)
  const rocks = root => { const r = seeded(31), list = field(r, 110, q => { const z = 300 - q() * 6600, x = pathX(z) + (q() - .5) * 260; return V(x, ground(x, z) + 2, z) }, q => .4 + q() ** 2 * 1.5); root.add(scatter(ctx.assets, ROCKS, list)); return list }
  return { ...terrain(ctx, { pathX, ground, paint: LAYERS, lo: '#7a3016', hi: '#e39a63', dk: '#4a1a10', dust: '#7a3c20', rocks, extraRoot, solids: [stone], rockName: 'Rock', bounds: { c: V(0, 100, -2600), r: 3600 } }), pylons: PYLONS }
}

// 💜 Tier 4: ship graveyard in the nebula
const wrecks = ({ assets, fx }) => {
  const r = seeded(47), root = new THREE.Group()
  const hulks = [[-340, -90, -420, 1.5], [420, 130, -900, 1.9], [-180, 190, -1500, 1.7], [260, -210, -60, 1.2]].map(([x, y, z, s], i) => place(assets, 'wreck', V(x, y, z), { s, rot: [r() * .6, i * 1.3, r() * .8 - .4] })); root.add(...hulks)
  const ok = p => hulks.every(h => h.position.distanceTo(p) > 190) && p.distanceTo(V(0, 0, 700)) > 120
  const junk = field(r, 150, q => V((q() - .5) * 2400, (q() - .5) * 900, 700 - q() * 2700), q => .8 + q() * 2.4, ok); root.add(scatter(assets, JUNK, junk)); let t = 0, z = 3
  return { ...base(root, { name: 'Old wreck: solid, cannot be destroyed', rocks: junk.map(j => ({ ...j, r: j.s * 4 })), solids: hulks, bounds: { c: V(0, 0, -500), r: 2000 }, update: (dt, p) => {
    t += dt; z -= dt; if (t > .1) { t = 0; fx.spawn(KIND.smoke, p.clone().add(onSphere(rand(120, 460))), { size: rand(90, 230), life: 3.4, color: pick(['#5b2f8f', '#2c3f86', '#7a3a80']), alpha: .13 }) }
    if (z < 0) { z = rand(2, 6); const q = p.clone().add(onSphere(rand(900, 1700))); fx.spawn(KIND.glow, q, { size: 1500, life: .35, color: '#b28cff', power: .5 }) }
  } }), mineSpots: field(r, 26, q => V((q() - .5) * 1300, (q() - .5) * 420, 380 - q() * 1900), () => .5, ok).map(m => m.p) }
}

// 🛡 Tier 5: the dreadnought Sovereign, broadside on
const dreadnought = ({ assets, fx }) => {
  const r = seeded(59), root = new THREE.Group(), sov = place(assets, 'sovereign', V(0, -75, -380), { s: 1.35, rot: [0, -1.25, 0] }); root.add(sov)
  const junk = field(r, 90, q => V((q() - .5) * 3400, (q() - .5) * 1300, 1200 - q() * 3600), q => 1 + q() * 3, p => p.distanceTo(sov.position) > 620); root.add(scatter(assets, JUNK, junk)); let t = 0
  const w = base(root, { rocks: junk.map(j => ({ ...j, r: j.s * 4 })), name: 'The Sovereign: shoot the gold targets on it', solids: [sov], bounds: { c: sov.position.clone(), r: 2700 }, update: (dt, p) => { t -= dt; if (t < 0) { t = rand(.25, .9); const a = p.clone().add(V(rand(-2200, 2200), rand(-500, 900), rand(-3000, -1600))); fx.spawn(KIND.glow, a, { size: rand(90, 260), life: .3, color: '#ff8a50', power: 1.6 }) } } })
  // 📍 Drop a point on the ship's top deck. x and z are in the model's own metres
  const deck = (x, z) => { const o = sov.localToWorld(V(x, 400, z)), h = w.cast(o, V(0, -1, 0), 1200); return h?.p ?? o.setY(sov.position.y) }
  return { ...w, sov, deck, war: warfare(fx, [sov], V(3200, 900, 2600), { every: .8, back: '#9fe0ff' }) }
}

// 👑 Tier 6: the Crown Gate with a live portal
const PORTAL = `uniform float t,o;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=u*2.-1.;float r=length(p);if(r>1.)discard;float w=r*5.-t*.6,x=t*.9-r*8.;vec2 q=mat2(cos(w),sin(w),-sin(w),cos(w))*p,d=mat2(cos(x),sin(x),-sin(x),cos(x))*p;float s=n(q*5.+9.)*.6+n(d*12.+31.)*.4;
vec3 c=mix(vec3(.5,.05,.02),vec3(1.5,.62,.2),smoothstep(.35,.8,s));c=mix(c,vec3(1.9,1.5,1.05),smoothstep(.45,0.,r)*.75+smoothstep(.72,.95,s)*.5);gl_FragColor=vec4(c*o*(1.-smoothstep(.93,1.,r)),(.55+s*.4)*o);
#include <colorspace_fragment>
}`
export const portalOf = (r, o = 1) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, o: { value: o } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: PORTAL, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.renderOrder = 5; return m }
const gate = ({ assets }) => {
  const r = seeded(67), root = new THREE.Group(), c = V(0, 0, -900), ring = place(assets, 'crowngate', c, { s: 1.15 }); root.add(ring)
  const portal = portalOf(300); portal.position.copy(c); root.add(portal)
  const junk = field(r, 80, q => V((q() - .5) * 2800, (q() - .5) * 1300, 1100 - q() * 3200), q => 1 + q() * 3, p => Math.abs(p.z - c.z) > 190 || Math.hypot(p.x, p.y) > 620); root.add(scatter(assets, JUNK, junk))
  const spots = [45, 135, 225, 315].map(a => { const k = a * Math.PI / 180; return V(Math.cos(k) * 322, Math.sin(k) * 322, c.z + 86) }), forts = [0, 120, 240].map(a => { const k = (a + 90) * Math.PI / 180; return V(Math.cos(k) * 560, Math.sin(k) * 380, c.z + 240) })
  return { ...base(root, { rocks: junk.map(j => ({ ...j, r: j.s * 4 })), name: 'The Crown Gate: shoot the gold targets on it', solids: [ring], bounds: { c, r: 2600 }, update: dt => { portal.material.uniforms.t.value += dt; ring.rotation.z += dt * .0 } }), gateAt: c, gateR: 285, spots, forts, portal }
}

// 🕳 Tier 7: reactor tunnel into the Prime's chamber
export const TUNNEL = 4200
const bend = z => V(Math.sin(z / 480) * 70 * smooth(-60, -500, z), Math.sin(z / 390 + 1) * 46 * smooth(-60, -500, z), z)
const core = ({ assets, fx }) => {
  const root = new THREE.Group(), segs = [], n = TUNNEL / 60
  for (let i = -6; i < n; i++) { const a = bend(-i * 60 + 30), b = bend(-i * 60 - 30), p = bend(-i * 60), d = b.clone().sub(a).normalize(); segs.push(mat4(p, lookQuat(d), V(1, 1, 1.03))) }
  root.add(assets.instanced('tunnel', segs, i => new THREE.Color().setScalar(.8 + (i % 3) * .1)))
  const lamps = Array.from({ length: 2 }, () => { const l = new THREE.PointLight('#ff6a3a', 900, 150, 1.7); root.add(l); return l })
  const blades = [700, 1250, 1750, 2200, 2650, 3050, 3450, 3800].map((z, i) => { const o = place(assets, 'barrier', bend(-z)); o.quaternion.copy(lookQuat(bend(-z - 5).sub(bend(-z + 5)))); root.add(o); return { o, z: -z, w: (i % 2 ? -1 : 1) * (.45 + i * .05), a: i } })
  const at = V(0, 0, -TUNNEL - 950), W = V()
  const axis = p => bend(Math.min(300, p.z))
  const extra = (p, r) => {
    if (p.z < -TUNNEL + 20 || p.z > 330) return null
    const c = axis(p); W.set(p.x - c.x, p.y - c.y, 0); const d = W.length(); if (d + r > 41) return { n: W.clone().normalize().negate(), depth: d + r - 41, soft: true }
    for (const b of blades) { if (!b.o.visible || Math.abs(p.z - b.z) > 5) continue; if (d < 7 + r * .5) return { n: V(0, 0, 1), depth: 2, blade: b }; const a = Math.atan2(W.y, W.x) - b.a; for (const k of [0, 2.0944, 4.1888]) { const x = Math.atan2(Math.sin(a - k), Math.cos(a - k)); if (Math.abs(Math.sin(x)) * d < 4 && Math.cos(x) > 0) return { n: V(0, 0, 1), depth: 2, blade: b } } }
    return null
  }
  let t = 0
  const w = base(root, { extra, bounds: { c: at, r: TUNNEL + 1900 }, update: (dt, p) => {
    blades.forEach(b => { b.a += b.w * dt; b.o.rotateZ(b.w * dt) }); const k = Math.round(-p.z / 120)
    lamps.forEach((l, i) => { const z = -(k + i) * 120; l.intensity = z > -TUNNEL ? 900 : 0; // switching lights off entirely would recompile every shader
      l.position.copy(bend(Math.min(z, 200))); l.position.y += 28 })
    t += dt; if (t > .1 && p.z < -TUNNEL) { t = 0; fx.spawn(KIND.spark, p.clone().add(onSphere(rand(60, 400))), { vel: V(rand(-8, 8), rand(10, 30), 0), size: rand(1, 3), life: 2.5, color: '#ff8a4a', power: 2 }) }
  } })
  const ray = (o, d, len) => { const p = V(); for (let s = 0; s < len; s += 30) { p.copy(o).addScaledVector(d, s); if (p.z < -TUNNEL || p.z > 300) continue; const c = axis(p); if (Math.hypot(p.x - c.x, p.y - c.y) > 45) return s } return len }
  return { ...w, ray, blades, axis, primeAt: at }
}
const sky = () => base(new THREE.Group(), {})
export const HOMES = Object.freeze({ sky, station, belt, canyon, wrecks, dreadnought, gate, core })
export { ROCKS, JUNK }
