// 📦 Loads models, textures and panoramas once, and hands out cheap copies that share geometry and materials
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const base = import.meta.env.BASE_URL + 'assets/'
export const createAssets = ({ lite, anisotropy = 4 }) => {
  const tex = new THREE.TextureLoader(), gltf = new GLTFLoader(), cache = new Map()
  const once = (key, make) => cache.get(key) ?? cache.set(key, make()).get(key)

  const texture = (file, { srgb = false, tile = false } = {}) => once(file, () => tex.loadAsync(base + file).then(t => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
    t.wrapS = THREE.RepeatWrapping; t.wrapT = tile ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
    t.anisotropy = anisotropy
    return t
  }))

  // 🎨 Four shared materials cover every ship, rock and structure in the game
  const materials = {}
  const initMaterials = async () => {
    const [hc, hn, ho, rc, rn] = await Promise.all([
      texture('textures/hull_color.jpg', { srgb: true, tile: true }), texture('textures/hull_normal.jpg', { tile: true }), texture('textures/hull_orm.jpg', { tile: true }),
      texture('textures/rock_color.jpg', { srgb: true, tile: true }), texture('textures/rock_normal.jpg', { tile: true })])
    const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o })
    Object.assign(materials, {
      hull: std({ map: hc, normalMap: lite ? null : hn, aoMap: lite ? null : ho, roughnessMap: ho, metalnessMap: ho, roughness: 1, metalness: .85, envMapIntensity: 1.25 }),
      hit: std({ map: hc, roughness: .6, emissive: '#ff8a5a', emissiveIntensity: .3 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(1.7, 1.7, 1.7) }),
      dim: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(.25, .25, .25) }),
      glass: new THREE.MeshStandardMaterial({ color: '#0a1822', roughness: .08, metalness: .9, envMapIntensity: 1.8, side: THREE.DoubleSide }),
      rock: std({ map: rc, normalMap: rn, roughness: .95, metalness: .02, envMapIntensity: .6 }),
    })
    return materials
  }

  const model = name => once('m:' + name, () => gltf.loadAsync(`${base}models/${name}.glb`).then(g => {
    g.scene.traverse(o => { if (o.isMesh) { o.material = materials[['glow', 'glass', 'rock'].find(k => o.material.name.startsWith(k)) ?? 'hull']; o.geometry.computeBoundingSphere() } })
    return g.scene
  }))
  const ready = new Map()
  const load = async names => { await Promise.all(names.map(async n => ready.set(n, await model(n)))) }
  const make = name => { const s = ready.get(name); if (!s) throw Error('model not loaded: ' + name); return s.clone() }
  const parts = name => { const out = []; ready.get(name).updateMatrixWorld(true); ready.get(name).traverse(o => o.isMesh && out.push(o)); return out }

  // 🪨 Many copies of one model in a handful of draw calls
  const instanced = (name, matrices, tint) => {
    const g = new THREE.Group()
    parts(name).forEach(p => {
      const im = new THREE.InstancedMesh(p.geometry, p.material, matrices.length), m = new THREE.Matrix4()
      matrices.forEach((mx, i) => { im.setMatrixAt(i, m.multiplyMatrices(mx, p.matrixWorld)); tint && im.setColorAt(i, tint(i)) })
      im.computeBoundingSphere(); g.add(im)
    })
    return g
  }
  const pano = name => texture(`panoramas/${name}${lite ? '_4k' : ''}.webp`, { srgb: true })
  const dropPano = name => { const k = `panoramas/${name}${lite ? '_4k' : ''}.webp`; cache.get(k)?.then(t => t.dispose()); cache.delete(k) }
  return Object.freeze({ texture, materials, initMaterials, load, make, parts, instanced, pano, dropPano, lite })
}
