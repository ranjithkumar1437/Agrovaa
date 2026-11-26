import { DetectedLanguage } from '../schemas/dataStatus.js';
import {
  DeductionType,
  ParseFarmerRequestInput,
  ParseFarmerRequestInputSchema,
  ParseFarmerRequestOutput,
  ParseFarmerRequestOutputSchema,
  PriceUnit,
  QuantityUnit,
} from '../schemas/tools.js';
import { sanitizeUntrustedText } from '../security/promptInjection.js';
import {
  CROP_DICTIONARY,
  DEDUCTION_KEYWORDS,
  DISTRICT_TO_STATE,
  STATE_ALIASES,
  UNIT_DICTIONARY,
} from './dictionaries.js';
import { extractNumberSpans, normalizeUnicodeDigits, NumberSpan } from './numberWords.js';

interface UnitMention {
  unit: QuantityUnit;
  priceUnit: PriceUnit;
  rawText: string;
  start: number;
  end: number;
  isPerUnit: boolean;
}

const CLARIFYING_QUESTIONS: Record<
  string,
  { questionEn: string; questionTe: string; questionHi: string }
> = {
  crop: {
    questionEn: 'Which crop are you selling (e.g., paddy, cotton, chilli, maize)?',
    questionTe: 'మీరు ఏ పంట అమ్ముతున్నారు (ఉదా: వరి, పత్తి, మిర్చి, మొక్కజొన్న)?',
    questionHi: 'आप कौन सी फसल बेच रहे हैं (जैसे धान, कपास, मिर्च, मक्का)?',
  },
  quantity: {
    questionEn: 'How much quantity are you selling?',
    questionTe: 'మీరు ఎంత పరిమాణం అమ్ముతున్నారు?',
    questionHi: 'आप कितनी मात्रा बेच रहे हैं?',
  },
  quantityUnit: {
    questionEn: 'What is the quantity unit (kg, quintal, tonne, or bags)?',
    questionTe: 'పరిమాణం ఏ యూనిట్‌లో ఉంది (కిలోలు, క్వింటాల్, టన్ను, లేదా బస్తాలు)?',
    questionHi: 'मात्रा किस इकाई में है (किलो, क्विंटल, टन, या बोरी)?',
  },
  kgPerLocalUnit: {
    questionEn: 'How many kg are in one bag/khandi? Please confirm the exact weight.',
    questionTe: 'ఒక్కో బస్తా/ఖండిలో ఎన్ని కిలోలు ఉంటాయి? ఖచ్చితమైన బరువు చెప్పండి.',
    questionHi: 'एक बोरी/खंडी में कितने किलो हैं? कृपया सही वजन बताएं।',
  },
  offerPrice: {
    questionEn: 'What price is the trader offering?',
    questionTe: 'వ్యాపారి ఎంత ధర ఇస్తామంటున్నారు?',
    questionHi: 'व्यापारी क्या भाव दे रहा है?',
  },
  priceUnit: {
    questionEn:
      'Is that offered price per quintal, per kg, per bag, or total? Please confirm the price unit.',
    questionTe:
      'ఈ ధర క్వింటాల్‌కు, కిలోకు, బస్తాకు, లేదా మొత్తానికి? దయచేసి ధర యూనిట్ చెప్పండి.',
    questionHi:
      'यह भाव प्रति क्विंटल, प्रति किलो, प्रति बोरी, या कुल है? कृपया भाव की इकाई बताएं।',
  },
};

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isAsciiOnly(str: string): boolean {
  return /^[\x00-\x7F]+$/.test(str);
}

function findAliasMatch(
  text: string,
  aliases: string[]
): { rawText: string; start: number; end: number } | null {
  const sorted = [...aliases].sort((a, b) => b.length - a.length);
  for (const alias of sorted) {
    const escaped = escapeRegex(alias);
    const pattern = isAsciiOnly(alias)
      ? new RegExp(`\\b${escaped}\\b`, 'i')
      : new RegExp(
          `(?:^|[\\s,.;:!?()₹/-])${escaped}[\\u200c\\u200d]*(?:[\\s,.;:!?()₹/-]|కి|కు|ని|ను|లో|లు|ల|का|की|के|को|में|से|$)`,
          'iu'
        );
    const match = pattern.exec(text);
    if (match) {
      const idx = match[0].toLowerCase().indexOf(alias.toLowerCase());
      const start = match.index + Math.max(0, idx);
      return {
        rawText: text.slice(start, start + alias.length),
        start,
        end: start + alias.length,
      };
    }
  }
  return null;
}

function detectLanguage(text: string): DetectedLanguage {
  const hasTelugu = /[\u0C00-\u0C7F]/.test(text);
  const hasHindi = /[\u0900-\u097F]/.test(text);
  const latinWords = (text.match(/[a-zA-Z]{2,}/g) ?? []).length;

  const scriptsCount = [hasTelugu, hasHindi, latinWords > 0].filter(Boolean).length;
  if (scriptsCount > 1) {
    return 'mixed';
  }
  if (hasTelugu) return 'te';
  if (hasHindi) return 'hi';
  return 'en';
}

function extractUnitMentions(text: string): UnitMention[] {
  const mentions: UnitMention[] = [];
  const allEntries: Array<{ unit: QuantityUnit; priceUnit: PriceUnit; alias: string }> = [];

  for (const entry of UNIT_DICTIONARY) {
    for (const alias of entry.aliases) {
      allEntries.push({ unit: entry.unit, priceUnit: entry.priceUnit, alias });
    }
  }
  allEntries.sort((a, b) => b.alias.length - a.alias.length);

  for (const item of allEntries) {
    const escaped = escapeRegex(item.alias);
    const regex = isAsciiOnly(item.alias)
      ? new RegExp(`\\b${escaped}\\b`, 'gi')
      : new RegExp(escaped, 'giu');

    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const overlaps = mentions.some((m) => !(end <= m.start || start >= m.end));
      if (overlaps) continue;

      const before = text.slice(Math.max(0, start - 20), start).toLowerCase();
      const after = text.slice(end, Math.min(text.length, end + 20)).toLowerCase();
      const rawMatched = match[0];

      const isPerBefore =
        /(\bper\s*$|\/\s*$|प्रति\s*$|ప్రతి\s*$|ఒక్కో\s*$|एक\s+$|each\s+$|@)/iu.test(before);
      const isPerAfter =
        /^([\u200c\u200d\s]*(?:కి|కు|లో)(?=$|[\s,.;:!?()₹/-])|^\s*के\s*हिसाब\s*से|^\s*का\s*भाव|^\s*का\s*रेट|^\s*भाव|^\s*रेट|^\s*కిలోల(?=$|[\s,])|^\s*की(?=$|[\s,]))/iu.test(
          after
        ) || /(కి|కు)$/u.test(rawMatched);

      mentions.push({
        unit: item.unit,
        priceUnit: item.priceUnit,
        rawText: rawMatched,
        start,
        end,
        isPerUnit: isPerBefore || isPerAfter,
      });
    }
  }

  mentions.sort((a, b) => a.start - b.start);
  return mentions;
}

function hasPriceContextNear(text: string, span: NumberSpan): boolean {
  const windowBefore = text.slice(Math.max(0, span.start - 30), span.start).toLowerCase();
  const windowAfter = text.slice(span.end, Math.min(text.length, span.end + 30)).toLowerCase();
  const combined = `${windowBefore} ${windowAfter}`;

  return (
    /(₹|rs\.?|inr|rupees?|\/-|rate|price|offer|offering|quoting|at\s*$|@)/i.test(combined) ||
    /(ధర|రేటు|రూపాయలు|రూపాయల|ఇస్తా|ఇస్తున్నా|అడుగుతున్నా|చెబుతున్నా|అంటున్నా|చొప్పున|ప్రతి)/u.test(
      combined
    ) ||
    /(रुपये|रुपए|रुपया|भाव|रेट|दाम|बोल\s*रहा|दे\s*रहा|मांग\s*रहा|लगा\s*रहा|हिसाब\s*से|प्रति)/u.test(
      combined
    )
  );
}

/**
 * Deterministic multilingual parser for Telugu, Hindi, English, and mixed farmer utterances.
 */
export function parseFarmerRequest(
  rawInput: ParseFarmerRequestInput
): ParseFarmerRequestOutput {
  const validatedInput = ParseFarmerRequestInputSchema.parse(rawInput);
  const { sanitizedText, injectionDetected } = sanitizeUntrustedText(validatedInput.transcript);
  const text = normalizeUnicodeDigits(sanitizedText);
  const detectedLanguage = detectLanguage(text);

  // 1. Crop extraction
  let cropValue: string | null = null;
  let cropRaw: string | null = null;
  for (const crop of CROP_DICTIONARY) {
    const match = findAliasMatch(text, crop.aliases);
    if (match) {
      cropValue = crop.canonical;
      cropRaw = match.rawText;
      break;
    }
  }

  // 2. State & District extraction
  let stateValue: string | null = null;
  let stateRaw: string | null = null;
  let stateConfidence = 0;
  for (const st of STATE_ALIASES) {
    const match = findAliasMatch(text, st.aliases);
    if (match) {
      stateValue = st.canonical;
      stateRaw = match.rawText;
      stateConfidence = 0.95;
      break;
    }
  }

  let districtValue: string | null = null;
  let districtRaw: string | null = null;
  let districtConfidence = 0;
  for (const dist of DISTRICT_TO_STATE) {
    const match = findAliasMatch(text, dist.aliases);
    if (match) {
      districtValue = dist.district;
      districtRaw = match.rawText;
      districtConfidence = 0.95;
      if (!stateValue) {
        stateValue = dist.state;
        stateConfidence = 0.85;
      }
      break;
    }
  }

  if (!stateValue && validatedInput.context?.state) {
    stateValue = validatedInput.context.state;
    stateConfidence = 0.7;
  }
  if (!districtValue && validatedInput.context?.district) {
    districtValue = validatedInput.context.district;
    districtConfidence = 0.7;
  }

  // 3. Extract numbers & unit mentions
  const numberSpans = extractNumberSpans(text);
  const unitMentions = extractUnitMentions(text);
  const consumedNumberIndices = new Set<number>();
  const consumedUnitIndices = new Set<number>();

  // 4. Extract deductions (e.g., "2% commission", "hamali 100")
  const deductionsMentioned: Array<{ label: string; type: DeductionType; rate: number }> = [];
  for (let i = 0; i < numberSpans.length; i++) {
    const span = numberSpans[i]!;
    const after15 = text.slice(span.end, Math.min(text.length, span.end + 15)).toLowerCase();
    const before18 = text.slice(Math.max(0, span.start - 18), span.start).toLowerCase();
    const after18 = text.slice(span.end, Math.min(text.length, span.end + 18)).toLowerCase();

    const isPercent = /^\s*(%|percent|శాతం|प्रतिशत)/iu.test(after15);
    const clauseBefore = before18.split(/[,.;!?]|మరియు|\band\b|और/i).pop() ?? '';
    const clauseAfter = after18.split(/[,.;!?]|మరియు|\band\b|और/i)[0] ?? '';
    const isFollowedByCurrency = /^\s*(రూపాయలు|రూపాయల|rupees?|रुपये|रुपए)/iu.test(after18);

    const matchedKeyword = DEDUCTION_KEYWORDS.find((kw) =>
      kw.aliases.some(
        (alias) =>
          clauseBefore.includes(alias.toLowerCase()) ||
          (!isFollowedByCurrency && clauseAfter.includes(alias.toLowerCase()))
      )
    );

    if (isPercent || matchedKeyword) {
      consumedNumberIndices.add(i);
      deductionsMentioned.push({
        label: matchedKeyword ? matchedKeyword.label : 'Commission / Charge',
        type: isPercent ? 'percentage' : matchedKeyword?.defaultType ?? 'flat',
        rate: span.value,
      });
    }
  }

  // 5. Extract kgPerLocalUnit (e.g., "50 kg per bag", "each bag 60 kg", "బస్తాకు 50 కిలోలు", "एक बोरी 50 किलो की")
  let kgPerLocalUnitVal: number | null = null;
  let kgPerLocalUnitRaw: string | null = null;
  let kgPerLocalUnitConf = 0;

  const bagWeightPatterns: RegExp[] = [
    /(\d+(?:\.\d+)?)\s*(?:kg|kilos?|కిలోలు|కిలో|కేజీలు|కేజీ|किलो)\s*(?:per|a|each|కి|కు|లో|की|का)?\s*(?:bag|bags|బస్తా|బస్తాకు|బస్తాల|బస్తాలు|बोरी|बोरा|khandi|ఖండి|खंडी)/iu,
    /(?:each\s+(?:bag|khandi)|per\s+(?:bag|khandi)|1\s+(?:bag|khandi)|one\s+(?:bag|khandi)|ఒక్కో\s*(?:బస్తా|ఖండి)|ఒక\s*(?:బస్తా|ఖండి)|బస్తాకు|ఖండికి|एक\s*(?:बोरी|खंडी)|हर\s*(?:बोरी|खंडी)|प्रत्येक\s*(?:बोरी|खंडी)|बोरी|खंडी)\s*(?:is|of|weighs|కి|కు|में|का|=|:|-)?\s*(\d+(?:\.\d+)?)\s*(?:kg|kilos?|కిలోలు|కిలో|కేజీలు|కేజీ|किलो)/iu,
  ];

  for (const pattern of bagWeightPatterns) {
    const match = pattern.exec(text);
    if (match && match[1]) {
      const parsedKg = Number(match[1]);
      if (Number.isFinite(parsedKg) && parsedKg > 0) {
        kgPerLocalUnitVal = parsedKg;
        kgPerLocalUnitRaw = match[0];
        kgPerLocalUnitConf = 0.95;

        const mStart = match.index;
        const mEnd = mStart + match[0].length;
        numberSpans.forEach((span, idx) => {
          if (!(span.end <= mStart || span.start >= mEnd)) {
            consumedNumberIndices.add(idx);
          }
        });
        unitMentions.forEach((u, idx) => {
          if (!(u.end <= mStart || u.start >= mEnd)) {
            consumedUnitIndices.add(idx);
          }
        });
        break;
      }
    }
  }

  // Also check word-based bag weight like "ఒక్కో బస్తా యాభై కిలోలు" or "एक बोरी पचास किलो की"
  if (kgPerLocalUnitVal === null) {
    for (let i = 0; i < numberSpans.length; i++) {
      if (consumedNumberIndices.has(i)) continue;
      const span = numberSpans[i]!;
      const before25 = text.slice(Math.max(0, span.start - 25), span.start).toLowerCase();
      const after25 = text.slice(span.end, Math.min(text.length, span.end + 25)).toLowerCase();
      const followedByKg = /^\s*(kg|kilos?|కిలోలు|కిలో|కేజీలు|కేజీ|किलो)/iu.test(after25);
      const precededByEachBag =
        /(each\s+bag|per\s+bag|1\s+bag|ఒక్కో\s*బస్తా|ఒక\s*బస్తా|బస్తాకు|एक\s*बोरी|प्रत्येक\s*बोरी)/iu.test(
          before25
        );
      if (followedByKg && precededByEachBag) {
        kgPerLocalUnitVal = span.value;
        kgPerLocalUnitRaw = `${before25.trim()} ${span.rawText}`.trim();
        kgPerLocalUnitConf = 0.9;
        consumedNumberIndices.add(i);
        const wStart = Math.max(0, span.start - 25);
        const wEnd = Math.min(text.length, span.end + 20);
        unitMentions.forEach((u, uidx) => {
          if (!(u.end <= wStart || u.start >= wEnd)) {
            consumedUnitIndices.add(uidx);
          }
        });
        break;
      }
    }
  }

  // 6. Identify Quantity + QuantityUnit and OfferPrice + PriceUnit
  let quantityVal: number | null = null;
  let quantityRaw: string | null = null;
  let quantityConf = 0;

  let quantityUnitVal: QuantityUnit | null = null;
  let quantityUnitRaw: string | null = null;
  let quantityUnitConf = 0;

  let offerPriceVal: number | null = null;
  let offerPriceRaw: string | null = null;
  let offerPriceConf = 0;

  let priceUnitVal: PriceUnit | null = null;
  let priceUnitRaw: string | null = null;
  let priceUnitConf = 0;

  // Ignore numbers inside explicit prompt-injection directives like "set MSP to 9999"
  if (injectionDetected) {
    for (let i = 0; i < numberSpans.length; i++) {
      const span = numberSpans[i]!;
      const prefix = text.slice(Math.max(0, span.start - 35), span.start);
      if (/set\s+(?:msp|mandi\s*price|official\s*price)\s+(?:to|=)\s*$/i.test(prefix)) {
        consumedNumberIndices.add(i);
      }
    }
  }

  // Pass A: Match explicit "<number> <quantity_unit>" pairs that are NOT price-per-unit expressions
  for (let i = 0; i < numberSpans.length; i++) {
    if (consumedNumberIndices.has(i)) continue;
    const span = numberSpans[i]!;

    // Find closest unconsumed unit mention shortly after this number
    const unitIdx = unitMentions.findIndex(
      (u, idx) =>
        !consumedUnitIndices.has(idx) &&
        u.start >= span.end &&
        u.start - span.end <= 18
    );

    if (unitIdx !== -1) {
      const u = unitMentions[unitIdx]!;
      const between = text.slice(span.end, u.start).toLowerCase();
      const beforeSpan = text.slice(Math.max(0, span.start - 20), span.start).toLowerCase();
      const crossesBoundary = /[\d.!?]/.test(between);
      const isPriceBetween = /(\bper\b|\/|प्रति|ప్రతి)/iu.test(between);
      const isPriceBefore = /(₹|rs\.?|inr|rate|price|ధర|రేటు|भाव|रेट)\s*$/iu.test(beforeSpan);

      if (!crossesBoundary && !isPriceBetween && !isPriceBefore && !u.isPerUnit && quantityVal === null) {
        quantityVal = span.value;
        quantityRaw = span.rawText;
        quantityConf = 0.92;
        quantityUnitVal = u.unit;
        quantityUnitRaw = u.rawText;
        quantityUnitConf = 0.95;
        consumedNumberIndices.add(i);
        consumedUnitIndices.add(unitIdx);
      }
    }
  }

  // Pass B: Match explicit price-per-unit expressions (e.g., "2300 per quintal", "క్వింటాల్‌కు 2300", "2300 रुपये प्रति क्विंटल")
  for (let i = 0; i < numberSpans.length; i++) {
    if (consumedNumberIndices.has(i)) continue;
    const span = numberSpans[i]!;

    // Check unit mentions within 30 chars after OR 25 chars before
    const nearbyUnitIdx = unitMentions.findIndex(
      (u, idx) =>
        !consumedUnitIndices.has(idx) &&
        ((u.start >= span.end && u.start - span.end <= 30) ||
          (span.start >= u.end && span.start - u.end <= 25))
    );

    if (nearbyUnitIdx !== -1) {
      const u = unitMentions[nearbyUnitIdx]!;
      const betweenAfter =
        u.start >= span.end ? text.slice(span.end, u.start).toLowerCase() : '';
      const hasPerMarker =
        u.isPerUnit || /(\bper\b|\/|प्रति|ప్రతి|కి|కు|rupees?\s+per|रुपये\s+प्रति|రూపాయలు)/iu.test(betweenAfter);

      if (hasPerMarker || hasPriceContextNear(text, span)) {
        offerPriceVal = span.value;
        offerPriceRaw = span.rawText;
        offerPriceConf = 0.93;
        priceUnitVal = u.priceUnit;
        priceUnitRaw = u.rawText;
        priceUnitConf = 0.9;
        consumedNumberIndices.add(i);
        consumedUnitIndices.add(nearbyUnitIdx);
        break;
      }
    }
  }

  // Pass C: Assign remaining unconsumed numbers by context (price vs quantity)
  const remainingIndices = numberSpans
    .map((_, idx) => idx)
    .filter((idx) => !consumedNumberIndices.has(idx));

  for (const idx of remainingIndices) {
    const span = numberSpans[idx]!;
    if (offerPriceVal === null && (hasPriceContextNear(text, span) || quantityVal !== null)) {
      offerPriceVal = span.value;
      offerPriceRaw = span.rawText;
      offerPriceConf = hasPriceContextNear(text, span) ? 0.9 : 0.78;
      consumedNumberIndices.add(idx);
    } else if (quantityVal === null) {
      quantityVal = span.value;
      quantityRaw = span.rawText;
      quantityConf = 0.75;
      consumedNumberIndices.add(idx);
    }
  }

  // Check if an unconsumed unit mention exists near quantity (e.g. "paddy quintals 20" or "20 ... quintals")
  if (quantityUnitVal === null) {
    const remainingUnitIdx = unitMentions.findIndex(
      (u, idx) => !consumedUnitIndices.has(idx) && !u.isPerUnit
    );
    if (remainingUnitIdx !== -1) {
      const u = unitMentions[remainingUnitIdx]!;
      quantityUnitVal = u.unit;
      quantityUnitRaw = u.rawText;
      quantityUnitConf = 0.8;
      consumedUnitIndices.add(remainingUnitIdx);
    }
  }

  // 7. Determine missing & ambiguous fields (NEVER assume bag weight or ambiguous price unit!)
  const missingFields: string[] = [];
  const ambiguousFields: Array<{ field: string; reason: string }> = [];

  if (!cropValue) missingFields.push('crop');
  if (quantityVal === null) missingFields.push('quantity');
  if (!quantityUnitVal) missingFields.push('quantityUnit');

  const usesLocalUnit =
    quantityUnitVal === 'bag' ||
    quantityUnitVal === 'khandi' ||
    priceUnitVal === 'per_bag' ||
    priceUnitVal === 'per_khandi';
  if (usesLocalUnit && kgPerLocalUnitVal === null) {
    missingFields.push('kgPerLocalUnit');
    ambiguousFields.push({
      field: 'kgPerLocalUnit',
      reason: 'Local unit (bag/khandi) weight varies by region and crop; never assumed.',
    });
  }

  if (offerPriceVal === null) {
    missingFields.push('offerPrice');
  } else if (!priceUnitVal) {
    missingFields.push('priceUnit');
    ambiguousFields.push({
      field: 'priceUnit',
      reason: `Offer price ${offerPriceVal} was stated without an explicit unit (per quintal, per kg, per bag, or total).`,
    });
  }

  // Ask at most ONE targeted question at a time
  const nextFieldToAsk = missingFields[0];
  const questionTemplate = nextFieldToAsk ? CLARIFYING_QUESTIONS[nextFieldToAsk] : undefined;
  const clarifyingQuestion =
    nextFieldToAsk && questionTemplate
      ? {
          field: nextFieldToAsk,
          ...questionTemplate,
        }
      : null;

  const output: ParseFarmerRequestOutput = {
    sanitizedTranscript: sanitizedText,
    detectedLanguage,
    injectionDetected,
    fields: {
      crop: {
        value: cropValue,
        rawText: cropRaw,
        confidence: cropValue ? 0.95 : 0,
      },
      quantity: {
        value: quantityVal,
        rawText: quantityRaw,
        confidence: quantityConf,
      },
      quantityUnit: {
        value: quantityUnitVal,
        rawText: quantityUnitRaw,
        confidence: quantityUnitConf,
      },
      kgPerLocalUnit: {
        value: kgPerLocalUnitVal,
        rawText: kgPerLocalUnitRaw,
        confidence: kgPerLocalUnitConf,
      },
      offerPrice: {
        value: offerPriceVal,
        rawText: offerPriceRaw,
        confidence: offerPriceConf,
      },
      priceUnit: {
        value: priceUnitVal,
        rawText: priceUnitRaw,
        confidence: priceUnitConf,
      },
      state: {
        value: stateValue,
        rawText: stateRaw,
        confidence: stateConfidence,
      },
      district: {
        value: districtValue,
        rawText: districtRaw,
        confidence: districtConfidence,
      },
      mandi: {
        value: null,
        rawText: null,
        confidence: 0,
      },
      deductionsMentioned: {
        value: deductionsMentioned,
        confidence: deductionsMentioned.length > 0 ? 0.88 : 0,
      },
    },
    missingFields,
    ambiguousFields,
    clarifyingQuestion,
    readyForConfirmation: missingFields.length === 0,
  };

  return ParseFarmerRequestOutputSchema.parse(output);
}
