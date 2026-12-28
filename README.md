# Shadow Wanderer

A dark fantasy pixel-art RPG habit tracker website. Your daily habits are quests; finishing them earns XP, skill XP and gold.

## Play it

Download the repository (Code, then Download ZIP), unzip it, and open `index.html` in a browser. There is nothing to install or build. You need an internet connection for PixiJS and the fonts, which load from a CDN.

The first page is the town you are bringing back. Each quest you finish gives XP, gold and one spark, and sparks rebuild the town one repair at a time. The great fire is lit in the adventure; the street lanterns can be rebuilt after it, and Silas's market once he is home. The Keeper's lights, Garrick's forge and the houses wait for stages that aren't built yet. A quest can be skipped for a day; it still counts as unfinished.

To put it online with GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

Progress is saved in your browser's localStorage. Each address (and the file on your disk) has its own save. Use Settings, Download save to back it up or move it.

## The adventure (preview)

**Stage 1, The Last Hearth.** A new adventure begins in an empty village whose great fire has gone out. Puff, your small friend, flies with you. The fire only burns real effort: every quest you finish gives one spark, and one spark lights it.

**Stage 2, Whispering Woods.** The road opens when the fire is lit and you are Level 2. An adventure saved before the village existed carries on where it was, and can walk back to the village from the west end of the woods. At the end of the king's road waits the Whisperer. The broken bridge beyond it is where Stage 3 will begin; it isn't built yet.

To look around without the quests, turn on Settings, Open all stages.

The woods are a connected region to explore. The road from the ruined shrine to the old watch fire opens first, with three fights and a hidden path. Lighting the watch fire opens the rest: a gorge crossed by a broken aqueduct, a drowned village, the king's road, a locked crypt, a dangerous den and rooms that are not on any sign. Choose Adventure in the menu, or the button under Next stage. It needs a keyboard and is hidden on phones.

The adventure gives no XP and no gold; those come only from quests. What you find and open is kept in its own record (`shadow-wanderer-adventure`), saved as you go, and is part of Download save. If you fall, you wake at the last fire where you rested. Resting also brings back the common enemies. Gravecaps, void shards and old iron are kept for later: nothing uses them yet.

A and D or the arrows move, Space jumps, J strikes (hold for a heavy blow), K sends Puff, L or Shift rolls, Q switches between walking and running, S drops through roots in the road, E uses what is in front of you (doors, chests, fires, writing, people), Escape pauses and shows the stage's map and what you carry.

## Where things are

| Path | What it holds |
|---|---|
| `js/core/data.js` | Quests, skills, prices, XP curve, titles, repairs and their cost in sparks, stages, what Puff says. Start here to change the balance |
| `js/core/game.js` | The rules: completing, skipping, undoing, sparks and repairs, streaks, chest, shop |
| `js/core/store.js` | Saving, loading and repairing the save |
| `js/art/` | `town`: the owner's town paintings, cut into layers, and the sprites for each level. `icons` and `painter`: art painted by code, and color ramps |
| `js/scene.js` | The living town: every repair, person and flame laid over the paintings |
| `js/fx.js` | Effects over the whole page: breaking seals, flying energy, coins, embers |
| `js/audio.js` | Music and sound effects, made with Web Audio |
| `js/rpg/` | The adventure, loaded when first opened: `land` (ground heights, ledges, where fights, enemies, doors and finds stand), `combat` (movement, damage, enemies, what is taken and opened), `poses` (animation), `actors` and `figures` (character art), `hearth`, `shrine`, `woods` and `wilds` (scenery), `story` (every spoken line), `room` (camera, light, effects, conversations, controls) |
| `js/ui/`, `js/main.js` | The interface, and what connects everything |
| `css/` | `base` (colors, type), `layout` (columns, mobile), `components`, `rpg` (adventure) |
| `tests/index.html` | Open in a browser to check the rules |

To add a cloak or spirit color: add its ramp in `js/art/painter.js` and an item in `js/core/data.js`.
