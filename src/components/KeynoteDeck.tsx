import { useCallback, useEffect, useRef, useState } from 'react';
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
import { WorkbenchSlide } from './keynote/WorkbenchSlide';
import { StudioSlide } from './keynote/StudioSlide';
import { AskAskSlide } from './keynote/AskAskSlide';
import { ComputerUseSlide } from './keynote/ComputerUseSlide';
import { ContactForm } from './ContactForm';
import { trackEvent } from '../services/telemetry';

interface SlideMeta {
  index: number;
  dockLabel: string;
  counterLabel: string;
  key: string;
}

const SLIDES: SlideMeta[] = [
  { index: 0, dockLabel: 'Intro', counterLabel: 'Intro', key: 'intro' },
  { index: 1, dockLabel: '1. Workbench', counterLabel: 'App 1 / 4 · Workbench', key: 'workbench' },
  { index: 2, dockLabel: '2. Studio', counterLabel: 'App 2 / 4 · Studio', key: 'studio' },
  { index: 3, dockLabel: '3. AskAsk*', counterLabel: 'App 3 / 4 · AskAsk*', key: 'askask' },
  { index: 4, dockLabel: '4. Computer-Use', counterLabel: 'App 4 / 4 · Computer-Use', key: 'cua' },
  { index: 5, dockLabel: 'Contact', counterLabel: 'Contact', key: 'contact' },
];

export const KeynoteDeck = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const visitedRef = useRef<Set<number>>(new Set([0]));
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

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

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const touch = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) goToSlide(currentSlide + 1);
      else goToSlide(currentSlide - 1);
    }
  };

  return (
    <div className="keynote-deck">
      <header className="keynote-top-bar">
        <div className="inline-flex items-center gap-2 font-semibold text-bea-text-strong min-w-0">
          <span className="size-2 rounded-full bg-solar-red shrink-0" />
          <span className="truncate">Chan Chun Ming, Michael · AI Platforms</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-xs text-bea-text-secondary">
            {SLIDES[currentSlide].counterLabel}
          </span>
          <Link to="/journey" className="btn btn-sm btn-ghost">
            <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Career Journey</span>
          </Link>
          <Link to="/admin" className="btn btn-sm btn-ghost">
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
        className="keynote-viewport"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="keynote-track"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {/* SLIDE 0: APPLE FIRST-BOOT OPENER */}
          <section
            className={`keynote-slide ${currentSlide === 0 ? 'is-active' : ''}`}
            aria-label="Introduction"
            data-ai-block="true"
            data-block-id="hero-opener"
            data-block-name="Keynote Intro"
            data-file-path="src/components/KeynoteDeck.tsx"
          >
            <div className="max-w-3xl text-center flex flex-col items-center gap-5 px-2">
              <div className="fade-1 text-xs sm:text-sm font-semibold tracking-[0.16em] uppercase text-bea-text-secondary">
                Chan Chun Ming, Michael
              </div>
              <h1 className="fade-2 m-0 text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.06] text-bea-text-strong">
                I built these in just{' '}
                <span className="solar-on-white">1 month</span>.
              </h1>
              <p className="fade-3 m-0 text-base sm:text-lg text-bea-text-secondary max-w-xl leading-relaxed">
                Four production internal AI platforms that speed up software delivery, empower
                non-technical teams, govern enterprise chatbots, and automate browser QA.
              </p>
              <button
                type="button"
                onClick={() => goToSlide(1)}
                className="fade-3 btn btn-solar"
              >
                <span>Start Interactive Tour</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* SLIDE 1: ANTIGRAVITY WORKBENCH */}
          <section
            className={`keynote-slide ${currentSlide === 1 ? 'is-active' : ''}`}
            aria-label="Antigravity Workbench Simulator"
          >
            <div className="text-center mb-2.5 max-w-3xl fade-1">
              <div className="text-xs font-bold tracking-wider uppercase text-solar-red mb-1">
                App 01 · Antigravity Workbench
              </div>
              <h2 className="m-0 text-lg sm:text-2xl font-bold tracking-tight text-bea-text-strong leading-snug">
                Turns plain-English requests into audited, test-verified code changes — cutting
                delivery cycles with safe human approval gates.
              </h2>
            </div>
            <WorkbenchSlide />
          </section>

          {/* SLIDE 2: WEBAPP STUDIO */}
          <section
            className={`keynote-slide ${currentSlide === 2 ? 'is-active' : ''}`}
            aria-label="WebApp Studio Simulator"
          >
            <div className="text-center mb-2.5 max-w-3xl fade-1">
              <div className="text-xs font-bold tracking-wider uppercase text-solar-red mb-1">
                App 02 · WebApp Studio
              </div>
              <h2 className="m-0 text-lg sm:text-2xl font-bold tracking-tight text-bea-text-strong leading-snug">
                Lets non-technical teams build, visually edit, and deploy internal web apps in
                minutes — clearing engineering backlogs.
              </h2>
            </div>
            <StudioSlide />
          </section>

          {/* SLIDE 3: ASKASK* */}
          <section
            className={`keynote-slide ${currentSlide === 3 ? 'is-active' : ''}`}
            aria-label="AskAsk* Evaluation Simulator"
          >
            <div className="text-center mb-2.5 max-w-3xl fade-1">
              <div className="text-xs font-bold tracking-wider uppercase text-solar-red mb-1">
                App 03 · AskAsk*
              </div>
              <h2 className="m-0 text-lg sm:text-2xl font-bold tracking-tight text-bea-text-strong leading-snug">
                Catches flaky AI answers before employees or clients see them — automating
                multi-run regression testing and release governance.
              </h2>
            </div>
            <AskAskSlide />
          </section>

          {/* SLIDE 4: COMPUTER-USE AGENT */}
          <section
            className={`keynote-slide ${currentSlide === 4 ? 'is-active' : ''}`}
            aria-label="Computer-Use Agent Simulator"
          >
            <div className="text-center mb-2.5 max-w-3xl fade-1">
              <div className="text-xs font-bold tracking-wider uppercase text-solar-red mb-1">
                App 04 · Computer-Use Agent
              </div>
              <h2 className="m-0 text-lg sm:text-2xl font-bold tracking-tight text-bea-text-strong leading-snug">
                Automates browser QA and release walkthrough videos on demand — catching UI defects
                early with zero manual clicking.
              </h2>
            </div>
            <ComputerUseSlide />
          </section>

          {/* SLIDE 5: CONTACT & LINKS */}
          <section
            className={`keynote-slide keynote-slide-top ${currentSlide === 5 ? 'is-active' : ''}`}
            aria-label="Contact and Links"
          >
            <div className="text-center mb-4 max-w-3xl fade-1">
              <div className="text-xs font-bold tracking-wider uppercase text-solar-red mb-1">
                What&apos;s Next
              </div>
              <h2
                id="contact-heading"
                className="m-0 text-xl sm:text-3xl font-bold tracking-tight text-bea-text-strong leading-snug"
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

      <nav className="keynote-dock" aria-label="Slide navigation">
        {SLIDES.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => goToSlide(s.index)}
            aria-current={currentSlide === s.index ? 'step' : undefined}
            className={`keynote-dock-btn ${currentSlide === s.index ? 'is-current' : ''}`}
          >
            <span>{s.dockLabel}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};
