// 🗺 Every place in the game by name, and the scenery models each one needs
import { HOMES, ROCKS, JUNK } from './worlds.js'
import { FRONTIER } from './frontier.js'
import { DRESS } from './dressing.js'
const dressed = (build, dress) => ctx => { const w = build(ctx), d = dress(ctx, w), { update, war } = w; return { ...w, update: (dt, p) => { update(dt, p); d.update(dt, p) }, war: war && d.war ? (dt, G) => { war(dt, G); d.war(dt, G) } : war } }
export const WORLDS = Object.freeze({ ...HOMES, ...Object.fromEntries(Object.entries(DRESS).map(([k, f]) => [k, dressed(HOMES[k], f)])), ...FRONTIER })
export const EXTRA_MODELS = Object.freeze({ sky: [], station: ['bulwark', 'freighter', 'frigate', ...JUNK], belt: ROCKS, canyon: ROCKS, wrecks: JUNK, dreadnought: ['frigate', 'bulwark', ...JUNK], gate: JUNK, core: [], glacier: ['navgate'], forge: ['sovereign', 'gantry', ...JUNK], rift: [] })
