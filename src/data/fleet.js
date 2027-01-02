// 👾 Invader fleet. Behaviour names map to functions in game/enemies.js
const f = Object.freeze
export const FLEET = f({
  hornet:     f({ name: 'Hornet', model: 'hornet', ai: 'fighter', hp: 22, speed: 105, turn: 1.5, r: 7, fire: 1.9, burst: 1, dmg: 5, range: 620, score: 100 }),
  drone:      f({ name: 'Practice drone', model: 'hornet', ai: 'drill', hp: 27, speed: 60, turn: 1.2, r: 8, dmg: 0, range: 0, score: 25 }),
  talon:      f({ name: 'Talon', model: 'talon', ai: 'fighter', hp: 45, speed: 155, turn: 1.25, r: 10, fire: 1.5, burst: 2, dmg: 6, range: 720, score: 200 }),
  marauder:   f({ name: 'Marauder', model: 'marauder', ai: 'fighter', hp: 85, speed: 130, turn: 1.0, r: 13, fire: 1.7, burst: 3, dmg: 8, range: 760, score: 350 }),
  sickle:     f({ name: 'Sickle', model: 'sickle', ai: 'fighter', hp: 38, speed: 185, turn: 1.8, r: 9, fire: 1.3, burst: 2, dmg: 6, range: 600, score: 250 }),
  wraith:     f({ name: 'Wraith', model: 'wraith', ai: 'fighter', hp: 55, speed: 170, turn: 1.45, r: 10, fire: 1.4, burst: 3, dmg: 6, range: 700, score: 300 }),
  watcher:    f({ name: 'Watcher', model: 'watcher', ai: 'charger', hp: 30, speed: 120, turn: 1.1, r: 6.5, dmg: 34, score: 150 }),
  // 🔴 Aces: an energy shield over the hull, quicker guns, and they dodge when you get behind them
  talonace:   f({ name: 'Talon ace', model: 'talon', ai: 'fighter', ace: true, guard: 60, hp: 80, speed: 175, turn: 1.5, r: 10, fire: 1.25, burst: 3, dmg: 6, range: 760, missiles: 10, score: 1000 }),
  sickleace:  f({ name: 'Sickle ace', model: 'sickle', ai: 'fighter', ace: true, guard: 60, hp: 75, speed: 200, turn: 2, r: 9, fire: 1.15, burst: 3, dmg: 6, range: 660, missiles: 11, score: 1100 }),
  wraithace:  f({ name: 'Wraith ace', model: 'wraith', ai: 'fighter', ace: true, guard: 70, hp: 90, speed: 185, turn: 1.7, r: 10, fire: 1.2, burst: 4, dmg: 6, range: 740, missiles: 10, score: 1200 }),
  hammerhead: f({ name: 'Hammerhead', model: 'hammerhead', ai: 'gunship', hp: 260, speed: 48, turn: .45, r: 15, fire: 2.2, burst: 4, dmg: 9, range: 950, score: 800 }),
  ripsaw:     f({ name: 'Ripsaw', model: 'ripsaw', ai: 'gunship', hp: 340, speed: 62, turn: .5, r: 20, fire: 2.0, burst: 3, dmg: 9, range: 950, missiles: 6.5, score: 1000 }),
  crownguard: f({ name: 'Crown Guard', model: 'crownguard', ai: 'gunship', hp: 380, speed: 85, turn: .8, r: 20, fire: 1.5, burst: 5, dmg: 9, range: 900, missiles: 7, score: 1200 }),
  bulwark:    f({ name: 'Bulwark', model: 'bulwark', ai: 'gunship', hp: 850, speed: 26, turn: .22, r: 26, scale: 1.25, fire: 1.3, burst: 4, dmg: 11, range: 1200, missiles: 8, score: 2500, big: true }),
  bastion:    f({ name: 'Bastion', model: 'bastion', ai: 'bastion', hp: 420, speed: 0, turn: .4, r: 12, fire: 2.4, burst: 1, dmg: 9, range: 1100, score: 1200, big: true }),
  skitter:    f({ name: 'Skitter', model: 'skitter', ai: 'ground', hp: 50, speed: 0, turn: 1.4, r: 9, scale: 1.5, fire: 2.3, burst: 2, dmg: 4, range: 560, score: 200 }),
  flak:       f({ name: 'Flak tower', model: 'flak', ai: 'ground', hp: 60, speed: 0, turn: .9, r: 9, fire: 2.1, burst: 2, dmg: 5, range: 660, score: 200 }),
  mine:       f({ name: 'Mine', model: 'mine', ai: 'mine', hp: 8, speed: 0, turn: 0, r: 4, scale: 1.6, dmg: 28, score: 50 }),
  // 🎯 objectives
  pylon:      f({ name: 'Relay pylon', model: 'pylon', ai: 'target', hp: 420, speed: 0, turn: 0, r: 17, hitY: 78, score: 2000, big: true }),
  generator:  f({ name: 'Shield generator', model: 'generator', ai: 'target', hp: 620, speed: 0, turn: 0, r: 20, hitY: 8, score: 1500, big: true }),
  bridge:     f({ name: 'Command bridge', model: null, ai: 'target', hp: 2000, speed: 0, turn: 0, r: 34, score: 5000, big: true }),
  anchor:     f({ name: 'Anchor node', model: 'anchor', ai: 'target', hp: 760, speed: 0, turn: 0, r: 16, scale: 1.2, score: 2000, big: true }),
  rig:        f({ name: 'Drill rig', model: 'drillrig', ai: 'target', hp: 400, speed: 0, turn: 0, r: 18, hitY: 74, score: 2000, big: true }),
  crucible:   f({ name: 'Crucible', model: 'crucible', ai: 'target', hp: 560, speed: 0, turn: 0, r: 30, score: 1800, big: true }),
  engine:     f({ name: 'Dreadnought engine', model: null, ai: 'target', hp: 560, speed: 0, turn: 0, r: 30, score: 2500, big: true }),
  // 👑 bosses
  mirror:     f({ name: 'The Mirror', model: 'peregrine', skin: 'mirror', ai: 'ace', hp: 1150, speed: 160, turn: 1.05, r: 17, fire: 1.05, burst: 5, dmg: 7, range: 850, missiles: 9, score: 15000, boss: true }),
  shade:      f({ name: 'Shade', model: 'peregrine', skin: 'mirror', ai: 'fighter', hp: 45, speed: 165, turn: 1.3, r: 10, fire: 1.6, burst: 2, dmg: 5, range: 700, score: 400 }),
  devourer:   f({ name: 'The Devourer', model: 'devourer_head', ai: 'serpent', hp: 520, speed: 150, turn: .62, r: 13, scale: 1.5, fire: 2.6, burst: 1, dmg: 10, range: 900, score: 8000, boss: true, big: true }),
  segment:    f({ name: 'Armour segment', model: 'devourer_body', ai: 'attached', hp: 75, speed: 0, turn: 0, r: 13, scale: 1.5, score: 300 }),
  reaper:     f({ name: 'The Reaper', model: 'reaper', ai: 'ace', hp: 1300, speed: 155, turn: 1.0, r: 18, fire: 1.15, burst: 4, dmg: 8, range: 850, missiles: 7, score: 10000, boss: true }),
  shell:      f({ name: 'Armour quarter', model: 'prime_shell', ai: 'attached', hp: 700, speed: 0, turn: 0, r: 62, score: 2500, big: true }),
  prime:      f({ name: 'The Prime', model: 'prime', ai: 'prime', hp: 1800, speed: 0, turn: .28, r: 46, fire: 1.6, burst: 1, dmg: 10, range: 3000, score: 50000, boss: true, big: true }),
})
export const PLAYER = f({
  cruise: 70, max: 175, boost: 330, accel: 1.9, pitch: 1.25, yaw: .95, roll: 2.3, radius: 6,
  laser: f({ rate: .105, dmg: 9, speed: 1150, life: 1.3 }), missile: f({ dmg: 130, speed: 360, turn: 2.6, splash: 55, life: 6 }), emp: f({ radius: 750, stun: 4 }),
})
export const DIFFICULTY = f({ cadet: f({ label: 'Cadet', hurt: .5, hp: .8 }), pilot: f({ label: 'Pilot', hurt: .85, hp: 1 }), ace: f({ label: 'Ace', hurt: 1.35, hp: 1.25 }) })
