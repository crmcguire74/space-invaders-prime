// 🎬 Every spoken line in the game, in one list. The voice tool records from this and the game loads from it
import { PROLOGUE, TIERS, PRIME_BEATS, MARROW_BEATS, MIRROR_BEATS } from './tiers.js'
import { TRAINING, TRAINED } from './training.js'
import { BARKS, HOMECOMING } from './barks.js'

const flat = o => Object.values(o).flat()
export const ALWAYS = Object.freeze([...flat(BARKS), ...PROLOGUE])
const BEATS = { ringfall: [...TRAINING.map(s => s.line), TRAINED], veil: flat(MARROW_BEATS), between: flat(MIRROR_BEATS), prime: [...flat(PRIME_BEATS), ...HOMECOMING] }
export const linesFor = i => [...TIERS[i].stages.flatMap(s => [...(s.say ?? []), ...flat(s.hear ?? {})]), ...TIERS[i].outro, ...(BEATS[TIERS[i].id] ?? [])]
export const SCRIPT = Object.freeze([...ALWAYS, ...TIERS.flatMap((_, i) => linesFor(i))])
