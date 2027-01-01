// 🧮 Pure game rules. Every function returns a new frozen value and touches nothing else.
const f = Object.freeze
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

export const newVitals = () => f({ shield: 100, hull: 100, energy: 100, missiles: 12, emp: 3, calm: 99 })
export const alive = v => v.hull > 0

// 🛡 Shields soak first, the remainder reaches the hull
export const hurt = (v, dmg) => {
  const soak = Math.min(v.shield, dmg)
  return f({ ...v, shield: v.shield - soak, hull: clamp(v.hull - (dmg - soak), 0, 100), calm: 0 })
}
// 🔋 Shields return after three quiet seconds; energy drains on boost
export const tick = (v, dt, { boosting = false, firing = false } = {}) => f({
  ...v,
  calm: v.calm + dt,
  shield: v.calm > 3 ? clamp(v.shield + 13 * dt, 0, 100) : v.shield,
  energy: clamp(v.energy + (boosting ? -24 : firing ? -4 : 15) * dt, 0, 100),
})
export const spend = (v, key, n = 1) => (v[key] >= n ? f({ ...v, [key]: v[key] - n }) : v)
export const PICKUPS = f({
  pickup_hull: v => f({ ...v, hull: clamp(v.hull + 35, 0, 100), shield: 100 }),
  pickup_missile: v => f({ ...v, missiles: Math.min(24, v.missiles + 6) }),
  pickup_emp: v => f({ ...v, emp: Math.min(5, v.emp + 1) }),
})
export const resupply = v => f({ ...v, shield: 100, hull: clamp(v.hull + 50, 0, 100), energy: 100, missiles: Math.max(v.missiles, 12), emp: Math.max(v.emp, 3), calm: 99 })

// 🏆 Kills inside four seconds of each other raise the multiplier, up to x8
export const newScore = () => f({ points: 0, kills: 0, combo: 1, best: 1, since: 99, shots: 0, hits: 0 })
export const kill = (s, points) => {
  const combo = s.since < 4 ? Math.min(8, s.combo + 1) : 1
  return f({ ...s, points: s.points + points * combo, kills: s.kills + 1, combo, best: Math.max(s.best, combo), since: 0 })
}
export const scoreTick = (s, dt) => (s.since + dt >= 4 && s.combo > 1 ? f({ ...s, since: s.since + dt, combo: 1 }) : f({ ...s, since: s.since + dt }))
export const rank = s => {
  const acc = s.shots ? s.hits / s.shots : 0
  const v = s.best * 4 + acc * 60
  return v > 52 ? 'S' : v > 38 ? 'A' : v > 24 ? 'B' : 'C'
}
export const clockText = t => `${String(Math.floor(Math.max(0, t) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`

// 💾 Progress
export const unlock = (save, tier) => f({ ...save, unlocked: Math.max(save.unlocked, tier) })
export const record = (save, id, points) => f({ ...save, best: f({ ...save.best, [id]: Math.max(save.best[id] ?? 0, points) }) })

// 🎯 First-order intercept: where to aim so a bolt meets a moving target
export const leadTime = (rel, vel, speed) => {
  const a = vel.x ** 2 + vel.y ** 2 + vel.z ** 2 - speed ** 2, b = 2 * (rel.x * vel.x + rel.y * vel.y + rel.z * vel.z), c = rel.x ** 2 + rel.y ** 2 + rel.z ** 2
  const d = b * b - 4 * a * c
  if (Math.abs(a) < 1e-6 || d < 0) return Math.sqrt(c) / speed
  const r = Math.sqrt(d), ts = [(-b - r) / (2 * a), (-b + r) / (2 * a)].filter(t => t > 0)
  return ts.length ? Math.min(...ts) : Math.sqrt(c) / speed
}
// 📏 Squared distance from point p to segment a→b
export const segDist2 = (p, a, b) => {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = x * x + y * y + z * z
  const t = L ? clamp(((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / L) : 0
  return (a.x + x * t - p.x) ** 2 + (a.y + y * t - p.y) ** 2 + (a.z + z * t - p.z) ** 2
}
