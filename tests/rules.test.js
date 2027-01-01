import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../src/core/rules.js'
import { TIERS } from '../src/data/tiers.js'
import { FLEET } from '../src/data/fleet.js'
import { backfill, fitted, fitOf, offers } from '../src/data/refits.js'
import { existsSync } from 'node:fs'

test('🛡 shields soak damage before the hull, and the input is not changed', () => {
  const v = R.newVitals(), w = R.hurt(v, 130)
  assert.deepEqual([w.shield, w.hull, v.shield], [0, 70, 100]); assert.ok(Object.isFrozen(w)); assert.equal(R.alive(R.hurt(w, 500)), false)
})
test('🔋 shields wait three seconds before they return', () => {
  const v = R.hurt(R.newVitals(), 50); assert.equal(R.tick(v, 1).shield, 50); assert.ok(R.tick(R.tick(v, 3.1), 1).shield > 50)
})
test('🚀 spending stops at zero', () => { const v = { ...R.newVitals(), emp: 0 }; assert.equal(R.spend(v, 'emp').emp, 0); assert.equal(R.spend(R.newVitals(), 'missiles').missiles, 11) })
test('🏆 quick kills build a combo that later expires', () => {
  const s = [1, 2, 3].reduce(a => R.kill(a, 100), R.newScore()); assert.equal(s.points, 600); assert.equal(R.scoreTick(s, 5).combo, 1); assert.equal(s.best, 3)
})
test('🎯 lead time meets a crossing target', () => { const t = R.leadTime({ x: 0, y: 0, z: -100 }, { x: 50, y: 0, z: 0 }, 200); assert.ok(Math.abs(Math.hypot(50 * t, 100) - 200 * t) < 1e-6) })
test('📏 segment distance', () => assert.equal(R.segDist2({ x: 5, y: 3, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }), 9))
test('📖 every tier only uses known enemies, and every asset file exists', () => {
  const kinds = JSON.stringify(TIERS.map(t => t.stages)).match(/\["([a-z]+)",\d+\]/g).map(s => s.split('"')[1]); kinds.forEach(k => assert.ok(FLEET[k], k))
  TIERS.forEach(t => { t.models.forEach(m => assert.ok(existsSync(`public/assets/models/${m}.glb`), m)); assert.ok(existsSync(`public/assets/panoramas/${t.env.pano}.webp`), t.env.pano); t.env.planets.forEach(p => assert.ok(existsSync(`public/assets/textures/planet_${p.map}_color.webp`))) })
  Object.values(FLEET).forEach(e => e.model && assert.ok(existsSync(`public/assets/models/${e.model}.glb`), e.model))
})
test('⚡ power trades one system for another', () => {
  const low = { ...R.newVitals(), shield: 10, calm: 9 }, back = p => R.tick(low, 1, { power: R.POWER[p] }).shield
  assert.ok(back('shields') > back('even') && back('even') > back('guns')); assert.ok(R.POWER.guns.dmg > 1 && R.POWER.engines.speed > 1); assert.equal(R.nextPower('shields'), 'even')
})
test('🔧 upgrades apply to later tiers only, and are never offered twice', () => {
  const r = backfill({}, 6); assert.equal(new Set(Object.values(r)).size, 6); assert.deepEqual(fitted(r, 0), []); assert.equal(fitOf(['laser']).laser, 1.2)
  for (let i = 0; i < 6; i++) { const o = offers(r, i); assert.ok(o.length >= 3); assert.ok(o.every(x => !fitted(r, i).includes(x.id))) } assert.equal(R.hurt({ ...R.newVitals(), shield: 0 }, 10, .8).hull, 92)
})
test('🧭 advice names the side the enemy is on, and the next thing to do', () => {
  const keys = { find: 'Press T', boost: 'Hold Shift', fire: 'Hold left click', missile: 'Right click', emp: 'Press E' }, say = (p, o) => R.advice({ bearing: R.bearing(p), keys, ...o })
  assert.match(say({ x: -300, y: 0, z: -10 }), /left\. Press T/); assert.match(say({ x: 300, y: 20, z: 0 }), /right/); assert.match(say({ x: 10, y: 0, z: 400 }), /behind you/); assert.match(say({ x: 0, y: 300, z: -10 }), /above/)
  assert.match(say({ x: 0, y: 0, z: -1000 }), /ahead, 1000 m/); assert.match(say({ x: 0, y: 0, z: -300 }), /red box/); assert.match(say({ x: 0, y: 0, z: -300 }, { onTarget: true }), /to shoot/)
})
