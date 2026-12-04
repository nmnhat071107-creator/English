import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FileText,
  FileUp,
  Key,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  extractPdfTextRange,
  inspectPdfFile,
  renderPdfPagesToImages,
} from '../../services/pdfReaderService';
import {
  parseVocabOffline,
  parseVocabWithAI,
} from '../../services/vocabParserService';
import {
  fetchHackersDayDeck,
  fetchHackersManifest,
} from '../../services/storageService';
import ParsedWordEditor from './ParsedWordEditor';

const SAMPLE_PASTE_TEXT = `1. prohibit (v.) /prəˈhɪb.ɪt/ cấm, ngăn cấm (theo luật hoặc quy định)
Der: prohibition (n): sự ngăn cấm, lệnh cấm; prohibitive (adj): mang tính cấm đoán
Collocations: prohibit sb from doing sth: cấm ai đó làm việc gì; strictly prohibit: nghiêm cấm
Ex: The law strictly prohibits smoking in public buildings. -> Luật pháp nghiêm cấm hút thuốc trong các tòa nhà công cộng.

2. comply (v.) /kəmˈplaɪ/ tuân thủ, tuân theo
Der: compliance (n): sự tuân thủ; compliant (adj): tuân thủ
Collocations: comply with regulations: tuân thủ quy định
Ex: All employees must comply with safety rules. -> Mọi nhân viên phải tuân thủ quy tắc an toàn.`;

export default function PdfUploader({
  decks,
  onSaveDeck,
  onImportHackersDeck,
  onSwitchToPractice,
}) {
  const fileInputRef = useRef(null);

  const [sourceTab, setSourceTab] = useState('pdf'); // 'pdf' | 'paste' | 'hackers'
  const [selectedFile, setSelectedFile] = useState(null);
  const [pdfMeta, setPdfMeta] = useState(null);
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(5);

  const [parserMode, setParserMode] = useState('offline'); // 'offline' | 'ai'
  const [aiProvider, setAiProvider] = useState('gemini'); // 'gemini' | 'openai'
  const [aiModel, setAiModel] = useState('gemini-2.5-flash');
  const [apiKey, setApiKey] = useState(() => {
    try {
      return sessionStorage.getItem('evw_ai_key') || '';
    } catch {
      return '';
    }
  });

  const [rawPasteText, setRawPasteText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressInfo, setProgressInfo] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [scannedWarning, setScannedWarning] = useState(null);
  const [extractedPreviewText, setExtractedPreviewText] = useState('');
  const [showRawText, setShowRawText] = useState(false);

  const [parsedWords, setParsedWords] = useState(null);
  const [suggestedDeckName, setSuggestedDeckName] = useState('');

  // Hackers TOEIC Manifest
  const [manifest, setManifest] = useState(null);
  const [loadingDay, setLoadingDay] = useState(null);

  useEffect(() => {
    fetchHackersManifest().then((m) => {
      if (m) setManifest(m);
    });
  }, []);

  const handleApiKeyChange = (val) => {
    setApiKey(val);
    try {
      if (val) {
        sessionStorage.setItem('evw_ai_key', val);
      } else {
        sessionStorage.removeItem('evw_ai_key');
      }
    } catch {
      // ignore sessionStorage errors
    }
  };

  const handleProviderChange = (provider) => {
    setAiProvider(provider);
    setAiModel(provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash');
  };

  const handlePdfSelected = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrorMsg('Vui lòng chọn file có định dạng .pdf.');
      return;
    }

    setErrorMsg('');
    setScannedWarning(null);
    setExtractedPreviewText('');
    setParsedWords(null);
    setSelectedFile(file);
    setIsProcessing(true);
    setProgressInfo({ label: 'Đang kiểm tra thông tin file PDF...', percent: 25 });

    try {
      const meta = await inspectPdfFile(file);
      setPdfMeta(meta);
      setStartPage(1);
      setEndPage(Math.min(meta.numPages, 10));
      setSuggestedDeckName(
        meta.title || file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ')
      );
    } catch (err) {
      setErrorMsg(err.message || 'Không thể mở file PDF.');
      setSelectedFile(null);
      setPdfMeta(null);
    } finally {
      setIsProcessing(false);
      setProgressInfo(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handlePdfSelected(file);
    }
  };

  const runPdfExtraction = async ({ forceVisionOcr = false } = {}) => {
    if (!selectedFile || !pdfMeta) return;
    const safeStart = Math.max(1, Math.min(Number(startPage) || 1, pdfMeta.numPages));
    const safeEnd = Math.max(safeStart, Math.min(Number(endPage) || safeStart, pdfMeta.numPages));

    setErrorMsg('');
    setScannedWarning(null);
    setIsProcessing(true);

    try {
      if (forceVisionOcr) {
        if (!apiKey.trim()) {
          setParserMode('ai');
          throw new Error('Vui lòng nhập API Key (Gemini hoặc OpenAI) để quét ảnh scan bằng AI Vision.');
        }

        setProgressInfo({ label: 'Đang kết xuất ảnh trang PDF để AI OCR...', percent: 15 });
        const rendered = await renderPdfPagesToImages(selectedFile, {
          startPage: safeStart,
          endPage: safeEnd,
          maxPages: 8,
          onProgress: (p) =>
            setProgressInfo({
              label: `Đang chuyển trang ${p.currentPage} thành ảnh (${p.doneCount}/${p.totalToRead})...`,
              percent: Math.round(p.percent * 0.4),
            }),
        });

        setProgressInfo({ label: 'Đang gửi ảnh trang sách sang AI để bóc tách từ vựng...', percent: 50 });
        const words = await parseVocabWithAI({
          images: rendered.images,
          provider: aiProvider,
          apiKey,
          model: aiModel,
          onProgress: (p) =>
            setProgressInfo({
              label: `AI đang đọc lô trang ${p.doneCount}/${p.totalToRead}...`,
              percent: 45 + Math.round(p.percent * 0.55),
            }),
        });

        if (words.length === 0) {
          throw new Error('AI không tìm thấy từ vựng nào trong khoảng trang vừa chọn.');
        }

        const baseTitle = selectedFile.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
        setSuggestedDeckName(`${baseTitle} (Trang ${rendered.renderedRange[0]}-${rendered.renderedRange[1]})`);
        setParsedWords(words);
        if (rendered.wasCapped) {
          setErrorMsg(
            `Để đảm bảo tốc độ và tránh quá tải trình duyệt, chế độ AI Vision vừa quét trước 8 trang đầu (${rendered.renderedRange[0]}–${rendered.renderedRange[1]}).`
          );
        }
        return;
      }

      // Standard PDF text layer extraction
      setProgressInfo({ label: 'Đang đọc văn bản từ file PDF...', percent: 10 });
      const result = await extractPdfTextRange(selectedFile, {
        startPage: safeStart,
        endPage: safeEnd,
        onProgress: (p) =>
          setProgressInfo({
            label: `Đang đọc trang ${p.currentPage} (${p.doneCount}/${p.totalToRead})...`,
            percent: Math.round(p.percent * 0.65),
          }),
      });

      setExtractedPreviewText(result.fullText);

      if (result.isLikelyScanned) {
        setScannedWarning({
          startPage: result.startPage,
          endPage: result.endPage,
          avgCharsPerPage: result.avgCharsPerPage,
        });
        if (parserMode === 'ai' && apiKey.trim()) {
          // Inform user and let them click Vision OCR or run directly
          setErrorMsg(
            'PDF này là sách ảnh scan (không có lớp chữ nhúng). Hãy bấm nút "Quét ảnh bằng AI Vision" bên dưới để OCR trực tiếp.'
          );
        }
        return;
      }

      setProgressInfo({
        label:
          parserMode === 'ai'
            ? 'Đang phân tích văn bản bằng AI...'
            : 'Đang bóc tách từ vựng bằng bộ phân tích Offline...',
        percent: 80,
      });

      const words =
        parserMode === 'ai'
          ? await parseVocabWithAI({
              pages: result.pages,
              provider: aiProvider,
              apiKey,
              model: aiModel,
            })
          : parseVocabOffline(result.pages);

      if (words.length === 0) {
        setErrorMsg(
          'Không tự động nhận diện được từ vựng theo mẫu chuẩn. Bạn có thể xem văn bản đã trích, thử chế độ AI-Assisted hoặc thêm từ thủ công.'
        );
        setShowRawText(true);
        return;
      }

      const baseTitle = selectedFile.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
      setSuggestedDeckName(`${baseTitle} (Trang ${result.startPage}-${result.endPage})`);
      setParsedWords(words);
    } catch (err) {
      setErrorMsg(err.message || 'Đã xảy ra lỗi khi bóc tách PDF.');
    } finally {
      setIsProcessing(false);
      setProgressInfo(null);
    }
  };

  const runPasteExtraction = async () => {
    const clean = rawPasteText.trim();
    if (!clean) {
      setErrorMsg('Hãy dán đoạn văn bản từ sách vào ô bên trên trước.');
      return;
    }

    setErrorMsg('');
    setIsProcessing(true);
    setProgressInfo({ label: 'Đang phân tích văn bản...', percent: 50 });

    try {
      const words =
        parserMode === 'ai'
          ? await parseVocabWithAI({
              rawText: clean,
              provider: aiProvider,
              apiKey,
              model: aiModel,
            })
          : parseVocabOffline(clean);

      if (words.length === 0) {
        setErrorMsg(
          'Chưa nhận diện được mục từ vựng nào. Hãy kiểm tra định dạng dòng đầu từ (VD: "1. prohibit (v.) /.../ cấm") hoặc chuyển sang AI Parser.'
        );
        return;
      }

      setSuggestedDeckName('Bộ từ trích từ văn bản');
      setParsedWords(words);
    } catch (err) {
      setErrorMsg(err.message || 'Lỗi khi phân tích văn bản.');
    } finally {
      setIsProcessing(false);
      setProgressInfo(null);
    }
  };

  const handleLoadHackersDay = async (dayItem) => {
    setLoadingDay(dayItem.day);
    setErrorMsg('');
    try {
      const deck = await fetchHackersDayDeck(dayItem.file);
      if (dayItem.title) {
        deck.description = `${dayItem.title} · ${deck.words.length} từ (${dayItem.topic})`;
      }
      onImportHackersDeck(deck);
    } catch (err) {
      setErrorMsg(err.message || `Không thể tải ${dayItem.file}`);
    } finally {
      setLoadingDay(null);
    }
  };

  if (parsedWords) {
    return (
      <ParsedWordEditor
        initialWords={parsedWords}
        suggestedDeckName={suggestedDeckName}
        existingDecks={decks}
        onCancel={() => setParsedWords(null)}
        onSave={(payload) => {
          onSaveDeck(payload);
          setParsedWords(null);
          onSwitchToPractice();
        }}
      />
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-8">
      {/* Intro Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              Nhập sách PDF & Bóc tách Từ vựng
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Tải lên file PDF sách TOEIC/IELTS/Destination, chọn khoảng trang cần đọc, bóc tách
              đầy đủ nghĩa, <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">der.</code>, cụm từ và câu ví dụ.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSuggestedDeckName('Bộ từ tự tạo');
              setParsedWords([
                {
                  id: `vocab-${Date.now()}`,
                  word: '',
                  phonetic: '',
                  partOfSpeech: 'v.',
                  meaning: '',
                  acceptedViMeanings: [],
                  derivatives: [],
                  collocations: [],
                  examples: [],
                  synonyms: [],
                  antonyms: [],
                  note: '',
                  status: 'unlearned',
                },
              ]);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 px-3.5 py-2 text-xs sm:text-sm font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
          >
            <BookOpen className="h-4 w-4" />
            Soạn bộ từ thủ công
          </button>
        </div>

        {/* Source Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          {[
            { id: 'pdf', label: 'Tải lên file PDF', icon: FileUp },
            { id: 'paste', label: 'Dán văn bản sách', icon: FileText },
            { id: 'hackers', label: 'Kho Hackers TOEIC (JSON Pack)', icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = sourceTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSourceTab(tab.id);
                  setErrorMsg('');
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Parser Engine Selector (shown for PDF & Paste) */}
        {sourceTab !== 'hackers' && (
          <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Chế độ bóc tách từ vựng
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Chọn Offline nếu PDF có bố cục rõ ràng, hoặc AI Parser cho bố cục phức tạp / sách ảnh scan.
                </p>
              </div>

              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setParserMode('offline')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    parserMode === 'offline'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Offline Regex Parser
                </button>
                <button
                  type="button"
                  onClick={() => setParserMode('ai')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    parserMode === 'ai'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI-Assisted Parser
                </button>
              </div>
            </div>

            {parserMode === 'ai' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nhà cung cấp AI
                  </label>
                  <select
                    value={aiProvider}
                    onChange={(e) => handleProviderChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm"
                  >
                    <option value="gemini">Google Gemini (Hỗ trợ Text & OCR ảnh)</option>
                    <option value="openai">OpenAI (GPT-4o / GPT-4o-mini)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Model
                  </label>
                  <input
                    type="text"
                    value={aiModel}
                    onChange={(e) => setAiModel(e.target.value)}
                    placeholder={aiProvider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash'}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    <Key className="h-3.5 w-3.5" />
                    API Key (chỉ lưu tạm trong phiên)
                  </label>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => handleApiKeyChange(e.target.value)}
                    placeholder={aiProvider === 'openai' ? 'sk-...' : 'AIza...'}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-mono"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: PDF UPLOAD */}
        {sourceTab === 'pdf' && (
          <div className="mt-5 space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                  : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 mb-3">
                <Upload className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Kéo thả file PDF sách từ vựng vào đây, hoặc bấm để chọn file
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Xử lý hoàn toàn trên trình duyệt bằng <code className="font-mono">pdfjs-dist</code>
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePdfSelected(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {selectedFile && pdfMeta && (
              <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-8 w-8 shrink-0 text-indigo-600 dark:text-indigo-400" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {selectedFile.name}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        Tổng số trang: <strong>{pdfMeta.numPages}</strong> · Dung lượng:{' '}
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <span>Từ trang</span>
                      <input
                        type="number"
                        min={1}
                        max={pdfMeta.numPages}
                        value={startPage}
                        onChange={(e) => setStartPage(Number(e.target.value))}
                        className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm font-mono"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <span>Đến trang</span>
                      <input
                        type="number"
                        min={1}
                        max={pdfMeta.numPages}
                        value={endPage}
                        onChange={(e) => setEndPage(Number(e.target.value))}
                        className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm font-mono"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => runPdfExtraction({ forceVisionOcr: false })}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 shadow-sm"
                    >
                      {isProcessing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      Trích xuất & Bóc tách
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PASTE RAW TEXT */}
        {sourceTab === 'paste' && (
          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Dán nội dung từ sách / ghi chú từ vựng
              </label>
              <button
                type="button"
                onClick={() => setRawPasteText(SAMPLE_PASTE_TEXT)}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Chèn đoạn mẫu (prohibit, comply) để thử ngay
              </button>
            </div>
            <textarea
              rows={8}
              value={rawPasteText}
              onChange={(e) => setRawPasteText(e.target.value)}
              placeholder="Ví dụ:&#10;1. prohibit (v.) /prəˈhɪb.ɪt/ cấm, ngăn cấm&#10;Der: prohibition (n): sự ngăn cấm&#10;Collocations: strictly prohibit: nghiêm cấm&#10;Ex: The law strictly prohibits smoking in public buildings."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-sm font-mono leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isProcessing}
                onClick={runPasteExtraction}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Phân tích văn bản
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: HACKERS TOEIC PACK */}
        {sourceTab === 'hackers' && (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/25 p-4 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
              <p className="font-semibold">
                Bộ dữ liệu Hackers TOEIC Vocabulary (30 Days)
              </p>
              <p className="mt-1 leading-relaxed">
                Day 01 & Day 02 (80 từ vựng trọng tâm, bao gồm từ <code className="font-mono font-semibold">prohibit</code>) đã được trích xuất sẵn và nạp tự động.
                Với các Day 03–30 từ file PDF ảnh scan, bạn có thể chạy script{' '}
                <code className="font-mono bg-white/70 dark:bg-slate-900 px-1.5 py-0.5 rounded">
                  scripts/pdf_to_compact_data.py
                </code>{' '}
                rồi đặt file vào <code className="font-mono">public/data/</code> hoặc bấm{' '}
                <strong>Nhập JSON</strong> ở Sidebar.
              </p>
            </div>

            {manifest?.days ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto custom-scrollbar pr-1">
                {manifest.days.map((d) => {
                  const isReady = d.status === 'ready';
                  const alreadyInDecks = decks.some(
                    (deck) => deck.id === `deck-hackers-day-${String(d.day).padStart(2, '0')}`
                  );
                  return (
                    <div
                      key={d.day}
                      className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                        isReady
                          ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                          : 'border-slate-200/60 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 opacity-75'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                            DAY {String(d.day).padStart(2, '0')}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isReady
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {isReady ? 'Sẵn sàng' : `Trang ${d.start_page}-${d.end_page}`}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                          {d.topic}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{d.title}</div>
                      </div>

                      {isReady ? (
                        <button
                          type="button"
                          disabled={loadingDay === d.day}
                          onClick={() => handleLoadHackersDay(d)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/70"
                        >
                          {loadingDay === d.day ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : alreadyInDecks ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          {alreadyInDecks ? 'Nạp lại từ JSON' : 'Nạp vào Bộ từ'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleLoadHackersDay(d)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Thử tải {d.file}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Không tìm thấy manifest bộ Hackers TOEIC.</p>
            )}
          </div>
        )}

        {/* Progress Bar */}
        {isProcessing && progressInfo && (
          <div className="mt-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-indigo-800 dark:text-indigo-200 mb-1.5">
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {progressInfo.label}
              </span>
              <span>{progressInfo.percent}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-200/70 dark:bg-indigo-900">
              <div
                className="h-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${progressInfo.percent}%` }}
              />
            </div>
          </div>
        )}

        {/* Scanned PDF Friendly Warning + Vision OCR Option */}
        {scannedWarning && (
          <div className="mt-4 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div className="space-y-1 text-xs sm:text-sm text-amber-900 dark:text-amber-100">
                <p className="font-bold">
                  Phát hiện PDF dạng ảnh scan (Trang {scannedWarning.startPage}–{scannedWarning.endPage} hầu như không có lớp chữ nhúng)
                </p>
                <p className="leading-relaxed">
                  Các file sách scan như <em>Hackers TOEIC VOCA _FULL.pdf</em> không chứa văn bản thuần để Regex Offline đọc trực tiếp. Bạn có 2 cách xử lý nhanh:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Cách 1 (Ngay trên Web):</strong> Chuyển sang <strong>AI-Assisted Parser</strong>, nhập Gemini / OpenAI API Key rồi bấm nút <strong>Quét ảnh bằng AI Vision</strong> bên dưới (tối đa 8 trang/lượt).
                  </li>
                  <li>
                    <strong>Cách 2 (Batch cả sách):</strong> Chạy script{' '}
                    <code className="font-mono bg-amber-100 dark:bg-amber-900/70 px-1 rounded">
                      scripts/pdf_to_compact_data.py
                    </code>{' '}
                    rồi nhập file <code className="font-mono">.json</code> bằng nút <strong>Nhập JSON</strong> ở thanh bên.
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pl-8">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => {
                  setParserMode('ai');
                  runPdfExtraction({ forceVisionOcr: true });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                Quét trang {scannedWarning.startPage}–{scannedWarning.endPage} bằng AI Vision
              </button>
            </div>
          </div>
        )}

        {/* Friendly Error Message */}
        {errorMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {/* Optional Raw Extracted Text Toggle */}
        {extractedPreviewText && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowRawText((v) => !v)}
              className="text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400"
            >
              {showRawText ? '▼ Ẩn văn bản thô trích từ PDF' : '▶ Xem văn bản thô trích từ PDF'}
            </button>
            {showRawText && (
              <pre className="mt-2 max-h-60 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap custom-scrollbar">
                {extractedPreviewText}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
