import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../src/core/rules.js'
import { TIERS } from '../src/data/tiers.js'
import { FLEET } from '../src/data/fleet.js'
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
