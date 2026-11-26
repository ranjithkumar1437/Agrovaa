export interface NumberSpan {
  value: number;
  rawText: string;
  start: number;
  end: number;
  sourceType: 'digits' | 'words';
}

const TELUGU_DIGITS: Record<string, string> = {
  '౦': '0',
  '౧': '1',
  '౨': '2',
  '౩': '3',
  '౪': '4',
  '౫': '5',
  '౬': '6',
  '౭': '7',
  '౮': '8',
  '౯': '9',
};

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

export function normalizeUnicodeDigits(input: string): string {
  return input
    .replace(/[౦-౯]/g, (ch) => TELUGU_DIGITS[ch] ?? ch)
    .replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

const UNIT_WORDS: Record<string, number> = {
  // English 0-90
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  half: 0.5,

  // Hindi 0-99
  शून्य: 0,
  एक: 1,
  दो: 2,
  तीन: 3,
  चार: 4,
  पांच: 5,
  पाँच: 5,
  छह: 6,
  छै: 6,
  सात: 7,
  आठ: 8,
  नौ: 9,
  दस: 10,
  ग्यारह: 11,
  बारह: 12,
  तेरह: 13,
  चौदह: 14,
  पंद्रह: 15,
  पन्द्रह: 15,
  सोलह: 16,
  सत्रह: 17,
  अठारह: 18,
  अट्ठारह: 18,
  उन्नीस: 19,
  बीस: 20,
  इक्कीस: 21,
  बाईस: 22,
  तेईस: 23,
  चौबीस: 24,
  पच्चीस: 25,
  छब्बीस: 26,
  सत्ताईस: 27,
  अट्ठाईस: 28,
  उनतीस: 29,
  तीस: 30,
  इकतीस: 31,
  बत्तीस: 32,
  तैंतीस: 33,
  चौंतीस: 34,
  पैंतीस: 35,
  छत्तीस: 36,
  सैंतीस: 37,
  अड़तीस: 38,
  उनतालीस: 39,
  चालीस: 40,
  इकतालीस: 41,
  बयालीस: 42,
  तैंतालीस: 43,
  चवालीस: 44,
  पैंतालीस: 45,
  छियालीस: 46,
  सैंतालीस: 47,
  अड़तालीस: 48,
  उनचास: 49,
  पचास: 50,
  इक्यावन: 51,
  बावन: 52,
  तिरपन: 53,
  चौवन: 54,
  पचपन: 55,
  छप्पन: 56,
  सत्तावन: 57,
  अट्ठावन: 58,
  उनसठ: 59,
  साठ: 60,
  इकसठ: 61,
  बासठ: 62,
  तिरसठ: 63,
  चौंसठ: 64,
  पैंसठ: 65,
  छियासठ: 66,
  सड़सठ: 67,
  अड़सठ: 68,
  उनहत्तर: 69,
  सत्तर: 70,
  इकहत्तर: 71,
  बहत्तर: 72,
  तिहत्तर: 73,
  चौहत्तर: 74,
  पचहत्तर: 75,
  छिहत्तर: 76,
  सतहत्तर: 77,
  अठहत्तर: 78,
  उन्यासी: 79,
  अस्सी: 80,
  इक्यासी: 81,
  बयासी: 82,
  तिरासी: 83,
  चौरासी: 84,
  पचासी: 85,
  छियासी: 86,
  सत्तासी: 87,
  अट्ठासी: 88,
  नवासी: 89,
  नब्बे: 90,
  इक्यानबे: 91,
  बानवे: 92,
  तिरानवे: 93,
  चौरानवे: 94,
  पचानवे: 95,
  छियानवे: 96,
  सत्तानवे: 97,
  अट्ठानवे: 98,
  निन्यानवे: 99,
  आधा: 0.5,
  डेढ़: 1.5,
  ढाई: 2.5,

  // Telugu 0-90 & common compounds
  సున్నా: 0,
  ఒకటి: 1,
  ఒక: 1,
  ఒక్క: 1,
  రెండు: 2,
  మూడు: 3,
  నాలుగు: 4,
  ఐదు: 5,
  ఆరు: 6,
  ఏడు: 7,
  ఎనిమిది: 8,
  తొమ్మిది: 9,
  పది: 10,
  పదకొండు: 11,
  పన్నెండు: 12,
  పదమూడు: 13,
  పద్నాలుగు: 14,
  పదిహేను: 15,
  పదహారు: 16,
  పదిహేడు: 17,
  పద్దెనిమిది: 18,
  పంతొమ్మిది: 19,
  ఇరవై: 20,
  ముప్పై: 30,
  నలభై: 40,
  యాభై: 50,
  అరవై: 60,
  డెబ్బై: 70,
  ఎనభై: 80,
  తొంభై: 90,
  అర: 0.5,
  ఒకటిన్నర: 1.5,
  రెండున్నర: 2.5,
  మూడున్నర: 3.5,
  నాలుగున్నర: 4.5,
  ఐదున్నర: 5.5,
  ఆరున్నర: 6.5,
  ఏడున్నర: 7.5,
  ఎనిమిదిన్నర: 8.5,
  తొమ్మిదిన్నర: 9.5,
  పదిన్నర: 10.5,
  ఇరవైఐదు: 25,
  డెబ్బైఐదు: 75,
};

const SCALE_WORDS: Record<string, number> = {
  // English
  hundred: 100,
  thousand: 1000,
  lakh: 100000,
  lac: 100000,
  // Hindi
  सौ: 100,
  हज़ार: 1000,
  हजार: 1000,
  लाख: 100000,
  // Telugu
  వంద: 100,
  వందల: 100,
  వందలు: 100,
  వందలకు: 100,
  వందలకి: 100,
  వెయ్యి: 1000,
  వేయి: 1000,
  వేల: 1000,
  వేలు: 1000,
  వేలకు: 1000,
  లక్ష: 100000,
  లక్షల: 100000,
  లక్షలు: 100000,
};

// Telugu fused hundred words like రెండొందలు (200), మూడొందలు (300)
const SPECIAL_COMPOUND_WORDS: Record<string, number> = {
  రెండొందలు: 200,
  రెండొందల: 200,
  మూడొందలు: 300,
  మూడొందల: 300,
  నాలుగొందలు: 400,
  నాలుగొందల: 400,
  ఐదొందలు: 500,
  ఐదొందల: 500,
  ఆరొందలు: 600,
  ఏడొందలు: 700,
  ఎనిమిదొందలు: 800,
  తొమ్మిదొందలు: 900,
};

const MODIFIER_HALF_PREFIXES = new Set(['साढ़े', 'साढे']);
const MODIFIER_QUARTER_PLUS = new Set(['सवा']);
const CONNECTORS = new Set(['and', 'a', 'और']);

function stripIndicSuffix(token: string): string {
  // Strip common Telugu/Hindi price suffixes when attached to number words (e.g., యాభైకి -> యాభై)
  return token.replace(/(కి|కు|లో|రూపాయలు|रुपये|रुपए)$/u, '');
}

interface Token {
  raw: string;
  clean: string;
  start: number;
  end: number;
}

function tokenizeWithPositions(text: string): Token[] {
  const tokens: Token[] = [];
  const regex = /[^\s,;!?()₹/%]+/gu;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const clean = stripIndicSuffix(raw.toLowerCase());
    tokens.push({
      raw,
      clean,
      start: match.index,
      end: match.index + raw.length,
    });
  }
  return tokens;
}

function parseNumberWordTokens(tokens: Token[], startIdx: number): {
  value: number;
  endIdx: number;
  rawText: string;
  start: number;
  end: number;
} | null {
  let idx = startIdx;
  let total = 0;
  let current = 0;
  let consumed = 0;
  let sawModifier: 'half' | 'quarter_plus' | null = null;

  while (idx < tokens.length) {
    const token = tokens[idx]!;
    const word = token.clean;

    if (consumed > 0 && CONNECTORS.has(word)) {
      // Allow "two and a half"
      const next = tokens[idx + 1]?.clean;
      if (next === 'half' || next === 'a') {
        idx++;
        consumed++;
        continue;
      }
      break;
    }

    if (MODIFIER_HALF_PREFIXES.has(word)) {
      sawModifier = 'half';
      idx++;
      consumed++;
      continue;
    }

    if (MODIFIER_QUARTER_PLUS.has(word)) {
      sawModifier = 'quarter_plus';
      idx++;
      consumed++;
      continue;
    }

    if (word in SPECIAL_COMPOUND_WORDS) {
      current += SPECIAL_COMPOUND_WORDS[word]!;
      idx++;
      consumed++;
      continue;
    }

    if (word in UNIT_WORDS) {
      let val = UNIT_WORDS[word]!;
      if (sawModifier === 'half') {
        val += 0.5;
        sawModifier = null;
      } else if (sawModifier === 'quarter_plus') {
        val += 0.25;
        sawModifier = null;
      }
      if (val === 0.5 && current > 0) {
        current += 0.5;
      } else {
        current += val;
      }
      idx++;
      consumed++;
      continue;
    }

    if (word in SCALE_WORDS) {
      const scale = SCALE_WORDS[word]!;
      if (current === 0) {
        current = 1;
      }
      if (scale === 100) {
        current *= scale;
      } else {
        total += current * scale;
        current = 0;
      }
      idx++;
      consumed++;
      continue;
    }

    break;
  }

  if (consumed === 0 || (total === 0 && current === 0 && !tokens[startIdx]?.clean.match(/^(zero|शून्य|సున్నా)$/))) {
    return null;
  }

  const first = tokens[startIdx]!;
  const last = tokens[idx - 1]!;
  return {
    value: total + current,
    endIdx: idx,
    rawText: tokens
      .slice(startIdx, idx)
      .map((t) => t.raw)
      .join(' '),
    start: first.start,
    end: last.end,
  };
}

/**
 * Extracts numeric values from digits (including Telugu/Devanagari digits) and spoken number words
 * in English, Hindi, and Telugu, preserving original character positions.
 */
export function extractNumberSpans(rawText: string): NumberSpan[] {
  const normalized = normalizeUnicodeDigits(rawText);
  const spans: NumberSpan[] = [];

  // 1. Extract digit sequences (e.g., "2,300", "23.5", "2300")
  const digitRegex = /\b\d{1,3}(?:,\d{2,3})*(?:\.\d+)?\b|\b\d+(?:\.\d+)?/gu;
  let match: RegExpExecArray | null;
  while ((match = digitRegex.exec(normalized)) !== null) {
    const rawNum = match[0].replace(/,/g, '');
    const parsed = Number(rawNum);
    if (Number.isFinite(parsed)) {
      spans.push({
        value: parsed,
        rawText: match[0],
        start: match.index,
        end: match.index + match[0].length,
        sourceType: 'digits',
      });
    }
  }

  // 2. Extract spoken number-word spans not overlapping digit spans
  const tokens = tokenizeWithPositions(normalized);
  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i]!;
    const overlapsDigit = spans.some((s) => !(token.end <= s.start || token.start >= s.end));
    if (overlapsDigit) {
      i++;
      continue;
    }

    const parsedWord = parseNumberWordTokens(tokens, i);
    if (parsedWord) {
      spans.push({
        value: parsedWord.value,
        rawText: parsedWord.rawText,
        start: parsedWord.start,
        end: parsedWord.end,
        sourceType: 'words',
      });
      i = parsedWord.endIdx;
    } else {
      i++;
    }
  }

  spans.sort((a, b) => a.start - b.start);
  return spans;
}
