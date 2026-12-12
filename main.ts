// Ember & Tide — The Last Lighthouse (Node 22, standard library only).
// Hand-in program for the make.fun roguelike deckbuilder bounty: copies game/
// and screenshots/ beside this file into the output directory and writes
// dossier.json with the vendored make.fun library, then prints a dossier of
// the game so a local run shows exactly what was handed in.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GAME_BLURB = [
  'EMBER & TIDE — The Last Lighthouse',
  'A roguelike deckbuilder: keeper Wren climbs a drowned causeway of branching',
  'rooms (foes, elites, rests, a shell trader, omens), drafting cards into a',
  'growing deck of fire and lantern-light, reading enemy intents, and facing',
  'the Mother of Tides — a two-phase boss who summons servants — at the top.',
  '27 cards, 8 relics, 3 potions, 9 foe kinds, seeded runs, generated',
  'WebAudio sea-wind and effects, hand-drawn SVG art, keyboard + mouse,',
  'fully offline static files under game/.',
];

function listFiles(dir: string, prefix = ''): { path: string; bytes: number }[] {
  const rows: { path: string; bytes: number }[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) rows.push(...listFiles(full, rel));
    else rows.push({ path: rel, bytes: statSync(full).size });
  }
  return rows;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps mirror the scorer's gate so a local run refuses exactly what it would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(GAME_BLURB.join('\n'));
  console.log('\nHanded in:');
  for (const f of listFiles(join(out, 'game'), 'game')) console.log(`  ${f.path} (${f.bytes} bytes)`);
  for (const f of listFiles(join(out, 'screenshots'), 'screenshots')) console.log(`  ${f.path} (${f.bytes} bytes)`);
  console.log(`  dossier.json (${Buffer.byteLength(dossier)} bytes)`);
  console.log('Play it locally with: node serve.ts  (then open the printed address)');
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else throw err;
}
