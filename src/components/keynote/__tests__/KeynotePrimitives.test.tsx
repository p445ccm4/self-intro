import { useRef, type ReactNode } from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Wrench } from 'lucide-react';
import { useMobileActivePane, type DuoPaneSide } from '../useMobileActivePane';
import {
  DuoPaneLayout,
  KeynoteSlideHeader,
  ReplayIconButton,
  StepTimelineRow,
} from '../KeynotePrimitives';

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(max-width: 767px)' ? matches : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function HookHarness({
  activePane,
  enabled = true,
  delayMs = 0,
  wrapSlide = false,
  slideActive = true,
  slideHasScrollTo = true,
  onSlideScrollTo,
  onLowerScrollIntoView,
}: {
  activePane: DuoPaneSide;
  enabled?: boolean;
  delayMs?: number;
  wrapSlide?: boolean;
  slideActive?: boolean;
  slideHasScrollTo?: boolean;
  onSlideScrollTo?: () => void;
  onLowerScrollIntoView?: () => void;
}) {
  const upperRef = useRef<HTMLDivElement | null>(null);
  const lowerRef = useRef<HTMLDivElement | null>(null);

  useMobileActivePane(activePane, { upper: upperRef, lower: lowerRef }, { enabled, delayMs });

  const content: ReactNode = (
    <>
      <div ref={upperRef} data-testid="upper-pane">
        Upper
      </div>
      <div
        ref={(node) => {
          lowerRef.current = node;
          if (node && onLowerScrollIntoView) {
            node.scrollIntoView = onLowerScrollIntoView;
          }
        }}
        data-testid="lower-pane"
      >
        Lower
      </div>
    </>
  );

  if (!wrapSlide) {
    return <div>{content}</div>;
  }

  return (
    <section
      className={`keynote-slide ${slideActive ? 'is-active' : 'is-before'}`}
      ref={(node) => {
        if (node && slideHasScrollTo && onSlideScrollTo) {
          node.scrollTo = onSlideScrollTo;
        }
      }}
    >
      {content}
    </section>
  );
}

describe('useMobileActivePane & KeynotePrimitives', () => {
  const originalMatchMediaDescriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia');

  beforeEach(() => {
    vi.useFakeTimers();
    mockMatchMedia(true);
  });

  afterEach(() => {
    if (originalMatchMediaDescriptor) {
      Object.defineProperty(window, 'matchMedia', originalMatchMediaDescriptor);
    } else {
      Reflect.deleteProperty(window, 'matchMedia');
    }
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('useMobileActivePane', () => {
    it('does not trigger scrollTo or scrollIntoView on initial mount', () => {
      const slideScrollTo = vi.fn();
      const lowerScrollIntoView = vi.fn();

      render(
        <HookHarness
          activePane="lower"
          wrapSlide
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      act(() => {
        vi.runAllTimers();
      });

      expect(slideScrollTo).not.toHaveBeenCalled();
      expect(lowerScrollIntoView).not.toHaveBeenCalled();
    });

    it('smoothly scrolls active enclosing .keynote-slide when activePane changes on mobile', () => {
      const slideScrollTo = vi.fn();
      const lowerScrollIntoView = vi.fn();

      const { rerender } = render(
        <HookHarness
          activePane="upper"
          wrapSlide
          slideActive
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      rerender(
        <HookHarness
          activePane="lower"
          wrapSlide
          slideActive
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      act(() => {
        vi.runAllTimers();
      });

      expect(slideScrollTo).toHaveBeenCalledTimes(1);
      expect(slideScrollTo).toHaveBeenCalledWith({
        top: expect.any(Number),
        behavior: 'smooth',
      });
      expect(lowerScrollIntoView).not.toHaveBeenCalled();
    });

    it('falls back to scrollIntoView when enclosing .keynote-slide has no scrollTo', () => {
      const lowerScrollIntoView = vi.fn();

      const { rerender } = render(
        <HookHarness
          activePane="upper"
          wrapSlide
          slideActive
          slideHasScrollTo={false}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      rerender(
        <HookHarness
          activePane="lower"
          wrapSlide
          slideActive
          slideHasScrollTo={false}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      act(() => {
        vi.runAllTimers();
      });

      expect(lowerScrollIntoView).toHaveBeenCalledTimes(1);
      expect(lowerScrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'nearest',
      });
    });

    it('does not scroll when enclosing .keynote-slide is inactive', () => {
      const slideScrollTo = vi.fn();
      const lowerScrollIntoView = vi.fn();

      const { rerender } = render(
        <HookHarness
          activePane="upper"
          wrapSlide
          slideActive={false}
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      rerender(
        <HookHarness
          activePane="lower"
          wrapSlide
          slideActive={false}
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      act(() => {
        vi.runAllTimers();
      });

      expect(slideScrollTo).not.toHaveBeenCalled();
      expect(lowerScrollIntoView).not.toHaveBeenCalled();
    });

    it('is a strict no-op on desktop when matchMedia("(max-width: 767px)") is false', () => {
      mockMatchMedia(false);
      const slideScrollTo = vi.fn();
      const lowerScrollIntoView = vi.fn();

      const { rerender } = render(
        <HookHarness
          activePane="upper"
          wrapSlide
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      rerender(
        <HookHarness
          activePane="lower"
          wrapSlide
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      act(() => {
        vi.runAllTimers();
      });

      expect(slideScrollTo).not.toHaveBeenCalled();
      expect(lowerScrollIntoView).not.toHaveBeenCalled();
    });

    it('cancels pending delayed scroll on unmount and keeps pending timer across harmless re-renders', () => {
      const slideScrollTo = vi.fn();
      const lowerScrollIntoView = vi.fn();

      const { rerender, unmount } = render(
        <HookHarness
          activePane="upper"
          delayMs={500}
          wrapSlide
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      rerender(
        <HookHarness
          activePane="lower"
          delayMs={500}
          wrapSlide
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      // Re-render with same activePane while timer is pending should NOT cancel timer
      rerender(
        <HookHarness
          activePane="lower"
          delayMs={500}
          wrapSlide
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );

      act(() => {
        vi.advanceTimersByTime(499);
      });
      expect(slideScrollTo).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(slideScrollTo).toHaveBeenCalledTimes(1);

      // Trigger another transition and unmount before delayMs expires
      rerender(
        <HookHarness
          activePane="upper"
          delayMs={500}
          wrapSlide
          onSlideScrollTo={slideScrollTo}
          onLowerScrollIntoView={lowerScrollIntoView}
        />,
      );
      unmount();

      act(() => {
        vi.runAllTimers();
      });
      expect(slideScrollTo).toHaveBeenCalledTimes(1);
    });
  });

  describe('DuoPaneLayout', () => {
    it('renders upper and lower panes with responsive grid classes and triggers mobile scroll on pane transition', () => {
      const slideScrollTo = vi.fn();
      let slideEl: HTMLElement | null = null;

      const { rerender } = render(
        <section
          className="keynote-slide is-active"
          ref={(node) => {
            slideEl = node;
            if (node) {
              node.scrollTo = slideScrollTo;
            }
          }}
        >
          <DuoPaneLayout
            desktopGridClass="md:grid-cols-[0.84fr_1.16fr]"
            activePane="upper"
            upperClassName="upper-cls"
            lowerClassName="lower-cls"
            upper={<span>Builder Agent</span>}
            lower={<span>Live Preview</span>}
          />
        </section>,
      );

      expect(slideEl).not.toBeNull();
      const grid = screen.getByText('Builder Agent').closest('.grid');
      expect(grid).toHaveClass('grid-cols-1', 'md:grid-cols-[0.84fr_1.16fr]');
      expect(screen.getByText('Builder Agent').parentElement).toHaveClass('upper-cls');
      expect(screen.getByText('Live Preview').parentElement).toHaveClass('lower-cls');

      rerender(
        <section
          className="keynote-slide is-active"
          ref={(node) => {
            if (node) {
              node.scrollTo = slideScrollTo;
            }
          }}
        >
          <DuoPaneLayout
            desktopGridClass="md:grid-cols-[0.84fr_1.16fr]"
            activePane="lower"
            upperClassName="upper-cls"
            lowerClassName="lower-cls"
            upper={<span>Builder Agent</span>}
            lower={<span>Live Preview</span>}
          />
        </section>,
      );

      act(() => {
        vi.runAllTimers();
      });

      expect(slideScrollTo).toHaveBeenCalledTimes(1);
    });
  });

  describe('ReplayIconButton', () => {
    it('renders an icon-only button with aria-label, title, and no visible text node', () => {
      const onClick = vi.fn();
      render(<ReplayIconButton onClick={onClick} ariaLabel="Replay Studio mission" />);

      const btn = screen.getByRole('button', { name: 'Replay Studio mission' });
      expect(btn).toHaveAttribute('title', 'Replay');
      expect(btn).toHaveClass('chrome-btn', 'chrome-btn-icon');
      expect(btn.textContent).toBe('');

      const svg = btn.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('aria-hidden', 'true');

      fireEvent.click(btn);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('supports custom title and disabled state', () => {
      render(
        <ReplayIconButton
          onClick={vi.fn()}
          ariaLabel="Replay trace"
          title="Restart trace"
          disabled
        />,
      );

      const btn = screen.getByRole('button', { name: 'Replay trace' });
      expect(btn).toHaveAttribute('title', 'Restart trace');
      expect(btn).toBeDisabled();
    });
  });

  describe('StepTimelineRow', () => {
    it('renders running state with spinner and "Running..." status text', () => {
      const { container } = render(
        <StepTimelineRow
          status="running"
          anim="enter"
          icon={<Wrench className="size-3.5 shrink-0" aria-hidden="true" />}
          label="Patching app schema"
          statusText="120ms"
        />,
      );

      const row = container.querySelector('.ag-step-row');
      expect(row).toHaveClass('ag-animate-step-enter');
      expect(screen.getByText('Patching app schema')).toBeInTheDocument();
      expect(screen.getByText('Running...')).toHaveClass('font-mono');
      expect(container.querySelector('.animate-spin')).toBeInTheDocument();
    });

    it('renders done state with checkmark, statusText, and optional monospace label', () => {
      const { container } = render(
        <StepTimelineRow
          status="done"
          anim="done"
          icon={<Wrench className="size-3.5 shrink-0" aria-hidden="true" />}
          label="browser_click(210, 340)"
          statusText="84ms"
          monospaceLabel
        />,
      );

      const row = container.querySelector('.ag-step-row');
      expect(row).toHaveClass('ag-animate-step-done');
      expect(screen.getByText('browser_click(210, 340)')).toHaveClass('font-mono');
      expect(screen.getByText('84ms')).toHaveClass('font-mono');
      expect(container.querySelector('.animate-spin')).not.toBeInTheDocument();
    });
  });

  describe('KeynoteSlideHeader', () => {
    it('renders eyebrow, h2, and hides subtitle <p> with hidden sm:block', () => {
      render(
        <KeynoteSlideHeader
          eyebrow="No-Code App Studio"
          title="Type your business needs, get an app deployed."
          subtitle="Click any block or drag-crop any region to edit in natural language."
        />,
      );

      expect(screen.getByText('No-Code App Studio')).toBeInTheDocument();
      const heading = screen.getByRole('heading', {
        level: 2,
        name: 'Type your business needs, get an app deployed.',
      });
      expect(heading).toBeInTheDocument();

      const subtitle = screen.getByText(
        'Click any block or drag-crop any region to edit in natural language.',
      );
      expect(subtitle.tagName).toBe('P');
      expect(subtitle).toHaveClass('hidden', 'sm:block');
    });

    it('omits subtitle <p> when subtitle is not provided', () => {
      const { container } = render(
        <KeynoteSlideHeader eyebrow="Intro" title="Enterprise Ecosystem" />,
      );

      expect(container.querySelector('p')).toBeNull();
    });
  });
});
