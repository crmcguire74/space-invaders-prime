// 📐 Small vector helpers shared by the simulation
import * as THREE from 'three'
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const FWD = Object.freeze(V(0, 0, -1)), UP = Object.freeze(V(0, 1, 0))
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a))
export const pick = list => list[Math.floor(Math.random() * list.length)]
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const onSphere = (r = 1) => V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(r)
export const forward = q => V(0, 0, -1).applyQuaternion(q)
const M = new THREE.Matrix4(), O = V()
// 🧭 Orientation that points -Z along dir
export const lookQuat = (dir, up = UP) => new THREE.Quaternion().setFromRotationMatrix(M.lookAt(O, dir, Math.abs(dir.y) > .985 * dir.length() ? V(0, 0, 1) : up))
// 🎲 Repeatable random numbers, so a level always looks the same
export const seeded = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h) }
export const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b
}
// Recursive rather than an array reduce: this runs thousands of times a frame in the canyon
export const fbm = (x, y, o = 4, i = 0) => (i >= o ? 0 : noise(x * 2 ** i + i * 17, y * 2 ** i) / 2 ** (i + 1) + fbm(x, y, o, i + 1))
