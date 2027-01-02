// ✨ Life and light for the original seven places: traffic, storms, molten rock, allied ships and running energy
import * as THREE from 'three'
import { V, rand, seeded, onSphere, pick, lookQuat, smooth } from '../core/math.js'
import { KIND } from '../engine/fx.js'
import { field, warfare } from './worlds.js'
import { shards } from './frontier.js'

const put = (assets, name, p, s = 1, dir = null) => { const o = assets.make(name); o.position.copy(p); o.scale.setScalar(s); if (dir) o.quaternion.copy(lookQuat(dir)); return o }

// ⚡ A few jagged bolts kept ready and redrawn when needed. Two crossed ribbons, so a bolt shows from any side
const SEG = 18
const storm = (root, n = 3) => {
  const pool = Array.from({ length: n }, () => {
    const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 4 * 3), 3))
    for (let r = 0; r < 2; r++) for (let i = 0; i < SEG; i++) { const a = r * (SEG + 1) * 2 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } g.setIndex(idx)
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#000', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.visible = false; root.add(m); return { m, t: 0, life: 1, c: new THREE.Color() }
  })
  const draw = (b, from, to, w, jag) => {
    const d = to.clone().sub(from), len = d.length(), u = V().crossVectors(d, Math.abs(d.y) > len * .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), v = V().crossVectors(d, u).normalize(), a = b.m.geometry.attributes.position
    for (let i = 0; i <= SEG; i++) { const k = i / SEG, e = Math.sin(k * Math.PI) * len * jag, p = from.clone().addScaledVector(d, k).addScaledVector(u, rand(-e, e)).addScaledVector(v, rand(-e, e)), h = w * (1 - .6 * k); [[u, 0], [v, (SEG + 1) * 2]].forEach(([x, o]) => { a.setXYZ(o + i * 2, p.x - x.x * h, p.y - x.y * h, p.z - x.z * h); a.setXYZ(o + i * 2 + 1, p.x + x.x * h, p.y + x.y * h, p.z + x.z * h) }) } a.needsUpdate = true
  }
  const zap = (from, to, { w = 3, jag = .07, life = .35, color = '#bfe0ff', power = 3 } = {}) => { const b = pool.reduce((a, c) => (c.t < a.t ? c : a)); Object.assign(b, { t: life, life, from, to, w, jag, again: .06 }); b.c.set(color).multiplyScalar(power); b.m.visible = true; draw(b, from, to, w, jag) }
  const update = dt => pool.forEach(b => { if (b.t <= 0) return; b.t -= dt; if (b.t <= 0) { b.m.visible = false; return } if ((b.again -= dt) < 0) { b.again = rand(.05, .11); draw(b, b.from, b.to, b.w, b.jag) } b.m.material.color.copy(b.c).multiplyScalar((b.t / b.life) * rand(.6, 1)) })
  return { zap, update }
}

// 🚚 Tier 1: cargo lanes past the station, an escort on watch, and the great ring around Haven
const station = ({ assets }, w) => {
  const { root } = w, lanes = [[-560, 190, -1, 3, 92], [640, -230, 1, 3, 74]].flatMap(([x, y, dir, n, v], l) => Array.from({ length: n }, (_, i) => ({ o: put(assets, 'freighter', V(x + (i % 2) * 90, y + i * 34, 0), 1.5, V(.1 * dir, 0, dir)), v: dir * v, z: -2600 + i * 1150 + l * 400 })))
  const guard = [[-330, 250, -1050, .5], [420, 300, -860, -.7]].map(([x, y, z, a]) => put(assets, 'frigate', V(x, y, z), 1.3, V(a, 0, -1))); root.add(...lanes.map(l => l.o), ...guard)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6400, 46, 5, 260), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u;varying vec3 n;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;varying vec3 n;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec2 q=vec2(u.x*1400.,u.y*24.),c=floor(q),f=fract(q);float seg=step(.06,fract(u.x*70.)),win=step(.72,h(c))*step(.25,f.x)*step(f.x,.75)*step(.35,f.y)*step(f.y,.65);float l=.10+.9*max(0.,dot(normalize(n),normalize(vec3(.6,.35,.5))));vec3 col=vec3(.17,.20,.26)*l*(.75+.25*h(floor(vec2(u.x*350.,u.y*10.))))*(.4+.6*seg)+vec3(1.5,1.1,.6)*win*seg;gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}` })); ring.position.set(0, -5750, -4300); ring.rotation.set(-.32, .12, .05); ring.frustumCulled = false; root.add(ring)
  return { update: dt => { lanes.forEach(l => { l.z += l.v * dt; if (Math.abs(l.z + 900) > 2200) l.z = -900 - Math.sign(l.v) * 2200; l.o.position.z = l.z }); guard.forEach((o, i) => { o.position.y += Math.sin(performance.now() / 2600 + i * 2) * dt * 1.5 }) } }
}

// 🌋 Tier 2: the broken moon still bleeds. Molten pieces, singing crystals, and meteors passing through
const belt = ({ assets, fx }, w) => {
  const r = seeded(29), { root } = w, path = w.gates.map(g => g.p), mid = (a, k) => path[a].clone().lerp(path[a + 1], k)
  const TINT = ['#6fe0ff', '#8affc8', '#c49cff'], gems = field(r, assets.lite ? 40 : 80, q => { const i = Math.floor(q() * 12), a = q() * 6.283, d = 60 + q() * 150; return mid(i, q()).add(V(Math.cos(a) * d, Math.sin(a) * d, 0)) }, q => 5 + q() ** 2 * 16, p => path.every(q => q.distanceTo(p) > 60)).map(a => ({ ...a, r: a.s * 1.05 }))
  shards(root, gems, { color: '#9fdcff', emissive: '#2aa6e0', glow: 1.1, tint: i => TINT[i % 3] }); w.rocks.push(...gems)
  const mat = new THREE.MeshStandardMaterial({ color: '#4a3a34', roughness: .95, flatShading: true }), time = { value: 0 }
  mat.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vO;uniform float uT;float mh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float mn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z);}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float a1=abs(mn(vO*3.1)-.5),a2=abs(mn(vO*7.+5.)-.5),ck=smoothstep(.07,.0,a1)+.55*smoothstep(.05,.0,a2)*smoothstep(.25,.0,a1);totalEmissiveRadiance+=mix(vec3(1.2,.16,.02),vec3(2.4,1.2,.35),ck)*ck*(1.1+.5*sin(uT*1.3+vO.x*4.));`) }
  const geo = new THREE.IcosahedronGeometry(1, 4), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const q = V().fromBufferAttribute(P, i), n = .78 + .34 * Math.abs(Math.sin(q.x * 3.1 + q.y * 2.2) * Math.cos(q.z * 2.7 - q.y * 1.6)) + .07 * Math.sin(q.x * 9 + q.z * 8); q.multiplyScalar(n); P.setXYZ(i, q.x, q.y, q.z) } geo.computeVertexNormals()
  const big = field(r, 9, q => { const a = q() * 6.283, i = Math.floor(q() * 12); return mid(i, q()).add(V(Math.cos(a) * (170 + q() * 130), Math.sin(a) * (150 + q() * 90), 0)) }, q => 40 + q() * 46, p => path.every(q => q.distanceTo(p) > 165)), im = new THREE.InstancedMesh(geo, mat, big.length), m = new THREE.Matrix4(); big.forEach((a, i) => im.setMatrixAt(i, m.compose(a.p, a.q, V(a.s, a.s, a.s)))); im.computeBoundingSphere(); root.add(im)
  w.rocks.push(...big.map(a => ({ ...a, r: a.s, hide: () => { im.setMatrixAt(big.indexOf(a), m.compose(a.p, a.q, V())); im.instanceMatrix.needsUpdate = true } })))
  let t = 2, e = 0, met = []
  return { update: (dt, p) => {
    time.value += dt; e -= dt; if (e < 0) { e = .16; const a = pick(big); if (a.p.distanceTo(p) < 1100) fx.spawn(KIND.spark, a.p.clone().add(onSphere(a.s)), { vel: onSphere(rand(4, 14)), size: rand(1.5, 3.5), life: rand(1.5, 3), color: '#ff8a3a', power: 2 }) }
    t -= dt; if (t < 0) { t = rand(3, 7); const a = p.clone().add(V(rand(-700, 700), rand(250, 520), -rand(700, 1600))); met.push({ p: a, v: V(rand(-260, 260), rand(-200, -110), rand(-60, 200)), t: 3.4 }) }
    met = met.filter(x => (x.t -= dt) > 0); met.forEach(x => { x.p.addScaledVector(x.v, dt); fx.spawn(KIND.glow, x.p, { size: 17, life: .09, color: '#ffe0b0', power: 2 }); if (Math.random() < dt * 50) fx.spawn(KIND.fire, x.p, { size: rand(5, 11), life: rand(.5, 1), color: '#ff9a4a', power: 1.5, drag: .5 }) })
  } }
}

// 🌩 Tier 4: a dust storm walks the rim of the canyon
const canyon = ({ fx }, w) => {
  const s = storm(w.root, 3); let t = 1.5, d = 0
  return { update: (dt, p) => {
    s.update(dt); t -= dt; d -= dt
    if (t < 0) { t = rand(1.6, 5); const z = p.z - rand(500, 1900), x = w.pathX(z) + pick([-1, 1]) * rand(360, 900), g = V(x, w.ground(x, z), z), top = g.clone().add(V(rand(-160, 160), rand(650, 900), rand(-100, 100))); s.zap(top, g, { w: 5, jag: .06, life: .5, color: '#ffd9c2', power: 3.2 }); fx.spawn(KIND.glow, top, { size: 950, life: .4, color: '#ffb08a', power: .6 }); fx.spawn(KIND.glow, g, { size: 160, life: .45, color: '#ffc79a', power: 1.6 }) }
    if (d < 0) { d = .09; const z = p.z - rand(60, 420), x = w.pathX(z) + rand(-90, 90); fx.spawn(KIND.smoke, V(x, w.ground(x, z) + rand(4, 26), z), { vel: V(rand(20, 50), rand(1, 5), rand(10, 30)), size: rand(14, 34), grow: 1.6, life: 2.2, color: '#d98a55', alpha: .1 }) }
  } }
}

// 💜 Tier 5: the nebula is charged. Bolts jump from wreck to wreck, and lost lights drift between them
const wrecks = ({ fx }, w) => {
  const s = storm(w.root, 4), hulks = w.root.children.filter(o => o.position.length() > 1).slice(0, 4); let t = 1, l = 0
  return { update: (dt, p) => {
    s.update(dt); t -= dt; l -= dt
    if (t < 0) { t = rand(1, 3.4); const far = Math.random() < .6, a = far ? p.clone().add(V(rand(-1, 1), rand(.1, .7), rand(-1, 1)).normalize().multiplyScalar(rand(1100, 1800))) : pick(hulks).position.clone().add(onSphere(50)), b = far ? a.clone().add(V(rand(-500, 500), rand(-700, -250), rand(-500, 500))) : pick(hulks).position.clone().add(onSphere(50)); s.zap(a, b, { w: far ? 6 : 2.6, jag: .08, life: rand(.3, .6), color: pick(['#c9a8ff', '#8ac4ff', '#ff9ae8']), power: 3 }); fx.spawn(KIND.glow, b, { size: far ? 420 : 120, life: .4, color: '#b28cff', power: 1.1 }) }
    if (l < 0) { l = .14; fx.spawn(KIND.glow, p.clone().add(onSphere(rand(90, 420))), { size: rand(3, 9), life: 3, color: pick(['#8ad8ff', '#d9a8ff', '#ff9ad0']), power: 1.8, vel: onSphere(6) }) }
  } }
}

// 🛡 Tier 7: the Haven line holds off two carriers while you go for the flagship
const dreadnought = ({ assets, fx }, w) => {
  const ours = [[-900, 260, 900, .2], [-1350, -140, 300, .35], [1050, 330, 1000, -.25], [1500, -60, 250, -.4]].map(([x, y, z, a]) => put(assets, 'frigate', V(x, y, z), 2.1, V(a, 0, -1))), theirs = [[-1500, 380, -2500], [1700, 240, -2300]].map(([x, y, z]) => put(assets, 'bulwark', V(x, y, z), 3, V(-x * .0003, 0, 1))); w.root.add(...ours, ...theirs)
  const lines = ours.map((o, i) => warfare(fx, [theirs[i % 2]], o, { every: 1.1, back: '#8fe6ff' })); return { update: dt => ours.forEach((o, i) => { o.position.z -= dt * (i % 2 ? 3 : 2) }), war: (dt, G) => lines.forEach(f => f(dt, G)) }
}

// 👑 Tier 8: the gate is drawing power. Arcs crawl around the ring and the wreckage is pulled in
const gate = ({ fx }, w) => {
  const s = storm(w.root, 5), c = w.gateAt, at = (a, r, z = 60) => V(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, c.z + z); let t = 0, d = 0, motes = []
  return { update: dt => {
    s.update(dt); t -= dt; d -= dt; const live = w.portal.visible && w.portal.material.uniforms.o.value > .1
    if (t < 0 && live) { t = rand(.16, .6); const a = rand(6.283), span = rand(.35, 1.1), far = Math.random() < .3; s.zap(at(a, 318), far ? at(a + rand(2, 4), rand(40, 200), 10) : at(a + span, 318), { w: 2.8, jag: .1, life: rand(.2, .45), color: pick(['#ffd9a0', '#ff9a5a', '#fff0d0']), power: 3 }); fx.spawn(KIND.glow, at(a, 318), { size: 70, life: .2, color: '#ffc080', power: 1.8 }) }
    if (d < 0 && live) { d = .05; motes.push({ a: rand(6.283), r: rand(380, 620), z: rand(120, 420), t: 0 }) }
    motes = motes.filter(m => m.r > 24 && live); motes.forEach(m => { m.t += dt; const k = 1 + (620 - m.r) / 260; m.r -= dt * 60 * k; m.a += dt * .5 * k; m.z += (8 - m.z) * dt * .5; if (Math.random() < dt * 34) fx.spawn(KIND.spark, at(m.a, m.r, m.z), { size: 3.4, life: .5, color: '#ffb46a', power: 2.2 }) })
  } }
}

// 🫀 Tier 10: pulses of light run down the throat toward the Prime, like a heartbeat
const core = (ctx, w) => {
  const N = 7, GAP = 210, mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .62, .2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), im = new THREE.InstancedMesh(new THREE.TorusGeometry(42.5, .55, 6, 56), mat, N), m = new THREE.Matrix4(); im.frustumCulled = false; w.root.add(im); let t = 0
  return { update: (dt, p) => { t += dt; const run = t * 150; for (let i = 0; i < N; i++) { const z = Math.min(200, Math.floor((p.z + run) / GAP) * GAP - run + GAP - i * GAP), on = z > -4190; const a = w.axis({ z }).clone(), b = w.axis({ z: z - 20 }).clone(); m.compose(a, lookQuat(b.sub(a)), on ? V(1, 1, 1) : V()); im.setMatrixAt(i, m) } im.instanceMatrix.needsUpdate = true; mat.color.setRGB(2.4, .62, .2).multiplyScalar(.45 + .55 * smooth(-1, 1, Math.sin(t * 5))) } }
}
export const DRESS = Object.freeze({ station, belt, canyon, wrecks, dreadnought, gate, core })
