import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { KeynoteSlideHeader } from './keynote/KeynotePrimitives';
import { WorkbenchSlide } from './keynote/WorkbenchSlide';
import { StudioSlide } from './keynote/StudioSlide';
import { AskAskSlide } from './keynote/AskAskSlide';
import { ComputerUseSlide } from './keynote/ComputerUseSlide';
import { ContactForm } from './ContactForm';
import { trackEvent } from '../services/telemetry';

interface SlideMeta {
  index: number;
  navLabel: string;
  key: string;
}

const SLIDES: SlideMeta[] = [
  { index: 0, navLabel: 'Intro', key: 'intro' },
  { index: 1, navLabel: '1. Enterprise Coding Agent', key: 'workbench' },
  { index: 2, navLabel: '2. No-Code App Studio', key: 'studio' },
  { index: 3, navLabel: '3. Use Agent to Improve Agent', key: 'askask' },
  { index: 4, navLabel: '4. Computer-Use Agent', key: 'cua' },
  { index: 5, navLabel: 'Contact', key: 'contact' },
];

export function getSlidePositionClass(
  slideIndex: number,
  currentSlide: number,
): 'is-active' | 'is-before' | 'is-after' {
  if (slideIndex === currentSlide) return 'is-active';
  return slideIndex < currentSlide ? 'is-before' : 'is-after';
}

export const KeynoteDeck = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [peekSlideIndex, setPeekSlideIndex] = useState<number | null>(null);
  const [activeOpacity, setActiveOpacity] = useState(1);
  const [peekOffsetX, setPeekOffsetX] = useState('85%');
  const [peekOpacity, setPeekOpacity] = useState(0);

  const visitedRef = useRef<Set<number>>(new Set([0]));
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeAxisRef = useRef<'none' | 'horizontal' | 'vertical'>('none');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const topNavRef = useRef<HTMLElement | null>(null);
  const navBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const slideRefs = useRef<(HTMLElement | null)[]>([]);

  const goToSlide = useCallback((nextIndex: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, nextIndex));
    setCurrentSlide(clamped);

    const meta = SLIDES[clamped];
    if (!visitedRef.current.has(clamped)) {
      visitedRef.current.add(clamped);
      if (clamped >= 1 && clamped <= 4) {
        trackEvent('section_view', 'mockups-showcase', { target: meta.key });
      }
      trackEvent('interaction', 'keynote_slide_view', { target: meta.key });
    }
  }, []);

  useEffect(() => {
    const activeSlideEl = slideRefs.current[currentSlide];
    if (activeSlideEl) {
      activeSlideEl.scrollTop = 0;
    }

    const nav = topNavRef.current;
    const btn = navBtnRefs.current[currentSlide];
    if (nav && btn && typeof nav.scrollTo === 'function') {
      const left = Math.max(0, btn.offsetLeft - (nav.clientWidth - btn.clientWidth) / 2);
      nav.scrollTo({ left, behavior: 'smooth' });
    }
  }, [currentSlide]);

  useEffect(() => {
    trackEvent('section_view', 'hero');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        goToSlide(currentSlide + 1);
      } else if (e.key === 'ArrowLeft') {
        goToSlide(currentSlide - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentSlide, goToSlide]);

  const resetDrag = useCallback(() => {
    touchStartRef.current = null;
    swipeAxisRef.current = 'none';
    setIsDragging(false);
    setDragOffsetX(0);
    setPeekSlideIndex(null);
    setActiveOpacity(1);
    setPeekOffsetX('85%');
    setPeekOpacity(0);
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 1) {
      resetDrag();
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    swipeAxisRef.current = 'none';
    setDragOffsetX(0);
    setIsDragging(false);
    setPeekSlideIndex(null);
    setActiveOpacity(1);
    setPeekOffsetX('85%');
    setPeekOpacity(0);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 1) {
      resetDrag();
      return;
    }
    const start = touchStartRef.current;
    const touch = e.touches[0];
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (swipeAxisRef.current === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) {
        swipeAxisRef.current = 'horizontal';
      } else {
        swipeAxisRef.current = 'vertical';
        return;
      }
    }

    if (swipeAxisRef.current !== 'horizontal') return;

    const vw = viewportRef.current?.clientWidth || 390;
    const atStartEdge = currentSlide === 0 && dx > 0;
    const atEndEdge = currentSlide === SLIDES.length - 1 && dx < 0;
    const raw = atStartEdge || atEndEdge ? dx * 0.25 : dx;
    const offsetX = Math.max(-vw, Math.min(vw, raw));

    const candidatePeek = dx < 0 ? currentSlide + 1 : dx > 0 ? currentSlide - 1 : -1;
    const nextPeekIndex =
      candidatePeek >= 0 && candidatePeek < SLIDES.length ? candidatePeek : null;

    const progress = Math.min(1, Math.abs(offsetX) / vw);
    const nextActiveOpacity =
      nextPeekIndex !== null
        ? Number(Math.max(0.15, 1 - progress * 0.85).toFixed(3))
        : Number(Math.max(0.65, 1 - progress * 0.35).toFixed(3));
    const nextPeekOpacity =
      nextPeekIndex !== null ? Number(Math.min(1, progress * 1.15).toFixed(3)) : 0;
    const peekSign = dx < 0 ? 1 : -1;
    const nextPeekOffsetPx = `${Math.round(peekSign * vw * 0.85 * (1 - progress))}px`;

    setIsDragging(true);
    setDragOffsetX(offsetX);
    setPeekSlideIndex(nextPeekIndex);
    setActiveOpacity(nextActiveOpacity);
    setPeekOffsetX(nextPeekOffsetPx);
    setPeekOpacity(nextPeekOpacity);
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const touch = e.changedTouches[0];
    const axis = swipeAxisRef.current;
    resetDrag();
    if (!start || !touch || axis === 'vertical') return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      if (dx < 0) goToSlide(currentSlide + 1);
      else goToSlide(currentSlide - 1);
    }
  };

  const slideClass = (index: number, extra?: string) => {
    const isActiveDrag = isDragging && currentSlide === index;
    const isPeekDrag = isDragging && peekSlideIndex === index;
    return [
      'keynote-slide',
      extra,
      getSlidePositionClass(index, currentSlide),
      isPeekDrag ? 'is-peeking' : '',
      isActiveDrag || isPeekDrag ? 'is-dragging' : '',
    ]
      .filter(Boolean)
      .join(' ');
  };

  return (
    <div className="keynote-deck">
      <header className="keynote-top-bar">
        <div className="inline-flex items-center gap-2 font-semibold text-[var(--kn-text-strong)] min-w-0">
          <span className="size-2 rounded-full bg-[var(--kn-accent)] shrink-0" aria-hidden="true" />
          <span className="sm:hidden truncate">Michael Chan</span>
          <span className="hidden sm:inline truncate">Chan Chun Ming, Michael · AI Platforms</span>
        </div>

        <nav ref={topNavRef} className="keynote-top-nav" aria-label="Slide navigation">
          {SLIDES.map((s) => (
            <button
              key={s.key}
              ref={(el) => {
                navBtnRefs.current[s.index] = el;
              }}
              type="button"
              onClick={() => goToSlide(s.index)}
              aria-current={currentSlide === s.index ? 'step' : undefined}
              className={`keynote-top-nav-btn ${currentSlide === s.index ? 'is-current' : ''}`}
            >
              <span>{s.navLabel}</span>
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/journey"
            aria-label="Career Journey"
            title="Career Journey"
            className="btn btn-sm btn-ghost keynote-top-util"
          >
            <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Career Journey</span>
          </Link>
          <Link
            to="/admin"
            aria-label="Analytics"
            title="Analytics"
            className="btn btn-sm btn-ghost keynote-top-util"
          >
            <BarChart3 className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Analytics</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <button
        type="button"
        disabled={currentSlide === 0}
        onClick={() => goToSlide(currentSlide - 1)}
        aria-label="Previous slide"
        title="Previous slide"
        className="btn btn-sm btn-secondary btn-icon keynote-nav-arrow keynote-nav-prev"
      >
        <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
      </button>

      <button
        type="button"
        disabled={currentSlide === SLIDES.length - 1}
        onClick={() => goToSlide(currentSlide + 1)}
        aria-label="Next slide"
        title="Next slide"
        className="btn btn-sm btn-secondary btn-icon keynote-nav-arrow keynote-nav-next"
      >
        <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
      </button>

      <div
        ref={viewportRef}
        className="keynote-viewport"
        style={
          {
            '--kn-drag-x': `${dragOffsetX}px`,
            '--kn-active-opacity': `${activeOpacity}`,
            '--kn-peek-x': peekOffsetX,
            '--kn-peek-opacity': `${peekOpacity}`,
          } as CSSProperties
        }
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={resetDrag}
      >
        <div className="keynote-track">
          {/* SLIDE 0: APPLE FIRST-BOOT OPENER */}
          <section
            ref={(el) => {
              slideRefs.current[0] = el;
            }}
            className={slideClass(0)}
            aria-label="Introduction"
            aria-hidden={currentSlide !== 0 || undefined}
            inert={currentSlide !== 0 ? true : undefined}
            data-ai-block="true"
            data-block-id="hero-opener"
            data-block-name="Keynote Intro"
            data-file-path="src/components/KeynoteDeck.tsx"
          >
            <div className="my-auto max-w-4xl text-center flex flex-col items-center gap-5 px-2">
              <div className="fade-1 text-xs sm:text-sm font-semibold tracking-[0.16em] uppercase text-[var(--kn-text-muted)]">
                Chan Chun Ming, Michael
              </div>
              <h1 className="fade-2 m-0 text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] text-[var(--kn-text-strong)]">
                I built an Enterprise Ecosystem for AI Agents for my company in{' '}
                <span className="text-[var(--kn-accent)]">just 2 months</span>. Here&apos;s the demos.
              </h1>
              <p className="fade-3 m-0 text-base sm:text-xl text-[var(--kn-text-muted)] max-w-2xl leading-relaxed">
                The real apps are already being used by my teammates everyday.
              </p>
              <button
                type="button"
                onClick={() => goToSlide(1)}
                className="fade-3 btn bg-[var(--kn-accent-solid)] text-white hover:opacity-90"
              >
                <span>Start Interactive Tour</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* SLIDE 1: ENTERPRISE CODING AGENT */}
          <section
            ref={(el) => {
              slideRefs.current[1] = el;
            }}
            className={slideClass(1)}
            aria-label="Enterprise Coding Agent Simulator"
            aria-hidden={currentSlide !== 1 || undefined}
            inert={currentSlide !== 1 ? true : undefined}
            data-ai-block="true"
            data-block-id="slide-coding-agent"
            data-block-name="Enterprise Coding Agent"
            data-file-path="src/components/KeynoteDeck.tsx"
          >
            <KeynoteSlideHeader
              eyebrow="Enterprise Coding Agent"
              title="Modular, embeddable agent foundation."
              subtitle="Imported out-of-the-box by company apps as a shared git submodule."
            />
            <WorkbenchSlide />
          </section>

          {/* SLIDE 2: NO-CODE APP STUDIO */}
          <section
            ref={(el) => {
              slideRefs.current[2] = el;
            }}
            className={slideClass(2)}
            aria-label="No-Code App Studio Simulator"
            aria-hidden={currentSlide !== 2 || undefined}
            inert={currentSlide !== 2 ? true : undefined}
            data-ai-block="true"
            data-block-id="slide-app-studio"
            data-block-name="No-Code App Studio"
            data-file-path="src/components/KeynoteDeck.tsx"
          >
            <KeynoteSlideHeader
              eyebrow="No-Code App Studio"
              title="Type your business needs, get an app deployed."
              subtitle="Click any block or drag-crop any region to edit in natural language."
            />
            <StudioSlide />
          </section>

          {/* SLIDE 3: USE AGENT TO IMPROVE AGENT */}
          <section
            ref={(el) => {
              slideRefs.current[3] = el;
            }}
            className={slideClass(3)}
            aria-label="Use Agent to Improve Agent Simulator"
            aria-hidden={currentSlide !== 3 || undefined}
            inert={currentSlide !== 3 ? true : undefined}
            data-ai-block="true"
            data-block-id="slide-agent-eval"
            data-block-name="Use Agent to Improve Agent"
            data-file-path="src/components/KeynoteDeck.tsx"
          >
            <KeynoteSlideHeader
              eyebrow="Use Agent to Improve Agent"
              title="Let's not guess."
              subtitle="Evaluate your Agent Harness with Pass@5 & Pass^5 consistency scores."
            />
            <AskAskSlide />
          </section>

          {/* SLIDE 4: COMPUTER-USE AGENT */}
          <section
            ref={(el) => {
              slideRefs.current[4] = el;
            }}
            className={slideClass(4)}
            aria-label="Computer-Use Agent Simulator"
            aria-hidden={currentSlide !== 4 || undefined}
            inert={currentSlide !== 4 ? true : undefined}
            data-ai-block="true"
            data-block-id="slide-computer-use"
            data-block-name="Computer-Use Agent"
            data-file-path="src/components/KeynoteDeck.tsx"
          >
            <KeynoteSlideHeader
              eyebrow="Computer-Use Agent"
              title="The Employee of the Employee."
              subtitle="Autonomously operates any legacy web UI by vision to catch bugs and record release demos."
            />
            <ComputerUseSlide />
          </section>

          {/* SLIDE 5: CONTACT & LINKS */}
          <section
            ref={(el) => {
              slideRefs.current[5] = el;
            }}
            className={slideClass(5, 'keynote-slide-top')}
            aria-label="Contact and Links"
            aria-hidden={currentSlide !== 5 || undefined}
            inert={currentSlide !== 5 ? true : undefined}
            data-ai-block="true"
            data-block-id="slide-contact"
            data-block-name="Contact and Links"
            data-file-path="src/components/KeynoteDeck.tsx"
          >
            <div className="text-center mb-4 max-w-3xl fade-1">
              <div className="text-xs font-semibold tracking-[0.12em] uppercase text-[var(--kn-accent)] mb-1">
                What&apos;s Next
              </div>
              <h2
                id="contact-heading"
                className="m-0 text-xl sm:text-3xl font-bold tracking-tight text-[var(--kn-text-strong)] leading-snug"
              >
                Bring this engineering velocity to your AI &amp; internal platforms team.
              </h2>
            </div>

            <div className="w-full fade-2">
              <ContactForm embedded />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 mt-4 fade-3">
              <Link to="/journey" className="btn btn-sm btn-secondary">
                <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Career Timeline (/journey)</span>
              </Link>
              <a
                href="/Resume%2010-2026.pdf"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('interaction', 'resume_download', { target: 'keynote_end' })}
                className="btn btn-sm btn-secondary"
              >
                <Download className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Download Resume PDF</span>
              </a>
              <a
                href="https://github.com/p445ccm4"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-secondary"
              >
                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                <span>GitHub (@p445ccm4)</span>
              </a>
              <Link to="/admin" className="btn btn-sm btn-secondary">
                <BarChart3 className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Analytics &amp; Inbox (/admin)</span>
              </Link>
            </div>
          </section>
        </div>
      </div>

      <div className="keynote-mobile-bar" role="navigation" aria-label="Mobile slide navigation">
        <button
          type="button"
          disabled={currentSlide === 0}
          onClick={() => goToSlide(currentSlide - 1)}
          aria-label="Mobile previous slide"
          title="Previous slide"
          className="btn btn-sm btn-ghost btn-icon"
        >
          <ChevronLeft className="size-3.5 shrink-0" aria-hidden="true" />
        </button>
        <span className="truncate text-xs font-semibold text-[var(--kn-text-strong)] tabular-nums">
          {currentSlide + 1} / {SLIDES.length} · {SLIDES[currentSlide].navLabel}
        </span>
        <button
          type="button"
          disabled={currentSlide === SLIDES.length - 1}
          onClick={() => goToSlide(currentSlide + 1)}
          aria-label="Mobile next slide"
          title="Next slide"
          className="btn btn-sm btn-ghost btn-icon"
        >
          <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
