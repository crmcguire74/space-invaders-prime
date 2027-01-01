// 🏁 Entry point: boots the engine, then moves between title, briefing, flight and results
import '@fontsource/oxanium/400.css'
import '@fontsource/oxanium/600.css'
import '@fontsource/oxanium/700.css'
import '@fontsource/oxanium/800.css'
import * as THREE from 'three'
import { createAssets } from './engine/assets.js'
import { createStage } from './engine/stage.js'
import { createFx } from './engine/fx.js'
import { createAudio } from './engine/audio.js'
import { createInput, IDLE } from './engine/input.js'
import { createXR } from './engine/xr.js'
import { createHud } from './ui/hud.js'
import { createMenu } from './ui/menu.js'
import { createGame } from './game/game.js'
import { TIERS, PROLOGUE, CODA } from './data/tiers.js'
import { DIFFICULTY } from './data/fleet.js'
import { clockText, unlock, record, rank } from './core/rules.js'
import { V } from './core/math.js'

const speaker = w => ({ ECHO: 'ECHO', 'THE PRIME': 'The Prime', VOSS: 'Voss', MARROW: 'Marrow' })[w]
const $ = s => document.querySelector(s), ua = navigator.userAgent, touchy = matchMedia('(pointer: coarse)').matches
const lite = /Android|iPhone|iPad|Quest|OculusBrowser|Pico/i.test(ua) || (touchy && innerWidth < 1100)

// 💾 Saved progress and settings are replaced, never edited in place
const KEY = 'sip-save-1', FRESH = Object.freeze({ unlocked: 0, best: {}, difficulty: 'pilot', music: .55, sfx: .8, voice: true, invert: false, view: 'cockpit', quality: 'high', comfort: true, seen: false })
const readSave = () => { try { return Object.freeze({ ...FRESH, ...JSON.parse(localStorage.getItem(KEY)) }) } catch { return FRESH } }
let save = readSave(); const store = next => { save = Object.freeze({ ...save, ...next }); try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* private mode: progress lasts for this visit */ } applySettings() }

const stage = createStage($('#view'), { lite }), assets = createAssets({ lite, anisotropy: Math.min(8, stage.renderer.capabilities.getMaxAnisotropy()) }), fx = createFx(stage.scene, { lite }), audio = createAudio(), input = createInput($('#view'), $('#touch'))
const menu = createMenu($('#menu'), id => { audio.init(); audio.play(id.startsWith('set-') ? 'ui' : 'ok'); act(id) })
let game, hud, xr, vrOk = false, mode = 'boot', pending = null, comT = 0
const fade = on => { $('#fade').style.opacity = on ? 1 : 0 }, nap = ms => new Promise(r => setTimeout(r, ms))
const applySettings = () => { audio.set({ music: save.music, sfx: save.sfx, voice: save.voice }); input.opts.invert = save.invert; if (game) { game.G.comfort = save.comfort } stage.quality.set(save.quality) }

// 📋 Screens
const CONTROLS = touchy ? null : [['Mouse', 'steer'], ['Left click', 'laser'], ['Right click or F', 'missile'], ['E', 'EMP pulse'], ['W and S', 'throttle'], ['A and D', 'roll'], ['Shift', 'boost'], ['C', 'cockpit or chase view'], ['T', 'next target'], ['Esc', 'pause']]
const vrItem = () => (vrOk && !xr?.session ? [{ id: 'vr', label: 'Enter VR', flatOnly: true }] : [])
const SCREENS = {
  title: () => ({ logo: true, body: ['Forty-seven minutes until the Crown Gate opens over Haven. One ship in the air.'], items: [...(save.unlocked > 0 ? [{ id: 'resume', label: 'Continue', note: TIERS[Math.min(save.unlocked, 6)].name }, { id: 'new', label: 'New game' }] : [{ id: 'new', label: 'Launch' }]), ...vrItem(), { id: 'plan', label: 'Flight plan' }, { id: 'settings', label: 'Settings' }], keys: CONTROLS }),
  prologue: () => ({ kicker: 'Haven Fleet, emergency channel', title: 'Commander Voss', body: PROLOGUE.map(l => l.text), items: [{ id: 'go-0', label: 'Get to the ship' }] }),
  plan: () => ({ kicker: 'Flight plan', title: 'Seven tiers, one countdown', plan: TIERS.map((t, i) => ({ id: 'go-' + i, label: t.name, time: 'T-' + clockText(t.clock).slice(0, 2), note: save.best[t.id] ? `Best ${save.best[t.id].toLocaleString('en-US')}` : i > save.unlocked ? 'Locked' : t.place, locked: i > save.unlocked })), items: [{ id: 'title', label: 'Back' }], flat: true }),
  settings: () => ({ title: 'Settings', flat: true, items: [{ id: 'set-difficulty', label: 'Difficulty', note: DIFFICULTY[save.difficulty].label }, { id: 'set-music', label: 'Music', note: pct(save.music) }, { id: 'set-sfx', label: 'Effects', note: pct(save.sfx) }, { id: 'set-voice', label: 'Radio voices', note: save.voice ? 'On' : 'Off' }, { id: 'set-invert', label: 'Pitch', note: save.invert ? 'Flight stick: pull back to climb' : 'Point where you want to go' }, { id: 'set-view', label: 'Starting view', note: save.view === 'chase' ? 'Chase' : 'Cockpit' }, { id: 'set-quality', label: 'Graphics', note: save.quality === 'low' ? 'Fast' : 'High' }, { id: 'set-comfort', label: 'VR comfort turning', note: save.comfort ? 'On' : 'Off' }, { id: 'back', label: 'Done' }] }),
  briefing: i => { const t = TIERS[i]; return { kicker: `Tier ${i + 1} of 7, T-${clockText(t.clock)}`, title: t.name, body: [t.brief], items: [{ id: 'fly', label: 'Launch' }, { id: 'title', label: 'Title screen' }] } },
  loading: i => ({ kicker: TIERS[i] ? `Tier ${i + 1} of 7` : 'Loading', title: TIERS[i]?.name ?? 'Stand by', body: ['Bringing the system online.'], loading: .15 }),
  pause: () => ({ title: 'Paused', body: [game.G.objective ?? ''], items: [{ id: 'unpause', label: 'Resume' }, { id: 'retry', label: 'Restart this section' }, { id: 'settings', label: 'Settings' }, ...(xr?.session ? [{ id: 'recenter', label: 'Recentre view' }, { id: 'leavevr', label: 'Leave VR' }] : vrItem()), { id: 'title', label: 'Quit to title' }], keys: CONTROLS }),
  dead: why => ({ kicker: TIERS[game.G.tier].name, title: why, body: [`You restart from: ${game.G.objective}.`], stats: stats(), items: [{ id: 'retry', label: 'Try again' }, { id: 'title', label: 'Title screen' }] }),
  clear: i => ({ kicker: `Tier ${i + 1} of 7 complete`, title: `${TIERS[i].name} cleared`, body: TIERS[i].outro.map(l => `${speaker(l.who)}: ${l.text}`), stats: [['Rank', rank(game.G.score)], ...stats()], items: [{ id: 'next', label: i < 6 ? `Next: ${TIERS[i + 1].name}` : 'Go home' }] }),
  ending: () => ({ kicker: 'T-00:00', title: 'Haven dawn', body: CODA, stats: stats(), items: [{ id: 'title', label: 'Title screen' }] }),
}
const pct = v => (v === 0 ? 'Off' : Math.round(v * 100) + '%'), stats = () => { const s = game.G.score; return [['Score', s.points.toLocaleString('en-US')], ['Kills', s.kills], ['Accuracy', (s.shots ? Math.min(100, Math.round(s.hits / s.shots * 100)) : 0) + '%']] }
let back = 'title', shown = null
const show = (name, arg) => { shown = [name, arg]; menu.show(SCREENS[name](arg)); menu.vr(!!xr?.session); hud?.show(false); document.body.classList.remove('playing'); $('#touch').hidden = true; if (!touchy) menu.buttons()[0]?.focus({ preventScroll: true }) }
const hide = () => { shown = null; menu.show(null); menu.vr(!!xr?.session); hud.show(true); document.body.classList.add('playing'); $('#touch').hidden = !touchy || !!xr?.session }

// 🔀 Flow
const toTitle = async () => { mode = 'busy'; audio.hush(); audio.engine(0); fade(true); await nap(450); const t = TIERS[0]; await game.loadSet(t.env, 'station', ['station', 'peregrine'], [-60, 10, 260]); game.G.active = false; game.G.parked = true; game.G.view = 'free'; game.G.score = { ...game.G.score, points: 0, kills: 0, shots: 0, hits: 0 }; audio.setSong({ root: 45, bpm: 96, mood: 0 }); mode = 'title'; show('title'); fade(false) }
const toBriefing = async i => { mode = 'busy'; audio.hush(); fade(true); show('loading', i); await nap(350); await game.load(i); menu.progress(1); game.G.parked = true; game.G.view = 'free'; game.rearm(); audio.setSong({ ...TIERS[i].music, bpm: 100 }); mode = 'briefing'; pending = i; show('briefing', i); fade(false) }
const takeOff = (stageIdx = 0) => { game.G.parked = false; game.G.view = xr?.session ? 'cockpit' : save.view; input.flush(); hide(); mode = 'play'; game.begin(stageIdx, { fresh: true }) }
const pause = () => { if (mode !== 'play' || !game.G.active) return; mode = 'pause'; back = 'pause'; audio.engine(0); audio.hush(); show('pause') }
const toEnding = async () => { mode = 'busy'; fade(true); await nap(600); await game.loadSet({ pano: 'haven_dawn', sun: { dir: [.1, .12, -1], color: '#ffd9a8', power: 3.6 }, ambient: ['#ffcfa0', '#2a3c60', .9], planets: [] }, 'sky', ['peregrine'], [0, 0, 0]); game.G.parked = true; game.G.view = 'free'; audio.setSong({ root: 48, bpm: 84, mood: 0 }); mode = 'ending'; show('ending'); fade(false) }
const cycle = (v, list) => list[(list.indexOf(v) + 1) % list.length]
const SETTERS = { difficulty: () => ({ difficulty: cycle(save.difficulty, ['cadet', 'pilot', 'ace']) }), music: () => ({ music: cycle(save.music, [0, .25, .55, .8, 1]) }), sfx: () => ({ sfx: cycle(save.sfx, [0, .4, .8, 1]) }), voice: () => ({ voice: !save.voice }), invert: () => ({ invert: !save.invert }), view: () => ({ view: cycle(save.view, ['cockpit', 'chase']) }), quality: () => ({ quality: cycle(save.quality, ['high', 'low']) }), comfort: () => ({ comfort: !save.comfort }) }
const act = async id => {
  if (mode === 'busy') return
  if (id.startsWith('set-')) { store(SETTERS[id.slice(4)]()); if (game.G.diff) game.G.diff = DIFFICULTY[save.difficulty]; return show('settings') }
  if (id.startsWith('go-')) { game.newRun(save.difficulty); return toBriefing(+id.slice(3)) }
  return ({
    new: () => show('prologue'), resume: () => { game.newRun(save.difficulty); return toBriefing(Math.min(save.unlocked, 6)) }, plan: () => show('plan'), settings: () => { back = mode === 'pause' ? 'pause' : 'title'; show('settings') }, back: () => show(back), title: () => (mode === 'title' ? show('title') : toTitle()),
    fly: () => takeOff(0), unpause: () => { mode = 'play'; input.flush(); hide() }, next: () => (pending < 6 ? toBriefing(pending + 1) : toEnding()),
    retry: async () => { const i = game.G.tier, s = game.G.stageIdx; mode = 'busy'; fade(true); await nap(350); await game.load(i); game.rearm(); takeOff(s); fade(false) },
    vr: () => xr.start().catch(e => { console.error('VR could not start', e); menu.show({ title: 'VR could not start', body: [String(e.message ?? e)], items: [{ id: 'back', label: 'Back' }] }) }), leavevr: () => xr.stop(), recenter: () => xr.recenter(),
  })[id]?.()
}
addEventListener('keydown', e => { if (mode === 'pause' && e.code === 'Escape' && !e.repeat) { e.stopImmediatePropagation(); shown?.[0] === 'settings' ? show('pause') : act('unpause') } }, true)
document.addEventListener('visibilitychange', () => document.hidden && pause()); addEventListener('blur', () => !window.__test && pause())
addEventListener('pointerdown', () => audio.init(), { once: true }); addEventListener('keydown', () => audio.init(), { once: true })

// 🎥 Slow orbit behind the menus. The ship sits right of the text
const orbit = t => {
  const c = stage.camera; if (game.G.view !== 'free' || xr?.session) return
  const a = mode === 'ending' ? .25 + Math.sin(t * .05) * .25 : 1 + Math.sin(t * .06) * .22, wide = c.aspect > 1.1, r = wide ? 27 : 40; c.position.set(Math.sin(a) * r, 7.5 + Math.sin(t * .11) * 2, Math.cos(a) * r); c.up.set(0, 1, 0)
  const look = V(0, 0, 0), side = V().crossVectors(V(0, 1, 0), c.position).normalize(); look.addScaledVector(side, wide ? -12 : 0).add(V(0, wide ? 0 : -9, 0)); c.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(c.position, look, c.up)); if (c.fov !== 52) { c.fov = 52; c.updateProjectionMatrix() }
}

// 🔁 Frame loop. setAnimationLoop also drives the headset
const clock = { last: 0, t: 0 }, perf = { ms: 16, calls: 0, tris: 0 }
const step = (dt, frame) => {
  clock.t += dt; const session = xr?.session; game.G.xr = !!session; xr.tick(frame)
  const inp = mode === 'boot' ? IDLE : window.__pilot?.(game.G, IDLE) ?? input.read(session); if (inp.recenter) xr.recenter()
  if (inp.pause) mode === 'play' ? pause() : mode === 'pause' && act('unpause')
  const run = mode !== 'pause' && mode !== 'busy' && mode !== 'boot'
  if (run) game.update(dt, mode === 'play' ? inp : IDLE)
  audio.tickMusic(); orbit(clock.t); xr.point(menu, !!session && !!menu.model)
  if (run && game.G.world) { const eye = session ? stage.camera.position : V(); hud.update(dt, game.snapshot(eye), inp, { eye, aspect: session ? 1.78 : stage.camera.aspect, xr: !!session, every: session ? 1 / 16 : 1 / 30 }) }
  $('#hurt').style.opacity = session ? 0 : game.G.hurtT * .8
  stage.renderer.info.reset(); stage.render(); perf.calls = stage.renderer.info.render.calls; perf.tris = stage.renderer.info.render.triangles
}
let calm = 0 // seconds since the last resolution change
const loop = (now, frame) => { const raw = (now - clock.last) / 1000; clock.last = now; perf.ms = perf.ms * .95 + Math.min(200, raw * 1000) * .05; calm = mode === 'play' && !window.__manual && document.hasFocus() ? calm + raw : 0; if (calm > 2.5) calm = stage.adapt(perf.ms) ? 0 : 2; if (!window.__manual) step(Math.min(.05, Math.max(.001, raw)), frame) }

// 🔌 Boot
const boot = async () => {
  menu.show({ logo: true, body: ['Powering up the Peregrine.'], loading: .1 }); fade(false)
  await Promise.all([assets.initMaterials(), document.fonts.load('600 20px Oxanium'), document.fonts.load('700 20px Oxanium'), document.fonts.load('400 20px Oxanium'), document.fonts.load('800 20px Oxanium')]); menu.progress(.4)
  await assets.load(['peregrine', 'cockpit', 'missile']); menu.progress(.7); hud = createHud(assets)
  game = createGame({ stage, assets, fx, audio, hud, on: {
    comms: l => { const c = $('#comms'); c.classList.toggle('on', !!l); if (l) { c.replaceChildren(Object.assign(document.createElement('b'), { textContent: speaker(l.who) }), l.text); c.firstChild.style.color = l.color } },
    buzz: (k, ms, hand) => { if (xr?.session) return xr.buzz(k, ms, hand); if (input.device() === 'pad') [...(navigator.getGamepads?.() ?? [])].find(Boolean)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k * .7, weakMagnitude: k }).catch(() => {}) },
    dead: why => { mode = 'dead'; setTimeout(() => { if (mode === 'dead') { game.G.view = 'cockpit'; show('dead', why) } }, 1500) },
    clear: i => { pending = i; mode = 'clear'; store({ ...unlock(save, Math.min(6, i + 1)), ...record(save, TIERS[i].id, game.G.score.points), unlocked: Math.max(save.unlocked, Math.min(6, i + 1)) }); game.G.parked = false; audio.engine(0); show('clear', i) },
    view: v => store({ view: v }) } })
  game.G.rig.add(menu.panel)
  xr = createXR({ renderer: stage.renderer, rig: game.G.rig, onStart: () => { audio.init(); if (mode === 'play') game.G.view = 'cockpit'; stage.camera.position.set(0, 0, 0); stage.camera.quaternion.identity(); shown ? show(...shown) : hide() }, onEnd: () => { stage.resize(); stage.camera.position.set(0, 0, 0); stage.camera.quaternion.identity(); if (mode === 'play') pause(); else shown && show(...shown) }, onBlur: pause })
  stage.renderer.info.autoReset = false; applySettings(); game.newRun(save.difficulty); vrOk = await xr.supported(); menu.progress(.85)
  stage.renderer.setAnimationLoop(loop); await toTitle()
}
window.__game = { get G() { return game.G }, get mode() { return mode }, act: id => act(id), play: (i, v) => { takeOff(i); game.G.view = v ?? game.G.view }, stage, perf, step, get game() { return game }, get xr() { return xr }, menu, get hud() { return hud }, fx, audio }
boot().catch(e => { console.error(e); menu.show({ title: 'The game could not start', body: [String(e.message ?? e), 'It needs a browser with WebGL 2. Try the latest Chrome, Edge, Firefox or Safari.'] }) })
