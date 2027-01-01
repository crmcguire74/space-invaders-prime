// 📣 Short radio calls that react to what is happening. Each is said at most once every few seconds
const E = 'ECHO', V = 'VOSS'
const say = (...lines) => Object.freeze(lines.map(([who, text]) => Object.freeze({ who, text })))

export const BARKS = Object.freeze({
  wave: say([E, 'Wave clear. More on the way.'], [E, 'That is the last of them. For about ten seconds.']),
  kill: say([V, 'Good kill!'], [E, 'Nicely done, Rook.'], [E, 'Another one down.'], [V, 'That is how we do it!']),
  streak: say([E, 'You are enjoying this. So am I.'], [V, 'Somebody is showing off out there. Keep doing it.']),
  station: say([V, 'Ringhold is at half strength. Get those drones off us!']),
  hull: say([E, 'Hull is critical. Break off and let the shields recover.'], [E, 'Rook, I would prefer not to explode.']),
  missile: say([E, 'Missile inbound. Break hard, or use the pulse.']),
  astray: say([E, 'We are leaving the fight. Turn back, Rook.']),
  lost: say([V, 'Peregrine? Peregrine, respond!']),
})
export const HOMECOMING = say([E, 'Rook. You are eleven degrees off the runway.'])
