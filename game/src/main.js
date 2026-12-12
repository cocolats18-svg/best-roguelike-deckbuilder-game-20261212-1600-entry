// Ember & Tide — The Last Lighthouse. A roguelike deckbuilder:
// guide keeper Wren up the drowned causeway, build a deck of fire and
// lantern-light, and face the Mother of Tides before the lamp goes out.
import { CARDS, STARTER_DECK, REWARD_POOL, ENEMIES, RELICS, POTIONS } from './data.js';
import { glyph, creatureArt, keeperArt, lighthouseScene } from './art.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';

const app = document.getElementById('app');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

// ---------- seeded RNG (mulberry32) ----------
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = makeRng(1);
const ri = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = arr => arr[Math.floor(rng() * arr.length)];
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

// ---------- run state ----------
let S = null; // whole game state
function newRun(seed) {
  rng = makeRng(seed);
  S = {
    screen: 'map', seed, hp: 72, maxHp: 72, shells: 60,
    deck: STARTER_DECK.map(id => ({ id, up: false })),
    relics: [], potions: ['saltwater'],
    map: genMap(), pos: null, floor: -1,
    combat: null, reward: null, shop: null, event: null,
    paused: false, showDeck: false, picker: null, log: '',
    stats: { fights: 0, cardsPlayed: 0, dmgDealt: 0, floors: 0 },
    over: null,
  };
}
const NODE_META = {
  combat: { label: 'Foe', icon: 'flame' }, elite: { label: 'Elite', icon: 'anchor' },
  rest: { label: 'Rest', icon: 'moon' }, shop: { label: 'Trader', icon: 'shell' },
  event: { label: 'Omen', icon: 'star' }, boss: { label: 'THE TIDE', icon: 'drop' },
};
function genMap() {
  const floors = 8, nodes = [];
  for (let f = 0; f < floors; f++) {
    const cols = f === 0 ? [1] : [0, 1, 2];
    for (const c of cols) {
      let type = 'combat';
      if (f > 0) {
        const r = rng();
        if (f === floors - 1) type = c === 1 ? 'rest' : (r < 0.5 ? 'shop' : 'combat');
        else if (r < 0.42) type = 'combat';
        else if (r < 0.54 && f >= 2) type = 'elite';
        else if (r < 0.70) type = 'event';
        else if (r < 0.85) type = 'rest';
        else type = 'shop';
      }
      nodes.push({ id: f + '-' + c, floor: f, col: c, type, done: false, next: [] });
    }
  }
  nodes.push({ id: 'boss', floor: floors, col: 1, type: 'boss', done: false, next: [] });
  for (const n of nodes) {
    if (n.type === 'boss') continue;
    const nf = n.floor + 1;
    n.next = nodes.filter(m => m.floor === nf && Math.abs(m.col - n.col) <= 1).map(m => m.id);
    if (!n.next.length) n.next = nodes.filter(m => m.floor === nf).map(m => m.id);
  }
  return nodes;
}
const nodeById = id => S.map.find(n => n.id === id);
function availableNodes() {
  if (!S.pos) return S.map.filter(n => n.floor === 0);
  return nodeById(S.pos).next.map(nodeById).filter(n => !n.done);
}
const hasRelic = id => S.relics.includes(id);

// ---------- combat setup ----------
function spawnFoe(kind, floorScale) {
  const base = ENEMIES[kind];
  const hp = ri(base.hp[0], base.hp[1]) + (floorScale || 0);
  return { kind, name: base.name, hp, maxHp: hp, block: 0, burn: 0, dim: 0, expose: 0, str: 0,
           moveIdx: ri(0, base.moves.length - 1), intent: null, dead: false, boss: !!base.boss, elite: !!base.elite, phase2: false };
}
function chooseIntent(foe) {
  const moves = ENEMIES[foe.kind].moves;
  foe.intent = moves[foe.moveIdx % moves.length];
  foe.moveIdx++;
}
function startCombat(node) {
  const f = node.floor;
  let kinds;
  if (node.type === 'boss') kinds = ['tide'];
  else if (node.type === 'elite') kinds = [pick(['kraken', 'wreckship'])];
  else if (f <= 1) kinds = [pick(['crab', 'gull', 'eel'])];
  else if (f <= 4) kinds = shuffle([pick(['crab', 'eel', 'urchin']), pick(['gull', 'siren', 'drowned'])]);
  else kinds = rng() < 0.4 ? shuffle([pick(['drowned', 'siren']), pick(['eel', 'urchin']), pick(['gull', 'crab'])])
                           : shuffle([pick(['drowned', 'siren', 'kraken' in ENEMIES ? 'urchin' : 'eel']), pick(['crab', 'eel', 'gull'])]);
  const foes = kinds.map(k => spawnFoe(k, node.type === 'combat' ? f : 0));
  foes.forEach(chooseIntent);
  if (hasRelic('stormbell')) foes.forEach(fo => { if (fo.elite || fo.boss) fo.burn += 4; });
  S.combat = {
    node, foes, turn: 1, energy: 3, maxEnergy: 3, block: hasRelic('brasskey') ? 6 : 0,
    kindle: 0, drawPile: shuffle(S.deck.map(c => ({ ...c }))), hand: [], discard: [], exhaust: [],
    selected: -1, busy: false, potionTarget: null,
    log: node.type === 'boss' ? 'The sea itself rises to snuff your lamp.' :
         node.type === 'elite' ? 'Something huge blocks the causeway!' : 'The tide sends its servants.',
  };
  if (hasRelic('whaleoil')) S.combat.energy += 1;
  drawCards(5 + (hasRelic('tidechart') ? 1 : 0));
  S.screen = 'combat'; S.stats.fights++;
  sfx.bell();
}
function drawCards(n) {
  const C = S.combat;
  for (let i = 0; i < n; i++) {
    if (!C.drawPile.length) { C.drawPile = shuffle(C.discard); C.discard = []; }
    if (!C.drawPile.length) return;
    if (C.hand.length >= 10) return;
    C.hand.push(C.drawPile.pop());
  }
  sfx.draw();
}

// ---------- card play ----------
function cardFx(card) {
  const base = CARDS[card.id], fx = { ...base.fx };
  if (card.up) { if (fx.dmg) fx.dmg += 3; if (fx.block) fx.block += 3; if (fx.burn) fx.burn += 2; }
  return fx;
}
function cardText(card) {
  const base = CARDS[card.id];
  if (!card.up) return base.text;
  const fx = cardFx(card), bits = [];
  if (fx.dmg) bits.push(`Deal ${fx.dmg}${fx.hits ? ' × ' + fx.hits : ''}${base.target === 'all' ? ' to ALL' : ''}.`);
  if (fx.block) bits.push(`Gain ${fx.block} Glow Shield.`);
  if (fx.burn) bits.push(`Apply ${fx.burn} Burn.`);
  if (fx.burnAll) bits.push(`Apply ${fx.burnAll} Burn to ALL.`);
  if (fx.draw) bits.push(`Draw ${fx.draw}.`);
  if (fx.energy) bits.push(`Gain ${fx.energy} Oil.`);
  if (fx.kindle) bits.push(`Gain ${fx.kindle} Kindled.`);
  if (fx.dim) bits.push(`Apply ${fx.dim} Dimmed.`);
  if (fx.dimAll) bits.push(`Dim ALL foes ${fx.dimAll}.`);
  if (fx.expose) bits.push(`Apply ${fx.expose} Exposed.`);
  if (fx.heal) bits.push(`Heal ${fx.heal}.`);
  if (fx.exhaust) bits.push('Exhaust.');
  return bits.join(' ');
}
function damageFoe(foe, raw, isBurn) {
  let dmg = raw;
  if (!isBurn && foe.expose > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked; dmg -= blocked;
  foe.hp -= dmg; S.stats.dmgDealt += dmg;
  floatNum(foe, dmg > 0 ? '-' + dmg : 'Blocked', dmg > 0 ? '#ffb08a' : '#a8dcff');
  if (foe.hp <= 0 && !foe.dead) { foe.dead = true; foe.hp = 0; sfx.splash(); }
  if (foe.boss && !foe.phase2 && foe.hp > 0 && foe.hp <= foe.maxHp / 2) {
    foe.phase2 = true; foe.str += 3;
    S.combat.log = 'The Mother of Tides SCREAMS — the water rises faster!';
    sfx.thunder(); sfx.bell();
  }
}
function playCard(handIdx, targetFoe) {
  const C = S.combat; if (!C || C.busy) return;
  const card = C.hand[handIdx]; if (!card) return;
  const def = CARDS[card.id];
  if (def.cost > C.energy) { C.log = 'Not enough Lantern Oil!'; render(); return; }
  if (def.target === 'foe' && !targetFoe) { C.selected = handIdx; sfx.click(); render(); return; }
  C.energy -= def.cost; C.selected = -1;
  C.hand.splice(handIdx, 1);
  const fx = cardFx(card);
  S.stats.cardsPlayed++;
  const atkBonus = C.kindle + (hasRelic('ironhook') ? 1 : 0);
  if (fx.dmg) {
    const targets = def.target === 'all' ? C.foes.filter(f => !f.dead) : [targetFoe];
    for (const t of targets) for (let h = 0; h < (fx.hits || 1); h++) if (!t.dead) damageFoe(t, fx.dmg + atkBonus);
    sfx.hit();
  }
  if (fx.burn && targetFoe && !targetFoe.dead) { targetFoe.burn += fx.burn; sfx.burn(); }
  if (fx.burnAll) C.foes.forEach(f => { if (!f.dead) f.burn += fx.burnAll; });
  if (fx.dim && targetFoe) targetFoe.dim += fx.dim;
  if (fx.dimAll) C.foes.forEach(f => { if (!f.dead) f.dim += fx.dimAll; });
  if (fx.expose && targetFoe) targetFoe.expose += fx.expose;
  if (fx.block) { C.block += fx.block; sfx.block(); }
  if (fx.kindle) C.kindle += fx.kindle;
  if (fx.energy) C.energy += fx.energy;
  if (fx.heal) S.hp = Math.min(S.maxHp, S.hp + fx.heal);
  if (fx.draw) drawCards(fx.draw);
  (fx.exhaust ? C.exhaust : C.discard).push(card);
  C.log = `Wren plays ${def.name}${card.up ? '+' : ''}.`;
  sfx.play();
  render();
  checkCombatEnd();
}
function checkCombatEnd() {
  const C = S.combat; if (!C) return false;
  if (C.foes.every(f => f.dead)) { setTimeout(winCombat, 650); C.busy = true; return true; }
  if (S.hp <= 0) { S.hp = 0; setTimeout(() => endRun(false), 700); C.busy = true; return true; }
  return false;
}
function endTurn() {
  const C = S.combat; if (!C || C.busy) return;
  C.busy = true; C.selected = -1;
  C.discard.push(...C.hand); C.hand = [];
  C.log = 'The tide moves…'; render();
  let delay = 420;
  for (const foe of C.foes) {
    if (foe.dead) continue;
    setTimeout(() => foeActs(foe), delay); delay += 620;
  }
  setTimeout(() => {
    if (checkCombatEnd()) return;
    C.turn++; C.energy = C.maxEnergy; C.block = 0;
    C.foes.forEach(f => { if (f.dim > 0) f.dim--; if (f.expose > 0) f.expose--; });
    drawCards(5);
    C.log = `Turn ${C.turn} — keep the light burning.`;
    C.busy = false; render();
  }, delay + 150);
}
function foeActs(foe) {
  const C = S.combat; if (!C || foe.dead) return;
  foe.block = 0;
  if (foe.burn > 0) { damageFoe(foe, foe.burn, true); sfx.burn(); foe.burn--; render(); if (foe.dead) return; }
  const mv = foe.intent || { k: 'atk', v: 5 };
  if (mv.k === 'atk') {
    let per = mv.v + foe.str + (foe.phase2 ? 3 : 0);
    if (foe.dim > 0) per = Math.floor(per * 0.75);
    for (let h = 0; h < (mv.hits || 1); h++) {
      const blocked = Math.min(C.block, per); C.block -= blocked;
      const through = per - blocked; S.hp -= through;
      floatNum('keeper', through > 0 ? '-' + through : 'Blocked', through > 0 ? '#ff8a7a' : '#a8dcff');
    }
    C.log = `${foe.name} strikes for ${per}${mv.hits ? ' × ' + mv.hits : ''}!`;
    sfx.hurt(); shakeFighter('keeper');
  } else if (mv.k === 'block') { foe.block += mv.v; C.log = `${foe.name} braces behind shell and foam.`; sfx.block(); }
  else if (mv.k === 'buff') { foe.str += mv.v; C.log = `${foe.name} swells with the tide (+${mv.v} strength).`; }
  else if (mv.k === 'debuff') { C.kindle = Math.max(0, C.kindle - mv.v); C.block = Math.max(0, C.block - 4 * mv.v);
    C.log = `${foe.name} drenches your flame — Kindled and Shield fall!`; sfx.splash(); }
  else if (mv.k === 'summon') {
    const alive = C.foes.filter(f => !f.dead).length;
    if (alive < 3) { const minion = spawnFoe(pick(['eel', 'crab', 'gull']), 4); chooseIntent(minion); C.foes.push(minion);
      C.log = 'The Mother calls a servant from the deep!'; }
    else { foe.block += 12; C.log = 'The Mother wraps herself in foam.'; }
    sfx.splash();
  }
  chooseIntent(foe);
  render();
}
function winCombat() {
  const C = S.combat, node = C.node;
  node.done = true; S.pos = node.id; S.floor = node.floor; S.stats.floors = Math.max(S.stats.floors, node.floor + 1);
  let shells = node.type === 'elite' ? ri(55, 80) : ri(18, 34);
  if (hasRelic('shellpurse')) shells = Math.round(shells * 1.3);
  S.shells += shells;
  if (hasRelic('seaglass')) S.hp = Math.min(S.maxHp, S.hp + 4);
  sfx.win(); sfx.coin();
  if (node.type === 'boss') { endRun(true); return; }
  const offers = [];
  while (offers.length < 3) {
    const r = rng();
    const pool = REWARD_POOL.filter(id => r < 0.55 ? CARDS[id].rarity === 'common' : r < 0.87 ? CARDS[id].rarity === 'uncommon' : CARDS[id].rarity === 'rare');
    const id = pick(pool.length ? pool : REWARD_POOL);
    if (!offers.includes(id)) offers.push(id);
  }
  let bonus = null;
  if (node.type === 'elite') {
    const unowned = Object.keys(RELICS).filter(id => !S.relics.includes(id));
    if (unowned.length) { bonus = pick(unowned); S.relics.push(bonus); if (bonus === 'shellpurse') S.shells += 40; }
  } else if (rng() < 0.35 && S.potions.length < 3) {
    const p = pick(Object.keys(POTIONS)); S.potions.push(p); bonus = 'potion:' + p;
  }
  S.reward = { offers, shells, bonus };
  S.combat = null; S.screen = 'reward'; render();
}
function endRun(won) {
  S.over = won; S.screen = 'end'; S.combat = null;
  if (won) sfx.win(); else sfx.lose();
  render();
}

// ---------- non-combat rooms ----------
function enterNode(node) {
  ensureAudio();
  if (!availableNodes().includes(node)) return;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') { startCombat(node); render(); return; }
  node.done = true; S.pos = node.id; S.floor = node.floor; S.stats.floors = Math.max(S.stats.floors, node.floor + 1);
  if (node.type === 'rest') { S.screen = 'rest'; sfx.bell(); }
  if (node.type === 'shop') {
    S.shop = { cards: shuffle([...REWARD_POOL]).slice(0, 3).map(id => ({ id, price: CARDS[id].rarity === 'rare' ? 150 : CARDS[id].rarity === 'uncommon' ? 95 : 55, sold: false })),
               potion: pick(Object.keys(POTIONS)), potionPrice: 45, removePrice: 75 };
    S.screen = 'shop';
  }
  if (node.type === 'event') { S.event = pick(EVENTS); S.screen = 'event'; }
  render();
}
const EVENTS = [
  { title: 'A Bottle on the Rocks', icon: 'oil',
    text: 'A corked bottle bobs in a rock pool. Inside: a chart of currents, drawn by a hand long drowned — and something that glints.',
    choices: [
      { label: 'Read the chart', sub: 'Gain a random relic', run: () => gainRandomRelic() },
      { label: 'Smash it for the glint', sub: 'Gain 70 Shells, take 6 damage', run: () => { S.shells += 70; S.hp -= 6; return 'Shards bite, but the glint was real: +70 Shells.'; } },
    ] },
  { title: 'The Singing Wreck', icon: 'ship',
    text: 'A beached hull hums a hymn in the wind. Its hold is dark, dry, and full of lamp oil — if you dare the climb.',
    choices: [
      { label: 'Climb inside', sub: 'Add a random rare card to your deck', run: () => { const id = pick(REWARD_POOL.filter(c => CARDS[c].rarity === 'rare')); S.deck.push({ id, up: false }); return `${CARDS[id].name} joins your deck.`; } },
      { label: 'Rest in its lee', sub: 'Heal 18 HP', run: () => { S.hp = Math.min(S.maxHp, S.hp + 18); return 'Out of the wind, you breathe again. +18 HP.'; } },
    ] },
  { title: 'A Gull with a Key', icon: 'key',
    text: 'A one-eyed gull drops a brass key at your feet and stares, expectant. Somewhere below, a lock it fits is rusting.',
    choices: [
      { label: 'Trade it a fish', sub: 'Lose 30 Shells, upgrade 2 random cards', run: () => { if (S.shells < 30) return 'You have no fish worth trading.'; S.shells -= 30; upgradeRandom(2); return 'The gull approves. Two cards shine brighter.'; } },
      { label: 'Shoo it away', sub: 'Gain 25 Shells from its nest', run: () => { S.shells += 25; return 'Its nest held bright shells. +25.'; } },
    ] },
];
function gainRandomRelic() {
  const unowned = Object.keys(RELICS).filter(id => !S.relics.includes(id));
  if (!unowned.length) { S.shells += 60; return 'Only shells remain. +60 Shells.'; }
  const id = pick(unowned); S.relics.push(id); if (id === 'shellpurse') S.shells += 40;
  return `${RELICS[id].name} is yours: ${RELICS[id].text}`;
}
function upgradeRandom(n) {
  const plain = shuffle(S.deck.filter(c => !c.up));
  plain.slice(0, n).forEach(c => { c.up = true; });
}

// ---------- rendering ----------
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function topbar() {
  const relics = S.relics.map(id => `<span class="relic" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${glyph(RELICS[id].icon)}</span>`).join('');
  return `<div class="topbar"><span class="brand">EMBER &amp; TIDE</span>
    <span class="stat">♥ <b>${S.hp}/${S.maxHp}</b></span>
    <span class="stat">🐚 <b>${S.shells}</b> Shells</span>
    <span class="stat">Deck <b>${S.deck.length}</b></span>
    <span class="stat">Seed <b>${S.seed}</b></span>
    <span class="relicrow">${relics}</span><span class="spacer"></span>
    <button data-action="deck">View Deck (D)</button>
    <button data-action="mute">${isMuted() ? '🔇 Sound' : '🔊 Sound'}</button>
    <button data-action="pause">☰ Menu</button></div>`;
}
function cardHtml(card, opts) {
  const def = CARDS[card.id], o = opts || {};
  const rot = o.rot ? `style="transform:rotate(${o.rot}deg) translateY(${Math.abs(o.rot) * 2.2}px)"` : '';
  return `<div class="card ${def.kind} ${def.rarity} ${card.up ? 'upgraded' : ''} ${o.cls || ''}" ${rot}
    ${o.action ? `data-action="${o.action}" data-arg="${o.arg}"` : ''} role="button" aria-label="${esc(def.name)}">
    <div class="cost">${def.cost}</div>
    <div class="cname">${esc(def.name)}${card.up ? '+' : ''}</div>
    <div class="cart">${glyph(def.icon)}</div>
    <div class="ckind">${def.kind} · ${def.rarity}</div>
    <div class="ctext">${esc(cardText(card))}</div>
    ${o.key ? `<div class="key-hint">${o.key}</div>` : ''}</div>`;
}
function intentHtml(foe) {
  const mv = foe.intent; if (!mv) return '';
  if (mv.k === 'atk') {
    let per = mv.v + foe.str + (foe.phase2 ? 3 : 0);
    if (foe.dim > 0) per = Math.floor(per * 0.75);
    return `<div class="intent">${glyph('flame')} Attacks ${per}${mv.hits ? ' × ' + mv.hits : ''}</div>`;
  }
  if (mv.k === 'block') return `<div class="intent block">${glyph('shield')} Will brace +${mv.v}</div>`;
  if (mv.k === 'buff') return `<div class="intent buff">${glyph('spark')} Swells +${mv.v} str</div>`;
  if (mv.k === 'debuff') return `<div class="intent buff">${glyph('drop')} Will douse your flame</div>`;
  return `<div class="intent buff">${glyph('moon')} Calls a servant</div>`;
}
function badgesHtml(o, isKeeper) {
  const b = [];
  if (o.block > 0) b.push(`<span class="badge shield">🛡 Shield ${o.block}</span>`);
  if (o.burn > 0) b.push(`<span class="badge burn">🔥 Burn ${o.burn}</span>`);
  if (o.dim > 0) b.push(`<span class="badge dim">🌫 Dimmed ${o.dim}</span>`);
  if (o.expose > 0) b.push(`<span class="badge expose">◎ Exposed ${o.expose}</span>`);
  if (o.str > 0) b.push(`<span class="badge str">▲ Strength ${o.str}</span>`);
  if (isKeeper && o.kindle > 0) b.push(`<span class="badge kindle">✦ Kindled ${o.kindle}</span>`);
  return `<div class="badges">${b.join('')}</div>`;
}
function renderTitle() {
  const seed = params.get('seed') || Math.floor(Math.random() * 90000 + 10000);
  app.innerHTML = `${lighthouseScene()}
  <div class="title-wrap">
    <div class="game-title">EMBER &amp; TIDE</div>
    <div class="game-sub">— The Last Lighthouse — a roguelike deckbuilder</div>
    <div class="title-card">The sea has learned to hate the light. Keeper <b>Wren</b> climbs the drowned
      causeway with a deck of fire, oil and stubbornness. Choose your road, read each foe's intent,
      grow your deck — and face the <b>Mother of Tides</b> before the lamp goes out.</div>
    <button class="big-btn" data-action="start">🔥 Light the Lamp — Begin the Run</button>
    <div class="title-meta"><span>Run seed <input id="seed-input" value="${seed}" aria-label="Run seed"></span>
      <span>Mouse + keys 1–9 · Space ends turn · Esc menu</span></div>
    <div class="howto">
      <div><b>🗺 Choose the road</b>Branching rooms: foes, elites, rests, a trader, omens — and the boss at the top.</div>
      <div><b>🃏 Build the deck</b>Win fights, draft 1 of 3 cards, find relics and potions. 27 cards to combine.</div>
      <div><b>👁 Read intents</b>Every foe shows its next move. Block the big hits, burn the rest.</div>
    </div>
  </div>`;
}
function renderMap() {
  const W = 980, H = 636, avail = availableNodes();
  const pos = n => ({ x: 170 + n.col * 320, y: H - 38 - n.floor * 68 });
  let links = '';
  for (const n of S.map) for (const mId of n.next) {
    const m = nodeById(mId), a = pos(n), b = pos(m);
    const live = S.pos === n.id && avail.includes(m);
    links += `<path d="M${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - 14} ${b.x} ${b.y}" stroke="${live ? '#ffd76a' : 'rgba(159,216,232,.4)'}" stroke-width="${live ? 4 : 2.5}" stroke-dasharray="7 6" fill="none"/>`;
  }
  const nodes = S.map.map(n => {
    const p = pos(n), meta = NODE_META[n.type];
    const cls = ['node', n.type, n.done ? 'done' : '', S.pos === n.id ? 'current' : '', avail.includes(n) ? 'open' : ''].join(' ');
    return `<button class="${cls}" style="left:${p.x}px;top:${p.y}px" data-action="node" data-arg="${n.id}"
      ${avail.includes(n) ? '' : 'disabled'} aria-label="${meta.label} room">${glyph(meta.icon)}<span>${n.done ? '✓ ' : ''}${meta.label}</span></button>`;
  }).join('');
  app.innerHTML = `${topbar()}<div class="map-wrap">
    <div class="map-head"><h2>The Drowned Causeway</h2>
    <p>${S.pos ? 'The lamp swings. Choose the next room — the Mother of Tides waits at the top.' : 'Eight floors of wet stone between you and the Mother of Tides. Step forward.'}</p></div>
    <div class="map-board"><svg class="links" viewBox="0 0 ${W} ${H}">${links}</svg>${nodes}</div></div>
    ${overlayHtml()}`;
}
function renderCombat() {
  const C = S.combat;
  const foes = C.foes.map((foe, i) => `
    <div class="fighter ${foe.boss ? 'boss-fig' : ''} ${foe.dead ? 'dead' : ''} ${C.selected >= 0 && !foe.dead ? 'targetable' : ''} ${C.potionTarget !== null && !foe.dead ? 'targetable' : ''}"
      id="foe-${i}" data-action="foe" data-arg="${i}">
      ${foe.dead ? '' : intentHtml(foe)}
      ${creatureArt(foe.kind)}
      <div class="nameplate">${esc(foe.name)}${foe.phase2 ? ' — ENRAGED' : ''}</div>
      <div class="hpbar"><div class="fill" style="width:${Math.max(0, foe.hp / foe.maxHp * 100)}%"></div><span>${foe.hp} / ${foe.maxHp}</span></div>
      ${badgesHtml(foe)}
    </div>`).join('');
  const mid = (C.hand.length - 1) / 2;
  const hand = C.hand.map((card, i) => cardHtml(card, {
    rot: (i - mid) * 3.2, key: i + 1, action: 'card', arg: i,
    cls: (CARDS[card.id].cost > C.energy ? 'unaffordable' : '') + (C.selected === i ? ' selected' : ''),
  })).join('');
  const potions = S.potions.map((p, i) =>
    `<button class="potion" data-action="potion" data-arg="${i}" title="${esc(POTIONS[p].name)}: ${esc(POTIONS[p].text)}">${glyph(POTIONS[p].icon)}</button>`).join('');
  app.innerHTML = `${topbar()}<div class="combat">
    <svg class="waves" viewBox="0 0 1280 90" preserveAspectRatio="none">${[0,1,2].map(r =>
      `<path d="M0 ${24 + r * 26} q80 -18 160 0 t160 0 t160 0 t160 0 t160 0 t160 0 t160 0 t160 0" stroke="#9fd8e8" stroke-width="3.5" fill="none" opacity="${0.65 - r * 0.18}"/>`).join('')}</svg>
    <div class="turn-banner">Turn ${C.turn} · ${C.node.type === 'boss' ? 'The Final Room' : 'Floor ' + (C.node.floor + 1)}</div>
    <div class="combat-log">${esc(C.selected >= 0 ? 'Choose a foe for ' + CARDS[C.hand[C.selected].id].name + '…' : C.log)}</div>
    <div class="keeper-zone"><div class="fighter" id="keeper-fig" style="width:240px">${keeperArt()}
      <div class="nameplate">Wren, the Keeper</div>
      <div class="hpbar hero"><div class="fill" style="width:${Math.max(0, S.hp / S.maxHp * 100)}%"></div><span>${S.hp} / ${S.maxHp}</span></div>
      ${badgesHtml(C, true)}</div></div>
    <div class="foe-zone">${foes}</div>
    <div class="hand-zone">
      <div class="energy-orb"><b>${C.energy}/${C.maxEnergy}</b><small>LANTERN<br>OIL</small></div>
      <div class="potions">${potions}</div>
      <div class="pile draw">${glyph('lantern')}<b>${C.drawPile.length}</b><span>Deck</span></div>
      <div class="hand">${hand}</div>
      <div class="pile discard">${glyph('moon')}<b>${C.discard.length}</b><span>Discard</span></div>
      <div class="pile exhaust">${glyph('flame')}<b>${C.exhaust.length}</b><span>Burnt</span></div>
      <button class="end-turn" data-action="endturn" ${C.busy ? 'disabled' : ''}>End Turn ⏎</button>
    </div></div>${overlayHtml()}`;
}
function renderReward() {
  const R = S.reward;
  const bonus = R.bonus ? (R.bonus.startsWith('potion:')
    ? `<p>🧪 Found a <b>${esc(POTIONS[R.bonus.slice(7)].name)}</b> — ${esc(POTIONS[R.bonus.slice(7)].text)}</p>`
    : `<p>✦ Relic claimed: <b>${esc(RELICS[R.bonus].name)}</b> — ${esc(RELICS[R.bonus].text)}</p>`) : '';
  app.innerHTML = `${topbar()}${lighthouseScene()}<div class="overlay" style="background:rgba(4,14,24,.45)">
    <div class="panel"><h2>The tide retreats… for now</h2>
    <p>+${R.shells} Shells gathered from the wet stone.</p>${bonus}
    <p style="margin-top:8px"><b>Add one card to your deck</b> (deck: ${S.deck.length} cards):</p>
    <div class="reward-row">${R.offers.map((id, i) => cardHtml({ id, up: false }, { action: 'reward', arg: i })).join('')}</div>
    <div class="choice-row"><button class="choice-btn" data-action="skip-reward">Skip — keep the deck lean</button></div>
    </div></div>${overlayHtml()}`;
}
function renderRest() {
  const healAmt = Math.round(S.maxHp * 0.3 * (hasRelic('driftwood') ? 1.5 : 1));
  app.innerHTML = `${topbar()}${lighthouseScene()}<div class="overlay" style="background:rgba(4,14,24,.45)">
    <div class="panel"><h2>🕯 A Dry Alcove</h2>
    <p>Behind a fallen statue the wind cannot reach. Wren trims the wick and breathes.</p>
    <div class="choice-row">
      <button class="choice-btn" data-action="rest-heal">Rest &amp; Mend<small>Heal ${healAmt} HP (${S.hp}/${S.maxHp})</small></button>
      <button class="choice-btn" data-action="rest-upgrade">Hone a Card<small>Upgrade one card permanently (+damage / +shield)</small></button>
    </div></div></div>${overlayHtml()}`;
}
function renderShop() {
  const sh = S.shop;
  app.innerHTML = `${topbar()}${lighthouseScene()}<div class="overlay" style="background:rgba(4,14,24,.45)">
    <div class="panel"><h2>🐚 The Shell Trader</h2>
    <p>“Light for shells, keeper. Fair trade on a drowning road.” &nbsp; You hold <b>${S.shells}</b> Shells.</p>
    <div class="shop-grid">${sh.cards.map((item, i) => `<div class="shop-item">
      ${cardHtml({ id: item.id, up: false }, {})}
      <div class="price">${item.sold ? 'SOLD' : '🐚 ' + item.price}</div>
      <button class="choice-btn" style="padding:8px 20px;font-size:16px" data-action="buy" data-arg="${i}" ${item.sold || S.shells < item.price ? 'disabled' : ''}>Buy</button>
    </div>`).join('')}</div>
    <div class="choice-row">
      <button class="choice-btn" data-action="buy-potion" ${S.shells < sh.potionPrice || S.potions.length >= 3 ? 'disabled' : ''}>🧪 ${esc(POTIONS[sh.potion].name)}<small>${esc(POTIONS[sh.potion].text)} · 🐚 ${sh.potionPrice}</small></button>
      <button class="choice-btn" data-action="shop-remove" ${S.shells < sh.removePrice ? 'disabled' : ''}>✂ Thin the Deck<small>Remove a card · 🐚 ${sh.removePrice}</small></button>
      <button class="choice-btn" data-action="leave">Leave<small>Back to the causeway</small></button>
    </div></div></div>${overlayHtml()}`;
}
function renderEvent() {
  const ev = S.event;
  app.innerHTML = `${topbar()}${lighthouseScene()}<div class="overlay" style="background:rgba(4,14,24,.45)">
    <div class="panel"><h2>${glyph(ev.icon)} ${esc(ev.title)}</h2><p>${esc(ev.text)}</p>
    <div class="choice-row">${ev.choices.map((c, i) =>
      `<button class="choice-btn" data-action="event" data-arg="${i}">${esc(c.label)}<small>${esc(c.sub)}</small></button>`).join('')}
    </div><p id="event-result" style="margin-top:16px;color:#ffd76a;font-weight:bold"></p></div></div>${overlayHtml()}`;
}
function renderEnd() {
  const won = S.over;
  app.innerHTML = `${lighthouseScene()}<div class="overlay" style="background:rgba(4,14,24,.5)">
    <div class="panel">
      <div class="end-title" style="color:${won ? '#ffe9a8' : '#e0688f'}">${won ? '☀ DAWN BREAKS' : '🌊 THE LAMP GOES OUT'}</div>
      <p>${won ? 'The Mother of Tides sinks beneath a calm, ordinary sea. Ships will find the harbour tonight — because Wren kept the light.'
               : 'The water takes the causeway, the deck, and the last of the oil. But every tide, they say, eventually turns…'}</p>
      <div class="stats-line">
        <span><b>${S.stats.floors}</b>floors climbed</span>
        <span><b>${S.stats.fights}</b>fights fought</span>
        <span><b>${S.stats.cardsPlayed}</b>cards played</span>
        <span><b>${S.deck.length}</b>cards in deck</span>
        <span><b>${S.relics.length}</b>relics held</span>
      </div>
      <button class="big-btn" data-action="again">🔥 Light It Again — New Run</button>
      <div class="choice-row"><button class="choice-btn" data-action="title">Back to Title</button></div>
    </div></div>`;
}
function overlayHtml() {
  let out = '';
  if (S.showDeck || S.picker) {
    const title = S.picker === 'upgrade' ? 'Choose a card to upgrade' : S.picker === 'remove' ? 'Choose a card to remove' : `Your Deck (${S.deck.length})`;
    out += `<div class="overlay"><div class="panel" style="max-width:1060px"><h2 style="font-size:32px">${title}</h2>
      <div class="deck-grid">${S.deck.map((c, i) => cardHtml(c, S.picker ? { action: 'pick', arg: i } : {})).join('')}</div>
      <div class="choice-row"><button class="choice-btn" data-action="close-deck">Close</button></div></div></div>`;
  }
  if (S.paused) {
    out += `<div class="overlay"><div class="panel"><h2>⏸ Paused</h2>
      <p>The tide waits for no one — except, briefly, for you.</p>
      <div class="choice-row">
        <button class="choice-btn" data-action="resume">Resume</button>
        <button class="choice-btn" data-action="mute">${isMuted() ? '🔇 Unmute' : '🔊 Mute'}</button>
        <button class="choice-btn" data-action="again">Restart Run</button>
        <button class="choice-btn" data-action="title">Abandon to Title</button>
      </div>
      <p style="margin-top:14px;font-size:15px">Keys: 1–9 play card · Space end turn · D deck · M mute · Esc menu</p>
      </div></div>`;
  }
  return out;
}
function render() {
  if (!S) { renderTitle(); return; }
  ({ map: renderMap, combat: renderCombat, reward: renderReward, rest: renderRest,
     shop: renderShop, event: renderEvent, end: renderEnd }[S.screen] || renderMap)();
  statusEl.textContent = S.combat ? S.combat.log : S.screen;
}
function floatNum(who, text, color) {
  const host = who === 'keeper' ? document.getElementById('keeper-fig')
    : document.getElementById('foe-' + S.combat.foes.indexOf(who));
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'float-num'; el.textContent = text; el.style.color = color;
  el.style.left = (30 + Math.random() * 45) + '%'; el.style.top = '18%';
  host.appendChild(el); setTimeout(() => el.remove(), 1100);
}
function shakeFighter(who) {
  const el = document.getElementById(who === 'keeper' ? 'keeper-fig' : who);
  if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 340); }
}

// ---------- actions ----------
function usePotion(i) {
  const C = S.combat; if (!C || C.busy) return;
  const p = S.potions[i]; if (!p) return;
  if (p === 'emberdraught') { C.potionTarget = i; C.log = 'Choose a foe to scorch.'; render(); return; }
  S.potions.splice(i, 1);
  if (p === 'saltwater') { S.hp = Math.min(S.maxHp, S.hp + 14); C.log = 'Saltwater tonic: +14 HP.'; }
  if (p === 'brightoil') { C.energy += 2; C.log = 'Bright oil flares: +2 Oil.'; }
  sfx.coin(); render();
}
const actions = {
  start() {
    ensureAudio(); sfx.bell();
    const input = document.getElementById('seed-input');
    const seed = Math.abs(parseInt(input && input.value, 10)) || ri(1, 99999);
    newRun(seed); render();
  },
  again() { ensureAudio(); newRun(Math.floor(Math.random() * 90000 + 10000)); render(); },
  title() { S = null; render(); },
  node(id) { enterNode(nodeById(id)); },
  card(i) {
    const C = S.combat; if (!C || C.busy) return;
    ensureAudio();
    const def = CARDS[C.hand[i].id];
    if (def.target === 'foe') {
      const alive = C.foes.filter(f => !f.dead);
      if (alive.length === 1) playCard(i, alive[0]); else playCard(i, null);
    } else playCard(i, null);
  },
  foe(i) {
    const C = S.combat; if (!C || C.busy) return;
    const foe = C.foes[i]; if (!foe || foe.dead) return;
    if (C.potionTarget !== null) {
      S.potions.splice(C.potionTarget, 1); C.potionTarget = null;
      damageFoe(foe, 12); sfx.burn(); C.log = `Ember draught scorches ${foe.name}!`;
      render(); checkCombatEnd(); return;
    }
    if (C.selected >= 0) playCard(C.selected, foe);
  },
  endturn() { ensureAudio(); endTurn(); },
  potion(i) { ensureAudio(); usePotion(i); },
  reward(i) {
    const id = S.reward.offers[i];
    S.deck.push({ id, up: false }); sfx.coin();
    S.reward = null; S.screen = 'map'; render();
  },
  'skip-reward'() { S.reward = null; S.screen = 'map'; sfx.click(); render(); },
  'rest-heal'() {
    const amt = Math.round(S.maxHp * 0.3 * (hasRelic('driftwood') ? 1.5 : 1));
    S.hp = Math.min(S.maxHp, S.hp + amt); sfx.coin(); S.screen = 'map'; render();
  },
  'rest-upgrade'() { S.picker = 'upgrade'; S.pickerFrom = 'rest'; render(); },
  buy(i) {
    const item = S.shop.cards[i];
    if (item.sold || S.shells < item.price) return;
    S.shells -= item.price; item.sold = true; S.deck.push({ id: item.id, up: false }); sfx.coin(); render();
  },
  'buy-potion'() {
    if (S.shells < S.shop.potionPrice || S.potions.length >= 3) return;
    S.shells -= S.shop.potionPrice; S.potions.push(S.shop.potion); sfx.coin(); render();
  },
  'shop-remove'() { S.picker = 'remove'; render(); },
  leave() { S.shop = null; S.screen = 'map'; sfx.click(); render(); },
  event(i) {
    const result = S.event.choices[i].run();
    sfx.coin();
    if (S.hp <= 0) { endRun(false); return; }
    const el = document.getElementById('event-result');
    if (el) {
      el.textContent = result;
      document.querySelectorAll('[data-action="event"]').forEach(b => { b.disabled = true; });
      const row = document.querySelector('.choice-row');
      const btn = document.createElement('button');
      btn.className = 'choice-btn'; btn.textContent = 'Continue up the causeway';
      btn.onclick = () => { S.event = null; S.screen = 'map'; render(); };
      row.appendChild(btn);
    }
  },
  deck() { S.showDeck = !S.showDeck; sfx.click(); render(); },
  'close-deck'() {
    S.showDeck = false;
    if (S.picker === 'upgrade' && S.pickerFrom) S.screen = S.pickerFrom; // cancelling returns to the alcove
    S.picker = null; S.pickerFrom = null;
    render();
  },
  pick(i) {
    if (S.picker === 'upgrade') { S.deck[i].up = true; S.picker = null; S.pickerFrom = null; sfx.upgrade(); S.screen = 'map'; }
    else if (S.picker === 'remove') {
      if (S.shells < S.shop.removePrice) return;
      S.shells -= S.shop.removePrice; S.deck.splice(i, 1); S.picker = null; sfx.coin();
    }
    render();
  },
  pause() { S.paused = true; render(); },
  resume() { S.paused = false; render(); },
  mute() { ensureAudio(); toggleMute(); render(); },
};
app.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el.dataset.arg !== undefined && el.dataset.arg !== '' && !isNaN(+el.dataset.arg) ? +el.dataset.arg : el.dataset.arg);
});
document.addEventListener('keydown', e => {
  if (!S) { if (e.key === 'Enter' || e.key === ' ') actions.start(); return; }
  if (e.key === 'Escape') { S.paused = !S.paused; S.showDeck = false; render(); return; }
  if (e.key === 'm' || e.key === 'M') { actions.mute(); return; }
  if (e.key === 'd' || e.key === 'D') { actions.deck(); return; }
  if (S.screen === 'combat' && !S.paused) {
    if (e.key >= '1' && e.key <= '9') { const i = +e.key - 1; if (S.combat.hand[i]) actions.card(i); }
    if (e.key === ' ' || e.key === 'e' || e.key === 'E' || e.key === 'Enter') { e.preventDefault(); actions.endturn(); }
  }
});

// ---------- deterministic screenshot staging (?shot=start|play|end) ----------
function stageShot(kind) {
  const seed = Math.abs(parseInt(params.get('seed'), 10)) || 7;
  if (kind === 'start') { S = null; render(); return; }
  newRun(seed);
  if (kind === 'play') {
    S.hp = 58; S.shells = 132; S.relics = ['brasskey', 'seaglass'];
    S.deck.push({ id: 'sweep', up: false }, { id: 'tar', up: true }, { id: 'lantern', up: false }, { id: 'harpoon', up: false });
    const node = nodeById('2-1'); node.type = 'combat';
    startCombat(node);
    const C = S.combat;
    C.foes = [spawnFoe('drowned', 6), spawnFoe('siren', 4)];
    C.foes[0].hp -= 13; C.foes[0].burn = 4; C.foes[0].intent = { k: 'atk', v: 8 };
    C.foes[1].hp -= 6; C.foes[1].block = 6; C.foes[1].intent = { k: 'debuff', v: 1 };
    C.turn = 3; C.energy = 3; C.block = 9; C.kindle = 1;
    C.hand = [{ id: 'flare', up: false }, { id: 'sweep', up: false }, { id: 'guard', up: false },
              { id: 'tar', up: true }, { id: 'lantern', up: false }];
    C.log = 'Turn 3 — the Bellringer winds up a heavy toll. Block it, or burn him down first?';
    render(); return;
  }
  // end: mid-run map, road travelled, boss looming at the top
  S.hp = 47; S.shells = 164; S.relics = ['brasskey', 'tidechart', 'ironhook'];
  S.deck.push({ id: 'sweep', up: false }, { id: 'foghorn', up: false }, { id: 'lens', up: true }, { id: 'wreck', up: false });
  let cur = S.map.find(n => n.floor === 0);
  for (let f = 0; f < 5; f++) {
    cur.done = true; S.pos = cur.id; S.floor = cur.floor;
    cur = nodeById(cur.next[Math.min(1, cur.next.length - 1)]);
  }
  S.stats.floors = 5;
  S.screen = 'map'; render();
}
const shot = params.get('shot');
if (shot) stageShot(shot); else render();
