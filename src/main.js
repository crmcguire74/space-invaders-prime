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
import { createCine } from './game/cine.js'
import { reel, prologue, arrival, outro, homecoming, modelsFor, SETS, REEL_MODELS } from './game/scenes.js'
import { TIERS, PROLOGUE, CODA } from './data/tiers.js'
import { linesFor, ALWAYS } from './data/script.js'
import { HOMECOMING } from './data/barks.js'
import { offers, backfill, fitted, REFITS } from './data/refits.js'
import { DIFFICULTY } from './data/fleet.js'
import { clockText, unlock, record, rank } from './core/rules.js'
import { V } from './core/math.js'

const speaker = w => ({ ECHO: 'ECHO', 'THE PRIME': 'The Prime', VOSS: 'Voss', MARROW: 'Marrow' })[w]
const $ = s => document.querySelector(s), ua = navigator.userAgent, touchy = matchMedia('(pointer: coarse)').matches
const lite = /Android|iPhone|iPad|Quest|OculusBrowser|Pico/i.test(ua) || (touchy && innerWidth < 1100)

// 💾 Saved progress and settings are replaced, never edited in place
const KEY = 'sip-save-1', FRESH = Object.freeze({ unlocked: 0, best: {}, difficulty: 'pilot', music: .55, sfx: .8, voice: true, invert: false, view: 'cockpit', quality: 'high', seat: 'normal', comfort: true, hints: true, trained: false, refits: {}, scenes: true, v: 2 })
// 🧳 Saves from the seven-tier game keep their place now that there are ten
const MOVED = [0, 1, 3, 4, 6, 7, 9], moved = s => (!s || s.v ? s : { ...s, v: 2, unlocked: MOVED[s.unlocked] ?? 0, refits: Object.fromEntries(Object.entries(s.refits ?? {}).map(([k, v]) => [MOVED[k], v])) })
const readSave = () => { try { return Object.freeze({ ...FRESH, ...moved(JSON.parse(localStorage.getItem(KEY))) }) } catch { return FRESH } }
let save = readSave(); const store = next => { save = Object.freeze({ ...save, ...next }); try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* private mode: progress lasts for this visit */ } applySettings() }

const stage = createStage($('#view'), { lite }), assets = createAssets({ lite, anisotropy: Math.min(8, stage.renderer.capabilities.getMaxAnisotropy()) }), fx = createFx(stage.scene, { lite }), audio = createAudio(), input = createInput($('#view'), $('#touch'))
const menu = createMenu($('#menu'), id => { audio.init(); audio.play(id.startsWith('set-') ? 'ui' : 'ok'); act(id) })
const LAST = TIERS.length - 1
let game, hud, xr, cine, vrOk = false, mode = 'boot', pending = null, comT = 0
const fade = on => { $('#fade').style.opacity = on ? 1 : 0 }, nap = ms => new Promise(r => setTimeout(r, ms))
const SEATS = { snug: .5, normal: .58, roomy: .7 }, seat = () => hud?.headset(!!xr?.session, SEATS[save.seat])
const applySettings = () => { seat(); audio.set({ music: save.music, sfx: save.sfx, voice: save.voice }); input.opts.invert = save.invert; if (game) { game.G.comfort = save.comfort } stage.quality.set(save.quality) }

// 📋 Screens
const CONTROLS = touchy ? [['Left stick', 'steer'], ['Fire', 'lasers'], ['Missile', 'homing missile, aim first'], ['EMP', 'clears enemy shots'], ['Boost', 'go faster'], ['Find', 'turn to an enemy'], ['View', 'first or third person'], ['Power', 'engines, guns, shields or even']]
  : [['Move the mouse', 'steer. Let go to fly straight'], ['T', 'find: turn to an enemy'], ['Left click', 'lasers'], ['Right click or F', 'missile'], ['E', 'EMP, clears enemy shots'], ['Shift', 'boost'], ['W and S', 'speed up, slow down'], ['A and D', 'roll'], ['C', 'first or third person'], ['1, 2, 3', 'power to engines, guns, shields'], ['4', 'even power'], ['H', 'show or hide key hints'], ['Esc', 'pause']]
const VR_CONTROLS = [['Right thumbstick', 'steer'], ['B', 'find: turn to an enemy'], ['Right trigger', 'lasers'], ['Left trigger', 'missile'], ['A', 'EMP'], ['Either grip', 'boost'], ['Left thumbstick', 'speed and roll'], ['Y', 'shift power'], ['X', 'pause']]
// 🎨 The same three colours everywhere
const LEGEND = [['Red', 'enemy, shoot it'], ['Gold', 'your goal'], ['Big arrow', 'turn this way'], ['Small ring', 'aim here to hit']]
const VIEWS = [['cockpit', 'First person', 'Inside the cockpit'], ['chase', 'Third person', 'Behind the ship']], viewName = v => VIEWS.find(([k]) => k === v)?.[1] ?? 'First person'
const viewChoice = () => (xr?.session ? null : { label: 'How do you want to fly?', options: VIEWS.map(([k, label, note]) => ({ id: 'view-' + k, label, note, on: save.view === k })) })
// 🔧 One upgrade per finished tier
const refitChoice = i => (i >= LAST ? null : { label: 'Upgrade the Peregrine: pick one', options: offers(save.refits, i).map(r => ({ id: 'fit-' + r.id, label: r.label, note: r.note, on: save.refits[i] === r.id })) })
const fittedText = i => { const ids = fitted(save.refits, i); return ids.length ? [`Fitted: ${REFITS.filter(r => ids.includes(r.id)).map(r => r.label.toLowerCase()).join(', ')}.`] : [] }
const goalsOf = i => TIERS[i].stages.filter(s => s.type !== 'training').map(s => [s.objective, s.tip])
const keysNow = () => [...LEGEND, ...(xr?.session ? VR_CONTROLS : CONTROLS)]
const vrItem = () => (vrOk && !xr?.session ? [{ id: 'vr', label: 'Enter VR', flatOnly: true }] : [])
const SCREENS = {
  title: () => ({ logo: true, body: ['Forty-seven minutes until the Crown Gate opens over Haven. One ship in the air.'], items: [...(save.unlocked > 0 ? [{ id: 'resume', label: 'Continue', note: TIERS[Math.min(save.unlocked, LAST)].name }, { id: 'new', label: 'New game' }] : [{ id: 'new', label: 'Launch' }]), ...vrItem(), { id: 'plan', label: 'Flight plan' }, { id: 'settings', label: 'Settings' }] }),
  plan: () => ({ kicker: 'Flight plan', title: 'Ten tiers, one countdown', plan: TIERS.map((t, i) => ({ id: 'go-' + i, label: t.name, time: 'T-' + clockText(t.clock).slice(0, 2), note: save.best[t.id] ? `Best ${save.best[t.id].toLocaleString('en-US')}` : i > save.unlocked ? 'Locked' : t.place, locked: i > save.unlocked })), items: [{ id: 'title', label: 'Back' }], flat: true }),
  settings: () => ({ title: 'Settings', flat: true, items: [{ id: 'set-difficulty', label: 'Difficulty', note: DIFFICULTY[save.difficulty].label }, { id: 'set-music', label: 'Music', note: pct(save.music) }, { id: 'set-sfx', label: 'Effects', note: pct(save.sfx) }, { id: 'set-voice', label: 'Radio voices', note: save.voice ? 'On' : 'Off' }, { id: 'set-invert', label: 'Pitch', note: save.invert ? 'Flight stick: pull back to climb' : 'Point where you want to go' }, { id: 'set-view', label: 'View', note: viewName(save.view) }, { id: 'set-hints', label: 'Key hints in flight', note: save.hints ? 'On' : 'Off' }, { id: 'set-scenes', label: 'Story scenes', note: save.scenes ? 'On' : 'Off' }, { id: 'set-trained', label: 'Flight training', note: save.trained ? 'Skip it' : 'Play it before tier 1' }, { id: 'set-quality', label: 'Graphics', note: save.quality === 'low' ? 'Fast' : 'High' }, { id: 'set-seat', label: 'VR cockpit size', note: { snug: 'Snug', normal: 'True to life', roomy: 'Roomy' }[save.seat] }, { id: 'set-comfort', label: 'VR comfort turning', note: save.comfort ? 'On' : 'Off' }, { id: 'back', label: 'Done' }] }),
  briefing: i => { const t = TIERS[i]; return { kicker: `Tier ${i + 1} of ${TIERS.length}, T-${clockText(t.clock)}`, title: t.name, body: [t.brief, ...fittedText(i)], goals: goalsOf(i), choice: viewChoice(), items: [{ id: 'fly', label: 'Launch', note: i === 0 && !save.trained ? 'Starts with a one-minute flight training' : '' }, ...(i === 0 ? [save.trained ? { id: 'train', label: 'Flight training' } : { id: 'straight', label: 'Skip training' }] : []), { id: 'title', label: 'Title screen' }], keys: keysNow() } },
  loading: i => ({ kicker: TIERS[i] ? `Tier ${i + 1} of ${TIERS.length}` : 'Loading', title: TIERS[i]?.name ?? 'Stand by', body: ['Bringing the system online.'], loading: .15 }),
  pause: () => ({ title: 'Paused', body: [`${game.G.objective}. ${game.G.tip}`], choice: viewChoice(), items: [{ id: 'unpause', label: 'Resume' }, ...(game.G.mission?.skip ? [{ id: 'skip', label: 'Skip training' }] : []), { id: 'retry', label: 'Restart this section' }, { id: 'settings', label: 'Settings' }, ...(xr?.session ? [{ id: 'recenter', label: 'Recentre view' }, { id: 'leavevr', label: 'Leave VR' }] : vrItem()), { id: 'title', label: 'Quit to title' }], keys: keysNow() }),
  dead: why => ({ kicker: TIERS[game.G.tier].name, title: why, body: [`You restart from: ${game.G.objective}.`], stats: stats(), items: [{ id: 'retry', label: 'Try again' }, { id: 'title', label: 'Title screen' }] }),
  clear: i => ({ kicker: `Tier ${i + 1} of ${TIERS.length} complete`, title: `${TIERS[i].name} cleared`, body: TIERS[i].outro.map(l => `${speaker(l.who)}: ${l.text}`), stats: [['Rank', rank(game.G.score)], ...stats()], choice: refitChoice(i), items: [{ id: 'next', label: i < LAST ? `Next: ${TIERS[i + 1].name}` : 'Go home' }] }),
  ending: () => ({ kicker: 'T-00:00', title: 'Haven dawn', body: CODA, stats: stats(), items: [{ id: 'title', label: 'Title screen' }] }),
}
const pct = v => (v === 0 ? 'Off' : Math.round(v * 100) + '%'), stats = () => { const s = game.G.score; return [['Score', s.points.toLocaleString('en-US')], ['Kills', s.kills], ['Accuracy', (s.shots ? Math.min(100, Math.round(s.hits / s.shots * 100)) : 0) + '%']] }
let back = 'title', shown = null
const show = (name, arg) => { release(); telling++; shown = [name, arg]; menu.show(SCREENS[name](arg)); menu.vr(!!xr?.session); hud?.show(false); document.body.classList.remove('playing'); $('#touch').hidden = true; $('#hints').hidden = true; coach(null); if (!touchy) ($('#menu .items .main') ?? menu.buttons()[0])?.focus({ preventScroll: true }) }
// 🖱 The pointer is held while flying, so it cannot run off the screen. Browsers that refuse still steer by movement
const grab = () => { if (!touchy && !xr?.session && !document.pointerLockElement) try { $('#view').requestPointerLock?.()?.catch?.(() => {}) } catch { /* steering works without it */ } }, release = () => document.pointerLockElement && document.exitPointerLock()
const hide = () => { grab(); telling++; shown = null; menu.show(null); menu.vr(!!xr?.session); hud.show(true); document.body.classList.add('playing'); $('#touch').hidden = !touchy || !!xr?.session; hints() }
// 🎓 Training card and mission card, shown over the flight. The headset draws the same card on its own display
const DEVICE = { mouse: 'mouse', bot: 'mouse', touch: 'touch', pad: 'pad', xr: 'xr' }
let coachKey = ''
const coach = c => {
  const el = $('#coach'), key = c ? [c.title, c.tip, c.part, input.device()].join('|') : ''; if (key !== coachKey) {
    coachKey = key; el.hidden = !c; $('#touch [data-act=skip]').hidden = !c?.skip
    if (c) el.innerHTML = `${c.part ? `<small>${c.part}</small>` : ''}<h3>${c.title}</h3>${c.keys ? `<kbd>${c.keys[DEVICE[input.device()]] ?? c.keys.mouse}</kbd>` : ''}<p>${c.tip}</p>${c.keys ? '<i><b></b></i>' : ''}${c.skip && !touchy ? '<em>Enter skips training</em>' : ''}`
    el.classList.toggle('card', !!c?.card) }
  el.classList.toggle('chase', game.G.view === 'chase')
  if (c?.keys) el.querySelector('i b').style.width = Math.min(1, c.k ?? 0) * 100 + '%'
}
const HINTS = [['Mouse', 'steer'], ['T', 'find enemy'], ['Click', 'lasers'], ['Right click', 'missile'], ['E', 'EMP'], ['Shift', 'boost'], ['1 2 3 4', 'power'], ['C', () => (game.G.view === 'chase' ? 'first person' : 'third person')], ['Esc', 'pause'], ['H', 'hide']]
const hints = () => { const el = $('#hints'); el.hidden = touchy || !!xr?.session || !save.hints; el.innerHTML = HINTS.map(([k, v]) => `<span><kbd>${k}</kbd>${typeof v === 'function' ? v() : v}</span>`).join('') }
// 🗣 Reads lines aloud behind a menu. Any screen change stops it
let telling = 0
const narrate = async (lines, wait = 500) => { const id = ++telling; await nap(wait); for (const l of lines) { if (id !== telling) return; await nap(audio.speak(l.who, l.text) * 1000 + 250) } }

// 🎬 A story scene owns the screen until it ends or is skipped
const ui = {
  bars: on => document.body.classList.toggle('cine', on), skip: on => { $('#skip').hidden = !on; $('#skip').textContent = touchy ? 'Tap to skip' : 'Space to skip' },
  say: s => { const el = $('#said'), key = s?.text ?? ''; if (el.dataset.k === key) return; el.dataset.k = key; el.classList.toggle('on', !!s); if (s) { el.replaceChildren(Object.assign(document.createElement('b'), { textContent: s.name }), s.text); el.firstChild.style.color = s.color } },
  slate: s => { const el = $('#slate'), key = s?.title ?? ''; if (el.dataset.k === key) return; el.dataset.k = key; el.classList.toggle('on', !!s); if (s) el.innerHTML = `<small>${s.kicker}</small><h2>${s.title}</h2><p>${s.sub}</p>` },
}
const scene = async shots => { if (!save.scenes || !shots.length) return; release(); telling++; shown = null; menu.show(null); menu.vr(false); hud.show(false); coach(null); document.body.classList.remove('playing'); $('#touch').hidden = $('#hints').hidden = true; mode = 'cine'; await cine.play(shots); mode = 'busy' }
const afterTier = async i => { mode = 'busy'; game.calm(); await assets.load(modelsFor(i)); await scene(outro(i)); game.G.parked = true; game.G.view = 'free'; mode = 'clear'; pending = i; show('clear', i) }
const skipScene = e => { if (mode !== 'cine') return; if (e.type === 'pointerdown' || ['Space', 'Escape', 'Enter'].includes(e.code) && !e.repeat) { e.preventDefault(); cine.skip() } }
addEventListener('keydown', skipScene); addEventListener('pointerdown', skipScene)

// 🔀 Flow
const toTitle = async () => { mode = 'busy'; cine.stop(); audio.hush(); audio.engine(0); fade(true); await nap(450); const t = TIERS[0]; await game.loadSet(t.env, 'station', ['station', 'peregrine'], [-60, 10, 260]); game.G.active = false; game.G.parked = true; game.G.view = 'free'; game.G.score = { ...game.G.score, points: 0, kills: 0, shots: 0, hits: 0 }; audio.setSong({ root: 45, bpm: 96, mood: 0 }); mode = 'title'; show('title'); fade(false); const R = reel(); cine.play(R.slice(0, 1), { loop: true }); await assets.load(REEL_MODELS).catch(() => {}); if (mode === 'title') cine.play(R, { loop: true }) }
const toBriefing = async (i, told = false) => { cine.stop(); store({ refits: backfill(save.refits, i) }); game.refit(fitted(save.refits, i)); mode = 'busy'; audio.hush(); fade(true); show('loading', i); await nap(350); await Promise.all([game.load(i), assets.load(modelsFor(i))]); menu.progress(1); game.G.parked = true; game.G.view = 'free'; game.rearm(); audio.preload([...ALWAYS, ...linesFor(i)]); audio.setSong({ ...TIERS[i].music, bpm: 100 }); pending = i; if (!told) { fade(false); await scene(arrival(i)) } mode = 'briefing'; show('briefing', i); fade(false) }
const takeOff = (stageIdx = 0) => { cine.stop(); game.G.parked = false; game.G.view = xr?.session ? 'cockpit' : save.view; input.flush(); hide(); mode = 'play'; game.begin(stageIdx, { fresh: true }) }
const pause = () => { if (mode !== 'play' || !game.G.active) return; mode = 'pause'; back = 'pause'; audio.engine(0); audio.hush(); show('pause') }
const toEnding = async () => { mode = 'busy'; fade(true); await nap(600); await game.loadSet({ pano: 'haven_dawn', sun: { dir: [.1, .12, -1], color: '#ffd9a8', power: 3.6 }, ambient: ['#ffcfa0', '#2a3c60', .9], planets: [] }, 'sky', SETS.homecoming, [0, 0, 0]); game.G.parked = true; game.G.view = 'free'; audio.setSong({ root: 48, bpm: 84, mood: 0 }); audio.preload(HOMECOMING); fade(false); await scene(homecoming()); mode = 'ending'; show('ending'); if (!save.scenes) narrate(HOMECOMING, 6500); else cine.play(homecoming().slice(1, 2), { loop: true }) }
const cycle = (v, list) => list[(list.indexOf(v) + 1) % list.length]
const SETTERS = { difficulty: () => ({ difficulty: cycle(save.difficulty, ['cadet', 'pilot', 'ace']) }), music: () => ({ music: cycle(save.music, [0, .25, .55, .8, 1]) }), sfx: () => ({ sfx: cycle(save.sfx, [0, .4, .8, 1]) }), voice: () => ({ voice: !save.voice }), invert: () => ({ invert: !save.invert }), view: () => ({ view: cycle(save.view, ['cockpit', 'chase']) }), quality: () => ({ quality: cycle(save.quality, ['high', 'low']) }), seat: () => ({ seat: cycle(save.seat, Object.keys(SEATS)) }), comfort: () => ({ comfort: !save.comfort }), hints: () => ({ hints: !save.hints }), scenes: () => ({ scenes: !save.scenes }), trained: () => ({ trained: !save.trained }) }
const act = async id => {
  if (mode === 'busy') return
  if (id.startsWith('set-')) { store(SETTERS[id.slice(4)]()); if (game.G.diff) game.G.diff = DIFFICULTY[save.difficulty]; return show('settings') }
  if (id.startsWith('view-')) { store({ view: id.slice(5) }); if (mode === 'pause') game.G.view = save.view; return show(...shown) }
  if (id.startsWith('fit-')) { store({ refits: { ...save.refits, [pending]: id.slice(4) } }); return menu.show(SCREENS.clear(pending)) }
  if (id.startsWith('go-')) { game.newRun(save.difficulty); return toBriefing(+id.slice(3)) }
  return ({
    new: async () => { audio.preload(ALWAYS); game.newRun(save.difficulty); if (save.scenes) { mode = 'busy'; fade(true); await nap(350); cine.stop(); await assets.load(SETS.prologue); fade(false); await scene(prologue()) } return toBriefing(0, true) }, resume: () => { game.newRun(save.difficulty); return toBriefing(Math.min(save.unlocked, LAST)) }, plan: () => show('plan'), settings: () => { back = mode === 'pause' ? 'pause' : 'title'; show('settings') }, back: () => show(back), title: () => (mode === 'title' ? show('title') : toTitle()),
    fly: () => takeOff(pending === 0 && save.trained ? 1 : 0), straight: () => { store({ trained: true }); takeOff(1) }, train: () => takeOff(0), skip: () => { mode = 'play'; input.flush(); hide(); game.G.mission?.skip?.() }, unpause: () => { mode = 'play'; input.flush(); hide() }, next: () => (pending < LAST ? toBriefing(pending + 1) : toEnding()),
    retry: async () => { const i = game.G.tier, s = game.G.stageIdx; mode = 'busy'; fade(true); await nap(350); await game.load(i); game.rearm(); takeOff(s); fade(false) },
    vr: () => xr.start().catch(e => { console.error('VR could not start', e); menu.show({ title: 'VR could not start', body: [String(e.message ?? e)], items: [{ id: 'back', label: 'Back' }] }) }), leavevr: () => xr.stop(), recenter: () => xr.recenter(),
  })[id]?.()
}
addEventListener('keydown', e => { if (mode === 'pause' && e.code === 'Escape' && !e.repeat) { e.stopImmediatePropagation(); shown?.[0] === 'settings' ? show('pause') : act('unpause') } }, true)
addEventListener('keydown', e => { if (e.code === 'KeyH' && mode === 'play' && !e.repeat) { store({ hints: !save.hints }); hints() } })
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'play') pause() }); $('#view').addEventListener('pointerdown', () => mode === 'play' && grab())
document.addEventListener('visibilitychange', () => document.hidden && pause()); addEventListener('blur', () => !window.__test && pause())
addEventListener('pointerdown', () => audio.init(), { once: true }); addEventListener('keydown', () => audio.init(), { once: true })

// 🎥 Slow orbit behind the menus. The ship sits right of the text
const orbit = t => {
  const c = stage.camera; if (cine.on || game.G.view !== 'free' || xr?.session) return
  const a = mode === 'ending' ? .25 + Math.sin(t * .05) * .25 : 1 + Math.sin(t * .06) * .22, wide = c.aspect > 1.1, r = wide ? 27 : 40; c.position.set(Math.sin(a) * r, 7.5 + Math.sin(t * .11) * 2, Math.cos(a) * r); c.up.set(0, 1, 0)
  const look = V(0, 0, 0), side = V().crossVectors(V(0, 1, 0), c.position).normalize(); look.addScaledVector(side, wide ? -12 : 0).add(V(0, wide ? 0 : -9, 0)); c.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(c.position, look, c.up)); if (c.fov !== 52) { c.fov = 52; c.updateProjectionMatrix() }
}

// 🔁 Frame loop. setAnimationLoop also drives the headset
const clock = { last: 0, t: 0 }, perf = { ms: 16, calls: 0, tris: 0 }
const step = (dt, frame) => {
  clock.t += dt; const session = xr?.session; game.G.xr = !!session; xr.tick(frame)
  const inp = mode === 'boot' ? IDLE : window.__pilot?.(game.G, IDLE) ?? input.read(session); if (inp.recenter) xr.recenter()
  if (mode === 'cine' && session && (inp.fire || inp.emp || inp.skip)) cine.skip()
  if (inp.pause) mode === 'play' ? pause() : mode === 'pause' && act('unpause')
  const run = mode !== 'pause' && mode !== 'busy' && mode !== 'boot'
  if (run) cine.update(dt); if (run) game.update(dt, mode === 'play' ? inp : IDLE)
  audio.tickMusic(); orbit(clock.t); xr.point(menu, !!session && !!menu.model)
  if (run && game.G.world) { const eye = session ? stage.camera.position : V(); hud.update(dt, game.snapshot(eye), inp, { eye, aspect: session ? 1.78 : stage.camera.aspect, xr: !!session, every: session ? 1 / 16 : 1 / 30 }); if (mode === 'play' && !session) coach(game.coach()) }
  // 🩸 Blue edges for a shield hit, red for a hull hit, and a slow red pulse while the hull is critical
  const low = game.G.active && game.G.vit.hull < 30 ? .3 + .2 * Math.sin(performance.now() / 260) : 0; $('#hurt').classList.toggle('shield', !game.G.hurtHull && game.G.hurtT > low); $('#hurt').style.opacity = session ? 0 : Math.max(low, Math.min(1, game.G.hurtT * 1.3))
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
    clear: i => { pending = i; mode = 'clear'; store({ ...unlock(save, Math.min(LAST, i + 1)), ...record(save, TIERS[i].id, game.G.score.points), unlocked: Math.max(save.unlocked, Math.min(LAST, i + 1)), refits: i < LAST && !offers(save.refits, i).some(r => r.id === save.refits[i]) ? { ...save.refits, [i]: offers(save.refits, i)[0].id } : save.refits }); audio.engine(0); if (i === LAST) return toEnding(); if (!save.scenes) { game.G.parked = false; show('clear', i); narrate(TIERS[i].outro, 900); return } afterTier(i) },
    trained: () => store({ trained: true }),
    view: v => { store({ view: v }); hints() } } })
  cine = createCine({ game, stage, assets, fx, audio, ui }); game.G.rig.add(menu.panel)
  xr = createXR({ renderer: stage.renderer, rig: game.G.rig, onStart: () => { seat(); audio.init(); if (mode === 'play') game.G.view = 'cockpit'; stage.camera.position.set(0, 0, 0); stage.camera.quaternion.identity(); shown ? show(...shown) : hide() }, onEnd: () => { seat(); stage.resize(); stage.camera.position.set(0, 0, 0); stage.camera.quaternion.identity(); if (mode === 'play') pause(); else shown && show(...shown) }, onBlur: pause })
  stage.renderer.info.autoReset = false; applySettings(); game.newRun(save.difficulty); vrOk = await xr.supported(); menu.progress(.85)
  stage.renderer.setAnimationLoop(loop); await toTitle(); window.__booted = true
}
window.__game = { get cine() { return cine }, scenes: { reel, prologue, arrival, outro, homecoming, modelsFor, SETS, REEL_MODELS }, assets, get G() { return game.G }, get mode() { return mode }, act: id => act(id), play: (i, v) => { takeOff(i); game.G.view = v ?? game.G.view }, stage, perf, step, get game() { return game }, get xr() { return xr }, menu, get hud() { return hud }, fx, audio }
boot().catch(e => { console.error(e); menu.show({ title: 'The game could not start', body: [String(e.message ?? e), 'It needs a browser with WebGL 2. Try the latest Chrome, Edge, Firefox or Safari.'] }) })
