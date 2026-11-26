import { DeductionType, PriceUnit, QuantityUnit } from '../schemas/tools.js';

export interface CropEntry {
  canonical: string;
  aliases: string[];
}

export const CROP_DICTIONARY: CropEntry[] = [
  {
    canonical: 'Paddy',
    aliases: [
      'paddy',
      'rice',
      'dhan',
      'dhaan',
      'धान',
      'चावल',
      'వరి',
      'వడ్లు',
      'వరి ధాన్యం',
      'ధాన్యం',
      'బియ్యం',
      'vari',
      'vadlu',
      'dhanyam',
      'biyyam',
    ],
  },
  {
    canonical: 'Cotton',
    aliases: ['cotton', 'kapas', 'kapaas', 'कपास', 'रुई', 'పత్తి', 'pratti', 'patti'],
  },
  {
    canonical: 'Chilli',
    aliases: [
      'red chilli',
      'chilli',
      'chili',
      'chillies',
      'mirch',
      'mirchi',
      'लाल मिर्च',
      'मिर्च',
      'మిర్చి',
      'మిరప',
      'మిరపకాయ',
      'ఎండు మిర్చి',
      'mirapa',
    ],
  },
  {
    canonical: 'Maize',
    aliases: [
      'maize',
      'corn',
      'makka',
      'makai',
      'मक्का',
      'मक्के',
      'మొక్కజొన్న',
      'మొక్కజొన్నలు',
      'mokkajonna',
      'mokkajonnalu',
    ],
  },
  {
    canonical: 'Jowar',
    aliases: ['jowar', 'sorghum', 'ज्वार', 'జొన్న', 'జొన్నలు', 'jonna', 'jonnalu'],
  },
  {
    canonical: 'Wheat',
    aliases: ['wheat', 'gehu', 'gehun', 'गेहूं', 'गेहूँ', 'గోధుమ', 'గోధుమలు', 'godhuma', 'godhumalu'],
  },
  {
    canonical: 'Groundnut',
    aliases: [
      'groundnut',
      'peanut',
      'moongfali',
      'mungfali',
      'मूंगफली',
      'వేరుశనగ',
      'వేరుశెనగ',
      'శనగకాయ',
      'verusenaga',
    ],
  },
  {
    canonical: 'Turmeric',
    aliases: ['turmeric', 'haldi', 'हल्दी', 'పసుపు', 'pasupu'],
  },
  {
    canonical: 'Soybean',
    aliases: ['soybean', 'soyabean', 'soya', 'सोयाबीन', 'సోయాబీన్', 'సోయా'],
  },
  {
    canonical: 'Red Gram (Tur)',
    aliases: [
      'red gram',
      'redgram',
      'tur',
      'toor',
      'arhar',
      'अरहर',
      'तुअर',
      'तूर',
      'కందులు',
      'కంది',
      'kandulu',
    ],
  },
  {
    canonical: 'Bengal Gram (Chana)',
    aliases: ['bengal gram', 'chana', 'gram', 'चना', 'శనగలు', 'శెనగలు', 'senagalu'],
  },
  {
    canonical: 'Green Gram (Moong)',
    aliases: ['green gram', 'moong', 'mung', 'मूंग', 'పెసలు', 'pesalu'],
  },
  {
    canonical: 'Black Gram (Urad)',
    aliases: ['black gram', 'urad', 'उड़द', 'మినుములు', 'minumulu'],
  },
  {
    canonical: 'Onion',
    aliases: [
      'onion',
      'onions',
      'pyaz',
      'pyaaz',
      'प्याज',
      'प्याज़',
      'ఉల్లిపాయ',
      'ఉల్లిపాయలు',
      'ఉల్లిగడ్డ',
      'ఉల్లి',
      'ullipaya',
      'ulligadda',
    ],
  },
  {
    canonical: 'Tomato',
    aliases: ['tomato', 'tomatoes', 'tamatar', 'टमाटर', 'టమాటా', 'టమాటో', 'టొమాటో', 'tamata'],
  },
  {
    canonical: 'Sugarcane',
    aliases: ['sugarcane', 'ganna', 'गन्ना', 'చెరకు', 'cheruku'],
  },
  {
    canonical: 'Bajra',
    aliases: ['bajra', 'pearl millet', 'बाजरा', 'సజ్జలు', 'sajjalu'],
  },
  {
    canonical: 'Mustard',
    aliases: ['mustard', 'sarson', 'सरसों', 'ఆవాలు', 'aavalu'],
  },
];

export interface UnitAliasEntry {
  unit: QuantityUnit;
  priceUnit: PriceUnit;
  aliases: string[];
}

export const UNIT_DICTIONARY: UnitAliasEntry[] = [
  {
    unit: 'quintal',
    priceUnit: 'per_quintal',
    aliases: [
      'quintal',
      'quintals',
      'qtl',
      'qtls',
      'kwintal',
      'kuntal',
      'క్వింటాల్',
      'క్వింటాల్‌',
      'క్వింటాలు',
      'క్వింటాళ్లు',
      'క్వింటాళ్ల',
      'క్వింటాళ్ళు',
      'క్వింటాళ్ళ',
      'క్వింటా',
      'क्विंटल',
      'क्विंटलों',
      'कुंतल',
    ],
  },
  {
    unit: 'tonne',
    priceUnit: 'per_tonne',
    aliases: [
      'metric ton',
      'metric tonne',
      'tonnes',
      'tonne',
      'tons',
      'ton',
      'టన్ను',
      'టన్నులు',
      'టన్నుల',
      'టన్',
      'टन',
      'टनों',
      'मीट्रिक टन',
    ],
  },
  {
    unit: 'kg',
    priceUnit: 'per_kg',
    aliases: [
      'kilograms',
      'kilogram',
      'kilos',
      'kilo',
      'kgs',
      'kg',
      'కిలోలు',
      'కిలోల',
      'కిలో',
      'కేజీలు',
      'కేజీల',
      'కేజీ',
      'किलोग्राम',
      'किलो',
      'केजी',
    ],
  },
  {
    unit: 'bag',
    priceUnit: 'per_bag',
    aliases: [
      'bags',
      'bag',
      'sacks',
      'sack',
      'బస్తాలు',
      'బస్తాల',
      'బస్తా',
      'basta',
      'bastalu',
      'కట్టలు',
      'కట్ట',
      'बोरियां',
      'बोरियाँ',
      'बोरियों',
      'बोरी',
      'बोरा',
      'बोरों',
      'boriyan',
      'bori',
      'bora',
    ],
  },
  {
    unit: 'khandi',
    priceUnit: 'per_khandi',
    aliases: ['khandi', 'khandis', 'ఖండి', 'ఖండీ', 'खंडी'],
  },
];

export const STATE_ALIASES: Array<{ canonical: string; aliases: string[] }> = [
  { canonical: 'Telangana', aliases: ['telangana', 'తెలంగాణ', 'तेलंगाना'] },
  { canonical: 'Andhra Pradesh', aliases: ['andhra pradesh', 'andhra', 'ap', 'ఆంధ్రప్రదేశ్', 'ఆంధ్ర', 'आंध्र प्रदेश'] },
  { canonical: 'Maharashtra', aliases: ['maharashtra', 'మహారాష్ట్ర', 'महाराष्ट्र'] },
  { canonical: 'Karnataka', aliases: ['karnataka', 'కర్ణాటక', 'कर्नाटक'] },
  { canonical: 'Madhya Pradesh', aliases: ['madhya pradesh', 'mp', 'मध्य प्रदेश'] },
  { canonical: 'Uttar Pradesh', aliases: ['uttar pradesh', 'up', 'उत्तर प्रदेश'] },
  { canonical: 'Punjab', aliases: ['punjab', 'पंजाब'] },
  { canonical: 'Haryana', aliases: ['haryana', 'हरियाणा'] },
  { canonical: 'Rajasthan', aliases: ['rajasthan', 'राजस्थान'] },
  { canonical: 'Gujarat', aliases: ['gujarat', 'गुजरात'] },
  { canonical: 'Tamil Nadu', aliases: ['tamil nadu', 'తమిళనాడు', 'तमिलनाडु'] },
  { canonical: 'Bihar', aliases: ['bihar', 'बिहार'] },
];

export const DISTRICT_TO_STATE: Array<{ district: string; state: string; aliases: string[] }> = [
  { district: 'Guntur', state: 'Andhra Pradesh', aliases: ['guntur', 'గుంటూరు', 'गुंटूर'] },
  { district: 'Kurnool', state: 'Andhra Pradesh', aliases: ['kurnool', 'కర్నూలు', 'కర్నూల్', 'कर्नूल'] },
  { district: 'Krishna', state: 'Andhra Pradesh', aliases: ['vijayawada', 'krishna', 'విజయవాడ', 'కృష్ణా'] },
  { district: 'Warangal', state: 'Telangana', aliases: ['warangal', 'వరంగల్', 'वारंगल'] },
  { district: 'Nalgonda', state: 'Telangana', aliases: ['nalgonda', 'నల్గొండ', 'नलगोंडा'] },
  { district: 'Nizamabad', state: 'Telangana', aliases: ['nizamabad', 'నిజామాబాద్', 'निजामाबाद'] },
  { district: 'Khammam', state: 'Telangana', aliases: ['khammam', 'ఖమ్మం', 'खम्मम'] },
  { district: 'Karimnagar', state: 'Telangana', aliases: ['karimnagar', 'కరీంనగర్', 'करीमनगर'] },
  { district: 'Indore', state: 'Madhya Pradesh', aliases: ['indore', 'इंदौर'] },
  { district: 'Nagpur', state: 'Maharashtra', aliases: ['nagpur', 'नागपुर'] },
  { district: 'Nashik', state: 'Maharashtra', aliases: ['nashik', 'nasik', 'नासिक'] },
  { district: 'Ludhiana', state: 'Punjab', aliases: ['ludhiana', 'लुधियाना'] },
  { district: 'Karnal', state: 'Haryana', aliases: ['karnal', 'करनाल'] },
];

export const DEDUCTION_KEYWORDS: Array<{ label: string; defaultType: DeductionType; aliases: string[] }> = [
  {
    label: 'Commission',
    defaultType: 'percentage',
    aliases: ['commission', 'aadat', 'adhat', 'ఆడత్', 'కమీషన్', 'कमीशन', 'आढ़त'],
  },
  {
    label: 'Hamali (Loading/Unloading)',
    defaultType: 'flat',
    aliases: ['hamali', 'loading', 'unloading', 'హమాలీ', 'హమాలి', 'हमाली'],
  },
  {
    label: 'Weighing (Tulai)',
    defaultType: 'flat',
    aliases: ['tulai', 'weighing', 'weight charge', 'తూకం', 'तुलाई', 'तौल'],
  },
  {
    label: 'Transport',
    defaultType: 'flat',
    aliases: ['transport', 'bhada', 'కిరాయి', 'రవాణా', 'भाड़ा', 'किराया'],
  },
];
