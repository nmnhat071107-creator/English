/**
 * Text-to-Speech Service wrapping Web Speech API (window.speechSynthesis).
 * Supports en-US (US) and en-GB (UK) voice selection, variable playback speed,
 * safe cancellation without false error callbacks, and browser capability checks.
 */

class TtsService {
  constructor() {
    this.activeUtterance = null;
    this.voices = [];
    this.isCancelling = false;
    this.listeners = new Set();

    if (this.isSupported()) {
      this.refreshVoices();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', () => {
          this.refreshVoices();
        });
      } else {
        window.speechSynthesis.onvoiceschanged = () => {
          this.refreshVoices();
        };
      }
    }
  }

  isSupported() {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance !== 'undefined'
    );
  }

  refreshVoices() {
    if (!this.isSupported()) return [];
    const loaded = window.speechSynthesis.getVoices() || [];
    this.voices = loaded;
    this.listeners.forEach((cb) => cb(loaded));
    return loaded;
  }

  onVoicesChange(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  getEnglishVoices() {
    if (this.voices.length === 0) {
      this.refreshVoices();
    }
    return this.voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
  }

  /**
   * Picks the most natural matching voice for 'en-US' or 'en-GB'.
   */
  pickVoice(accent = 'en-US') {
    const voices = this.voices.length > 0 ? this.voices : this.refreshVoices();
    if (!voices || voices.length === 0) return null;

    const target = accent.toLowerCase();
    const targetDash = target.replace('_', '-');
    const exactMatches = voices.filter(
      (v) => v.lang && v.lang.toLowerCase().replace('_', '-') === targetDash
    );

    const preferredNames =
      targetDash === 'en-gb'
        ? ['google uk english', 'daniel', 'libby', 'ryan', 'sonia', 'hazel', 'george', 'serena']
        : ['google us english', 'aria', 'jenny', 'guy', 'samantha', 'alex', 'zira', 'david'];

    for (const hint of preferredNames) {
      const hit = exactMatches.find((v) => v.name.toLowerCase().includes(hint));
      if (hit) return hit;
    }

    if (exactMatches.length > 0) {
      return exactMatches.find((v) => !v.localService) || exactMatches[0];
    }

    // Fallback to any English voice
    const anyEnglish = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
    return anyEnglish[0] || null;
  }

  stop() {
    if (!this.isSupported()) return;
    this.isCancelling = true;
    this.activeUtterance = null;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore browser cancel quirks
    }
    setTimeout(() => {
      this.isCancelling = false;
    }, 50);
  }

  /**
   * Speaks English text with given accent ('en-US' | 'en-GB') and rate (0.7 - 1.2).
   * Returns a Promise that resolves on completion or rejects with a friendly message.
   */
  speak(text, { accent = 'en-US', rate = 1.0, onStart, onEnd, onError } = {}) {
    const content = String(text || '').trim();
    if (!content) {
      return Promise.resolve();
    }

    if (!this.isSupported()) {
      const msg =
        'Trình duyệt của bạn không hỗ trợ Web Speech API (SpeechSynthesis). Hãy thử Chrome, Edge hoặc Safari mới nhất.';
      onError?.(msg);
      return Promise.reject(new Error(msg));
    }

    // Cancel any existing speech before starting the new utterance
    this.isCancelling = true;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }

    return new Promise((resolve, reject) => {
      // Small micro-delay ensures Chromium clears previous utterance queue cleanly
      setTimeout(() => {
        this.isCancelling = false;
        const utterance = new window.SpeechSynthesisUtterance(content);
        utterance.lang = accent === 'en-GB' ? 'en-GB' : 'en-US';
        utterance.rate = Math.min(1.5, Math.max(0.5, Number(rate) || 1.0));
        utterance.pitch = 1.0;

        const chosenVoice = this.pickVoice(utterance.lang);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
        }

        let settled = false;

        utterance.onstart = () => {
          onStart?.();
        };

        utterance.onend = () => {
          if (this.activeUtterance === utterance) {
            this.activeUtterance = null;
          }
          if (!settled) {
            settled = true;
            onEnd?.();
            resolve();
          }
        };

        utterance.onerror = (event) => {
          if (this.activeUtterance === utterance) {
            this.activeUtterance = null;
          }
          if (settled) return;
          settled = true;

          // Ignore intentional cancellations
          if (
            this.isCancelling ||
            event?.error === 'canceled' ||
            event?.error === 'interrupted'
          ) {
            onEnd?.();
            resolve();
            return;
          }

          let friendlyMsg = 'Không thể phát âm trên trình duyệt này.';
          if (event?.error === 'not-allowed') {
            friendlyMsg =
              'Trình duyệt đang chặn tự động phát âm. Hãy bấm trực tiếp nút Nghe để kích hoạt âm thanh.';
          } else if (event?.error === 'audio-busy' || event?.error === 'synthesis-unavailable') {
            friendlyMsg =
              'Hệ thống chưa có gói giọng đọc tiếng Anh. Hãy kiểm tra cài đặt ngôn ngữ hoặc thử Chrome/Edge.';
          }

          onError?.(friendlyMsg);
          reject(new Error(friendlyMsg));
        };

        this.activeUtterance = utterance;
        try {
          window.speechSynthesis.speak(utterance);
        } catch (err) {
          this.activeUtterance = null;
          const msg = 'Lỗi khởi tạo phát âm Web Speech API: ' + (err?.message || 'Không rõ nguyên nhân');
          onError?.(msg);
          reject(new Error(msg));
        }
      }, 30);
    });
  }
}

export const ttsService = new TtsService();
