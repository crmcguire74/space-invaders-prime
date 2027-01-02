// 🎬 Stills from the story scenes: node tools/playtest/scenes.mjs OUT title:0:4 pro:2:3 in4:0:3 out4:1:2 end:0:3   (scene:shot:seconds)
import { chromium } from 'playwright-core'
const [out, ...jobs] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } })
p.on('pageerror', e => console.log('❌', e.message)); p.on('console', m => m.type() === 'error' && console.log('❌', m.text().slice(0, 300)))
await p.addInitScript(() => { window.__test = true }); await p.goto('http://localhost:5189/'); await p.waitForFunction(() => window.__booted && window.__game?.mode === 'title', null, { timeout: 60000 }); await p.evaluate(() => { window.__manual = true; document.querySelector('#menu').style.visibility = 'hidden' })
let at = null
for (const j of jobs) {
  const [name, shot, t] = j.split(':'), tier = name === 'title' || name === 'pro' ? 0 : name === 'end' ? 99 : +name.slice(name.startsWith('in') ? 2 : 3)
  if (at !== tier) { await p.evaluate(async i => { const g = __game, s = g.scenes; g.cine.stop(); if (i === 99) { await g.game.loadSet({ pano: 'haven_dawn', sun: { dir: [.1, .12, -1], color: '#ffd9a8', power: 3.6 }, ambient: ['#ffcfa0', '#2a3c60', .9], planets: [] }, 'sky', s.SETS.homecoming, [0, 0, 0]) } else { await g.game.load(i); await g.assets.load([...s.modelsFor(i), ...(i ? [] : [...s.REEL_MODELS, ...s.SETS.prologue])]) } }, tier); at = tier }
  const r = await p.evaluate(([n, shot, t]) => { const g = __game, s = g.scenes, i = parseInt(n.replace(/\D/g, '')), list = n === 'title' ? s.reel() : n === 'pro' ? s.prologue() : n === 'end' ? s.homecoming() : n.startsWith('in') ? s.arrival(i) : s.outro(i); g.cine.play(list, { loop: n === 'title' }); g.cine.run.i = shot; g.cine.seek(shot, 0); for (let k = 0; k < t * 30; k++) g.step(1 / 30); return { T: +g.cine.run?.now.T.toFixed(1), calls: g.perf.calls, tris: g.perf.tris } }, [name, +shot, +t])
  if (process.env.EVAL) console.log(await p.evaluate(process.env.EVAL)); await p.screenshot({ path: `${out}/${name}_${shot}_${t}.png` }); console.log(j, JSON.stringify(r))
}
await b.close()
