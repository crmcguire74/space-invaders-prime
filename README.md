# 🚀 Space Invaders Prime

Modern VR Space Battle

A first-person 3D space shooter for the browser, with optional VR through WebXR. Seven tiers, one 47-minute countdown. The story is in [story/STORY.md](story/STORY.md).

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
4. Press **Enter VR**. Sit facing forward. Press the left stick to recentre.

## 🎮 Controls

| Action | Mouse and keyboard | Gamepad | VR controllers |
| --- | --- | --- | --- |
| Steer | Mouse or arrow keys | Left stick | Right stick |
| Laser | Left click or Space | Right trigger or A | Right trigger |
| Missile | Right click or F | Right bumper or X | Left trigger |
| EMP | E | Y or left bumper | A |
| Boost | Shift | Left trigger | Either grip |
| Throttle | W and S | Right stick, up and down | Left stick, up and down |
| Roll | A and D | Right stick, sideways | Left stick, sideways |
| Next target | T | B | B |
| Cockpit or chase view | C | View | Cockpit only |
| Pause | Esc | Menu | X |

Phones and tablets get on-screen controls.

## 🗂 What is where

| Folder | Contents |
| --- | --- |
| `src/core` | Pure rules and maths: frozen values in, new values out |
| `src/data` | Ships, tiers, dialogue, difficulty. Change balance here |
| `src/engine` | Rendering, particles, sound, input, WebXR |
| `src/game` | Levels, enemy behaviour, missions, the simulation |
| `src/ui` | HUD, cockpit screens, menus |
| `public/assets` | What the game loads: 44 GLB models, 8 panoramas (8K and 4K), textures |
| `assets/source` | One Blender file with every model and planet |
| `assets/planets` | Six textured planets as GLB |
| `assets/renders` | Model and panorama sheets |
| `tools` | Scripts that build the models and panoramas, and the playtest bot |

The simulation and particle pools change objects in place, because copying thousands of them each frame would cost frame rate. Everything else is immutable.

## 🧪 Checks

```bash
npm test
node tools/playtest/flow.mjs /tmp
node tools/playtest/vr.mjs /tmp
node tools/playtest/play.mjs 0:0 3:1
node tools/playtest/perf.mjs
```

The playtest scripts need Chrome, and the dev server at the address in `GAME_URL` (default `http://localhost:5189/`).
