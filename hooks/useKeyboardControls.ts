import { useEffect, useState, useCallback } from 'react';

export function useKeyboardControls() {
  const [keys, setKeys] = useState<Record<string, boolean>>({});

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    setKeys(prevKeys => ({ ...prevKeys, [event.code]: true }));
  }, []);

  const handleKeyUp = useCallback((event: KeyboardEvent) => {
    setKeys(prevKeys => ({ ...prevKeys, [event.code]: false }));
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  return keys;
}
