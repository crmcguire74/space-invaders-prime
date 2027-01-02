// 🐣 A beginner: presses Find when the enemy is not ahead, holds the trigger, and never touches the stick.
// node tools/playtest/novice.mjs tier:stage ...   Says how long it takes, and how long an enemy was out of view
import { open, jump } from './browser.mjs'
const NOVICE = "const g=window.__game.game,s=g.snapshot(G.ship.p.clone().set(0,0,0)).guide,n=(G._n=(G._n??0)+1);return{...IDLE,device:'xr',fire:true,target:!!(s&&s.at&&s.side!=='ahead'&&!G.ship.seek&&n%40===0),missile:G.lock>=1&&n%90===0,emp:G.vit.shield<20&&n%200===0}"
const { browser, page, errors } = await open({ w: 640, h: 360, init: "localStorage.setItem('sip-save-1', JSON.stringify({ v: 2, scenes: false }))" })
for (const j of process.argv.slice(2)) {
  const [t, s] = j.split(':').map(Number); await jump(page, t, s)
  console.log(j, JSON.stringify(await page.evaluate(([p, s0]) => new Promise(done => {
    const g = window.__game, G = g.G; window.__pilot = new Function('G', 'IDLE', p); G.god = false; G.xr = false; let n = 0, lost = 0, run = 0, worst = 0, low = 100
    const go = () => { const t = performance.now(); while (performance.now() - t < 120) { g.step(1 / 60); n++; const q = n % 6 ? null : g.game.snapshot(G.ship.p.clone().set(0, 0, 0)).guide; if (q?.at) { if (q.side !== 'ahead') { lost += .1; run += .1; worst = Math.max(worst, run) } else run = 0 } low = Math.min(low, G.vit.hull); if (g.mode !== 'play' || G.stageIdx !== s0 || n > 200 * 60) return done({ end: g.mode === 'dead' ? 'DIED' : n > 200 * 60 ? 'TIMEOUT' : 'won', secs: Math.round(n / 60), kills: G.score.kills, lowHull: Math.round(low), outOfView: Math.round(lost), longestSearch: +worst.toFixed(1), at: G.mission?.progress }) } setTimeout(go, 0) }; go()
  }), [NOVICE, s])))
}
console.log([...new Set(errors)].join('\n')); await browser.close()
