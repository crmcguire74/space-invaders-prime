// 💔 What being hit looks like: the shield bubble, burns and fires on the hull, and sparks inside the cockpit
import * as THREE from 'three'
import { V, rand, pick, onSphere } from '../core/math.js'
import { KIND } from './fx.js'

// 📍 Places on the Peregrine that can burn, in its own frame (x right, y up, z back)
const SPOTS = Object.freeze([[-7, -.6, 2.8], [7, -.6, 2.8], [-2.5, 1.2, 3], [2.5, 1.2, 3], [-4.4, .3, .5], [4.4, .3, .5], [0, 1.4, 2], [0, .8, -5]])
const PANELS = [[-.72, .02, -1.02], [.72, .02, -1.02], [-.5, -.3, -.86], [.5, -.3, -.86], [0, .62, -1.1]]
const NOISE = 'float dh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float dn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}'

export const createDamage = ({ body, rig, cockpit, fx, lite }) => {
  const level = SPOTS.map(() => 0), u = { spots: { value: SPOTS.map(p => new THREE.Vector4(...p, 0)) }, time: { value: 0 }, flash: { value: new THREE.Color(0, 0, 0) } }

  // 🔥 Burns eat into the paint and glow along their cracks
  const scar = m => {
    const c = m.clone()
    c.onBeforeCompile = s => {
      Object.assign(s.uniforms, { dSpots: u.spots, dTime: u.time, dFlash: u.flash })
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vB;uniform vec4 dSpots[${SPOTS.length}];uniform float dTime;uniform vec3 dFlash;${NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nfloat burn=0.,rag=dn(vB*1.5)*.6+dn(vB*4.1)*.4;for(int i=0;i<${SPOTS.length};i++){float w=dSpots[i].w;if(w>0.)burn=max(burn,smoothstep(w,w*.3,length((vB-dSpots[i].xyz)*vec3(1.,.5,1.))+(rag-.5)*w*1.3));}\nfloat ember=smoothstep(.11,0.,abs(dn(vB*1.9+9.)-.5))*smoothstep(.3,.8,burn);diffuseColor.rgb*=mix(vec3(1.),vec3(.05,.042,.038),burn*.95);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,1.,burn);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.27,.04)*ember*(4.2+2.*sin(dTime*7.+vB.x*3.+vB.z*2.))+dFlash;')
    }
    c.customProgramCacheKey = () => 'scarred'; return c
  }
  body.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && o.material.map) o.material = scar(o.material) })

  // 🛡 Shield bubble: lights up where the shot landed, and ripples outward
  const su = { dir: { value: V(0, 0, -1) }, k: { value: 0 }, power: { value: 1 }, tint: { value: new THREE.Color('#5fd0ff') } }
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(1, lite ? 24 : 40, lite ? 14 : 24), new THREE.ShaderMaterial({ uniforms: su, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n;void main(){n=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 dir,tint;uniform float k,power;varying vec3 n;float hex(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.866)),p.x);}
void main(){float d=acos(clamp(dot(normalize(n),dir),-1.,1.)),t=1.-k;vec2 p=vec2(atan(n.x,-n.z)*7.,n.y*9.),r=vec2(1.,1.732),a=mod(p,r)-r*.5,b=mod(p-r*.5,r)-r*.5;float e=smoothstep(.34,.5,hex(dot(a,a)<dot(b,b)?a:b));
float hot=exp(-d*d*5.)*k*k,ring=smoothstep(.22,0.,abs(d-t*2.4))*k,all=k*.05;vec3 c=tint*((hot*1.5+ring*.8+all)*(.2+e))+vec3(1.)*exp(-d*d*40.)*k*k*.8;gl_FragColor=vec4(c*power,1.);}` }))
  bubble.scale.set(12, 5.6, 10.5); bubble.visible = false; bubble.frustumCulled = false; bubble.renderOrder = 22; rig.add(bubble)

  // ✴️ Sparks that jump out of the cockpit panels
  const N = 48, bits = Array.from({ length: N }, () => ({ p: V(0, -99, 0), v: V(), t: 0 })), pos = new THREE.BufferAttribute(new Float32Array(N * 3), 3)
  // Round, soft sparks that shrink with the cockpit, so they stay small in a headset
  const ember = (() => { const c = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }), g = c.getContext('2d'), a = g.createRadialGradient(16, 16, 0, 16, 16, 16); a.addColorStop(0, '#fff'); a.addColorStop(.35, 'rgba(255,255,255,.7)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c) })()
  const points = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', pos), new THREE.PointsMaterial({ color: new THREE.Color(3, 1.7, .7), size: .014, map: ember, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); points.onBeforeRender = () => { points.material.size = .014 * cockpit.scale.x * (cockpit.scale.x < 1 ? .7 : 1) }; points.frustumCulled = false; cockpit.add(points)
  let next = 0, leak = 0, spit = 0
  const spray = n => { const at = pick(PANELS); for (let i = 0; i < n; i++) { const b = bits[next++ % N]; b.p.set(...at); b.v.copy(onSphere(rand(.2, 1.1))); b.v.z = Math.abs(b.v.z) * .5; b.t = rand(.25, .7) } }

  // 💥 from: unit direction to the attacker in the ship's frame. shield and hull: points lost
  const hit = (from, { shield, hull }) => {
    if (shield > 0) { su.dir.value.copy(from ?? V(0, 1, 0)); su.k.value = 1 }
    if (hull <= 0) return
    u.flash.value.setRGB(.9, .22, .06)
    const score = ([x, , z]) => (from ? (x / 7) * from.x + (z / 5) * from.z : 0) + rand(.9), i = SPOTS.map((p, j) => [score(p) - level[j] * .5, j]).sort((a, b) => b[0] - a[0])[0][1]
    level[i] = Math.min(1, level[i] + hull / 42 + .05); spray(hull > 6 ? 18 : 8)
    const at = V(...SPOTS[i]).applyQuaternion(body.getWorldQuaternion(new THREE.Quaternion())).add(rig.position); if (body.visible) { fx.sparks(at, 12, '#ffb060', 50); fx.spawn(KIND.fire, at, { size: 5, grow: 2, life: .4, color: '#ff7a2a', power: 1.6 }) }
  }
  const burst = () => { su.k.value = 1; su.power.value = 2.4; su.tint.value.set('#ff8a5a') }

  let was = 100; const Q = new THREE.Quaternion(), P = V()
  const update = (dt, hull, vel) => {
    // Repairs wipe the burns in step with the hull
    if (hull > was) { const k = was >= 100 ? 0 : (100 - hull) / (100 - was); level.forEach((l, i) => { level[i] = l * k < .03 ? 0 : l * k }) } was = hull
    u.time.value += dt; u.flash.value.multiplyScalar(Math.exp(-dt * 9)); level.forEach((l, i) => { u.spots.value[i].w = l > 0 ? 1.1 + l * 3.1 : 0 })
    su.k.value = Math.max(0, su.k.value - dt * 2.1); bubble.visible = su.k.value > 0; if (!bubble.visible) { su.power.value = 1; su.tint.value.set('#5fd0ff') } bubble.material.uniforms.power.value = Math.min(su.power.value, body.visible ? 2.4 : 1.2)
    for (let i = 0; i < N; i++) { const b = bits[i]; if (b.t > 0) { b.t -= dt; b.v.y -= dt * 2.4; b.p.addScaledVector(b.v, dt) } else b.p.y = -99; pos.setXYZ(i, b.p.x, b.p.y, b.p.z) } pos.needsUpdate = true; points.visible = cockpit.visible
    if (hull < 40 && hull > 0 && (spit -= dt) < 0) { spit = rand(.8, 1 + hull / 12); spray(7) }
    // 🌫 Smoke from the worst burns, then open fire when the hull is nearly gone
    if (!body.visible || hull >= 72 || (leak -= dt) > 0) return
    leak = lite ? .09 : .035; body.getWorldQuaternion(Q)
    level.forEach((l, i) => { if (l < .22) return; P.set(...SPOTS[i]).applyQuaternion(Q).add(rig.position); const v = vel.clone().multiplyScalar(.72).add(onSphere(3))
      if (Math.random() < .35 + l * .5) fx.spawn(KIND.smoke, P, { vel: v, size: rand(1.6, 2.8) + l * 1.6, grow: 2.6, life: rand(.4, .8), color: hull < 40 ? '#191615' : '#5a5653', alpha: .3 + l * .4 })
      if (hull < 50 && Math.random() < .25 + l * .7) fx.spawn(KIND.fire, P, { vel: vel.clone().multiplyScalar(.86).add(onSphere(3)), size: rand(1.4, 2.4) + l * 1.8, grow: 1.5, life: rand(.2, .42), color: '#ff7a2a', power: 1.5 })
      if (Math.random() < .05) fx.sparks(P.clone(), 3, '#ffc070', 30) })
  }
  return Object.freeze({ hit, burst, update, spots: () => SPOTS.map(([x, , z], i) => ({ x, z, k: level[i] })).filter(s => s.k > 0), engine: side => Math.min(1, level[side < 0 ? 2 : 3] + level[side < 0 ? 4 : 5] * .4) })
}
