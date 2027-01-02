// 📖 The story as data. Each tier is an environment plus an ordered list of stages.
const E = 'ECHO', V = 'VOSS', M = 'MARROW', P = 'THE PRIME'
const say = (...lines) => Object.freeze(lines.map(([who, text]) => Object.freeze({ who, text })))

export const SPEAKERS = Object.freeze({ [E]: '#5fe3ff', [V]: '#ffd9a0', [M]: '#c9b6ff', [P]: '#ff5a44' })

export const PROLOGUE = say(
  [V, 'Twenty-two years ago the Invaders came to Haven. Then their command mind, the Prime, went silent, and the whole armada died in space.'],
  [V, 'We called it victory. Tonight the Prime woke up.'],
  [V, 'In forty-seven minutes its Crown Gate opens over forty million people. The fleet is too far out. You are not.'],
)

export const TIERS = Object.freeze([
  {
    id: 'ringfall', name: 'Ringfall', place: 'Haven orbit', clock: 47 * 60, music: { root: 45, bpm: 132, mood: 0 }, sound: 'battle',
    brief: "Founders' Day fireworks are going off over Haven when the first ones shoot back. Drones are pouring over Ringhold Station. Hold them off until the station guns are back.",
    env: { pano: 'haven_orbit', sun: { dir: [.62, .2, -.72], color: '#ffe2c0', power: 3.6 }, ambient: ['#5b78b8', '#1a2438', .55],
      planets: [{ map: 'haven', r: 6600, at: [-800, -7600, -4600], tilt: .5, air: '#4aa3ff', glow: 1.2 }, { map: 'shard', r: 420, at: [-5200, 3000, -6000], tilt: .2, glow: 2 }] },
    setup: 'station', start: [0, 40, 900], models: ['station', 'hornet', 'talon', 'bulwark'],
    stages: [
      { type: 'training', objective: 'Flight training', tip: 'Follow each step. Nothing can hurt you yet.',
        say: say([V, 'Peregrine, you are the only bird I have off the deck. Run your checks, and make it quick.'], [E, 'Hello, Rook. I am ECHO. I have four seconds of flight experience. Let us improve on that.']) },
      { type: 'waves', objective: 'Protect Ringhold Station', protect: true, tip: 'Shoot down 3 waves of drones. You lose if the station reaches 0%.',
        say: say([V, 'Hornets inbound, Rook. Your job is simple. Shoot down every drone before they break the station.'], [E, 'Three waves. If the station falls, we lose. Stay close to it.']),
        waves: [[['hornet', 4]], [['hornet', 6]], [['talon', 2], ['hornet', 4]]] },
      { type: 'waves', objective: 'Break the second wave', protect: true, tip: 'Shoot down 3 waves. The last one is a Bulwark gunship, so save missiles.',
        say: say([V, 'Guns are at sixty percent. Talons inbound, flying in pairs.'], [E, 'Lock on and use a missile. I have been looking forward to the missiles.']),
        guns: true, waves: [[['talon', 4]], [['talonace', 1], ['talon', 1], ['hornet', 6]], [['bulwark', 1], ['hornet', 3]]] },
    ],
    outro: say([V, 'Station guns are up. That was good flying.'], [E, 'Commander, the swarm was a screen. I hear something behind it. It is not a transmission, Rook. It is a countdown.']),
  },
  {
    id: 'shatterbelt', name: 'The Shatterbelt', place: 'The broken moon', clock: 41 * 60, music: { root: 43, bpm: 140, mood: 1 }, sound: 'machine',
    brief: "The shortest way to the signal runs through what is left of Haven's second moon. Hit the nav gates at full burn before the window shuts. Something in the rubble has been eating ships for twenty-two years.",
    env: { pano: 'shatterbelt', sun: { dir: [-.5, .32, -.8], color: '#ffc98f', power: 3.8 }, ambient: ['#7d8a8c', '#3a2618', .5],
      planets: [{ map: 'shard', r: 2600, at: [4200, -900, -7600], tilt: .6, glow: 3 }] },
    setup: 'belt', start: [0, 0, 300], models: ['navgate', 'watcher', 'sickle', 'devourer_head', 'devourer_body'],
    stages: [
      { type: 'gates', objective: 'Fly the nav gates', time: 42, bonus: 5, tip: 'Fly through 13 blue gates. Each one adds 5 seconds.',
        say: say([E, 'Nav gates are lit. Each one you hit buys us time. Use the boost.'], [V, 'Window is closing, Rook. Do not stop for anything.']),
        waves: { 4: [['watcher', 3]], 9: [['sickle', 3]] } },
      { type: 'boss', objective: 'Destroy the Devourer', kind: 'devourer', tip: 'Shoot the glowing segments, then the head.',
        say: say([E, 'The rubble is moving. Rook, that is not rubble.'], [V, 'Every ship we lost in there. That thing is why. Shoot the segments, then the head.']) },
    ],
    outro: say([E, 'There is a flight recorder in the wreckage. It belongs to Captain Dane Marrow.'], [V, 'Dane died at Ringfall. I watched him go.'], [E, 'The cockpit was empty, Commander.']),
  },
  {
    id: 'glasswater', name: 'Glasswater', place: 'The ice moon', clock: 37 * 60, music: { root: 42, bpm: 128, mood: 3 }, sound: 'wind',
    brief: "Marrow's recorder had a twin, and it has been calling from under the ice of Glasswater for twenty-two years. Follow his old beacons down the crevasse, and find out who else has been listening.",
    env: { pano: 'glasswater', shafts: .3, sun: { dir: [.75, .16, -.55], key: [.62, .5, -.3], color: '#d4ecff', power: 3.2 }, ambient: ['#86bde8', '#1b3f5c', 1], dust: ['#eaf7ff', 2], fog: ['#4f86a6', .00042], planets: [] },
    setup: 'glacier', start: [0, 90, 350], models: ['navgate', 'drillrig', 'flak', 'skitter', 'hornet', 'sickle'],
    stages: [
      { type: 'gates', objective: 'Follow the beacons', bonus: 0, noun: 'Next beacon', goTo: 'Fly through the beacon', label: 'BEACON', tip: 'Fly through 7 blue beacons. Take your time and listen.',
        say: say([E, 'Glasswater. His beacon has been calling from under this ice for twenty-two years.'], [V, 'And nobody heard it. I should have.']),
        hear: { 1: say([M, 'Marrow to Ringhold. I have lost my wing. I am going down on the ice.']), 3: say([M, 'Day four. Something is moving down there. It knows my name.']), 5: say([M, 'It is not going to kill me, Imani. It wants to learn how we fly.']) },
        waves: { 3: [['hornet', 3]], 5: [['sickle', 2]] } },
      { type: 'canyon', objective: 'Destroy the drill rigs', kind: 'rig', label: 'RIGS', targets: 3, start: [0, 110, -2750], tip: 'Destroy 3 gold drill rigs along the ice.',
        say: say([E, 'Three drill rigs. They have been digging him out.'], [V, 'Then let us ruin their work.']),
        waves: { 1: [['sickle', 2]], 2: [['sickleace', 1], ['hornet', 2]] } },
    ],
    outro: say([E, 'There is a cradle under the ice, Commander. It was built to hold one man. It is empty.'], [V, 'Then Dane is alive.'], [E, 'Something is.']),
  },
  {
    id: 'kharos', name: 'Kharos Descent', place: 'The red planet', clock: 33 * 60, music: { root: 40, bpm: 144, mood: 2 }, sound: 'wind',
    brief: 'A relay on Kharos is feeding power to the gate. Flak owns the sky, so go in under it. Follow the canyon, stay low, and bring down all three pylons.',
    env: { pano: 'kharos_surface', sun: { dir: [-.35, .28, -1], color: '#ffb27a', power: 3.4 }, ambient: ['#e08a5c', '#4a1c10', .9], dust: ['#ffb27a', .8], fog: ['#b0532a', .00042], planets: [] },
    setup: 'canyon', start: [0, 90, 350], models: ['pylon', 'flak', 'skitter', 'wraith'],
    stages: [
      { type: 'canyon', objective: 'Destroy the relay pylons', kind: 'pylon', label: 'PYLONS', targets: 3, tip: 'Stay low in the canyon and destroy 3 gold pylons.',
        say: say([E, 'Keep below the canyon rim. Above it, the flak will find us.'], [V, 'Three pylons. Follow the canyon and it will take you past every one.']),
        waves: { 1: [['wraith', 2]], 2: [['wraithace', 1], ['wraith', 1]] } },
    ],
    outro: say([E, 'Relay is down. The gate has lost a third of its power.'], [P, 'Small light. You brought it back to me.'], [E, 'Rook. It was not talking to you.']),
  },
  {
    id: 'veil', name: 'The Veil', place: 'The nebula', clock: 26 * 60, music: { root: 38, bpm: 126, mood: 3 }, sound: 'cabin',
    brief: 'Radar is blind inside the Veil. Wrecks of the old fleet hang in the fog, and some of them are not as dead as they look. Trust your eyes.',
    env: { pano: 'the_veil', sun: { dir: [.2, .35, -.9], color: '#e9b8ff', power: 2.6 }, ambient: ['#8a5fd0', '#1c2f60', .9], dust: ['#d9b0ff', 1.2], fog: ['#39205f', .00034],
      planets: [{ map: 'giant', r: 2300, at: [-5600, 1500, -7000], tilt: .35, air: '#c08cff' }] },
    setup: 'wrecks', start: [0, 0, 700], jam: true, models: ['wreck', 'mine', 'sickle', 'marauder', 'reaper'],
    stages: [
      { type: 'waves', objective: 'Survive the ambush', tip: 'Shoot down 3 waves. Radar is out, so look for them.',
        say: say([E, 'Sensors are jammed. I am sorry, Rook. I am as blind as you are.'], [V, 'Those wrecks are ours. I knew people on every one of them.']),
        waves: [[['sickle', 4]], [['marauder', 2], ['sickle', 3]], [['sickleace', 1], ['marauder', 2]]] },
      { type: 'boss', objective: 'Defeat the Reaper', kind: 'reaper', tip: 'Dodge its missiles and keep firing.',
        say: say([E, 'One contact. It is flying Academy patterns. Haven Academy patterns.'], [V, 'I know that turn. I taught with the man who invented it. Dane?'], [M, 'Peregrine. I cannot stop my hands. Do not let me win.']) },
    ],
    outro: say([M, 'It let go. Ten seconds, maybe less. Blockade codes, sending now.'], [M, 'Tell Imani I held the line.'], [V, 'He did. Keep flying, Rook.']),
  },
  {
    id: 'sunforge', name: 'The Sunforge', place: "The Prime's shipyard", clock: 22 * 60, music: { root: 37, bpm: 142, mood: 2 }, sound: 'machine',
    brief: "Marrow's codes open a door the Fleet never knew about: a shipyard, hung beside a star. A new dreadnought is being poured there tonight. Break the crucibles, then stop the ship before it leaves its cradle.",
    env: { pano: 'sunforge', sky: .2, shafts: .3, sun: { dir: [-.25, .10, -1], key: [-.7, .5, .25], color: '#ffb870', power: 4.6 }, ambient: ['#ff9d5c', '#4a1a10', 1.1], fill: 1.7, dust: ['#ffb070', 1.5], clouds: .45,
      planets: [{ map: 'shard', r: 900, at: [6200, 900, -2600], tilt: .5, glow: 3 }] },
    setup: 'forge', start: [0, 120, 1500], models: ['sovereign', 'gantry', 'crucible', 'marauder', 'talon', 'hammerhead'],
    stages: [
      { type: 'waves', objective: 'Clear the yard', tip: 'Shoot down 2 waves of guards.',
        say: say([E, 'It is building another dreadnought, Rook. Out of our dead ships.'], [V, 'Not today, it is not.']),
        waves: [[['talon', 3], ['marauder', 1]], [['talonace', 1], ['hammerhead', 1]]] },
      { type: 'targets', objective: 'Break the crucibles', kind: 'crucible', label: 'CRUCIBLES', escort: [['talon', 2]], every: 26, tip: 'Destroy 4 gold crucibles of molten metal.',
        say: say([E, 'Four crucibles feed the yard. Break them, and the metal stops.']) },
      { type: 'targets', objective: 'Stop the dreadnought', kind: 'engine', label: 'ENGINES', launch: 90, escort: [['marauder', 1]], every: 34, time: 120, late: 'The dreadnought got away.', tip: 'Destroy its 3 gold engines before it leaves the yard.',
        say: say([E, 'It is leaving early. Three engines, Rook. I suggest none.']) },
    ],
    outro: say([V, 'Every plate on that thing used to be one of ours.'], [E, 'The Prime felt that, Rook. I know, because I felt it too.']),
  },
  {
    id: 'ironline', name: 'The Iron Line', place: 'Enemy territory', clock: 18 * 60, music: { root: 36, bpm: 138, mood: 4 }, sound: 'battle',
    brief: 'The dreadnought Sovereign sits across the only road to the gate. Strip its four shield generators, then put everything you have into the bridge.',
    env: { pano: 'iron_line', sun: { dir: [-.7, .15, -.6], key: [-.75, .55, .5], color: '#ffb08c', power: 4.6 }, ambient: ['#d08878', '#4a2430', 1.5], fill: 2.2,
      planets: [{ map: 'ironmoon', r: 2500, at: [5200, -2300, -6800], tilt: .4, air: '#ff4a2a', glow: 2.2 }] },
    setup: 'dreadnought', start: [0, 60, 1000], models: ['sovereign', 'generator', 'flak', 'talon', 'hammerhead', 'ripsaw', 'bulwark'],
    stages: [
      { type: 'waves', objective: 'Break the picket line', tip: 'Shoot down 2 waves of heavy fighters.',
        say: say([V, 'Codes worked. They think you are one of theirs. That will last about four more seconds.'], [E, 'Three. Two. They know.']),
        waves: [[['hammerhead', 1], ['talonace', 2], ['talon', 1]], [['ripsaw', 2]]] },
      { type: 'targets', objective: 'Destroy the shield generators', kind: 'generator', label: 'GENERATORS', escort: [['talon', 3]], every: 24, tip: 'Destroy the 4 gold generators on the upper deck.',
        say: say([E, 'The Sovereign. Six hundred metres of bad intentions. Its shields run on four generators, along the upper deck.']) },
      { type: 'targets', objective: 'Destroy the command bridge', kind: 'bridge', escort: [['bulwark', 1]], every: 60, tip: 'Put everything you have into the gold tower.',
        say: say([V, 'Shields are down! Go for the tower!'], [E, 'Rook, I have been remembering things. The Prime did not go silent in the war. Part of it refused to fire on the evacuation ships.']) },
    ],
    outro: say([E, 'That part left. I was not built from its core, Rook. I am what walked away.'], [V, 'Then I am very glad you did. The road is open.']),
  },
  {
    id: 'crowngate', name: 'The Crown Gate', place: "The armada's door", clock: 9 * 60, music: { root: 41, bpm: 146, mood: 5 }, sound: 'battle',
    brief: 'The gate is already glowing. Four anchor nodes hold it open. Break them all. Then, before the ring collapses, fly through it the wrong way.',
    env: { pano: 'crown_gate', sun: { dir: [0, .3, -1], key: [.3, .7, .3], color: '#ffb884', power: 3 }, ambient: ['#c8663a', '#2a1020', .85],
      planets: [{ map: 'ironmoon', r: 1500, at: [-6800, -1200, -4200], tilt: .9, air: '#ff6a2a', glow: 2.5 }] },
    setup: 'gate', start: [0, 60, 1500], models: ['crowngate', 'anchor', 'crownguard', 'bastion', 'wraith'],
    stages: [
      { type: 'targets', objective: 'Destroy the anchor nodes', kind: 'anchor', label: 'ANCHORS', escort: [['crownguard', 1], ['wraith', 2]], every: 26, time: 210, tip: 'Destroy 4 gold anchors before time runs out.',
        say: say([V, 'I can see the gate from here, Rook. All of Haven can.'], [P, 'Small light. It was never yours. Bring it home.'], [E, 'I would like to decline.']) },
      { type: 'through', objective: 'Fly through the gate', time: 32, tip: 'Boost through the centre of the ring.',
        say: say([E, 'It is collapsing. If we leave, the Prime rebuilds it. If we go through, it ends tonight.'], [V, 'Rook, that is a one-way trip.'], [E, 'The Commander is correct. Shall we?']) },
    ],
    outro: say([E, 'The gate is shut. The armada is stranded on the far side of it.'], [E, 'So are we. So is the Prime.']),
  },
  {
    id: 'between', name: 'The Between', place: 'Inside the gate', clock: 6 * 60, music: { root: 39, bpm: 134, mood: 3 }, sound: 'machine',
    brief: 'The gate is shut behind you and the passage is folding up. It is made of memory, and some of it is yours. Follow the lights. Something is flying beside you, and it flies exactly like you do.',
    env: { pano: 'the_between', sky: .42, shafts: .2, sun: { dir: [0, .02, -1], key: [.3, .6, .5], color: '#ffc896', power: 2.8 }, ambient: ['#9a7bff', '#123a7a', 1.3], dust: ['#c0b0ff', 2], clouds: 0, planets: [] },
    setup: 'rift', start: [0, 0, 300], models: ['hornet', 'watcher'],
    stages: [
      { type: 'gates', objective: 'Ride the passage', bonus: 0, free: true, noun: 'Next light', goTo: 'Hold boost and follow the light', label: 'LIGHT', tip: 'Fly through 10 rings of light. Boost never runs out here.',
        say: say([E, 'We are inside the gate. There is no distance here, Rook. Only what it remembers.']),
        hear: { 3: say([P, 'I remember the first ship I burned. It sang.']), 6: say([E, 'That memory is mine. Nine evacuation ships. I was told to fire, and I did not.']) },
        waves: { 4: [['watcher', 2]], 7: [['hornet', 3]] } },
      { type: 'boss', objective: 'Defeat the Mirror', kind: 'mirror', tip: 'It is a dark copy of your ship. Press Find, then fire.',
        say: say([E, 'Rook, that ship is us. It has every move you have made tonight.'], [P, 'You taught it well, small light.']) },
    ],
    outro: say([E, 'It flew just like you. It only lacked someone to talk to.'], [E, 'I can see the end of the passage. Something is looking back.']),
  },
  {
    id: 'prime', name: 'Prime', place: 'The machine world', clock: 3 * 60, music: { root: 33, bpm: 152, mood: 6 }, sound: 'machine',
    brief: 'There is a tunnel, and at the end of it an eye the size of a cathedral. Three minutes of power left. End it.',
    env: { pano: 'machine_world', sun: { dir: [0, .25, -1], key: [.2, .7, .5], color: '#ff9a78', power: 2.6 }, ambient: ['#b04a3c', '#2b1216', 1.1], dust: ['#ff9a6a', .9], fog: ['#1c0705', .0002], planets: [] },
    setup: 'core', start: [0, 0, 60], models: ['tunnel', 'barrier', 'prime', 'prime_shell', 'hornet', 'watcher', 'talon'],
    stages: [
      { type: 'tunnel', objective: 'Reach the core', tip: 'Steer through the gaps in the barriers.', waves: { 1: [['hornet', 3]], 2: [['watcher', 3]], 3: [['talon', 2]] },
        say: say([E, 'I know this place. Left at the reactor. That was a joke. There is only forward.'], [P, 'You are carrying my conscience in a toy. Give it back.']) },
      { type: 'boss', objective: 'Destroy the Prime', kind: 'prime', tip: 'Break 4 armour plates, then hit the eye when it opens.',
        say: say([E, 'There it is. Four armour quarters. Crack them, and the eye is open to us.']) },
      { type: 'escape', objective: 'Get out', time: 26, tip: 'Hold boost and follow the tunnel back out.',
        say: say([V, 'Rook, the whole world is coming apart! Full burn, get out of there!']) },
    ],
    outro: say(),
  },
].map(Object.freeze))

// 🎭 Lines fired by the bosses
export const MARROW_BEATS = Object.freeze({
  fight: say([M, 'It is showing me your next move. Do something stupid. Now.']),
  hand: say([M, 'I can feel my left hand again. Keep shooting, Rook.']),
})
export const MIRROR_BEATS = Object.freeze({
  fight: say([E, 'It only knows what you have already done. So do something new.']),
})
export const PRIME_BEATS = Object.freeze({
  open: say([P, 'I remember every star I ever put out. Yours will not take long.'], [E, 'The eye opens when it fires. Hit it then.']),
  final: say([E, 'It is sealing the eye. Rook, it wants me back. So I am going to let it have me.'], [V, 'ECHO, no.'], [E, 'You asked what I used to be. I would rather be what I was with you. Fire, Rook.']),
})
export const CODA = Object.freeze([
  'The Peregrine falls out of a dying gate into the Haven sunrise.',
  'On Ringhold Station, Imani Voss counts one ship on the scope, and has to sit down.',
  'The cockpit is very quiet.',
  'Then a light on the console blinks. Once. Twice.',
  '"Rook. You are eleven degrees off the runway."',
])
