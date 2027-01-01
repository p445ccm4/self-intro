import { useCallback, useEffect, useRef } from 'react';

export function useTypewriter() {
  const timerRef = useRef<number | null>(null);

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const start = useCallback(
    (
      text: string,
      onChunk: (slice: string) => void,
      onDone?: () => void,
      speedMs = 15,
    ) => {
      cancel();
      if (!text) {
        onChunk('');
        onDone?.();
        return;
      }
      let idx = 0;
      onChunk('');
      timerRef.current = window.setInterval(() => {
        idx += 1;
        onChunk(text.slice(0, idx));
        if (idx >= text.length) {
          cancel();
          onDone?.();
        }
      }, speedMs);
    },
    [cancel],
  );

  useEffect(() => cancel, [cancel]);

  return { start, cancel };
}
