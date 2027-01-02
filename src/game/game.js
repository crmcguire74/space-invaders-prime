// 🚀 The simulation: ship, weapons, damage and mission flow. Rules are pure (core/rules.js); this file owns the moving parts
import * as THREE from 'three'
import { PLAYER, DIFFICULTY } from '../data/fleet.js'
import { TIERS, SPEAKERS, PRIME_BEATS } from '../data/tiers.js'
import { BARKS } from '../data/barks.js'
import * as R from '../core/rules.js'
import { V, FWD, damp, rand, pick, onSphere, lookQuat, forward } from '../core/math.js'
import { KIND } from '../engine/fx.js'
import { fitOf } from '../data/refits.js'
import { createDust, createGlass, createClouds } from '../engine/space.js'
import { createDamage } from '../engine/damage.js'
import { createFoe, updateFoe, center } from './foes.js'
import { TUNNEL } from './worlds.js'
import { WORLDS, EXTRA_MODELS } from './places.js'
import { STAGES } from './missions.js'

export const createGame = ({ stage, assets, fx, audio, hud, on }) => {
  const { scene, camera } = stage, rig = new THREE.Group(); scene.add(rig); rig.add(hud.cockpit)
  const body = assets.make('peregrine'); rig.add(body); const wash = new THREE.PointLight('#ffb070', 0, 60, 1.5); wash.position.set(0, 0, -8); rig.add(wash)
  const dust = createDust(scene, assets), clouds = createClouds(scene, assets), glass = createGlass(); hud.cockpit.add(glass.mesh)
  const damage = createDamage({ body, rig, cockpit: hud.cockpit, fx, lite: assets.lite })
  const cast = o => o.traverse(m => { if (m.isMesh && m.material.isMeshStandardMaterial) { m.castShadow = true; m.receiveShadow = true } }); cast(body); cast(hud.cockpit)
  const G = {
    assets, fx, audio, hud, rig, body, world: null, foes: [], bolts: [], missiles: [], drops: [], time: 0, diff: DIFFICULTY.pilot, vit: R.newVitals(), score: R.newScore(), tier: 0, stageIdx: 0, mission: null, clock: 0, active: false, target: null, lock: 0, view: 'cockpit', beats: PRIME_BEATS, comfort: true, power: 'even', fit: fitOf([]), did: { missile: 0, emp: 0, view: 0, find: 0 }, objective: '', tip: '',
    ship: { p: rig.position, q: rig.quaternion, v: V(), speed: 70, throttle: .55, boosting: false, surge: 0, gun: 0, side: 1, grace: 0, roll: 0 }, cam: { sx: 0, sy: 0, shake: 0 }, msg: { list: [], t: 0, now: null }, banT: 0, ban: '', warn: '', hurtT: 0, gap: 0,
  }
  const RAMP = [.55, .7, .65, .65, .85, .85, .9, 1, .95, 1] // gentler early tiers
  const S = G.ship, RED = new THREE.Color(), loud = p => R.clamp(1.25 - p.distanceTo(S.p) / 1100)

  // 💬 Story lines
  G.say = lines => { G.msg.list = [...G.msg.list, ...lines] }
  G.banner = t => { if (t) { G.ban = t; G.banT = 2.4 } }
  G.shake = k => { G.cam.shake = Math.min(1.6, Math.max(G.cam.shake, k)) }
  const tickTalk = dt => { const m = G.msg; m.t -= dt; if (m.now && m.t <= 0) { m.now = null; on.comms(null); hud.comms(null); m.t = .3 } if (!m.now && m.t <= 0 && m.list.length) { const [l, ...rest] = m.list; m.list = rest; m.now = { ...l, color: SPEAKERS[l.who] }; m.t = audio.speak(l.who, l.text); on.comms(m.now); hud.comms(m.now, G.xr) } }
  // 📣 Reactions: only when the radio is free, never the same kind twice in a row, urgent ones cut the queue
  const barks = { next: 0, last: {} }
  G.bark = (name, { every = 30, urgent = false } = {}) => { const l = BARKS[name], b = barks.last[name] ?? { t: -99, n: 0 }; if (G.time - b.t < every || (!urgent && (G.time < barks.next || G.msg.now || G.msg.list.length))) return; if (urgent && (G.msg.now || G.msg.list.length)) return; barks.last[name] = { t: G.time, n: b.n + 1 }; barks.next = G.time + 9; G.say([l[b.n % l.length]]) }
  G.cut = lines => { G.msg.list = [...lines]; if (G.msg.now) { G.msg.t = 0; audio.hush() } }

  // 🔫 Weapons
  G.foeBolt = (p, dir, speed, dmg, color, w = 1.6) => { if (G.bolts.length > 240) return; G.bolts.push({ p: p.clone(), prev: p.clone(), v: dir.clone().multiplyScalar(speed), q: lookQuat(dir), life: 4.2, dmg, foe: true, w, len: 13, color: RED.clone().set(color).multiplyScalar(2.3) }); audio.at('enemy', p); fx.spawn(KIND.glow, p, { size: 9 * w, life: .1, color }) }
  // 🎇 Fire that is only for show, and station guns that help but never take the kill
  G.tracer = (from, to, color) => { if (G.bolts.length > 200) return; const v = to.clone().sub(from), d = v.length(); v.setLength(1500); G.bolts.push({ p: from.clone(), prev: from.clone(), v, q: S.q, life: d / 1500, show: true, foe: true, w: 7, len: 60, color: RED.clone().set(color).multiplyScalar(2.2) }) }
  G.allyBolt = (from, at, f) => { const rel = at.clone().sub(from), d = rel.addScaledVector(f.v, R.leadTime(rel, f.v, 900)).normalize().add(onSphere(.02)).normalize(); G.bolts.push({ p: from.clone(), prev: from.clone(), v: d.multiplyScalar(900), q: S.q, life: 2, dmg: 4, foe: false, ally: true, w: 1.5, len: 20, color: RED.clone().set('#8fe6ff').multiplyScalar(2.2) }) }
  G.foeMissile = (p, dir) => { if (G.missiles.filter(m => m.foe).length > 4) return; G.missiles.push(missile(p, dir, 235, true)); audio.at('missile', p); G.bark('missile', { every: 60 }) }
  const missile = (p, dir, speed, foe, target) => { const obj = assets.make('missile'); obj.scale.setScalar(foe ? 2 : 1.6); obj.position.copy(p); obj.quaternion.copy(lookQuat(dir)); G.world.root.add(obj); return { obj, p: obj.position, q: obj.quaternion, speed, foe, target, t: 0 } }
  const BLUE = new THREE.Color('#6fdcff').multiplyScalar(2.6), GUNS = [V(-1.6, -.42, -5.8), V(1.6, -.42, -5.8)]
  const aimDir = from => {
    let best = null, ang = G.xr || G.device === 'touch' ? .135 : .1; const f = forward(S.q)
    for (const e of G.foes) { if (e.dead) continue; const c = center(e), rel = c.clone().sub(from), d = rel.length(); if (d > 1500) continue; rel.addScaledVector(e.v, R.leadTime(rel, e.v, PLAYER.laser.speed)); const a = rel.angleTo(f) - Math.min(.05, e.r * .5 / d); if (a < ang) { ang = a; best = rel } }
    G.onTarget = !!best; return best
  }
  const fire = dt => {
    S.gun -= dt; if (S.gun > 0) return
    const pw = R.POWER[G.power]; S.gun = PLAYER.laser.rate * pw.rate * G.fit.rate; S.side *= -1
    const from = GUNS[S.side > 0 ? 1 : 0].clone().applyQuaternion(S.q).add(S.p), dir = (aimDir(from) ?? forward(S.q).multiplyScalar(800).add(S.p).sub(from)).normalize(), reach = G.world.ray(from, dir, PLAYER.laser.speed * PLAYER.laser.life)
    G.bolts.push({ p: from.clone(), prev: from.clone(), v: dir.clone().multiplyScalar(PLAYER.laser.speed), q: lookQuat(dir), life: reach / PLAYER.laser.speed, wall: reach < PLAYER.laser.speed * PLAYER.laser.life - 1, rock: G.world.struck?.rock, dmg: PLAYER.laser.dmg * pw.dmg * G.fit.laser, foe: false, w: pw.dmg > 1 ? 1.35 : 1, len: 16, color: BLUE })
    G.score = { ...G.score, shots: G.score.shots + 1 }; fx.glow(from, 3.4, '#7fe0ff', 2, .9); fx.light(from.clone().addScaledVector(dir, 3), '#59c8ff', 26, .09); audio.play('laser'); on.buzz(.25, 25, 'right')
  }
  const launch = () => { if (G.vit.missiles < 1) { audio.play('ui'); return } G.vit = R.spend(G.vit, 'missiles'); const t = G.lock >= 1 ? G.target : null; if (t) G.did = { ...G.did, missile: G.did.missile + 1 }; G.missiles.push(missile(V(S.side * 2.6, -1.4, -2).applyQuaternion(S.q).add(S.p), forward(S.q), PLAYER.missile.speed + S.speed * .3, false, t)); S.side *= -1; audio.play('missile'); on.buzz(.7, 90, 'left') }
  const pulse = () => {
    if (G.vit.emp < 1) { audio.play('ui'); return } G.vit = R.spend(G.vit, 'emp'); G.did = { ...G.did, emp: G.did.emp + 1 }; audio.play('emp'); G.shake(.7); G.killBolts(); on.buzz(1, 260)
    fx.spawn(KIND.ring, S.p, { size: 90, grow: 17, life: .9, color: '#8fc8ff', power: 1.5 }); fx.spawn(KIND.glow, S.p.clone().addScaledVector(forward(S.q), 60), { size: 120, life: .3, color: '#3f78d8', power: .25 })
    G.missiles.filter(m => m.foe).forEach(m => { m.t = 99 }); G.foes.forEach(f => { if (f.dead || f.p.distanceTo(S.p) > PLAYER.emp.radius * G.fit.pulse) return; f.guard = 0; f.gt = 0; if (f.kind === 'mine') return G.killFoe(f); if (!f.def.boss && !f.def.big) f.stun = PLAYER.emp.stun; G.hurtFoe(f, 20, center(f)) })
  }
  G.killBolts = () => { G.bolts.filter(b => b.foe).slice(0, 60).forEach(b => fx.spawn(KIND.glow, b.p, { size: 8, life: .2, color: '#8fc8ff' })); G.bolts = G.bolts.filter(b => !b.foe) }

  // 💔 Damage
  G.addScore = n => { G.score = { ...G.score, points: G.score.points + n } }
  G.hurtFoe = (f, dmg, at, ally) => {
    if (f.dead) return; if (!ally) hud.hit()
    if (f.shielded) { fx.spawn(KIND.ring, at, { size: 9, grow: 2.4, life: .22, color: '#8a7bff', power: 2 }); audio.at('shield', at, .7); return }
    // 🔴 An ace's shield has to go first. The pulse drops it at once
    if (f.guard > 0) { f.guard -= dmg; f.gt = 0; fx.spawn(KIND.ring, at, { size: f.r * .9, grow: 2.2, life: .2, color: '#ff7a8a', power: 2 }); audio.at('shield', at, .6); if (f.guard > 0) return; fx.spawn(KIND.ring, f.p, { size: f.r * 2, grow: 4, life: .5, color: '#ff7a8a', power: 2 }); fx.sparks(f.p, 14, '#ff9aa8', 110); audio.at('boom', f.p, .5, 1.6); dmg = -f.guard; f.guard = 0 }
    f.hp -= dmg; f.flash = .07; fx.sparks(at, 3, '#ffd08a', 55); fx.spawn(KIND.glow, at, { size: 11, life: .1, color: '#ffe0b0', power: 2 }); audio.at('hit', at)
    if (f.hp <= 0) G.killFoe(f)
  }
  // 🪨 Asteroids and debris break apart. Bigger ones take longer, and some hide supplies
  G.hurtRock = (a, dmg) => {
    if (a.dead || !a.hide) return; hud.hit(); a.hp = (a.hp ?? a.r * 3) - dmg; if (a.hp > 0) return
    a.dead = true; a.hide(); fx.shatter(a.p, a.r); audio.at('boom', a.p, .6, 1.5); G.score = { ...G.score, points: G.score.points + 25 }
    if (Math.random() < .16 * G.fit.salvage) drop(G.vit.hull < 70 ? 'pickup_hull' : G.vit.missiles < 8 ? 'pickup_missile' : 'pickup_emp', a.p)
  }
  G.killFoe = (f, { silent } = {}) => {
    if (f.dead) return; f.dead = true; const c = center(f).clone(), big = f.def.big || f.def.boss
    fx.explode(c, Math.min(64, f.r * (big ? 1.5 : 1.2)), { vel: f.v }); audio.at(big ? 'big' : 'boom', c, 1, big ? 1 : Math.max(.8, 1.15 - f.r / 60)); G.shake(big ? 1.1 : .3 * loud(c)); f.obj.removeFromParent()
    if (big) for (let i = 1; i < (f.def.boss ? 15 : 6); i++) after(i * .16, () => { const q = c.clone().add(onSphere(f.r * 1.1)); fx.explode(q, rand(.5, 1) * Math.min(46, f.r)); audio.at('boom', q, 1, .8) })
    if (f.kind === 'segment' && f.parent) f.parent.cd = Math.min(f.parent.cd, 1.2)
    if (f.segs) f.segs.forEach((s, i) => after(i * .11, () => G.killFoe(s, { silent: true }))); if (G.target === f) { G.target = null; G.lock = 0 }
    if (silent) return
    G.dry = 0; const was = G.score.points; hud.killed(); G.score = R.kill(G.score, f.def.score); G.pop = { text: `${f.def.name} destroyed`, pts: `+${(G.score.points - was).toLocaleString('en-US')}`, t: 1.5 }; if (!G.xr) G.hold = f.def.boss ? .7 : big ? .22 : c.distanceTo(S.p) < 260 ? .05 : 0; on.buzz(.6, 70); if (G.score.combo === 5) G.bark('streak', { every: 60 }); else if (Math.random() < .2) G.bark('kill', { every: 22 })
    const roll = Math.random(), need = G.vit.hull < 50 ? 'pickup_hull' : G.vit.missiles < 5 ? 'pickup_missile' : pick(['pickup_hull', 'pickup_missile', 'pickup_missile', 'pickup_emp']); if (f.kind !== 'mine' && !f.def.boss && (f.def.hp > 200 || f.def.ace || roll < .17 * G.fit.salvage)) drop(need, c)
  }
  const drop = (kind, p) => { const obj = assets.make(kind); obj.position.copy(p); obj.scale.setScalar(2.2); G.world.root.add(obj); G.drops.push({ kind, obj, p: obj.position, t: 0 }) }
  const timers = []; const after = (t, fn) => timers.push({ t, fn })
  G.after = after
  G.hurtPlayer = (dmg, from, { pierce = false } = {}) => {
    if (!G.active || G.god || G.safe || (S.grace > 0 && !pierce)) return; if (!pierce) S.grace = dmg > 12 ? .55 : .05
    const was = G.vit, had = was.shield > 0; G.vit = R.hurt(G.vit, dmg * G.diff.hurt * RAMP[G.tier], G.fit.plating); G.hurtT = Math.min(1, dmg / 22); G.shake(Math.min(1, dmg / 24)); const lost = { shield: was.shield - G.vit.shield, hull: was.hull - G.vit.hull }; G.hurtHull = lost.hull > 0; audio.play(had ? 'shield' : 'hurt'); if (G.hurtHull) audio.play('hurt')
    // 🧭 Say where it came from, and whether the shield or the hull paid for it
    const side = from ? V().subVectors(from, S.p).applyQuaternion(S.q.clone().invert()).normalize() : null; damage.hit(side, lost); if (from) hud.hurt(V().subVectors(from, S.p).normalize(), lost.hull > 0, dmg)
    if (had && G.vit.shield <= 0) { G.downT = 2.6; damage.burst(); G.shake(.8); audio.play('boom', .5, 1.5); audio.play('shield', 1, .5) }
    on.buzz(Math.min(1, dmg / 20), 120)
    if (from) { const d = V().subVectors(from, S.p).normalize(); fx.spawn(KIND.glow, S.p.clone().addScaledVector(d, 9), { size: 9, life: .16, color: had ? '#6fd0ff' : '#ff7a3a', power: 1.4, alpha: .7 }) }
    if (G.vit.hull < 45) audio.play('groan')
    if (G.vit.hull < 30 && R.alive(G.vit)) G.bark('hull', { every: 40 })
    if (!R.alive(G.vit)) die('The Peregrine is down.')
  }
  const die = why => { if (!G.active) return; G.active = false; fx.explode(S.p.clone().addScaledVector(forward(S.q), 14), 16); audio.play('big'); audio.play('lose', .8); audio.engine(0); audio.hush(); G.msg = { list: [...BARKS.lost], t: .9, now: null }; on.comms(null); hud.comms(null); on.dead(why) }

  // 🌊 New enemies arrive in front of the player
  G.spawnAhead = (kind, n) => { const f = forward(S.q), tunnel = G.world.axis; if (G.world.ceiling) f.setY(Math.max(.1, f.y)).normalize(); const c = S.p.clone().addScaledVector(f, rand(680, 880)); if (tunnel) c.copy(S.p).lerp(G.world.primeAt, .6).add(onSphere(330)); for (let i = 0; i < n; i++) { const p = c.clone().add(onSphere(rand(70, 240))); if (G.world.ceiling) p.y = Math.max(p.y, 190); after(i * .22, () => createFoe(G, kind, p, { q: lookQuat(V().subVectors(S.p, p)) })) } }

  // 🧹 Load a tier and start one of its stages
  const clear = () => { G.foes.length = G.bolts.length = G.missiles.length = G.drops.length = timers.length = 0; fx.clear(); G.mission?.dispose?.(); G.mission = null; G.stationHit = null; G.target = null; G.lock = 0; G.freeBoost = false; if (G.world) { G.world.root.removeFromParent(); G.world.root.traverse(o => o.isInstancedMesh && o.dispose()); G.world.dispose?.(); G.world = null } G.msg = { list: [], t: 0, now: null }; on.comms(null); hud.comms(null) }
  const loadSet = async (env, setup, models, start) => {
    clear(); if (G.pano && G.pano !== env.pano) assets.dropPano(G.pano)
    await Promise.all([assets.load([...models, ...EXTRA_MODELS[setup], 'missile', 'pickup_hull', 'pickup_missile', 'pickup_emp']), stage.setEnvironment(env, assets)])
    G.pano = env.pano; G.world = WORLDS[setup]({ assets, fx, sun: V(...(env.sun.key ?? env.sun.dir)).normalize() }); glass.tint(env.sun.color); clouds.set(env.ambient[0], env.sun.color, G.world.axis || G.world.ceiling ? 0 : env.clouds ?? .9); dust.set(...(env.dust ?? ['#cfe2ff', 1])); scene.add(G.world.root); S.aim = S.seek = null; S.p.set(...start); S.q.identity(); S.v.set(0, 0, -70); stage.update(S.p, 0); await stage.renderer.compileAsync(scene, camera)
  }
  // 🧘 Empty the sky of ships and shots, and leave the place itself standing for a story scene
  const calm = () => { G.foes.forEach(f => { f.dead = true; f.obj.removeFromParent(); f.segs?.forEach(s => s.obj.removeFromParent()) }); [...G.missiles, ...G.drops].forEach(m => m.obj.removeFromParent()); G.foes = []; G.bolts = []; G.missiles = []; G.drops = []; timers.length = 0; G.target = null; G.mission?.dispose?.(); G.mission = null; G.msg = { list: [], t: 0, now: null }; on.comms(null); hud.comms(null) }
  const load = async i => { const t = TIERS[i]; await loadSet(t.env, t.setup, t.models, t.start); G.tier = i; G.clock = t.clock; return t }
  const begin = (idx, { fresh = false } = {}) => {
    const t = TIERS[G.tier], st = t.stages[idx]; G.stageIdx = idx; S.aim = S.seek = null
    if (fresh) { S.p.set(...t.start); S.q.identity(); S.speed = 90; S.throttle = .55; S.v.set(0, 0, -90); if (st.start) S.p.set(...st.start); if (st.type === 'boss' && G.world.arena) S.p.copy(G.world.arena).add(V(0, 0, 820)); if (G.world.primeAt && idx > 0) S.p.copy(G.world.primeAt).add(V(0, 40, 800))
      if (G.world.pathX) { const { pathX } = G.world, z = S.p.z; S.p.x = pathX(z); S.q.copy(lookQuat(V(pathX(z - 60) - pathX(z + 60), 0, -120))); S.v.copy(forward(S.q)).multiplyScalar(90) } }
    G.mission?.dispose?.(); G.mission = STAGES[st.type](G, st); G.objective = st.objective; G.tip = st.tip ?? ''; G.active = true; G.gap = 0; S.grace = 1.5; G.card = st.type === 'training' ? 0 : 6.5; G.say(st.say ?? [])
    audio.setSong(t.music); audio.set({ place: t.sound, hrtf: !!G.xr })
  }
  const nextStage = () => { const t = TIERS[G.tier]; if (t.stages[G.stageIdx].type === 'training') { on.trained?.(); G.score = R.newScore() } if (G.stageIdx + 1 < t.stages.length) { G.vit = R.resupply(G.vit, G.fit); G.foes.filter(f => f.def.ai === 'bastion').forEach(f => G.killFoe(f, { silent: true })); begin(G.stageIdx + 1) } else { G.active = false; on.clear(G.tier) } }

  // 🕹 Flight model
  const E = new THREE.Euler(), dq = new THREE.Quaternion(), T = V()
  // 🖱 The mouse moves an aim point and the ship turns to meet it. Let go and it flies straight.
  // 🧭 The find button turns the ship toward a target until it is ahead, or until the pilot steers
  const inShip = p => p.applyQuaternion(S.q.clone().invert())
  const steer = (dt, inp) => {
    const hands = Math.abs(inp.yaw) + Math.abs(inp.pitch) > .25
    if (inp.look) { S.seek = null; const a = inShip(S.aim ? S.aim.clone() : forward(S.q)); a.z = Math.min(a.z, -.2); a.x += inp.look.x; a.y -= inp.look.y; a.normalize(); const off = a.angleTo(FWD); if (off > .75) a.lerp(FWD, 1 - .75 / off).normalize(); S.aim = a.applyQuaternion(S.q) }
    if (hands) S.aim = S.seek = null
    if (S.seek) { S.seek.t -= dt; const at = S.seek.f ? (S.seek.f.dead ? null : center(S.seek.f)) : S.seek.p, l = at && inShip(at.clone().sub(S.p)).normalize(); if (!l || S.seek.t < 0 || l.angleTo(FWD) < .09) S.seek = null; else { S.aim = null; return l.z > .2 ? { yaw: l.x < 0 ? 1 : -1, pitch: R.clamp(l.y * 2, -1, 1) } : { yaw: R.clamp(-l.x * 3.4, -1, 1), pitch: R.clamp(l.y * 3.4, -1, 1) } } }
    if (S.aim) { const l = inShip(S.aim.clone()); return { yaw: R.clamp(-l.x * 4, -1, 1), pitch: R.clamp(l.y * 4, -1, 1) } }
    // 🧲 With a stick, a little help holding the sight on an enemy while firing
    if (inp.fire && G.target && G.device !== 'bot') { const c = center(G.target), r = c.clone().sub(S.p), d = r.length(), l = inShip(r.addScaledVector(G.target.v, R.leadTime(r, G.target.v, PLAYER.laser.speed))).normalize(); if (d < 1000 && l.angleTo(FWD) < .24) return { yaw: R.clamp(inp.yaw * .8 - l.x * 2.6, -1, 1), pitch: R.clamp(inp.pitch * .8 + l.y * 2.6, -1, 1) } }
    return inp
  }
  const fly = (dt, inp) => {
    const pw = R.POWER[G.power], comfy = G.xr && G.comfort ? .85 : 1, k = dt * comfy
    if (inp.set != null) S.throttle = inp.set; S.throttle = R.clamp(S.throttle + inp.throttle * dt * .9); S.boosting = inp.boost && (G.freeBoost || G.vit.energy > (S.boosting ? 1 : 12)); if (S.boosting && !S.was) audio.play('boost'); S.was = S.boosting
    S.surge = Math.max(0, S.surge - dt * 1.2); const want = S.boosting ? PLAYER.boost * Math.max(1, pw.speed) : 45 + S.throttle * (PLAYER.max * pw.speed * G.fit.thrust - 45) + S.surge * 70; S.speed = damp(S.speed, want, PLAYER.accel, dt); const slow = S.boosting ? .8 : 1.22 - .24 * S.throttle
    const want2 = steer(dt, inp), quick = S.seek ? (G.xr ? 1.15 : 1.7) : 1; S.ry = damp(S.ry ?? 0, want2.yaw, 7, dt); S.rp = damp(S.rp ?? 0, want2.pitch, 7, dt); S.rr = damp(S.rr ?? 0, inp.roll, 8, dt)
    // Level the horizon gently, and lean into turns
    const right = T.set(1, 0, 0).applyQuaternion(S.q).y, up = V(0, 1, 0).applyQuaternion(S.q).y, steep = Math.abs(forward(S.q).y), bank = Math.atan2(right, up), lean = S.ry * (G.xr ? .16 : .42)
    const level = Math.abs(S.rr) > .08 ? 0 : R.clamp(lean - bank, -1.2, 1.2) * 1.7 * (1 - steep)
    dq.setFromEuler(E.set(S.rp * PLAYER.pitch * slow * quick * k, S.ry * PLAYER.yaw * slow * quick * k, (S.rr * PLAYER.roll + level) * k, 'YXZ')); S.q.multiply(dq).normalize()
    // Turn back at the edge of the battle
    const b = G.world.bounds, off = S.p.distanceTo(b.c); G.warn = ''; if (off > b.r) { S.aim = null; G.warn = 'TURN BACK'; G.bark('astray'); const to = lookQuat(T.subVectors(b.c, S.p).clone()); S.q.slerp(to, Math.min(1, dt * .9 * Math.min(3, 1 + (off - b.r) / 300))) }
    if (G.world.ceiling && S.p.y > G.world.ceiling) { G.warn = 'TOO HIGH: FLAK'; const o = S.p.y - G.world.ceiling; if (o > 30) { G.hurtPlayer(15 * dt, null, { pierce: true }); if (Math.random() < dt * 6) fx.explode(S.p.clone().addScaledVector(S.v, .5).add(onSphere(40)), 7) } if (o > 90) S.q.slerp(lookQuat(forward(S.q).setY(-.5)), dt * 1.4) }
    S.v.lerp(T.copy(FWD).applyQuaternion(S.q).multiplyScalar(S.speed), 1 - Math.exp(-5.5 * dt))
    const c = G.world.collide(S.p, S.v, dt); S.p.addScaledVector(S.v, dt); S.grace -= dt
    if (c) { S.p.addScaledVector(c.n, c.depth + .4); const into = S.v.dot(c.n); if (into < 0) { S.v.addScaledVector(c.n, -into * 1.35); if (c.soft) { const f = forward(S.q), t = f.addScaledVector(c.n, Math.max(.06, -f.dot(c.n) * 1.05)).normalize(); S.aim = null; S.q.slerp(lookQuat(t), Math.min(1, dt * 7)) } else S.speed *= .55 } const hit = c.blade ? 34 : c.soft ? Math.min(16, Math.max(0, -into) * .12) : 24; if (hit > 3) { if (S.grace <= 0) fx.sparks(S.p.clone().addScaledVector(c.n, -5), 16, '#ffc070', 90); G.hurtPlayer(hit, S.p.clone().addScaledVector(c.n, -8)) } }
    G.vit = R.tick(G.vit, dt, { boosting: S.boosting && !G.freeBoost, firing: false, power: pw, wait: G.fit.wait, tank: G.fit.tank, regen: G.fit.regen }); audio.engine(.25 + S.speed / PLAYER.max * .55, S.boosting)
  }

  // 🎯 Targeting
  const aimTarget = (dt, inp) => {
    const f = forward(S.q), list = G.foes.filter(e => !e.dead && e.kind !== 'mine' && center(e).distanceTo(S.p) < 2400), ang = e => T.subVectors(center(e), S.p).angleTo(f)
    if (inp.target) {
      G.did = { ...G.did, find: (G.did.find ?? 0) + 1 }; audio.play('ui'); const spot = G.mission?.goals?.().find(g => !g.f), far = list.filter(e => e.def.speed > 0 || e.def.ai === 'target').sort((a, b) => center(a).distanceTo(S.p) - center(b).distanceTo(S.p)), o = far.length ? far : list
      if (!o.length) S.seek = spot ? { p: spot.p, t: 5 } : null
      else { const facing = G.target && o.includes(G.target) && ang(G.target) < .3; const next = facing ? o[(o.indexOf(G.target) + 1) % o.length] : o[0]; if (next !== G.target) G.lock = 0; G.target = next; S.seek = { f: next, t: 5 } }
    }
    if (G.target && (G.target.dead || !list.includes(G.target))) { G.target = null; G.lock = 0 }
    const best = list.reduce((a, e) => { const k = ang(e) - (e.shielded ? -.12 : 0); return k < a[1] ? [e, k] : a }, [null, .5])[0]
    if (best && best !== G.target && !S.seek && (!G.target || (ang(G.target) > .42 && ang(best) < .3) || (G.target.shielded && !best.shielded && ang(best) < .25))) { G.target = best; G.lock = 0 }
    const d = G.target && center(G.target).distanceTo(S.p), was = G.lock; G.lock = G.target && !G.target.shielded && ang(G.target) < .3 && d < 1500 ? Math.min(1, G.lock + dt / (.75 * G.fit.lock)) : Math.max(0, G.lock - dt * 2); if (was < 1 && G.lock >= 1) audio.play('lock')
  }
  const moveShots = dt => {
    for (const b of G.bolts) {
      b.prev.copy(b.p); b.p.addScaledVector(b.v, dt); b.life -= dt; b.gone = (b.gone ?? 0) + b.v.length() * dt
      if (b.show) continue
      if (b.foe) { if (b.dmg && G.active && R.segDist2(S.p, b.prev, b.p) < 30) { G.hurtPlayer(b.dmg, b.prev); b.life = -1 } else if (G.world.ceiling && b.life < 3.8 && b.p.y < 0) b.life = -1; else if (!b.past && R.segDist2(S.p, b.prev, b.p) < 500) { b.past = true; audio.at('whiz', b.p) } } else {
        let hit = null, best = Infinity; for (const f of G.foes) { if (f.dead) continue; const c = center(f), r = f.r; if (R.segDist2(c, b.prev, b.p) < r * r) { const d = c.distanceToSquared(b.prev); if (d < best) { best = d; hit = f } } }
        if (hit) { const c = center(hit); if (!b.ally) G.score = { ...G.score, hits: G.score.hits + 1 }; G.hurtFoe(hit, b.ally ? Math.max(0, Math.min(b.dmg, hit.hp - hit.max * .4)) : b.dmg, b.prev.clone().lerp(c, .5).add(T.copy(b.v).setLength(hit.r * -.35)), b.ally); b.life = -1 } else if (b.life <= 0 && b.wall) { fx.sparks(b.p, 5, '#ffb27a', 45); if (b.rock) G.hurtRock(b.rock, b.dmg); else if (!b.foe) { fx.glow(b.p, 16, '#ffb070', 1.6); fx.spawn(KIND.fire, b.p, { size: 7, grow: 2, life: .45, color: '#ff8a3a', power: 1.4 }) } }
      }
    }
    G.bolts = G.bolts.filter(b => b.life > 0)
    for (const m of G.missiles) {
      m.t += dt; const tgt = m.foe ? S.p : m.target && !m.target.dead ? center(m.target) : null; const to = tgt && T.subVectors(tgt, m.p).clone(); if (to) { const q = lookQuat(to), a = m.q.angleTo(q); if (a > .001) m.q.slerp(q, Math.min(1, (m.foe ? .95 : PLAYER.missile.turn + m.t) * dt / a)) }
      if (!m.foe) m.speed = Math.min(620, m.speed + 260 * dt); m.p.addScaledVector(forward(m.q), m.speed * dt); fx.glow(m.p, m.foe ? 11 : 8, m.foe ? '#ff4a2a' : '#9adfff', 2); fx.spawn(KIND.smoke, m.p, { size: 3, grow: 3, life: .7, color: m.foe ? '#5a2a20' : '#6a7a86', alpha: .45 }); fx.spawn(KIND.glow, m.p, { size: 5, grow: .2, life: .22, color: m.foe ? '#ff6a2a' : '#7fd0ff' })
      const near = m.foe ? S.p.distanceTo(m.p) < 10 : G.foes.find(f => !f.dead && center(f).distanceTo(m.p) < f.r + 5), wall = !m.foe && !near && m.t > .1 && G.world.ray(m.p, forward(m.q), m.speed * dt + 2) < m.speed * dt
      if (near || wall || m.t > (m.foe ? 7 : PLAYER.missile.life)) { m.dead = true; m.obj.removeFromParent(); fx.explode(m.p.clone(), m.foe ? 6 : 13, { color: m.foe ? '#ff7a2a' : '#6fb8ff' }); audio.at('boom', m.p, .9, 1.1); if (!m.foe) G.world.near?.filter(a => a.p.distanceTo(m.p) < a.r + 40).forEach(a => G.hurtRock(a, 130)); if (m.foe) { near && G.hurtPlayer(20, m.p) } else G.foes.forEach(f => { const d = center(f).distanceTo(m.p) - f.r; if (!f.dead && d < PLAYER.missile.splash * G.fit.blast) G.hurtFoe(f, PLAYER.missile.dmg * (f.def.boss ? .6 : 1) * (d < 6 ? 1 : .45), m.p.clone()) }) }
    }
    G.missiles = G.missiles.filter(m => !m.dead)
    for (const d of G.drops) { d.t += dt; d.obj.rotation.y += dt * 2; const to = T.subVectors(S.p, d.p), k = to.length(); if (k < 170) d.p.addScaledVector(to.normalize(), (230 - k) * 2.4 * dt + S.speed * dt * .8); fx.glow(d.p, 20 + Math.sin(d.t * 5) * 4, { pickup_hull: '#7dffa0', pickup_missile: '#ffb25c', pickup_emp: '#a98bff' }[d.kind], .9); if (k < 17) { d.dead = true; d.obj.removeFromParent(); G.vit = R.PICKUPS[d.kind](G.vit); audio.play('pickup'); G.banner({ pickup_hull: 'Hull repaired', pickup_missile: 'Six missiles', pickup_emp: 'EMP charge' }[d.kind]) } else if (d.t > 28) { d.dead = true; d.obj.removeFromParent() } }
    G.drops = G.drops.filter(d => !d.dead)
  }

  // 📷 Cockpit or chase view. In VR the headset owns the camera
  const CHASE = V(0, 6.2, 25)
  const frameCamera = dt => {
    const c = G.cam, chase = G.view === 'chase' && !G.xr, free = G.view === 'free' && !G.xr; c.shake = Math.max(0, c.shake - dt * 2.1); hud.cockpit.visible = !chase && !free && !G.cine; body.visible = (chase || free) && !G.cine
    const parent = chase ? camera : rig; if (hud.group.parent !== parent) parent.add(hud.group); if (camera.parent !== rig) rig.add(camera)
    if (G.xr || free) return
    c.sx = damp(c.sx, S.ry ?? 0, 4, dt); c.sy = damp(c.sy, S.rp ?? 0, 4, dt); const j = c.shake ** 2, n = s => (Math.sin(G.time * s) + Math.sin(G.time * s * 1.7 + 2)) * .5
    if (chase) { camera.position.set(CHASE.x + c.sx * 6 + n(61) * j * .7, CHASE.y - c.sy * 4 + n(53) * j * .7, CHASE.z + (S.speed - 110) * .022); camera.rotation.set(0, 0, n(47) * j * .012); body.rotation.set(c.sy * .28, c.sx * .2, c.sx * .55) } else { camera.position.set(c.sx * -.035 + n(61) * j * .02, c.sy * .02 + n(53) * j * .02, 0); camera.rotation.set(n(43) * j * .012 + c.sy * .03, c.sx * .05, n(47) * j * .016 - c.sx * .02); body.rotation.set(0, 0, 0) }
    const fov = (chase ? 62 : 72) + (S.boosting ? 9 : 0) + (camera.aspect < 1 ? 14 : 0); if (Math.abs(camera.fov - fov) > .05) { camera.fov = damp(camera.fov, fov, 5, dt); camera.updateProjectionMatrix() }
  }
  // 🌠 Vapour off the wingtips in hard turns and under boost, seen from behind the ship
  const tips = [-9.3, 9.3].map(x => ({ x, pts: [], t: 0 }))
  const wakes = dt => { const pull = R.clamp((Math.hypot(S.ry ?? 0, S.rp ?? 0) - .35) * 1.8 + (S.boosting ? .6 : 0)); tips.forEach(w => { if (!body.visible || !G.active) { w.pts = []; return } const p = V(w.x, .1, 3.3).applyQuaternion(S.q.clone().multiply(body.quaternion)).add(S.p); w.t -= dt; if (w.t < 0) { w.t = .035; w.pts = [...w.pts.slice(-12), { p, a: pull }] } fx.trail([...w.pts, { p, a: pull }], .16, '#bfe4ff', .16) }) }
  const streaks = () => { if (S.speed < 120 || Math.random() > (S.boosting ? .9 : .35)) return; const p = V(rand(-1, 1), rand(-1, 1), 0).normalize().multiplyScalar(rand(16, 60)).setZ(-rand(120, 260)).applyQuaternion(S.q).add(S.p); fx.spawn(KIND.glow, p, { size: rand(.5, 1.3), life: 1, color: '#cfe6ff', alpha: .6 }) }

  // 🎓 The card on screen: a training step, or the mission for its first seconds
  const coach = () => G.mission?.coach ?? (G.card > 0 ? { card: true, title: G.objective, tip: G.tip, part: `Part ${G.stageIdx + (G.tier ? 1 : 0)} of ${TIERS[G.tier].stages.length - (G.tier ? 0 : 1)}` } : null)

  // 🧾 What the HUD needs this frame, as plain data
  const IDQ = new THREE.Quaternion(), inv = new THREE.Quaternion(), W = V(), eyeW = V(), QW = new THREE.Quaternion()
  // 🗣 The names of the buttons, for whatever the player is holding
  const KEYS = { mouse: { find: 'Press T', boost: 'Hold Shift', emp: 'Press E', fire: 'Hold left click', missile: 'Right click' }, pad: { find: 'Press B', boost: 'Hold left trigger', emp: 'Press Y', fire: 'Hold right trigger', missile: 'Right bumper' }, xr: { find: 'Press B', boost: 'Hold a grip', emp: 'Press A', fire: 'Hold right trigger', missile: 'Left trigger' }, touch: { find: 'Tap Find', boost: 'Hold Boost', emp: 'Tap EMP', fire: 'Hold Fire', missile: 'Tap Missile' } }
  const GOTO = { gates: 'Fly through the blue ring', through: 'Hold boost and fly through the ring', escape: 'Hold boost and follow the tunnel', tunnel: 'Steer through the gaps in the barriers', training: 'Put the sight on the gold marker' }
  // 🧭 The one thing the pilot needs next: where it is, and what to do about it
  const guidance = goals => {
    const type = TIERS[G.tier].stages[G.stageIdx]?.type, keys = KEYS[G.device] ?? KEYS.mouse, look = p => R.bearing(inShip(p.clone().sub(S.p))); if (!G.active || !G.mission) return null
    if (type === 'tunnel') return { text: GOTO.tunnel }
    const spot = goals.find(g => !g.f); if (spot) return { at: spot.p, gold: true, ...look(spot.p), text: type === 'training' ? '' : R.advice({ bearing: look(spot.p), noun: G.mission.noun ?? 'Next ring', goTo: G.mission.goTo ?? GOTO[type] ?? 'Fly to the gold marker', keys }) }
    const near = (a, b) => center(a).distanceToSquared(S.p) - center(b).distanceToSquared(S.p), shoot = goals.map(g => g.f).filter(f => f && !f.dead).sort(near), foes = G.foes.filter(f => !f.dead && f.def.speed > 0).sort(near)
    const t = G.target && !G.target.dead && (shoot.includes(G.target) || foes.includes(G.target)) ? G.target : shoot[0] ?? foes[0]
    if (!t) return { text: type === 'waves' ? 'Area clear. More enemies are on the way' : '' }
    const gold = shoot.includes(t), b = look(center(t)); return { at: center(t), gold, ...b, text: type === 'training' ? '' : R.advice({ bearing: b, noun: gold ? 'Target' : 'Enemy', keys, guard: t.guard > 0, closed: t.shielded, locked: G.lock >= 1 && G.vit.missiles > 0 && t.hp > 60, onTarget: G.onTarget }) }
  }
  // 👁 What the sight is resting on, so it is clear what can be shot
  const lookAt = () => {
    if (!G.active || G.onTarget || !G.world.ray) return ''
    const d = forward(S.q), len = G.world.ray(S.p, d, 1400), { rock, solid } = G.world.struck ?? {}; if (len < 1399) return rock ? `${rock.r > 30 ? 'Large ' : ''}${rock.r > 30 ? G.world.rockName.toLowerCase() : G.world.rockName}: can be destroyed` : solid ? G.world.name : ''
    return G.world.far?.some(o => T.subVectors(o.position, S.p).angleTo(d) < .06) ? 'Enemy cruiser: too far away to hit' : ''
  }
  let seen = '', seenT = 0
  const snapshot = eye => {
    const frame = hud.group.parent ?? rig; frame.getWorldQuaternion(QW); frame.getWorldPosition(W); inv.copy(QW).invert(); eyeW.copy(eye).applyQuaternion(QW).add(W)
    const rel = p => V().subVectors(p, eyeW).applyQuaternion(inv), m = G.mission, goals = m?.goals() ?? [], isGoal = new Set(goals.filter(g => g.f?.kind !== 'shell').map(g => g.f)), marks = []
    const near = G.foes.filter(f => !f.dead).map(f => ({ f, c: center(f) })).map(x => ({ ...x, d: x.c.distanceTo(eyeW) })).filter(x => x.d < 2600).sort((a, b) => a.d - b.d)
    near.slice(0, 15).forEach(({ f, c, d }) => { const t = f === G.target; if (f.kind === 'segment' && !t) return; if (!isGoal.has(f) || t) marks.push({ dir: rel(c), size: Math.min(.15, Math.max(.02, f.r * 1.15 / d)), kind: t && G.lock >= 1 ? 'lock' : 'box', color: f.stun > 0 ? '#9ad4ff' : isGoal.has(f) ? '#ffd24a' : t ? '#ff5a44' : '#ff9a6a', arrow: false }) })
    ;(goals[0]?.f?.kind === 'shell' ? [] : goals.slice(0, 4)).forEach(g => { if (g.f && g.f === G.target) return; const d = g.p.distanceTo(eyeW); marks.push({ dir: rel(g.p), size: Math.max(.03, g.r / d), kind: 'goal', color: '#ffd24a', arrow: false }) })
    const guide = guidance(goals); if (guide?.at) marks.unshift({ dir: rel(guide.at), size: 0, kind: 'box', color: guide.gold ? '#ffd24a' : '#ff5a44', arrow: true, only: true })
    if (S.aim) marks.push({ dir: rel(S.aim.clone().multiplyScalar(600).add(S.p)), size: .01, kind: 'aim', color: '#eafcff' }); if (G.time - seenT > .15 || G.time < seenT) { seenT = G.time; seen = lookAt() }
    G.drops.forEach(d => marks.push({ dir: rel(d.p), size: .02, kind: 'goal', color: '#7dffa0' }))
    let target = null; if (G.target) { const c = center(G.target), d = c.distanceTo(S.p); target = { model: G.target.def.model, gold: isGoal.has(G.target), q: inv.clone().multiply(G.target.q ?? IDQ), name: G.target.def.name, hp: R.clamp(G.target.hp / G.target.max), dist: d, shielded: G.target.shielded, guard: G.target.def.guard ? Math.max(0, G.target.guard) / G.target.def.guard : 0, boss: G.target.def.boss }; if (d < 1400 && G.target.v.lengthSq() > 100) { const r = c.clone().sub(S.p); marks.push({ dir: rel(c.clone().addScaledVector(G.target.v, R.leadTime(r, G.target.v, PLAYER.laser.speed))), size: .012, kind: 'lead', color: '#7fe9ff' }) } }
    const f = forward(S.q), a = Math.atan2(f.x, -f.z), ca = Math.cos(a), sa = Math.sin(a)
    const flat = p => { const x = p.x - S.p.x, z = p.z - S.p.z; return { x: x * ca + z * sa, z: -x * sa + z * ca, y: p.y - S.p.y } }
    const hullLow = G.vit.hull < 30, inbound = G.missiles.some(k => k.foe && k.p.distanceTo(S.p) < 700)
    return { turn: { x: S.ry ?? 0, y: S.rp ?? 0 }, talk: G.msg.now?.color ?? null, guide, seen, hurtT: G.hurtT, hurtHull: G.hurtHull, spots: damage.spots(), inv, pop: G.pop, power: G.power, xr: !!G.xr, chase: hud.group.parent !== rig, vit: G.vit, score: G.score, speed: S.speed, boosting: S.boosting, heading: a * 180 / Math.PI, objective: G.objective ?? '', tip: G.tip, coach: coach(), progress: m?.progress ?? '', stageBar: m?.bar ?? null, stageBarColor: m?.barColor, timer: m?.timer ?? null, clock: G.clock, target, lock: G.lock, onTarget: G.onTarget, jam: !!TIERS[G.tier].jam, marks, warning: G.warn || (inbound ? 'MISSILE INBOUND' : hullLow ? 'HULL CRITICAL' : G.downT > 0 ? 'SHIELDS DOWN' : ''), banner: G.ban, bannerT: G.banT, blips: [...near.map(({ f, c }) => ({ ...flat(c), c: isGoal.has(f) ? '#ffd24a' : '#ff6a4a', big: f.def.big, on: f === G.target })), ...goals.filter(g => !g.f).map(g => ({ ...flat(g.p), c: '#ffd24a', big: true, on: true }))] }
  }

  // ⏱ One simulation step
  const update = (real, inp) => {
    // ⏸ A blink of slow motion on a kill, so it lands
    const dt = G.hold > 0 ? real * .22 : real; G.hold = Math.max(0, (G.hold ?? 0) - real); if (G.pop) { G.pop.t -= real; if (G.pop.t <= 0) G.pop = null }
    G.time += dt; G.dry = (G.dry ?? 0) + dt; G.banT -= dt; G.card = Math.max(0, (G.card ?? 0) - dt); G.arriving = Math.max(0, (G.arriving ?? 0) - dt); G.hurtT = Math.max(0, G.hurtT - dt * 2.2); G.downT = Math.max(0, (G.downT ?? 0) - dt); tickTalk(dt); G.device = inp.device
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const [x] = timers.splice(i, 1); G.world && x.fn() } }
    if (G.active) {
      if (inp.power) { const p = inp.power === 'next' ? R.nextPower(G.power) : inp.power; if (p !== G.power) { G.power = p; G.banner(p === 'even' ? 'Power even' : `Power to ${p}`); audio.play('ui'); on.buzz(.3, 40, 'left') } }
      G.clock = Math.max(0, G.clock - dt); fly(dt, inp); aimTarget(dt, inp); inp.fire ? fire(dt) : (S.gun -= dt, aimDir(S.p)); inp.missile && launch(); inp.emp && pulse(); if (inp.view) { G.view = G.view === 'chase' ? 'cockpit' : 'chase'; G.did = { ...G.did, view: G.did.view + 1 }; on.view?.(G.view) }
      if (inp.skip && G.mission.skip) G.mission.skip()
      streaks(); G.mission.update(dt); const why = G.mission.failed?.(); if (why && !G.god) die(why); else if (G.mission.done() && !G.gap) { G.gap = 1.6; if (G.stageIdx + 1 === TIERS[G.tier].stages.length) audio.play('win') } if (G.gap > 0) { G.gap -= dt; if (G.gap <= 0) { G.gap = 0; nextStage() } }
    } else if (!G.parked) { S.p.addScaledVector(S.v, dt * .4); S.v.multiplyScalar(Math.exp(-dt * .5)) }
    if (!G.world) return
    for (const f of [...G.foes]) if (!f.dead) updateFoe(G, f, dt); G.foes = G.foes.filter(f => !f.dead); moveShots(dt); G.world.update(dt, S.p); G.active && G.world.war?.(dt, G); G.score = R.scoreTick(G.score, dt)
    const heat = R.clamp(.32 + fightHeat() + (G.mission?.boss ? .45 : 0) + (S.boosting ? .15 : 0)); audio.state.intensity = damp(audio.state.intensity, G.active ? heat : .12, .8, dt); if (G.vit.hull < 30 && G.active) audio.play('alarm')
    if (body.visible) { const bq = S.q.clone().multiply(body.quaternion), back = V(0, 0, 1).applyQuaternion(bq); [-2.5, 2.5].forEach(x => { const p = V(x, 1, 5.3).applyQuaternion(bq).add(S.p), c = S.boosting ? '#ff9a4a' : '#4fb4ff', sick = damage.engine(x); if (sick > .5 && Math.sin(G.time * 31 + x) + Math.sin(G.time * 19) > 1.5 - sick) return; fx.flame(p, back, 4.5 + S.speed * .035 + (S.boosting ? 11 : 0) + Math.sin(G.time * 47 + x) * .4, S.boosting ? 3.3 : 2.5, c, 1.5); fx.glow(p, 2.5, c, .8); if (S.boosting) fx.glow(p, 7, c, .35) }) } wash.intensity = body.visible ? 30 : 0; dust.update(S.p, S.v); stage.shade(G.cine ? 70 : body.visible ? 15 : 3.4); damage.update(dt, G.vit.hull, S.v); glass.update(stage.sunSky(), R.clamp((70 - G.vit.hull) / 55), G.hurtT, G.hurtHull); fx.setSun(stage.sunDir() ?? V(0, 1, 0), stage.sun.color, camera.matrixWorldInverse)
    wakes(dt); clouds.update(S.p, dt, stage.sunSky()); camera.getWorldPosition(W); audio.listen(W, forward(S.q), V(0, 1, 0).applyQuaternion(S.q)); fx.drawBolts(G.bolts); fx.update(dt); frameCamera(dt); G.rush = damp(G.rush ?? 0, S.boosting ? 1 : 0, 5, dt); stage.update(S.p, dt, { rush: Math.min(1.3, G.rush + G.cam.shake * .35) })
  }
  const fightHeat = () => Math.min(.6, G.foes.filter(f => !f.def.big && f.kind !== 'mine').length * .09)
  return Object.freeze({ G, calm, haze: clouds.show, load, loadSet, begin, update, snapshot, coach, clear, die, newRun: d => { G.diff = DIFFICULTY[d]; G.vit = R.newVitals(G.fit); G.score = R.newScore(); G.power = 'even' }, refit: ids => { G.fit = fitOf(ids) }, rearm: () => { G.vit = R.newVitals(G.fit) }, TUNNEL })
}
