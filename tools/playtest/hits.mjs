// 💔 node tools/playtest/hits.mjs <outdir>  Takes fixed hits in both views and checks that the game shows them
import { open, jump, run } from './browser.mjs'
const out = process.argv[2] ?? '.', { browser, page, errors } = await open({ w: 1280, h: 720 }), ok = (n, v) => console.log(v ? '✅' : '❌', n)
// side: where the shot comes from, in the ship's own frame
const hurt = (hull, shield, side, dmg = 9) => page.evaluate(([h, s, d, dmg]) => { const g = window.__game.G, S = g.ship; g.god = false; g.safe = false; S.grace = 0; g.vit = { ...g.vit, hull: h, shield: s, calm: 0 }; g.hurtPlayer(dmg, S.p.clone().add(S.p.clone().set(...d).applyQuaternion(S.q))); g.god = true }, [hull, shield, side, dmg])
const vit = () => page.evaluate(() => ({ ...window.__game.G.vit }))
for (const view of ['chase', 'cockpit']) {
  await jump(page, 0, 1, view); await page.evaluate(() => { window.__pilot = undefined; window.__game.G.god = true }); await run(page, 3); await page.evaluate(() => { window.__game.G.card = 0 })
  const shot = async n => { await run(page, .1); await page.waitForTimeout(60); await page.screenshot({ path: `${out}/h-${view}-${n}.png` }) }
  await hurt(100, 100, [-60, 5, -40]); await shot('shield'); const a = await vit(); ok(`${view}: shield takes the hit first`, a.shield < 100 && a.hull === 100)
  await run(page, 1); await hurt(100, 3, [70, 10, 0], 20); await shot('down'); const b = await vit(); ok(`${view}: shield goes down and the hull is hurt`, b.shield === 0 && b.hull < 100)
  await run(page, 2); for (let i = 0; i < 6; i++) { await hurt(90 - i * 9, 0, [i % 2 ? 70 : -70, 0, 30], 10); await run(page, .4) } await shot('half'); ok(`${view}: hull is about half`, (await vit()).hull < 50)
  for (let i = 0; i < 4; i++) { await hurt(36 - i * 4, 0, [-60, 20, -60], 9); await run(page, .5) } await shot('critical'); ok(`${view}: hull is critical`, (await vit()).hull < 30)
  await page.evaluate(() => { const g = window.__game.G; g.vit = { ...g.vit, hull: 100, shield: 100 } }); await run(page, 2.5); await shot('repaired')
}
ok('no console errors', !errors.length); console.log([...new Set(errors)].slice(0, 6).join('\n')); await browser.close()
