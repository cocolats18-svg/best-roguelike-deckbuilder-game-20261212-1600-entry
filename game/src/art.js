// Hand-drawn inline SVG art: card glyphs, sea-creatures, the keeper, the lighthouse.
// Everything is shapes and gradients drawn in code — no image files, no network.
const GLYPHS = {
  flame:'M50 8 C62 30 78 40 78 62 a28 28 0 1 1 -56 0 C22 42 38 30 50 8 Z',
  spark:'M50 6 L60 40 L94 50 L60 60 L50 94 L40 60 L6 50 L40 40 Z',
  shield:'M50 6 L86 18 V48 C86 74 68 88 50 96 C32 88 14 74 14 48 V18 Z',
  beam:'M10 50 L90 22 L90 78 Z M14 38 h-6 v24 h6 Z',
  log:'M14 62 a14 14 0 1 1 20 -12 L86 30 a10 10 0 0 1 8 14 L44 72 a14 14 0 0 1 -30 -10 Z',
  wick:'M50 92 V46 M50 46 C38 34 40 16 50 6 C60 16 62 34 50 46 Z',
  drop:'M50 6 C64 30 80 44 80 64 a30 30 0 1 1 -60 0 C20 44 36 30 50 6 Z',
  mirror:'M50 8 a34 34 0 1 1 0 68 a34 34 0 1 1 0 -68 M42 76 L34 96 h32 L58 76',
  horn:'M14 42 h18 L78 18 v64 L32 58 H14 Z M84 38 a18 18 0 0 1 0 24',
  ring:'M50 10 a40 40 0 1 1 0 80 a40 40 0 1 1 0 -80 M50 30 a20 20 0 1 0 0 40 a20 20 0 1 0 0 -40',
  hook:'M62 8 v44 a24 24 0 1 1 -24 -24 M62 8 l14 12 M62 8 L48 20',
  lantern:'M38 22 h24 M34 30 h32 v44 H34 Z M50 40 c8 10 12 14 12 22 a12 12 0 1 1 -24 0 c0 -8 4 -12 12 -22 Z M30 82 h40',
  coat:'M36 12 L14 30 L26 48 L26 92 h48 V48 L86 30 L64 12 a14 14 0 0 1 -28 0 Z',
  wind:'M12 36 h52 a14 14 0 1 0 -14 -14 M8 56 h66 a14 14 0 1 1 -14 14 M14 76 h34',
  star:'M50 6 L62 38 L96 40 L69 62 L78 94 L50 74 L22 94 L31 62 L4 40 L38 38 Z',
  heart:'M50 88 C18 62 12 40 24 24 C36 10 50 18 50 30 C50 18 64 10 76 24 C88 40 82 62 50 88 Z',
  oil:'M42 10 h16 v14 l10 12 v52 a6 6 0 0 1 -6 6 H38 a6 6 0 0 1 -6 -6 V36 l10 -12 Z',
  anchor:'M50 14 v62 M28 34 h44 M18 58 a34 34 0 0 0 64 0 M18 58 l-4 -14 M18 58 l14 -4 M82 58 l4 -14 M82 58 l-14 -4 M50 6 a8 8 0 1 1 0 16 a8 8 0 1 1 0 -16',
  moon:'M68 8 a42 42 0 1 0 24 62 A34 34 0 0 1 68 8 Z',
  lens:'M50 8 a42 42 0 1 1 0 84 a42 42 0 1 1 0 -84 M50 26 a24 24 0 1 1 0 48 a24 24 0 1 1 0 -48 M50 40 a10 10 0 1 1 0 20 a10 10 0 1 1 0 -20',
  sun:'M50 30 a20 20 0 1 1 0 40 a20 20 0 1 1 0 -40 M50 4 v14 M50 82 v14 M4 50 h14 M82 50 h14 M18 18 l10 10 M72 72 l10 10 M82 18 L72 28 M28 72 L18 82',
  key:'M36 64 a24 24 0 1 1 24 -24 M52 48 L88 12 M72 28 l12 12 M82 18 l10 10',
  pyre:'M20 88 L80 60 M80 88 L20 60 M50 8 C60 26 72 34 72 52 a22 22 0 1 1 -44 0 C28 34 40 26 50 8 Z',
  wall:'M10 30 h80 M10 54 h80 M10 78 h80 M34 18 v24 M66 18 v24 M50 42 v24 M34 66 v24 M66 66 v24',
  tower:'M42 96 L46 34 h8 L58 96 Z M38 34 h24 M42 22 h16 v12 H42 Z M50 6 v8 M30 26 L14 16 M70 26 l16 -10',
  gem:'M28 14 h44 L90 42 L50 90 L10 42 Z M10 42 h80 M50 90 L34 42 L50 14 L66 42 Z',
  map:'M14 20 L38 12 L62 20 L86 12 V80 L62 88 L38 80 L14 88 Z M38 12 v68 M62 20 v68',
  shell:'M50 92 C22 78 12 52 24 30 C34 12 66 12 76 30 C88 52 78 78 50 92 Z M50 92 V24 M50 92 L28 34 M50 92 L72 34',
  bell:'M50 12 a8 8 0 1 1 0 16 M28 70 C28 44 36 28 50 28 C64 28 72 44 72 70 L80 82 H20 Z M42 90 a8 8 0 0 0 16 0',
  ship:'M14 66 L86 66 L76 88 H26 Z M50 66 V14 M50 20 L76 52 H50 M46 30 L26 56 h20',
};
export function glyph(icon, cls) {
  const d = GLYPHS[icon] || GLYPHS.spark;
  return `<svg class="glyph ${cls || ''}" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

// Creatures: each is a little scene of ellipses/paths in a 200x170 box.
export function creatureArt(kind) {
  const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 5}" fill="#fff7d6"/><circle cx="${x}" cy="${y}" r="${(r || 5) * 0.45}" fill="#14202e"/>`;
  const bodies = {
    crab: `<ellipse cx="100" cy="105" rx="58" ry="40" fill="#c14b3a"/><path d="M48 88 q52 -34 104 0 q-10 22 -52 22 q-42 0 -52 -22" fill="#e0684f"/>
      <circle cx="34" cy="66" r="24" fill="#d9573f"/><circle cx="166" cy="66" r="24" fill="#d9573f"/>
      <path d="M20 52 l18 12 M180 52 l-18 12" stroke="#8f2f20" stroke-width="7" stroke-linecap="round"/>
      ${eye(82, 82, 7)}${eye(118, 82, 7)}<path d="M44 138 l-22 16 M66 144 l-14 18 M156 138 l22 16 M134 144 l14 18" stroke="#8f2f20" stroke-width="8" stroke-linecap="round"/>`,
    gull: `<ellipse cx="102" cy="98" rx="46" ry="36" fill="#dfe7ee"/><path d="M62 92 q-52 -34 -56 -62 q40 6 66 34 Z" fill="#aebfcf"/>
      <path d="M138 88 q44 -40 56 -34 q-8 36 -44 52 Z" fill="#c3d2df"/><circle cx="140" cy="66" r="24" fill="#eef3f8"/>
      <path d="M160 66 l34 8 -32 12 Z" fill="#f2a93b"/>${eye(146, 60, 6)}<path d="M84 132 l-6 24 M118 132 l4 24" stroke="#f2a93b" stroke-width="6" stroke-linecap="round"/>`,
    eel: `<path d="M30 140 C40 70 90 130 104 70 C114 28 150 34 158 62" fill="none" stroke="#2e7d6b" stroke-width="30" stroke-linecap="round"/>
      <path d="M30 140 C40 70 90 130 104 70" fill="none" stroke="#46a98c" stroke-width="12" stroke-linecap="round"/>
      <circle cx="160" cy="58" r="20" fill="#35967e"/><circle cx="176" cy="30" r="11" fill="#ffd76a"/><path d="M168 46 q8 -8 8 -8" stroke="#2e7d6b" stroke-width="5" fill="none"/>
      ${eye(162, 54, 6)}<path d="M150 72 q12 6 22 0" stroke="#eafaf2" stroke-width="4" fill="none"/>`,
    drowned: `<path d="M62 158 L72 78 h56 L138 158 Z" fill="#33475e"/><circle cx="100" cy="56" r="28" fill="#7fa3a1"/>
      <path d="M70 44 q30 -26 60 0 l4 14 q-34 -12 -68 0 Z" fill="#22344a"/>${eye(88, 54, 6)}${eye(112, 54, 6)}
      <path d="M86 76 q14 8 28 0" stroke="#1d2c3d" stroke-width="5" fill="none"/>
      <path d="M138 92 q34 4 30 34 l-6 22 h-34 l-4 -22 q0 -28 14 -34" fill="#c9a227"/><circle cx="146" cy="152" r="8" fill="#8a6d14"/>`,
    urchin: `<circle cx="100" cy="98" r="44" fill="#3c2a52"/>${Array.from({length:14},(_,i)=>{const a=i/14*Math.PI*2;return `<path d="M${100+Math.cos(a)*38} ${98+Math.sin(a)*38} L${100+Math.cos(a)*72} ${98+Math.sin(a)*72}" stroke="#5b4380" stroke-width="7" stroke-linecap="round"/>`}).join('')}
      ${eye(84, 92, 7)}${eye(116, 92, 7)}<path d="M84 118 q16 10 32 0" stroke="#e8ddff" stroke-width="5" fill="none"/>`,
    siren: `<path d="M70 160 C60 110 84 96 78 66 h44 C116 96 140 110 130 160 q-30 -16 -60 0" fill="#2b6f8e"/>
      <circle cx="100" cy="48" r="26" fill="#bfe0d8"/><path d="M72 44 q4 -34 28 -36 q26 2 28 36 q-14 -18 -28 -18 q-14 0 -28 18" fill="#175d75"/>
      ${eye(90, 48, 5)}${eye(110, 48, 5)}<path d="M90 66 q10 6 20 0" stroke="#175d75" stroke-width="4" fill="none"/>
      <circle cx="46" cy="70" r="12" fill="#9fd8e8" opacity=".7"/><circle cx="158" cy="58" r="9" fill="#9fd8e8" opacity=".7"/><circle cx="166" cy="96" r="13" fill="#9fd8e8" opacity=".5"/>`,
    kraken: `<path d="M52 96 a48 52 0 0 1 96 0 q0 26 -20 30 h-56 q-20 -4 -20 -30" fill="#7a3b69"/>
      ${[58,84,110,140].map(x=>`<path d="M${x} 122 q-14 26 4 38 q14 8 20 -8" fill="none" stroke="#8f4a7d" stroke-width="15" stroke-linecap="round"/>`).join('')}
      ${eye(82, 92, 8)}${eye(118, 92, 8)}<path d="M78 118 q22 12 44 0" stroke="#f3d7ea" stroke-width="5" fill="none"/>`,
    ship: `<path d="M34 118 L166 118 L148 156 H56 Z" fill="#5a4230"/><rect x="94" y="34" width="9" height="86" fill="#4a3524"/>
      <path d="M103 40 L150 92 L103 92 Z" fill="#cfc4ae"/><path d="M94 52 L54 96 L94 96 Z" fill="#b7a98d"/>
      <circle cx="76" cy="134" r="8" fill="#ffd76a"/>${eye(124, 132, 7)}<path d="M40 118 q-14 -20 -4 -36 M162 118 q16 -16 10 -34" stroke="#3f5a4a" stroke-width="8" fill="none" stroke-linecap="round"/>`,
    tide: `<path d="M100 8 C138 52 172 78 172 116 a72 54 0 1 1 -144 0 C28 78 62 52 100 8 Z" fill="#1d5f7a"/>
      <path d="M100 34 C126 66 150 86 150 114 a50 40 0 1 1 -100 0 C50 86 74 66 100 34 Z" fill="#2b84a8"/>
      ${eye(80, 104, 9)}${eye(122, 104, 9)}<path d="M70 140 q30 18 62 0" stroke="#dff6ff" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M24 150 q26 -16 52 0 q26 16 52 0 q26 -16 52 0" stroke="#9fd8e8" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  };
  return `<svg class="creature" viewBox="0 0 200 170" aria-hidden="true">${bodies[kind] || bodies.crab}</svg>`;
}

// The keeper on her rock, lantern raised.
export function keeperArt() {
  return `<svg class="creature keeper" viewBox="0 0 200 190" aria-hidden="true">
    <path d="M30 190 L52 150 h96 L172 190 Z" fill="#2c3a4a"/>
    <path d="M78 152 L86 84 h30 L124 152 Z" fill="#b5533c"/>
    <path d="M86 84 h30 l3 26 H83 Z" fill="#d97b4f"/>
    <circle cx="101" cy="62" r="21" fill="#f2c49b"/>
    <path d="M78 58 q2 -26 23 -27 q22 1 23 27 l8 6 H70 Z" fill="#f2c14e"/>
    <path d="M118 92 q30 -8 38 -34" stroke="#b5533c" stroke-width="13" fill="none" stroke-linecap="round"/>
    <rect x="146" y="26" width="30" height="40" rx="5" fill="#22344a"/>
    <circle cx="161" cy="46" r="12" fill="#ffd76a"/>
    <circle cx="161" cy="46" r="24" fill="#ffd76a" opacity="0.25"/>
    <path d="M84 100 q-24 10 -30 34" stroke="#a34a34" stroke-width="12" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// Big title lighthouse with sweeping beams, stars and waves (pure SVG scene).
export function lighthouseScene() {
  const stars = Array.from({length:46},(_,i)=>`<circle cx="${(i*173)%1280}" cy="${(i*97)%330}" r="${1+(i%3)*0.7}" fill="#ffeec2" opacity="${0.35+(i%5)*0.13}"/>`).join('');
  return `<svg class="scene" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0b1d33"/><stop offset="0.55" stop-color="#173d5c"/><stop offset="1" stop-color="#2b6f8e"/></linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1d5f7a"/><stop offset="1" stop-color="#0a2c42"/></linearGradient></defs>
    <rect width="1280" height="560" fill="url(#sky)"/>${stars}
    <circle cx="1090" cy="110" r="46" fill="#f7ead0"/><circle cx="1072" cy="98" r="40" fill="#12314e" opacity="0.55"/>
    <polygon points="640,150 60,60 60,300" fill="#ffd76a" opacity="0.16"/>
    <polygon points="640,150 1220,40 1220,320" fill="#ffd76a" opacity="0.13"/>
    <rect y="540" width="1280" height="260" fill="url(#sea)"/>
    ${[0,1,2,3].map(r=>`<path d="M0 ${586+r*52} q80 -22 160 0 t160 0 t160 0 t160 0 t160 0 t160 0 t160 0 t160 0" stroke="#9fd8e8" stroke-width="4" fill="none" opacity="${0.5-r*0.1}"/>`).join('')}
    <path d="M470 800 L560 520 h160 L810 800 Z" fill="#1b2a3a"/>
    <path d="M600 520 L618 210 h44 L680 520 Z" fill="#e8e2d4"/>
    <path d="M612 400 L668 400 L674 470 L606 470 Z" fill="#c14b3a"/>
    <path d="M620 268 L660 268 L664 330 L616 330 Z" fill="#c14b3a"/>
    <rect x="606" y="196" width="68" height="16" rx="4" fill="#22344a"/>
    <rect x="620" y="148" width="40" height="50" rx="6" fill="#22344a"/>
    <circle cx="640" cy="173" r="17" fill="#ffd76a"/><circle cx="640" cy="173" r="34" fill="#ffd76a" opacity="0.3"/>
    <polygon points="612,148 668,148 640,116" fill="#22344a"/>
    <rect x="630" y="452" width="20" height="34" rx="9" fill="#22344a"/>
  </svg>`;
}
