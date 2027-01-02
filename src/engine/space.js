// ✨ Things around the ship that sell speed and depth: drifting dust, and the canopy glass
import * as THREE from 'three'
import { seeded } from '../core/math.js'

// 🌫 Specks that wrap around the ship for ever, and stretch into streaks with speed. The graphics card does all the work
export const createDust = (scene, { lite }) => {
  const N = lite ? 220 : 520, r = seeded(5), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = N
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, r), 4))
  const u = { at: { value: new THREE.Vector3() }, vel: { value: new THREE.Vector3(0, 0, -1) }, tint: { value: new THREE.Color('#cfe2ff') }, box: { value: 300 }, k: { value: 1 } }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 seed;uniform vec3 at,vel;uniform float box;varying vec2 u;varying float a;void main(){u=position.xy*2.;vec3 p=mod(seed.xyz*box-at,box)-box*.5;float d=length(p);p+=at;float v=length(vel);vec3 k=v>1.?vel/v:vec3(0.,0.,-1.);
vec3 s=normalize(cross(k,cameraPosition-p)+1e-5);float w=.05+seed.w*.09,l=w+v*.028;p+=k*position.y*l+s*position.x*w;a=smoothstep(box*.5,box*.3,d)*smoothstep(5.,16.,d)*(.35+seed.w*.65)*min(1.,.25+v*.006);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: 'uniform vec3 tint;uniform float k;varying vec2 u;varying float a;void main(){gl_FragColor=vec4(tint*a*k*exp(-u.x*u.x*3.)*smoothstep(1.,.3,abs(u.y)),1.);}' }))
  m.frustumCulled = false; m.renderOrder = 18; scene.add(m)
  return { update: (p, v) => { u.at.value.copy(p); u.vel.value.copy(v) }, set: (color, k = 1) => { u.tint.value.set(color); u.k.value = k } }
}

// ☁️ Banks of thin gas that drift past, lit from the sun's side. They give empty space something to fly through
export const createClouds = (scene, { lite }) => {
  const N = lite ? 8 : 24, r = seeded(23), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = N
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, r), 4))
  const u = { at: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3(0, 0, -1) }, tint: { value: new THREE.Color('#6a7fb0') }, glow: { value: new THREE.Color('#fff') }, k: { value: 0 }, t: { value: 0 } }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 seed;uniform vec3 at;varying vec2 u;varying vec3 d;varying float a,s;const vec3 B=vec3(3600.,1700.,3600.);void main(){u=position.xy*2.;s=seed.w;vec3 p=mod(seed.xyz*B-at,B)-B*.5;float l=length(p/vec3(1.,.48,1.));a=smoothstep(1780.,1250.,l)*smoothstep(160.,620.,length(p));p+=at;
vec3 f=normalize(cameraPosition-p),x=normalize(cross(vec3(0.,1.,0.),f)),y=cross(f,x);float z=520.+seed.w*620.;p+=(x*position.x*1.7+y*position.y)*z;d=p-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 sun,tint,glow;uniform float k,t;varying vec2 u;varying vec3 d;varying float a,s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
float fb(vec2 p){return n(p)*.52+n(p*2.1+3.)*.28+n(p*4.4+7.)*.14+n(p*9.1+1.)*.06;}
void main(){float r=length(u);if(r>1.||a<.01)discard;vec2 p=u*vec2(2.6,1.9)+s*40.;float w=fb(p+t*.01),e=fb(p+vec2(w*1.6,w)+t*.014),v=smoothstep(.36,.82,e+.22*(1.-r))*smoothstep(1.,.25,r)*a*k;
float c=max(0.,dot(normalize(d),sun)),lit=.35+.65*smoothstep(.2,.9,fb(p*1.3+w+sun.xy*.35));vec3 col=tint*lit+glow*(pow(c,5.)*.55+pow(c,40.)*.9)*(1.1-e);gl_FragColor=vec4(col*v,v*.75);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }))
  m.frustumCulled = false; m.renderOrder = 17; m.visible = false; scene.add(m)
  return { update: (p, dt, sun) => { u.at.value.copy(p); u.t.value += dt; if (sun) u.sun.value.copy(sun) }, show: on => { m.visible = on && u.k.value > 0 }, set: (color, sunny, k) => { u.tint.value.set(color); u.glow.value.set(sunny); u.k.value = k; m.visible = k > 0 } }
}

// 🪟 Canopy glass: fine scratches and smears that only show when sunlight rakes across them, and cracks when the hull is failing
export const createGlass = () => {
  const draw = (w, h, fn) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t }, r = seeded(91)
  const wear = draw(1024, 1024, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.lineCap = 'round'
    for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, s = 60 + r() * 190, a = g.createRadialGradient(x, y, 0, x, y, s); a.addColorStop(0, `rgba(255,255,255,${.02 + r() * .05})`); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(x - s, y - s, s * 2, s * 2) }
    for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * h, a = r() * 6.28, l = 8 + r() ** 3 * 190; g.strokeStyle = `rgba(255,255,255,${.06 + r() * .3})`; g.lineWidth = .4 + r() * .7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + r() * 14, y + Math.sin(a) * l * .5 + r() * 14, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke() }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${r() * .5})`; g.beginPath(); g.arc(r() * w, r() * h, .4 + r() ** 4 * 2.4, 0, 7); g.fill() }
  })
  const crack = draw(1024, 1024, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h)
    const run = (x, y, a, l, t) => { if (l < 14) return; const n = 5; g.strokeStyle = `rgba(255,255,255,${.35 + t * .3})`; g.lineWidth = t * 2; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { a += (r() - .5) * .5; x += Math.cos(a) * l / n; y += Math.sin(a) * l / n; g.lineTo(x, y); if (r() < .33) { g.stroke(); run(x, y, a + (r() < .5 ? 1 : -1) * (.4 + r() * .6), l * .5, t * .7); g.strokeStyle = `rgba(255,255,255,${.35 + t * .3})`; g.lineWidth = t * 2; g.beginPath(); g.moveTo(x, y) } } g.stroke() }
    ;[[w * .2, h * .3, 15], [w * .83, h * .2, 12]].forEach(([x, y, n]) => { for (let i = 0; i < n; i++) run(x, y, i / n * 6.28 + r() * .3, 90 + r() * 210, .9) })
  })
  const u = { wear: { value: wear }, crack: { value: crack }, sun: { value: new THREE.Vector3(0, 0, -1) }, tint: { value: new THREE.Color('#fff') }, hurt: { value: 0 }, flash: { value: new THREE.Color(0, 0, 0) } }
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 20, Math.PI * 1.06, Math.PI * .88, Math.PI * .2, Math.PI * .42), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 u;varying vec3 d;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);d=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform sampler2D wear,crack;uniform vec3 sun,tint,flash;uniform float hurt;varying vec2 u;varying vec3 d;void main(){float s=max(0.,dot(normalize(d),sun)),w=texture2D(wear,u*vec2(2.,1.)).r,k=texture2D(crack,u).r*hurt;
float a=w*(pow(s,14.)*.55+pow(s,3.)*.07+.012)+k*(.16+pow(s,6.)*.9);gl_FragColor=vec4(tint*a+pow(s,5.)*tint*.014+flash*(w*.5+.03),1.);}` }))
  m.renderOrder = 40; m.frustumCulled = false
  return { mesh: m, update: (sun, hurt, hit = 0, hull = true) => { hull ? u.flash.value.setRGB(hit * .7, hit * .15, hit * .04) : u.flash.value.setRGB(hit * .08, hit * .35, hit * .6); if (sun) u.sun.value.copy(sun); u.hurt.value = hurt }, tint: c => u.tint.value.set(c) }
}
