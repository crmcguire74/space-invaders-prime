// 🔊 Trims, levels and compresses the ElevenLabs sound effects in assets/source/sfx for the game
// Run: node tools/audio/sounds.mjs (needs ffmpeg)
import { spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
const SRC = 'assets/source/sfx/', OUT = 'public/assets/sfx/', ff = a => spawnSync('ffmpeg', ['-hide_banner', '-y', ...a], { encoding: 'utf8' }).stderr
// Heard from inside the ship, so they keep their stereo width. Everything else is placed in 3D and must be mono
const INSIDE = /^(laser|hurt|lock|ui|ok|radio|pickup|gate|boost|alarm|emp|win|lose|groan|loop)/
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true })
const names = readdirSync(SRC).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)).sort()
const peakOf = f => +(ff(['-i', f, '-af', 'volumedetect', '-f', 'null', '-']).match(/max_volume: (-?[\d.]+)/)?.[1] ?? 0)
names.forEach(n => {
  const src = `${SRC}${n}.mp3`, loop = n.startsWith('loop'), gain = (loop ? -5 : -1.5) - peakOf(src)
  // ✂️ Silence before a sound is felt as lag, so it goes. The tail fades rather than stops
  const trim = loop ? '' : 'silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-52dB,afade=t=in:d=0.12,areverse,'
  ff(['-i', src, '-af', `${trim}volume=${gain.toFixed(1)}dB,alimiter=limit=0.9`, '-ac', INSIDE.test(n) ? '2' : '1', '-ar', '44100', '-b:a', INSIDE.test(n) ? '112k' : '72k', '-map_metadata', '-1', `${OUT}${n}.mp3`])
  console.log(n.padEnd(14), gain.toFixed(1).padStart(6) + ' dB', (statSync(`${OUT}${n}.mp3`).size / 1024).toFixed(0).padStart(5) + ' KB')
})
writeFileSync('src/data/sounds.json', JSON.stringify(names) + '\n'); console.log(names.length, 'sounds')
