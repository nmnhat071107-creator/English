import { SAMPLE_DECK_META, sampleVocab } from '../data/sampleVocab';
import { buildViCandidates, normalizeWhitespace } from '../utils/textMatcher';

const STORAGE_KEYS = {
  DECKS: 'evw_decks_v1',
  ACTIVE_DECK_ID: 'evw_active_deck_v1',
  SETTINGS: 'evw_settings_v1',
  HACKERS_SYNCED_DAYS: 'evw_hackers_synced_days_v1',
};

export const DEFAULT_SETTINGS = {
  theme: 'light',
  accent: 'en-US',
  rate: 1.0,
  autoPlayAudio: false,
};

function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Parses a derivative string like "prohibition (n): sự cấm" into structured form.
 */
export function parseDerivativeEntry(entry) {
  if (!entry) return null;
  if (typeof entry === 'object' && entry.word) {
    return {
      word: normalizeWhitespace(entry.word),
      partOfSpeech: normalizeWhitespace(entry.partOfSpeech || entry.pos || ''),
      meaning: normalizeWhitespace(entry.meaning || entry.vi || ''),
    };
  }

  const raw = normalizeWhitespace(String(entry));
  if (!raw) return null;

  // Match pattern: "word (pos): meaning" or "word (pos) meaning"
  const match = raw.match(/^([A-Za-zÀ-ỹ'\-\s]+?)\s*(?:\(([^)]+)\))?\s*(?::|-|–)\s*(.+)$/);
  if (match) {
    const pos = match[2] ? formatPos(match[2]) : '';
    return {
      word: normalizeWhitespace(match[1]),
      partOfSpeech: pos,
      meaning: normalizeWhitespace(match[3]),
    };
  }

  const parenOnly = raw.match(/^([A-Za-zÀ-ỹ'\-\s]+?)\s*\(([^)]+)\)$/);
  if (parenOnly) {
    return {
      word: normalizeWhitespace(parenOnly[1]),
      partOfSpeech: formatPos(parenOnly[2]),
      meaning: '',
    };
  }

  return {
    word: raw,
    partOfSpeech: '',
    meaning: '',
  };
}

/**
 * Parses a collocation string like "prohibit A from -ing: cấm A làm gì"
 */
export function parseCollocationEntry(entry) {
  if (!entry) return null;
  if (typeof entry === 'object' && entry.phrase) {
    return {
      phrase: normalizeWhitespace(entry.phrase),
      meaning: normalizeWhitespace(entry.meaning || entry.vi || ''),
    };
  }

  const raw = normalizeWhitespace(String(entry));
  if (!raw) return null;

  const colonIdx = raw.indexOf(':');
  if (colonIdx > 0) {
    return {
      phrase: normalizeWhitespace(raw.slice(0, colonIdx)),
      meaning: normalizeWhitespace(raw.slice(colonIdx + 1)),
    };
  }

  return {
    phrase: raw,
    meaning: '',
  };
}

function formatPos(rawPos) {
  if (!rawPos) return '';
  if (Array.isArray(rawPos)) {
    return rawPos
      .map((p) => formatPos(p))
      .filter(Boolean)
      .join(', ');
  }
  const clean = normalizeWhitespace(String(rawPos)).replace(/\.+$/, '');
  if (!clean) return '';
  return `${clean}.`;
}

/**
 * Normalizes any word shape (canonical schema or Hackers TOEIC compact schema)
 * into the canonical application Word object.
 */
export function normalizeWord(raw, index = 0, sourceLabel = '') {
  if (!raw || typeof raw !== 'object') return null;

  const isCompact = 'w' in raw && !('word' in raw);
  const wordText = normalizeWhitespace(raw.word || raw.w || '');
  if (!wordText) return null;

  const meaningText = normalizeWhitespace(raw.meaning || raw.vi || '');
  const partOfSpeech = formatPos(raw.partOfSpeech || raw.pos || '');
  const phonetic = normalizeWhitespace(raw.phonetic || raw.ipa || '');

  const rawDerivatives = Array.isArray(raw.derivatives)
    ? raw.derivatives
    : Array.isArray(raw.der)
      ? raw.der
      : [];
  const derivatives = rawDerivatives.map(parseDerivativeEntry).filter(Boolean);

  const rawCollocations = Array.isArray(raw.collocations)
    ? raw.collocations
    : Array.isArray(raw.phr)
      ? raw.phr
      : [];
  const collocations = rawCollocations.map(parseCollocationEntry).filter(Boolean);

  const rawExamples = Array.isArray(raw.examples)
    ? raw.examples
    : Array.isArray(raw.ex)
      ? raw.ex
      : [];
  const examples = rawExamples
    .map((ex) => {
      if (!ex) return null;
      if (typeof ex === 'string') {
        return { en: normalizeWhitespace(ex), vi: '', source: sourceLabel || '' };
      }
      const en = normalizeWhitespace(ex.en || ex.sentence || '');
      if (!en) return null;
      return {
        en,
        vi: normalizeWhitespace(ex.vi || ex.translation || ''),
        source: normalizeWhitespace(ex.source || sourceLabel || ''),
      };
    })
    .filter(Boolean);

  const synonyms = Array.isArray(raw.synonyms)
    ? raw.synonyms.map((s) => normalizeWhitespace(String(s))).filter(Boolean)
    : Array.isArray(raw.syn)
      ? raw.syn.map((s) => normalizeWhitespace(String(s))).filter(Boolean)
      : [];

  const antonyms = Array.isArray(raw.antonyms)
    ? raw.antonyms.map((s) => normalizeWhitespace(String(s))).filter(Boolean)
    : Array.isArray(raw.ant)
      ? raw.ant.map((s) => normalizeWhitespace(String(s))).filter(Boolean)
      : [];

  const acceptedViMeanings = buildViCandidates({
    meaning: meaningText,
    acceptedViMeanings: Array.isArray(raw.acceptedViMeanings) ? raw.acceptedViMeanings : [],
  });

  const validStatuses = ['unlearned', 'learning', 'mastered'];
  const status = validStatuses.includes(raw.status) ? raw.status : 'unlearned';

  const id =
    raw.id !== undefined && raw.id !== null && !isCompact
      ? String(raw.id)
      : isCompact
        ? `word-${index + 1}-${wordText.toLowerCase().replace(/[^a-z0-9]/g, '')}`
        : createId('vocab');

  return {
    id,
    word: wordText,
    phonetic,
    partOfSpeech,
    meaning: meaningText,
    acceptedViMeanings,
    derivatives,
    collocations,
    examples,
    synonyms,
    antonyms,
    note: normalizeWhitespace(raw.note || ''),
    frequency: Number(raw.frequency || raw.f || 0) || 0,
    status,
  };
}

export function normalizeDeck(rawDeck) {
  if (!rawDeck || typeof rawDeck !== 'object') return null;

  // Detect Hackers TOEIC day format: { day, topic, core_words }
  if (Array.isArray(rawDeck.core_words)) {
    const dayNum = Number(rawDeck.day || 0);
    const padded = dayNum ? String(dayNum).padStart(2, '0') : '';
    const topic = normalizeWhitespace(rawDeck.topic || `Day ${padded}`);
    const sourceLabel = dayNum ? `Hackers TOEIC · Day ${padded}` : 'Hackers TOEIC';
    const deckId = dayNum ? `deck-hackers-day-${padded}` : createId('deck');
    const words = rawDeck.core_words
      .map((w, idx) => normalizeWord(w, idx, `${sourceLabel} · #${w.id || idx + 1}`))
      .filter(Boolean);

    return {
      id: deckId,
      name: dayNum ? `Hackers TOEIC Day ${padded}: ${topic}` : topic,
      description: `${words.length} từ vựng trọng tâm (${topic})`,
      source: sourceLabel,
      createdAt: rawDeck.createdAt || new Date().toISOString(),
      words,
    };
  }

  const rawWords = Array.isArray(rawDeck.words) ? rawDeck.words : [];
  const words = rawWords.map((w, idx) => normalizeWord(w, idx, rawDeck.source || '')).filter(Boolean);

  return {
    id: rawDeck.id ? String(rawDeck.id) : createId('deck'),
    name: normalizeWhitespace(rawDeck.name || rawDeck.title || 'Bộ từ mới'),
    description: normalizeWhitespace(rawDeck.description || ''),
    source: normalizeWhitespace(rawDeck.source || 'Tự tạo'),
    createdAt: rawDeck.createdAt || new Date().toISOString(),
    words,
  };
}

export function getInitialSeedDecks() {
  return [
    normalizeDeck({
      ...SAMPLE_DECK_META,
      words: sampleVocab,
    }),
  ].filter(Boolean);
}

export function loadDecks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DECKS);
    if (!raw) {
      const seed = getInitialSeedDecks();
      saveDecks(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seed = getInitialSeedDecks();
      saveDecks(seed);
      return seed;
    }
    return parsed.map(normalizeDeck).filter(Boolean);
  } catch (err) {
    console.warn('Failed to load decks from localStorage, falling back to sample:', err);
    return getInitialSeedDecks();
  }
}

export function saveDecks(decks) {
  try {
    localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify(decks));
    return { ok: true };
  } catch (err) {
    console.error('Failed to save decks to localStorage:', err);
    return {
      ok: false,
      error: 'Không thể lưu vào trình duyệt (có thể bộ nhớ localStorage đã đầy). Hãy sao lưu JSON!',
    };
  }
}

export function loadActiveDeckId(decks) {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_DECK_ID);
    if (saved && decks.some((d) => d.id === saved)) {
      return saved;
    }
  } catch {
    // ignore storage read error
  }
  return decks[0]?.id || null;
}

export function saveActiveDeckId(deckId) {
  try {
    if (deckId) {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_DECK_ID, deckId);
    }
  } catch {
    // ignore
  }
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

function getSyncedHackersDays() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HACKERS_SYNCED_DAYS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function markSyncedHackersDay(dayNumber) {
  try {
    const current = new Set(getSyncedHackersDays());
    current.add(dayNumber);
    localStorage.setItem(STORAGE_KEYS.HACKERS_SYNCED_DAYS, JSON.stringify(Array.from(current)));
  } catch {
    // ignore
  }
}

async function fetchJsonSafely(url) {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('text/html')) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Fetches data/manifest.json using relative paths so Git subpaths never 404.
 */
export async function fetchHackersManifest() {
  return (
    (await fetchJsonSafely('./data/manifest.json')) ||
    (await fetchJsonSafely('./public/data/manifest.json'))
  );
}

/**
 * Fetches and normalizes a specific Hackers TOEIC day file (e.g. ./data/day-01.json).
 */
export async function fetchHackersDayDeck(dayFile) {
  const safeFile = String(dayFile || '').replace(/^\/+/, '');
  const data =
    (await fetchJsonSafely(`./data/${safeFile}`)) ||
    (await fetchJsonSafely(`./public/data/${safeFile}`));
  if (!data) {
    throw new Error(`Không tìm thấy file data/${safeFile}`);
  }
  return normalizeDeck(data);
}

/**
 * Auto-syncs ready Hackers TOEIC day files on first launch (or newly generated days)
 * without overwriting user progress for decks that already exist.
 */
export async function syncReadyHackersDecks(existingDecks = []) {
  const manifest = await fetchHackersManifest();
  if (!manifest || !Array.isArray(manifest.days)) {
    return { manifest: null, addedDecks: [] };
  }

  const synced = new Set(getSyncedHackersDays());
  const existingIds = new Set(existingDecks.map((d) => d.id));
  const readyDays = manifest.days.filter((d) => d.status === 'ready' && d.file);

  const addedDecks = [];
  for (const dayInfo of readyDays) {
    const padded = String(dayInfo.day).padStart(2, '0');
    const expectedId = `deck-hackers-day-${padded}`;
    if (existingIds.has(expectedId) || synced.has(dayInfo.day)) {
      continue;
    }

    try {
      const deck = await fetchHackersDayDeck(dayInfo.file);
      if (deck && deck.words.length > 0) {
        if (dayInfo.title) {
          deck.description = `${dayInfo.title} · ${deck.words.length} từ (${dayInfo.topic})`;
        }
        addedDecks.push(deck);
        markSyncedHackersDay(dayInfo.day);
      }
    } catch (err) {
      console.warn(`Could not load Hackers day ${dayInfo.day}:`, err);
    }
  }

  return { manifest, addedDecks };
}

/**
 * Triggers browser download of JSON backup.
 */
function triggerDownload(filename, jsonObject) {
  const blob = new Blob([JSON.stringify(jsonObject, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAllDecksToJson(decks) {
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(`lexibook-vocab-backup-${dateTag}.json`, {
    app: 'LexiBook PDF',
    version: 1,
    exportedAt: new Date().toISOString(),
    decks,
  });
}

export function exportSingleDeckToJson(deck) {
  if (!deck) return;
  const slug = (deck.name || 'deck')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/(^-|-$)/g, '');
  triggerDownload(`${slug || 'vocab-deck'}.json`, deck);
}

/**
 * Parses imported JSON or JSONL file content into an array of normalized Deck objects.
 * Supports:
 * 1. Multi-deck backup: { decks: [...] }
 * 2. Single canonical deck: { name, words: [...] }
 * 3. Hackers TOEIC Day JSON: { day, topic, core_words: [...] }
 * 4. Raw array of word objects: [...]
 * 5. JSONL (one word object per line, e.g. sample_day01_02.jsonl)
 */
export function parseImportedVocabText(rawText, fallbackName = 'Bộ từ nhập từ JSON') {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) {
    throw new Error('File JSON rỗng, không có dữ liệu để nhập.');
  }

  let parsed = null;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    // Try JSON Lines (.jsonl)
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const items = [];
    for (const line of lines) {
      try {
        items.push(JSON.parse(line));
      } catch {
        throw new Error('Định dạng file không phải JSON hoặc JSONL hợp lệ.');
      }
    }

    // Group JSONL items by day/topic if present
    const hasDayField = items.some((it) => it.day !== undefined);
    if (hasDayField) {
      const grouped = new Map();
      for (const item of items) {
        const key = item.day ? `Day ${String(item.day).padStart(2, '0')} - ${item.topic || ''}` : fallbackName;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(item);
      }
      return Array.from(grouped.entries())
        .map(([name, list]) =>
          normalizeDeck({
            name: name.replace(/\s*-\s*$/, ''),
            source: 'Import JSONL',
            words: list,
          })
        )
        .filter((d) => d && d.words.length > 0);
    }

    const singleDeck = normalizeDeck({
      name: fallbackName,
      source: 'Import JSONL',
      words: items,
    });
    return singleDeck && singleDeck.words.length > 0 ? [singleDeck] : [];
  }

  if (Array.isArray(parsed)) {
    // Array of decks or array of words
    if (parsed.length > 0 && (Array.isArray(parsed[0]?.words) || Array.isArray(parsed[0]?.core_words))) {
      return parsed.map(normalizeDeck).filter((d) => d && d.words.length > 0);
    }
    const deck = normalizeDeck({ name: fallbackName, source: 'Import JSON', words: parsed });
    return deck && deck.words.length > 0 ? [deck] : [];
  }

  if (parsed && Array.isArray(parsed.decks)) {
    return parsed.decks.map(normalizeDeck).filter((d) => d && d.words.length > 0);
  }

  if (parsed && (Array.isArray(parsed.words) || Array.isArray(parsed.core_words))) {
    const deck = normalizeDeck(parsed);
    return deck && deck.words.length > 0 ? [deck] : [];
  }

  throw new Error('Không tìm thấy danh sách từ vựng (`words` hoặc `core_words`) trong file.');
}
