// 🧪 Opens the game in a real Chrome with GPU rendering, for screenshots and bot runs
import { chromium } from 'playwright-core'
export const URL_ = process.env.GAME_URL ?? 'http://localhost:5189/'
export const open = async ({ w = 1440, h = 810, init, ctx = {} } = {}) => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, ...ctx })).newPage(), errors = []
  page.on('console', m => ['error', 'warning'].includes(m.type()) && errors.push(m.text().slice(0, 400))); page.on('pageerror', e => errors.push('💥 ' + (e.stack ?? e.message).slice(0, 700)))
  await page.addInitScript(() => { window.__test = true }); if (init) await page.addInitScript(init)
  await page.goto(URL_); await page.waitForFunction(() => window.__booted && window.__game?.mode === 'title', null, { timeout: 45000 }).catch(() => errors.push('💥 never reached the title'))
  return { browser, page, errors }
}
// Jump to a tier and stage, then freeze the clock so steps are exact
export const jump = async (page, tier, stage = 0, view = 'cockpit') => { await page.evaluate(async ([t, s, v]) => { const g = window.__game; window.__manual = true; g.game.newRun('pilot'); await g.game.load(t); g.play(s, v) }, [tier, stage, view]) }
export const run = (page, secs, pilot) => page.evaluate(([n, p]) => { if (p) window.__pilot = new Function('G', 'IDLE', p); const t = performance.now(); for (let i = 0; i < n; i++) window.__game.step(1 / 60); return (performance.now() - t) / n }, [Math.round(secs * 60), pilot])
