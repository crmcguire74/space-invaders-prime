// 🧊 The newer places: the ice moon, the shipyard beside a star, and the passage inside the gate
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, rand, seeded, fbm, noise, smooth, lookQuat, onSphere } from '../core/math.js'
import { KIND } from '../engine/fx.js'
import { arches, base, field, scatter, terrain, warfare, JUNK } from './worlds.js'

const put = (assets, name, p, { s = 1, rot = [0, 0, 0] } = {}) => { const o = assets.make(name); o.position.copy(p); o.rotation.set(...rot); o.scale.setScalar(s); return o }

// 💎 Six-sided crystals, in clusters, all in one draw call. Each can be shot to pieces
const crystal = seed => { const r = seeded(seed), parts = Array.from({ length: 5 }, (_, i) => { const h = i ? .6 + r() * .9 : 2.1, w = i ? .16 + r() * .16 : .34, tip = new THREE.ConeGeometry(w, w * 2.1, 6), body = new THREE.CylinderGeometry(w, w * .72, h, 6, 1, true); tip.translate(0, h / 2 + w * 1.05, 0); body.translate(0, 0, 0); const g = mergeGeometries([body, tip]); g.translate(0, h * .42, 0); if (i) { g.rotateZ(.35 + r() * .5); g.rotateY(i * 1.57 + r()) } return g }); return mergeGeometries(parts).toNonIndexed() }
export const shards = (root, list, { color, emissive, glow = .6, tint }) => {
  const mat = new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: glow, roughness: .12, metalness: .15, envMapIntensity: 1.9, flatShading: true })
  // light gathers along the edges, the way it does in real ice
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.4);totalEmissiveRadiance*=.35+2.6*fr;') }
  const C = new THREE.Color(), M = (a, s) => new THREE.Matrix4().compose(a.p, a.q, V(s, s, s))
  ;[3, 8].forEach((seed, k) => { const mine = list.filter((_, i) => i % 2 === k); if (!mine.length) return; const geo = crystal(seed); geo.computeVertexNormals(); const im = new THREE.InstancedMesh(geo, mat, mine.length); mine.forEach((a, i) => { im.setMatrixAt(i, M(a, a.s)); if (tint) im.setColorAt(i, C.set(tint(i))); a.hide = () => { im.setMatrixAt(i, M(a, 0)); im.instanceMatrix.needsUpdate = true } }); im.computeBoundingSphere(); root.add(im) })
  return list
}

// 🌊 Light that runs along a tube or a strip
const FLOW = `uniform float t,k;uniform vec3 a,b;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`
export const flowing = (a, b, { k = 1, len = 40, body = 'float s=n(vec2(u.x*L-t*3.,u.y*4.))*.6+n(vec2(u.x*L*3.-t*7.,u.y*9.))*.4;float p=pow(.5+.5*cos(u.x*L*.8-t*5.),6.);gl_FragColor=vec4(mix(a,b,s)*(s*s*1.6+p*1.3)*k,1.);', side = THREE.DoubleSide } = {}) => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: k }, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) } }, transparent: true, depthWrite: false, side, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${FLOW}const float L=${len.toFixed(1)};void main(){${body}}` })

// 🧊 Tier 3: a crevasse through the ice. The floor is a frozen lake, and the walls glow from inside
const icePath = z => 200 * Math.sin(z / 510 + .4) + 70 * Math.sin(z / 205 + 2)
const RIGS = [-3350, -4750, -6150]
const iceGround = (x, z) => {
  const d = Math.abs(x - icePath(z)), open = Math.max(...RIGS.map(p => 1 - smooth(130, 430, Math.abs(z - p)))), w = 84 + 40 * noise(z / 170, 7) + open * 140, n = fbm(x / 120 + 40, z / 120, 4)
  const face = Math.abs(noise(x / 46, z / 46) - .5) * 2, wall = smooth(w * .84, w + 74, d), step = Math.floor(wall * 3 + face * .9) / 3
  return Math.max(0, n * 16 - 9) * (1 - wall) + (wall * .6 + step * .4) * (215 + 130 * noise(x / 240 + 3, z / 240)) + wall * face * 26 + smooth(300, 1300, d) * 210 * n
}
const glacier = ctx => {
  const { assets, fx } = ctx, root = new THREE.Group(), r = seeded(71)
  // 🌉 Bridges of ice across the crevasse, high enough to fly under
  const spans = arches(icePath, [-820, -1700, -2450, -4050, -5400])
  const iceMat = new THREE.MeshStandardMaterial({ color: '#8fc9e6', emissive: '#0d5f86', emissiveIntensity: .5, roughness: .3, metalness: .05, envMapIntensity: 1.5, flatShading: true }), bridges = new THREE.Mesh(spans, iceMat); root.add(bridges)
  const rocks = () => shards(root, field(r, assets.lite ? 90 : 170, q => { const z = 300 - q() * 6900, side = q() < .5 ? -1 : 1, x = icePath(z) + side * (62 + q() * 95); return V(x, iceGround(x, z) - 3, z) }, q => 7 + q() ** 2 * 22, p => RIGS.every(z => Math.abs(p.z - z) > 90 || Math.abs(p.x - icePath(z)) > 90)).map(a => ({ ...a, q: new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .5, r() * 6, (r() - .5) * .5)), r: a.s * 1.1 })), { color: '#a8e4ff', emissive: '#1a9fd0', glow: .8 })
  // 💨 Geysers go off down the crevasse, always somewhere ahead
  let t = 2, jets = []
  const update = (dt, p) => {
    t -= dt; if (t < 0) { t = rand(2, 4.5); const z = p.z - rand(260, 900), x = icePath(z) + rand(-70, 70); jets.push({ p: V(x, iceGround(x, z), z), t: 2.6 }) }
    jets = jets.filter(j => (j.t -= dt) > 0); jets.forEach(j => { if (Math.random() < dt * 40) fx.spawn(KIND.smoke, j.p, { vel: V(rand(-9, 9), rand(70, 130), rand(-9, 9)), size: rand(8, 16), grow: 4.5, life: 2, color: '#dff4ff', alpha: .5, drag: .6 }); if (Math.random() < dt * 14) fx.spawn(KIND.spark, j.p, { vel: V(rand(-26, 26), rand(90, 170), rand(-26, 26)), size: 1.2, life: 1.2, color: '#bff0ff', power: 1.6, drag: .4 }) })
  }
  const w = terrain(ctx, { pathX: icePath, ground: iceGround, lo: '#3f86ab', hi: '#e6f7ff', dk: '#123c56', dust: '#cfeaf7', extraRoot: root, rocks, rockName: 'Ice crystal', solids: [bridges], bounds: { c: V(0, 100, -3000), r: 4000 }, update,
    paint: `float flat_=smoothstep(.72,.97,vUp.y),low=1.-smoothstep(0.,120.,vW.y),cr=nn(vec3(vW.x*.05,vW.y*.011,vW.z*.05)),fi=nn(vec3(vW.x*.4,vW.y*.05,vW.z*.4)),vein=smoothstep(.06,.0,abs(nn(vW*.03+4.)-.5))+.6*smoothstep(.05,.0,abs(nn(vW*.085)-.5));
vec3 deep=vec3(.05,.27,.42),pale=vec3(.66,.86,.97);vec3 ice=mix(deep,pale,smoothstep(.28,.8,cr*.65+fi*.35));ice=mix(ice,vec3(.95,1.,1.04),flat_*smoothstep(3.,16.,vW.y)*.9);vec3 lake=mix(vec3(.015,.10,.17),vec3(.16,.40,.52),vein);ice=mix(ice,lake,(1.-smoothstep(.5,2.5,vW.y)));diffuseColor.rgb=ice*(.35+.75*vColor.r)*(.8+.35*nn(vW*.3));`,
    rough: 'roughnessFactor=mix(mix(.52,.28,fi),.07,1.-smoothstep(.5,2.5,vW.y));', shine: 'totalEmissiveRadiance+=vec3(.0,.20,.30)*(pow(cr,3.)*1.5+vein*.35)*low*(1.-flat_*.6);' })
  const gates = Array.from({ length: 7 }, (_, i) => { const z = -60 - i * 385, x = icePath(z), d = V(icePath(z - 30) - icePath(z + 30), 0, -60).normalize(), o = put(assets, 'navgate', V(x, 104 + 16 * Math.sin(i * 2), z), { s: 1.5 }); o.quaternion.copy(lookQuat(d)); root.add(o); return { p: o.position, d, o, state: 'wait' } })
  return { ...w, gates, pylons: RIGS }
}

// 🌋 Tier 6: a dreadnought in its cradle, with hoops of work arms around it and a star behind
const forge = ({ assets, fx }) => {
  const r = seeded(83), root = new THREE.Group(), at = V(0, -60, -700), sov = put(assets, 'sovereign', at, { s: 1.1 }); root.add(sov)
  const hoops = [-1000, -520, -40, 420].map((z, i) => put(assets, 'gantry', V(0, 20, at.z + z), { s: 2, rot: [0, 0, (i % 2 ? .12 : -.1)] })); root.add(...hoops)
  const spots = [[-620, 40, -1150], [640, 150, -850], [-600, 210, -420], [610, -60, -250]].map(p => V(...p))
  // molten metal runs from each crucible to the hull
  const melt = flowing('#ff3a08', '#ffd27a', { k: 1.5, len: 26 }), runs = spots.map((p, i) => { const end = V(Math.sign(p.x) * 190, -30, p.z), m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p.clone().add(V(0, -26, 0)), p.clone().lerp(end, .4).add(V(0, -90, 0)), end]), 30, 5, 8), melt); root.add(m); return m })
  const junk = field(r, 90, q => V((q() - .5) * 3600, (q() - .5) * 1500, 1300 - q() * 3800), q => 1 + q() * 3, p => Math.hypot(p.x, p.y) > 760 || p.z > 250); root.add(scatter(assets, JUNK, junk))
  const far = [[-3600, 700, -3200, 2.6], [3900, -500, -2600, 2.2]].map(([x, y, z, s], i) => put(assets, 'gantry', V(x, y, z), { s, rot: [.3, i + .6, .2] })); root.add(...far); let t = 0
  return { ...base(root, { rocks: junk.map(j => ({ ...j, r: j.s * 4 })), name: 'The new dreadnought: shoot the gold targets', solids: [sov, ...hoops], bounds: { c: V(0, 0, -700), r: 2900 }, update: dt => {
    melt.uniforms.t.value += dt; t -= dt; if (t < 0) { t = .07; const h = hoops[Math.floor(rand(4))], a = rand(-.5, 3.6), p = V(Math.cos(a) * 250 * 1.1, Math.sin(a) * 210, 0).add(h.position); fx.sparks(p, 3, '#ffc070', 90); if (Math.random() < .3) fx.spawn(KIND.glow, p, { size: 46, life: .12, color: '#bfe4ff', power: 2.4 }) }
  } }), sov, hoops, spots, runs, engines: [0, 112, -112].map((x, i) => V(x, i ? 0 : 8, 300)) }
}

// 🌀 Tier 9: the passage. A river of light with memories hung along it, and a black hole at the end
const rift = ({ assets, fx }) => {
  const r = seeded(97), root = new THREE.Group()
  const curve = new THREE.CatmullRomCurve3([[0, 0, 420], [0, 0, -120], [190, 90, -640], [120, 250, -1180], [-210, 160, -1700], [-330, -110, -2240], [20, -260, -2800], [330, -60, -3340], [180, 190, -3900], [0, 60, -4460], [0, 0, -4900]].map(p => V(...p)))
  const end = V(0, 0, -5700), pts = curve.getSpacedPoints(180), mats = []
  const swirl = flowing('#1c3dff', '#b06aff', { k: .3, len: 60, side: THREE.BackSide, body: 'float y=abs(fract(u.y+u.x*5.)*2.-1.);float s=pow(n(vec2(u.x*L*.5-t*1.6,y*26.)),3.5)*2.4+pow(n(vec2(u.x*L*1.3-t*3.4,y*70.)),6.)*5.;float e=smoothstep(0.,.05,u.x)*smoothstep(1.,.93,u.x);gl_FragColor=vec4(mix(a,b,n(vec2(u.x*9.,y*3.)))*s*k*e,1.);' })
  root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 220, 190, 26), swirl)); mats.push(swirl)
  // two rails of light to follow
  const rail = flowing('#3fd0ff', '#ffffff', { k: 1.1, len: 90 }); mats.push(rail)
  ;[-1, 1].forEach(s => { const line = pts.map((p, i) => { const d = (pts[i + 1] ?? p).clone().sub(pts[Math.max(0, i - 1)]).normalize(), side = V().crossVectors(d, V(0, 1, 0)).normalize(); return p.clone().addScaledVector(side, s * 40).add(V(0, -20, 0)) }); root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 400, .9, 6), rail)) })
  const clear = (p, rad) => pts.every(q => q.distanceTo(p) > rad * .12 + 62) && p.distanceTo(end) > 300
  const list = [...field(r, assets.lite ? 110 : 210, q => { const c = pts[Math.floor(q() * 180)], a = q() * 6.283, d = 80 + q() * 300; return V(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, c.z + (q() - .5) * 60) }, q => 9 + q() ** 2 * 30, clear), ...field(r, 60, q => end.clone().add(V(q() - .5, (q() - .5) * .8, q() - .5).normalize().multiplyScalar(420 + q() * 900)), q => 14 + q() ** 2 * 50, () => true)].map(a => ({ ...a, r: a.s * 1.05 }))
  const TINT = ['#6fd8ff', '#b48cff', '#ff8ae0', '#8affe0']; shards(root, list, { color: '#b9a4ff', emissive: '#7a4dff', glow: 1, tint: i => TINT[i % 4] })
  const ringGeo = new THREE.TorusGeometry(30, 1.1, 10, 64), inner = new THREE.CircleGeometry(29, 48), ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 2.6, 3.2), fog: false }), veil = flowing('#2a7bff', '#c9f4ff', { k: .5, len: 6, body: 'vec2 p=u*2.-1.;float l=length(p),w=l*4.-t*1.4;float s=n(mat2(cos(w),sin(w),-sin(w),cos(w))*p*5.+9.);gl_FragColor=vec4(mix(a,b,s)*(pow(l,3.)*.9+s*.35*l)*k,1.);' }); mats.push(veil)
  const gates = Array.from({ length: 10 }, (_, i) => { const u = (i + 1.2) / 11, p = curve.getPointAt(u), d = curve.getTangentAt(u), o = new THREE.Group(); o.add(new THREE.Mesh(ringGeo, ringMat), new THREE.Mesh(inner, veil)); o.position.copy(p); o.quaternion.copy(lookQuat(d)); root.add(o); return { p, d, o, state: 'wait' } })
  let t = 0
  return { ...base(root, { rocks: list, rockName: 'Memory crystal', bounds: { c: V(0, 0, -2800), r: 4100 }, update: (dt, p) => {
    mats.forEach(m => { m.uniforms.t.value += dt }); t -= dt; if (t < 0) { t = .12; const q = p.clone().add(V(rand(-260, 260), rand(-200, 200), -rand(250, 700))); fx.spawn(KIND.glow, q, { size: rand(6, 20), life: 1.4, color: TINT[Math.floor(rand(4))], power: 1.5, vel: V(rand(-10, 10), rand(-10, 10), 60) }) }
  } }), gates, arena: end, curve }
}
export const FRONTIER = Object.freeze({ glacier, forge, rift })
