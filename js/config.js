/* ============================================================
   HELIOS — EDIT YOUR UNIVERSE HERE
   The sun carries the biography and opens the full portfolio.
   Each planet is a section; Beacon docks the Haider Console.
   Rename, recolor, re-orbit or rewrite anything below — the
   scene, navigation, labels and panels all derive from this.
   `portal` mounts a live page that expands out of the body.
   ============================================================ */

export const SYSTEM = {
  owner: 'HAIDER',
  systemMusic: './audio/system-runaway-orchestral.mp3',
  tagline: 'CS · SEMESTER 01 · FAST NUCES',
  sun: {
    id: 'sol',
    name: 'SOL',
    section: 'The Biography',
    hue: '#ffb347',
    radius: 5,
    portal: './portals/haider/', music: './audio/sol-reflections.mp3',
    portalAccent: '#c6ff4a',
    kicker: 'STAR · CLASS G2V · CENTER OF EVERYTHING',
    title: 'Muhammad Haider Abdullah',
    role: 'CS Undergrad · Builder of Games & Worlds',
    bio: [
      `I'm Haider — a first-semester CS student at FAST NUCES who treats the browser like a console. I build playable things: a hundred-game retro system, a portfolio that behaves like a player card, and a solar you can fly through. Everything I ship is plain HTML, CSS and JavaScript — no build step, no dependencies, no excuses.`,
      `My rule set is simple: if it isn't playable, it isn't finished. Motion is meaning, feedback is dopamine, and 60fps is a design feature. The sun you're orbiting opens my full portfolio; the teal beacon at the edge docks my console. Pick a world and press start.`
    ],
    stats: [
      { value: '100', label: 'playable games' },
      { value: '20', label: 'game engines' },
      { value: '∞', label: 'escalating levels' },
      { value: '01', label: 'semester · player 01' }
    ],
    currently: 'Building in public — Semester 01, FAST NUCES',
    ctas: [
      { label: 'Explore the Bucket List', goto: 'bucket-list' },
      { label: 'Play the Console', goto: 'beacon' }
    ]
  },

  planets: [
    {
      id: 'beacon', name: 'BEACON', section: 'Console', hue: '#2fe6c8',
      radius: 0.95, orbit: 15, speed: 0.46, incl: 0.06, type: 'rocky',
      portal: './portals/console/',
      portalAccent: '#7c5cff',
      blurb: 'A retro system docked at the edge of the solar — 100 cartridges, 20 engines, infinite levels. Approach and the airlock opens straight into the console.',
      content: { type: 'console' }
    },
    {
      id: 'sands', name: 'SANDS', section: 'Battle Royale', hue: '#ff5a3c',
      radius: 2.2, orbit: 22, speed: 0.09, incl: 0.08, type: 'rocky',
      portal: './worlds/sands-of-sovereignty/dist/', portalAccent: '#fbbf24',
      blurb: 'A desert world of shifting dunes and buried pyramids. Four champions — Ottoman, Superhero, Viking, Ancient Ruler — fight a 3D battle royale across the sands.',
      content: { type: 'world' }
    },
    {
      id: 'aetherium', name: 'AETHERIUM', section: 'The Vault', hue: '#38bdf8',
      radius: 1.8, orbit: 30, speed: 0.075, incl: -0.06, type: 'ice', rings: true,
      portal: './worlds/aetherium-vault-—-file000/dist/', portalAccent: '#38bdf8',
      blurb: 'A crystalline vault descending through four ore laboratories toward the FILE000 master cipher and the jackpot core. Descend and crack it.',
      content: { type: 'world' }
    },
    {
      id: 'bucket-list', name: 'BUCKET LIST', section: 'Bucket List', hue: '#4ade80',
      radius: 2.4, orbit: 39, speed: 0.062, incl: 0.04, type: 'rocky', moon: true,
      portal: './worlds/bucket-list/dist/', portalAccent: '#4ade80', music: './audio/bucket-list-just-keep-watching.mp3',
      blurb: 'The traveling world — a 3D Earth bucket-list explorer. Spin the globe, pick a destination, read its conditions and curated photography, and check it off.',
      content: { type: 'world' }
    },
    {
      id: 'terre', name: 'TERRE', section: 'Clay Court', hue: '#e86a3e',
      radius: 1.5, orbit: 50, speed: 0.052, incl: -0.09, type: 'rocky',
      portal: './worlds/terre-battue-—-clay-court-tennis-&-athletic-motivation (1)/dist/', portalAccent: '#e6f02a', music: './audio/terre-way-down-we-go.mp3',
      blurb: 'A red-clay world of tennis and athletic fire. Babolat court setup, legendary mindset slides, and multi-sport skill radar charts.',
      content: { type: 'world' }
    },
    {
      id: 'photography', name: 'PHOTOGRAPHY', section: 'Photography', hue: '#8e93a0',
      radius: 1.3, orbit: 63, speed: 0.044, incl: 0.07, type: 'ice',
      portal: './worlds/photography/dist/', portalAccent: '#e89a3c', quickPortal: true, music: './audio/photography-guddiyan.mp3',
      blurb: 'A moonlit world of atmospheric photography — 22 lunar, storm-front and twilight studies that react to cursor and scroll. The photography archive of the system.',
      content: { type: 'world' }
    }
  ]
};

export const PALETTE = {
  void: '#040309',
  ink: '#f4efe6',
  muted: '#9a93ad',
  cyan: '#37e6ff',
  acid: '#a6ff3f',
  magenta: '#ff3fa4',
  violet: '#8b5cff',
  amber: '#ffb020',
  ember: '#ff5a3c',
  teal: '#2fe6c8'
};

export const NEBULA_MOODS = [
  ['#8b5cff', '#2fe6c8', '#ff3fa4'],
  ['#37a6ff', '#8b5cff', '#2fe6c8'],
  ['#ff5a3c', '#ffb020', '#ff3fa4'],
  ['#2fe6c8', '#a6ff3f', '#37a6ff']
];