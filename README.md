# Shadow Wanderer

A dark fantasy pixel-art RPG habit tracker website. Your daily habits are quests; finishing them earns XP, skill XP and gold.

## Play it

Download the repository (Code, then Download ZIP), unzip it, and open `index.html` in a browser. There is nothing to install or build. You need an internet connection for PixiJS and the fonts, which load from a CDN.

To put it online with GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

Progress is saved in your browser's localStorage. Each address (and the file on your disk) has its own save. Use Settings, Download save to back it up or move it.

## Whispering Woods (preview)

A stretch of road from the ruined shrine to the old watch fire, with three fights and a hidden path. Choose Adventure in the menu, or Enter Whispering Woods on the Sanctum scene. It needs a keyboard and is hidden on phones. It gives no rewards and changes nothing in your save.

A and D or the arrows move, Space jumps, J strikes (hold for a heavy blow), K sends the Void Spirit, L or Shift rolls, Q switches between walking and running, S drops through roots in the road, E uses what is in front of you, Escape pauses.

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
| `js/rpg/` | The adventure, loaded when first opened: `land` (ground heights, ledges, where fights and landmarks stand), `combat` (movement, damage, waves), `poses` (animation), `actors` (character art), `shrine` and `woods` (scenery), `room` (camera, light, effects, controls) |
| `js/ui/`, `js/main.js` | The interface, and what connects everything |
| `css/` | `base` (colors, type), `layout` (columns, mobile), `components`, `rpg` (adventure) |
| `tests/index.html` | Open in a browser to check the rules |

To add a cloak or spirit color: add its ramp in `js/art/painter.js` and an item in `js/core/data.js`.
