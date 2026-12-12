# Ember & Tide — The Last Lighthouse

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/cocolats18-svg/best-roguelike-deckbuilder-game-20261212-1600-entry/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/cocolats18-svg/best-roguelike-deckbuilder-game-20261212-1600-entry/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A complete, original roguelike deckbuilder that plays offline in a desktop browser.

The sea has learned to hate the light. Keeper **Wren** climbs the drowned causeway
with a deck of fire, oil and stubbornness — choosing branching rooms (foes, elites,
rests, a shell trader, omens), drafting cards after every fight, collecting relics
and potions, reading each enemy's intent, and facing the **Mother of Tides**, a
two-phase boss who summons servants from the deep, at the top of the map.

## Play

```sh
node serve.ts          # serves game/ — open the printed address in Chrome
```

Or serve `game/` with any static HTTP server. No build step, no network requests:
every file the game loads lives under `game/`, art is hand-drawn inline SVG and
sound is generated WebAudio (sea-wind bed + synthesized effects).

**Controls:** mouse, or keys `1`–`9` to play cards, `Space`/`E` to end the turn,
`D` to view the deck, `M` to mute, `Esc` for the menu. Click a card, then a foe,
to aim targeted cards. Runs are seeded — the seed shows in the top bar and can be
set on the title screen.

## What's inside

- 27 distinct cards (attacks, skills, powers) with Burn / Dimmed / Exposed / Kindled
  statuses, upgrades, exhaust, draw and energy combos
- 9 foe kinds with visible intents, 2 elites, and a two-phase summoning boss
- Branching 8-floor map ending in the boss room; card-reward drafts, rest sites,
  a shop (buy / remove / potions), and story events
- 8 relics, 3 potions, seeded RNG, pause menu, victory/defeat screens, restart

## Layout

- `main.ts` — hand-in program (Node 22): copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `game/` — the playable game (`index.html`, `style.css`, `src/` modules split by job:
  `data.js` tables, `art.js` SVG art, `audio.js` generated sound, `main.js` engine + UI)
- `screenshots/` — real renders of the game (title, combat, map)
- `shots.json` — deterministic screenshot staging queries (`?shot=start|play|end`)

## Hand in / verify

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.
