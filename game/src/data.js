// Card, enemy, relic and potion tables for Ember & Tide.
// A card: cost in Lantern Oil, kind attack/skill/power, target foe/all/none,
// and an fx list the combat engine reads: dmg, hits, block, draw, energy,
// burn (damage at foe turn start), kindle (+damage), dim (foe deals less),
// expose (foe takes more), heal, exhaust, weakSelf-free design notes inline.
export const CARDS = {
  flare:      { name:'Flare Strike', cost:1, kind:'attack', target:'foe', icon:'flame', rarity:'starter', fx:{dmg:6}, text:'Deal 6 damage.' },
  guard:      { name:'Oilskin Guard', cost:1, kind:'skill', target:'none', icon:'shield', rarity:'starter', fx:{block:5}, text:'Gain 5 Glow Shield.' },
  ember:      { name:'Ember Toss', cost:0, kind:'attack', target:'foe', icon:'spark', rarity:'starter', fx:{dmg:3,burn:2}, text:'Deal 3 damage. Apply 2 Burn.' },
  sweep:      { name:'Beacon Sweep', cost:1, kind:'attack', target:'all', icon:'beam', rarity:'common', fx:{dmg:4}, text:'Deal 4 damage to ALL foes.' },
  kindling:   { name:'Dry Kindling', cost:1, kind:'skill', target:'none', icon:'log', rarity:'common', fx:{draw:2}, text:'Draw 2 cards.' },
  trim:       { name:'Trim the Wick', cost:0, kind:'skill', target:'none', icon:'wick', rarity:'common', fx:{energy:1,exhaust:1}, text:'Gain 1 Oil. Exhaust.' },
  tar:        { name:'Boiling Tar', cost:1, kind:'attack', target:'foe', icon:'drop', rarity:'common', fx:{dmg:5,burn:4}, text:'Deal 5 damage. Apply 4 Burn.' },
  mirror:     { name:'Polished Mirror', cost:1, kind:'skill', target:'none', icon:'mirror', rarity:'common', fx:{block:4,draw:1}, text:'Gain 4 Glow Shield. Draw 1.' },
  foghorn:    { name:'Foghorn Blast', cost:2, kind:'attack', target:'all', icon:'horn', rarity:'common', fx:{dmg:7,dim:1}, text:'Deal 7 to ALL. Apply 1 Dimmed.' },
  salt:       { name:'Salt Circle', cost:1, kind:'skill', target:'foe', icon:'ring', rarity:'common', fx:{dim:2,expose:1}, text:'Apply 2 Dimmed and 1 Exposed.' },
  harpoon:    { name:'Harpoon Line', cost:1, kind:'attack', target:'foe', icon:'hook', rarity:'common', fx:{dmg:8}, text:'Deal 8 damage.' },
  lantern:    { name:'Spare Lantern', cost:1, kind:'power', target:'none', icon:'lantern', rarity:'uncommon', fx:{kindle:1}, text:'Gain 1 Kindled (attacks +1).' },
  oilskin:    { name:'Double Oilskin', cost:2, kind:'skill', target:'none', icon:'coat', rarity:'uncommon', fx:{block:12}, text:'Gain 12 Glow Shield.' },
  gale:       { name:'Gale Gust', cost:1, kind:'attack', target:'foe', icon:'wind', rarity:'uncommon', fx:{dmg:4,hits:2}, text:'Deal 4 damage twice.' },
  signal:     { name:'Signal Flare', cost:1, kind:'skill', target:'none', icon:'star', rarity:'uncommon', fx:{draw:3,exhaust:1}, text:'Draw 3 cards. Exhaust.' },
  furnace:    { name:'Furnace Heart', cost:2, kind:'power', target:'none', icon:'heart', rarity:'uncommon', fx:{burnAll:3}, text:'Apply 3 Burn to ALL foes.' },
  oilpour:    { name:'Pour the Oil', cost:0, kind:'skill', target:'none', icon:'oil', rarity:'uncommon', fx:{energy:2,exhaust:1}, text:'Gain 2 Oil. Exhaust.' },
  wreck:      { name:'Wreckers’ Hook', cost:2, kind:'attack', target:'foe', icon:'anchor', rarity:'uncommon', fx:{dmg:14,expose:1}, text:'Deal 14 damage. Apply 1 Exposed.' },
  vigil:      { name:'Night Vigil', cost:1, kind:'skill', target:'none', icon:'moon', rarity:'uncommon', fx:{block:7,heal:2}, text:'Gain 7 Glow Shield. Heal 2.' },
  lens:       { name:'Fresnel Lens', cost:2, kind:'power', target:'none', icon:'lens', rarity:'rare', fx:{kindle:2,draw:1}, text:'Gain 2 Kindled. Draw 1.' },
  sunburst:   { name:'Dawn Sunburst', cost:3, kind:'attack', target:'all', icon:'sun', rarity:'rare', fx:{dmg:16,burn:3}, text:'Deal 16 to ALL. Apply 3 Burn.' },
  keeper:     { name:'Keeper’s Resolve', cost:2, kind:'skill', target:'none', icon:'key', rarity:'rare', fx:{block:10,energy:1,draw:1}, text:'Gain 10 Shield, 1 Oil. Draw 1.' },
  pyre:       { name:'Pyre of Driftwood', cost:2, kind:'attack', target:'foe', icon:'pyre', rarity:'rare', fx:{dmg:10,burn:8,exhaust:1}, text:'Deal 10. Apply 8 Burn. Exhaust.' },
  tidewall:   { name:'Hold the Tidewall', cost:2, kind:'skill', target:'none', icon:'wall', rarity:'rare', fx:{block:16,dimAll:1}, text:'Gain 16 Shield. Dim ALL foes 1.' },
  lastlight:  { name:'The Last Light', cost:3, kind:'attack', target:'foe', icon:'tower', rarity:'rare', fx:{dmg:26}, text:'Deal 26 damage.' },
  backdraft:  { name:'Backdraft', cost:1, kind:'attack', target:'all', icon:'wind', rarity:'uncommon', fx:{dmg:5,draw:1}, text:'Deal 5 to ALL. Draw 1.' },
  stoke:      { name:'Stoke the Fire', cost:1, kind:'skill', target:'none', icon:'pyre', rarity:'common', fx:{block:3,energy:1}, text:'Gain 3 Glow Shield and 1 Oil.' },
};
export const STARTER_DECK = ['flare','flare','flare','flare','guard','guard','guard','guard','ember','ember'];
export const REWARD_POOL = Object.keys(CARDS).filter(id => !['flare','guard','ember'].includes(id));

// Enemy moves: atk n (x hits), block, buff (strength), debuff dim/expose on keeper, summon handled by boss.
export const ENEMIES = {
  crab:    { name:'Brineback Crab', hp:[26,32], art:'crab', moves:[{k:'atk',v:6},{k:'block',v:7},{k:'atk',v:9}] },
  gull:    { name:'Grave Gull', hp:[18,24], art:'gull', moves:[{k:'atk',v:4,hits:2},{k:'atk',v:7},{k:'debuff',v:1}] },
  eel:     { name:'Lantern Eel', hp:[22,28], art:'eel', moves:[{k:'atk',v:5},{k:'buff',v:2},{k:'atk',v:8}] },
  drowned: { name:'Drowned Bellringer', hp:[34,42], art:'drowned', moves:[{k:'atk',v:8},{k:'debuff',v:1},{k:'atk',v:6,hits:2}] },
  urchin:  { name:'Spike Urchin', hp:[20,26], art:'urchin', moves:[{k:'block',v:9},{k:'atk',v:7},{k:'atk',v:5,hits:2}] },
  siren:   { name:'Foam Siren', hp:[28,36], art:'siren', moves:[{k:'debuff',v:2},{k:'atk',v:9},{k:'buff',v:1}] },
  kraken:  { name:'Juvenile Kraken', hp:[58,66], art:'kraken', elite:true, moves:[{k:'atk',v:7,hits:2},{k:'atk',v:13},{k:'block',v:12},{k:'buff',v:2}] },
  wreckship:{ name:'The Wreck That Walks', hp:[64,74], art:'ship', elite:true, moves:[{k:'atk',v:15},{k:'debuff',v:1},{k:'atk',v:6,hits:3},{k:'block',v:14}] },
  tide:    { name:'MOTHER OF TIDES', hp:[150,150], art:'tide', boss:true, moves:[{k:'atk',v:11},{k:'summon'},{k:'atk',v:6,hits:3},{k:'debuff',v:2},{k:'atk',v:18}] },
};
export const RELICS = {
  brasskey: { name:'Brass Keeper’s Key', icon:'key', text:'Start each combat with 6 Glow Shield.' },
  whaleoil: { name:'Whale-Oil Flask', icon:'oil', text:'+1 Oil on your first turn of each combat.' },
  seaglass: { name:'Sea-Glass Charm', icon:'gem', text:'Heal 4 after every combat.' },
  tidechart:{ name:'Tide Chart', icon:'map', text:'Draw 1 extra card on turn one.' },
  ironhook: { name:'Iron Boat-Hook', icon:'hook', text:'Your attacks deal +1 damage.' },
  shellpurse:{ name:'Shell Purse', icon:'shell', text:'Gain 40 Shells now; foes drop +30% Shells.' },
  stormbell:{ name:'Storm Bell', icon:'bell', text:'Elites and the Boss start with 4 Burn.' },
  driftwood:{ name:'Carved Driftwood', icon:'log', text:'Resting heals 50% more.' },
};
export const POTIONS = {
  emberdraught:{ name:'Ember Draught', icon:'flame', text:'Deal 12 damage to a foe.' },
  saltwater:   { name:'Saltwater Tonic', icon:'drop', text:'Heal 14 HP.' },
  brightoil:   { name:'Bright Oil', icon:'oil', text:'Gain 2 Oil this turn.' },
};
