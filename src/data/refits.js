// 🔧 Ship upgrades. You pick one after each tier, and it stays fitted for the tiers that follow
const f = Object.freeze
export const STOCK = f({ laser: 1, rack: 12, plating: 1, wait: 1, tank: 1, emp: 3, pulse: 1, lock: 1, salvage: 1, thrust: 1, blast: 1, rate: 1, regen: 1 })
export const REFITS = f([
  f({ id: 'laser', label: 'Hot lasers', note: '20% more damage', gives: f({ laser: 1.2 }) }),
  f({ id: 'plating', label: 'Hull plating', note: 'The hull takes 20% less damage', gives: f({ plating: .8 }) }),
  f({ id: 'rack', label: 'Missile rack', note: 'Start every section with 18 missiles', gives: f({ rack: 18 }) }),
  f({ id: 'capacitor', label: 'Fast shields', note: 'Shields return a third sooner', gives: f({ wait: .66 }) }),
  f({ id: 'tank', label: 'Boost tank', note: 'Boost lasts 50% longer', gives: f({ tank: .66 }) }),
  f({ id: 'pulse', label: 'Wide pulse', note: 'One more EMP, with a longer reach', gives: f({ emp: 4, pulse: 1.4 }) }),
  f({ id: 'lock', label: 'Quick lock', note: 'Missiles lock on twice as fast', gives: f({ lock: .5 }) }),
  f({ id: 'salvage', label: 'Salvage magnet', note: 'Wrecks leave supplies twice as often', gives: f({ salvage: 2 }) }),
  f({ id: 'thrust', label: 'Tuned engines', note: 'Fly 12% faster', gives: f({ thrust: 1.12 }) }),
  f({ id: 'blast', label: 'Heavy warheads', note: 'Missile blasts reach 60% further', gives: f({ blast: 1.6 }) }),
  f({ id: 'rate', label: 'Quick coils', note: 'Lasers fire 15% faster', gives: f({ rate: .87 }) }),
  f({ id: 'regen', label: 'Deep shields', note: 'Shields refill 40% faster', gives: f({ regen: 1.4 }) }),
])
// save.refits maps a tier number to the upgrade picked there
export const fitted = (refits, tier) => Object.entries(refits).filter(([t]) => +t < tier).map(([, id]) => id)
export const fitOf = ids => f(REFITS.filter(r => ids.includes(r.id)).reduce((a, r) => ({ ...a, ...r.gives }), STOCK))
// Three to choose from, never one that is already fitted
export const offers = (refits, tier) => { const had = fitted(refits, tier); return REFITS.filter(r => !had.includes(r.id)).slice(0, 3) }
// Players who were further along before upgrades existed get one for each tier they have finished
export const backfill = (refits, tier) => Array.from({ length: tier }, (_, i) => i).reduce((a, i) => (a[i] ? a : f({ ...a, [i]: REFITS.find(r => !Object.values(a).includes(r.id)).id })), refits)
