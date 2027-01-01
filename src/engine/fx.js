// 💥 Particles, bolts and debris. Fixed-size pools, so combat never allocates draw calls
import * as THREE from 'three'
import { V, rand, onSphere, lookQuat } from '../core/math.js'

export const KIND = Object.freeze({ glow: 0, fire: 1, ring: 2, spark: 3, smoke: 4, flare: 5 })
const VERT = `attribute vec4 aPos;attribute vec4 aCol;attribute vec4 aInf;varying vec2 u;varying vec4 c;varying vec3 f;varying float fd;
void main(){u=position.xy*2.;c=aCol;f=aInf.xyz;vec4 m=viewMatrix*vec4(aPos.xyz,1.);float s=sin(aInf.y),k=cos(aInf.y);vec2 p=position.xy;
p=mat2(k,s,-s,k)*p;m.xy+=p*aPos.w;fd=-m.z;gl_Position=projectionMatrix*m;}`
const FRAG = `varying vec2 u;varying vec4 c;varying vec3 f;varying float fd;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.3+n(p*4.3+7.)*.2;}
void main(){float r=length(u);if(r>1.)discard;float k=f.x,t=f.z,a=0.;vec3 col=c.rgb;float add=1.;
if(k<.5){a=pow(1.-r,2.4);}
else if(k<1.5){float e=fb(u*2.2+f.y*9.);float m=1.-r*1.05+ (e-.5)*1.1-t*.95;a=smoothstep(0.,.42,m);col=mix(vec3(.35,.05,.015),c.rgb,smoothstep(.05,.5,m));col=mix(col,vec3(1.,.86,.6)*1.6,smoothstep(.5,1.,m)*(1.-t));}
else if(k<2.5){float w=.05+.1*(1.-t);a=smoothstep(w,0.,abs(r-.88))+pow(r,6.)*.25*step(r,.88);}
else if(k<3.5){a=pow(1.-r,1.5)*1.6;}
else if(k<4.5){float e=fb(u*1.8+f.y*7.);a=smoothstep(.15,.75,(1.-r)*1.3*e*1.6)*.7;add=0.;}
else{float x=exp(-abs(u.y)*26.)*exp(-abs(u.x)*2.6)+exp(-abs(u.x)*30.)*exp(-abs(u.y)*5.)*.5+pow(1.-r,5.);a=x*smoothstep(1.,.5,r);}
a*=c.a;gl_FragColor=vec4(col*a,a*(1.-add));
#include <colorspace_fragment>
}`

export const createFx = (scene, { lite }) => {
  const MAX = lite ? 700 : 1800
  const geo = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1)
  geo.index = q.index; geo.setAttribute('position', q.attributes.position)
  const attr = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); return a }
  const aPos = attr('aPos'), aCol = attr('aCol'), aInf = attr('aInf')
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }))
  mesh.frustumCulled = false; mesh.renderOrder = 20; scene.add(mesh)

  const live = [], flash = [], C = new THREE.Color()
  const add = p => { live.length < MAX - 200 ? live.push(p) : (live[Math.floor(rand(live.length))] = p) }
  const spawn = (kind, pos, { vel, size = 4, grow = 1, life = .5, color = '#ffb060', alpha = 1, power = 1.5, drag = 0, rot = rand(6.28) } = {}) => {
    C.set(color); add({ kind, p: pos.clone(), v: vel ? vel.clone() : null, size, grow, life, t: 0, r: C.r * power, g: C.g * power, b: C.b * power, a: alpha, drag, rot })
  }
  // 💡 One-frame light sprite for engines, pickups and charge-ups
  const glow = (pos, size, color, power = 1.5, alpha = 1, kind = KIND.glow) => { if (flash.length < 190) { C.set(color); flash.push([pos.x, pos.y, pos.z, size, C.r * power, C.g * power, C.b * power, alpha, kind]) } }

  // ➖ Bolts
  const BOLTS = 260, boltGeo = new THREE.CylinderGeometry(.16, .34, 1, 6, 1).rotateX(-Math.PI / 2)
  const boltMesh = new THREE.InstancedMesh(boltGeo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), BOLTS)
  boltMesh.setColorAt(0, C.set('#fff')); boltMesh.frustumCulled = false; boltMesh.renderOrder = 19; scene.add(boltMesh)
  const M = new THREE.Matrix4(), S = V()
  const drawBolts = bolts => {
    const n = Math.min(BOLTS, bolts.length)
    for (let i = 0; i < n; i++) { const b = bolts[i]; boltMesh.setMatrixAt(i, M.compose(b.p, b.q, S.set(b.w, b.w, b.len))); boltMesh.setColorAt(i, b.color) }
    boltMesh.count = n; boltMesh.instanceMatrix.needsUpdate = true; boltMesh.instanceColor.needsUpdate = true
  }

  // 🔩 Tumbling wreckage
  const CHUNKS = lite ? 40 : 110, chunkMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#3b3634', roughness: .6, metalness: .7 }), CHUNKS), chunks = []
  chunkMesh.frustumCulled = false; scene.add(chunkMesh)

  const sparks = (pos, n = 6, color = '#ffc27a', speed = 60) => { for (let i = 0; i < n; i++) spawn(KIND.spark, pos, { vel: onSphere(rand(speed * .3, speed)), size: rand(.5, 1.6), life: rand(.15, .5), color, power: 3, drag: 2 }) }
  const explode = (pos, r = 10, { color = '#ff7a2a', vel } = {}) => {
    const k = lite ? .5 : 1, n = Math.round((5 + Math.min(18, r * .5)) * k)
    spawn(KIND.glow, pos, { size: r * 6, grow: .4, life: .28, color: '#ffd9a8', power: 2.6 })
    spawn(KIND.flare, pos, { size: r * 11, grow: 1.1, life: .25, color, power: 2, rot: 0 })
    spawn(KIND.ring, pos, { size: r * 1.5, grow: 5, life: .55, color, power: 1.3, alpha: .8 })
    for (let i = 0; i < n; i++) spawn(KIND.fire, pos.clone().add(onSphere(rand(r * .6))), { vel: onSphere(rand(r * 1.4)).add(vel ? vel.clone().multiplyScalar(.25) : V()), size: rand(r * .9, r * 2.1), grow: 1.8, life: rand(.45, 1.1), color, power: 1.7, drag: 1.4 })
    for (let i = 0; i < n * .6; i++) spawn(KIND.smoke, pos.clone().add(onSphere(rand(r * .6))), { vel: onSphere(rand(r * .7)), size: rand(r, r * 2), grow: 2.4, life: rand(1, 2), color: '#171312', power: 1, alpha: .5, drag: 1 })
    sparks(pos, Math.round(14 * k), '#ffcf8a', 40 + r * 6)
    for (let i = 0; i < 7 * k; i++) { const c = { p: pos.clone().add(onSphere(r * .3)), v: onSphere(rand(r, r * 4)).add(vel ? vel.clone().multiplyScalar(.5) : V()), q: new THREE.Quaternion().random(), ax: onSphere(1), w: rand(2, 8), s: rand(.05, .16) * r, t: rand(1.2, 2.6) }; chunks.length < CHUNKS ? chunks.push(c) : (chunks[Math.floor(rand(CHUNKS))] = c) }
  }
  const dq = new THREE.Quaternion()
  const update = dt => {
    for (let i = live.length - 1; i >= 0; i--) {
      const p = live[i]; p.t += dt
      if (p.t >= p.life) { live[i] = live[live.length - 1]; live.pop(); continue }
      if (p.v) { p.p.addScaledVector(p.v, dt); p.drag && p.v.multiplyScalar(Math.exp(-p.drag * dt)) }
    }
    let n = 0
    for (const p of live) {
      const k = p.t / p.life, j = n * 4
      aPos.array[j] = p.p.x; aPos.array[j + 1] = p.p.y; aPos.array[j + 2] = p.p.z; aPos.array[j + 3] = p.size * (1 + (p.grow - 1) * (1 - (1 - k) ** 2))
      aCol.array[j] = p.r; aCol.array[j + 1] = p.g; aCol.array[j + 2] = p.b; aCol.array[j + 3] = p.a * (p.kind === KIND.fire ? 1 : p.kind === KIND.smoke ? Math.min(1, k * 5) * (1 - k) : 1 - k)
      aInf.array[j] = p.kind; aInf.array[j + 1] = p.rot; aInf.array[j + 2] = k; n++
    }
    for (const g of flash) { const j = n * 4; aPos.array.set(g.slice(0, 4), j); aCol.array.set(g.slice(4, 8), j); aInf.array[j] = g[8]; aInf.array[j + 1] = 0; aInf.array[j + 2] = 0; n++ }
    flash.length = 0; geo.instanceCount = n; aPos.needsUpdate = aCol.needsUpdate = aInf.needsUpdate = true
    for (let i = chunks.length - 1; i >= 0; i--) { const c = chunks[i]; c.t -= dt; if (c.t <= 0) { chunks.splice(i, 1); continue } c.p.addScaledVector(c.v, dt); c.q.premultiply(dq.setFromAxisAngle(c.ax, c.w * dt)) }
    chunks.forEach((c, i) => chunkMesh.setMatrixAt(i, M.compose(c.p, c.q, S.setScalar(c.s * Math.min(1, c.t * 2)))))
    chunkMesh.count = chunks.length; chunkMesh.instanceMatrix.needsUpdate = true
  }
  const clear = () => { live.length = flash.length = chunks.length = 0 }
  return Object.freeze({ spawn, glow, sparks, explode, drawBolts, update, clear, lookQuat, count: () => live.length })
}
