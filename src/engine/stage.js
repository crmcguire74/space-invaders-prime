// 🎬 Renderer, sky, planets, lighting and desktop bloom
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

export const createStage = (canvas, { lite }) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.xr.enabled = true
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(72, 1, .12, 14000)
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#000', 1)
  const sky = new THREE.Group()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5000, 64, 40), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthWrite: false, depthTest: false, fog: false, color: '#f2f2f2' }))
  dome.renderOrder = -100; dome.frustumCulled = false
  sky.add(dome); scene.add(sky, sun, sun.target, hemi)

  // ✨ Bloom is desktop only. Composers cannot render to a headset
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 })
  const composer = new EffectComposer(renderer, target)
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .5, 1)
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass())

  const size = { w: 0, h: 0, scale: 1, adapt: 1 }
  const resize = () => {
    if (renderer.xr.isPresenting) return
    const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio, lite ? 1 : 1.5) * size.scale * size.adapt
    Object.assign(size, { w, h }); renderer.setPixelRatio(r); renderer.setSize(w, h, false)
    composer.setPixelRatio(r); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2)
    camera.aspect = w / h; camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize); resize()

  const pmrem = new THREE.PMREMGenerator(renderer)
  // 🌫 Atmosphere: a soft rim that fades to nothing at the outer edge and follows the sunlit side
  const air = color => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(color) }, s: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec3 n,w;void main(){n=mat3(modelMatrix)*normal;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform vec3 c,s;varying vec3 n,w;void main(){vec3 m=normalize(n),v=normalize(cameraPosition-w);float f=clamp(dot(m,v),0.,1.);
float d=smoothstep(-.25,.7,dot(m,s));gl_FragColor=vec4(c*smoothstep(0.,.27,f)*pow(1.-f,2.6)*d*1.5,1.);
#include <colorspace_fragment>
}`,
  })
  const planetGroup = new THREE.Group(); sky.add(planetGroup)
  const sphere = new THREE.SphereGeometry(1, 96, 64), still = { env: null }

  // 🌍 Swap the whole environment for a tier
  const setEnvironment = async (env, assets) => {
    const [pano, ...maps] = await Promise.all([assets.pano(env.pano), ...env.planets.map(p => Promise.all([
      assets.texture(`textures/planet_${p.map}_color.webp`, { srgb: true }),
      p.map === 'giant' ? null : assets.texture(`textures/planet_${p.map}_normal.webp`),
      p.glow ? assets.texture(`textures/planet_${p.map}_glow.webp`, { srgb: true }) : null]))])
    dome.material.map = pano; dome.material.needsUpdate = true
    planetGroup.clear()
    const dir = new THREE.Vector3(...(env.sun.key ?? env.sun.dir)).normalize() // key: where the light comes from when the painted sun would leave ships in silhouette
    env.planets.forEach((p, i) => {
      const [map, normalMap, emissiveMap] = maps[i]
      const ball = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ map, normalMap, emissiveMap, emissive: emissiveMap ? '#ffffff' : '#000000', emissiveIntensity: p.glow ?? 0, roughness: .95, metalness: 0, envMapIntensity: .12, fog: false, depthWrite: false, depthTest: false }))
      ball.scale.setScalar(p.r); ball.position.set(...p.at); ball.rotation.set(p.tilt, 1, p.tilt * .5); ball.renderOrder = -50 + i * 2; ball.frustumCulled = false
      planetGroup.add(ball)
      if (p.air) { const a = new THREE.Mesh(sphere, air(p.air)); a.material.uniforms.s.value.copy(dir); a.scale.setScalar(p.r * 1.035); a.position.copy(ball.position); a.renderOrder = ball.renderOrder + 1; planetGroup.add(a) }
    })
    still.env?.dispose(); still.env = pmrem.fromEquirectangular(pano); scene.environment = still.env.texture; scene.environmentIntensity = env.fill ?? 1
    sun.color.set(env.sun.color); sun.intensity = env.sun.power; still.dir = dir
    hemi.color.set(env.ambient[0]); hemi.groundColor.set(env.ambient[1]); hemi.intensity = env.ambient[2]
    scene.fog = env.fog ? new THREE.FogExp2(env.fog[0], env.fog[1]) : null
  }
  const update = (pos, dt) => {
    sky.position.copy(pos); planetGroup.position.copy(pos).multiplyScalar(-.16)
    planetGroup.children.forEach(b => b.material.isMeshStandardMaterial && (b.rotation.y += dt * .004))
    if (still.dir) { sun.position.copy(pos).addScaledVector(still.dir, 500); sun.target.position.copy(pos) }
  }
  const render = () => (renderer.xr.isPresenting || size.plain ? renderer.render(scene, camera) : composer.render())
  const quality = { set: q => { size.plain = q === 'low'; size.scale = q === 'low' ? .8 : 1; resize() } }
  // 🐢 Slow graphics card: lower the resolution a step at a time rather than drop frames
  const adapt = ms => { if (renderer.xr.isPresenting || ms < 20.5 || size.adapt <= .62) return false; size.adapt *= .85; resize(); return true }
  return Object.freeze({ adapt, renderer, scene, camera, sun, hemi, bloom, setEnvironment, update, render, resize, quality, size })
}
