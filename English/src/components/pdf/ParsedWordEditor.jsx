import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { buildViCandidates, normalizeWhitespace } from '../../utils/textMatcher';

function createEmptyWord() {
  return {
    id: `vocab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    word: '',
    phonetic: '',
    partOfSpeech: 'n.',
    meaning: '',
    acceptedViMeanings: [],
    derivatives: [],
    collocations: [],
    examples: [],
    synonyms: [],
    antonyms: [],
    note: '',
    status: 'unlearned',
  };
}

export default function ParsedWordEditor({
  initialWords = [],
  suggestedDeckName = 'Bộ từ mới từ PDF',
  existingDecks = [],
  onCancel,
  onSave,
}) {
  const [words, setWords] = useState(() =>
    initialWords.length > 0 ? initialWords : [createEmptyWord()]
  );
  const [saveMode, setSaveMode] = useState('new'); // 'new' | 'merge'
  const [deckName, setDeckName] = useState(suggestedDeckName || 'Bộ từ mới từ PDF');
  const [deckDesc, setDeckDesc] = useState('');
  const [targetDeckId, setTargetDeckId] = useState(existingDecks[0]?.id || '');
  const [expandedId, setExpandedId] = useState(words[0]?.id || null);
  const [errorMsg, setErrorMsg] = useState('');

  const updateWordField = (index, field, value) => {
    setWords((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const removeWord = (index) => {
    setWords((prev) => prev.filter((_, idx) => idx !== index));
  };

  const addDerivative = (index) => {
    setWords((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? {
              ...item,
              derivatives: [...(item.derivatives || []), { word: '', partOfSpeech: 'n.', meaning: '' }],
            }
          : item
      )
    );
  };

  const updateDerivative = (wordIdx, derIdx, field, value) => {
    setWords((prev) =>
      prev.map((item, idx) => {
        if (idx !== wordIdx) return item;
        const nextDer = (item.derivatives || []).map((d, di) =>
          di === derIdx ? { ...d, [field]: value } : d
        );
        return { ...item, derivatives: nextDer };
      })
    );
  };

  const removeDerivative = (wordIdx, derIdx) => {
    setWords((prev) =>
      prev.map((item, idx) =>
        idx === wordIdx
          ? { ...item, derivatives: (item.derivatives || []).filter((_, di) => di !== derIdx) }
          : item
      )
    );
  };

  const addCollocation = (index) => {
    setWords((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, collocations: [...(item.collocations || []), { phrase: '', meaning: '' }] }
          : item
      )
    );
  };

  const updateCollocation = (wordIdx, colIdx, field, value) => {
    setWords((prev) =>
      prev.map((item, idx) => {
        if (idx !== wordIdx) return item;
        const nextCols = (item.collocations || []).map((c, ci) =>
          ci === colIdx ? { ...c, [field]: value } : c
        );
        return { ...item, collocations: nextCols };
      })
    );
  };

  const removeCollocation = (wordIdx, colIdx) => {
    setWords((prev) =>
      prev.map((item, idx) =>
        idx === wordIdx
          ? { ...item, collocations: (item.collocations || []).filter((_, ci) => ci !== colIdx) }
          : item
      )
    );
  };

  const addExample = (index) => {
    setWords((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, examples: [...(item.examples || []), { en: '', vi: '', source: '' }] }
          : item
      )
    );
  };

  const updateExample = (wordIdx, exIdx, field, value) => {
    setWords((prev) =>
      prev.map((item, idx) => {
        if (idx !== wordIdx) return item;
        const nextEx = (item.examples || []).map((ex, ei) =>
          ei === exIdx ? { ...ex, [field]: value } : ex
        );
        return { ...item, examples: nextEx };
      })
    );
  };

  const removeExample = (wordIdx, exIdx) => {
    setWords((prev) =>
      prev.map((item, idx) =>
        idx === wordIdx
          ? { ...item, examples: (item.examples || []).filter((_, ei) => ei !== exIdx) }
          : item
      )
    );
  };

  const handleSave = () => {
    const cleanedWords = words
      .map((w) => {
        const cleanWord = normalizeWhitespace(w.word);
        if (!cleanWord) return null;
        const cleanMeaning = normalizeWhitespace(w.meaning);
        const rawAccepted = Array.isArray(w.acceptedViMeanings)
          ? w.acceptedViMeanings
          : String(w.acceptedViMeanings || '').split(',');
        return {
          ...w,
          word: cleanWord,
          phonetic: normalizeWhitespace(w.phonetic),
          partOfSpeech: normalizeWhitespace(w.partOfSpeech),
          meaning: cleanMeaning,
          acceptedViMeanings: buildViCandidates({
            meaning: cleanMeaning,
            acceptedViMeanings: rawAccepted,
          }),
          derivatives: (w.derivatives || []).filter((d) => normalizeWhitespace(d.word)),
          collocations: (w.collocations || []).filter((c) => normalizeWhitespace(c.phrase)),
          examples: (w.examples || []).filter((ex) => normalizeWhitespace(ex.en)),
          note: normalizeWhitespace(w.note),
        };
      })
      .filter(Boolean);

    if (cleanedWords.length === 0) {
      setErrorMsg('Cần ít nhất 1 từ vựng có nội dung tiếng Anh hợp lệ để lưu.');
      return;
    }

    if (saveMode === 'new' && !deckName.trim()) {
      setErrorMsg('Vui lòng nhập tên cho bộ từ mới.');
      return;
    }

    onSave({
      mode: saveMode,
      deckName: deckName.trim(),
      deckDescription: deckDesc.trim(),
      targetDeckId,
      words: cleanedWords,
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-10">
      {/* Sticky Summary & Save Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-soft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại
            </button>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Xem trước & Chỉnh sửa ({words.length} từ)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kiểm tra hoặc bổ sung nhanh nghĩa, der., cụm từ và ví dụ sách trước khi lưu.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const fresh = createEmptyWord();
                setWords((prev) => [fresh, ...prev]);
                setExpandedId(fresh.id);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Thêm từ
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm"
            >
              <Save className="h-4 w-4" />
              Lưu vào Bộ từ (Deck)
            </button>
          </div>
        </div>

        {/* Target Deck Options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Nơi lưu bộ từ
            </label>
            <select
              value={saveMode}
              onChange={(e) => setSaveMode(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-medium"
            >
              <option value="new">Tạo bộ từ mới (Deck mới)</option>
              {existingDecks.length > 0 && <option value="merge">Gộp vào bộ từ hiện có</option>}
            </select>
          </div>

          {saveMode === 'new' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Tên bộ từ mới
                </label>
                <input
                  type="text"
                  value={deckName}
                  onChange={(e) => setDeckName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm"
                  placeholder="VD: Destination B2 - Unit 4"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Mô tả ngắn (tùy chọn)
                </label>
                <input
                  type="text"
                  value={deckDesc}
                  onChange={(e) => setDeckDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm"
                  placeholder="VD: Trang 40-52"
                />
              </div>
            </>
          ) : (
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Chọn bộ từ đích
              </label>
              <select
                value={targetDeckId}
                onChange={(e) => setTargetDeckId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm"
              >
                {existingDecks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.words.length} từ hiện có)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
            {errorMsg}
          </p>
        )}
      </div>

      {/* Word Cards */}
      <div className="space-y-3">
        {words.map((item, idx) => {
          const isExpanded = expandedId === item.id;
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm"
            >
              {/* Basic Quick Edit Row */}
              <div className="p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                    Từ vựng #{idx + 1}
                  </label>
                  <input
                    type="text"
                    value={item.word}
                    onChange={(e) => updateWordField(idx, 'word', e.target.value)}
                    placeholder="prohibit"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-sm font-bold"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                    Phiên âm IPA
                  </label>
                  <input
                    type="text"
                    value={item.phonetic}
                    onChange={(e) => updateWordField(idx, 'phonetic', e.target.value)}
                    placeholder="/prəˈhɪb.ɪt/"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                    Loại từ
                  </label>
                  <input
                    type="text"
                    value={item.partOfSpeech}
                    onChange={(e) => updateWordField(idx, 'partOfSpeech', e.target.value)}
                    placeholder="v."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                    Nghĩa tiếng Việt
                  </label>
                  <input
                    type="text"
                    value={item.meaning}
                    onChange={(e) => updateWordField(idx, 'meaning', e.target.value)}
                    placeholder="cấm, ngăn cấm"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-sm"
                  />
                </div>

                <div className="md:col-span-2 flex items-end justify-end gap-1.5 pt-3 md:pt-0">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    Chi tiết
                  </button>
                  <button
                    type="button"
                    onClick={() => removeWord(idx)}
                    title="Xóa từ này"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Expanded Details: acceptedViMeanings, derivatives, collocations, examples, note */}
              {isExpanded && (
                <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Các nghĩa chấp nhận khi Luyện gõ (phân cách bằng dấu phẩy)
                    </label>
                    <input
                      type="text"
                      value={
                        Array.isArray(item.acceptedViMeanings)
                          ? item.acceptedViMeanings.join(', ')
                          : item.acceptedViMeanings || ''
                      }
                      onChange={(e) =>
                        updateWordField(
                          idx,
                          'acceptedViMeanings',
                          e.target.value.split(',').map((s) => s.trim())
                        )
                      }
                      placeholder="cấm, ngăn cấm, cấm đoán"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                    />
                  </div>

                  {/* Derivatives */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-violet-700 dark:text-violet-400">
                        Từ phái sinh (Derivatives / der.)
                      </span>
                      <button
                        type="button"
                        onClick={() => addDerivative(idx)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" /> Thêm der.
                      </button>
                    </div>
                    {(item.derivatives || []).map((der, dIdx) => (
                      <div key={dIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={der.word}
                          onChange={(e) => updateDerivative(idx, dIdx, 'word', e.target.value)}
                          placeholder="prohibition"
                          className="sm:col-span-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={der.partOfSpeech}
                          onChange={(e) => updateDerivative(idx, dIdx, 'partOfSpeech', e.target.value)}
                          placeholder="n."
                          className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={der.meaning}
                          onChange={(e) => updateDerivative(idx, dIdx, 'meaning', e.target.value)}
                          placeholder="sự ngăn cấm"
                          className="sm:col-span-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => removeDerivative(idx, dIdx)}
                          className="sm:col-span-1 justify-self-end p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Collocations */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-sky-700 dark:text-sky-400">
                        Cụm từ đi kèm (Collocations / Phrases)
                      </span>
                      <button
                        type="button"
                        onClick={() => addCollocation(idx)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" /> Thêm cụm từ
                      </button>
                    </div>
                    {(item.collocations || []).map((col, cIdx) => (
                      <div key={cIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={col.phrase}
                          onChange={(e) => updateCollocation(idx, cIdx, 'phrase', e.target.value)}
                          placeholder="prohibit sb from doing sth"
                          className="sm:col-span-6 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={col.meaning}
                          onChange={(e) => updateCollocation(idx, cIdx, 'meaning', e.target.value)}
                          placeholder="cấm ai đó làm việc gì"
                          className="sm:col-span-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => removeCollocation(idx, cIdx)}
                          className="sm:col-span-1 justify-self-end p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Examples */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400">
                        Ví dụ trong sách
                      </span>
                      <button
                        type="button"
                        onClick={() => addExample(idx)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" /> Thêm ví dụ
                      </button>
                    </div>
                    {(item.examples || []).map((ex, eIdx) => (
                      <div key={eIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={ex.en}
                          onChange={(e) => updateExample(idx, eIdx, 'en', e.target.value)}
                          placeholder="Câu ví dụ tiếng Anh..."
                          className="sm:col-span-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={ex.vi}
                          onChange={(e) => updateExample(idx, eIdx, 'vi', e.target.value)}
                          placeholder="Dịch tiếng Việt..."
                          className="sm:col-span-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={ex.source || ''}
                          onChange={(e) => updateExample(idx, eIdx, 'source', e.target.value)}
                          placeholder="Trang 42"
                          className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => removeExample(idx, eIdx)}
                          className="sm:col-span-1 justify-self-end p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Note */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Ghi chú học thuật (tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={item.note || ''}
                      onChange={(e) => updateWordField(idx, 'note', e.target.value)}
                      placeholder="VD: Phân biệt với forbid..."
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
