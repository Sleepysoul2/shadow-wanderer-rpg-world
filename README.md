# Shadow Wanderer

A dark fantasy pixel-art RPG habit tracker website. Your daily habits are quests; finishing them earns XP, skill XP and gold.

## Play it

Download the repository (Code, then Download ZIP), unzip it, and open `index.html` in a browser. There is nothing to install or build. You need an internet connection for PixiJS and the fonts, which load from a CDN.

To put it online with GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

Progress is saved in your browser's localStorage. Each address (and the file on your disk) has its own save. Use Settings, Download save to back it up or move it.

## The combat room (preview)

Choose Adventure in the menu, or Enter Whispering Woods on the Sanctum scene. It needs a keyboard and is hidden on phones. It gives no rewards and changes nothing in your save.

A and D or the arrows move, Space jumps, J strikes (hold for a heavy blow), K sends the Void Spirit, L or Shift rolls, E kneels at the shrine, Escape pauses.

## Where things are

| Path | What it holds |
|---|---|
| `js/core/data.js` | Quests, skills, prices, XP curve, titles, spirit lines. Start here to change the balance |
| `js/core/game.js` | The rules: completing, undoing, streaks, chest, shop |
| `js/core/store.js` | Saving, loading and repairing the save |
| `js/art/` | The pixel art, painted by code: character, spirit, scenery, icons, panels and frames, color ramps |
| `js/scene.js` | The animated PixiJS scene: idle motion, fire, fog, particles and the Wanderer's surge |
| `js/fx.js` | Effects over the whole page: breaking seals, flying energy, coins, embers |
| `js/audio.js` | Music and sound effects, made with Web Audio |
| `js/rpg/` | The combat room, loaded when first opened: `combat` (rules, damage, waves), `poses` (animation), `actors` (character art), `shrine` (scenery), `room` (camera, light, effects, controls) |
| `js/ui/`, `js/main.js` | The interface, and what connects everything |
| `css/` | `base` (colors, type), `layout` (columns, mobile), `components`, `rpg` (combat room) |
| `tests/index.html` | Open in a browser to check the rules |

To add a cloak or spirit color: add its ramp in `js/art/painter.js` and an item in `js/core/data.js`.
