// 💡 The living cockpit: light strips that show how the ship feels, a hologram of your target, and a light that speaks
import * as THREE from 'three'
import { damp } from '../core/math.js'
const HOLO = color => new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) }, t: { value: 0 }, k: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 n,v;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-p.xyz;y=p.y;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'uniform vec3 c;uniform float t,k;varying vec3 n,v;varying float y;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.6),l=.62+.38*step(.35,fract(y*260.+t*1.5)),b=smoothstep(.03,.0,abs(fract(y*3.-t*.35)-.5)*.3);gl_FragColor=vec4(c*(.10+f*.95+b*.5)*l*k,1.);}' })
const BEAM = color => new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) }, k: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(c*pow(1.-u.y,1.8)*.34*k,1.);}' })

export const createCabin = (cockpit, assets) => {
  const strips = [], find = n => cockpit.getObjectByName(n), charm = find('charm'), glow = new THREE.MeshBasicMaterial({ color: '#58d8ff', fog: false })
  find('accent')?.traverse(o => { if (o.isMesh) { o.material = glow; strips.push(o) } })
  const cone = new THREE.CylinderGeometry(.1, .045, .15, 24, 1, true); cone.translate(0, .075, 0)
  const pad = (x, color) => { const g = new THREE.Group(); g.position.set(x, -.18, -1.07); const beam = new THREE.Mesh(cone, BEAM(color)); g.add(beam); cockpit.add(g); return { g, beam } }
  // 🎯 Left: the target, turned the way it is really facing
  const L = pad(-.31, '#ff8a5a'), holo = HOLO('#ff7a4a'), models = new Map(), spin = new THREE.Group(); spin.position.y = .1; L.g.add(spin)
  const ghost = name => {
    if (!models.has(name)) { const o = assets.make(name); o.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(o), s = box.getBoundingSphere(new THREE.Sphere()), g = new THREE.Group(); o.traverse(m => { if (m.isMesh) { m.material = holo; m.castShadow = false } }); o.position.sub(s.center); g.add(o); g.scale.setScalar(.088 / s.radius); models.set(name, g); spin.add(g) }
    return models.get(name)
  }
  // 🗣 Right: whoever is on the radio. A ring of light that moves with the voice
  const R = pad(.31, '#5fe3ff'), N = 36, bars = new THREE.InstancedMesh(new THREE.BoxGeometry(.0042, 1, .0042), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), N), core = new THREE.Mesh(new THREE.IcosahedronGeometry(.021, 2), HOLO('#5fe3ff')); bars.frustumCulled = false; core.position.y = .085; R.g.add(bars, core)
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), C = new THREE.Color(), W = new THREE.Color(), st = { t: 0, talk: 0, k: 0, sx: 0, sz: 0, vx: 0, vz: 0, now: null }
  const update = (dt, s) => {
    st.t += dt; const t = st.t
    // Strips: blue and calm, orange under boost, red when the hull is hit
    const hurt = s.hurtT > .08, low = s.vit.hull < 30 ? .5 + .5 * Math.sin(t * 6) : 0; W.set(hurt ? (s.hurtHull ? '#ff2a12' : '#9ae6ff') : low > .4 ? '#ff3a1a' : s.boosting ? '#ff9a3a' : s.power === 'guns' ? '#ff6a5a' : s.power === 'shields' ? '#5affc0' : '#3fc4f5').multiplyScalar(hurt ? 2.2 : s.boosting ? 1.25 + .25 * Math.sin(t * 30) : .72 + .06 * Math.sin(t * 1.4)); glow.color.lerp(W, 1 - Math.exp(-dt * (hurt ? 30 : 5)))
    const name = s.target?.model ?? null; if (name !== st.now) { st.now = name; st.k = 0; models.forEach((g, k) => { g.visible = k === name }); if (name) ghost(name).visible = true }
    st.k = damp(st.k, name ? 1 : 0, 6, dt); const flick = st.k < .9 ? .4 + .6 * Math.abs(Math.sin(t * 60)) : .94 + .06 * Math.sin(t * 23); holo.uniforms.t.value = t; holo.uniforms.k.value = st.k * flick; holo.uniforms.c.value.set(s.target?.gold ? '#ffc23a' : '#ff6a3a'); L.beam.material.uniforms.c.value.copy(holo.uniforms.c.value); L.beam.material.uniforms.k.value = .25 + st.k * .75; if (s.target?.q) spin.quaternion.copy(s.target.q)
    st.talk = damp(st.talk, s.talk ? 1 : 0, s.talk ? 14 : 5, dt); C.set(s.talk ?? '#5fe3ff'); core.material.uniforms.c.value.lerp(C, .2); core.material.uniforms.t.value = t; const beat = Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3 + 1) + .3 * Math.sin(t * 23)); core.material.uniforms.k.value = .6 + st.talk * (.45 + beat * .45); core.scale.setScalar(1 + .05 * Math.sin(t * 2) + st.talk * beat * .5); R.beam.material.uniforms.c.value.copy(core.material.uniforms.c.value); R.beam.material.uniforms.k.value = .35 + st.talk * .8
    for (let i = 0; i < N; i++) { const a = i / N * 6.2832 + t * .25, h = .005 + .004 * Math.sin(i * .7 + t * 2) + st.talk * .062 * Math.abs(Math.sin(i * 1.9 + t * 13) * Math.sin(i * .6 - t * 7)); M.compose(P.set(Math.cos(a) * .056, .085, Math.sin(a) * .056), Q, S.set(1, h, 1)); bars.setMatrixAt(i, M) } bars.instanceMatrix.needsUpdate = true; bars.material.color.copy(core.material.uniforms.c.value).multiplyScalar(.6 + st.talk * .35)
    // 🕊 The little brass bird swings the way the ship throws it
    if (charm) { st.vx += ((s.turn?.y ?? 0) * -5 + (s.boosting ? 4 : 0) - st.sx * 34 - st.vx * 1.6) * dt; st.vz += ((s.turn?.x ?? 0) * -9 - st.sz * 34 - st.vz * 1.6 + s.hurtT * Math.sin(t * 40) * 20) * dt; st.sx += st.vx * dt; st.sz += st.vz * dt; charm.rotation.set(st.sx, Math.sin(t * .4) * .3, st.sz) }
  }
  return Object.freeze({ update })
}
