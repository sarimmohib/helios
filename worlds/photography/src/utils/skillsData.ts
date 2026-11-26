export type DisciplineId =
  | 'all'
  | 'storm-sky'
  | 'lunar-eclipse'
  | 'twilight-geometry'
  | 'nocturnal-light';

export interface DisciplineProfile {
  id: Exclude<DisciplineId, 'all'>;
  index: string;
  name: string;
  craftFocus: string;
  techniqueSummary: string;
  accentHex: string;
  keyMetric: string;
}

export interface PhotoPlate {
  id: string;
  plateNumber: string;
  title: string;
  src: string;
  discipline: Exclude<DisciplineId, 'all'>;
  aspect: 'portrait' | 'landscape' | 'wide';
  featuredSpan?: 'hero' | 'wide' | 'tall' | 'standard';
  technique: string;
  craftNote: string;
  specs: {
    focalLength: string;
    aperture: string;
    shutter: string;
    iso: string;
  };
  moodColor: string;
}

export const DISCIPLINE_PROFILES: DisciplineProfile[] = [
  {
    id: 'storm-sky',
    index: '01',
    name: 'Storm & Atmospheric Dynamics',
    craftFocus: 'Transient lightning timing, anvil cumulonimbus exposure & dynamic cloud highlights',
    techniqueSummary:
      'Metering for razor-sharp cloud edges against deep cobalt skies while catching millisecond electrical discharges.',
    accentHex: '#A78BFA',
    keyMetric: '7 Plates · High Dynamic Range',
  },
  {
    id: 'lunar-eclipse',
    index: '02',
    name: 'Lunar & Celestial Studies',
    craftFocus: 'Spot-metered moon discs, atmospheric haloes & negative-space framing',
    techniqueSummary:
      'Balancing extreme luminance ratios so lunar craters, crimson eclipses, and foreground silhouettes preserve crisp separation.',
    accentHex: '#E85D3F',
    keyMetric: '6 Plates · Spot-Metered Optics',
  },
  {
    id: 'twilight-geometry',
    index: '03',
    name: 'Twilight & Horizon Geometry',
    craftFocus: 'Blue-hour architectural verticals, horizon lines & leading-wire silhouettes',
    techniqueSummary:
      'Anchoring sweeping dusk cloud banks with floodlight masts, rooftop parapets, and disciplined symmetry.',
    accentHex: '#E89A3C',
    keyMetric: '5 Plates · Blue & Golden Hour',
  },
  {
    id: 'nocturnal-light',
    index: '04',
    name: 'Nocturnal Light & Color',
    craftFocus: 'Mixed practical lighting, uplighted foliage & dark-adaptation grain control',
    techniqueSummary:
      'Sculpting night scenes with existing sodium lamps, brake trails, and floodlights without blowing shadow tone.',
    accentHex: '#38BDF8',
    keyMetric: '4 Plates · Low-Light Precision',
  },
];

export const PHOTO_PLATES: PhotoPlate[] = [
  {
    id: 'plate-01',
    plateNumber: '01',
    title: 'Violet Discharge Through Rain',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.41.38_PM_fed95bd2.jpeg',
    discipline: 'storm-sky',
    aspect: 'portrait',
    featuredSpan: 'hero',
    technique: 'Burst Capture Through Wet Glass',
    craftNote:
      'Anticipated storm-cell cadence from inside a moving cabin, preserving raindrop refraction on the windshield and subtle telemetry glow on the console.',
    specs: { focalLength: '26mm', aperture: 'f/1.6', shutter: '1/12s', iso: '1250' },
    moodColor: '#9D6BFF',
  },
  {
    id: 'plate-02',
    plateNumber: '02',
    title: 'Blood Moon & Water Reflection',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.42.39_PM__1__9eb29db0.jpeg',
    discipline: 'lunar-eclipse',
    aspect: 'landscape',
    featuredSpan: 'wide',
    technique: 'Crimson Halo Minimalism',
    craftNote:
      'Isolated a blood-red halo moon behind fine silhouette branches, counterbalanced by a single amber lantern reflection along the lower water plane.',
    specs: { focalLength: '77mm', aperture: 'f/2.8', shutter: '1/4s', iso: '640' },
    moodColor: '#DC2626',
  },
  {
    id: 'plate-03',
    plateNumber: '03',
    title: 'Copper Arc Behind Power Lines',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.58_PM_40f79a3d.jpeg',
    discipline: 'storm-sky',
    aspect: 'wide',
    featuredSpan: 'wide',
    technique: 'Widescreen Atmospheric Layering',
    craftNote:
      'Used foreground utility wires as diagonal staff lines slicing directly across an amber storm-cloud lightning discharge.',
    specs: { focalLength: '24mm', aperture: 'f/1.8', shutter: '1/8s', iso: '1000' },
    moodColor: '#C26D3A',
  },
  {
    id: 'plate-04',
    plateNumber: '04',
    title: 'Moonrise Over the Pitch',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.56_PM__2__d4b1eaac.jpeg',
    discipline: 'lunar-eclipse',
    aspect: 'portrait',
    featuredSpan: 'tall',
    technique: 'Layered Depth & Atmospheric Glow',
    craftNote:
      'Retained crisp grass texture and goal-net geometry in the foreground while holding a soft golden lunar corona over the dark ridgeline.',
    specs: { focalLength: '26mm', aperture: 'f/1.6', shutter: '1/10s', iso: '800' },
    moodColor: '#D9A05B',
  },
  {
    id: 'plate-05',
    plateNumber: '05',
    title: 'Ember Solar Disc',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.42.39_PM__2__0b3fd6ce.jpeg',
    discipline: 'lunar-eclipse',
    aspect: 'landscape',
    featuredSpan: 'standard',
    technique: 'Underexposed Telephoto Compression',
    craftNote:
      'Stopped down exposure bias heavily to carve horizontal cloud strata directly across a deep-crimson setting disc.',
    specs: { focalLength: '120mm', aperture: 'f/4.0', shutter: '1/500s', iso: '100' },
    moodColor: '#E11D48',
  },
  {
    id: 'plate-06',
    plateNumber: '06',
    title: 'Nocturnal Palms & Tail-Light Trail',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.55_PM_03ef87bf.jpeg',
    discipline: 'nocturnal-light',
    aspect: 'landscape',
    featuredSpan: 'standard',
    technique: 'Practical Uplight Balancing',
    craftNote:
      'Paired cool ground-mounted palm uplights and warm perimeter string bulbs with crisp crimson LED brake bars on the right flank.',
    specs: { focalLength: '14mm', aperture: 'f/2.2', shutter: '1/15s', iso: '640' },
    moodColor: '#E89A3C',
  },
  {
    id: 'plate-07',
    plateNumber: '07',
    title: 'Match Point Before Nightfall',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.58_PM__1__93bd46b3.jpeg',
    discipline: 'twilight-geometry',
    aspect: 'portrait',
    featuredSpan: 'tall',
    technique: 'Architectural Vertical Rhythm',
    craftNote:
      'Framed towering metallic floodlight pylons against pink-lit cumulonimbus towers while anchoring scale with a lone court player.',
    specs: { focalLength: '52mm', aperture: 'f/2.0', shutter: '1/250s', iso: '160' },
    moodColor: '#F4A261',
  },
  {
    id: 'plate-08',
    plateNumber: '08',
    title: 'Towering Cumulus Avenue',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.54_PM_316017cc.jpeg',
    discipline: 'storm-sky',
    aspect: 'landscape',
    featuredSpan: 'wide',
    technique: 'Chiaroscuro Cloud Sculpting',
    craftNote:
      'Underexposed the foreground boulevard and red transit shelter to preserve full tonal relief inside a massive sunlit convective cloud wall.',
    specs: { focalLength: '77mm', aperture: 'f/2.8', shutter: '1/1200s', iso: '64' },
    moodColor: '#60A5FA',
  },
  {
    id: 'plate-09',
    plateNumber: '09',
    title: 'Silver Break & Painted Crown',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.42.39_PM_48a34811.jpeg',
    discipline: 'storm-sky',
    aspect: 'portrait',
    featuredSpan: 'standard',
    technique: 'Foreground Cultural Framing',
    craftNote:
      'Placed vivid hand-painted truck art along the bottom frame edge as a chromatic counterweight to bruised storm clouds parting around the moon.',
    specs: { focalLength: '26mm', aperture: 'f/1.6', shutter: '1/10s', iso: '800' },
    moodColor: '#94A3B8',
  },
  {
    id: 'plate-10',
    plateNumber: '10',
    title: 'Slate Storm Shelf Over Ridge',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.55_PM__1__da694dfa.jpeg',
    discipline: 'storm-sky',
    aspect: 'landscape',
    featuredSpan: 'standard',
    technique: 'Monochromatic Sky Compression',
    craftNote:
      'Exposed strictly for silver-green rain shafts and turbulent cloud underbellies above a minimalist concrete barrier.',
    specs: { focalLength: '35mm', aperture: 'f/2.0', shutter: '1/400s', iso: '100' },
    moodColor: '#64748B',
  },
  {
    id: 'plate-11',
    plateNumber: '11',
    title: 'Anvil Cloud Behind Gate Pillars',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.55_PM__2__9fa56719.jpeg',
    discipline: 'storm-sky',
    aspect: 'landscape',
    featuredSpan: 'standard',
    technique: 'Deep Cobalt Contrast Grading',
    craftNote:
      'Used the dark pine trunk and twin spherical gate lamps to frame a dense cauliflower cloud crest against midnight-blue upper atmosphere.',
    specs: { focalLength: '50mm', aperture: 'f/2.4', shutter: '1/1600s', iso: '50' },
    moodColor: '#3B82F6',
  },
  {
    id: 'plate-12',
    plateNumber: '12',
    title: 'Golden Parting Over Bougainvillea',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.56_PM_9ba47a08.jpeg',
    discipline: 'twilight-geometry',
    aspect: 'landscape',
    featuredSpan: 'standard',
    technique: 'Leading Curb Perspective',
    craftNote:
      'Guided the eye along wet roadside paving into warm dusk breaks glowing behind heavy rain clouds and magenta foliage.',
    specs: { focalLength: '26mm', aperture: 'f/1.8', shutter: '1/120s', iso: '125' },
    moodColor: '#E89A3C',
  },
  {
    id: 'plate-13',
    plateNumber: '13',
    title: 'Waxing Crescent & Evening Star',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.56_PM__1__f814d2d8.jpeg',
    discipline: 'lunar-eclipse',
    aspect: 'portrait',
    featuredSpan: 'standard',
    technique: 'Negative-Space Celestial Study',
    craftNote:
      'Centered a razor-thin crescent moon with subtle earthshine across an expansive deep-teal-to-black gradient, punctuated by a distant planet.',
    specs: { focalLength: '77mm', aperture: 'f/2.8', shutter: '1/6s', iso: '640' },
    moodColor: '#38BDF8',
  },
  {
    id: 'plate-14',
    plateNumber: '14',
    title: 'Silver Lining Through Pines',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.57_PM_1b5e157b.jpeg',
    discipline: 'nocturnal-light',
    aspect: 'portrait',
    featuredSpan: 'tall',
    technique: 'Foliage Frame & Symmetry',
    craftNote:
      'Anchored the lower corners with twin architectural globe lanterns while intricate pine needle silhouettes carve into moonlit cloud vapor.',
    specs: { focalLength: '26mm', aperture: 'f/1.6', shutter: '1/8s', iso: '1000' },
    moodColor: '#94A3B8',
  },
  {
    id: 'plate-15',
    plateNumber: '15',
    title: 'Overcast Teal Above Red Brick',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.57_PM__1__b1762e82.jpeg',
    discipline: 'storm-sky',
    aspect: 'portrait',
    featuredSpan: 'standard',
    technique: 'Muted Architectural Contrast',
    craftNote:
      'Let 75% of the vertical frame breathe with rolling storm-teal clouds while a lone ochre parapet cube echoes against dark brick masonry.',
    specs: { focalLength: '26mm', aperture: 'f/1.8', shutter: '1/180s', iso: '100' },
    moodColor: '#475569',
  },
  {
    id: 'plate-16',
    plateNumber: '16',
    title: 'Crimson Eclipse Between Brick Towers',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.57_PM__2__72331cf1.jpeg',
    discipline: 'lunar-eclipse',
    aspect: 'portrait',
    featuredSpan: 'standard',
    technique: 'Minimalist Scale & Urban Canyon',
    craftNote:
      'Framed two monumental dark brick facades as converging parentheses around a solitary blood-orange lunar sliver.',
    specs: { focalLength: '26mm', aperture: 'f/1.6', shutter: '1/15s', iso: '800' },
    moodColor: '#EA580C',
  },
  {
    id: 'plate-17',
    plateNumber: '17',
    title: 'Copper Harvest Moon & Streetlamp',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.58_PM__2__93d9ddb4.jpeg',
    discipline: 'lunar-eclipse',
    aspect: 'portrait',
    featuredSpan: 'standard',
    technique: 'Warm-Cool Dual Light Study',
    craftNote:
      'Balanced the amber gibbous moon above dark tree crowns with a piercing white courtyard floodlight and metallic car contours below.',
    specs: { focalLength: '52mm', aperture: 'f/2.2', shutter: '1/12s', iso: '640' },
    moodColor: '#F97316',
  },
  {
    id: 'plate-18',
    plateNumber: '18',
    title: 'Emerald Canopy Against Midnight',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.59_PM_01f97f7e.jpeg',
    discipline: 'nocturnal-light',
    aspect: 'portrait',
    featuredSpan: 'standard',
    technique: 'Asymmetric Botanical Rim Light',
    craftNote:
      'Positioned illuminated eucalyptus foliage along the entire right edge to leave a deep obsidian vertical expanse on the left.',
    specs: { focalLength: '26mm', aperture: 'f/1.6', shutter: '1/6s', iso: '1250' },
    moodColor: '#34D399',
  },
  {
    id: 'plate-19',
    plateNumber: '19',
    title: 'Brick Corridor Under Starlight',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.59_PM__1__42acb570.jpeg',
    discipline: 'nocturnal-light',
    aspect: 'portrait',
    featuredSpan: 'tall',
    technique: 'Long-Exposure Alleyway Perspective',
    craftNote:
      'Merged warm terracotta facade texture, cool blue-lit security wire, and crisp pinpoint stars in a narrow vertical canyon.',
    specs: { focalLength: '14mm', aperture: 'f/2.2', shutter: '1/4s', iso: '1600' },
    moodColor: '#38BDF8',
  },
  {
    id: 'plate-20',
    plateNumber: '20',
    title: 'Dusk Court & Mountain Crest',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.53_PM_ba8c539f.jpeg',
    discipline: 'twilight-geometry',
    aspect: 'landscape',
    featuredSpan: 'wide',
    technique: 'Ultra-Wide Court Convergence',
    craftNote:
      'Dropped to a low wide perspective so chalk court lines lead directly toward mountain ridges and glowing peach cloud banks.',
    specs: { focalLength: '14mm', aperture: 'f/2.2', shutter: '1/120s', iso: '100' },
    moodColor: '#E89A3C',
  },
  {
    id: 'plate-21',
    plateNumber: '21',
    title: 'Gold Horizon From the Rooftop',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.44.53_PM__1__4e8f8a4d.jpeg',
    discipline: 'twilight-geometry',
    aspect: 'landscape',
    featuredSpan: 'standard',
    technique: 'Strata Cloud Backlighting',
    craftNote:
      'Anchored the lower third with a stark concrete parapet wall to emphasize sweeping amber cirrus filaments across the open valley.',
    specs: { focalLength: '26mm', aperture: 'f/1.8', shutter: '1/640s', iso: '50' },
    moodColor: '#F59E0B',
  },
  {
    id: 'plate-22',
    plateNumber: '22',
    title: 'Coral Sky & Utility Silhouette',
    src: '/assets/aistudio/WhatsApp_Image_2026-11-22_at_11.45.00_PM_3eb06706.jpeg',
    discipline: 'twilight-geometry',
    aspect: 'portrait',
    featuredSpan: 'standard',
    technique: 'High-Contrast Sunset Silhouette',
    craftNote:
      'Preserved delicate overhead cable tension and dark campus rooftops against an explosive apricot-and-rose evening gradient.',
    specs: { focalLength: '26mm', aperture: 'f/1.8', shutter: '1/240s', iso: '80' },
    moodColor: '#FB7185',
  },
];
