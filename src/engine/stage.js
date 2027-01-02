// 🎬 Renderer, sky, planets, lighting and desktop bloom
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

// 🎞 The camera's own look: sun shafts and lens flare, colour grade, lens edges and grain. Desktop only, like bloom
const GRADE = {
  uniforms: { tDiffuse: { value: null }, sun: { value: new THREE.Vector3(0, 0, 0) }, tint: { value: new THREE.Color('#fff') }, time: { value: 0 }, rush: { value: 0 }, aspect: { value: 1.78 }, shafts: { value: 1 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 sun,tint;uniform float time,rush,aspect,shafts;varying vec2 u;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float ghost(vec2 c,float r,float soft){vec2 d=(u-c)*vec2(aspect,1.);return smoothstep(r,r*soft,length(d));}
void main(){vec2 q=u-.5;float e=dot(q,q);vec2 s=q*e*(.006+rush*.05);
vec3 c=vec3(texture2D(tDiffuse,u+s).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-s).b);
if(rush>.01){vec3 b=c;for(int i=1;i<5;i++)b+=texture2D(tDiffuse,u-q*e*rush*.12*float(i)).rgb;c=mix(c,b/5.,smoothstep(.04,.4,e));}
if(sun.z>0.){vec2 p=sun.xy;float v=0.;for(int i=0;i<6;i++){float a=float(i)*1.0472;vec2 k=p+vec2(cos(a)/aspect,sin(a))*.012;v+=smoothstep(.72,1.,lum(texture2D(tDiffuse,clamp(k,0.,1.)).rgb));}
v=v/6.*sun.z*smoothstep(-.02,.06,min(min(p.x,1.-p.x),min(p.y,1.-p.y)));
if(shafts>.5){vec2 st=(p-u)*.085;float j=h(u+time);vec3 g=vec3(0.);float w=1.;for(int i=0;i<10;i++){vec2 k=u+st*(float(i)+j);g+=smoothstep(.78,1.,lum(texture2D(tDiffuse,clamp(k,0.,1.)).rgb))*w*tint;w*=.88;}c+=g*.026*sun.z*smoothstep(1.1,.1,length((u-p)*vec2(aspect,1.)));}
vec2 d=(u-p)*vec2(aspect,1.);float l=length(d);vec3 f=tint*(exp(-l*7.)*.34+exp(-abs(d.y)*120.)*exp(-abs(d.x)*2.6)*.3);
vec2 o=vec2(.5)-p;f+=vec3(.25,.6,1.)*ghost(p+o*1.35,.055,.6)*.055+vec3(1.,.5,.2)*ghost(p+o*1.7,.11,.85)*.035+vec3(.4,1.,.7)*ghost(p+o*.62,.028,.5)*.06+vec3(.7,.4,1.)*(ghost(p+o*2.1,.2,.92)-ghost(p+o*2.1,.185,.9))*.07;c+=f*v;}
float L=lum(c);c=mix(vec3(L),c,1.1);c=mix(c,c*vec3(.9,1.,1.1)+vec3(0.,.004,.01),(1.-smoothstep(0.,.45,L))*.55);c=mix(c,c*vec3(1.05,1.,.94),smoothstep(.5,1.,L)*.6);
c*=1.-smoothstep(.12,.62,e)*.55;c+=(h(u*vec2(917.,613.)+fract(time))-.5)*.022;gl_FragColor=vec4(c,1.);}`,
}

export const createStage = (canvas, { lite }) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  // 🌗 Only the player's ship casts shadows, so struts sweep across the cockpit as it turns
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.xr.enabled = true
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(72, 1, .12, 14000)
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#000', 1)
  if (!lite) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; sun.shadow.camera.near = 380; sun.shadow.camera.far = 620 }
  // 💡 A soft light over the camera's shoulder, so a ship against the sun keeps its shape
  const fill = new THREE.DirectionalLight('#9fc0ff', 0); scene.add(fill, fill.target)
  const shade = r => { const c = sun.shadow.camera; fill.intensity = r > 8 ? 1.5 : .35; if (lite || c.right === r) return; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix() }
  const sky = new THREE.Group()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5000, 64, 40), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthWrite: false, depthTest: false, fog: false, color: '#f2f2f2' }))
  dome.renderOrder = -100; dome.frustumCulled = false
  sky.add(dome); scene.add(sky, sun, sun.target, hemi)

  // ☀️ A headset gets no lens flare or bloom, so the sun carries its own glare there. Hulls and struts cover it, as they should
  const glare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color('#fff') } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=position.xy*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 c;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x),e=smoothstep(1.,.2,r),s=pow(abs(cos(a*3.+.4)),60.)*exp(-r*3.4)*.5+pow(abs(cos(a*5.-.7)),90.)*exp(-r*5.)*.35;gl_FragColor=vec4((c*(exp(-r*7.)*.8+exp(-r*2.6)*.22+s)+vec3(1.)*exp(-r*r*420.)*1.6)*e,1.);}' }))
  glare.scale.setScalar(4200); glare.renderOrder = -90; glare.frustumCulled = false; glare.visible = false; sky.add(glare)

  // ✨ Bloom is desktop only. Composers cannot render to a headset
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 })
  const composer = new EffectComposer(renderer, target)
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .5, .62, 1)
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass()); const grade = new ShaderPass(GRADE); composer.addPass(grade)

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
    dome.material.color.setScalar(.95 * (env.sky ?? 1)); still.shafts = env.shafts ?? 1; grade.uniforms.shafts.value = size.plain ? 0 : still.shafts; dome.material.map = pano; dome.material.needsUpdate = true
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
    sun.color.set(env.sun.color); sun.intensity = env.sun.power; still.dir = dir; still.sun = new THREE.Vector3(...env.sun.dir).normalize(); grade.uniforms.tint.value.set(env.sun.color); glare.material.uniforms.c.value.set(env.sun.color); glare.position.copy(still.sun).multiplyScalar(4000); glare.lookAt(sky.position)
    hemi.color.set(env.ambient[0]); hemi.groundColor.set(env.ambient[1]); hemi.intensity = env.ambient[2]
    scene.fog = env.fog ? new THREE.FogExp2(env.fog[0], env.fog[1]) : null
  }
  const P = new THREE.Vector3(), F = new THREE.Vector3()
  const update = (pos, dt, { rush = 0 } = {}) => {
    glare.visible = renderer.xr.isPresenting; sky.position.copy(pos); planetGroup.position.copy(pos).multiplyScalar(-.16)
    planetGroup.children.forEach(b => b.material.isMeshStandardMaterial && (b.rotation.y += dt * .004))
    if (still.dir) { sun.position.copy(pos).addScaledVector(still.dir, 500); sun.target.position.copy(pos) }
    camera.getWorldPosition(P); fill.position.copy(P).y += 14; fill.target.position.copy(pos); fill.target.updateMatrixWorld()
    const g = grade.uniforms; g.time.value = (g.time.value + dt) % 10; g.rush.value = rush; g.aspect.value = camera.aspect
    if (still.sun) { camera.updateWorldMatrix(true, false); camera.getWorldDirection(F); camera.getWorldPosition(P).addScaledVector(still.sun, 4000).project(camera); g.sun.value.set(P.x * .5 + .5, P.y * .5 + .5, Math.max(0, F.dot(still.sun)) ** .5) }
  }
  const render = () => (renderer.xr.isPresenting || size.plain ? renderer.render(scene, camera) : composer.render())
  const quality = { set: q => { size.plain = q === 'low'; grade.uniforms.shafts.value = q === 'low' ? 0 : still.shafts ?? 1; size.scale = q === 'low' ? .8 : 1; resize() } }
  // 🐢 Slow graphics card: lower the resolution a step at a time rather than drop frames
  const adapt = ms => { if (renderer.xr.isPresenting || ms < 20.5 || size.adapt <= .62) return false; grade.uniforms.shafts.value = 0; size.adapt *= .85; resize(); return true }
  // 🌑 Story scenes can switch the sky off and leave only what they light themselves
  const blackout = on => { dome.visible = planetGroup.visible = !on; grade.uniforms.shafts.value = on || size.plain ? 0 : still.shafts ?? 1 }
  return Object.freeze({ blackout, adapt, renderer, scene, camera, sun, hemi, bloom, setEnvironment, update, render, resize, quality, size, shade, sunDir: () => still.dir, sunSky: () => still.sun })
}
