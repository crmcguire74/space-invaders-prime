// 🎯 Mission stages. Each factory sets up a stage and returns {update, done, failed?, progress, goals, timer?, bar?}
import * as THREE from 'three'
import { V, rand, pick, onSphere, forward, lookQuat } from '../core/math.js'
import { clamp } from '../core/rules.js'
import { createFoe, center } from './foes.js'
import { KIND } from '../engine/fx.js'
import { TRAINING, TRAINED } from '../data/training.js'
import { TUNNEL } from './worlds.js'

const fighting = G => G.foes.filter(f => !f.dead && !['target', 'mine', 'ground', 'attached', 'bastion', 'drill'].includes(f.def.ai))
const sendWave = (G, wave) => { G.arriving = 2.5; wave.forEach(([kind, n]) => G.spawnAhead(kind, n)) }

export const STAGES = {
  // 🎓 Each step waits until the player has done it. Nothing shoots back
  training: (G, s) => {
    const steps = TRAINING.filter(t => !(t.id === 'view' && G.xr)), S = G.ship, drone = (n, hp) => Array.from({ length: n }, (_, i) => createFoe(G, 'drone', ahead(300 + i * 25, (i - (n - 1) / 2) * 55, 14), { data: { hp, max: hp, slot: (i - (n - 1) / 2) * 55 } }))
    const ahead = (d, x = 0, y = 0) => V(x, y, -d).applyQuaternion(S.q).add(S.p), mine = () => G.foes.filter(f => f.kind === 'drone' && !f.dead)
    let n = -1, t = 0, k = 0, over = false, mark = null, base = G.did, goals = []
    const set = {
      steer: () => { k = 0; mark = ahead(700, 420, 130) }, find: () => { mark = null; k = 0; base = G.did; createFoe(G, 'drone', ahead(-420, 160, 30), { data: { hp: 999, max: 999, slot: 0, lost: -999 } }) }, boost: () => { mine().forEach(f => G.killFoe(f, { silent: true })); k = 0 }, fire: () => drone(3, 27), missile: () => { drone(1, 110); base = G.did },
      emp: () => { mine().forEach(f => G.killFoe(f, { silent: true })); drone(3, 60); base = G.did }, view: () => { base = G.did },
    }
    const ok = {
      steer: dt => { const on = mark.clone().sub(S.p).angleTo(forward(S.q)) < .1; k += on ? dt * 1.6 : 0; if (k > .5 && !mark.second) { mark = ahead(700, -460, -90); mark.second = true; G.audio.play('gate') } return k >= 1 },
      find: () => { const f = mine()[0]; k = 0; return !f || (G.did.find > base.find && f.p.clone().sub(S.p).angleTo(forward(S.q)) < .2) },
      boost: dt => { k += S.boosting ? dt / 1.4 : 0; return k >= 1 }, fire: () => { k = 1 - mine().length / 3; return !mine().length },
      missile: () => { k = G.lock; if (!mine().length) { if (G.did.missile > base.missile) return true; drone(1, 110) } return false }, emp: () => { k = 0; return G.did.emp > base.emp }, view: () => { k = 0; return G.did.view > base.view },
    }
    const next = () => { n++; t = 0; if (n >= steps.length) { over = true; G.foes.filter(f => f.kind === 'drone').forEach(f => G.killFoe(f, { silent: true })); G.cut([TRAINED]); return } G.cut([steps[n].line]); set[steps[n].id]() }
    S.p.set(-1500, 460, -150); S.q.copy(lookQuat(V(1, -.02, -.12))); S.v.set(70, 0, 0); S.speed = 70; S.throttle = .2
    G.safe = true; G.vit = { ...G.vit, missiles: Math.max(G.vit.missiles, 6), emp: Math.max(G.vit.emp, 2) }
    return {
      update: dt => { t += dt; S.throttle = Math.min(S.throttle, .35); if (n < 0) { if ((t > 1 && !G.msg.now && !G.msg.list.length) || t > 14) next(); return } if (over) return; if (G.vit.missiles < 2) G.vit = { ...G.vit, missiles: 4 }; if (G.vit.emp < 1) G.vit = { ...G.vit, emp: 1 }; if (t > .5 && ok[steps[n].id](dt)) { G.audio.play('pickup'); next() } },
      done: () => over && (t > 4.2 || t > 1.2 && s.skipped), skip: () => { s = { ...s, skipped: true }; if (!over) { n = steps.length; next() } }, dispose: () => { G.safe = false },
      get progress() { return n < 0 ? 'STAND BY' : over ? 'COMPLETE' : `STEP ${n + 1} OF ${steps.length}` }, goals: () => (mark && !over ? [{ p: mark, r: 26 }] : []), get bar() { return Math.max(0, n) / steps.length },
      get coach() { const c = steps[n]; return over || !c ? { title: over ? 'Training complete' : 'Flight training', tip: over ? 'Hornets are coming. Protect the station.' : 'Listen to your crew, then follow each step.', part: '', skip: !over } : { title: c.title, tip: c.tip, keys: c.keys, part: `${n + 1} of ${steps.length}`, k, skip: true } },
    }
  },
  waves: (G, s) => {
    let i = 0, wait = 2.2, gun = 3; const total = s.waves.length, st = { hp: 100 }
    if (G.world.mineSpots) G.world.mineSpots.forEach(p => createFoe(G, 'mine', p))
    G.stationHit = s.protect ? n => { st.hp = Math.max(0, st.hp - n); if (st.hp < 50) G.bark('station', { every: 90 }) } : null
    return {
      update: dt => { if (s.guns && (gun -= dt) < 0) { gun = .32; const t = pick(fighting(G)); if (t) G.allyBolt(G.world.station.position.clone().add(onSphere(50)), center(t), t) } if (fighting(G).length || G.arriving > 0) return; wait -= dt; if (wait < 0 && i < total) { sendWave(G, s.waves[i++]); wait = 1.6; if (s.protect) G.foes.filter(f => f.kind === 'hornet' && !f.prey && Math.random() < .35).forEach(f => { f.prey = { p: G.world.station.position.clone().add(onSphere(60)), v: V() } }); if (i > 1 && i < total + 1) G.bark('wave', { every: 12 }); G.banner(`Wave ${i} of ${total}`) } },
      done: () => i >= total && G.arriving <= 0 && !fighting(G).length, failed: () => st.hp <= 0 && 'Ringhold Station is lost.',
      get progress() { return `${s.protect ? `STATION ${Math.ceil(st.hp)}%   ` : ''}WAVE ${Math.max(1, i)} OF ${total}   ENEMIES ${fighting(G).length}` }, goals: () => [], get bar() { return s.protect ? st.hp / 100 : null },
    }
  },
  gates: (G, s) => {
    const gates = G.world.gates; let i = 0, hit = 0, time = s.time ?? null, last = G.ship.p.clone(), close = 1e9; gates.forEach(g => { g.o.visible = true; g.state = 'wait' }); if (s.free) G.freeBoost = true
    return {
      noun: s.noun, goTo: s.goTo,
      update: dt => {
        if (time != null) time -= dt; const g = gates[i]; if (!g) return
        const a = V().subVectors(last, g.p).dot(g.d), b = V().subVectors(G.ship.p, g.p).dot(g.d), off = G.ship.p.distanceTo(g.p); last.copy(G.ship.p)
        G.fx.glow(g.p, 62 + Math.sin(G.time * 6) * 8, '#3fd6ff', .55); if (gates[i + 1]) G.fx.glow(gates[i + 1].p, 40, '#3fd6ff', .25)
        const through = a < 0 && b >= 0 && off < 42; close = Math.min(close, off)
        if (!through && !(b > 50) && off < close + 130) return
        close = 1e9
        if (through) { hit++; if (time != null) time += s.bonus; G.ship.surge = 1; G.audio.play('gate'); G.addScore(150); G.fx.spawn(KIND.ring, g.p, { size: 50, grow: 2.4, life: .6, color: '#5fe3ff', power: 1.6 }); G.banner(hit % 4 === 0 ? `${hit} gates` : '') } else G.banner(s.time ? 'Gate missed' : '')
        g.o.visible = false; i++; if (s.hear?.[i]) G.say(s.hear[i]); if (s.waves[i]) sendWave(G, s.waves[i])
      },
      done: () => i >= gates.length, failed: () => time != null && time <= 0 && 'The window closed.', dispose: () => { if (s.free) G.freeBoost = false }, get timer() { return time == null ? null : Math.max(0, time) }, get progress() { return `${s.label ?? 'GATE'} ${Math.min(i + 1, gates.length)} / ${gates.length}` }, goals: () => (gates[i] ? [{ p: gates[i].p, r: 28 }] : []),
    }
  },
  boss: (G, s) => {
    const fwd = forward(G.ship.q); let boss, out = 2.6
    if (s.kind === 'devourer') {
      const at = G.world.arena.clone(), head = boss = createFoe(G, 'devourer', at, { data: { state: 'attack' } }); head.q.copy(G.ship.q).multiply(new THREE.Quaternion(0, 1, 0, 0)); head.trail = Array.from({ length: 60 }, (_, i) => [at.clone().add(V(0, -i * 6, -i * 9)), head.q.clone()])
      head.segs = Array.from({ length: 13 }, () => createFoe(G, 'segment', at, { data: { parent: head } }))
    } else if (s.kind === 'reaper' || s.kind === 'mirror') boss = createFoe(G, s.kind, G.ship.p.clone().addScaledVector(fwd, 1000), { scale: s.kind === 'mirror' ? 1.7 : 1.15 })
    else { boss = createFoe(G, 'prime', G.world.primeAt.clone(), { q: new THREE.Quaternion(0, 1, 0, 0) }); G.world.rocks.push({ p: boss.p, r: 100 }); // the hull blocks shots, so only the eye can be hit
      boss.shells = [0, 1, 2, 3].map(slot => createFoe(G, 'shell', boss.p, { data: { parent: boss, slot } })) }
    boss.hp *= G.diff.hp; boss.max = boss.hp; G.banner(boss.def.name); G.audio.play('roar'); G.shake(.8)
    return { boss, update: dt => { if (boss.dead) out -= dt }, done: () => out <= 0, get progress() { const n = (boss.segs ?? boss.shells ?? []).filter(x => !x.dead).length; return n ? `${boss.segs ? 'SEGMENTS' : 'ARMOUR'} ${n}` : boss.dead ? '' : 'EXPOSED' }, goals: () => (boss.dead ? [] : (boss.shells?.some(x => !x.dead) ? boss.shells.filter(x => !x.dead) : [boss]).map(f => ({ f, p: center(f), r: f.r }))), get bar() { const sh = boss.shells?.filter(x => !x.dead); return sh?.length ? sh.reduce((a, x) => a + x.hp, 0) / (4 * sh[0].max) : clamp(boss.hp / boss.max) }, barColor: '#ff5a44' }
  },
  canyon: (G, s) => {
    const { ground, pathX } = G.world, name = s.label.toLowerCase().slice(0, -1), mk = (k, z, dx, o) => { const x = pathX(z) + dx; return createFoe(G, k, V(x, ground(x, z), z), o) }
    const py = G.world.pylons.map(z => mk(s.kind, z, 0)); let downed = 0
    for (let z = Math.min(-500, G.ship.p.z - 450); z > Math.min(...G.world.pylons) - 400; z -= 255) { if (G.world.pylons.some(p => Math.abs(p - z) < 70)) continue; mk(z % 510 ? 'flak' : 'skitter', z, rand(-58, 58)) }
    G.world.pylons.forEach(z => [-95, 95].forEach(dx => mk('skitter', z + rand(-50, 90), dx)))
    return { update: () => { const n = py.filter(f => f.dead).length; if (n > downed) { downed = n; if (n < 3) { G.banner(`${name[0].toUpperCase() + name.slice(1)} ${n} of 3 down`); sendWave(G, s.waves[n] ?? []) } } }, done: () => downed === 3, get progress() { return `${s.label} ${downed} / 3` }, goals: () => { const f = py.find(x => !x.dead); return f ? [{ f, p: center(f), r: 22 }] : [] } }
  },
  targets: (G, s) => {
    let spawnIn = 4, time = s.time ?? null, list; const w = G.world
    if (s.kind === 'generator') { list = [-232, -70, 66, 190].map((z, i) => createFoe(G, 'generator', w.deck(i % 2 ? 20 : -20, z), { q: w.sov.quaternion })); [[-30, -150], [30, 10], [-34, 130], [0, -290], [26, 230]].forEach(([x, z]) => createFoe(G, 'flak', w.deck(x, z))) }
    if (s.kind === 'bridge') { const p = w.sov.localToWorld(V(0, 138, 214)); list = [createFoe(G, 'bridge', p, { data: { q: w.sov.quaternion.clone() } })] }
    if (s.kind === 'anchor') { list = w.spots.map((p, i) => createFoe(G, 'anchor', p)); w.forts.forEach(p => createFoe(G, 'bastion', p)) }
    if (s.kind === 'crucible') list = w.spots.map((p, i) => { const f = createFoe(G, 'crucible', p); f.run = w.runs[i]; return f })
    // 🚀 The new dreadnought pulls out of its cradle while you cut its engines
    if (s.kind === 'engine') list = w.engines.map(p => createFoe(G, 'engine', w.sov.localToWorld(p.clone()), { data: { at: p } }))
    let out = 0; const sail = dt => { if (!s.launch) return; const on = list.filter(f => !f.dead); out = Math.min(s.launch / 6, out + dt * 1.1) * (on.length ? 1 : Math.exp(-dt)); w.sov.position.z -= out * dt; w.sov.updateMatrixWorld(true); on.forEach(f => { f.p.copy(w.sov.localToWorld(f.at.clone())); const r = f.at.x ? 30 : 52; G.fx.flame(f.p, V(0, 0, 1), r * 5 + rand(20), r * 1.7, '#ff6a2a', 1.7); G.fx.glow(f.p, r * 2.2, '#ffb070', 1.5) }) }
    const left = () => list.filter(f => !f.dead); let n = list.length
    return { update: dt => { sail(dt); list.forEach(f => { if (f.dead && f.run) f.run.visible = false }); if (time != null) time -= dt; spawnIn -= dt; if (spawnIn < 0 && fighting(G).length < 4) { spawnIn = s.every; sendWave(G, s.escort) } const k = left().length; if (k < n) { n = k; if (k) G.banner(`${k} remaining`) } }, done: () => !left().length, failed: () => time != null && time <= 0 && (s.late ?? 'The Crown Gate opened.'), get timer() { return time != null && time < 90 ? Math.max(0, time) : null }, get progress() { return s.kind === 'bridge' ? 'SHIELDS DOWN' : `${s.label} ${list.length - left().length} / ${list.length}` }, goals: () => left().map(f => ({ f, p: center(f), r: f.r })), get bar() { const t = left()[0]; return list.length === 1 && t ? t.hp / t.max : null }, barColor: '#ff5a44' }
  },
  through: (G, s) => {
    let time = s.time, passed = false, last = G.ship.p.z, boom = 0; const c = G.world.gateAt
    return { update: dt => { time -= dt; boom -= dt; if (boom < 0) { boom = .35; const a = rand(6.28); G.fx.explode(c.clone().add(V(Math.cos(a) * 320, Math.sin(a) * 320, rand(-30, 60))), rand(18, 42)); G.audio.play('boom', .35) } G.world.portal.material.uniforms.o.value = 1.15 + Math.sin(G.time * 9) * .25; const z = G.ship.p.z; if ((last - c.z) * (z - c.z) <= 0 && Math.hypot(G.ship.p.x, G.ship.p.y) < G.world.gateR) passed = true; last = z }, done: () => passed, failed: () => time <= 0 && 'The gate collapsed without you.', get timer() { return Math.max(0, time) }, progress: 'FULL BURN', goals: () => [{ p: c, r: 200 }] }
  },
  tunnel: (G, s) => {
    const at = { 1: -700, 2: -1850, 3: -2950 }; let sent = 0
    return { update: () => { const z = G.ship.p.z; if (sent < 3 && z < at[sent + 1]) { sent++; s.waves[sent].forEach(([k, n]) => { for (let i = 0; i < n; i++) { const c = G.world.axis({ z: z - 520 }); createFoe(G, k, V(c.x, c.y, z - 520 - i * 40), { scale: 1, data: { ai: k === 'watcher' ? 'charger' : 'tunneler', slot: i } }) } }) } if (z < -TUNNEL + 200) fighting(G).forEach(f => G.killFoe(f, { silent: true })) }, done: () => G.ship.p.z < -TUNNEL - 40, get progress() { return `CORE ${Math.max(0, Math.round((TUNNEL + G.ship.p.z) * 1))} m` }, goals: () => [], get bar() { return clamp(-G.ship.p.z / TUNNEL) } }
  },
  escape: (G, s) => {
    let time = s.time, t = 0; const mouth = V(...G.world.axis({ z: -TUNNEL }).toArray()); G.world.blades.forEach(b => { b.o.visible = false }); G.ship.q.copy(new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), mouth.clone().sub(G.ship.p).normalize())); G.freeBoost = true
    return { update: dt => { time -= dt; t -= dt; if (t < 0) { t = .13; const z = G.ship.p.z, inside = z > -TUNNEL; const p = inside ? G.world.axis({ z: z + rand(-60, 240) }).clone().setZ(z + rand(-60, 240)).add(V(rand(-34, 34), rand(-34, 34), 0)) : G.ship.p.clone().add(onSphere(rand(90, 420))); G.fx.explode(p, rand(7, 20)); G.audio.play('boom', .4); G.shake(.18) } }, done: () => G.ship.p.z > -TUNNEL + 3300, failed: () => time <= 0 && 'The core went up with you inside.', get timer() { return Math.max(0, time) }, progress: '', goals: () => (G.ship.p.z < -TUNNEL ? [{ p: mouth, r: 46 }] : []), dispose: () => { G.freeBoost = false } }
  },
}
