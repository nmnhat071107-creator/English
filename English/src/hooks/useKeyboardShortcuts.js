import { useEffect, useRef } from 'react';

function isEditableElement(target) {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target.isContentEditable
  );
}

/**
 * Registers clean keyboard shortcuts for practice modes.
 * Ignores browser modifier combinations (Ctrl/Meta/Alt) and respects active input fields.
 */
export function useKeyboardShortcuts(
  handlers,
  { enabled = true, allowInInputKeys = [] } = {}
) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const allowKeysRef = useRef(allowInInputKeys);
  allowKeysRef.current = allowInInputKeys;

  useEffect(() => {
    if (!enabled) return undefined;

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const key = event.key;
      const inInput = isEditableElement(event.target);

      if (inInput && !allowKeysRef.current.includes(key)) {
        return;
      }

      const map = handlersRef.current || {};
      const handler = map[key] || map[key.toLowerCase()];
      if (typeof handler === 'function') {
        handler(event);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled]);
}
