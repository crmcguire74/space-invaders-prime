// 🏆 Bot runs: node tools/playtest/play.mjs tier:stage ... Reports time, damage taken and outcome of each stage
import { open, jump } from './browser.mjs'
import { PILOT } from './pilot.mjs'
const { browser, page, errors } = await open({ w: 640, h: 360, init: "localStorage.setItem('sip-save-1', JSON.stringify({ v: 2, scenes: false }))" }), max = +(process.env.MAX ?? 150), shot = process.env.SHOT
for (const j of process.argv.slice(2)) {
  const [t, s] = j.split(':').map(Number); await jump(page, t, s)
  const r = await page.evaluate(([p, max, s0, t0]) => new Promise(done => {
    const g = window.__game, G = g.G; window.__pilot = new Function('G', 'IDLE', p); G.god = false; const src = {}, hp0 = G.hurtPlayer; if (!G._w) { G._w = hp0; G.hurtPlayer = (d, f, o) => { const k = d.toFixed(0); const b = G.vit.shield + G.vit.hull; hp0(d, f, o); const e = b - G.vit.shield - G.vit.hull; if (e) window.__src[k] = (window.__src[k] ?? 0) + Math.round(e) } } window.__src = {}; let n = 0, lost = 0, prev = G.vit.shield + G.vit.hull, low = 100, log = [], last = ''; const real = g.stage.render
    const go = () => { const t = performance.now(); while (performance.now() - t < 120) { g.step(1 / 60); n++; const v = G.vit.shield + G.vit.hull; lost += Math.max(0, prev - v); prev = v; low = Math.min(low, G.vit.hull); const pr = G.mission?.progress; if (pr !== last && !/CORE/.test(pr)) { last = pr; log.push((n / 60).toFixed(0) + 's ' + pr) } if (g.mode !== 'play' || G.stageIdx !== s0 || n > max * 60) return done({ stage: t0 + ':' + s0, end: g.mode === 'play' && G.stageIdx === s0 ? 'TIMEOUT' : g.mode === 'dead' ? 'DIED' : 'ok', secs: +(n / 60).toFixed(1), lost: Math.round(lost), lowHull: Math.round(low), score: G.score.points, kills: G.score.kills, pos: G.ship.p.toArray().map(Math.round), src: window.__src, boss: G.mission?.boss && Math.round(G.mission.boss.hp), log: log.slice(-7) }) } setTimeout(go, 0) }; go()
  }), [PILOT, max, s, t]); console.log(JSON.stringify(r))
}
console.log([...new Set(errors)].join('\n')); await browser.close()
