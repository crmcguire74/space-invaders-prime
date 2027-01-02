# 🚀 Space Invaders Prime

Modern VR Space Battle

A 3D space shooter for the browser, in first or third person, with optional VR through WebXR. Ten tiers, one 47-minute countdown. The story is in [story/STORY.md](story/STORY.md).

## ▶️ Run it

```bash
npm install
npm run dev
```

Open the address it prints. `npm run build` writes the finished site to `dist/`, which any static host can serve.

## 🥽 Play in VR

Browsers only offer VR on `localhost` or HTTPS.

1. Run `npm run vr`. It prints a Network address starting with `https://`.
2. With the headset on the same Wi-Fi, open that address in its browser.
3. The certificate is made locally, so the browser warns once. Choose to continue.
4. Press **Enter VR**. Sit facing forward. Press either thumbstick in to recentre.
5. If the cockpit feels too big or too small, change **VR cockpit size** under Settings.

## 🎮 Controls

| Action | Mouse and keyboard | Gamepad | VR controllers |
| --- | --- | --- | --- |
| Steer | Move the mouse, or arrow keys. Let go to fly straight | Left stick | Right stick |
| Laser | Left click or Space | Right trigger or A | Right trigger |
| Missile | Right click or F | Right bumper or X | Left trigger |
| EMP | E | Y or left bumper | A |
| Boost | Shift | Left trigger | Either grip |
| Throttle | W and S | Right stick, up and down | Left stick, up and down |
| Roll | A and D | Right stick, sideways | Left stick, sideways |
| Find: turn to an enemy. Press again for the next one | T | B | B |
| Power to engines, guns, shields, or even | 1, 2, 3, 4 | D-pad left, up, right, down | Y steps through them |
| First or third person | C | View | First person only |
| Key hints | H | | |
| Skip flight training | Enter | | Pause menu |
| Pause | Esc | Menu | X |

Phones and tablets get on-screen controls.

The first launch starts with a one-minute flight training that teaches each control and waits for you to do it. Replay or skip it from the tier 1 briefing, or under Settings. **Power.** Engines make you faster and refill energy sooner. Guns fire faster and hit harder. Shields come back sooner and quicker. Each one weakens the others.

**Finding your way.** One big arrow points to what matters next: red for an enemy, gold for your goal. The line under the top of the sight says what to do about it. On the center screen you are the white arrow and up is straight ahead.

**What you can shoot.** Everything marked red or gold. Asteroids and debris break apart too, and some hide supplies. Large wrecks, stations and the cruisers on the horizon cannot be destroyed. Rest the sight on something to see which it is.

**Aces.** Red fighters with an energy shield over the hull. An EMP drops the shield at once. They roll away when you get behind them, and always leave supplies.

**Story scenes.** Short 3D scenes play on the title screen, at the start, and around every tier. Space, Esc or a click skips one, and so does the trigger or A in a headset. In VR the view holds still inside each shot, for comfort. Turn them off with **Story scenes** under Settings.

**The cockpit.** The light strips are blue when all is calm, orange under boost, green or red for shifted power, and bright red when the hull is hit. The hologram on the left is the ship or target you have locked. The one on the right moves when someone talks on the radio.

**Upgrades.** Pick one after each tier. It stays fitted for the tiers that follow. The list is in `src/data/refits.js`.

Each briefing lists the mission goals, and lets you choose first or third person.

## 🗂 What is where

| Folder | Contents |
| --- | --- |
| `src/core` | Pure rules and maths: frozen values in, new values out |
| `src/data` | Ships, tiers, dialogue, difficulty. Change balance here |
| `src/engine` | Rendering, particles, sound, input, WebXR |
| `src/game` | Levels, enemy behaviour, missions, the simulation |
| `src/ui` | HUD, cockpit screens, menus |
| `public/assets` | What the game loads: 53 GLB models, 11 panoramas (8K and 4K), textures |
| `assets/source` | One Blender file with every model and planet |
| `assets/planets` | Six textured planets as GLB |
| `assets/renders` | Model and panorama sheets |
| `public/assets/voices` | One clip per spoken line, recorded with ElevenLabs |
| `public/assets/sfx` | Recorded sound effects and loops, made with ElevenLabs |
| `assets/source/voices`, `assets/source/sfx` | The original takes |
| `tools` | Scripts that build the models, panoramas, voice clips and sound effects, and the playtest bot |

Places live in `src/game/worlds.js` and `frontier.js`, and the moving life in them in `dressing.js`. Story scenes are lists of shots in `src/game/scenes.js`, played by `cine.js`.

The simulation and particle pools change objects in place, because copying thousands of them each frame would cost frame rate. Everything else is immutable.

## 🎙 Changing a line

Damage shows in `src/engine/damage.js` (shield ripple, burns, smoke, cockpit sparks) and in the life bars of `src/ui/hud.js`. `node tools/playtest/hits.mjs <folder>` takes fixed hits and saves pictures of each state.

Sound effects work the same way: put a take in `assets/source/sfx` and run `node tools/audio/sounds.mjs`. Volumes and distances live in the `MIX` table in `src/engine/audio.js`. A missing effect falls back to a synthesized one.

Dialogue lives in `src/data/tiers.js`, `training.js` and `barks.js`. A line without a recording still shows as a subtitle. To add a recording, put the new take in `assets/source/voices`, list it in `tools/audio/voices.mjs`, and run `node tools/audio/voices.mjs` (needs ffmpeg).

## 🧪 Checks

```bash
npm test
node tools/playtest/flow.mjs /tmp
node tools/playtest/train.mjs /tmp
node tools/playtest/vr.mjs /tmp
node tools/playtest/play.mjs 0:1 3:1
node tools/playtest/perf.mjs
node tools/playtest/scenes.mjs /tmp title:0:3 in2:0:3 out8:0:2   # scene:shot:seconds
```

The playtest scripts need Chrome, and the dev server at the address in `GAME_URL` (default `http://localhost:5189/`).
