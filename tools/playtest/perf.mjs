// ⏱ Real-time frame rate in each tier at 1920x1080 with the bot flying
import { open } from './browser.mjs'
import { PILOT } from './pilot.mjs'
const { browser, page, errors } = await open({ w: 1920, h: 1080 })
for (const [t, s] of (process.argv[2] ?? '0:0 1:0 1:1 2:0 3:0 4:1 5:0 6:0 6:1').split(' ').map(x => x.split(':').map(Number))) console.log(`${t}:${s}`, await page.evaluate(async ([t, s, p]) => { const g = window.__game; window.__manual = true; g.game.newRun('pilot'); await g.game.load(t); g.play(s, 'cockpit'); window.__manual = false; g.G.god = true; window.__pilot = new Function('G', 'IDLE', p); await new Promise(r => setTimeout(r, 1200)); const f = [], js = []; let last = performance.now(); const e = last + 4000; await new Promise(r => { const k = n => { f.push(n - last); last = n; n < e ? requestAnimationFrame(k) : r() }; requestAnimationFrame(k) }); f.shift(); f.sort((a, b) => a - b); return `fps ${(1000 / (f.reduce((a, b) => a + b, 0) / f.length)).toFixed(0)}  median ${f[f.length >> 1].toFixed(1)}ms  p99 ${f[Math.floor(f.length * .99)].toFixed(1)}ms  calls ${g.perf.calls}` }, [t, s, PILOT]))
console.log([...new Set(errors)].join('\n')); await browser.close()
