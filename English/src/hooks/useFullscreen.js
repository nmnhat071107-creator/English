import { useCallback, useEffect, useState } from 'react';

function isInputFocused(target) {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target.isContentEditable
  );
}

function getFullscreenElement() {
  return (
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null
  );
}

/**
 * Manages browser Fullscreen API paired with a guaranteed Focus Overlay (`fixed inset-0 z-50 w-screen h-dvh`),
 * Esc exit handling, and 'F' toggle shortcut.
 */
export function useFullscreen(containerRef, { enableShortcut = true } = {}) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const enterFullscreen = useCallback(async () => {
    setIsFullscreen(true);
    const el = containerRef?.current;
    if (!el) return;

    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      }
    } catch {
      // Fallback gracefully to Focus Overlay even if browser blocks native fullscreen
    }
  }, [containerRef]);

  const exitFullscreen = useCallback(async () => {
    setIsFullscreen(false);
    try {
      if (getFullscreenElement()) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        }
      }
    } catch {
      // ignore exit errors
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [isFullscreen, enterFullscreen, exitFullscreen]);

  // Sync Focus Overlay state if the user exits native fullscreen via browser Esc or F11
  useEffect(() => {
    const handleFullscreenChange = () => {
      const nativeActive = Boolean(getFullscreenElement());
      if (!nativeActive) {
        setIsFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Lock background page scroll while Focus Overlay is active
  useEffect(() => {
    if (!isFullscreen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  // Keyboard shortcuts: Esc to exit, F to toggle (when not typing in an input)
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && isFullscreen) {
        event.preventDefault();
        exitFullscreen();
        return;
      }

      if (
        enableShortcut &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        (event.key === 'f' || event.key === 'F') &&
        !isInputFocused(event.target)
      ) {
        event.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enableShortcut, isFullscreen, exitFullscreen, toggleFullscreen]);

  return {
    isFullscreen,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  };
}
