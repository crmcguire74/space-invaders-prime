// 🪨 Fires at each kind of scenery with the real lasers and checks what it does and what the sight calls it
// node tools/playtest/shoot.mjs <folder>
import { open, jump } from './browser.mjs'
const out = process.argv[2] ?? '.', { browser, page, errors } = await open({ w: 1280, h: 720 }), ok = (n, v) => console.log(v ? '✅' : '❌', n)
const fire = secs => page.evaluate(secs => { const g = window.__game, G = g.G; window.__pilot = new Function('G', 'IDLE', 'G.ship.v.set(0,0,0); return { ...IDLE, device: "bot", fire: true }'); G.god = true; let seen = ''; for (let i = 0; i < secs * 60; i++) { G.foes.forEach(f => f.p.set(0, 9000, 0)); g.step(1 / 60); seen ||= g.game.snapshot(G.ship.p.clone().set(0, 0, 0)).seen } return seen }, secs)
// Puts the ship in front of a point, facing it
const face = (kind, gap) => page.evaluate(([kind, gap]) => {
  const g = window.__game, G = g.G, S = G.ship, V = (x, y, z) => S.p.clone().set(x, y, z); let p, r = 0
  if (kind === 'rock') { const a = [...G.world.rocks].filter(a => !a.dead && a.r > 8 && a.r < 30).sort((a, b) => a.p.distanceTo(S.p) - b.p.distanceTo(S.p))[0]; window.__rock = a; p = a.p; r = a.r } else p = G.world.far[0].position
  S.aim = S.seek = null; const d = kind === 'rock' ? V(0, 0, 1) : S.p.clone().sub(p).normalize(); if (kind === 'rock') S.p.copy(p).addScaledVector(d, r + gap)
  S.q.setFromUnitVectors(V(0, 0, -1), p.clone().sub(S.p).normalize())
}, [kind, gap])
await jump(page, 1, 0); await page.evaluate(() => { window.__manual = true }); await face('rock', 150); await page.evaluate(() => window.__game.step(1 / 60)); const s = await fire(5)
ok(`an asteroid breaks when shot (${s})`, await page.evaluate(() => !!window.__rock.dead)); ok('the sight says it can be destroyed', /can be destroyed/.test(s)); await page.screenshot({ path: out + '/shoot-rock.png' })
await page.evaluate(() => { window.__manual = false }); await jump(page, 0, 1); await page.evaluate(() => { window.__manual = true }); await face('far'); const f = await fire(1); ok(`a distant cruiser says so (${f})`, /too far/.test(f)); await page.screenshot({ path: out + '/shoot-far.png' })
console.log([...new Set(errors)].join('\n') || 'no console errors'); await browser.close()
