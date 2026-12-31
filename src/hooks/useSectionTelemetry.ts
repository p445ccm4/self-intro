import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { trackEvent } from '../services/telemetry';

const SESSION_SECTIONS_KEY = 'self_intro_seen_sections_v1';
const seenSectionsInMemory = new Set<string>();

function hasSeenSection(sectionName: string): boolean {
  if (seenSectionsInMemory.has(sectionName)) {
    return true;
  }
  try {
    const raw = sessionStorage.getItem(SESSION_SECTIONS_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string') {
          seenSectionsInMemory.add(item);
        }
      }
      return seenSectionsInMemory.has(sectionName);
    }
  } catch {
    // Ignore storage read errors
  }
  return false;
}

function markSectionSeen(sectionName: string): void {
  seenSectionsInMemory.add(sectionName);
  try {
    sessionStorage.setItem(
      SESSION_SECTIONS_KEY,
      JSON.stringify(Array.from(seenSectionsInMemory)),
    );
  } catch {
    // Ignore storage write errors
  }
}

export function usePageViewTelemetry(pageName: string): void {
  const loggedRef = useRef(false);

  useEffect(() => {
    if (loggedRef.current) return;
    loggedRef.current = true;
    trackEvent('page_view', pageName);
  }, [pageName]);
}

export function useSectionImpression(
  sectionName: string,
  ref: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    const element = ref.current;
    if (!element || hasSeenSection(sectionName)) {
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    let timerId: number | null = null;

    const clearPendingTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target !== element) continue;

          if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
            if (timerId === null && !hasSeenSection(sectionName)) {
              timerId = window.setTimeout(() => {
                timerId = null;
                if (!hasSeenSection(sectionName)) {
                  markSectionSeen(sectionName);
                  trackEvent('section_view', sectionName);
                  observer.disconnect();
                }
              }, 700);
            }
          } else {
            clearPendingTimer();
          }
        }
      },
      { threshold: [0.25] },
    );

    observer.observe(element);

    return () => {
      clearPendingTimer();
      observer.disconnect();
    };
  }, [sectionName, ref]);
}
