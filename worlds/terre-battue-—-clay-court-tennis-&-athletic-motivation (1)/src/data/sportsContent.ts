export interface MotivationalQuote {
  id: string;
  quote: string;
  author: string;
  role: string;
  category: 'tennis' | 'mindset';
}

export interface AthleteMotivation {
  id: string;
  name: string;
  sport: string;
  numberLabel: string;
  pillar: string;
  quote: string;
  takeaway: string;
  image: string;
  imageAlt: string;
  accentColor: string;
  highlights: { label: string; value: string }[];
}

export interface SubSkill {
  name: string;
  score: number;
}

export interface SportRadarProfile {
  id: string;
  name: string;
  shortLabel: string;
  skillLevel: number;
  attractionLevel: number;
  tierLabel: string;
  summary: string;
  gearOrFocus: string;
  subSkills: SubSkill[];
}

export const HERO_CLAY_IMAGE = '/src/assets/images/hero_clay_tennis_1795378548119.jpg';

export const BABOLAT_SETUP = {
  frame: 'Babolat Pure Aero',
  strings: 'RPM Blast 1.25mm · 24 kg',
  footwear: 'Jet Mach 3 Clay',
  surface: 'Crushed Brick Red Clay',
  specs: [
    { label: 'Head Size', value: '645 cm² / 100 sq in' },
    { label: 'Unstrung Weight', value: '300 g' },
    { label: 'Spin Pattern', value: '16 × 19 Aero' },
  ],
};

export const MOTIVATIONAL_QUOTES: MotivationalQuote[] = [
  {
    id: 'nadal-endurance',
    quote: 'You have to fight for every single point as if your whole season depends on that next ball on the line.',
    author: 'Rafael Nadal',
    role: '14-Time Roland Garros Champion',
    category: 'tennis',
  },
  {
    id: 'ashe-start',
    quote: 'Start where you are. Use what you have. Do what you can—especially when the rally stretches past twenty shots.',
    author: 'Arthur Ashe',
    role: 'Grand Slam Champion',
    category: 'tennis',
  },
  {
    id: 'djokovic-pressure',
    quote: 'Pressure is a privilege. When the stadium turns loud, discipline is what keeps the swing quiet and clean.',
    author: 'Novak Djokovic',
    role: '24-Time Grand Slam Champion',
    category: 'tennis',
  },
  {
    id: 'ronaldo-work',
    quote: 'Talent without working hard is nothing. Every extra repetition after training is where separation begins.',
    author: 'Cristiano Ronaldo',
    role: 'Five-Time Ballon d’Or Winner',
    category: 'mindset',
  },
  {
    id: 'phelps-prep',
    quote: 'If you want to be the best, you have to do things on ordinary mornings that other people aren’t willing to do.',
    author: 'Michael Phelps',
    role: '23-Time Olympic Gold Medalist',
    category: 'mindset',
  },
  {
    id: 'king-champion',
    quote: 'Champions keep playing until they get it right—even when the clay is heavy and legs are burning.',
    author: 'Billie Jean King',
    role: '12-Time Major Singles Champion',
    category: 'tennis',
  },
];

export const MOTIVATION_ATHLETES: AthleteMotivation[] = [
  {
    id: 'nadal',
    name: 'Rafael Nadal',
    sport: 'Tennis · Red Clay',
    numberLabel: '14',
    pillar: 'Relentless Point-by-Point Grit',
    quote: 'I never look at the scoreboard as an excuse. Every rally on red clay is a new chance to outwork doubt.',
    takeaway: 'Models how to play high-margin topspin with a Babolat Pure Aero frame while treating 0–40 the same as 40–0.',
    image: '/src/assets/images/player_nadal_1795378547916.jpg',
    imageAlt: 'Left-handed clay court tennis champion hitting a topspin forehand with a yellow and black racquet',
    accentColor: '#C84B24',
    highlights: [
      { label: 'Roland Garros Titles', value: '14' },
      { label: 'Clay Win Rate', value: '90.5%' },
      { label: 'Racquet DNA', value: 'Babolat Aero' },
    ],
  },
  {
    id: 'ronaldo',
    name: 'Cristiano Ronaldo',
    sport: 'Football',
    numberLabel: '07',
    pillar: 'Obsessive Work Ethic & Longevity',
    quote: 'Dreams are not what you see in sleep—they are the discipline that pulls you onto the pitch before anyone else.',
    takeaway: 'Proves that physical conditioning, sprint mechanics, and daily recovery habits compound across decades.',
    image: '/src/assets/images/player_cristiano_ronaldo_1795378566396.jpg',
    imageAlt: 'Cristiano Ronaldo leaping mid-air in black and white number 7 kit under stadium floodlights',
    accentColor: '#E6F02A',
    highlights: [
      { label: 'Ballon d’Or', value: '5×' },
      { label: 'Career Goals', value: '900+' },
      { label: 'Core Trait', value: 'Daily Output' },
    ],
  },
  {
    id: 'djokovic',
    name: 'Novak Djokovic',
    sport: 'Tennis · All Surfaces',
    numberLabel: '24',
    pillar: 'Mental Elasticity Under Fire',
    quote: 'When the crowd swells against you, breathe lower, trust your footwork, and turn defense into counter-attack.',
    takeaway: 'Sets the standard for open-stance balance, breath control between points, and turning tight tiebreaks.',
    image: '/src/assets/images/player_novak_djokovic_1795378566254.jpg',
    imageAlt: 'Novak Djokovic sliding into a two-handed backhand return on hard court',
    accentColor: '#3B82F6',
    highlights: [
      { label: 'Grand Slams', value: '24' },
      { label: 'Weeks at No. 1', value: '428' },
      { label: 'Core Trait', value: 'Composure' },
    ],
  },
  {
    id: 'phelps',
    name: 'Michael Phelps',
    sport: 'Olympic Swimming',
    numberLabel: '23',
    pillar: 'Unbroken Daily Preparation',
    quote: 'You can’t put a limit on anything. The more you dream, the farther you get—provided you never skip the work.',
    takeaway: 'Demonstrates race-pace visualization and showing up on the toughest training mornings without negotiation.',
    image: '/src/assets/images/player_phelps_1795378548179.jpg',
    imageAlt: 'Michael Phelps swimming butterfly stroke emerging through churning turquoise water',
    accentColor: '#06B6D4',
    highlights: [
      { label: 'Olympic Golds', value: '23' },
      { label: 'Total Medals', value: '28' },
      { label: 'Core Trait', value: 'Consistency' },
    ],
  },
];

export const SPORT_RADAR_PROFILES: SportRadarProfile[] = [
  {
    id: 'tennis',
    name: 'Tennis',
    shortLabel: 'Tennis',
    skillLevel: 5.0,
    attractionLevel: 5.0,
    tierLabel: 'Full Level (5.0 / 5)',
    summary: 'Primary discipline and deepest competitive obsession—built around heavy topspin geometry, sliding on red clay, and Babolat racquet responsiveness.',
    gearOrFocus: 'Babolat Pure Aero · RPM Blast · Clay Baseline',
    subSkills: [
      { name: 'Forehand Topspin & Whip', score: 98 },
      { name: 'Clay Sliding & Footwork', score: 95 },
      { name: 'Match Point Composure', score: 94 },
      { name: 'First Serve Placement', score: 90 },
    ],
  },
  {
    id: 'cricket',
    name: 'Cricket',
    shortLabel: 'Cricket',
    skillLevel: 4.0,
    attractionLevel: 4.2,
    tierLabel: 'Level 4 (4.0 / 5)',
    summary: 'Strong second sport with sharp hand-eye timing, clean straight-bat balance, and strong tactical reading of pace and bounce.',
    gearOrFocus: 'Front-Foot Drive · Slip Reflexes · Reading Length',
    subSkills: [
      { name: 'Timing & Shot Selection', score: 84 },
      { name: 'Close-Catching Reflex', score: 82 },
      { name: 'Running Between Wickets', score: 78 },
      { name: 'Line & Length Discipline', score: 76 },
    ],
  },
  {
    id: 'table-tennis',
    name: 'Table Tennis',
    shortLabel: 'Table Tennis',
    skillLevel: 3.0,
    attractionLevel: 3.4,
    tierLabel: 'Level 3 (3.0 / 5)',
    summary: 'Fast-twitch indoor crossover sport that sharpens wrist snap, spin reading, and quick recovery between rapid exchanges.',
    gearOrFocus: 'Forehand Topspin Loop · Short Serve Control',
    subSkills: [
      { name: 'Spin Recognition', score: 66 },
      { name: 'Forehand Counter-Loop', score: 64 },
      { name: 'Short-Game Touch', score: 58 },
      { name: 'Lateral Shuffle Speed', score: 60 },
    ],
  },
  {
    id: 'badminton',
    name: 'Badminton',
    shortLabel: 'Badminton',
    skillLevel: 2.5,
    attractionLevel: 2.8,
    tierLabel: 'Average (2.5 / 5)',
    summary: 'Enjoyable racket cousin played at recreational-plus pace—great for overhead pronation and explosive split-step conditioning.',
    gearOrFocus: 'Overhead Clear · Net Drop Touch',
    subSkills: [
      { name: 'Overhead Clear Depth', score: 54 },
      { name: 'Net Kill & Drop', score: 50 },
      { name: 'Lunge Recovery', score: 52 },
      { name: 'Doubles Rotation', score: 48 },
    ],
  },
  {
    id: 'other-games',
    name: 'Other Court & Field Games',
    shortLabel: 'Other Games',
    skillLevel: 2.5,
    attractionLevel: 2.6,
    tierLabel: 'Average (2.5 / 5)',
    summary: 'Balanced all-round athleticism across casual squash, volleyball, and sprint-based recreational games for active recovery.',
    gearOrFocus: 'Cross-Training · Mobility & Aerobic Base',
    subSkills: [
      { name: 'Spatial Awareness', score: 55 },
      { name: 'Rule & Rhythm Adaptability', score: 52 },
      { name: 'Agility Conditioning', score: 50 },
      { name: 'Recreational Endurance', score: 54 },
    ],
  },
  {
    id: 'football',
    name: 'Football',
    shortLabel: 'Football',
    skillLevel: 1.5,
    attractionLevel: 2.1,
    tierLabel: 'Low (1.5 / 5)',
    summary: 'Followed heavily for Ronaldo-level mentality and work ethic inspiration, though played only casually at an entry recreational level.',
    gearOrFocus: 'Cardio Conditioning · Mindset Study',
    subSkills: [
      { name: 'First-Touch Control', score: 32 },
      { name: 'Short Ground Passing', score: 36 },
      { name: 'Sprint Stamina', score: 45 },
      { name: 'Finishing Accuracy', score: 26 },
    ],
  },
];
