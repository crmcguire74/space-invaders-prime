// 🎓 Flight training: one small step at a time, and each step waits for the player to do it
const E = 'ECHO', f = Object.freeze
const step = (id, title, tip, keys, text) => f({ id, title, tip, keys: f(keys), line: f({ who: E, text }) })
// keys holds the wording for each way of playing: mouse, touch, pad, xr
export const TRAINING = f([
  step('steer', 'Steer', 'Put your sights on the gold marker', { mouse: 'Move the mouse', touch: 'Drag the left stick', pad: 'Left stick', xr: 'Right thumbstick' }, 'First, steering. Bring your sights onto the gold marker.'),
  step('find', 'Find enemies', 'The big arrow points to them. This button turns the ship that way', { mouse: 'Press T', touch: 'Tap Find', pad: 'Press B', xr: 'Press B' }, 'Somebody behind us. Press find, and I will turn us toward them.'),
  step('boost', 'Boost', 'Hold it until the bar fills', { mouse: 'Hold Shift', touch: 'Hold Boost', pad: 'Hold left trigger', xr: 'Hold either grip' }, 'Good. Now hold the boost. It will get you out of trouble, or into it.'),
  step('fire', 'Lasers', 'Destroy the three practice drones', { mouse: 'Hold left click or Space', touch: 'Hold Fire', pad: 'Hold right trigger', xr: 'Hold right trigger' }, 'Practice drones ahead. Hold the trigger until they stop being drones.'),
  step('missile', 'Missile', 'Aim at the drone, wait for the red ring, then launch', { mouse: 'Right click or F', touch: 'Tap Missile', pad: 'Right bumper', xr: 'Left trigger' }, 'Keep this one in your sights until the lock tone. Then fire a missile.'),
  step('emp', 'EMP pulse', 'It wipes out every shot near you', { mouse: 'Press E', touch: 'Tap EMP', pad: 'Press Y', xr: 'Press A' }, 'Now the pulse. It wipes out every shot near us. Try it once.'),
  step('view', 'Your view', 'Switch between first person and third person', { mouse: 'Press C', touch: 'Tap View', pad: 'Press Back' }, 'You can fly from the cockpit, or from behind the ship. Switch whenever you like.'),
])
export const TRAINED = f({ who: E, text: 'Checks complete. You are now slightly more qualified than I am.' })
