// 🔊 Recorded effects placed in 3D around the ship, layered engine and ambience loops, adaptive synthesised music, and recorded radio voices.
// Each effect also has a small synthesised version. It adds weight under the recording, and covers for it until it has loaded
import { rand, pick } from '../core/math.js'
import VOICES from '../data/voices.json'
import SOUNDS from '../data/sounds.json'

const ROOT = import.meta.env.BASE_URL + 'assets/', BASE = ROOT + 'voices/'
// 🎛 How each recorded effect is mixed. vol: level, n: takes to choose from, pitch: random spread, cut: longest length in seconds,
// ref: distance at which it starts to fade, under: level of the synthesised layer, wet: echo
const MIX = Object.freeze({
  laser: { vol: .5, n: 3, pitch: .05, cut: .42, under: .55, wet: .05 }, enemy: { vol: .6, n: 2, pitch: .1, cut: .7, ref: 110, under: 0, wet: .1 }, hit: { vol: .6, n: 2, pitch: .12, cut: .5, ref: 170, under: .25 },
  hurt: { vol: .95, n: 2, pitch: .07, under: .5 }, shield: { vol: .7, n: 2, pitch: .08, ref: 150, under: .3 }, boom: { vol: 1, n: 3, pitch: .14, ref: 230, under: .35, wet: .22 }, big: { vol: 1.25, n: 2, pitch: .06, ref: 700, under: .7, wet: .35, dip: true },
  missile: { vol: .8, pitch: .05, ref: 160, under: .2 }, lock: { vol: .32, under: 0 }, pickup: { vol: .6, under: .3 }, gate: { vol: .8, pitch: .03, under: .35 }, emp: { vol: 1.1, under: .5, wet: .3, dip: true }, boost: { vol: .8, pitch: .04, under: .3 },
  alarm: { vol: .3, under: 0 }, ui: { vol: .4, under: 0 }, ok: { vol: .5, under: 0 }, radio: { vol: .3, cut: .5, under: 0 }, charge: { vol: .9, ref: 500, under: .4 }, beam: { vol: 1, ref: 500, wet: .2, dip: true }, roar: { vol: 1.15, n: 2, pitch: .06, ref: 600, under: .4, wet: .4 },
  win: { vol: .8, under: 0 }, lose: { vol: .8, under: 0 }, warp: { vol: .8, pitch: .08, ref: 420, wet: .25 }, groan: { vol: .6, pitch: .1 }, flyby: { vol: .9, n: 2, pitch: .12, ref: 60 }, whiz: { vol: .55, pitch: .16, ref: 26 },
})

export const createAudio = () => {
  const s = { ctx: null, on: true, music: .55, sfx: .8, voice: true, intensity: 0, song: null, step: 0, next: 0, last: {} }
  const init = () => {
    if (s.ctx) { s.ctx.state === 'suspended' && s.ctx.resume(); return }
    const c = s.ctx = new (window.AudioContext || window.webkitAudioContext)()
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(c.destination)
    s.master = gainNode(1, comp); s.fxD = gainNode(1, s.master); s.musD = gainNode(1, s.master); s.fx = gainNode(s.sfx, s.fxD); s.mus = gainNode(s.music, s.musD); s.vox = gainNode(1.15, s.master); s.dip = gainNode(1, s.musD); s.mus.disconnect(); s.mus.connect(s.dip)
    const len = c.sampleRate * 2, b = s.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    // 🏛 Small generated reverb for the music
    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2.6 }
    s.rev = c.createConvolver(); s.rev.buffer = ir; s.rev.connect(gainNode(.35, s.mus))
    s.echo = c.createConvolver(); s.echo.buffer = ir; s.echo.connect(gainNode(.5, s.fx)); loadBank()
    startEngine(); s.want?.forEach(l => clip(l.text))
  }
  const gainNode = (v, to) => { const g = s.ctx.createGain(); g.gain.value = v; g.connect(to); return g }
  const env = (peak, a, d, t, to) => { const g = s.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(to); return g }
  const tone = (type, f0, f1, dur, vol, { t = s.ctx.currentTime, a = .003, to = s.fx, det = 0 } = {}) => { const o = s.ctx.createOscillator(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); o.connect(env(vol, a, dur, t, to)); o.start(t); o.stop(t + dur + a + .05) }
  const hiss = (type, f0, f1, q, dur, vol, { t = s.ctx.currentTime, a = .003, to = s.fx } = {}) => {
    const n = s.ctx.createBufferSource(); n.buffer = s.noise; const f = s.ctx.createBiquadFilter(); f.type = type; f.Q.value = q
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); n.connect(f); f.connect(env(vol, a, dur, t, to)); n.start(t, rand(1)); n.stop(t + dur + a + .05)
  }
  // 🎚 Sound table. v is loudness from distance, 0..1
  const SFX = {
    laser: v => { const d = rand(.94, 1.06); tone('sawtooth', 1500 * d, 190, .13, .1 * v); tone('square', 760 * d, 95, .1, .06 * v); hiss('highpass', 5200, 1800, .7, .05, .07 * v) },
    enemy: v => { tone('sawtooth', 620 * rand(.9, 1.1), 110, .2, .09 * v); tone('sine', 300, 70, .18, .12 * v) },
    hit: v => { hiss('bandpass', 2600, 700, 1.2, .07, .22 * v); tone('triangle', 520, 130, .07, .12 * v) },
    hurt: v => { hiss('lowpass', 1600, 90, .8, .4, .7 * v); tone('sine', 130, 32, .42, .6 * v); tone('sawtooth', 220, 60, .16, .12 * v) },
    shield: v => { tone('sine', 900, 340, .28, .18 * v); hiss('bandpass', 3400, 900, 3, .22, .14 * v) },
    boom: v => { hiss('lowpass', 1900, 60, .6, .95, .8 * v); tone('sine', 125, 26, .75, .75 * v); hiss('bandpass', 700, 180, .8, .35, .3 * v) },
    big: v => { hiss('lowpass', 1100, 32, .5, 2.9, 1 * v); tone('sine', 84, 20, 2.3, 1 * v); hiss('lowpass', 2600, 110, .5, .7, .5 * v, { t: s.ctx.currentTime + .28 }); tone('triangle', 52, 24, 2.6, .4 * v) },
    missile: v => { hiss('bandpass', 420, 2600, .8, .85, .42 * v, { a: .05 }); tone('sawtooth', 110, 320, .5, .12 * v) },
    lock: () => { tone('square', 1320, 1320, .05, .07); tone('square', 1760, 1760, .07, .07, { t: s.ctx.currentTime + .07 }) },
    pickup: () => [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, .18, .16, { t: s.ctx.currentTime + i * .055 })),
    gate: () => [440, 660, 990].forEach((f, i) => tone('sine', f, f * 1.01, .32, .2, { t: s.ctx.currentTime + i * .05 })),
    emp: () => { tone('sine', 58, 980, .5, .4); hiss('bandpass', 200, 6200, 1.4, .6, .4, { a: .2 }); tone('sine', 980, 30, 1.1, .5, { t: s.ctx.currentTime + .42 }) },
    boost: () => { hiss('bandpass', 260, 1700, .6, .9, .34, { a: .14 }) },
    alarm: () => [0, .16].forEach(d => tone('square', 740, 560, .11, .07, { t: s.ctx.currentTime + d })),
    ui: () => tone('sine', 880, 1180, .05, .09), ok: () => { tone('triangle', 620, 940, .1, .15); tone('sine', 1240, 1240, .16, .08, { t: s.ctx.currentTime + .06 }) },
    radio: () => { hiss('bandpass', 1900, 1500, 2.2, .09, .1); tone('sine', 1480, 1480, .05, .05) },
    charge: v => { tone('sawtooth', 55, 420, 1.9, .2 * v, { a: 1.5 }); tone('sine', 110, 1240, 1.9, .14 * v, { a: 1.6 }) },
    roar: v => { tone('sawtooth', 94, 33, 1.7, .4 * v, { a: .12 }); tone('sawtooth', 101, 29, 1.8, .34 * v, { a: .1, det: 30 }); hiss('bandpass', 320, 110, 1.4, 1.7, .6 * v, { a: .16 }) },
    win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, .55, .16, { t: s.ctx.currentTime + i * .11 })),
    lose: () => [392, 349, 294, 196].forEach((f, i) => tone('sawtooth', f, f * .98, .55, .08, { t: s.ctx.currentTime + i * .2 })),
  }
  // 💿 Recorded effects, decoded once. Loops get their ends blended so they never click
  const bank = new Map(), voices = new Set()
  const seamless = b => { const c = s.ctx, r = b.sampleRate, skip = Math.floor(r * .06), x = Math.floor(r * .5), n = b.length - skip * 2 - x, o = c.createBuffer(b.numberOfChannels, n, r); for (let k = 0; k < b.numberOfChannels; k++) { const a = b.getChannelData(k), d = o.getChannelData(k); for (let i = 0; i < n; i++) { const w = i / x; d[i] = i < x ? a[skip + i] * Math.sin(w * Math.PI / 2) + a[skip + n + i] * Math.cos(w * Math.PI / 2) : a[skip + i] } } return o }
  const loadBank = () => SOUNDS.forEach(n => fetch(`${ROOT}sfx/${n}.mp3`).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then(b => s.ctx.decodeAudioData(b)).then(b => { bank.set(n, n.startsWith('loop') ? seamless(b) : b); if (n.startsWith('loop')) startLoop(n.slice(5)) }).catch(() => {}))
  const take = (name, m) => { const k = m.n ? `${name}-${1 + Math.floor(Math.random() * m.n)}` : name; return bank.get(k) ?? (m.n ? bank.get(`${name}-1`) : null) }
  const sample = (name, v, pos, rate = 1) => {
    const m = MIX[name], b = m && take(name, m); if (!b) return false; if (voices.size > 34 && v < .6) return true
    const c = s.ctx, t = c.currentTime, n = c.createBufferSource(); n.buffer = b; n.playbackRate.value = rate * (1 + rand(-1, 1) * (m.pitch ?? 0)); const g = c.createGain(); g.gain.value = m.vol * v; n.connect(g); let out = g
    if (pos) { const p = c.createPanner(); p.panningModel = s.hrtf ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = m.ref ?? 150; p.rolloffFactor = 1.25; p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; const d = Math.hypot(pos.x - s.ear.x, pos.y - s.ear.y, pos.z - s.ear.z), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(900, 19000 * Math.exp(-d / ((m.ref ?? 150) * 5))); g.connect(f); f.connect(p); out = p } // far sounds lose their edge
    out.connect(s.fx); if (m.wet) { const w = c.createGain(); w.gain.value = m.wet; out.connect(w); w.connect(s.echo) }
    n.start(t); if (m.cut) { g.gain.setValueAtTime(m.vol * v, t + m.cut * .55); g.gain.exponentialRampToValueAtTime(.0008, t + m.cut); n.stop(t + m.cut + .02) }
    if (m.dip && v > .5) { s.dip.gain.cancelScheduledValues(t); s.dip.gain.setTargetAtTime(.35, t, .04); s.dip.gain.setTargetAtTime(1, t + .7, .5) }
    voices.add(n); n.onended = () => { voices.delete(n); out.disconnect() }; return true
  }
  const GAP = { enemy: .05, hit: .035, boom: .05, hurt: .08, shield: .07, alarm: 1.6, whiz: .09, flyby: .5, groan: 7, warp: .4 }
  const due = name => { const t = s.ctx.currentTime; if (t - (s.last[name] ?? -9) < (GAP[name] ?? 0)) return false; s.last[name] = t; return true }
  const play = (name, v = 1, rate = 1) => { if (!s.ctx || !s.on || v < .03 || !due(name)) return; const ok = sample(name, v, null, rate), u = ok ? MIX[name].under ?? 0 : 1; if (u && SFX[name]) SFX[name](v * u) }
  // 📍 A sound somewhere in the world. Quieter and duller with distance, and heard from its own direction
  const at = (name, pos, v = 1, rate = 1) => { if (!s.ctx || !s.on || !s.ear || !due(name)) return; const k = Math.max(0, 1.2 - Math.hypot(pos.x - s.ear.x, pos.y - s.ear.y, pos.z - s.ear.z) / ((MIX[name].ref ?? 150) * 7)) * v; if (k < .03) return; const ok = sample(name, v, pos, rate), u = ok ? MIX[name].under ?? 0 : 1; if (u && SFX[name]) SFX[name](Math.min(1, k) * u) }
  const listen = (p, f, u) => { s.ear = { x: p.x, y: p.y, z: p.z }; if (!s.ctx) return; const l = s.ctx.listener; if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upX.value = u.x; l.upY.value = u.y; l.upZ.value = u.z } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z) } }

  // 🚀 Engine: recorded turbine and afterburner loops over a synthesised hum, all following the throttle
  const loops = {}, AMBIENT = Object.freeze({ cabin: .16, battle: .4, machine: .5, wind: .34 })
  const startLoop = name => { const n = s.ctx.createBufferSource(); n.buffer = bank.get('loop-' + name); n.loop = true; const g = gainNode(0, s.fx); n.connect(g); n.start(); loops[name] = { n, g } }
  const startEngine = () => {
    const c = s.ctx, g = s.eng = gainNode(0, s.fx), f = s.engF = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 200; f.connect(g)
    s.engO = [44, 66.5, 88.6].map((h, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'triangle' : 'sawtooth'; o.frequency.value = h; o.connect(gainNode(.16, f)); o.start(); return [o, h] })
  }
  const engine = (level, boosting) => {
    if (!s.ctx) return
    const t = s.ctx.currentTime, set = (k, v, r, lag = .15) => { const l = loops[k]; if (!l) return; l.g.gain.setTargetAtTime(v, t, lag); if (r) l.n.playbackRate.setTargetAtTime(r, t, .25) }
    s.eng.gain.setTargetAtTime(level * (loops.engine ? .15 : .34), t, .12); s.engF.frequency.setTargetAtTime(140 + level * 420 + (boosting ? 500 : 0), t, .15)
    s.engO.forEach(([o, h]) => o.frequency.setTargetAtTime(h * (.7 + level * .5 + (boosting ? .35 : 0)), t, .2))
    set('engine', level * .42, .72 + level * .5 + (boosting ? .18 : 0)); set('burner', boosting ? .5 : 0, boosting ? 1.06 : .8, boosting ? .1 : .3)
    Object.entries(AMBIENT).forEach(([k, v]) => set(k, level && (k === 'cabin' || k === s.place) ? v : 0, 0, .8))
  }

  // 🎼 Music: sixteen-step sequencer whose layers open up as the fight gets hotter
  const MOODS = [[0, 5, 3, 7], [0, 1, 5, 3], [0, -2, 1, 0], [0, 3, -1, 0], [0, 1, 0, -2], [0, 3, 5, 6], [0, 1, 0, 6]]
  const ARP = [0, 7, 12, 15, 7, 12, 19, 15, 0, 7, 12, 14, 19, 15, 12, 7]
  const hz = n => 440 * 2 ** ((n - 69) / 12)
  const setSong = song => { if (s.song === song) return; s.song = song; s.step = 0; if (s.ctx) s.next = s.ctx.currentTime + .1 }
  const tickMusic = () => {
    if (!s.ctx || !s.song || !s.on) return
    const c = s.ctx, { root, bpm, mood } = s.song, dt = 60 / bpm / 4, o = s.mus
    if (s.next < c.currentTime - .3) s.next = c.currentTime + .05
    while (s.next < c.currentTime + .14) {
      const t = s.next, st = s.step % 16, bar = Math.floor(s.step / 16), n = root + MOODS[mood][Math.floor(bar / 2) % 4], I = s.intensity
      if (st === 0 && bar % 2 === 0) [0, 7, 12, 15].forEach((k, i) => { tone('sawtooth', hz(n + 12 + k), hz(n + 12 + k), dt * 30, .028, { t, a: .5, to: o, det: i * 5 - 8 }); tone('sine', hz(n + 24 + k), hz(n + 24 + k), dt * 30, .03, { t, a: .9, to: s.rev }) })
      if (st % 2 === 0) { const f = hz(n - 12 + (st === 14 ? 12 : 0)); tone('sawtooth', f, f, dt * 1.5, .1 + I * .07, { t, to: o }); tone('square', f / 2, f / 2, dt * 1.6, .07, { t, to: o }) }
      if (I > .25 && (st % 4 === 0 || (I > .8 && st === 14))) tone('sine', 145, 42, .17, .55, { t, to: o })
      if (I > .35 && (st === 4 || st === 12)) { hiss('bandpass', 1900, 900, .8, .15, .3, { t, to: o }); tone('triangle', 210, 120, .09, .18, { t, to: o }) }
      if (I > .3) hiss('highpass', 8000, 7000, .7, st % 4 === 2 ? .07 : .025, .07 + I * .03, { t, to: o })
      if (I > .55) { const f = hz(n + 24 + ARP[(st + bar * 3) % 16]); tone('square', f, f, dt * .9, .034, { t, to: o }); tone('triangle', f, f, dt * 2, .03, { t, to: s.rev }) }
      if (I > .85 && st % 8 === 0) { const f = hz(n + 36 + pick([0, 3, 7, 10])); tone('sawtooth', f, f, dt * 7, .022, { t, to: s.rev, a: .04 }) }
      s.step++; s.next += dt
    }
  }

  // 📻 Recorded voices. Clips load per tier, and music and effects dip while someone speaks
  const clips = new Map(), live = { src: null, until: 0 }
  const clip = text => { const c = VOICES[text]; if (!c || !s.ctx) return null; if (!clips.has(text)) clips.set(text, fetch(BASE + c[0]).then(r => r.arrayBuffer()).then(b => s.ctx.decodeAudioData(b)).catch(() => { clips.delete(text); return null })); return clips.get(text) }
  const preload = lines => { s.want = lines; if (s.ctx) lines.forEach(l => clip(l.text)) }
  const duck = down => { if (!s.ctx) return; const t = s.ctx.currentTime; s.musD.gain.setTargetAtTime(down ? .42 : 1, t, .12); s.fxD.gain.setTargetAtTime(down ? .68 : 1, t, .12) }
  const hush = () => { live.id = null; if (live.src) { try { live.src.stop() } catch { /* already finished */ } live.src = null } duck(false) }
  // Returns how long the line lasts in seconds, so subtitles stay up exactly as long as the voice
  const speak = (who, text) => {
    const c = VOICES[text], read = 1.7 + text.length * .05; if (!s.voice || !s.on || !s.ctx || !c) { play('radio'); return read }
    hush(); const id = live.id = Symbol(text); if (who !== 'ECHO') play('radio')
    clip(text)?.then(b => { if (!b || live.id !== id) return; const n = s.ctx.createBufferSource(); n.buffer = b; n.connect(s.vox); n.onended = () => { if (live.id === id) { live.src = null; duck(false) } }; live.src = n; duck(true); n.start() })
    return c[1] + .25
  }
  s.talking = () => !!live.src
  const set = o => { Object.assign(s, o); if (s.ctx) { s.fx.gain.value = s.sfx; s.mus.gain.value = s.music; s.master.gain.value = s.on ? 1 : 0 } if (!s.voice) hush() }
  return Object.freeze({ init, play, at, listen, engine, setSong, tickMusic, speak, preload, hush, set, state: s })
}
