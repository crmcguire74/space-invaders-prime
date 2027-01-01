// 📸 node tools/playtest/shots.mjs <outdir> tier:stage:seconds[:view[:pilot]] ...
import { open, jump, run } from './browser.mjs'
import { PILOT } from './pilot.mjs'
const [dir, ...jobs] = process.argv.slice(2), { browser, page, errors } = await open({ w: +(process.env.W ?? 1280), h: +(process.env.H ?? 720) })
for (const j of jobs) {
  if (j === 'title') { await page.waitForTimeout(600); await page.screenshot({ path: `${dir}/title.png` }); continue }
  const [t, s, secs, view = 'cockpit', pilot] = j.split(':'); await jump(page, +t, +s, view); await page.evaluate(() => { window.__pilot = undefined; window.__game.G.god = true })
  if (process.env.EVAL) await page.evaluate(process.env.EVAL); const ms = await run(page, +secs, pilot ? PILOT : null); await page.screenshot({ path: `${dir}/t${t}s${s}${view[1]}${pilot ? 'p' : ''}.png` })
  console.log(j, 'cpu ms/step', ms.toFixed(2), await page.evaluate(() => JSON.stringify({ calls: window.__game.perf.calls, tris: window.__game.perf.tris, foes: window.__game.G.foes.length, p: window.__game.G.ship.p.toArray().map(Math.round), prog: window.__game.G.mission?.progress, bolts: window.__game.G.bolts.length })))
}
console.log([...new Set(errors)].join('\n')); await browser.close()
