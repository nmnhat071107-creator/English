import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ttsService } from '../../services/ttsService';

export default function AudioButton({
  text,
  accent = 'en-US',
  rate = 1.0,
  label,
  size = 'md',
  variant = 'soft',
  className = '',
  title,
  onError,
  stopPropagation = true,
}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const supported = ttsService.isSupported();

  useEffect(() => {
    return () => {
      setIsSpeaking(false);
    };
  }, [text]);

  const handlePlay = async (e) => {
    if (stopPropagation) {
      e.stopPropagation();
    }
    if (!text) return;

    if (!supported) {
      onError?.('Trình duyệt hiện tại không hỗ trợ Web Speech API phát âm.');
      return;
    }

    if (isSpeaking) {
      ttsService.stop();
      setIsSpeaking(false);
      return;
    }

    try {
      await ttsService.speak(text, {
        accent,
        rate,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: (msg) => {
          setIsSpeaking(false);
          onError?.(msg);
        },
      });
    } catch {
      setIsSpeaking(false);
    }
  };

  const sizeClasses = {
    xs: 'h-7 px-2 text-xs gap-1',
    sm: 'h-8 px-2.5 text-xs gap-1.5',
    md: 'h-9 px-3 text-sm gap-1.5',
    lg: 'h-11 px-4 text-sm font-medium gap-2',
  };

  const variantClasses = {
    soft: isSpeaking
      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
      : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70 dark:hover:bg-indigo-900/70',
    primary: isSpeaking
      ? 'bg-indigo-700 text-white border-indigo-700'
      : 'bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700 shadow-sm',
    ghost: isSpeaking
      ? 'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/60 dark:text-indigo-300 dark:border-indigo-700'
      : 'bg-transparent text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-indigo-300',
  };

  return (
    <button
      type="button"
      onClick={handlePlay}
      disabled={!text || !supported}
      title={
        !supported
          ? 'Trình duyệt không hỗ trợ phát âm'
          : title || `Phát âm (${accent === 'en-GB' ? 'Anh-Anh' : 'Anh-Mỹ'})`
      }
      className={`inline-flex items-center justify-center rounded-xl border font-medium transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-45 disabled:cursor-not-allowed ${
        sizeClasses[size] || sizeClasses.md
      } ${variantClasses[variant] || variantClasses.soft} ${className}`}
    >
      {!supported ? (
        <VolumeX className="h-4 w-4 shrink-0" />
      ) : isSpeaking ? (
        <span className="inline-flex h-3.5 items-end gap-0.5 px-0.5" aria-hidden="true">
          <span className="w-0.5 h-3.5 rounded-full bg-current origin-bottom animate-wave-1" />
          <span className="w-0.5 h-3.5 rounded-full bg-current origin-bottom animate-wave-2" />
          <span className="w-0.5 h-3.5 rounded-full bg-current origin-bottom animate-wave-3" />
        </span>
      ) : (
        <Volume2 className="h-4 w-4 shrink-0" />
      )}
      {label && <span>{label}</span>}
    </button>
  );
}
