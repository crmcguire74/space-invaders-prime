// 🎙 Cuts the long ElevenLabs takes in assets/source/voices into one clip per line, gives each speaker a radio sound,
// and writes src/data/voices.json. Run: node tools/audio/voices.mjs
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { SCRIPT } from '../../src/data/script.js'

const SRC = 'assets/source/voices/', OUT = 'public/assets/voices/'
const between = (who, from, to) => { const l = SCRIPT.filter(x => x.who === who), at = t => l.findIndex(x => x.text.startsWith(t)); return l.slice(at(from), at(to) + 1).map(x => x.text) }
const find = (...starts) => starts.map(t => SCRIPT.find(x => x.text.startsWith(t)).text)
// 📼 What was read in each take, in order
const TAKES = [
  ['voss-deck', 'VOSS', find('Peregrine, you are')], ['echo-hello', 'ECHO', find('Hello, Rook')], ['marrow-hands', 'MARROW', find('Peregrine. I cannot')], ['prime-light', 'THE PRIME', find('Small light. You')],
  ['marrow-codes', 'MARROW', find('It let go', 'Tell Imani')], ['marrow-fight', 'MARROW', find('It is showing me', 'I can feel')], ['prime-all', 'THE PRIME', find('Small light. It', 'You are carrying', 'I remember every')],
  ['voss-all', 'VOSS', find('Twenty-two', 'We called it', 'In forty-seven', 'Hornets inbound', 'Guns are at', 'Station guns', 'Window is', 'Every ship', 'Dane died', 'Three pylons', 'Those wrecks', 'I know that turn', 'He did', 'Codes worked', 'Shields are down', 'Then I am', 'I can see', 'Rook, that is a one', 'Rook, the whole', 'ECHO, no', 'Good kill', 'That is how', 'Somebody is', 'Ringhold is', 'Peregrine? ')],
  ['echo-a', 'ECHO', find('Three waves', 'Lock on', 'Commander, the', 'Nav gates', 'The rubble', 'There is a flight', 'The cockpit was', 'Keep below', 'Relay is', 'Rook. It was', 'Sensors are', 'One contact', 'Three. Two', 'The Sovereign', 'Rook, I have been', 'That part', 'I would like', 'It is collapsing', 'The Commander', 'The gate is shut', 'So are we')],
  ['echo-find', 'ECHO', find('Somebody behind')],
  ['echo-b', 'ECHO', find('I know this place', 'There it is', 'The eye opens', 'It is sealing', 'You asked', 'First, steering', 'Good. Now', 'Practice drones', 'Keep this one', 'Now the pulse', 'You can fly', 'Checks complete', 'Wave clear', 'That is the last', 'Nicely done', 'Another one', 'You are enjoying', 'Hull is', 'Rook, I would', 'Missile inbound', 'We are leaving', 'Rook. You are')],
  ['voss-frontier', 'VOSS', find('And nobody', 'Then let us', 'Then Dane', 'Not today', 'Every plate')], ['marrow-log', 'MARROW', find('Marrow to', 'Day four', 'It is not going')], ['prime-mirror', 'THE PRIME', find('I remember the first', 'You taught')],
  ['echo-frontier', 'ECHO', find('Glasswater.', 'Three drill', 'There is a cradle', 'Something is.', 'It is building', 'Four crucibles', 'It is leaving', 'The Prime felt', 'We are inside', 'That memory', 'Rook, that ship', 'It only knows', 'It flew', 'I can see the end')],
]
// 📻 One sound per speaker: Voss and Marrow are on the radio, ECHO is the cockpit, the Prime is not human
const END = 'loudnorm=I=-17:TP=-1.5:LRA=9,aresample=44100'
const SOUND = {
  VOSS: `highpass=f=260,lowpass=f=4600,acompressor=threshold=-22dB:ratio=5:attack=4:release=90,equalizer=f=1900:t=q:w=1.1:g=4,asoftclip=type=tanh:threshold=0.7,${END}`,
  ECHO: `highpass=f=110,equalizer=f=3200:t=q:w=1.4:g=3,chorus=0.75:0.9:18|27:0.22|0.16:0.35|0.5:0.9|1.2,aecho=0.85:0.55:11|23:0.22|0.12,${END}`,
  MARROW: `highpass=f=340,lowpass=f=3300,acompressor=threshold=-24dB:ratio=7:attack=3:release=70,acrusher=level_in=1.2:level_out=0.9:bits=9:mode=log:aa=1:mix=0.35,tremolo=f=11:d=0.18,${END}`,
  'THE PRIME': `asplit=3[a][b][c];[a]asetrate=44100*0.84,aresample=44100,atempo=1.06[a1];[b]asetrate=44100*0.62,aresample=44100,atempo=1.43,lowpass=f=900,volume=0.9[b1];[c]asetrate=44100*0.87,aresample=44100,atempo=1.02,adelay=28,volume=0.5[c1];[a1][b1][c1]amix=inputs=3:normalize=0,aecho=0.8:0.75:90|210|370:0.35|0.24|0.15,${END}`,
}
const ff = (...a) => spawnSync('ffmpeg', ['-hide_banner', '-y', ...a], { encoding: 'utf8' })
const length = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' })
// ✋ Cuts found by hand where the actor ran two lines together
const BY_HAND = { 'voss-all': [[78.82, 78.9]] }
const gapsIn = f => { const log = ff('-i', f, '-af', 'silencedetect=n=-36dB:d=0.07', '-f', 'null', '-').stderr; return [...(BY_HAND[f.split('/').at(-1).slice(0, -4)] ?? []), ...[...log.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map(m => [m[1] - m[2], +m[1]])].sort((a, b) => a[0] - b[0]) }

// ✂️ Match sentences to the pauses between them: the cheapest path where each sentence lasts about as long as its text suggests
const cut = (file, lines) => {
  const total = length(file), gaps = gapsIn(file), inner = gaps.filter(([a, b]) => a > .3 && b < total - .25), lead = gaps.find(([a]) => a < .05)?.[1] ?? 0, tail = gaps.find(([, b]) => b > total - .1)?.[0] ?? total
  const sentences = lines.flatMap((l, i) => { const p = l.match(/[^.?!]+[.?!]+/g).map(s => s.trim()); return p.map((s, k) => ({ i, s, last: k === p.length - 1 })) }), chars = sentences.reduce((a, s) => a + s.s.length + 4, 0)
  const speech = tail - lead - inner.reduce((a, [x, y]) => a + y - x, 0), want = s => (s.s.length + 4) * speech / chars, starts = [[0, lead], ...inner], N = inner.length
  // best[k] holds, for each gap g, the cheapest way to have the first k sentences end there. A run of sentences in one line may share a stretch when the actor did not pause
  const best = Array.from({ length: sentences.length + 1 }, () => new Map()); best[0].set(0, { c: 0, path: {} })
  const M = sentences.length, byHand = BY_HAND[file.split('/').at(-1).slice(0, -4)] ?? [], pauseAt = h => byHand.some(([x]) => x === inner[h - 1][0]) ? .5 : inner[h - 1][1] - inner[h - 1][0]
  for (let k = 0; k < M; k++) for (const [g, { c, path }] of best[k]) for (let m = 1; m <= 3 && k + m <= M && (m === 1 || !sentences[k + m - 2].last); m++) {
    const need = sentences.slice(k, k + m).reduce((a, s) => a + want(s), 0), final = k + m === M, last = sentences[k + m - 1].last
    for (let h = final ? N + 1 : g + 1; h <= (final ? N + 1 : N); h++) {
      const inside = inner.slice(g, h - 1).map(([x, y]) => y - x), d = (h > N ? tail : inner[h - 1][0]) - starts[g][1] - inside.reduce((a, x) => a + x, 0); if (d > need * 3) break
      const cost = c + Math.log(d / need) ** 2 * 4 + (m - 1) * .5 + (h > N ? 0 : Math.max(0, (last ? .36 : .22) - pauseAt(h)) * 3) + inside.reduce((a, x) => a + .03 + Math.max(0, x - .2) * 3, 0)
      if (!(best[k + m].get(h)?.c <= cost)) best[k + m].set(h, { c: cost, path: { ...path, [k + m]: h } })
    }
  }
  const end = best[M].get(N + 1); if (!end) throw new Error(`could not match ${file}`)
  let k = 0
  return lines.map((text, i) => { const g = end.path[k] ?? 0; k += sentences.filter(s => s.i === i).length; const h = end.path[k], a = Math.max(0, starts[g][1] - .05), b = Math.min(total, (h > N ? tail : inner[h - 1][0]) + .1); return { text, a, b, rate: text.length / (b - a) } })
}
const slug = (who, t) => `${who.replace('THE ', '').toLowerCase()}-${t.toLowerCase().replace(/[^a-z ]/g, '').split(' ').slice(0, 5).join('-')}`

rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true })
const clips = TAKES.flatMap(([name, who, lines]) => cut(`${SRC}${name}.mp3`, lines).map(c => {
  const file = slug(who, c.text) + '.mp3', r = ff('-i', `${SRC}${name}.mp3`, '-filter_complex', `atrim=${c.a}:${c.b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=${Math.max(0, c.b - c.a - .05)}:d=0.05,${SOUND[who]}`, '-ac', '1', '-b:a', '80k', '-map_metadata', '-1', OUT + file); if (r.status) throw new Error(r.stderr.slice(-600))
  console.log(name.padEnd(13), c.a.toFixed(2).padStart(6), c.b.toFixed(2).padStart(6), c.rate.toFixed(1).padStart(5), c.text); return [c.text, [file, +length(OUT + file).toFixed(2)]]
}))
writeFileSync('src/data/voices.json', JSON.stringify(Object.fromEntries(clips), null, 1) + '\n')
const missing = SCRIPT.filter(l => !clips.some(([t]) => t === l.text)); console.log(`${clips.length} clips`, missing.length ? `MISSING: ${missing.map(l => l.text).join(' | ')}` : 'and nothing is missing')
