export const MEDIA = {
  hero: '/src/assets/images/hero_smart_farmer_1797618701412.jpg',
  paddy: '/src/assets/images/crop_paddy_harvest_1797618700310.jpg',
  spices: '/src/assets/images/crop_turmeric_chillies_1797618699981.jpg',
  vegetables: '/src/assets/images/crop_tomato_vegetables_1797618702471.jpg',
  soil: '/src/assets/images/soil_testing_agronomy_1797618700210.jpg',
  trust: '/src/assets/images/farmer_buyer_trust_1797618702882.jpg',
} as const;

export function getCropImage(imageKey?: string): string {
  switch (imageKey) {
    case 'paddy':
    case 'grains':
    case 'rice':
      return MEDIA.paddy;
    case 'spices':
    case 'chilli':
    case 'turmeric':
      return MEDIA.spices;
    case 'vegetables':
    case 'tomato':
      return MEDIA.vegetables;
    case 'soil':
      return MEDIA.soil;
    case 'trust':
      return MEDIA.trust;
    default:
      return MEDIA.paddy;
  }
}

export interface CultivationStage {
  id: string;
  number: string;
  titleEn: string;
  titleTe: string;
  summaryEn: string;
  summaryTe: string;
  stepsEn: string[];
  stepsTe: string[];
}

export const CULTIVATION_STAGES: CultivationStage[] = [
  {
    id: 'land-preparation',
    number: '01',
    titleEn: 'Land Preparation',
    titleTe: 'నేల తయారీ',
    summaryEn: 'Clear weeds, level the field, and aerate soil to improve root growth and drainage.',
    summaryTe: 'కలుపు తొలగించి, నేలను సమం చేసి, వేర్లు బాగా పెరిగేలా లోతుగా దున్నాలి.',
    stepsEn: [
      'Deep summer ploughing to expose hidden soil pests and weed seeds to sunlight.',
      'Add 4–5 tonnes of well-rotted FYM or compost per acre before final harrowing.',
      'Level the field properly so irrigation water spreads evenly with zero waterlogging.',
    ],
    stepsTe: [
      'వేసవిలో లోతు దుక్కి చేసి చీడపీడల గుడ్లు ఎండకు నశించేలా చేయాలి.',
      'ఆఖరి దుక్కిలో ఎకరాకు 4–5 టన్నుల పశువుల ఎరువు వేయాలి.',
      'నీరు సమంగా పారేలా నేలను సమం చేసుకోవాలి.',
    ],
  },
  {
    id: 'soil-testing',
    number: '02',
    titleEn: 'Soil Testing',
    titleTe: 'మట్టి పరీక్ష',
    summaryEn: 'Collect representative samples before applying fertilizers to save money and restore fertility.',
    summaryTe: 'ఎరువులు వేయకముందే మట్టి పరీక్ష చేయించి నేలలోని పోషకాలను తెలుసుకోవాలి.',
    stepsEn: [
      'Collect 8–10 V-shaped sub-samples from 15 cm depth across the plot in a zig-zag pattern.',
      'Mix thoroughly, shade-dry (never in direct harsh sun), and send 500 g to your local lab.',
      'Avoid sampling right next to bunds, fertilizer heaps, or irrigation channels.',
    ],
    stepsTe: [
      'పొలంలో 8–10 చోట్ల 15 సెం.మీ. లోతు నుండి మట్టి సేకరించాలి.',
      'మట్టిని నీడలో ఆరబెట్టి, బాగా కలిపి 500 గ్రాములు పరీక్షా కేంద్రానికి పంపాలి.',
      'గట్లు, ఎరువుల కుప్పలు, కాలువల దగ్గర మట్టి సేకరించకూడదు.',
    ],
  },
  {
    id: 'soil-report-explanation',
    number: '03',
    titleEn: 'Soil Report Explanation',
    titleTe: 'మట్టి నివేదిక వివరణ',
    summaryEn: 'Translate pH, Organic Carbon, and NPK numbers into simple actions per acre.',
    summaryTe: 'pH మరియు NPK విలువలను సులభంగా అర్థం చేసుకుని సరైన ఎరువులు నిర్ణయించాలి.',
    stepsEn: [
      'Check pH first: 6.5–7.5 is ideal. Acidic soil needs lime; alkaline soil needs gypsum and compost.',
      'Low Nitrogen, Phosphorus, or Potassium signals exact basal dose adjustments.',
      'Upload your numbers in our AI Soil Analysis tool for a tailored action sheet.',
    ],
    stepsTe: [
      'pH 6.5–7.5 మధ్య ఉండటం ఉత్తమం. ఆమ్ల నేలలకు సున్నం, క్షార నేలలకు జిప్సం వాడాలి.',
      'నత్రజని, భాస్వరం, పొటాష్ తక్కువగా ఉంటే ఆ మేరకు ఎరువుల మోతాదు పెంచాలి.',
      'పూర్తి వివరణ కోసం AI మట్టి విశ్లేషణ పేజీలో విలువలు నమోదు చేయండి.',
    ],
  },
  {
    id: 'crop-selection',
    number: '04',
    titleEn: 'Crop Selection',
    titleTe: 'పంట ఎంపిక',
    summaryEn: 'Match crops to local soil, water supply, season, and confirmed buyer demand.',
    summaryTe: 'నేల, నీటి వసతి, సీజన్ మరియు మార్కెట్ డిమాండ్‌కు తగ్గ పంటను ఎంచుకోవాలి.',
    stepsEn: [
      'Review Kharif, Rabi, or Zaid rainfall patterns and borewell water reliability.',
      'Check Buyer Requirements on the marketplace before finalizing high-acreage crops.',
      'Practice crop rotation with pulses to naturally rebuild soil nitrogen.',
    ],
    stepsTe: [
      'వర్షపాతం మరియు బోరు నీటి లభ్యతను బట్టి ఖరీఫ్/రబీ పంట నిర్ణయించండి.',
      'మార్కెట్‌లో కొనుగోలుదారుల అవసరాలను ముందే పరిశీలించండి.',
      'భూసారం పెంచడానికి పప్పుధాన్యాలతో పంట మార్పిడి చేయండి.',
    ],
  },
  {
    id: 'seed-selection',
    number: '05',
    titleEn: 'Seed Selection',
    titleTe: 'విత్తన ఎంపిక',
    summaryEn: 'Choose certified, germination-tested seeds suited to your district.',
    summaryTe: 'మీ జిల్లా వాతావరణానికి తగిన ధృవీకరించబడిన నాణ్యమైన విత్తనాలు ఎంచుకోవాలి.',
    stepsEn: [
      'Buy sealed, certified seed packets with valid batch numbers and expiry dates.',
      'Prioritize disease-tolerant varieties in humid or high-pest regions.',
      'Perform a quick wet-cloth germination check on 100 seeds before bulk sowing.',
    ],
    stepsTe: [
      'బ్యాచ్ నంబర్, గడువు తేదీ ఉన్న సీల్డ్ సర్టిఫైడ్ విత్తనాలే కొనాలి.',
      'తెగుళ్ల సమస్య ఎక్కువగా ఉన్న ప్రాంతాల్లో తట్టుకునే రకాలను ఎంచుకోండి.',
      'విత్తడానికి ముందు 100 విత్తనాలతో మొలక శాతం పరీక్షించండి.',
    ],
  },
  {
    id: 'sowing',
    number: '06',
    titleEn: 'Sowing',
    titleTe: 'విత్తనం వేయడం',
    summaryEn: 'Maintain proper seed treatment, depth, spacing, and moisture at sowing.',
    summaryTe: 'విత్తన శుద్ధి చేసి సరైన లోతు, దూరం మరియు తేమతో విత్తుకోవాలి.',
    stepsEn: [
      'Treat seeds with Trichoderma viride or Rhizobium bio-culture where appropriate.',
      'Sow at uniform depth (typically 2–4 cm for small/medium seeds) and recommended row spacing.',
      'Avoid sowing immediately before heavy forecasted rain that can wash seeds away.',
    ],
    stepsTe: [
      'ట్రైకోడెర్మా విరిడే లేదా జీవ ఎరువులతో విత్తన శుద్ధి చేయండి.',
      'సిఫార్సు చేసిన వరుసల దూరం మరియు లోతులో విత్తాలి.',
      'భారీ వర్ష సూచన ఉన్నప్పుడు విత్తడం వాయిదా వేయండి.',
    ],
  },
  {
    id: 'fertilizer-management',
    number: '07',
    titleEn: 'Fertilizer Management',
    titleTe: 'ఎరువుల యాజమాన్యం',
    summaryEn: 'Split nutrient doses by crop stage and pair chemical inputs with organic matter.',
    summaryTe: 'పంట దశను బట్టి విడతలవారీగా సమతుల్య ఎరువులు అందించాలి.',
    stepsEn: [
      'Apply full Phosphorus and partial Nitrogen/Potassium as basal dose.',
      'Split top-dressing of Nitrogen across vegetative and flowering stages to avoid waste.',
      'Add micronutrients (Zinc, Boron) only when soil reports or leaves show deficiency.',
    ],
    stepsTe: [
      'మొత్తం భాస్వరం మరియు కొంత నత్రజని/పొటాష్‌ను ఆఖరి దుక్కిలో వేయండి.',
      'నత్రజనిని పంట పెరుగుదల మరియు పూత దశల్లో విడతలుగా వేయాలి.',
      'లోప లక్షణాలు కనిపిస్తేనే జింక్, బోరాన్ వంటి సూక్ష్మపోషకాలు వాడండి.',
    ],
  },
  {
    id: 'irrigation',
    number: '08',
    titleEn: 'Irrigation',
    titleTe: 'నీటిపారుదల',
    summaryEn: 'Deliver moisture during critical growth stages without wasting water or drowning roots.',
    summaryTe: 'కీలక దశల్లోనే తగినంత నీరు అందించి నీటిని ఆదా చేయాలి.',
    stepsEn: [
      'Prioritize irrigation during germination, flowering, and grain/fruit filling stages.',
      'Adopt drip or sprinkler systems for vegetables, chillies, and orchard crops.',
      'Irrigate early morning or late evening to cut evaporation loss.',
    ],
    stepsTe: [
      'మొలకెత్తే, పూత మరియు కాయ పెరుగుదల దశల్లో నీటి లోటు రాకూడదు.',
      'కూరగాయలు, మిర్చి పంటలకు బిందు లేదా తుంపర్ల సేద్యం ఉత్తమం.',
      'ఉదయం లేదా సాయంత్రం నీరు పెట్టడం వల్ల ఆవిరి నష్టం తగ్గుతుంది.',
    ],
  },
  {
    id: 'weather-guidance',
    number: '09',
    titleEn: 'Weather-Based Guidance',
    titleTe: 'వాతావరణ ఆధారిత సూచనలు',
    summaryEn: 'Time spraying, irrigation, and harvesting around wind, rain, and humidity.',
    summaryTe: 'వర్షం, గాలి, తేమను బట్టి పిచికారీ మరియు కోత పనులు నిర్ణయించాలి.',
    stepsEn: [
      'Do not spray when wind exceeds 15 km/h or rain is expected within 6 hours.',
      'Watch closely for fungal blight when humidity stays above 80% with warm nights.',
      'Drain excess rainwater quickly after cyclones or cloudbursts.',
    ],
    stepsTe: [
      'గాలి వేగం ఎక్కువగా ఉన్నా లేదా 6 గంటల్లో వర్షం పడే అవకాశం ఉన్నా పిచికారీ చేయకూడదు.',
      'తేమ 80% దాటితే శిలీంధ్ర తెగుళ్లపై ప్రత్యేక నిఘా పెట్టండి.',
      'భారీ వర్షాల తర్వాత పొలంలో నిలిచిన నీటిని వెంటనే బయటకు పంపండి.',
    ],
  },
  {
    id: 'pest-prevention',
    number: '10',
    titleEn: 'Pest Prevention',
    titleTe: 'పురుగుల నివారణ',
    summaryEn: 'Use integrated pest management (IPM) traps and neem sprays before chemical escalations.',
    summaryTe: 'రసాయనాలకు ముందు సహజ నివారణ, ఎర పంటలు, వేపనూనె ఉపయోగించండి.',
    stepsEn: [
      'Install yellow/blue sticky traps and pheromone traps early to monitor pest build-up.',
      'Spray neem oil (1500–3000 ppm) at the early sucking-pest stage.',
      'Protect beneficial ladybird beetles and bees by avoiding broad-spectrum midday sprays.',
    ],
    stepsTe: [
      'పసుపు/నీలం రంగు అట్టలు మరియు లింగాకర్షక బుట్టలు ఏర్పాటు చేయండి.',
      'ప్రారంభ దశలోనే వేపనూనె పిచికారీ చేసి రసం పీల్చే పురుగులను అదుపు చేయండి.',
      'తేనెటీగలు, మిత్రపురుగులకు హాని కలగకుండా సాయంత్రం పిచికారీ చేయండి.',
    ],
  },
  {
    id: 'disease-prevention',
    number: '11',
    titleEn: 'Disease Prevention',
    titleTe: 'తెగుళ్ల నివారణ',
    summaryEn: 'Catch leaf spots, wilts, and viral curls early with regular morning scouting.',
    summaryTe: 'ఉదయం పూట పొలాన్ని పరిశీలిస్తూ ఆకు మచ్చలు, వడలడం ముందే గుర్తించండి.',
    stepsEn: [
      'Walk fields in a W-pattern twice weekly checking leaf undersides for lesions.',
      'Remove and destroy severely infected plants early so spores do not spread.',
      'Snap a leaf photo in our AI Crop Disease Detection tool for immediate guidance.',
    ],
    stepsTe: [
      'వారానికి రెండుసార్లు ఆకుల కింది భాగాన్ని పరిశీలించండి.',
      'తీవ్రంగా దెబ్బతిన్న మొక్కలను తొలగించి తెగులు వ్యాప్తిని ఆపండి.',
      'AI తెగుళ్ల గుర్తింపు పేజీలో ఆకు ఫోటో అప్‌లోడ్ చేసి సలహా పొందండి.',
    ],
  },
  {
    id: 'crop-growth-monitoring',
    number: '12',
    titleEn: 'Crop Growth Monitoring',
    titleTe: 'పంట పెరుగుదల పర్యవేక్షణ',
    summaryEn: 'Track weekly height, leaf color, flowering density, and expected harvest window.',
    summaryTe: 'వారపు వారీగా పంట ఎత్తు, ఆకు రంగు మరియు పూత సాంద్రతను నమోదు చేయండి.',
    stepsEn: [
      'Log crop stage transitions inside Crop Management to update buyer harvest visibility.',
      'Compare weekly notes against fertilizer and rainfall logs.',
      'Flag any uneven patches early for targeted foliar nutrition.',
    ],
    stepsTe: [
      'పంట నిర్వహణలో ప్రతి దశ మార్పును నమోదు చేయండి.',
      'ఎరువులు మరియు వర్షపాతంతో పంట పెరుగుదలను పోల్చి చూడండి.',
      'పెరుగుదల తక్కువ ఉన్న భాగాలపై ప్రత్యేక శ్రద్ధ వహించండి.',
    ],
  },
  {
    id: 'harvesting',
    number: '13',
    titleEn: 'Harvesting',
    titleTe: 'పంట కోత',
    summaryEn: 'Harvest at peak physiological maturity during cool morning hours for top weight and shelf life.',
    summaryTe: 'సరైన పరిపక్వత దశలో చల్లని ఉదయం వేళల్లో కోత పూర్తి చేయండి.',
    stepsEn: [
      'Verify moisture levels for grains (around 14–16% at harvest before drying to 12–13%).',
      'Handle soft vegetables and fruits gently to minimize bruising.',
      'Stop chemical sprays well before the mandatory pre-harvest interval (PHI).',
    ],
    stepsTe: [
      'ధాన్యం కోత సమయంలో సరైన తేమ శాతాన్ని నిర్ధారించుకోండి.',
      'కూరగాయలు, పండ్లకు దెబ్బలు తగలకుండా జాగ్రత్తగా కోయండి.',
      'కోతకు ముందు రసాయన పిచికారీ విరామ కాలాన్ని పాటించండి.',
    ],
  },
  {
    id: 'sorting-grading',
    number: '14',
    titleEn: 'Sorting and Grading',
    titleTe: 'వేరు చేయడం & గ్రేడింగ్',
    summaryEn: 'Separate Grade A+, A, and B produce so top lots earn direct premium buyer pricing.',
    summaryTe: 'నాణ్యత ఆధారంగా గ్రేడ్‌లుగా వేరు చేస్తే మంచి ధర లభిస్తుంది.',
    stepsEn: [
      'Remove damaged, discolored, or undersized pieces immediately after harvest.',
      'Group uniform size, color, and moisture lots separately (A+ / A / B).',
      'List verified grade details accurately on the Marketplace to build buyer trust.',
    ],
    stepsTe: [
      'దెబ్బతిన్న మరియు పుచ్చు కాయలను వెంటనే వేరు చేయండి.',
      'ఒకే పరిమాణం, రంగు గల ఉత్పత్తిని A+ / A / B గ్రేడ్లుగా విభజించండి.',
      'మార్కెట్‌లో సరైన గ్రేడ్ వివరాలతోనే జాబితా చేయండి.',
    ],
  },
  {
    id: 'storage',
    number: '15',
    titleEn: 'Storage',
    titleTe: 'నిల్వ',
    summaryEn: 'Protect dry grains and fresh produce from moisture, rodents, and heat loss.',
    summaryTe: 'తేమ, ఎలుకలు మరియు వేడి నుండి పంటను సురక్షితంగా నిల్వ చేయండి.',
    stepsEn: [
      'Dry grains cleanly on tarpaulins until safe moisture (~12%) before bagging.',
      'Stack gunny bags on wooden pallets away from damp walls.',
      'For perishables, use shade ventilation or cold storage near district hubs.',
    ],
    stepsTe: [
      'ధాన్యాన్ని శుభ్రమైన టార్పాలిన్‌పై సురక్షిత తేమ వచ్చేవరకు ఆరబెట్టండి.',
      'బస్తాలను చెమ్మ గోడలకు దూరంగా చెక్క పల్లెట్లపై పేర్చండి.',
      'త్వరగా పాడయ్యే పంటలను చల్లని గిడ్డంగుల్లో నిల్వ చేయండి.',
    ],
  },
  {
    id: 'packaging',
    number: '16',
    titleEn: 'Packaging',
    titleTe: 'ప్యాకేజింగ్',
    summaryEn: 'Pack cleanly in breathable crates or stitched jute bags with accurate weight labels.',
    summaryTe: 'గాలి తగిలే క్రేట్లు లేదా గోనె సంచుల్లో శుభ్రంగా ప్యాక్ చేయండి.',
    stepsEn: [
      'Use clean plastic crates for tomatoes/vegetables to prevent transit crushing.',
      'Standardize bag weights (e.g., 25 kg or 50 kg) for transparent digital weighing.',
      'Label crop name, variety, harvest date, and grade clearly on every lot.',
    ],
    stepsTe: [
      'టమాట, కూరగాయల రవాణాకు ప్లాస్టిక్ క్రేట్లు ఉపయోగించండి.',
      'తూకంలో పారదర్శకత కోసం 25/50 కేజీల ప్రామాణిక బస్తాలు వాడండి.',
      'ప్రతి లాట్‌పై పంట పేరు, కోత తేదీ మరియు గ్రేడ్ లేబుల్ వేయండి.',
    ],
  },
  {
    id: 'transportation',
    number: '17',
    titleEn: 'Transportation',
    titleTe: 'రవాణా',
    summaryEn: 'Compare transport costs before agreeing on farm-gate pickup vs buyer hub delivery.',
    summaryTe: 'రవాణా ఖర్చులను ముందే లెక్కించి నికర ఆదాయాన్ని కాపాడుకోండి.',
    stepsEn: [
      'Use our Price Comparison calculator to estimate transport per km against buyer price.',
      'Pool small loads with neighboring farmers to reduce per-kg freight charges.',
      'Cover open trucks with breathable tarpaulins during sun or light rain.',
    ],
    stepsTe: [
      'ధర పోలిక కాలిక్యులేటర్‌లో రవాణా ఖర్చు మరియు నికర ఆదాయాన్ని లెక్కించండి.',
      'చిన్న మొత్తాలను తోటి రైతులతో కలిపి పంపితే ఖర్చు తగ్గుతుంది.',
      'ఎండ లేదా వాన నుండి రక్షణకు టార్పాలిన్ కప్పండి.',
    ],
  },
  {
    id: 'selling',
    number: '18',
    titleEn: 'Selling & Direct Trade',
    titleTe: 'అమ్మకం & ప్రత్యక్ష వ్యాపారం',
    summaryEn: 'Trade directly with verified buyers using digital agreements and transparent terms.',
    summaryTe: 'ధృవీకరించబడిన కొనుగోలుదారులతో డిజిటల్ ఒప్పందాల ద్వారా ప్రత్యక్షంగా అమ్మండి.',
    stepsEn: [
      'Compare at least 2–3 buyer offers before accepting a price.',
      'Arrange a video crop inspection call for out-of-state buyers.',
      'Confirm quantity, price, advance terms, and delivery date in a Digital Agreement.',
    ],
    stepsTe: [
      'అమ్మే ముందు కనీసం 2–3 కొనుగోలుదారుల ధరలను పోల్చి చూడండి.',
      'ఇతర రాష్ట్రాల కొనుగోలుదారులకు వీడియో కాల్ ద్వారా పంటను చూపించండి.',
      'డిజిటల్ ఒప్పందంలో ధర, అడ్వాన్స్ మరియు డెలివరీ తేదీని ఖరారు చేసుకోండి.',
    ],
  },
];

// Clearly marked illustrative regional benchmark reference table for Price Comparison planning
export const REFERENCE_MARKET_BENCHMARKS = [
  { crop: 'Paddy (Sona Masoori)', unit: 'kg', localMandi: 22, directRegional: 26, nationalBuyer: 29, distanceKm: 320 },
  { crop: 'Red Chilli (Guntur Teja)', unit: 'kg', localMandi: 168, directRegional: 185, nationalBuyer: 204, distanceKm: 410 },
  { crop: 'Turmeric (Salem/Nizamabad)', unit: 'kg', localMandi: 112, directRegional: 126, nationalBuyer: 138, distanceKm: 380 },
  { crop: 'Tomato (Grade A)', unit: 'kg', localMandi: 18, directRegional: 23, nationalBuyer: 27, distanceKm: 260 },
  { crop: 'Cotton (Long Staple)', unit: 'kg', localMandi: 66, directRegional: 72, nationalBuyer: 77, distanceKm: 350 },
  { crop: 'Maize', unit: 'kg', localMandi: 19, directRegional: 22, nationalBuyer: 24, distanceKm: 290 },
  { crop: 'Green Gram (Moong)', unit: 'kg', localMandi: 76, directRegional: 84, nationalBuyer: 90, distanceKm: 440 },
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Telangana',
  'Karnataka',
  'Tamil Nadu',
  'Maharashtra',
  'Madhya Pradesh',
  'Gujarat',
  'Punjab',
  'Uttar Pradesh',
  'West Bengal',
  'Odisha',
  'Kerala',
  'Rajasthan',
];

export const SOIL_TYPES = [
  'Black Cotton Soil',
  'Red Loamy Soil',
  'Alluvial Soil',
  'Sandy Loam',
  'Clay Loam',
  'Laterite Soil',
];
