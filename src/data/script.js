// 🎬 Every spoken line in the game, in one list. The voice tool records from this and the game loads from it
import { PROLOGUE, TIERS, PRIME_BEATS, MARROW_BEATS } from './tiers.js'
import { TRAINING, TRAINED } from './training.js'
import { BARKS, HOMECOMING } from './barks.js'

const flat = o => Object.values(o).flat()
export const ALWAYS = Object.freeze([...flat(BARKS), ...PROLOGUE])
export const linesFor = i => [...TIERS[i].stages.flatMap(s => s.say ?? []), ...TIERS[i].outro, ...(i === 0 ? [...TRAINING.map(s => s.line), TRAINED] : []), ...(i === 3 ? flat(MARROW_BEATS) : []), ...(i === 6 ? [...flat(PRIME_BEATS), ...HOMECOMING] : [])]
export const SCRIPT = Object.freeze([...ALWAYS, ...TIERS.flatMap((_, i) => linesFor(i))])
