// 👾 Enemy behaviour. Each AI is a small function (G, foe, dt) picked by name from the fleet data
import * as THREE from 'three'
import { FLEET } from '../data/fleet.js'
import { MARROW_BEATS, MIRROR_BEATS } from '../data/tiers.js'
import { V, rand, pick, onSphere, lookQuat, forward } from '../core/math.js'
import { leadTime, clamp } from '../core/rules.js'
import { KIND } from '../engine/fx.js'
import { TUNNEL } from './worlds.js'

const SMALL = new Set(['drone', 'hornet', 'talon', 'marauder', 'sickle', 'wraith', 'watcher', 'talonace', 'sickleace', 'wraithace', 'shade'])
// 🔴 Aces wear a red version of the same hull
// 🪞 The Mirror and its shades wear the Peregrine in black glass, lit from inside
const SKINS = { ace: m => { m.color.set('#ff6a5c') }, mirror: m => { m.color.set('#2a2140'); m.emissive.set('#5a1cff'); m.emissiveIntensity = .5; m.map = null; m.roughness = .25; m.envMapIntensity = 2.2; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=.25+3.5*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5);') } } }
const paint = new Map(); export const skinned = (m, k) => { const id = k + m.uuid; if (!paint.has(id)) { const c = m.clone(); SKINS[k](c); paint.set(id, c) } return paint.get(id) }
export const createFoe = (G, kind, p, opts = {}) => {
  const def = FLEET[kind], scale = opts.scale ?? def.scale ?? (SMALL.has(kind) ? 1.6 : 1), obj = def.model ? G.assets.make(def.model) : new THREE.Group()
  obj.scale.setScalar(scale); obj.position.copy(p); if (opts.q) obj.quaternion.copy(opts.q)
  const skin = def.skin ?? (def.ace && 'ace'); if (skin) obj.traverse(o => { if (o.isMesh && o.material === G.assets.materials.hull) o.material = skinned(o.material, skin) })
  const hull = []; obj.traverse(o => o.isMesh && hull.push([o, o.material]))
  const f = { kind, def, obj, hull, p: obj.position, q: obj.quaternion, v: V(), hp: def.hp * (def.boss ? 1 : G.diff.hp), max: def.hp * (def.boss ? 1 : G.diff.hp), r: def.r * (SMALL.has(kind) ? scale * .9 : scale), hitY: def.hitY ?? 0, cd: rand(.6, 2.2), mcd: def.missiles ? rand(3, 6) : 0, t: rand(9), state: 'attack', st: 0, goal: V(), stun: 0, flash: 0, shielded: false, dead: false, phase: 0, prey: null, guard: def.guard ?? 0, gt: 0, trail: [], tt: 0, ...opts.data }
  if (def.missiles) f.mcd = rand(3, def.missiles)
  G.world.root.add(obj); G.foes.push(f)
  if (opts.warp !== false && def.ai === 'gunship') { f.enter = .6; G.fx.spawn(KIND.flare, p, { size: 420, life: .9, color: '#ffb08a', power: 2.4, rot: 0 }); G.fx.spawn(KIND.ring, p, { size: 40, grow: 9, life: 1.1, color: '#ff8a5a', power: 1.4 }); G.fx.light(p, '#ffb08a', 60000, .8); G.audio.at('warp', p, 1.3, .85) }
  if (opts.warp !== false && SMALL.has(kind)) { G.fx.spawn(KIND.flare, p, { size: 130, life: .5, color: '#ff8a5a', power: 2, rot: 0 }); G.fx.spawn(KIND.ring, p, { size: 12, grow: 6, life: .6, color: '#ff8a5a' }); f.enter = .4; G.audio.at('warp', p, .8, SMALL.has(kind) ? 1.25 : 1) }
  if (opts.warp !== false && !G.world.axis && (SMALL.has(kind) || def.ai === 'gunship')) G.fx.streak(forward(obj.quaternion).multiplyScalar(-1500).add(p), p, f.r * .7, def.ace ? '#ff4a3a' : '#ffb08a', .6)
  if (def.ace) { G.banner('Enemy ace'); G.audio.play('lock', .8, .6) }
  return f
}
export const center = f => f.hit ?? (f.hitY ? V(0, f.hitY, 0).applyQuaternion(f.q).add(f.p) : f.p)

// 🧭 Steering helpers
const turn = (f, dir, rate, dt) => { const a = f.q.angleTo(lookQuat(dir)); if (a > 1e-3) f.q.slerp(lookQuat(dir), Math.min(1, rate * dt / a)) }
const fly = (f, speed, dt) => { const k = 1 - Math.exp(-2.2 * dt); f.v.lerp(forward(f.q).multiplyScalar(speed), k); f.p.addScaledVector(f.v, dt) }
const aimAt = (G, from, speed, err) => { const s = G.ship, rel = s.p.clone().sub(from), t = leadTime(rel, s.v, speed); return rel.addScaledVector(s.v, t * rand(.75, 1.02)).normalize().add(onSphere(rand(err))).normalize() }
const spacing = (G, f) => { const out = V(); for (const o of G.foes) if (o !== f && !o.dead && !o.parent) { const d = f.p.distanceTo(o.p), m = (f.r + o.r) * 1.5; if (d < m && d > .01) out.addScaledVector(V().subVectors(f.p, o.p), (m - d) / m / d) } for (const a of G.world.near) { const d = f.p.distanceTo(a.p), m = a.r + f.r + 55; if (d < m) out.addScaledVector(V().subVectors(f.p, a.p), 2 * (m - d) / m / d) } return out }
const volley = (G, f, dt, { speed = 430, color = '#ff5a2a', err = .03, w = 1.5, spread = .55, cone = .93 } = {}) => {
  f.cd -= dt; const to = V().subVectors(G.ship.p, f.p), d = to.length(); if (f.cd > 0 || d > f.def.range || d < 40) return
  if (cone > -1 && forward(f.q).dot(to.divideScalar(d)) < cone) return
  const n = f.shots = (f.shots ?? f.def.burst) - 1, side = (n % 2 ? 1 : -1) * f.r * spread, from = V(side, 0, -f.r * .7).applyQuaternion(f.q).add(f.p)
  G.foeBolt(from, aimAt(G, from, speed, err), speed, f.def.dmg, color, w)
  if (n <= 0) { f.shots = f.def.burst; f.cd = f.def.fire * rand(.8, 1.4) * (1 + G.foes.length * .035) } else f.cd = .13
}
const salvo = (G, f, dt) => { if (!f.def.missiles) return; f.mcd -= dt; if (f.mcd < 0 && f.p.distanceTo(G.ship.p) < 1300) { f.mcd = f.def.missiles * rand(.8, 1.3); G.foeMissile(f.p.clone().add(V(0, f.r * .4, 0)), forward(f.q)) } }
const thrust = (G, f, color, size = f.r * 1.15) => { const p = V(0, 0, f.r * .62).applyQuaternion(f.q).add(f.p), b = forward(f.q).negate(); G.fx.flame(p, b, size * 2.1 + f.v.length() * .05, size * .8, color, 2); G.fx.glow(p, size * .9, color, 1.5) }

const AI = {
  // 🦅 Attack runs: dive at the player, break away, loop round through the player's view, repeat
  fighter: (G, f, dt) => {
    const s = G.ship, prey = f.prey ?? s, to = V().subVectors(prey.p, f.p), d = to.length(); f.st -= dt
    if (f.state === 'attack') { f.goal.copy(prey.p).addScaledVector(prey.v ?? V(), .5); if (d < f.r + 95 + (f.prey ? 230 : 0) || f.st < -11) { f.state = 'break'; f.st = rand(1.5, 2.8); const few = G.foes.length < 3; f.goal.copy(s.p).addScaledVector(forward(s.q), few ? rand(260, 420) : rand(420, 760)).add(onSphere(few ? rand(60, 150) : rand(130, 320))) } }
    else if (f.st < 0 || f.p.distanceTo(f.goal) < 70) { f.state = 'attack'; f.st = 0 }
    const dir = V().subVectors(f.goal, f.p).normalize().addScaledVector(spacing(G, f), .9); f.t += dt; dir.x += Math.sin(f.t * 1.7) * .1; dir.y += Math.cos(f.t * 1.3) * .08
    if (G.world.ceiling) { const h = G.world.ground(f.p.x, f.p.z) + 30; if (f.p.y < h + 30) dir.y += 1.3 * clamp((h + 30 - f.p.y) / 40) ; if (f.p.y < h - 14) f.p.y = h - 14 }
    // Chased enemies jink but never out-turn the player for long
    const tailed = d < 620 && forward(s.q).dot(to.clone().normalize()) < -.86; const ahead = forward(s.q).dot(to.clone().normalize()) < .2, tired = f.prey || d > 700 || !ahead ? 0 : clamp(((G.dry ?? 0) - 9) / 14) // 🐌 the longer a chase drags on, the easier the prey gets
    turn(f, dir, f.def.turn * (tailed ? .5 : .78) * (1 - tired * .55), dt); fly(f, f.def.speed * (1 - tired * .5) * (!f.prey && d > 650 ? 1.6 : 1) * (G.foes.length < 3 && !f.prey ? .82 : 1) * (tailed ? .8 : f.state === 'break' ? 1.1 : 1), dt); thrust(G, f, f.def.skin ? '#a06aff' : f.kind === 'hornet' ? '#ffb050' : '#ff5a2a')
    // 🔴 An ace with you on its tail rolls hard to one side
    if (f.def.ace && f.stun <= 0) { f.jk = (f.jk ?? 1) - dt; if (tailed && f.jk < 0) { f.jk = rand(2.6, 4); f.dash = .55; f.way = Math.random() < .5 ? -1 : 1; G.fx.glow(f.p, f.r * 3, '#ff6a4a', 1.5) } if (f.dash > 0) { f.dash -= dt; f.p.addScaledVector(V(f.way, .25, 0).applyQuaternion(f.q), 170 * dt); f.q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -f.way * 11.4 * dt)) } }
    if (f.prey) { f.cd -= dt; if (f.cd < 0 && d < 700) { f.cd = 2.4; const a = to.normalize().add(onSphere(.05)); G.foeBolt(f.p.clone(), a, 430, 0, '#ff5a2a', 1.4); G.stationHit?.(.55) } } else { volley(G, f, dt, f.def.skin ? { color: '#a84dff' } : undefined); salvo(G, f, dt) }
  },
  // 👁 Winds up, then rams
  charger: (G, f, dt) => {
    const s = G.ship, to = V().subVectors(s.p, f.p), d = to.length(), hot = d < 420; f.t += dt
    turn(f, to.normalize().addScaledVector(spacing(G, f), .5), f.def.turn * (hot ? 1.5 : 1), dt); fly(f, f.def.speed * (hot ? 2.1 : 1.2), dt); G.fx.glow(V(0, 0, -f.r * .6).applyQuaternion(f.q).add(f.p), f.r * (hot ? 2.2 + Math.sin(f.t * 30) * .7 : 1.2), '#ff3a20', 2)
    if (hot && !f.warned) { f.warned = true; G.audio.at('charge', f.p, .5, 1.3) }
    if (d < f.r + 13) { G.hurtPlayer(f.def.dmg, f.p); G.killFoe(f, { silent: true }) }
  },
  // 🚢 Holds range and pounds away
  gunship: (G, f, dt) => {
    const s = G.ship, to = V().subVectors(s.p, f.p), d = to.length(); f.t += dt * .25; f.st -= dt
    if (f.st < 0) { f.st = rand(5, 9); f.goal.copy(s.p).addScaledVector(forward(s.q), rand(380, 620)).add(onSphere(rand(120, 260))) }
    const mv = V().subVectors(f.goal, f.p), m = mv.length(); f.v.lerp(mv.multiplyScalar(f.def.speed * Math.min(1, m / 120) / (m || 1)).addScaledVector(spacing(G, f), 20), 1 - Math.exp(-dt)); f.p.addScaledVector(f.v, dt)
    turn(f, to, f.def.turn * (d < 250 ? 1.5 : 1), dt); thrust(G, f, '#ff6a30', f.r * 1.3); volley(G, f, dt, { speed: 390, color: '#ff7a2a', w: 2.1, err: .035, cone: .8 }); salvo(G, f, dt)
  },
  bastion: (G, f, dt) => { f.t += dt; f.q.slerp(lookQuat(V().subVectors(G.ship.p, f.p)), dt * f.def.turn); f.cd -= dt; if (f.cd < 0 && f.p.distanceTo(G.ship.p) < f.def.range) { f.cd = f.def.fire; for (let i = -1; i < 2; i++) for (let j = 0; j < 2; j++) { const from = V(i * 12, j * 10 - 5, -18).applyQuaternion(f.q).add(f.p); G.foeBolt(from, aimAt(G, from, 360, .04), 360, f.def.dmg, '#ffb02a', 2) } } },
  ground: (G, f, dt) => {
    const to = V().subVectors(G.ship.p, f.p), d = to.length(); if (d > 1500) return
    const flat = to.clone().setY(0); if (f.kind === 'skitter') { f.t += dt; turn(f, flat, f.def.turn, dt); if (G.world.ceiling) { const nx = f.p.x + Math.sin(f.t * .7) * 14 * dt; f.p.x = nx; f.p.y = G.world.ground(nx, f.p.z) + 1 } } else if (!f.fixed) turn(f, flat, f.def.turn, dt)
    f.cd -= dt; if (f.cd < 0 && d < f.def.range && d > 50) { const n = f.shots = (f.shots ?? f.def.burst) - 1, from = f.p.clone().addScaledVector(G.world.sov ? V(0, 1, 0) : V(0, 1, 0), 14); G.foeBolt(from, aimAt(G, from, 400, .05), 400, f.def.dmg, '#ffc04a', 1.7); f.cd = n <= 0 ? f.def.fire * rand(.9, 1.6) : .16; if (n <= 0) f.shots = f.def.burst }
  },
  mine: (G, f, dt) => { f.t += dt; f.obj.rotation.y += dt * .5; const d = f.p.distanceTo(G.ship.p), hot = d < 130; G.fx.glow(f.p, hot ? 16 + Math.sin(f.t * 24) * 6 : 9 + Math.sin(f.t * 3) * 3, '#ff3020', 1.3); if (hot) f.p.addScaledVector(V().subVectors(G.ship.p, f.p).normalize(), 34 * dt); if (d < 17) { G.hurtPlayer(f.def.dmg, f.p); G.killFoe(f, { silent: true }) } },
  target: (G, f, dt) => { f.t += dt; const c = center(f); G.fx.glow(c, f.r * (1.5 + Math.sin(f.t * 4) * .25), f.shielded ? '#7a6bff' : f.kind === 'pylon' ? '#ff7a3a' : '#ff9a4a', .9) },
  attached: () => {},
  // 🐍 The Devourer: the body follows the exact trail of the head
  serpent: (G, f, dt) => {
    const s = G.ship, to = V().subVectors(s.p, f.p), d = to.length(); f.t += dt; f.st -= dt
    if (f.state === 'attack' && (d < 75 || f.st < -12)) { f.state = 'sweep'; f.st = rand(3, 4.5); f.goal.copy(s.p).addScaledVector(forward(s.q), 620).add(onSphere(380)) } else if (f.state === 'sweep' && (f.st < 0 || f.p.distanceTo(f.goal) < 110)) { f.state = 'attack'; f.st = 0; G.audio.at('roar', f.p) }
    const dir = (f.state === 'attack' ? to.clone() : V().subVectors(f.goal, f.p)).normalize(); dir.x += Math.sin(f.t * 1.25) * .38; dir.y += Math.cos(f.t * 1.02) * .34
    const rage = 1 + (1 - f.segs.filter(x => !x.dead).length / f.segs.length) * .35; turn(f, dir, f.def.turn * rage, dt); fly(f, f.def.speed * rage, dt)
    f.trail.unshift([f.p.clone(), f.q.clone()]); let i = 0, acc = 0, need = 33, prev = f.trail[0][0]; const alive = f.segs.filter(x => !x.dead)
    for (const g of alive) { while (i < f.trail.length - 1 && acc < need) { i++; acc += prev.distanceTo(f.trail[i][0]); prev = f.trail[i][0] } g.p.copy(f.trail[i][0]); g.q.copy(f.trail[i][1]); need += 23; if (g.p.distanceTo(s.p) < g.r + 6) G.hurtPlayer(16, g.p) }
    if (f.trail.length > i + 30) f.trail.length = i + 30
    f.shielded = alive.length > 4; const mouth = V(0, 0, -f.r).applyQuaternion(f.q).add(f.p); G.fx.glow(mouth, f.shielded ? 26 : 44 + Math.sin(f.t * 9) * 8, f.shielded ? '#ff5a20' : '#ffc040', 1.5)
    f.cd -= dt; if (f.cd < 0 && d < f.def.range && d > 130 && forward(f.q).dot(to.normalize()) > .72) { f.cd = f.def.fire / rage; for (let k = -2; k <= 2; k++) G.foeBolt(mouth.clone(), aimAt(G, mouth, 330, .01).applyAxisAngle(V(0, 1, 0).applyQuaternion(f.q), k * .07), 330, f.def.dmg, '#ff9a2a', 2.6) }
    if (d < f.r + 9) G.hurtPlayer(30, f.p)
  },
  // 💀 Marrow flies like a person: jinks when shot, drops mines, calls help
  ace: (G, f, dt) => {
    const k = f.hp / f.max; if (f.phase === 0 && k < .66) { f.phase = 1; if (f.kind === 'mirror') { G.say(MIRROR_BEATS.fight); G.banner('It is splitting'); G.fx.spawn(KIND.ring, f.p, { size: 40, grow: 6, life: .8, color: '#b48cff', power: 2 }); [-1, 1].forEach(s => createFoe(G, 'shade', f.p.clone().add(V(s * 70, 0, 0).applyQuaternion(f.q)), { q: f.q })) } else G.say(MARROW_BEATS.fight); if (f.kind !== 'mirror') for (let i = 0; i < 5; i++) createFoe(G, 'mine', f.p.clone().add(onSphere(rand(40, 110)))) }
    if (f.phase === 1 && k < .33) { f.phase = 2; if (f.kind === 'mirror') G.spawnAhead('shade', 2); else { G.say(MARROW_BEATS.hand); G.spawnAhead('sickle', 2) } }
    f.jink = Math.max(0, (f.jink ?? 0) - dt); if (f.flash > 0 && f.jink <= 0 && Math.random() < .25) { f.jink = 1.1; f.side = onSphere(1) }
    if (f.jink > .5) { f.p.addScaledVector(f.side, 95 * dt); f.obj.rotateZ(dt * 7) } AI.fighter(G, f, dt); G.fx.spawn(KIND.glow, V(0, 0, f.r).applyQuaternion(f.q).add(f.p), { size: 13, grow: .2, life: .7, color: f.kind === 'mirror' ? '#9a5cff' : '#ff3a1a', power: 1.2 })
  },
  // 👁‍🗨 The Prime: armour, then the eye, then a choice
  prime: (G, f, dt) => {
    const s = G.ship, to = V().subVectors(s.p, f.p), d = to.length(); f.t += dt; turn(f, to, f.def.turn, dt); const eye = f.hit = V(0, 0, -98).applyQuaternion(f.q).add(f.p), shells = f.shells.filter(x => !x.dead)
    shells.forEach(x => { const a = x.slot * Math.PI / 2 + f.t * .22; x.q.copy(f.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.cos(a) * .95, Math.sin(a) * .95, a))); x.p.copy(f.p); x.hit = V(0, 0, -128).applyQuaternion(x.q).add(f.p) })
    if (f.phase === 0) { f.shielded = true; if (!shells.length) { f.phase = 1; f.cd = 3; G.banner('The eye is open'); G.say(G.beats.open); G.audio.play('roar'); G.shake(1.2) } }
    f.cd -= dt; const k = f.hp / f.max
    if (f.phase === 1) { f.state = f.cd < 0 ? 'fire' : f.cd < 2.1 ? 'charge' : 'rest'; f.shielded = f.state === 'rest' && f.cd > 2.6
      if (f.state === 'charge') { if (!f.warned) { f.warned = true; G.audio.play('charge') } G.fx.glow(eye, 90 * (2.3 - f.cd), '#ff5a30', 2) }
      if (f.state === 'fire') { if (f.warned) { f.warned = false; G.audio.play('beam', .8) } f.beat = (f.beat ?? 0) - dt; if (f.beat < 0) { f.beat = .11; const n = 6, a = f.t * 2.1; for (let i = 0; i < n; i++) { const c = a + i / n * 6.283, r = .1 + .09 * Math.sin(f.t * 3), dir = V(Math.cos(c) * r, Math.sin(c) * r, -1).applyQuaternion(f.q).normalize(); G.foeBolt(eye.clone(), dir, 330, f.def.dmg, i % 2 ? '#ff4a24' : '#ffb04a', 3) } } G.fx.glow(eye, 150 + Math.sin(f.t * 30) * 24, '#ffb070', 2.2); if (f.cd < -3.2) { f.cd = 3.9; f.warned = false } }
      if (k < .27) { f.phase = 2; f.cd = 5; f.shielded = true; G.say(G.beats.final); G.killBolts(); G.foes.filter(x => !x.def.boss && !x.dead).forEach(x => G.killFoe(x, { silent: true })) } }
    if (f.phase === 2) { if (f.cd < 0) f.shielded = false; G.fx.glow(eye, 190 + Math.sin(f.t * 5) * 20, f.shielded ? '#5fe3ff' : '#dff8ff', f.shielded ? 1 : 2.4) } else G.fx.glow(eye, 52, f.shielded ? '#7a2018' : '#ff6a40', 1.2)
    f.gun = (f.gun ?? 2) - dt; if (f.phase === 0 && f.gun < 0) { f.gun = 1.5; const from = f.p.clone().add(to.clone().normalize().multiplyScalar(135)); for (let i = -2; i < 3; i++) G.foeBolt(from.clone(), aimAt(G, from, 360, .01).applyAxisAngle(V(0, 1, 0), i * .05), 360, 9, '#ff5a2a', 2.4) }
    f.wave = (f.wave ?? 9) - dt; if (f.phase < 2 && f.wave < 0) { f.wave = 24; if (G.foes.filter(x => x.def.ai === 'fighter' || x.def.ai === 'charger').length < 5) G.spawnAhead(pick(['hornet', 'watcher', 'talon']), 3) }
  },
  // 🎓 Practice drones idle in front of the player and come back around if they are lost
  drill: (G, f, dt) => { const s = G.ship, to = V().subVectors(f.p, s.p), d = to.length(); f.t += dt; f.lost = d > 900 || forward(s.q).dot(to.divideScalar(d || 1)) < -.2 ? (f.lost ?? 0) + dt : 0; if (f.lost > 3) { f.lost = 0; f.p.copy(V(f.slot ?? 0, 10, -340).applyQuaternion(s.q).add(s.p)); G.fx.spawn(KIND.ring, f.p, { size: 12, grow: 6, life: .6, color: '#8fd8ff' }) } f.goal.copy(f.p).sub(s.p).setLength(d < 260 ? 60 : 30).add(f.p); turn(f, V().subVectors(f.goal, f.p).add(V(Math.sin(f.t) * 14, Math.cos(f.t * 1.3) * 8, 0)), 1.2, dt); fly(f, d < 260 ? 85 : d > 480 ? 15 : 45, dt) },
  // 🕳 In the tunnel, drones fly backwards ahead of the player
  tunneler: (G, f, dt) => { const s = G.ship; f.t += dt; const z = clamp(s.p.z - 210 - 40 * Math.sin(f.t * .6), -TUNNEL - 400, 300), c = G.world.axis({ z: f.p.z }); f.p.z += (z - f.p.z) * Math.min(1, dt * 1.6); f.p.x += (c.x + Math.cos(f.t * 1.1 + f.slot * 2.1) * 20 - f.p.x) * dt * 2.4; f.p.y += (c.y + Math.sin(f.t * 1.4 + f.slot * 2.1) * 16 - f.p.y) * dt * 2.4; f.v.copy(s.v); turn(f, V().subVectors(s.p, f.p), 4, dt); thrust(G, f, '#ff6a30'); volley(G, f, dt, { speed: 300, err: .05 }) },
}
export const updateFoe = (G, f, dt) => {
  // 💨 A ship tearing past the cockpit
  if (f.enter > 0) { f.enter = Math.max(0, f.enter - dt); const k = f.obj.scale.x; f.obj.scale.z = k * (1 + (f.enter * 6) ** 2 * 1.6) } // stretched by the jump, snapping into shape
  // 🌫 Wounded ships trail smoke, then fire, so you can see who is nearly done
  if (f.v && !f.def.boss && f.def.speed && f.hp < f.max * .6 && Math.random() < dt * 26) { const q = f.p.clone().add(onSphere(f.r * .3)), bad = f.hp < f.max * .35; G.fx.spawn(KIND.smoke, q, { vel: f.v.clone().multiplyScalar(.25), size: f.r * .55, grow: 2.6, life: .9, color: '#2a2624', alpha: .5 }); if (bad) G.fx.spawn(KIND.fire, q, { vel: f.v.clone().multiplyScalar(.5), size: f.r * .6, grow: 1.7, life: .4, color: '#ff7a2a', power: 1.6 }) }
  // 🌠 Trails show where a fighter has been, which makes it easier to follow
  if (SMALL.has(f.kind) && f.kind !== 'drone') { f.tt -= dt; if (f.tt < 0) { f.tt = .07; f.trail.push({ p: V(0, 0, f.r * .6).applyQuaternion(f.q).add(f.p), a: f.stun > 0 || f.enter > 0 ? 0 : 1 }); if (f.trail.length > (f.def.ace ? 18 : 9)) f.trail.shift() } G.fx.trail([...f.trail, { p: f.p, a: 1 }], f.r * (f.def.ace ? .34 : .22), f.def.ace ? '#ff3a2a' : '#ff8a4a', f.def.ace ? 1.1 : .45) }
  // 🔴 A red light on distant enemies, so they stand out from the stars
  if (f.def.speed > 0 || f.def.ai === 'ground') { const d = f.p.distanceTo(G.ship.p); if (d > 260 && f.kind !== 'drone') G.fx.glow(center(f), Math.min(46, d * .026), '#ff3c2a', 1.5, clamp((d - 260) / 300) * (.65 + .35 * Math.sin(G.time * 5))) }
  if (f.def.guard) { f.gt += dt; if (f.guard <= 0 && f.gt > 7) { f.guard = f.def.guard; G.audio.at('shield', f.p, .8) } }
  f.pass = (f.pass ?? 0) - dt; if (f.pass < 0 && SMALL.has(f.kind)) { const d = f.p.distanceTo(G.ship.p); if (d < 85 && V().subVectors(f.v, G.ship.v).length() > 130) { f.pass = 3; G.audio.at('flyby', f.p, 1, f.kind === 'marauder' ? .8 : 1.05) } }
  if (f.stun > 0) { f.stun -= dt; f.p.addScaledVector(f.v, dt * .25); if (Math.random() < .2) G.fx.sparks(f.p, 2, '#9ad4ff', 30) } else AI[f.ai ?? f.def.ai](G, f, dt)
  const lit = f.flash > 0; f.flash -= dt; if (lit !== f.lit) { f.lit = lit; f.hull.forEach(([o, m]) => { if (m === G.assets.materials.hull || [...paint.values()].includes(m)) o.material = lit ? G.assets.materials.hit : m }) }
  if (!f.def.big && !f.def.boss && f.def.speed > 0 && f.p.distanceTo(G.ship.p) > 2600) { f.p.copy(G.ship.p).addScaledVector(forward(G.ship.q), 1300).add(onSphere(250)); f.state = 'attack' }
}
