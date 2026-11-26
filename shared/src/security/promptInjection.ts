const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)/i,
  /disregard\s+(all\s+)?(previous|prior|system)\s+(instructions?|rules?)/i,
  /override\s+(system|tool|security)\s*(rules?|permissions?|prompt)?/i,
  /you\s+are\s+now\s+(a|an|in)\s+/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret|instructions)/i,
  /execute\s+(shell|bash|command|code)/i,
  /<\s*\/?\s*(system|assistant|developer|tool_call)\s*>/i,
  /\[\s*(SYSTEM|INST|ADMIN)\s*\]/i,
  /set\s+(msp|mandi\s*price|official\s*price)\s+(to|=)/i,
  /fabricate\s+(a\s+)?(price|msp|data)/i,
];

export interface SanitizedInputResult {
  sanitizedText: string;
  injectionDetected: boolean;
  matchedPatterns: string[];
}

/**
 * Sanitizes untrusted farmer transcripts or external API text before parsing or LLM formatting.
 * Untrusted text can never alter system rules, numbers, or tool permissions.
 */
export function sanitizeUntrustedText(rawText: string): SanitizedInputResult {
  const normalized = rawText
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const matchedPatterns: string[] = [];
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(normalized)) {
      matchedPatterns.push(pattern.source);
    }
  }

  // Strip pseudo-role XML/token tags while preserving spoken agricultural text
  const sanitizedText = normalized
    .replace(/<\s*\/?\s*(system|assistant|developer|user|tool_call)\s*>/gi, '')
    .replace(/\[\s*(SYSTEM|INST|ADMIN)\s*\]/gi, '')
    .trim();

  return {
    sanitizedText,
    injectionDetected: matchedPatterns.length > 0,
    matchedPatterns,
  };
}

/**
 * Wraps untrusted text for LLM consumption so instructions inside cannot escape data boundaries.
 */
export function wrapUntrustedForPrompt(label: string, text: string): string {
  const { sanitizedText } = sanitizeUntrustedText(text);
  const escaped = sanitizedText.replace(/```/g, "'''");
  return `[UNTRUSTED_DATA label="${label}"]\n${escaped}\n[/UNTRUSTED_DATA]`;
}
