export type StageId =
  | 'vault'
  | 'lab1'
  | 'lab2'
  | 'lab3'
  | 'lab4'
  | 'file000'
  | 'jackpot';

export interface SpecimenNode {
  id: string;
  label: string;
  reading: string;
  clue: string;
}

export interface LabDefinition {
  id: StageId;
  index: number;
  code: string;
  title: string;
  subtitle: string;
  oreName: string;
  accentHex: string;
  fogHex: string;
  zCenter: number;
  cameraOffset: [number, number, number];
  lookOffset: [number, number, number];
  riddlePrompt: string;
  riddleHint: string;
  acceptedAnswers: string[];
  canonicalAnswer: string;
  specimens: SpecimenNode[];
}

export const STAGE_ORDER: StageId[] = [
  'vault',
  'lab1',
  'lab2',
  'lab3',
  'lab4',
  'file000',
  'jackpot',
];

export const LAB_DEFINITIONS: Record<StageId, LabDefinition> = {
  vault: {
    id: 'vault',
    index: 0,
    code: 'SECTOR 00',
    title: 'Outer Technology Vault',
    subtitle: 'Primary Titanium Bulkhead & Hydraulic Iris Seal',
    oreName: 'Titanium-Carbide Alloy',
    accentHex: '#38bdf8',
    fogHex: '#070b14',
    zCenter: 0,
    cameraOffset: [0, 2.55, 13.0],
    lookOffset: [0, 1.35, -4.0],
    riddlePrompt: '',
    riddleHint: '',
    acceptedAnswers: [],
    canonicalAnswer: '',
    specimens: [],
  },
  lab1: {
    id: 'lab1',
    index: 1,
    code: 'ORE LAB 01',
    title: 'Ignis Ferrum Forge',
    subtitle: 'Thermal Smelting & Ferromagnetic Induction Bay',
    oreName: 'Pyrite-Ferrum Core',
    accentHex: '#ff6b2b',
    fogHex: '#160906',
    zCenter: -34,
    cameraOffset: [0, 3.3, 11.4],
    lookOffset: [0, 1.9, 0],
    riddlePrompt:
      'I am born in the furnace and pulled unseen by the lodestone, yet salt and water turn my armor to red dust. Strike me and I ring; forge me and I hold the vault together. What metal am I?',
    riddleHint:
      'Its chemical symbol is Fe, derived from the Latin word Ferrum.',
    acceptedAnswers: ['iron', 'ferrum', 'fe', 'metallic iron'],
    canonicalAnswer: 'IRON',
    specimens: [
      {
        id: 'lab1-crucible',
        label: 'Magma Crucible',
        reading: '1,538 °C · Melting Threshold',
        clue: 'The crucible stabilizes precisely at the melting point of elemental Ferrum.',
      },
      {
        id: 'lab1-coils',
        label: 'Induction Rings',
        reading: '4.8 Tesla · Ferromagnetic Flux',
        clue: 'Strong attraction to magnetic fields separates this heavy dark ore from slag.',
      },
      {
        id: 'lab1-seal',
        label: 'Oxide Seal Plate',
        reading: 'Fe₂O₃ · Rust Horizon',
        clue: 'Exposure to moisture and oxygen stains the sample crimson-orange.',
      },
    ],
  },
  lab2: {
    id: 'lab2',
    index: 2,
    code: 'ORE LAB 02',
    title: 'Cryo-Quartz Resonance Bay',
    subtitle: 'Piezoelectric Lattice & Harmonic Frequency Chamber',
    oreName: 'Cryo-Quartz Crystal',
    accentHex: '#38bdf8',
    fogHex: '#06121e',
    zCenter: -68,
    cameraOffset: [0, 3.4, 11.6],
    lookOffset: [0, 2.0, 0],
    riddlePrompt:
      'Clear as winter ice yet born of pressure and stone, squeeze my lattice and I spark with silent voltage; strike my facet and I keep the steady beat of every watch. What crystal am I?',
    riddleHint:
      'A six-sided silicon dioxide crystal famous for 32,768 Hz oscillator precision.',
    acceptedAnswers: ['quartz', 'cryo-quartz', 'cryoquartz', 'silica', 'silicon dioxide'],
    canonicalAnswer: 'QUARTZ',
    specimens: [
      {
        id: 'lab2-spire',
        label: 'Hexagonal Spire',
        reading: 'SiO₂ · Mohs Hardness 7',
        clue: 'Six-sided prismatic geometry formed deep beneath tectonic pressure.',
      },
      {
        id: 'lab2-rings',
        label: 'Tuning Rings',
        reading: '32,768 Hz · Piezo Beat',
        clue: 'Mechanical compression across the crystal faces produces rhythmic electrical pulses.',
      },
      {
        id: 'lab2-prism',
        label: 'Resonator Core',
        reading: '-42 °C · Acoustic Lock',
        clue: 'Every precision chronometer relies on this crystal to count seconds.',
      },
    ],
  },
  lab3: {
    id: 'lab3',
    index: 3,
    code: 'ORE LAB 03',
    title: 'Bio-Lumen Mycelia Vault',
    subtitle: 'Cold Bioluminescence & Isotope Containment Dome',
    oreName: 'Phosphor-Uranite',
    accentHex: '#10b981',
    fogHex: '#051510',
    zCenter: -102,
    cameraOffset: [0, 3.4, 11.6],
    lookOffset: [0, 2.0, 0],
    riddlePrompt:
      'Named for the light-bearer of the dawn, I glow cold in the dark without fire or flame, shining brightest inside deep mineral veins and living spores. What element gives me my name?',
    riddleHint:
      'Element 15 on the periodic table; from Greek meaning "bringer of light".',
    acceptedAnswers: ['phosphorus', 'phosphor', 'phosphorous', 'phosphor-uranite', 'p'],
    canonicalAnswer: 'PHOSPHORUS',
    specimens: [
      {
        id: 'lab3-column',
        label: 'Phosphor Column',
        reading: '528 nm · Cold Emission',
        clue: 'Emits radiant green-white light at room temperature with zero combustion heat.',
      },
      {
        id: 'lab3-pod',
        label: 'Spore Chamber',
        reading: 'ATP Cycle · Bio-Flux',
        clue: 'Essential to living energy transfer and the glow of deep-cave organisms.',
      },
      {
        id: 'lab3-scanner',
        label: 'Spectral Array',
        reading: 'Atomic No. 15 · Dawn-Bearer',
        clue: 'Ancient alchemists named it the Morning Star element after isolating it in darkness.',
      },
    ],
  },
  lab4: {
    id: 'lab4',
    index: 4,
    code: 'ORE LAB 04',
    title: 'Singularity Obsidian Observatory',
    subtitle: 'Gravitational Lens & Amorphous Volcanic Glass Bay',
    oreName: 'Void-Obsidian',
    accentHex: '#a78bfa',
    fogHex: '#0c081a',
    zCenter: -136,
    cameraOffset: [0, 3.5, 11.8],
    lookOffset: [0, 2.1, 0],
    riddlePrompt:
      'Forged when volcano fire freezes in an instant, sharper than surgical steel, blacker than the void between stars—I have no crystal grain at all. What volcanic glass am I?',
    riddleHint:
      'A jet-black amorphous mineral glass prized for ancient blades and dark scrying mirrors.',
    acceptedAnswers: ['obsidian', 'void-obsidian', 'volcanic glass', 'black glass'],
    canonicalAnswer: 'OBSIDIAN',
    specimens: [
      {
        id: 'lab4-singularity',
        label: 'Gravity Well',
        reading: '0.00 Grain · Amorphous',
        clue: 'Rapid cooling locked molten rhyolite before any crystal lattice could form.',
      },
      {
        id: 'lab4-gimbal',
        label: 'Gyroscopic Gimbal',
        reading: '3 nm Edge · Conchoidal',
        clue: 'Fractures along smooth curved shells to produce an edge thinner than steel.',
      },
      {
        id: 'lab4-shards',
        label: 'Orbiting Shards',
        reading: '99.4% Light Absorption',
        clue: 'Jet-black volcanic glass polished by ancients into dark mirrors.',
      },
    ],
  },
  file000: {
    id: 'file000',
    index: 5,
    code: 'FILE000',
    title: 'FILE000 — Apex Archive Core',
    subtitle: 'Master Cryptex Synthesis & Unrefined Origin Seal',
    oreName: 'Prime Aetherium Ore',
    accentHex: '#f59e0b',
    fogHex: '#120d05',
    zCenter: -170,
    cameraOffset: [0, 3.6, 12.2],
    lookOffset: [0, 2.2, 0],
    riddlePrompt:
      'Four chambers you unsealed to reach FILE000: Forged Iron, Singing Quartz, Cold Phosphorus, and Dark Obsidian. Yet the master key is none of the four—it is the single word for raw mineral rock before any lab refines it, and sits at the heart of every lab title. Three letters breach FILE000.',
    riddleHint:
      'Every chamber you visited is an "___ Lab". Three letters: O - R - E.',
    acceptedAnswers: ['ore', 'ores', 'the ore'],
    canonicalAnswer: 'ORE',
    specimens: [
      {
        id: 'file000-conduit',
        label: 'Four-Lab Conduit',
        reading: '4 / 4 Sectors Linked',
        clue: 'All four laboratories refined raw earth into metal, crystal, light, and glass.',
      },
      {
        id: 'file000-tesseract',
        label: 'FILE000 Cryptex',
        reading: '3-Glyph Master Lock',
        clue: 'Before smelting, cutting, or extraction, every specimen begins as raw ___.',
      },
    ],
  },
  jackpot: {
    id: 'jackpot',
    index: 6,
    code: 'JACKPOT',
    title: 'FILE000 BREACHED',
    subtitle: 'Aetherium Jackpot Core Harmonized',
    oreName: 'Harmonic Aetherium',
    accentHex: '#fbbf24',
    fogHex: '#181004',
    zCenter: -170,
    cameraOffset: [0, 4.2, 13.8],
    lookOffset: [0, 2.3, 0],
    riddlePrompt: '',
    riddleHint: '',
    acceptedAnswers: [],
    canonicalAnswer: '',
    specimens: [],
  },
};

export const LAB_SEQUENCE: StageId[] = ['lab1', 'lab2', 'lab3', 'lab4', 'file000'];
