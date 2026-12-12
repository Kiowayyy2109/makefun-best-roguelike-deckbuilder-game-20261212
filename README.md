# Canting & Cloth — The Indigo Ascent

![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Kiowayyy2109/makefun-best-roguelike-deckbuilder-game-20261212/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Kiowayyy2109/makefun-best-roguelike-deckbuilder-game-20261212/reward.svg)

Entry for the make.fun bounty
[best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

A roguelike deckbuilder set in a batik dye house at night. You are the Weaver,
climbing a branching cloth map of dye vats, pigment stalls, drying racks and
elite weavers, drafting cards from 28 original designs, collecting 10 relics
and potions, and reading every enemy's intent before it strikes — until the
road ends at the Deep Vat and Nila, Mother of the Deep Vat.

- Turn-based combat: 5-card hand, 3 Energy, draw/discard/exhaust piles, Block,
  Vulnerable / Weak / Poison / Strength / Dexterity / Thorns, enemy intents
  with exact damage numbers.
- 9-floor branching map: battles, elites, rest sites (heal or upgrade), a
  shop (cards, relic, potion, card removal), story events, and a boss.
- 28 cards with rarities and upgrades, 9 enemy kinds, 2 elites, 1 boss.
- Procedural canvas art (kawung motifs, indigo and wax gold), WebAudio
  gamelan-tinged synth SFX and ambient music, seeded runs.
- Keyboard + mouse: click cards and targets, 1–9 to play, Space ends the
  turn, D deck viewer, H help, M mute.

Static files under `game/`, zero dependencies, no network requests. Open
`game/index.html` in a desktop browser to play. `main.ts` hands the game in:
it copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the kit's `buildDossier`.

Source layout (`game/src/`): `config.js` palette and constants, `random.js`
seeded RNG, `cards.js` card/relic/potion definitions, `combat.js` battle
rules and enemies, `map.js` the cloth map, `render.js` all drawing,
`audio.js` procedural sound, `input.js` mouse/keyboard, `shots.js`
screenshot staging, `main.js` state and screen flow.
