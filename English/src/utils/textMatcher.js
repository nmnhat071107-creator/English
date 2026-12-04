/**
 * Utilities for soft answer matching, hint generation, sentence masking,
 * and character-by-character diffing for typing and listening exercises.
 */

export function normalizeWhitespace(text = '') {
  return String(text)
    .normalize('NFC')
    .replace(/\u2019|\u2018/g, "'")
    .replace(/\u201c|\u201d/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripParentheses(text = '') {
  return normalizeWhitespace(String(text).replace(/\([^)]*\)/g, ' ').replace(/\[[^\]]*\]/g, ' '));
}

export function stripTrailingPunctuation(text = '') {
  return normalizeWhitespace(String(text).replace(/^[.,;:!?\-–—]+|[.,;:!?\-–—]+$/g, ''));
}

export function stripLatinDiacritics(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC');
}

export function normalizeForComparison(text = '') {
  return stripTrailingPunctuation(normalizeWhitespace(text).toLowerCase());
}

/**
 * Generates an expanded set of valid Vietnamese meaning candidates from both
 * `acceptedViMeanings` and the main `meaning` string.
 */
export function buildViCandidates(wordItem) {
  const rawSet = new Set();
  const addCandidate = (value) => {
    const cleaned = stripTrailingPunctuation(normalizeWhitespace(value));
    if (cleaned) rawSet.add(cleaned);
    const noParen = stripTrailingPunctuation(stripParentheses(cleaned));
    if (noParen) rawSet.add(noParen);
  };

  if (Array.isArray(wordItem?.acceptedViMeanings)) {
    wordItem.acceptedViMeanings.forEach((item) => addCandidate(item));
  }

  if (wordItem?.meaning) {
    addCandidate(wordItem.meaning);
    // Split on comma, semicolon, or slash outside parentheses
    const parts = String(wordItem.meaning).split(/[;,/]+/);
    parts.forEach((part) => addCandidate(part));
  }

  return Array.from(rawSet);
}

/**
 * Soft matching for English -> Vietnamese typing practice.
 * Ignores case, extra whitespace, trailing punctuation, and optional parenthetical notes.
 */
export function matchVietnameseMeaning(userInput, wordItem) {
  const normalizedInput = normalizeForComparison(userInput);
  const inputNoParen = normalizeForComparison(stripParentheses(userInput));

  const candidates = buildViCandidates(wordItem);
  if (!normalizedInput) {
    return {
      isCorrect: false,
      matchType: 'none',
      matchedCandidate: null,
      candidates,
    };
  }

  // 1. Direct match against any candidate
  for (const cand of candidates) {
    const normCand = normalizeForComparison(cand);
    if (normalizedInput === normCand || (inputNoParen && inputNoParen === normCand)) {
      return {
        isCorrect: true,
        matchType: 'exact',
        matchedCandidate: cand,
        candidates,
      };
    }
  }

  // 2. If user typed multiple comma/semicolon-separated meanings, accept if every part matches a candidate
  const inputParts = normalizedInput
    .split(/[;,/]+/)
    .map((p) => normalizeForComparison(p))
    .filter(Boolean);

  if (inputParts.length > 1) {
    const normCandidates = candidates.map((c) => normalizeForComparison(c));
    const allPartsValid = inputParts.every((part) => normCandidates.includes(part));
    if (allPartsValid) {
      return {
        isCorrect: true,
        matchType: 'multi',
        matchedCandidate: userInput.trim(),
        candidates,
      };
    }
  }

  // 3. Soft containment when user types a slightly fuller phrase containing a core meaning
  //    or a core candidate without Vietnamese classifier prefixes like "sự ", "việc ", "một cách "
  const stripCommonPrefix = (s) =>
    s.replace(/^(sự|việc|tính|nỗi|niềm|lòng|một cách|có tính|thuộc về)\s+/i, '').trim();

  const strippedInput = stripCommonPrefix(normalizedInput);
  for (const cand of candidates) {
    const normCand = normalizeForComparison(cand);
    const strippedCand = stripCommonPrefix(normCand);
    if (
      strippedInput &&
      strippedCand &&
      strippedInput.length >= 2 &&
      strippedInput === strippedCand
    ) {
      return {
        isCorrect: true,
        matchType: 'prefix-normalized',
        matchedCandidate: cand,
        candidates,
      };
    }
  }

  return {
    isCorrect: false,
    matchType: 'none',
    matchedCandidate: null,
    candidates,
  };
}

/**
 * Matches English word input (for Vi -> En and Dictation).
 * Allows case-insensitivity, normalized whitespace/apostrophes, and ASCII fallback for loanword accents (e.g. resume / résumé).
 */
export function matchEnglishWord(userInput, targetWord) {
  const normInput = normalizeForComparison(userInput);
  const normTarget = normalizeForComparison(targetWord);

  if (!normInput || !normTarget) {
    return { isCorrect: false, exactAccent: false };
  }

  if (normInput === normTarget) {
    return { isCorrect: true, exactAccent: true };
  }

  if (stripLatinDiacritics(normInput) === stripLatinDiacritics(normTarget)) {
    return { isCorrect: true, exactAccent: false };
  }

  return { isCorrect: false, exactAccent: false };
}

/**
 * Computes character-level alignment diff between expected and actual English words
 * using LCS (Longest Common Subsequence) dynamic programming.
 * Returns arrays of tokens for both expected and user display.
 */
export function computeCharDiff(expectedRaw = '', actualRaw = '') {
  const expected = normalizeWhitespace(expectedRaw);
  const actual = normalizeWhitespace(actualRaw);

  const a = Array.from(actual);
  const b = Array.from(expected);
  const m = a.length;
  const n = b.length;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i].toLowerCase() === b[j].toLowerCase()) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const userTokens = [];
  const expectedTokens = [];

  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i].toLowerCase() === b[j].toLowerCase()) {
      userTokens.push({ char: a[i], status: 'match' });
      expectedTokens.push({ char: b[j], status: 'match' });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      userTokens.push({ char: a[i], status: 'extra' });
      i += 1;
    } else {
      expectedTokens.push({ char: b[j], status: 'missing' });
      userTokens.push({ char: b[j], status: 'missing' });
      j += 1;
    }
  }

  while (i < m) {
    userTokens.push({ char: a[i], status: 'extra' });
    i += 1;
  }

  while (j < n) {
    expectedTokens.push({ char: b[j], status: 'missing' });
    userTokens.push({ char: b[j], status: 'missing' });
    j += 1;
  }

  return {
    expected,
    actual,
    userTokens,
    expectedTokens,
  };
}

/**
 * Generates a progressive letter hint such as `p _ _ _ _ _ _ t`.
 * Step 1: reveals first letter (and last letter if length >= 5).
 * Step 2+: reveals additional letters from left to right.
 */
export function generateWordHint(word = '', step = 1) {
  const clean = normalizeWhitespace(word);
  if (!clean || step <= 0) return '';

  const chars = Array.from(clean);
  const letterIndices = chars
    .map((ch, idx) => (/[a-zA-ZÀ-ỹ0-9]/.test(ch) ? idx : -1))
    .filter((idx) => idx !== -1);

  if (letterIndices.length === 0) return clean;

  const revealed = new Set();
  // Always reveal the first letter on step >= 1
  revealed.add(letterIndices[0]);

  // Reveal the last letter on step >= 1 for words >= 5 characters (matches "p _ _ _ _ _ _ t")
  if (letterIndices.length >= 5) {
    revealed.add(letterIndices[letterIndices.length - 1]);
  }

  // For step >= 2, reveal more letters progressively from left to right
  const extraCount = Math.max(0, step - 1);
  let added = 0;
  for (let k = 1; k < letterIndices.length && added < extraCount; k += 1) {
    if (!revealed.has(letterIndices[k])) {
      revealed.add(letterIndices[k]);
      added += 1;
    }
  }

  return chars
    .map((ch, idx) => {
      if (ch === ' ') return '  ';
      if (!/[a-zA-ZÀ-ỹ0-9]/.test(ch)) return ch;
      return revealed.has(idx) ? ch : '_';
    })
    .join(' ');
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Masks the target word (including inflections like -s, -es, -ed, -ing, or y->ies/ied)
 * inside an example sentence with underscores.
 */
export function maskWordInSentence(sentence = '', targetWord = '') {
  const cleanSentence = String(sentence || '');
  const cleanWord = normalizeWhitespace(targetWord);
  if (!cleanSentence || !cleanWord) return cleanSentence;

  const parts = cleanWord.split(/\s+/);
  if (parts.length > 1) {
    const phrasePattern = new RegExp(`\\b${parts.map(escapeRegExp).join('\\s+')}\\b`, 'gi');
    const replaced = cleanSentence.replace(phrasePattern, '_______');
    if (replaced !== cleanSentence) return replaced;
  }

  const base = cleanWord.toLowerCase();
  const stems = [base];
  if (base.endsWith('e') && base.length > 3) {
    stems.push(base.slice(0, -1));
  }
  if (base.endsWith('y') && base.length > 3) {
    stems.push(`${base.slice(0, -1)}i`);
  }

  // Handle doubled final consonant (e.g., ban -> banned, banning)
  if (/^[a-z]*[bcdfghjklmnpqrstvwxyz][aeiou][bcdfghjklmnpqrstvwxyz]$/.test(base)) {
    stems.push(`${base}${base.slice(-1)}`);
  }

  const pattern = new RegExp(
    `\\b(?:${stems.map(escapeRegExp).join('|')})(?:s|es|ed|d|ing|er|ers|est|ly)?\\b`,
    'gi'
  );

  return cleanSentence.replace(pattern, '_______');
}
