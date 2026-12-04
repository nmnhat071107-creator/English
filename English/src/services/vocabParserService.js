import {
  normalizeWord,
  parseCollocationEntry,
  parseDerivativeEntry,
} from './storageService';
import { buildViCandidates, normalizeWhitespace } from '../utils/textMatcher';

const POS_PATTERN =
  '(?:n|v|vt|vi|adj|adv|prep|conj|pron|det|phr|idm|noun|verb|adjective|adverb)';

const SECTION_LABELS = {
  der: /^(?:[-•*]\s*)?(?:der\.?|derivatives?|word\s*family|từ\s*phái\s*sinh|gia\s*đình\s*từ|họ\s*từ)\s*[:：\-–]?\s*(.*)$/i,
  phr: /^(?:[-•*]\s*)?(?:collocations?|collocation|phr\.?|phrases?|structures?|cụm\s*từ(?:\s*đi\s*kèm)?|cấu\s*trúc)\s*[:：\-–]?\s*(.*)$/i,
  ex: /^(?:[-•*]\s*)?(?:ex\.?|examples?|ví\s*dụ|vd)\s*[:：\-–]?\s*(.*)$/i,
  syn: /^(?:[-•*]\s*)?(?:syn\.?|synonyms?|đồng\s*nghĩa)\s*[:：\-–]?\s*(.*)$/i,
  ant: /^(?:[-•*]\s*)?(?:ant\.?|antonyms?|trái\s*nghĩa)\s*[:：\-–]?\s*(.*)$/i,
  note: /^(?:[-•*]\s*)?(?:note|notes|tip|lưu\s*ý|ghi\s*chú|phân\s*biệt)\s*[:：\-–]?\s*(.*)$/i,
  meaning: /^(?:[-•*]\s*)?(?:meaning|nghĩa|vi)\s*[:：\-–]\s*(.+)$/i,
};

function cleanPosToken(raw = '') {
  const token = normalizeWhitespace(raw).replace(/[()[\].]/g, '').toLowerCase();
  const map = {
    noun: 'n.',
    n: 'n.',
    verb: 'v.',
    v: 'v.',
    vt: 'v.',
    vi: 'v.',
    adjective: 'adj.',
    adj: 'adj.',
    adverb: 'adv.',
    adv: 'adv.',
    prep: 'prep.',
    conj: 'conj.',
    pron: 'pron.',
    phr: 'phr.',
    idm: 'idm.',
  };
  return map[token] || (token ? `${token}.` : '');
}

/**
 * Attempts to detect a new vocabulary entry header line.
 * Supports formats like:
 * - "1. prohibit (v.) /prəˈhɪb.ɪt/ cấm, ngăn cấm"
 * - "35. prohibit /prəˈhɪbɪt/ [v] ngăn cấm"
 * - "prohibit (v.) /prəˈhɪb.ɪt/: cấm, ngăn cấm"
 * - "prohibit /prəˈhɪb.ɪt/"
 * - "1) prohibit ★★★"
 */
function parseEntryHeaderLine(line) {
  const clean = normalizeWhitespace(line);
  if (!clean) return null;

  // Ignore lines that are clearly section labels or page markers
  if (
    /^---\s*TRANG\s+\d+\s*---$/i.test(clean) ||
    Object.values(SECTION_LABELS).some((re) => re.test(clean))
  ) {
    return null;
  }

  // Pattern A: Numbered line: "1. word ..." or "01) word ..."
  const numberedRegex = new RegExp(
    `^(\\d{1,3})[.)\\]]\\s+([A-Za-zÀ-ỹ][A-Za-zÀ-ỹ'\\-\\s]{0,35}?)` +
      `(?:\\s*[★☆*]+)?` +
      `(?:\\s*(?:\\((${POS_PATTERN}(?:\\s*[,/]\\s*${POS_PATTERN})*)\\.?\\)|\\[(${POS_PATTERN}(?:\\s*[,/]\\s*${POS_PATTERN})*)\\.?\\]))?` +
      `(?:\\s*(/[^/]+/))?` +
      `(?:\\s*(?:\\((${POS_PATTERN}(?:\\s*[,/]\\s*${POS_PATTERN})*)\\.?\\)|\\[(${POS_PATTERN}(?:\\s*[,/]\\s*${POS_PATTERN})*)\\.?\\]))?` +
      `(?:\\s*[:：\\-–]?\\s*(.*))?$`
  );

  // Pattern B: Unnumbered line containing IPA or explicit (pos)
  const unnumberedWithMarkerRegex = new RegExp(
    `^([A-Za-z][A-Za-z'\\-]{1,30}(?:\\s+[A-Za-z'\\-]{1,20}){0,2})` +
      `(?:\\s*[★☆*]+)?` +
      `\\s+(?:` +
      `(?:/[^/]+/)` +
      `|(?:\\(${POS_PATTERN}(?:\\s*[,/]\\s*${POS_PATTERN})*\\.?\\))` +
      `|(?:\\[${POS_PATTERN}(?:\\s*[,/]\\s*${POS_PATTERN})*\\.?\\])` +
      `).*$`
  );

  let match = clean.match(numberedRegex);
  if (match) {
    const headword = normalizeWhitespace(match[2]);
    // Guard against numbered sentence lines like "1. The law strictly..."
    if (headword.split(/\s+/).length > 3 || /^[A-Z].*\s+[a-z]+\s+[a-z]+/.test(headword)) {
      // Allow if followed immediately by IPA or POS
      const hasIpaOrPos = Boolean(match[3] || match[4] || match[5] || match[6] || match[7]);
      if (!hasIpaOrPos) return null;
    }

    const posRaw = match[3] || match[4] || match[6] || match[7] || '';
    const ipaRaw = match[5] || '';
    const rest = normalizeWhitespace(match[8] || '');

    return buildHeaderPayload(headword, ipaRaw, posRaw, rest);
  }

  if (unnumberedWithMarkerRegex.test(clean) && !/[.!?]$/.test(clean.split('/')[0])) {
    // Extract parts carefully
    let remainder = clean;
    let ipa = '';
    let pos = '';

    const ipaMatch = remainder.match(/((?:UK\s*)?\/[^/]+\/(?:\s*\|\s*US\s*\/[^/]+\/)?)/i);
    if (ipaMatch) {
      ipa = normalizeWhitespace(ipaMatch[1]);
      remainder = remainder.replace(ipaMatch[0], ' ');
    }

    const posMatch = remainder.match(
      new RegExp(`(?:\\((${POS_PATTERN}(?:\\s*[,/]\\s*${POS_PATTERN})*)\\.?\\)|\\[(${POS_PATTERN}(?:\\s*[,/]\\s*${POS_PATTERN})*)\\.?\\])`, 'i')
    );
    if (posMatch) {
      pos = posMatch[1] || posMatch[2] || '';
      remainder = remainder.replace(posMatch[0], ' ');
    }

    const pieces = remainder.split(/\s*[:：\-–|]\s*/);
    const wordCandidate = normalizeWhitespace(pieces[0]).replace(/[★☆*]+/g, '').trim();
    const tailMeaning = normalizeWhitespace(pieces.slice(1).join(' - '));

    if (wordCandidate && wordCandidate.split(/\s+/).length <= 3) {
      return buildHeaderPayload(wordCandidate, ipa, pos, tailMeaning);
    }
  }

  return null;
}

function buildHeaderPayload(word, ipaRaw, posRaw, tail) {
  let ipa = normalizeWhitespace(ipaRaw);
  let pos = posRaw
    ? posRaw
        .split(/[,/]/)
        .map((p) => cleanPosToken(p))
        .filter(Boolean)
        .join(', ')
    : '';
  let meaning = normalizeWhitespace(tail);

  // Check if tail starts with another IPA or POS
  if (!ipa && meaning) {
    const mIpa = meaning.match(/^((?:UK\s*)?\/[^/]+\/(?:\s*\|\s*US\s*\/[^/]+\/)?)\s*(.*)$/i);
    if (mIpa) {
      ipa = normalizeWhitespace(mIpa[1]);
      meaning = normalizeWhitespace(mIpa[2]);
    }
  }
  if (!pos && meaning) {
    const mPos = meaning.match(
      new RegExp(`^(?:\\((${POS_PATTERN})\\.?\\)|\\[(${POS_PATTERN})\\.?\\])\\s*(.*)$`, 'i')
    );
    if (mPos) {
      pos = cleanPosToken(mPos[1] || mPos[2]);
      meaning = normalizeWhitespace(mPos[3]);
    }
  }

  meaning = meaning.replace(/^[:：\-–]+\s*/, '').trim();

  return {
    word: word.replace(/[★☆*]+/g, '').trim(),
    phonetic: ipa,
    partOfSpeech: pos,
    meaning,
  };
}

function splitMultiItems(text = '') {
  return String(text)
    .split(/\s*[;|•]\s*/)
    .map((s) => normalizeWhitespace(s))
    .filter(Boolean);
}

function parseExampleLine(raw = '', pageLabel = '') {
  const clean = normalizeWhitespace(raw.replace(/^[-•*]\s*/, ''));
  if (!clean) return null;

  // Match "English sentence → Vietnamese" or "English sentence — Vietnamese" or "English sentence (Vietnamese)"
  const arrowSplit = clean.match(/^(.+?)\s*(?:→|->|=>|—|\|)\s*(.+)$/);
  if (arrowSplit) {
    return {
      en: normalizeWhitespace(arrowSplit[1]),
      vi: normalizeWhitespace(arrowSplit[2]),
      source: pageLabel,
    };
  }

  const parenSplit = clean.match(/^([A-Z][^()]{6,}[.!?])\s*\(([^)]{3,})\)$/);
  if (parenSplit) {
    return {
      en: normalizeWhitespace(parenSplit[1]),
      vi: normalizeWhitespace(parenSplit[2]),
      source: pageLabel,
    };
  }

  return {
    en: clean,
    vi: '',
    source: pageLabel,
  };
}

function isVietnameseHeavy(line = '') {
  return /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i.test(line);
}

/**
 * Mode 1: Offline Regex / Heuristic Parser for vocabulary book pages or raw text.
 */
export function parseVocabOffline(pagesOrText, { defaultSourcePrefix = 'Trang' } = {}) {
  const pageBlocks = Array.isArray(pagesOrText)
    ? pagesOrText
    : [{ pageNumber: 1, text: String(pagesOrText || '') }];

  const entries = [];
  let current = null;
  let activeSection = null; // 'der' | 'phr' | 'ex' | 'syn' | 'ant' | 'note' | null

  const flushCurrent = () => {
    if (!current || !current.word) return;
    const normalized = normalizeWord(
      {
        ...current,
        acceptedViMeanings: buildViCandidates({
          meaning: current.meaning,
          acceptedViMeanings: current.acceptedViMeanings || [],
        }),
      },
      entries.length,
      current._pageLabel
    );
    if (normalized) {
      entries.push(normalized);
    }
    current = null;
    activeSection = null;
  };

  for (const page of pageBlocks) {
    const pageNum = page.pageNumber || 1;
    const pageLabel = `${defaultSourcePrefix} ${pageNum}`;
    const lines = String(page.text || '').split(/\r?\n/);

    for (const rawLine of lines) {
      const line = normalizeWhitespace(rawLine);
      if (!line) {
        activeSection = null;
        continue;
      }

      const pageMarker = line.match(/^---\s*TRANG\s+(\d+)\s*---$/i);
      if (pageMarker) continue;

      // 1. Check if this line starts a new vocabulary word
      const header = parseEntryHeaderLine(line);
      if (header) {
        flushCurrent();
        current = {
          word: header.word,
          phonetic: header.phonetic,
          partOfSpeech: header.partOfSpeech,
          meaning: header.meaning,
          derivatives: [],
          collocations: [],
          examples: [],
          synonyms: [],
          antonyms: [],
          note: '',
          status: 'unlearned',
          _pageLabel: pageLabel,
        };
        activeSection = null;
        continue;
      }

      if (!current) continue;

      // 2. Check explicit section markers
      let matchedSection = false;
      for (const [key, regex] of Object.entries(SECTION_LABELS)) {
        const m = line.match(regex);
        if (m) {
          matchedSection = true;
          const payload = normalizeWhitespace(m[1] || '');
          if (key === 'meaning') {
            current.meaning = current.meaning ? `${current.meaning}; ${payload}` : payload;
            activeSection = null;
          } else {
            activeSection = key;
            if (payload) {
              appendToSection(current, key, payload, pageLabel);
            }
          }
          break;
        }
      }
      if (matchedSection) continue;

      // 3. Inline IPA or POS on line immediately after headword
      if (!current.phonetic && /^((?:UK\s*)?\/[^/]+\/(?:\s*\|\s*US\s*\/[^/]+\/)?)$/i.test(line)) {
        current.phonetic = line;
        continue;
      }

      if (!current.partOfSpeech && new RegExp(`^(?:\\(?(${POS_PATTERN})\\.?\\)?|\\[(${POS_PATTERN})\\.?\\])$`, 'i').test(line)) {
        current.partOfSpeech = cleanPosToken(line);
        continue;
      }

      // 4. If inside a section (der / phr / ex / syn / ant / note), append continuation lines
      if (activeSection) {
        appendToSection(current, activeSection, line, pageLabel);
        continue;
      }

      // 5. Fallback: if no meaning yet and line has Vietnamese text, treat as meaning
      if (!current.meaning && isVietnameseHeavy(line)) {
        const posPrefix = line.match(new RegExp(`^(?:\\((${POS_PATTERN})\\.?\\)|\\[(${POS_PATTERN})\\.?\\])\\s*(.+)$`, 'i'));
        if (posPrefix) {
          if (!current.partOfSpeech) {
            current.partOfSpeech = cleanPosToken(posPrefix[1] || posPrefix[2]);
          }
          current.meaning = normalizeWhitespace(posPrefix[3]);
        } else {
          current.meaning = line;
        }
      }
    }
  }

  flushCurrent();
  return entries;
}

function appendToSection(entry, sectionKey, content, pageLabel) {
  const clean = normalizeWhitespace(content);
  if (!clean) return;

  if (sectionKey === 'der') {
    const items = splitMultiItems(clean);
    for (const item of items) {
      const parsed = parseDerivativeEntry(item);
      if (parsed) entry.derivatives.push(parsed);
    }
    return;
  }

  if (sectionKey === 'phr') {
    const items = splitMultiItems(clean);
    for (const item of items) {
      const parsed = parseCollocationEntry(item);
      if (parsed) entry.collocations.push(parsed);
    }
    return;
  }

  if (sectionKey === 'syn') {
    entry.synonyms.push(...splitMultiItems(clean));
    return;
  }

  if (sectionKey === 'ant') {
    entry.antonyms.push(...splitMultiItems(clean));
    return;
  }

  if (sectionKey === 'note') {
    entry.note = entry.note ? `${entry.note} ${clean}` : clean;
    return;
  }

  if (sectionKey === 'ex') {
    // Check if the previous example is English without Vietnamese translation and this line is Vietnamese
    const lastEx = entry.examples[entry.examples.length - 1];
    if (lastEx && !lastEx.vi && isVietnameseHeavy(clean) && !/^[A-Z][a-z]+\s+[a-z]+/.test(clean)) {
      lastEx.vi = clean.replace(/^[-•*→:]\s*/, '');
      return;
    }

    const parsedEx = parseExampleLine(clean, pageLabel);
    if (parsedEx) {
      entry.examples.push(parsedEx);
    }
  }
}

const AI_SYSTEM_PROMPT = `Bạn là chuyên gia bóc tách dữ liệu từ vựng tiếng Anh học thuật (TOEIC, IELTS, Destination).
Hãy trích xuất TOÀN BỘ từ vựng từ nội dung sách được cung cấp và trả về DUY NHẤT một JSON array hợp lệ (không bọc markdown \`\`\`json) theo đúng schema sau:
[
  {
    "word": "prohibit",
    "phonetic": "/prəˈhɪb.ɪt/",
    "partOfSpeech": "v.",
    "meaning": "cấm, ngăn cấm (theo luật hoặc quy định)",
    "acceptedViMeanings": ["cấm", "ngăn cấm", "cấm đoán"],
    "derivatives": [
      { "word": "prohibition", "partOfSpeech": "n.", "meaning": "sự ngăn cấm, lệnh cấm" }
    ],
    "collocations": [
      { "phrase": "prohibit sb from doing sth", "meaning": "cấm ai đó làm việc gì" }
    ],
    "examples": [
      {
        "en": "The law strictly prohibits smoking in public buildings.",
        "vi": "Luật pháp nghiêm cấm hút thuốc trong các tòa nhà công cộng.",
        "source": "Trang 42"
      }
    ],
    "synonyms": ["forbid"],
    "antonyms": ["allow"],
    "note": "ghi chú ngữ pháp nếu có"
  }
]
Lưu ý:
- Bảo toàn đầy đủ phiên âm IPA, derivatives (der.), collocations/phrases, câu ví dụ trong sách kèm dịch tiếng Việt và số trang.
- acceptedViMeanings phải chứa các nghĩa tiếng Việt ngắn gọn có thể chấp nhận khi luyện gõ.`;

function extractJsonArrayFromAiText(rawText = '') {
  const cleaned = String(rawText)
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.words)) return parsed.words;
    if (parsed && Array.isArray(parsed.vocabulary)) return parsed.vocabulary;
  } catch {
    // Fallback: locate outermost [...] block
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start !== -1 && end > start) {
      const slice = cleaned.slice(start, end + 1);
      const parsed = JSON.parse(slice);
      if (Array.isArray(parsed)) return parsed;
    }
  }
  throw new Error('AI không trả về mảng JSON hợp lệ.');
}

/**
 * Mode 2: AI-Assisted Parser supporting both text and scanned page images
 * via Google Gemini or OpenAI APIs.
 */
export async function parseVocabWithAI({
  pages = [],
  rawText = '',
  images = [],
  provider = 'gemini',
  apiKey = '',
  model = '',
  onProgress,
}) {
  const trimmedKey = String(apiKey || '').trim();
  if (!trimmedKey) {
    throw new Error('Vui lòng nhập API Key (Gemini hoặc OpenAI) để dùng chế độ bóc tách AI.');
  }

  const allNormalized = [];

  if (images.length > 0) {
    // Vision mode (for scanned PDFs): process in small batches of 3 pages
    const batchSize = 3;
    const batches = [];
    for (let i = 0; i < images.length; i += batchSize) {
      batches.push(images.slice(i, i + batchSize));
    }

    for (let b = 0; b < batches.length; b += 1) {
      const batch = batches[b];
      const pageList = batch.map((img) => img.pageNumber).join(', ');
      const prompt = `${AI_SYSTEM_PROMPT}\n\nHãy đọc kỹ ảnh các trang sách (Trang ${pageList}) và trích xuất toàn bộ từ vựng sang JSON array.`;

      const rawItems =
        provider === 'openai'
          ? await callOpenAI({ apiKey: trimmedKey, model: model || 'gpt-4o-mini', prompt, images: batch })
          : await callGemini({ apiKey: trimmedKey, model: model || 'gemini-2.5-flash', prompt, images: batch });

      rawItems.forEach((item) => {
        const norm = normalizeWord(item, allNormalized.length, `Trang ${batch[0].pageNumber}`);
        if (norm) allNormalized.push(norm);
      });

      onProgress?.({
        doneCount: b + 1,
        totalToRead: batches.length,
        percent: Math.round(((b + 1) / batches.length) * 100),
      });
    }

    return allNormalized;
  }

  // Text mode: combine pages or rawText and chunk if very long
  const sourceText =
    pages.length > 0
      ? pages.map((p) => `--- TRANG ${p.pageNumber} ---\n${p.text}`).join('\n\n')
      : String(rawText || '').trim();

  if (!sourceText) {
    throw new Error('Không có văn bản đầu vào để gửi tới AI.');
  }

  const maxChunkChars = 9000;
  const chunks = [];
  if (sourceText.length <= maxChunkChars) {
    chunks.push(sourceText);
  } else {
    let cursor = 0;
    while (cursor < sourceText.length) {
      let splitAt = sourceText.lastIndexOf('\n', cursor + maxChunkChars);
      if (splitAt <= cursor) splitAt = cursor + maxChunkChars;
      chunks.push(sourceText.slice(cursor, splitAt));
      cursor = splitAt;
    }
  }

  for (let c = 0; c < chunks.length; c += 1) {
    const prompt = `${AI_SYSTEM_PROMPT}\n\nNội dung trích từ sách PDF:\n${chunks[c]}`;
    const rawItems =
      provider === 'openai'
        ? await callOpenAI({ apiKey: trimmedKey, model: model || 'gpt-4o-mini', prompt })
        : await callGemini({ apiKey: trimmedKey, model: model || 'gemini-2.5-flash', prompt });

    rawItems.forEach((item) => {
      const norm = normalizeWord(item, allNormalized.length);
      if (norm) allNormalized.push(norm);
    });

    onProgress?.({
      doneCount: c + 1,
      totalToRead: chunks.length,
      percent: Math.round(((c + 1) / chunks.length) * 100),
    });
  }

  return allNormalized;
}

async function callGemini({ apiKey, model, prompt, images = [] }) {
  const parts = [{ text: prompt }];
  for (const img of images) {
    parts.push({
      inlineData: {
        mimeType: img.mimeType || 'image/jpeg',
        data: img.base64,
      },
    });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.15,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const detail = errBody?.error?.message || `HTTP ${res.status}`;
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new Error(`Gemini API từ chối yêu cầu (${detail}). Hãy kiểm tra lại API Key.`);
    }
    if (res.status === 429) {
      throw new Error('Gemini API đang chạm giới hạn tốc độ (429). Hãy đợi vài giây hoặc giảm số trang.');
    }
    throw new Error(`Lỗi Gemini API: ${detail}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return extractJsonArrayFromAiText(text);
}

async function callOpenAI({ apiKey, model, prompt, images = [] }) {
  const userContent =
    images.length > 0
      ? [
          { type: 'text', text: prompt },
          ...images.map((img) => ({
            type: 'image_url',
            image_url: { url: img.dataUrl || `data:${img.mimeType};base64,${img.base64}` },
          })),
        ]
      : prompt;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.15,
      messages: [
        { role: 'system', content: 'Return ONLY a valid JSON array with no markdown wrapper.' },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const detail = errBody?.error?.message || `HTTP ${res.status}`;
    if (res.status === 401 || res.status === 403) {
      throw new Error(`OpenAI API Key không hợp lệ (${detail}).`);
    }
    if (res.status === 429) {
      throw new Error('OpenAI API chạm giới hạn quota / rate limit (429).');
    }
    throw new Error(`Lỗi OpenAI API: ${detail}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || '';
  return extractJsonArrayFromAiText(text);
}
