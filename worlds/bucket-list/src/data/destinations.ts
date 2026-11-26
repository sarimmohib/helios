export type RegionId = 'all' | 'europe' | 'middle-east' | 'asia-pacific' | 'americas';

export interface DestinationImage {
  src: string;
  caption: string;
  locationLabel: string;
}

export interface DestinationLandmark {
  name: string;
  lat: number;
  lng: number;
  category: string;
  description: string;
}

export interface TravelConditions {
  weather: {
    conditionLabel: string;
    seasonSummary: string;
    tempLowC: number;
    tempHighC: number;
    precipitationChance: string;
    humidityPercent: number;
    windKmh: number;
    daylightHours: string;
    uvIndex: string;
  };
  bestTimeToVisit: {
    primaryWindow: string;
    shoulderWindow: string;
    seasonalNote: string;
  };
  entryAndLogistics: {
    visaPolicy: string;
    gatewayAirport: string;
    airportCode: string;
    transitTip: string;
    drivingSide: 'Right' | 'Left';
    powerPlug: string;
    flightHoursAvg: string;
  };
  moneyAndCulture: {
    currencyCode: string;
    currencyName: string;
    dailyBudgetUSD: string;
    language: string;
    greetingPhrase: string;
    tippingNorm: string;
  };
  packingAndAdvisory: {
    essentialGear: string[];
    safetyAndEtiquette: string;
  };
}

export interface BucketListDestination {
  id: string;
  name: string;
  country: string;
  region: Exclude<RegionId, 'all'>;
  regionLabel: string;
  tagline: string;
  summary: string;
  lat: number;
  lng: number;
  timezone: string;
  mapZoom: number;
  accentHex: string;
  images: DestinationImage[];
  landmarks: DestinationLandmark[];
  travelConditions: TravelConditions;
  bucketListItems: { id: string; label: string }[];
}

export const DESTINATIONS: BucketListDestination[] = [
  {
    id: 'switzerland',
    name: 'Switzerland',
    country: 'Swiss Alps & Zermatt',
    region: 'europe',
    regionLabel: 'Europe',
    tagline: 'Glacier-carved peaks, scenic mountain rails, and emerald alpine valleys',
    summary:
      'From the car-free village of Zermatt beneath the Matterhorn to the panoramic Glacier Express crossing stone viaducts in Graubünden, Switzerland pairs dramatic high-altitude scenery with punctual rail travel.',
    lat: 46.0207,
    lng: 7.7491,
    timezone: 'Europe/Zurich',
    mapZoom: 8,
    accentHex: '#38BDF8',
    images: [
      {
        src: '/src/assets/images/dest_switzerland_1795383061869.jpg',
        caption: 'First golden sunlight hitting the eastern face of the Matterhorn above Zermatt village.',
        locationLabel: 'Zermatt & Matterhorn, Valais',
      },
      {
        src: '/src/assets/images/dest_switzerland_train_1795383085523.jpg',
        caption: 'The Glacier Express crossing the 65-meter stone arches of Landwasser Viaduct.',
        locationLabel: 'Filisur, Graubünden',
      },
    ],
    landmarks: [
      {
        name: 'Matterhorn & Zermatt',
        lat: 46.0207,
        lng: 7.7491,
        category: 'Alpine Peak',
        description: 'Iconic 4,478m pyramid peak above a car-free mountain resort.',
      },
      {
        name: 'Gornergrat Observatory',
        lat: 45.9836,
        lng: 7.7848,
        category: 'Panoramic Ridge',
        description: '3,089m cogwheel railway terminus facing 29 four-thousand-meter peaks.',
      },
      {
        name: 'Landwasser Viaduct',
        lat: 46.6808,
        lng: 9.6761,
        category: 'Scenic Rail',
        description: 'Curved limestone railway bridge along the UNESCO Albula line.',
      },
      {
        name: 'Lauterbrunnen Valley',
        lat: 46.5935,
        lng: 7.9091,
        category: 'Glacial Valley',
        description: 'Steep limestone cliffs framed by 72 cascading alpine waterfalls.',
      },
    ],
    travelConditions: {
      weather: {
        conditionLabel: 'Crisp Alpine Clear',
        seasonSummary: 'Cold mountain mornings with clear visibility and snow above 1,800m.',
        tempLowC: -4,
        tempHighC: 6,
        precipitationChance: '25%',
        humidityPercent: 64,
        windKmh: 14,
        daylightHours: '9h 25m',
        uvIndex: '4 Moderate (High at Altitude)',
      },
      bestTimeToVisit: {
        primaryWindow: 'June – September (hiking) & December – March (snow)',
        shoulderWindow: 'April – May & October (quiet valleys)',
        seasonalNote: 'High alpine cable cars briefly pause in November for annual maintenance.',
      },
      entryAndLogistics: {
        visaPolicy: 'Schengen Area — 90 days visa-free for many passports; ETIAS upcoming.',
        gatewayAirport: 'Zurich Airport (ZRH) or Geneva Airport (GVA)',
        airportCode: 'ZRH / GVA',
        transitTip: 'Get the Swiss Travel Pass for seamless trains, lake boats, and mountain discounts.',
        drivingSide: 'Right',
        powerPlug: 'Type J (230V, 50Hz)',
        flightHoursAvg: '8h from NYC · 1h 40m from London',
      },
      moneyAndCulture: {
        currencyCode: 'CHF',
        currencyName: 'Swiss Franc',
        dailyBudgetUSD: '$220 – $360 / day',
        language: 'German, French, Italian, Romansh',
        greetingPhrase: 'Grüezi / Bonjour',
        tippingNorm: 'Service included; rounding up 5–10% is appreciated.',
      },
      packingAndAdvisory: {
        essentialGear: ['Merino thermal base layers', 'Windproof shell jacket', 'UV400 glacier sunglasses', 'Waterproof hiking boots'],
        safetyAndEtiquette: 'Respect quiet hours in alpine villages and carry reusable water bottles—public fountains flow with potable glacier water.',
      },
    },
    bucketListItems: [
      { id: 'ch-1', label: 'Ride the Gornergrat cogwheel railway at sunrise' },
      { id: 'ch-2', label: 'Cross the Landwasser Viaduct aboard the Glacier Express' },
      { id: 'ch-3', label: 'Hike the Five Lakes Trail overlooking the Matterhorn' },
      { id: 'ch-4', label: 'Stroll beneath Staubbach Falls in Lauterbrunnen' },
    ],
  },
  {
    id: 'baku',
    name: 'Baku',
    country: 'Azerbaijan',
    region: 'europe',
    regionLabel: 'Caucasus',
    tagline: 'Walled Silk Road heritage meeting sculpted modern towers on the Caspian Sea',
    summary:
      'Set along a crescent bay of the Caspian Sea, Baku blends twelfth-century sandstone alleys inside Icherisheher with futuristic curves by Zaha Hadid and luminous Flame Towers overlooking the promenade.',
    lat: 40.4093,
    lng: 49.8671,
    timezone: 'Asia/Baku',
    mapZoom: 12,
    accentHex: '#F59E0B',
    images: [
      {
        src: '/src/assets/images/dest_baku_1795383061654.jpg',
        caption: 'Twilight reflections of the Flame Towers rising above the historic Old City walls and Caspian Boulevard.',
        locationLabel: 'Icherisheher & Baku Bay',
      },
      {
        src: '/src/assets/images/dest_baku_museum_1795383086497.jpg',
        caption: 'Sweeping white architectural waves of the Heydar Aliyev Center surrounded by terraced lawns.',
        locationLabel: 'Heydar Aliyev Center, Baku',
      },
    ],
    landmarks: [
      {
        name: 'Flame Towers & Highland Park',
        lat: 40.3596,
        lng: 49.8277,
        category: 'Skyline Overlook',
        description: 'Trio of flame-shaped glass skyscrapers overlooking the entire Caspian crescent.',
      },
      {
        name: 'Icherisheher (Old City)',
        lat: 40.3661,
        lng: 49.8372,
        category: 'UNESCO Heritage',
        description: '12th-century walled citadel housing Maiden Tower and Shirvanshahs Palace.',
      },
      {
        name: 'Heydar Aliyev Center',
        lat: 40.3959,
        lng: 49.8678,
        category: 'Architecture',
        description: 'Iconic fluid cultural center designed without a single sharp interior angle.',
      },
      {
        name: 'Caspian Seaside Boulevard',
        lat: 40.3688,
        lng: 49.8453,
        category: 'Waterfront',
        description: 'Breezy palm-lined promenade stretching along the Caspian Sea harbor.',
      },
    ],
    travelConditions: {
      weather: {
        conditionLabel: 'Breezy Caspian Mild',
        seasonSummary: 'Mild coastal air with Baku’s signature Khazri sea breeze.',
        tempLowC: 8,
        tempHighC: 15,
        precipitationChance: '20%',
        humidityPercent: 72,
        windKmh: 28,
        daylightHours: '9h 50m',
        uvIndex: '3 Moderate',
      },
      bestTimeToVisit: {
        primaryWindow: 'April – June & September – October',
        shoulderWindow: 'March (Novruz spring celebrations) & November',
        seasonalNote: 'July–August can feel hot and windy along the open Caspian promenade.',
      },
      entryAndLogistics: {
        visaPolicy: 'ASAN e-Visa available online for most nationalities within 3 business days.',
        gatewayAirport: 'Heydar Aliyev International Airport (GYD)',
        airportCode: 'GYD',
        transitTip: 'Use a BakiKart for the metro and AeroExpress bus; Bolt taxis are inexpensive.',
        drivingSide: 'Right',
        powerPlug: 'Type C / F (220V, 50Hz)',
        flightHoursAvg: '5h from London · 3h 30m from Dubai',
      },
      moneyAndCulture: {
        currencyCode: 'AZN',
        currencyName: 'Azerbaijani Manat',
        dailyBudgetUSD: '$75 – $150 / day',
        language: 'Azerbaijani (English common in hospitality)',
        greetingPhrase: 'Salam',
        tippingNorm: '5–10% in cafes and restaurants when service charge is absent.',
      },
      packingAndAdvisory: {
        essentialGear: ['Wind-resistant trench or jacket', 'Comfortable cobblestone walking shoes', 'Type F adapter', 'Sunglasses'],
        safetyAndEtiquette: 'Very walkable day and night; dress modestly if visiting historic mosques and enjoy traditional black tea with jam.',
      },
    },
    bucketListItems: [
      { id: 'bk-1', label: 'Watch the Flame Towers light show from Highland Park at dusk' },
      { id: 'bk-2', label: 'Wander the limestone labyrinth of Icherisheher Old City' },
      { id: 'bk-3', label: 'Tour the fluid galleries inside Heydar Aliyev Center' },
      { id: 'bk-4', label: 'Drink Azerbaijani saffron tea beside the Caspian Boulevard' },
    ],
  },
  {
    id: 'saudi-arabia',
    name: 'Saudi Arabia',
    country: 'AlUla & Riyadh',
    region: 'middle-east',
    regionLabel: 'Middle East',
    tagline: 'Monumental Nabataean sandstone tombs and dramatic desert escarpments',
    summary:
      'From the 2,000-year-old carved sandstone tombs of Hegra in AlUla to the sheer desert cliffs of the Edge of the World outside Riyadh, Saudi Arabia reveals vast geological silence and warm Bedouin hospitality.',
    lat: 26.6177,
    lng: 37.9219,
    timezone: 'Asia/Riyadh',
    mapZoom: 6,
    accentHex: '#D97706',
    images: [
      {
        src: '/src/assets/images/dest_saudi_arabia_1795383062335.jpg',
        caption: 'Carved Nabataean facades rising from golden desert sand at Hegra in AlUla.',
        locationLabel: 'Hegra (Madain Salih), AlUla',
      },
      {
        src: '/src/assets/images/dest_saudi_riyadh_1795383086713.jpg',
        caption: 'Sunset over the sheer limestone cliffs of the Tuwaiq Escarpment at Edge of the World.',
        locationLabel: 'Tuwaiq Escarpment, Riyadh',
      },
    ],
    landmarks: [
      {
        name: 'Hegra Archaeological Site',
        lat: 26.7885,
        lng: 37.9532,
        category: 'UNESCO Wonder',
        description: 'Over 110 monumental Nabataean tombs carved into desert monoliths.',
      },
      {
        name: 'Maraya Concert Hall',
        lat: 26.7166,
        lng: 37.9345,
        category: 'Modern Landmark',
        description: 'World’s largest mirrored building reflecting the Ashar Valley canyons.',
      },
      {
        name: 'Edge of the World (Jebel Fihrayn)',
        lat: 24.9454,
        lng: 45.9935,
        category: 'Desert Escarpment',
        description: 'Dramatic 300-meter cliff drop overlooking an ancient dried ocean bed.',
      },
      {
        name: 'Diriyah (At-Turaif)',
        lat: 24.7336,
        lng: 46.5724,
        category: 'Mud-Brick Citadel',
        description: 'Restored Najdi adobe architecture on the edge of Wadi Hanifah.',
      },
    ],
    travelConditions: {
      weather: {
        conditionLabel: 'Clear Desert Sunshine',
        seasonSummary: 'Warm sunlit afternoons and cool, starry desert nights.',
        tempLowC: 11,
        tempHighC: 24,
        precipitationChance: '5%',
        humidityPercent: 28,
        windKmh: 16,
        daylightHours: '10h 45m',
        uvIndex: '7 High',
      },
      bestTimeToVisit: {
        primaryWindow: 'November – March (ideal desert daytime highs)',
        shoulderWindow: 'October & April',
        seasonalNote: 'Summer (June–August) exceeds 42°C; outdoor canyon tours shift to night stargazing.',
      },
      entryAndLogistics: {
        visaPolicy: 'Instant Saudi e-Visa or Visa on Arrival for 60+ eligible countries.',
        gatewayAirport: 'AlUla International (ULH) / Riyadh King Khalid (RUH)',
        airportCode: 'ULH / RUH',
        transitTip: 'Book Hegra Rawi heritage tours ahead; 4x4 guide recommended for Edge of the World.',
        drivingSide: 'Right',
        powerPlug: 'Type G (230V, 60Hz)',
        flightHoursAvg: '6h 40m from London · 12h 30m from NYC',
      },
      moneyAndCulture: {
        currencyCode: 'SAR',
        currencyName: 'Saudi Riyal',
        dailyBudgetUSD: '$160 – $320 / day',
        language: 'Arabic (English widely spoken)',
        greetingPhrase: 'As-salamu alaykum',
        tippingNorm: 'Not mandatory; 10% appreciated for tour guides and fine dining.',
      },
      packingAndAdvisory: {
        essentialGear: ['Breathable linen layers', 'Warm fleece for desert nights', 'Wide-brim hat & SPF 50', 'Ankle-support desert boots'],
        safetyAndEtiquette: 'Dress respectfully covering shoulders and knees in public sites; alcohol is strictly prohibited nationwide.',
      },
    },
    bucketListItems: [
      { id: 'sa-1', label: 'Stand before Tomb of Lihyan son of Kuza at Hegra in AlUla' },
      { id: 'sa-2', label: 'Watch sunset from the Tuwaiq Escarpment at Edge of the World' },
      { id: 'sa-3', label: 'See the mirrored facade of Maraya in Ashar Valley' },
      { id: 'sa-4', label: 'Stargaze beneath zero-light-pollution desert skies in Gharameel' },
    ],
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'Japan',
    region: 'asia-pacific',
    regionLabel: 'Asia-Pacific',
    tagline: 'Electric neon neighborhoods balanced with serene temple courtyards and Mount Fuji views',
    summary:
      'Tokyo effortlessly bridges centuries: morning incense drifts past Asakusa’s red lantern gate before bullet trains, quiet neighborhood izakayas, and twilight skyline views stretching toward Mount Fuji.',
    lat: 35.6762,
    lng: 139.6503,
    timezone: 'Asia/Tokyo',
    mapZoom: 11,
    accentHex: '#FB7185',
    images: [
      {
        src: '/src/assets/images/dest_tokyo_1795383064085.jpg',
        caption: 'Twilight skyline across Minato and Tokyo Tower with Mount Fuji silhouetted on the western horizon.',
        locationLabel: 'Tokyo Skyline & Mt. Fuji Horizon',
      },
      {
        src: '/src/assets/images/dest_tokyo_asakusa_1795383086274.jpg',
        caption: 'Spring cherry blossoms framing the giant Kaminarimon lantern gate at Senso-ji Temple.',
        locationLabel: 'Asakusa, Taito City',
      },
    ],
    landmarks: [
      {
        name: 'Tokyo Tower & Roppongi View',
        lat: 35.6586,
        lng: 139.7454,
        category: 'Skyline Icon',
        description: 'Classic lattice tower offering panoramic twilight views toward Mount Fuji.',
      },
      {
        name: 'Senso-ji Temple (Asakusa)',
        lat: 35.7148,
        lng: 139.7967,
        category: 'Historic Temple',
        description: 'Tokyo’s oldest Buddhist temple approached via Nakamise craft street.',
      },
      {
        name: 'Shibuya Crossing & Sky',
        lat: 35.6595,
        lng: 139.7004,
        category: 'Urban Pulse',
        description: 'World-famous pedestrian scramble with an open-air 229m rooftop deck.',
      },
      {
        name: 'Meiji Jingu Shrine',
        lat: 35.6764,
        lng: 139.6993,
        category: 'Forest Sanctuary',
        description: 'Tranquil Shinto shrine nestled inside 100,000 evergreen trees beside Harajuku.',
      },
    ],
    travelConditions: {
      weather: {
        conditionLabel: 'Crisp Clear Twilight',
        seasonSummary: 'Clear autumn/early-winter air offering the sharpest Mount Fuji visibility.',
        tempLowC: 7,
        tempHighC: 16,
        precipitationChance: '15%',
        humidityPercent: 52,
        windKmh: 12,
        daylightHours: '10h 15m',
        uvIndex: '3 Moderate',
      },
      bestTimeToVisit: {
        primaryWindow: 'Late March – April (cherry blossoms) & October – November (autumn foliage)',
        shoulderWindow: 'January – February (clearest Fuji views, fewest crowds)',
        seasonalNote: 'June brings the Tsuyu rainy season; August is humid with lively summer festivals.',
      },
      entryAndLogistics: {
        visaPolicy: 'Visa-free 90 days for many nationalities; complete Visit Japan Web QR pre-arrival.',
        gatewayAirport: 'Haneda (HND) or Narita (NRT)',
        airportCode: 'HND / NRT',
        transitTip: 'Add a digital Suica or PASMO card to your phone wallet for instant tap-and-go rail.',
        drivingSide: 'Left',
        powerPlug: 'Type A / B (100V, 50Hz)',
        flightHoursAvg: '11h 30m from San Francisco · 14h from NYC',
      },
      moneyAndCulture: {
        currencyCode: 'JPY',
        currencyName: 'Japanese Yen',
        dailyBudgetUSD: '$120 – $240 / day',
        language: 'Japanese',
        greetingPhrase: 'Konnichiwa / Sumimasen',
        tippingNorm: 'No tipping—exceptional service is standard and tipping can cause confusion.',
      },
      packingAndAdvisory: {
        essentialGear: ['Slip-on walking shoes (for temple/ryokan entries)', 'Compact coin pouch', 'Portable Wi-Fi or eSIM', 'Light trench coat'],
        safetyAndEtiquette: 'Speak quietly on metro trains, avoid eating while walking on streets, and carry a small bag for personal trash.',
      },
    },
    bucketListItems: [
      { id: 'tk-1', label: 'Catch Mount Fuji at sunset from Shibuya Sky or Roppongi Hills' },
      { id: 'tk-2', label: 'Walk beneath the Kaminarimon lantern at Senso-ji before 8 AM' },
      { id: 'tk-3', label: 'Cross the Shibuya Scramble and explore Omoide Yokocho alleys' },
      { id: 'tk-4', label: 'Experience early-morning sushi at Toyosu and Tsukiji Outer Market' },
    ],
  },
  {
    id: 'australia',
    name: 'Australia',
    country: 'Sydney & Great Barrier Reef',
    region: 'asia-pacific',
    regionLabel: 'Oceania',
    tagline: 'Sunlit harbor architecture, coastal cliff walks, and turquoise coral lagoons',
    summary:
      'Spanning the sculpted white sails of Sydney Opera House and the vast living turquoise reefs of Queensland, Australia offers big-sky coastal horizons, wildlife encounters, and vibrant harbor dining.',
    lat: -33.8568,
    lng: 151.2153,
    timezone: 'Australia/Sydney',
    mapZoom: 5,
    accentHex: '#06B6D4',
    images: [
      {
        src: '/src/assets/images/dest_australia_1795383064374.jpg',
        caption: 'Morning sailboats gliding past the white ceramic shells of the Sydney Opera House and Harbour Bridge.',
        locationLabel: 'Sydney Harbour, New South Wales',
      },
      {
        src: '/src/assets/images/dest_australia_reef_1795383086398.jpg',
        caption: 'Aerial panorama of coral cays and turquoise lagoons along the Great Barrier Reef.',
        locationLabel: 'Whitsundays & Great Barrier Reef, QLD',
      },
    ],
    landmarks: [
      {
        name: 'Sydney Opera House',
        lat: -33.8568,
        lng: 151.2153,
        category: 'UNESCO Architecture',
        description: 'Bennelong Point’s sculptural harbourfront sails designed by Jørn Utzon.',
      },
      {
        name: 'Bondi to Coogee Coastal Walk',
        lat: -33.8915,
        lng: 151.2767,
        category: 'Coastal Trail',
        description: '6 km sandstone cliff path linking surf beaches and ocean rock pools.',
      },
      {
        name: 'Great Barrier Reef (Whitsundays)',
        lat: -19.832,
        lng: 149.245,
        category: 'Marine Wonder',
        description: 'World’s largest coral reef ecosystem spanning 2,300 km of Queensland coast.',
      },
      {
        name: 'Uluru-Kata Tjuta',
        lat: -25.3444,
        lng: 131.0369,
        category: 'Red Centre Monolith',
        description: 'Sacred sandstone monolith glowing crimson across the Outback at dawn.',
      },
    ],
    travelConditions: {
      weather: {
        conditionLabel: 'Sunny Coastal Warmth',
        seasonSummary: 'Southern Hemisphere late spring: bright sunshine and warm harbor breezes.',
        tempLowC: 17,
        tempHighC: 25,
        precipitationChance: '20%',
        humidityPercent: 58,
        windKmh: 19,
        daylightHours: '13h 55m',
        uvIndex: '9 Very High',
      },
      bestTimeToVisit: {
        primaryWindow: 'September – November & March – May (mild coastal weather)',
        shoulderWindow: 'June – August (ideal dry season for Great Barrier Reef & Uluru)',
        seasonalNote: 'Remember seasons are reversed from the Northern Hemisphere.',
      },
      entryAndLogistics: {
        visaPolicy: 'Electronic Travel Authority (ETA via official app) or eVisitor required before boarding.',
        gatewayAirport: 'Sydney Kingsford Smith (SYD) + domestic hop to Cairns/Hamilton Island',
        airportCode: 'SYD / CNS',
        transitTip: 'Tap a contactless credit card on Sydney ferries, light rail, and trains (Opal fare caps).',
        drivingSide: 'Left',
        powerPlug: 'Type I (230V, 50Hz)',
        flightHoursAvg: '15h from Los Angeles · 8h from Singapore',
      },
      moneyAndCulture: {
        currencyCode: 'AUD',
        currencyName: 'Australian Dollar',
        dailyBudgetUSD: '$150 – $280 / day',
        language: 'English',
        greetingPhrase: 'G’day / How are you going?',
        tippingNorm: 'Not expected; 10% optional for standout table service.',
      },
      packingAndAdvisory: {
        essentialGear: ['Reef-safe SPF 50+ sunscreen', 'Polarized sunglasses', 'Swimwear & rash guard', 'Type I plug adapter'],
        safetyAndEtiquette: 'Australia has intense UV radiation—reapply sunscreen frequently and always swim between red-and-yellow patrolled beach flags.',
      },
    },
    bucketListItems: [
      { id: 'au-1', label: 'Take a Manly ferry across Sydney Harbour at golden hour' },
      { id: 'au-2', label: 'Complete the Bondi to Coogee sandstone cliff walk' },
      { id: 'au-3', label: 'Snorkel or fly over Heart Reef in the Great Barrier Reef' },
      { id: 'au-4', label: 'Catch sunrise reflections at Circular Quay & Bennelong Point' },
    ],
  },
  {
    id: 'niagara-falls',
    name: 'Niagara Falls',
    country: 'Canada & United States',
    region: 'americas',
    regionLabel: 'Americas',
    tagline: 'Thundering turquoise cascades, mist rainbows, and dramatic river gorge overlooks',
    summary:
      'Straddling the Ontario–New York border, Horseshoe Falls sends 2,800 cubic meters of emerald water per second into a mist-filled limestone gorge where rainbows arc right beside boat decks and cliffside walkways.',
    lat: 43.0828,
    lng: -79.0742,
    timezone: 'America/Toronto',
    mapZoom: 13,
    accentHex: '#10B981',
    images: [
      {
        src: '/src/assets/images/dest_niagara_falls_1795383063938.jpg',
        caption: 'Morning sunlight carving a crisp rainbow through the mist plume rising from Horseshoe Falls.',
        locationLabel: 'Horseshoe Falls, Ontario / New York',
      },
      {
        src: '/src/assets/images/dest_niagara_boat_1795384895576.jpg',
        caption: 'Sightseeing vessel entering the roaring turquoise mist basin right below Horseshoe Falls.',
        locationLabel: 'Maid of the Mist Basin, Niagara Gorge',
      },
    ],
    landmarks: [
      {
        name: 'Horseshoe Falls (Table Rock)',
        lat: 43.0799,
        lng: -79.0777,
        category: 'Main Cascade',
        description: '670-meter curved waterfall crest viewed inches from the brink at Table Rock.',
      },
      {
        name: 'Journey Behind the Falls',
        lat: 43.0791,
        lng: -79.0785,
        category: 'Viewing Tunnel',
        description: 'Bedrock portals opening directly behind the roaring sheet of cascading water.',
      },
      {
        name: 'Maid of the Mist / Niagara City Cruises',
        lat: 43.0865,
        lng: -79.0706,
        category: 'Boat Excursion',
        description: 'Electric catamaran voyage straight into the mist basin at the base of the falls.',
      },
      {
        name: 'Goat Island & Cave of the Winds',
        lat: 43.0837,
        lng: -79.0672,
        category: 'Gorge Trail',
        description: 'Redwood walkways leading to the Hurricane Deck beside Bridal Veil Falls.',
      },
    ],
    travelConditions: {
      weather: {
        conditionLabel: 'Brisk Gorge Mist',
        seasonSummary: 'Cool late-autumn breeze with persistent cool mist near the gorge rim.',
        tempLowC: 1,
        tempHighC: 8,
        precipitationChance: '35%',
        humidityPercent: 78,
        windKmh: 22,
        daylightHours: '9h 25m',
        uvIndex: '2 Low',
      },
      bestTimeToVisit: {
        primaryWindow: 'May – September (full boat tours & lush gorge trails)',
        shoulderWindow: 'October (autumn foliage) & Winter (frozen ice-bridge formations)',
        seasonalNote: 'Boat tours and Cave of the Winds decks operate seasonally from April/May through early November.',
      },
      entryAndLogistics: {
        visaPolicy: 'Bring a valid passport if walking across the Rainbow Bridge between Canada and the US; eTA/ESTA rules apply.',
        gatewayAirport: 'Toronto Pearson (YYZ) or Buffalo Niagara (BUF)',
        airportCode: 'YYZ / BUF',
        transitTip: 'Park once and use the WEGO bus system on the Canadian side or Scenic Trolley on the US side.',
        drivingSide: 'Right',
        powerPlug: 'Type A / B (120V, 60Hz)',
        flightHoursAvg: '1h 30m from NYC · 1h 45m drive from Toronto',
      },
      moneyAndCulture: {
        currencyCode: 'CAD / USD',
        currencyName: 'Canadian & US Dollars',
        dailyBudgetUSD: '$130 – $220 / day',
        language: 'English (French signage in Canada)',
        greetingPhrase: 'Hello / Bonjour',
        tippingNorm: '15–20% in sit-down restaurants and for guided tours.',
      },
      packingAndAdvisory: {
        essentialGear: ['Waterproof hooded rain jacket', 'Non-slip waterproof footwear', 'Dry pouch for phone/camera', 'Warm mid-layer'],
        safetyAndEtiquette: 'Temperatures inside the mist zone feel 5–8°C colder than town; lock your lens cloth in a dry pocket.',
      },
    },
    bucketListItems: [
      { id: 'nf-1', label: 'Sail into the mist basin aboard Niagara City Cruises / Maid of the Mist' },
      { id: 'nf-2', label: 'Stand at the Table Rock brink overlooking Horseshoe Falls' },
      { id: 'nf-3', label: 'Descend into the bedrock tunnels of Journey Behind the Falls' },
      { id: 'nf-4', label: 'Walk the Hurricane Deck at Cave of the Winds on Goat Island' },
    ],
  },
  {
    id: 'abu-dhabi',
    name: 'Abu Dhabi',
    country: 'United Arab Emirates',
    region: 'middle-east',
    regionLabel: 'Middle East',
    tagline: 'Luminous white marble domes, island museums, and serene Persian Gulf horizons',
    summary:
      'Anchored by the breathtaking white marble courtyards of Sheikh Zayed Grand Mosque and the geometric dappled light of Louvre Abu Dhabi on Saadiyat Island, the UAE capital blends architectural grandeur with calm coastal waters.',
    lat: 24.4539,
    lng: 54.3773,
    timezone: 'Asia/Dubai',
    mapZoom: 11,
    accentHex: '#EAB308',
    images: [
      {
        src: '/src/assets/images/dest_abu_dhabi_1795383064419.jpg',
        caption: 'Golden sunset mirroring the white marble domes and reflecting pools of Sheikh Zayed Grand Mosque.',
        locationLabel: 'Sheikh Zayed Grand Mosque, Abu Dhabi',
      },
      {
        src: '/src/assets/images/dest_abu_dhabi_louvre_1795384894924.jpg',
        caption: 'Geometric silver dome filtering desert sunlight into a "rain of light" over sea-facing museum plazas.',
        locationLabel: 'Louvre Abu Dhabi, Saadiyat Island',
      },
    ],
    landmarks: [
      {
        name: 'Sheikh Zayed Grand Mosque',
        lat: 24.4128,
        lng: 54.475,
        category: 'Architectural Icon',
        description: '82 white marble domes, reflective pools, and gold-inlaid mother-of-pearl columns.',
      },
      {
        name: 'Louvre Abu Dhabi',
        lat: 24.5337,
        lng: 54.3981,
        category: 'Island Museum',
        description: 'Jean Nouvel’s perforated silver dome creating a "rain of light" over sea galleries.',
      },
      {
        name: 'Qasr Al Watan (Presidential Palace)',
        lat: 24.4622,
        lng: 54.3059,
        category: 'Cultural Landmark',
        description: 'Monumental white granite palace celebrating Arabian craftsmanship and knowledge.',
      },
      {
        name: 'Corniche Waterfront',
        lat: 24.4819,
        lng: 54.3426,
        category: 'Coastal Promenade',
        description: '8 km turquoise beachfront path with cycling lanes and skyline views.',
      },
    ],
    travelConditions: {
      weather: {
        conditionLabel: 'Warm Golden Sunshine',
        seasonSummary: 'Ideal winter-sun weather: warm breezy afternoons and pleasant evenings.',
        tempLowC: 19,
        tempHighC: 29,
        precipitationChance: '2%',
        humidityPercent: 54,
        windKmh: 15,
        daylightHours: '10h 50m',
        uvIndex: '7 High',
      },
      bestTimeToVisit: {
        primaryWindow: 'November – March (perfect 24–28°C beach and outdoor weather)',
        shoulderWindow: 'October & April',
        seasonalNote: 'May through September brings intense 40°C+ summer heat; indoor attractions are heavily air-conditioned.',
      },
      entryAndLogistics: {
        visaPolicy: 'Free 30–90 day visa on arrival for many passports (verify passport validity >= 6 months).',
        gatewayAirport: 'Zayed International Airport (AUH)',
        airportCode: 'AUH',
        transitTip: 'Pre-register a free entry slot QR code online for Sheikh Zayed Grand Mosque.',
        drivingSide: 'Right',
        powerPlug: 'Type G (230V, 50Hz)',
        flightHoursAvg: '7h from London · 13h 30m from NYC',
      },
      moneyAndCulture: {
        currencyCode: 'AED',
        currencyName: 'UAE Dirham',
        dailyBudgetUSD: '$150 – $300 / day',
        language: 'Arabic (English universally spoken)',
        greetingPhrase: 'Marhaba / Shukran',
        tippingNorm: '10–15% in restaurants if service charge is not already included.',
      },
      packingAndAdvisory: {
        essentialGear: ['Loose modest long-sleeve layers (for mosque visit)', 'Light scarf for women at mosque', 'Sunglasses & SPF 50', 'Light evening cardigan for strong AC'],
        safetyAndEtiquette: 'Strict modest dress code enforced at Sheikh Zayed Grand Mosque (covered wrists, ankles, and headscarf for women).',
      },
    },
    bucketListItems: [
      { id: 'ad-1', label: 'Visit Sheikh Zayed Grand Mosque at sunset into blue-hour illumination' },
      { id: 'ad-2', label: 'Walk beneath the geometric "Rain of Light" dome at Louvre Abu Dhabi' },
      { id: 'ad-3', label: 'Cycle the Corniche waterfront promenade at morning breeze' },
      { id: 'ad-4', label: 'Explore the Grand Hall and House of Knowledge at Qasr Al Watan' },
    ],
  },
  {
    id: 'italy',
    name: 'Italy',
    country: 'Amalfi Coast & Rome',
    region: 'europe',
    regionLabel: 'Europe',
    tagline: 'Pastel cliffside villages, Mediterranean coves, and timeless classical architecture',
    summary:
      'From lemon-scented terraced cliffs tumbling into the cobalt Tyrrhenian Sea along the Amalfi Coast to Rome’s sunlit travertine colonnades, Italy turns every coastal walk and piazza espresso into cinema.',
    lat: 40.6333,
    lng: 14.6029,
    timezone: 'Europe/Rome',
    mapZoom: 7,
    accentHex: '#F97316',
    images: [
      {
        src: '/src/assets/images/dest_italy_1795383064299.jpg',
        caption: 'Late-afternoon sunlight over pastel cliffside homes, lemon groves, and cobalt sea on the Amalfi Coast.',
        locationLabel: 'Positano & Amalfi Coast, Campania',
      },
      {
        src: '/src/assets/images/dest_italy_rome_1795384894742.jpg',
        caption: 'Warm golden hour glow across the travertine arches of the Colosseum framed by Roman umbrella pines.',
        locationLabel: 'Colosseum & Ancient Rome, Lazio',
      },
    ],
    landmarks: [
      {
        name: 'Positano & Amalfi Coast',
        lat: 40.6281,
        lng: 14.485,
        category: 'Coastal Cliffs',
        description: 'Vertically stacked pastel village descending to Spiaggia Grande.',
      },
      {
        name: 'Ravello & Villa Cimbrone',
        lat: 40.6489,
        lng: 14.6126,
        category: 'Cliffside Terrace',
        description: 'High-altitude gardens framing the Terrace of Infinity above the Gulf of Salerno.',
      },
      {
        name: 'Colosseum & Roman Forum',
        lat: 41.8902,
        lng: 12.4922,
        category: 'Ancient Rome',
        description: 'Two-millennia-old travertine amphitheater at the heart of classical Rome.',
      },
      {
        name: 'Florence Duomo (Santa Maria del Fiore)',
        lat: 43.7731,
        lng: 11.256,
        category: 'Renaissance Icon',
        description: 'Brunelleschi’s terracotta dome rising above Tuscany’s historic skyline.',
      },
    ],
    travelConditions: {
      weather: {
        conditionLabel: 'Mild Mediterranean Sun',
        seasonSummary: 'Pleasant coastal afternoons with crisp evenings and golden light.',
        tempLowC: 11,
        tempHighC: 18,
        precipitationChance: '30%',
        humidityPercent: 68,
        windKmh: 14,
        daylightHours: '9h 40m',
        uvIndex: '3 Moderate',
      },
      bestTimeToVisit: {
        primaryWindow: 'May – June & September – October (warm sea, lighter crowds)',
        shoulderWindow: 'April & November (ideal for Rome/Florence museums)',
        seasonalNote: 'July–August brings peak heat and congestion on the narrow Amalfi coastal road.',
      },
      entryAndLogistics: {
        visaPolicy: 'Schengen Area — 90 days visa-free for many passports; ETIAS upcoming.',
        gatewayAirport: 'Rome Fiumicino (FCO) or Naples Capodichino (NAP)',
        airportCode: 'FCO / NAP',
        transitTip: 'Take Frecciarossa high-speed rail between Rome and Naples, then ferry to Amalfi/Positano.',
        drivingSide: 'Right',
        powerPlug: 'Type F / L (230V, 50Hz)',
        flightHoursAvg: '8h 45m from NYC · 2h 30m from London',
      },
      moneyAndCulture: {
        currencyCode: 'EUR',
        currencyName: 'Euro',
        dailyBudgetUSD: '$140 – $260 / day',
        language: 'Italian',
        greetingPhrase: 'Buongiorno / Grazie',
        tippingNorm: 'Coperto (cover charge) is on the bill; rounding up 5–10% is polite.',
      },
      packingAndAdvisory: {
        essentialGear: ['Grippy cushioned walking shoes (steep stone stairs)', 'Compact umbrella', 'Type L adapter', 'Light linen/cotton layers'],
        safetyAndEtiquette: 'Pre-book timed entries for the Colosseum and Vatican Museums; avoid driving the narrow Amalfi cliff road yourself during peak season.',
      },
    },
    bucketListItems: [
      { id: 'it-1', label: 'Hike the Sentiero degli Dei (Path of the Gods) above Positano' },
      { id: 'it-2', label: 'Watch late-afternoon light from Ravello’s Terrace of Infinity' },
      { id: 'it-3', label: 'Step onto the arena floor of the Roman Colosseum at opening hour' },
      { id: 'it-4', label: 'Take a coastal ferry between Amalfi, Positano, and Capri' },
    ],
  },
];
