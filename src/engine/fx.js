// 💥 Particles, bolts and debris. Fixed-size pools, so combat never allocates draw calls
import * as THREE from 'three'
import { V, rand, onSphere, lookQuat } from '../core/math.js'

export const KIND = Object.freeze({ glow: 0, fire: 1, ring: 2, spark: 3, smoke: 4, flare: 5 })
const VERT = `attribute vec4 aPos;attribute vec4 aCol;attribute vec4 aInf;varying vec2 u;varying vec4 c;varying vec3 f;varying float fd;
void main(){u=position.xy*2.;c=aCol;f=aInf.xyz;vec4 m=viewMatrix*vec4(aPos.xyz,1.);float s=sin(aInf.y),k=cos(aInf.y);vec2 p=position.xy;
p=mat2(k,s,-s,k)*p;m.xy+=p*aPos.w;fd=-m.z;gl_Position=projectionMatrix*m;}`
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.3+n(p*4.3+7.)*.2;}
`
// 🔥 Fire starts white hot, cools through its own colour, and ends as smoke lit by the sun
const FRAG = `uniform vec3 sun,sunCol;varying vec2 u;varying vec4 c;varying vec3 f;varying float fd;
${NOISE}void main(){float r=length(u);if(r>1.)discard;float k=f.x,t=f.z,a=0.,cover=0.;vec3 col=c.rgb;
if(k<.5){a=pow(1.-r,2.4);}
else if(k<1.5||(k>3.5&&k<4.5)){bool fire=k<1.5;float e=fb(u*1.7+f.y*9.+vec2(0.,t*.6)),e2=fb(u*4.2+f.y*5.-t*.5);
float d=smoothstep(0.,.5,(1.-r)*1.35+(e-.5)*1.5-.12-(fire?t*.45:0.));
vec3 nn=normalize(vec3(u+(e2-.5)*1.1,sqrt(max(0.,1.-r*r))+.15));float lit=clamp(dot(nn,sun)*.6+.4,0.,1.);vec3 smoke=(fire?vec3(.05,.045,.042):c.rgb)*(.25+2.2*lit*lit)*sunCol;
if(fire){float q=(e*.75+e2*.55)*1.35+(1.-r)*.45-t*1.75;vec3 hot=mix(c.rgb*vec3(.5,.28,.22),c.rgb*1.5,smoothstep(.12,.5,q));hot=mix(hot,vec3(1.,.9,.72)*3.2,smoothstep(.62,1.15,q)*(1.-t));
col=hot*smoothstep(.05,.3,q)+smoke*smoothstep(.15,.7,t);cover=mix(.35,.8,smoothstep(0.,.5,t));a=d*(1.-t*t);}
else{col=smoke;cover=1.;a=d*.75;}}
else if(k<2.5){float w=.03+.1*(1.-t);a=smoothstep(w,0.,abs(r-.9))+pow(r,8.)*.3*step(r,.9);a*=.75+.5*n(vec2(atan(u.y,u.x)*5.,f.y));}
else if(k<3.5){a=pow(1.-r,1.5)*1.6;}
else{float x=exp(-abs(u.y)*34.)*exp(-abs(u.x)*2.4)+exp(-abs(u.x)*34.)*exp(-abs(u.y)*6.)*.45+pow(1.-r,6.);a=x*smoothstep(1.,.5,r);}
a*=c.a;gl_FragColor=vec4(col*a,a*cover);
#include <colorspace_fragment>
}`

// ➖ Anything long and bright: laser bolts, engine flames, flying sparks. A strip that always turns its face to the eye
export const STRIP = Object.freeze({ bolt: 0, flame: 1, spark: 2, trail: 3 })
const SVERT = `attribute vec4 bPos;attribute vec4 bDir;attribute vec4 bCol;attribute vec2 bInf;varying vec2 u;varying vec4 c;varying vec2 f;
void main(){u=vec2(position.x*2.,position.y+.5);c=bCol;f=bInf;vec3 s=cross(bDir.xyz,cameraPosition-bPos.xyz);float l=length(s);s=l>1e-4?s/l:vec3(1.,0.,0.);
gl_Position=projectionMatrix*viewMatrix*vec4(bPos.xyz+bDir.xyz*bPos.w*u.y+s*position.x*bDir.w,1.);}`
const SFRAG = `uniform float time;varying vec2 u;varying vec4 c;varying vec2 f;
${NOISE}void main(){float x=abs(u.x),y=u.y;vec3 col;
if(f.x<.5){float e=smoothstep(0.,.16,y)*smoothstep(1.,.86,y);col=(c.rgb*(exp(-x*6.5)*.5+exp(-x*x*70.))+vec3(1.)*exp(-x*x*260.)*1.6)*e*smoothstep(1.,.6,x);}
else if(f.x<1.5){float w=mix(.5,.1,pow(y,.7)),r=x/w,g=n(vec2(u.x*3.+f.y,y*7.-time*16.)),b=exp(-r*r*1.7)*pow(1.-y,1.6);
float d=pow(.5+.5*cos(y*34.),5.)*exp(-r*r*7.)*exp(-y*3.6);col=c.rgb*b*(.55+.8*g)+mix(c.rgb,vec3(1.3),.75)*(exp(-r*r*8.)*exp(-y*5.5)*1.7+d*.9);col*=smoothstep(1.,.75,x);}
else if(f.x>2.5){col=c.rgb*(exp(-x*x*5.)+exp(-x*x*60.)*.6)*mix(f.y,1.,y)*smoothstep(1.,.8,x);}
else{col=mix(c.rgb,vec3(1.,.95,.85)*max(c.r,c.b),y*.6)*exp(-x*x*7.)*pow(y,1.6)*smoothstep(1.,.93,y);}
gl_FragColor=vec4(col*c.a,0.);
#include <colorspace_fragment>
}`

export const createFx = (scene, { lite }) => {
  const MAX = lite ? 800 : 2600
  const geo = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1)
  geo.index = q.index; geo.setAttribute('position', q.attributes.position)
  const attr = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); return a }
  const aPos = attr('aPos'), aCol = attr('aCol'), aInf = attr('aInf')
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { sun: { value: V(0, 1, 0) }, sunCol: { value: new THREE.Color('#fff') } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }))
  mesh.frustumCulled = false; mesh.renderOrder = 20; scene.add(mesh)

  const live = [], flash = [], C = new THREE.Color()
  const add = p => { live.length < MAX - 200 ? live.push(p) : (live[Math.floor(rand(live.length))] = p) }
  const spawn = (kind, pos, { vel, size = 4, grow = 1, life = .5, color = '#ffb060', alpha = 1, power = 1.5, drag = 0, rot = rand(6.28) } = {}) => {
    C.set(color); add({ kind, p: pos.clone(), v: vel ? vel.clone() : null, size, grow, life, t: 0, r: C.r * power, g: C.g * power, b: C.b * power, a: alpha, drag, rot })
  }
  // 💡 One-frame light sprite for engines, pickups and charge-ups
  const glow = (pos, size, color, power = 1.5, alpha = 1, kind = KIND.glow) => { if (flash.length < 190) { C.set(color); flash.push([pos.x, pos.y, pos.z, size, C.r * power, C.g * power, C.b * power, alpha, kind]) } }

  // ➖ Strips: one draw call for every bolt, flame and spark
  const STRIPS = lite ? 420 : 1100, sg = new THREE.InstancedBufferGeometry(); sg.index = q.index; sg.setAttribute('position', q.attributes.position)
  const strip = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(STRIPS * k), k); a.setUsage(THREE.DynamicDrawUsage); sg.setAttribute(n, a); return a }
  const bPos = strip('bPos', 4), bDir = strip('bDir', 4), bCol = strip('bCol', 4), bInf = strip('bInf', 2); let ns = 0
  const stripMesh = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: { time: { value: 0 } }, vertexShader: SVERT, fragmentShader: SFRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }))
  stripMesh.frustumCulled = false; stripMesh.renderOrder = 21; scene.add(stripMesh)
  const lay = (kind, px, py, pz, dx, dy, dz, len, w, r, g, b, a, seed = 0) => { if (ns >= STRIPS) return; const i = ns * 4; bPos.array[i] = px; bPos.array[i + 1] = py; bPos.array[i + 2] = pz; bPos.array[i + 3] = len; bDir.array[i] = dx; bDir.array[i + 1] = dy; bDir.array[i + 2] = dz; bDir.array[i + 3] = w; bCol.array[i] = r; bCol.array[i + 1] = g; bCol.array[i + 2] = b; bCol.array[i + 3] = a; bInf.array[ns * 2] = kind; bInf.array[ns * 2 + 1] = seed; ns++ }
  // 🔥 Engine flame from a nozzle. dir points the way the exhaust goes
  const flame = (pos, dir, len, width, color, power = 1.6) => { C.set(color).multiplyScalar(power); lay(STRIP.flame, pos.x, pos.y, pos.z, dir.x, dir.y, dir.z, len, width, C.r, C.g, C.b, 1, pos.x % 7) }
  // 🌠 A ribbon through past positions [{p, a}], oldest first. Each piece fades into the next
  const trail = (pts, width, color, power = 1) => { C.set(color).multiplyScalar(power); const n = pts.length - 1; for (let i = 0; i < n; i++) { const a = pts[i].p, b = pts[i + 1].p, x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z); if (L < .01 || L > 400) continue; const k = (i + 1) / n * pts[i + 1].a, was = i / n * pts[i].a; if (k < .01) continue; lay(STRIP.trail, a.x, a.y, a.z, x / L, y / L, z / L, L, width * (.35 + .65 * (i + 1) / n), C.r * k, C.g * k, C.b * k, 1, Math.min(1, was / k)) } }
  // 💫 The line of light a ship leaves as it drops out of a jump
  const rays = [], streak = (from, to, width, color, life = .5) => rays.push({ pts: [{ p: from.clone(), a: 0 }, { p: from.clone().lerp(to, .5), a: .6 }, { p: to.clone(), a: 1 }], width, color, life, t: life })
  const drawRays = dt => { for (let i = rays.length - 1; i >= 0; i--) { const r = rays[i]; r.t -= dt; if (r.t <= 0) { rays.splice(i, 1); continue } const k = r.t / r.life; trail(r.pts, r.width * k, r.color, 3.2 * k) } }
  const B = V(), M = new THREE.Matrix4(), S = V()
  const drawBolts = bolts => bolts.forEach(b => { B.copy(b.v).normalize(); const L = Math.min(b.gone ?? 99, b.len * (b.foe ? 1.5 : 2.6)), w = b.w * (b.foe ? 2.6 : 3.1); lay(STRIP.bolt, b.p.x - B.x * L, b.p.y - B.y * L, b.p.z - B.z * L, B.x, B.y, B.z, L, w, b.color.r, b.color.g, b.color.b, 1); if (flash.length < 150) flash.push([b.p.x - B.x * 2, b.p.y - B.y * 2, b.p.z - B.z * 2, b.w * (b.foe ? 5.5 : 3.4), b.color.r * .8, b.color.g * .8, b.color.b * .8, .8, KIND.glow]) })

  // 💡 A few moving lights, so explosions and guns light up hulls and the cockpit. Their number never changes, which would recompile shaders
  const lamps = Array.from({ length: lite ? 1 : 3 }, () => { const l = new THREE.PointLight('#fff', 0, 0, 1.6); scene.add(l); return { l, t: 0, life: 1, k: 0 } })
  const light = (pos, color, k, life = .4) => { const s = lamps.reduce((a, b) => (b.k * b.t / b.life < a.k * a.t / a.life ? b : a)); Object.assign(s, { t: life, life, k }); s.l.position.copy(pos); s.l.color.set(color) }

  // 🔩 Tumbling wreckage
  const CHUNKS = lite ? 40 : 140, chunkMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#3b3634', roughness: .6, metalness: .7 }), CHUNKS), chunks = []
  chunkMesh.frustumCulled = false; scene.add(chunkMesh)

  const sparks = (pos, n = 6, color = '#ffc27a', speed = 60) => { for (let i = 0; i < n; i++) spawn(KIND.spark, pos, { vel: onSphere(rand(speed * .3, speed)), size: rand(.5, 1.6), life: rand(.15, .6), color, power: 3, drag: 2 }) }
  const explode = (pos, r = 10, { color = '#ff7a2a', vel } = {}) => {
    const k = lite ? .5 : 1, n = Math.round((6 + Math.min(20, r * .55)) * k), drift = vel ? vel.clone().multiplyScalar(.3) : V(), core = color === '#ff7a2a' ? '#ffd9a8' : '#dff1ff'
    light(pos, color, 260 * r ** 1.5, .5 + r * .006)
    // Flash, star and shock wave
    spawn(KIND.glow, pos, { size: r * 9, grow: .35, life: .22, color: core, power: 2.4 }); spawn(KIND.glow, pos, { size: r * 15, grow: 1.2, life: .55, color, power: .5 })
    spawn(KIND.flare, pos, { size: r * 17, grow: 1.15, life: .28, color: core, power: 2.2, rot: 0 }); spawn(KIND.ring, pos, { size: r * 1.5, grow: 6.5, life: .6, color, power: 1.6, alpha: .8 }); if (r > 24) spawn(KIND.ring, pos, { size: r * 1.2, grow: 12, life: 1.3, color: core, power: .8, alpha: .5 })
    // Fireball: a fast bright burst, then slower fire that cools into smoke
    for (let i = 0; i < n; i++) { const o = onSphere(1); spawn(KIND.fire, pos.clone().addScaledVector(o, rand(r * .5)), { vel: o.multiplyScalar(rand(r * .5, r * 2.6)).add(drift), size: rand(r * .9, r * 2), grow: 2.1, life: rand(.5, 1.5), color, power: 1.6, drag: 2.2 }) }
    for (let i = 0; i < n * .5; i++) spawn(KIND.smoke, pos.clone().add(onSphere(rand(r * .7))), { vel: onSphere(rand(r * .6)).add(drift), size: rand(r * 1.1, r * 2.2), grow: 2.6, life: rand(1.4, 2.8), color: '#2b2624', alpha: .5, drag: 1 })
    for (let i = 0; i < 26 * k; i++) spawn(KIND.spark, pos, { vel: onSphere(rand(r * 2, 50 + r * 9)).add(drift), size: rand(.6, 1.3) * (1 + r * .03), life: rand(.35, 1.5), color: core, power: 2.6, drag: 1.3 })
    for (let i = 0; i < 9 * k; i++) { const c = { p: pos.clone().add(onSphere(r * .3)), v: onSphere(rand(r, r * 4.5)).add(vel ? vel.clone().multiplyScalar(.5) : V()), q: new THREE.Quaternion().random(), ax: onSphere(1), w: rand(2, 8), s: rand(.05, .17) * r, t: rand(1.4, 3), hot: i < 4 && !lite, c: color, e: 0 }; chunks.length < CHUNKS ? chunks.push(c) : (chunks[Math.floor(rand(CHUNKS))] = c) }
  }
  // 🪨 Rock and scrap break into dust and pieces, without fire
  const shatter = (pos, r, color = '#8a7a68') => {
    const k = lite ? .5 : 1, big = Math.min(r, 50)
    for (let i = 0; i < 12 * k; i++) spawn(KIND.smoke, pos.clone().add(onSphere(rand(big * .6))), { vel: onSphere(rand(big * 1.2)), size: rand(big * .9, big * 2), grow: 2.2, life: rand(.7, 1.7), color, alpha: .55, drag: 1.5 })
    spawn(KIND.ring, pos, { size: big * 1.4, grow: 3.4, life: .4, color: '#ffe0b8', power: 1.1, alpha: .6 }); sparks(pos, 12, '#ffd9a0', 90)
    for (let i = 0; i < 14 * k; i++) { const c = { p: pos.clone().add(onSphere(big * .5)), v: onSphere(rand(big * .6, 20 + big * 2)), q: new THREE.Quaternion().random(), ax: onSphere(1), w: rand(1, 6), s: rand(.08, .24) * big, t: rand(1.6, 3.4), hot: false, c: color, e: 0 }; chunks.length < CHUNKS ? chunks.push(c) : (chunks[Math.floor(rand(CHUNKS))] = c) }
  }
  const dq = new THREE.Quaternion()
  const update = dt => {
    for (let i = live.length - 1; i >= 0; i--) {
      const p = live[i]; p.t += dt
      if (p.t >= p.life) { live[i] = live[live.length - 1]; live.pop(); continue }
      if (p.v) { p.p.addScaledVector(p.v, dt); p.drag && p.v.multiplyScalar(Math.exp(-p.drag * dt)) }
    }
    for (const s of lamps) { s.t = Math.max(0, s.t - dt); s.l.intensity = s.k * (s.t / s.life) ** 2 }
    stripMesh.material.uniforms.time.value += dt; drawRays(dt)
    let n = 0
    for (const p of live) {
      const k = p.t / p.life, j = n * 4
      if (p.kind === KIND.spark && p.v) { const v = p.v.length() || 1, L = Math.min(16, v * .055 + p.size); lay(STRIP.spark, p.p.x - p.v.x / v * L, p.p.y - p.v.y / v * L, p.p.z - p.v.z / v * L, p.v.x / v, p.v.y / v, p.v.z / v, L, p.size * .55, p.r, p.g, p.b, p.a * (1 - k)); continue }
      aPos.array[j] = p.p.x; aPos.array[j + 1] = p.p.y; aPos.array[j + 2] = p.p.z; aPos.array[j + 3] = p.size * (1 + (p.grow - 1) * (1 - (1 - k) ** 2))
      aCol.array[j] = p.r; aCol.array[j + 1] = p.g; aCol.array[j + 2] = p.b; aCol.array[j + 3] = p.a * (p.kind === KIND.fire ? 1 : p.kind === KIND.smoke ? Math.min(1, k * 5) * (1 - k) : 1 - k)
      aInf.array[j] = p.kind; aInf.array[j + 1] = p.rot; aInf.array[j + 2] = k; n++
    }
    for (const g of flash) { const j = n * 4; aPos.array.set(g.slice(0, 4), j); aCol.array.set(g.slice(4, 8), j); aInf.array[j] = g[8]; aInf.array[j + 1] = 0; aInf.array[j + 2] = 0; n++ }
    flash.length = 0; geo.instanceCount = n; aPos.needsUpdate = aCol.needsUpdate = aInf.needsUpdate = true
    for (let i = chunks.length - 1; i >= 0; i--) { const c = chunks[i]; c.t -= dt; if (c.t <= 0) { chunks.splice(i, 1); continue } c.p.addScaledVector(c.v, dt); if (c.hot && (c.e -= dt) < 0) { c.e = .035; spawn(KIND.fire, c.p, { size: c.s * 3.2, grow: 1.9, life: .55, color: c.c, power: 1.5 }) } c.q.premultiply(dq.setFromAxisAngle(c.ax, c.w * dt)) }
    chunks.forEach((c, i) => chunkMesh.setMatrixAt(i, M.compose(c.p, c.q, S.setScalar(c.s * Math.min(1, c.t * 2)))))
    chunkMesh.count = chunks.length; chunkMesh.instanceMatrix.needsUpdate = true
    sg.instanceCount = ns; bPos.needsUpdate = bDir.needsUpdate = bCol.needsUpdate = bInf.needsUpdate = true; ns = 0
  }
  // ☀️ Smoke is shaded by the sun, in the eye's own frame
  const setSun = (dir, color, view) => { mesh.material.uniforms.sun.value.copy(dir).transformDirection(view); mesh.material.uniforms.sunCol.value.copy(color) }
  const clear = () => { lamps.forEach(s => { s.t = 0 }); live.length = flash.length = chunks.length = rays.length = 0 }
  return Object.freeze({ spawn, glow, sparks, explode, shatter, flame, trail, streak, light, setSun, drawBolts, update, clear, lookQuat, count: () => live.length })
}
