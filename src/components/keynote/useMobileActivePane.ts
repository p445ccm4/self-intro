import { useEffect, useRef, type RefObject } from 'react';

export type DuoPaneSide = 'upper' | 'lower';

export interface UseMobileActivePaneOptions {
  enabled?: boolean;
  delayMs?: number;
}

export function useMobileActivePane<T extends string>(
  activePane: T,
  paneRefs: Record<T, RefObject<HTMLElement | null>>,
  options?: UseMobileActivePaneOptions,
): void {
  const enabled = options?.enabled !== false;
  const delayMs = options?.delayMs ?? 0;

  const prevPaneRef = useRef<T>(activePane);
  const paneRefsRef = useRef(paneRefs);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    paneRefsRef.current = paneRefs;
  }, [paneRefs]);

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (prevPaneRef.current === activePane) {
      return;
    }
    prevPaneRef.current = activePane;

    if (!enabled) {
      return;
    }
    if (
      typeof window === 'undefined' ||
      !window.matchMedia?.('(max-width: 767px)')?.matches
    ) {
      return;
    }

    const scrollTarget = () => {
      timerRef.current = null;
      const targetEl = paneRefsRef.current[activePane]?.current;
      if (!targetEl) return;

      const slide = targetEl.closest<HTMLElement>('.keynote-slide');
      if (slide) {
        if (!slide.classList.contains('is-active')) {
          return;
        }
        if (typeof slide.scrollTo === 'function') {
          const slideRect = slide.getBoundingClientRect();
          const targetRect = targetEl.getBoundingClientRect();
          const top = Math.max(0, slide.scrollTop + (targetRect.top - slideRect.top) - 12);
          slide.scrollTo({ top, behavior: 'smooth' });
          return;
        }
      }

      targetEl.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    };

    timerRef.current = window.setTimeout(scrollTarget, delayMs);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [activePane, enabled, delayMs]);
}
