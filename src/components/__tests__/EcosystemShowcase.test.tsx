import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Home } from '../../pages/Home';
import { JourneyPage } from '../../pages/JourneyPage';
import { ContactForm } from '../ContactForm';
import { AdminPage } from '../../pages/AdminPage';
import { ThemeProvider } from '../../utils/theme';
import { installZoomLock } from '../../utils/zoomLock';

describe('Apple Keynote Showcase Integration', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders Apple Keynote v2 opener, navigates to all 4 browser-framed apps, and has zero .mission-bar clutter', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByText('Chan Chun Ming, Michael')).toBeInTheDocument();
    expect(screen.getByText(/Enterprise Ecosystem for AI Agents/i)).toBeInTheDocument();
    expect(
      screen.getByText(/already being used by my teammates everyday/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start Interactive Tour/i })).toBeInTheDocument();
    expect(document.querySelectorAll('.mission-bar').length).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: /Start Interactive Tour/i }));
    expect(
      screen.getByRole('button', { name: '1. Enterprise Coding Agent' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('https://workbench.internal.app/workspaces/claims-api'),
    ).toBeInTheDocument();
    expect(screen.getByText('Modular, embeddable agent foundation.')).toBeInTheDocument();
    expect(
      screen.getByText(/Imported out-of-the-box by company apps as a shared git submodule\./i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Pairs 12\+ sandboxed tools/i)).not.toBeInTheDocument();
    expect(document.querySelectorAll('.mission-bar').length).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: '2. No-Code App Studio' }));
    expect(
      screen.getByText('https://studio.internal.app/apps/policy-tracker'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Type your business needs, get an app deployed.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Click any block or drag-crop any region to edit in natural language\./i),
    ).toBeInTheDocument();
    expect(document.querySelector('[data-block-id="slide-app-studio"]')).toHaveClass('is-active');
    expect(document.querySelector('[data-block-id="slide-coding-agent"]')).not.toHaveClass('is-active');
    expect(document.querySelectorAll('.mission-bar').length).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: '3. Use Agent to Improve Agent' }));
    expect(
      screen.getByText('https://askask.internal.app/projects/enterprise-ai-chatbot'),
    ).toBeInTheDocument();
    expect(screen.getByText("Let's not guess.")).toBeInTheDocument();
    expect(
      screen.getByText(/Evaluate your Agent Harness with Pass@5 & Pass\^5 consistency scores\./i),
    ).toBeInTheDocument();
    expect(document.querySelector('[data-block-id="slide-agent-eval"]')).toHaveClass('is-active');
    expect(document.querySelectorAll('.mission-bar').length).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: '4. Computer-Use Agent' }));
    expect(
      screen.getByText('https://workbench.internal.app/tools/computer-use-agent'),
    ).toBeInTheDocument();
    expect(screen.getByText('The Employee of the Employee.')).toBeInTheDocument();
    expect(
      screen.getByText(/Autonomously operates any legacy web UI by vision/i),
    ).toBeInTheDocument();
    expect(document.querySelector('[data-block-id="slide-computer-use"]')).toHaveClass('is-active');
    expect(document.querySelectorAll('.mission-bar').length).toBe(0);
  });

  it('supports thumb-friendly mobile bottom navigation bar controls alongside desktop slide controls', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    const mobilePrev = screen.getByRole('button', { name: 'Mobile previous slide' });
    const mobileNext = screen.getByRole('button', { name: 'Mobile next slide' });

    expect(mobilePrev).toBeDisabled();
    expect(mobileNext).not.toBeDisabled();
    expect(screen.getByText('1 / 6 · Intro')).toBeInTheDocument();

    fireEvent.click(mobileNext);
    expect(screen.getByText('2 / 6 · 1. Enterprise Coding Agent')).toBeInTheDocument();
    expect(mobilePrev).not.toBeDisabled();
    expect(document.querySelector('[data-block-id="slide-coding-agent"]')).toHaveClass('is-active');

    fireEvent.click(mobilePrev);
    expect(screen.getByText('1 / 6 · Intro')).toBeInTheDocument();
    expect(mobilePrev).toBeDisabled();
  });

  it('applies directional is-before / is-active / is-after slide classes and supports horizontal touch swipe while ignoring vertical scroll gestures', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    const slide0 = document.querySelector('[data-block-id="hero-opener"]') as HTMLElement;
    const slide1 = document.querySelector('[data-block-id="slide-coding-agent"]') as HTMLElement;
    const slide2 = document.querySelector('[data-block-id="slide-app-studio"]') as HTMLElement;
    const viewport = document.querySelector('.keynote-viewport') as HTMLElement;

    expect(slide0).toHaveClass('is-active');
    expect(slide1).toHaveClass('is-after');
    expect(slide2).toHaveClass('is-after');

    fireEvent.click(screen.getByRole('button', { name: 'Mobile next slide' }));
    expect(slide0).toHaveClass('is-before');
    expect(slide1).toHaveClass('is-active');
    expect(slide2).toHaveClass('is-after');

    fireEvent.click(screen.getByRole('button', { name: 'Mobile previous slide' }));
    expect(slide0).toHaveClass('is-active');
    expect(slide1).toHaveClass('is-after');

    // Horizontal swipe left advances from Slide 0 to Slide 1
    fireEvent.touchStart(viewport, { touches: [{ clientX: 260, clientY: 100 }] });
    fireEvent.touchMove(viewport, { touches: [{ clientX: 160, clientY: 105 }] });
    expect(slide0).toHaveClass('is-dragging');
    expect(viewport.style.getPropertyValue('--kn-drag-x')).toBe('-100px');
    fireEvent.touchEnd(viewport, { changedTouches: [{ clientX: 150, clientY: 105 }] });

    expect(slide0).not.toHaveClass('is-dragging');
    expect(viewport.style.getPropertyValue('--kn-drag-x')).toBe('0px');
    expect(slide0).toHaveClass('is-before');
    expect(slide1).toHaveClass('is-active');
    expect(slide2).toHaveClass('is-after');

    // Predominantly vertical swipe (dy=120, dx=30) does NOT change slide
    fireEvent.touchStart(viewport, { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchMove(viewport, { touches: [{ clientX: 170, clientY: 220 }] });
    fireEvent.touchEnd(viewport, { changedTouches: [{ clientX: 170, clientY: 220 }] });

    expect(slide1).toHaveClass('is-active');
    expect(slide0).toHaveClass('is-before');
    expect(slide2).toHaveClass('is-after');

    // Active slide resets scrollTop = 0 on transition
    slide0.scrollTop = 140;
    fireEvent.click(screen.getByRole('button', { name: 'Mobile previous slide' }));
    expect(slide0).toHaveClass('is-active');
    expect(slide0.scrollTop).toBe(0);
  });

  it('tracks unclamped horizontal swipe (>140px) with .is-peeking neighbor slide and resets cleanly on touchEnd', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    const slide0 = document.querySelector('[data-block-id="hero-opener"]') as HTMLElement;
    const slide1 = document.querySelector('[data-block-id="slide-coding-agent"]') as HTMLElement;
    const slide2 = document.querySelector('[data-block-id="slide-app-studio"]') as HTMLElement;
    const viewport = document.querySelector('.keynote-viewport') as HTMLElement;

    // Swipe past 140px (-180px) without clamping
    fireEvent.touchStart(viewport, { touches: [{ clientX: 300, clientY: 120 }] });
    fireEvent.touchMove(viewport, { touches: [{ clientX: 120, clientY: 124 }] });

    expect(slide0).toHaveClass('is-active', 'is-dragging');
    expect(slide1).toHaveClass('is-after', 'is-peeking', 'is-dragging');
    expect(slide2).not.toHaveClass('is-peeking');
    expect(viewport.style.getPropertyValue('--kn-drag-x')).toBe('-180px');
    expect(Number(viewport.style.getPropertyValue('--kn-peek-opacity'))).toBeGreaterThan(0);
    expect(Number(viewport.style.getPropertyValue('--kn-active-opacity'))).toBeLessThan(1);
    expect(viewport.style.getPropertyValue('--kn-peek-x')).toMatch(/^-?\d+px$/);

    fireEvent.touchEnd(viewport, { changedTouches: [{ clientX: 120, clientY: 124 }] });

    expect(slide0).not.toHaveClass('is-dragging');
    expect(slide1).not.toHaveClass('is-peeking');
    expect(slide1).not.toHaveClass('is-dragging');
    expect(slide0).toHaveClass('is-before');
    expect(slide1).toHaveClass('is-active');
    expect(viewport.style.getPropertyValue('--kn-drag-x')).toBe('0px');
    expect(viewport.style.getPropertyValue('--kn-active-opacity')).toBe('1');
    expect(viewport.style.getPropertyValue('--kn-peek-opacity')).toBe('0');
  });

  it('installZoomLock prevents multi-touch touchmove and gesturestart without blocking single-finger swipe', () => {
    const cleanup = installZoomLock(document);
    try {
      const pinchEvent = new Event('touchmove', { cancelable: true });
      Object.defineProperty(pinchEvent, 'touches', {
        value: [
          { clientX: 100, clientY: 100 },
          { clientX: 180, clientY: 180 },
        ],
      });
      document.dispatchEvent(pinchEvent);
      expect(pinchEvent.defaultPrevented).toBe(true);

      const gestureStartEvent = new Event('gesturestart', { cancelable: true });
      document.dispatchEvent(gestureStartEvent);
      expect(gestureStartEvent.defaultPrevented).toBe(true);

      const gestureChangeEvent = new Event('gesturechange', { cancelable: true });
      document.dispatchEvent(gestureChangeEvent);
      expect(gestureChangeEvent.defaultPrevented).toBe(true);

      const singleTouchEvent = new Event('touchmove', { cancelable: true });
      Object.defineProperty(singleTouchEvent, 'touches', {
        value: [{ clientX: 100, clientY: 100 }],
      });
      document.dispatchEvent(singleTouchEvent);
      expect(singleTouchEvent.defaultPrevented).toBe(false);
    } finally {
      cleanup();
    }

    const afterCleanupPinch = new Event('touchmove', { cancelable: true });
    Object.defineProperty(afterCleanupPinch, 'touches', {
      value: [
        { clientX: 100, clientY: 100 },
        { clientX: 180, clientY: 180 },
      ],
    });
    document.dispatchEvent(afterCleanupPinch);
    expect(afterCleanupPinch.defaultPrevented).toBe(false);
  });

  it('collapses mobile prev/next to icon-only and sets aria-label + title on mobile bar buttons and top-bar utility links', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    const mobilePrev = screen.getByRole('button', { name: 'Mobile previous slide' });
    const mobileNext = screen.getByRole('button', { name: 'Mobile next slide' });

    expect(mobilePrev).toHaveAttribute('aria-label', 'Mobile previous slide');
    expect(mobilePrev).toHaveAttribute('title', 'Previous slide');
    expect(mobileNext).toHaveAttribute('aria-label', 'Mobile next slide');
    expect(mobileNext).toHaveAttribute('title', 'Next slide');
    expect(mobilePrev).not.toHaveTextContent('Prev');
    expect(mobileNext).not.toHaveTextContent('Next');

    const topBar = document.querySelector('.keynote-top-bar') as HTMLElement;
    const journeyLink = topBar.querySelector('a[href="/journey"]') as HTMLElement;
    const adminLink = topBar.querySelector('a[href="/admin"]') as HTMLElement;

    expect(journeyLink).toHaveAttribute('aria-label', 'Career Journey');
    expect(journeyLink).toHaveAttribute('title', 'Career Journey');
    expect(journeyLink).toHaveClass('keynote-top-util');

    expect(adminLink).toHaveAttribute('aria-label', 'Analytics');
    expect(adminLink).toHaveAttribute('title', 'Analytics');
    expect(adminLink).toHaveClass('keynote-top-util');
  });


  it('runs Enterprise Coding Agent chronological pre/post tools, auto-collapse, Approval Gate, streamed .prose-ag summary, and mid-stream Replay', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Start Interactive Tour/i }));
    expect(document.querySelectorAll('.mission-bar').length).toBe(0);

    const wbFrame = document.querySelector('[data-block-id="app-workbench"]') as HTMLElement;
    expect(wbFrame).not.toBeNull();
    const wb = within(wbFrame);

    const wbSpotlight = wbFrame.querySelector('.guide-spotlight-backdrop');
    expect(wbSpotlight).toHaveClass('is-active');

    const sendBtn = wb.getByRole('button', { name: /^Send$/i });
    expect(sendBtn).toBeDisabled();

    fireEvent.click(
      wb.getByRole('button', { name: /Workbench engineering prompt composer/i }),
    );
    act(() => {
      vi.advanceTimersByTime(1500);
    });

    expect(sendBtn).not.toBeDisabled();
    fireEvent.click(sendBtn);
    expect(wbSpotlight).not.toHaveClass('is-active');

    // Assistant metadata header inside .ag-turn-card shows model and mode
    const turnCard = wbFrame.querySelector('.ag-turn-card') as HTMLElement;
    expect(turnCard).not.toBeNull();
    expect(within(turnCard).getByText('gemini-2.5-pro')).toBeInTheDocument();
    expect(within(turnCard).getByText('Ask First')).toBeInTheDocument();

    const thinkingBtn = wb.getByRole('button', { name: /Antigravity Thinking/i });
    expect(thinkingBtn).toHaveAttribute('aria-expanded', 'true');

    // 10 pre-approval steps * max (980 + 70) + 90 = 10,590ms worst-case jitter
    act(() => {
      vi.advanceTimersByTime(12000);
    });

    const preTimelineEl = wbFrame.querySelector('[data-timeline="pre"]') as HTMLElement;
    expect(preTimelineEl).not.toBeNull();
    const preToggleBtn = within(preTimelineEl).getByRole('button', { name: /Used 10 tools/i });
    expect(preToggleBtn).toHaveAttribute('aria-expanded', 'true');

    expect(thinkingBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(thinkingBtn);
    expect(thinkingBtn).toHaveAttribute('aria-expanded', 'true');
    expect(wbSpotlight).toHaveClass('is-active');

    const approvalCard = wbFrame.querySelector('[data-approval-card="true"]') as HTMLElement;
    expect(approvalCard).not.toBeNull();
    expect(within(approvalCard).getByText('Approval Required:')).toBeInTheDocument();
    expect(within(approvalCard).getByText('edit_file')).toBeInTheDocument();
    expect(within(approvalCard).getByText('PENDING')).toBeInTheDocument();
    expect(within(approvalCard).getByText('src/api/claims.py')).toBeInTheDocument();
    expect(approvalCard.querySelector('details')).toBeNull();
    expect(approvalCard.querySelector('.diff-table')).not.toBeNull();

    const approveBtn = wb.getByRole('button', { name: /Approve & Continue/i });
    expect(approveBtn).toHaveTextContent('Approve');
    fireEvent.click(approveBtn);
    expect(wbSpotlight).not.toHaveClass('is-active');

    // Pre-approval timeline auto-collapses when Approve starts post-approval tools, and stays toggleable
    expect(preToggleBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(preToggleBtn);
    expect(preToggleBtn).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(preToggleBtn);
    expect(preToggleBtn).toHaveAttribute('aria-expanded', 'false');

    // Approval card transitions to APPROVED and collapses diff inside <details>
    expect(within(approvalCard).getByText('APPROVED')).toBeInTheDocument();
    const collapsedDiff = approvalCard.querySelector('details');
    expect(collapsedDiff).not.toBeNull();
    expect(collapsedDiff).not.toHaveAttribute('open');

    // 4 post-approval steps * max (980 + 70) + 90 = 4,290ms worst-case jitter;
    // at 4400ms we are guaranteed inside 'streaming_response' (typewriter takes 4,510ms).
    act(() => {
      vi.advanceTimersByTime(4400);
    });

    // Post-approval timeline renders BELOW ApprovalCard
    const postTimelineEl = wbFrame.querySelector('[data-timeline="post"]') as HTMLElement;
    expect(postTimelineEl).not.toBeNull();
    expect(
      preTimelineEl.compareDocumentPosition(approvalCard) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
    expect(
      approvalCard.compareDocumentPosition(postTimelineEl) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);

    expect(within(postTimelineEl).getByText('Used 4 tools')).toBeInTheDocument();
    expect(wb.getByText('Streaming response...')).toBeInTheDocument();
    const proseEl = wbFrame.querySelector('.prose-ag') as HTMLElement;
    expect(proseEl).not.toBeNull();
    expect(proseEl.querySelector('.typing-caret')).not.toBeNull();

    // Complete typewriter streaming into phase === 'done'
    act(() => {
      vi.advanceTimersByTime(4800);
    });

    expect(wb.queryByText('Streaming response...')).toBeNull();
    expect(proseEl.querySelector('.typing-caret')).toBeNull();
    expect(
      within(proseEl).getByRole('heading', { level: 3, name: 'Rate Limiting Implemented' }),
    ).toBeInTheDocument();
    expect(wb.getAllByText(/18 passed in 0\.74s/i).length).toBeGreaterThan(0);
    expect(within(turnCard).getByText('14.2k tokens')).toBeInTheDocument();

    // Replay cleanly resets from done, and also cancels cleanly mid-stream
    const replayBtn = wb.getByRole('button', { name: 'Replay Coding Agent workflow' });
    fireEvent.click(replayBtn);
    expect(
      wb.getByText('Click composer below to run 14 sandboxed tools, web search & diff approval.'),
    ).toBeInTheDocument();

    // Re-run up to streaming_response and cancel mid-stream via Replay
    fireEvent.click(
      wb.getByRole('button', { name: /Workbench engineering prompt composer/i }),
    );
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    fireEvent.click(wb.getByRole('button', { name: /^Send$/i }));
    act(() => {
      vi.advanceTimersByTime(12000);
    });
    fireEvent.click(wb.getByRole('button', { name: /Approve & Continue/i }));
    act(() => {
      vi.advanceTimersByTime(4400);
    });
    expect(wb.getByText('Streaming response...')).toBeInTheDocument();

    fireEvent.click(wb.getByRole('button', { name: 'Replay Coding Agent workflow' }));
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(wb.queryByText('Streaming response...')).toBeNull();
    expect(wbFrame.querySelector('.prose-ag')).toBeNull();
    expect(wbFrame.querySelector('.typing-caret')).toBeNull();
    expect(
      wb.getByText('Click composer below to run 14 sandboxed tools, web search & diff approval.'),
    ).toBeInTheDocument();
  });

  it('renders WorkbenchSlide with icon-only Replay, inline non-overhanging guide tips, concise copy, and responsive Send/metadata', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Start Interactive Tour/i }));

    const wbFrame = document.querySelector('[data-block-id="app-workbench"]') as HTMLElement;
    expect(wbFrame).not.toBeNull();
    const wb = within(wbFrame);
    expect(wbFrame.querySelectorAll('.-top-7').length).toBe(0);

    expect(
      wb.getByText('Click composer below to run 14 sandboxed tools, web search & diff approval.'),
    ).toBeInTheDocument();

    const composerTip = wb.getByText('Click to type prompt').closest('.guide-pointer-tip');
    expect(composerTip).not.toBeNull();
    expect(composerTip).not.toHaveClass('absolute');
    expect(composerTip).not.toHaveClass('-top-7');
    expect(composerTip).toHaveClass('guide-focus');
    expect(wbFrame.querySelector('.wb-composer')?.contains(composerTip!)).toBe(true);

    const webSearchSpan = wb.getByText('Web Search On').closest('span.hidden');
    expect(webSearchSpan).not.toBeNull();
    expect(webSearchSpan).toHaveClass('sm:inline-flex');

    const sendBtn = wb.getByRole('button', { name: 'Send' });
    expect(sendBtn).toHaveAttribute('aria-label', 'Send');
    expect(sendBtn).toHaveAttribute('title', 'Send');
    expect(sendBtn).toHaveClass('btn-icon-mobile');
    expect(sendBtn.querySelector('span.hidden.sm\\:inline')).toHaveTextContent('Send');

    fireEvent.click(
      wb.getByRole('button', { name: /Workbench engineering prompt composer/i }),
    );
    act(() => {
      vi.advanceTimersByTime(1500);
    });

    const sendTip = wb.getByText('Click Send to run agent').closest('.guide-pointer-tip');
    expect(sendTip).not.toBeNull();
    expect(sendTip).not.toHaveClass('absolute');
    expect(sendTip).not.toHaveClass('-top-7');
    expect(sendTip).toHaveClass('guide-focus');
    expect(wbFrame.querySelectorAll('.-top-7').length).toBe(0);

    fireEvent.click(sendBtn);
    act(() => {
      vi.advanceTimersByTime(12000);
    });
    fireEvent.click(wb.getByRole('button', { name: /Approve & Continue/i }));
    act(() => {
      vi.advanceTimersByTime(9500);
    });

    const replayBtn = wb.getByRole('button', { name: 'Replay Coding Agent workflow' });
    expect(replayBtn).toHaveClass('chrome-btn', 'chrome-btn-icon');
    expect(replayBtn).toHaveAttribute('aria-label', 'Replay Coding Agent workflow');
    expect(replayBtn).toHaveAttribute('title', 'Replay');
    expect(replayBtn).not.toHaveTextContent('Replay');
  });

  it('runs No-Code AI App Studio Visual Edit -> Click KPI -> Apply Edit with skeleton & DOM morph', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '2. No-Code App Studio' }));
    expect(document.querySelectorAll('.mission-bar').length).toBe(0);

    const studioSpotlight = document
      .querySelector('[data-block-id="app-studio"] .guide-spotlight-backdrop');
    expect(studioSpotlight).toHaveClass('is-active');

    fireEvent.click(screen.getByRole('button', { name: /Visual Edit/i }));
    expect(screen.getByText('EDITING')).toBeInTheDocument();

    const kpiBlock = document.getElementById('studioKpiBlock');
    expect(kpiBlock).not.toBeNull();
    fireEvent.click(kpiBlock!);

    fireEvent.click(screen.getByRole('button', { name: /Apply Edit/i }));
    expect(kpiBlock).toHaveAttribute('aria-busy', 'true');
    expect(studioSpotlight).not.toHaveClass('is-active');

    // 6 patch steps * max (680 + 55) + 70 = 4,480ms worst-case jitter
    act(() => {
      vi.advanceTimersByTime(5500);
    });

    expect(screen.getByText('1.2h (2 Near SLA)')).toBeInTheDocument();
    expect(screen.getByText('Synced')).toBeInTheDocument();
    expect(screen.getByText('Applied 6 actions')).toBeInTheDocument();
  });

  it('runs Agent Eval Harness Question -> Expected -> AI Review -> Save T005 -> Run 5x Suite flow', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '3. Use Agent to Improve Agent' }));
    expect(document.querySelectorAll('.mission-bar').length).toBe(0);

    const askFrame = document.querySelector('[data-block-id="app-askask"]') as HTMLElement;
    expect(askFrame).not.toBeNull();
    expect(askFrame.querySelectorAll('input, textarea').length).toBe(0);

    const askWithin = within(askFrame);
    const askSpotlight = askFrame.querySelector('.guide-spotlight-backdrop');
    expect(askSpotlight).toHaveClass('is-active');

    const qTip = askWithin.getByText('Click to auto-fill question').closest('.guide-pointer-tip');
    expect(qTip).toHaveClass('guide-focus');

    const askSendBtn = askWithin.getByRole('button', { name: /^Send$/i });
    expect(askSendBtn).toBeDisabled();

    const qComposer = askWithin.getByRole('button', { name: /1\. Tester Question/i });
    expect(qComposer).toHaveAttribute('aria-disabled', 'false');
    fireEvent.click(qComposer);

    expect(askSpotlight).not.toHaveClass('is-active');
    expect(askFrame.querySelector('.typing-caret')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(askSpotlight).toHaveClass('is-active');
    expect(askFrame.querySelector('.typing-caret')).toBeNull();
    expect(
      askWithin.getByText('Click Send').closest('.guide-pointer-tip'),
    ).toHaveClass('guide-focus');
    expect(askSendBtn).not.toBeDisabled();
    fireEvent.click(askSendBtn);

    expect(askWithin.getByText(/Enterprise Chatbot:/i)).toBeInTheDocument();
    expect(askSpotlight).toHaveClass('is-active');
    expect(
      askWithin.getByText('Click to auto-fill rubric').closest('.guide-pointer-tip'),
    ).toHaveClass('guide-focus');

    const expComposer = askWithin.getByRole('button', { name: /Expected Answer \/ Rubric/i });
    expect(expComposer).toHaveAttribute('aria-disabled', 'false');
    fireEvent.click(expComposer);

    expect(askSpotlight).not.toHaveClass('is-active');
    expect(askFrame.querySelector('.typing-caret')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1500);
    });

    expect(askSpotlight).toHaveClass('is-active');
    expect(askFrame.querySelector('.typing-caret')).toBeNull();
    expect(
      askWithin.getByText('Run AI Judge').closest('.guide-pointer-tip'),
    ).toHaveClass('guide-focus');

    fireEvent.click(askWithin.getByRole('button', { name: /^AI Review$/i }));
    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(askWithin.getByText('PASS 1.0')).toBeInTheDocument();
    expect(askWithin.getByText(/Judge verified 5-day carry-over cap/i)).toBeInTheDocument();

    fireEvent.click(askWithin.getByRole('button', { name: /^Save T005$/i }));
    expect(askWithin.getByText('T005 (New)')).toBeInTheDocument();

    fireEvent.click(askWithin.getByRole('button', { name: /^Run 5x Suite$/i }));
    // 5 outcomes * max 519ms = 2,595ms worst-case jitter
    act(() => {
      vi.advanceTimersByTime(3200);
    });

    expect(askWithin.getByRole('button', { name: /^Completed 5x$/i })).toBeInTheDocument();
    expect(askWithin.getByText('80.0%')).toBeInTheDocument();
    expect(askWithin.getByText('100%')).toBeInTheDocument();
    expect(askWithin.getByText('60.0%')).toBeInTheDocument();
    expect(askWithin.getByText(/FLAKY 0\.8/i)).toBeInTheDocument();
    expect(askWithin.getByText(/FAIL 0\.2/i)).toBeInTheDocument();
  });

  it('runs Computer-Use Agent Visual QA with px cursor updates, #cuaRipple on arrival, and contact sheet summary', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '4. Computer-Use Agent' }));
    expect(document.querySelectorAll('.mission-bar').length).toBe(0);

    const cuaSpotlight = document
      .querySelector('[data-block-id="app-cua"] .guide-spotlight-backdrop');
    expect(cuaSpotlight).toHaveClass('is-active');

    fireEvent.click(screen.getByRole('button', { name: /CUA request composer/i }));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    const cuaSendBtn = screen
      .getAllByRole('button', { name: /^Send$/i })
      .find((btn) => !btn.hasAttribute('disabled'));
    expect(cuaSendBtn).toBeDefined();
    fireEvent.click(cuaSendBtn!);
    expect(cuaSpotlight).not.toHaveClass('is-active');

    // Mid-run check after launch + vision + first moveCursorTo(f1) arrival
    act(() => {
      vi.advanceTimersByTime(1500);
    });

    const cursorEl = document.querySelector('.sim-cursor') as HTMLElement | null;
    expect(cursorEl).not.toBeNull();
    expect(cursorEl).toHaveClass('active');
    expect(cursorEl!.querySelector('.sim-cursor-halo')).not.toBeNull();
    expect(cursorEl!.style.left).toMatch(/^\d+px$/);
    expect(cursorEl!.style.top).toMatch(/^\d+px$/);
    expect(cursorEl!.style.left).not.toBe('50%');
    expect(cursorEl!.style.top).not.toBe('50%');

    const initialRipple = document.getElementById('cuaRipple');
    expect(initialRipple).not.toBeNull();

    // Advance past worst-case total CUA duration (~5,190ms total)
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(cursorEl!.style.left).toBe('340px');
    expect(cursorEl!.style.top).toBe('225px');

    const finalRipple = document.getElementById('cuaRipple');
    expect(finalRipple).not.toBeNull();
    expect(finalRipple!.style.left).toBe('340px');
    expect(finalRipple!.style.top).toBe('225px');

    expect(screen.getByText(/BUG CAUGHT:/i)).toBeInTheDocument();
    expect(screen.getByText(/RunResponse · Visual QA Finished/i)).toBeInTheDocument();
    expect(screen.getByText('f05')).toBeInTheDocument();
    expect(screen.getByText('SAVED')).toBeInTheDocument();
  });

  it('switches No-Code AI App Studio to Drag-Crop Table via BrowserWindow chrome button and completes drag-crop flow', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '2. No-Code App Studio' }));
    fireEvent.click(screen.getByRole('button', { name: /Try Drag-Crop Demo/i }));
    expect(screen.getByRole('button', { name: /Switch to Block Click/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Visual Edit/i }));

    const tableBlock = document.getElementById('studioTableBlock');
    expect(tableBlock).not.toBeNull();

    fireEvent.pointerDown(tableBlock!, { button: 0, clientX: 20, clientY: 20 });
    fireEvent.pointerMove(window, { clientX: 160, clientY: 90 });
    fireEvent.pointerUp(window, { clientX: 160, clientY: 90 });

    fireEvent.click(screen.getByRole('button', { name: /Apply Edit/i }));
    act(() => {
      vi.advanceTimersByTime(5500);
    });

    expect(screen.getByText(/Recent Submissions · Search \+ Q4 Filter/i)).toBeInTheDocument();
    expect(screen.getByText('Applied 6 actions')).toBeInTheDocument();
  });

  it('switches Computer-Use Agent to Video Demo via BrowserWindow chrome button and completes recording flow', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '4. Computer-Use Agent' }));
    fireEvent.click(screen.getByRole('button', { name: /Switch to Video Demo/i }));
    expect(screen.getByRole('button', { name: /Switch to Visual QA/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /CUA request composer/i }));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    const cuaSendBtn = screen
      .getAllByRole('button', { name: /^Send$/i })
      .find((btn) => !btn.hasAttribute('disabled'));
    expect(cuaSendBtn).toBeDefined();
    fireEvent.click(cuaSendBtn!);

    act(() => {
      vi.advanceTimersByTime(6500);
    });

    const cursorEl = document.querySelector('.sim-cursor') as HTMLElement | null;
    expect(cursorEl).not.toBeNull();
    expect(cursorEl!.style.left).toBe('340px');
    expect(cursorEl!.style.top).toBe('225px');

    const finalRipple = document.getElementById('cuaRipple');
    expect(finalRipple).not.toBeNull();

    expect(screen.getByText(/RECORDED:/i)).toBeInTheDocument();
    expect(screen.getByText(/RunResponse · Release Demo Recorded/i)).toBeInTheDocument();
    expect(screen.getAllByText('ok: true').length).toBeGreaterThan(0);
  });

  it('renders dedicated /journey route with Timeline, Skills, and Education', () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/journey']}>
          <Routes>
            <Route path="/journey" element={<JourneyPage />} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByRole('heading', { name: 'My Journey' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Skills & Knowledge' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Education' })).toBeInTheDocument();
  });

  it('validates and submits ContactForm in local-preview mode, then unlocks AdminPage', async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <ContactForm />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.change(screen.getByLabelText(/Name/i), {
      target: { value: 'Jane Doe' },
    });
    fireEvent.change(screen.getByLabelText(/Email or LinkedIn/i), {
      target: { value: 'jane@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Message/i), {
      target: { value: 'Great ecosystem demo!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send Message/i }));

    expect(
      await screen.findByText(/Saved in Local Preview Mode|Message Sent/i),
    ).toBeInTheDocument();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <AdminPage />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.change(screen.getByLabelText(/Admin Passcode/i), {
      target: { value: 'demo' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Unlock Dashboard/i }));

    expect(
      await screen.findByText(/Jane Doe/i),
    ).toBeInTheDocument();
  });

  it('uses DuoPaneLayout upper-lower mobile auto-scroll, icon-only chrome controls, and non-blocking Apply Edit bar in StudioSlide', () => {
    vi.useFakeTimers();
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(max-width: 767px)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    try {
      render(
        <ThemeProvider>
          <MemoryRouter>
            <Home />
          </MemoryRouter>
        </ThemeProvider>,
      );

      fireEvent.click(screen.getByRole('button', { name: '2. No-Code App Studio' }));

      const studioSlide = document.querySelector('[data-block-id="slide-app-studio"]') as HTMLElement;
      const studioFrame = document.querySelector('[data-block-id="app-studio"]') as HTMLElement;
      expect(studioSlide).toHaveClass('is-active');

      const slideScrollTo = vi.fn();
      studioSlide.scrollTo = slideScrollTo;
      studioSlide.getBoundingClientRect = () => ({ top: 0, left: 0, right: 360, bottom: 700, width: 360, height: 700, x: 0, y: 0, toJSON: () => ({}) });

      const upperPane = studioFrame.querySelector('[data-pane="upper"]') as HTMLElement | null;
      const lowerPane = studioFrame.querySelector('[data-pane="lower"]') as HTMLElement | null;
      expect(upperPane).not.toBeNull();
      expect(lowerPane).not.toBeNull();
      upperPane!.getBoundingClientRect = () => ({ top: 0, left: 0, right: 360, bottom: 220, width: 360, height: 220, x: 0, y: 0, toJSON: () => ({}) });
      lowerPane!.getBoundingClientRect = () => ({ top: 320, left: 0, right: 360, bottom: 680, width: 360, height: 360, x: 0, y: 320, toJSON: () => ({}) });

      // Initial mount must NOT auto-scroll
      act(() => {
        vi.runAllTimers();
      });
      expect(slideScrollTo).not.toHaveBeenCalled();

      // Mode toggle chrome button collapses text on < 640px
      const studioWithin = within(studioFrame);
      const toggleBtn = studioWithin.getByRole('button', { name: 'Try Drag-Crop Demo' });
      expect(toggleBtn).toHaveClass('chrome-btn', 'btn-icon-mobile');
      expect(toggleBtn).toHaveAttribute('title', 'Try Drag-Crop Demo');
      expect(toggleBtn.querySelector('span.hidden.sm\\:inline')).toHaveTextContent('Try Drag-Crop Demo');

      // Concise App Builder copy
      expect(
        studioWithin.getByText(/Toggle/i),
      ).toBeInTheDocument();
      expect(
        studioWithin.getByText(/to click KPI Metrics or drag-crop Submissions Table\./i),
      ).toBeInTheDocument();

      // Step 0 -> 1 (Visual Edit) scrolls to lower pane (Live Preview)
      fireEvent.click(studioWithin.getByRole('button', { name: /Visual Edit/i }));
      act(() => {
        vi.runAllTimers();
      });
      expect(slideScrollTo).toHaveBeenLastCalledWith({ top: 308, behavior: 'smooth' });

      // Step 1 -> 2 (Click KPI) keeps Apply Edit bar in normal flow on mobile (non-blocking)
      fireEvent.click(document.getElementById('studioKpiBlock')!);
      const applyBtn = studioWithin.getByRole('button', { name: /Apply Edit/i });
      const applyBar = applyBtn.closest('.ag-animate-msg-enter') as HTMLElement;
      expect(applyBar).not.toBeNull();
      expect(applyBar).not.toHaveClass('absolute');
      expect(applyBar).toHaveClass('shrink-0', 'md:absolute', 'rounded-lg', 'border');

      // Step 2 -> 3 (Apply Edit) scrolls to upper pane (Builder Agent trace)
      fireEvent.click(applyBtn);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      expect(slideScrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });

      // Step 3 -> 4 (Patch finished) scrolls back to lower pane (Live Preview) & shows tight completion copy
      act(() => {
        vi.advanceTimersByTime(5500);
      });
      act(() => {
        vi.runAllTimers();
      });
      expect(studioWithin.getByText('Live preview updated.')).toBeInTheDocument();
      expect(slideScrollTo).toHaveBeenLastCalledWith({ top: 308, behavior: 'smooth' });

      // Icon-only ReplayIconButton returns to upper pane on click
      const replayBtn = studioWithin.getByRole('button', { name: 'Replay Studio mission' });
      expect(replayBtn).toHaveClass('chrome-btn', 'chrome-btn-icon');
      expect(replayBtn).toHaveAttribute('title', 'Replay');
      expect(replayBtn.textContent).toBe('');

      fireEvent.click(replayBtn);
      act(() => {
        vi.runAllTimers();
      });
      expect(slideScrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia,
      });
    }
  });

  it('uses DuoPaneLayout mobile auto-scroll on Save T005 / Replay and icon-only controls in AskAskSlide', () => {
    vi.useFakeTimers();
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(max-width: 767px)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    try {
      render(
        <ThemeProvider>
          <MemoryRouter>
            <Home />
          </MemoryRouter>
        </ThemeProvider>,
      );

      fireEvent.click(screen.getByRole('button', { name: '3. Use Agent to Improve Agent' }));

      const askSlide = document.querySelector('[data-block-id="slide-agent-eval"]') as HTMLElement;
      const askFrame = document.querySelector('[data-block-id="app-askask"]') as HTMLElement;
      expect(askSlide).toHaveClass('is-active');

      const slideScrollTo = vi.fn();
      askSlide.scrollTo = slideScrollTo;
      askSlide.getBoundingClientRect = () => ({ top: 0, left: 0, right: 360, bottom: 700, width: 360, height: 700, x: 0, y: 0, toJSON: () => ({}) });

      const upperPane = askFrame.querySelector('[data-pane="upper"]') as HTMLElement | null;
      const lowerPane = askFrame.querySelector('[data-pane="lower"]') as HTMLElement | null;
      expect(upperPane).not.toBeNull();
      expect(lowerPane).not.toBeNull();
      upperPane!.getBoundingClientRect = () => ({ top: 0, left: 0, right: 360, bottom: 320, width: 360, height: 320, x: 0, y: 0, toJSON: () => ({}) });
      lowerPane!.getBoundingClientRect = () => ({ top: 340, left: 0, right: 360, bottom: 680, width: 360, height: 340, x: 0, y: 340, toJSON: () => ({}) });

      act(() => {
        vi.runAllTimers();
      });
      expect(slideScrollTo).not.toHaveBeenCalled();

      const askWithin = within(askFrame);
      const sendBtn = askWithin.getByRole('button', { name: /^Send$/i });
      expect(sendBtn).toHaveClass('btn', 'btn-sm', 'btn-primary', 'btn-icon-mobile');
      expect(sendBtn).toHaveAttribute('aria-label', 'Send');
      expect(sendBtn).toHaveAttribute('title', 'Send');
      expect(sendBtn.querySelector('span.hidden.sm\\:inline')).toHaveTextContent('Send');

      fireEvent.click(askWithin.getByRole('button', { name: /1\. Tester Question/i }));
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      fireEvent.click(sendBtn);

      fireEvent.click(askWithin.getByRole('button', { name: /Expected Answer \/ Rubric/i }));
      act(() => {
        vi.advanceTimersByTime(1500);
      });
      fireEvent.click(askWithin.getByRole('button', { name: /^AI Review$/i }));
      act(() => {
        vi.advanceTimersByTime(700);
      });

      // Phases 0..3 stay on upper pane, so no scrollTo yet
      expect(slideScrollTo).not.toHaveBeenCalled();

      // Save T005 (phase 3 -> 4) scrolls to lower pane (Developer Regression Suite)
      fireEvent.click(askWithin.getByRole('button', { name: /^Save T005$/i }));
      act(() => {
        vi.runAllTimers();
      });
      expect(slideScrollTo).toHaveBeenLastCalledWith({ top: 328, behavior: 'smooth' });

      // Icon-only ReplayIconButton scrolls back to upper pane (Tester Playground)
      const replayBtn = askWithin.getByRole('button', { name: 'Replay Agent Eval workflow' });
      expect(replayBtn).toHaveClass('chrome-btn', 'chrome-btn-icon');
      expect(replayBtn).toHaveAttribute('title', 'Replay');
      expect(replayBtn.textContent).toBe('');

      fireEvent.click(replayBtn);
      act(() => {
        vi.runAllTimers();
      });
      expect(slideScrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia,
      });
    }
  });

  it('uses DuoPaneLayout mobile auto-scroll (lower on Send, brief hold on done then upper RunResponse), inline composer guide, and icon-only controls in ComputerUseSlide', () => {
    vi.useFakeTimers();
    const originalMatchMedia = window.matchMedia;
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(max-width: 767px)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    try {
      render(
        <ThemeProvider>
          <MemoryRouter>
            <Home />
          </MemoryRouter>
        </ThemeProvider>,
      );

      fireEvent.click(screen.getByRole('button', { name: '4. Computer-Use Agent' }));

      const cuaSlide = document.querySelector('[data-block-id="slide-computer-use"]') as HTMLElement;
      const cuaFrame = document.querySelector('[data-block-id="app-cua"]') as HTMLElement;
      expect(cuaSlide).toHaveClass('is-active');

      const slideScrollTo = vi.fn();
      cuaSlide.scrollTo = slideScrollTo;
      cuaSlide.getBoundingClientRect = () => ({
        top: 0,
        left: 0,
        right: 360,
        bottom: 700,
        width: 360,
        height: 700,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const upperPane = cuaFrame.querySelector('[data-pane="upper"]') as HTMLElement | null;
      const lowerPane = cuaFrame.querySelector('[data-pane="lower"]') as HTMLElement | null;
      expect(upperPane).not.toBeNull();
      expect(lowerPane).not.toBeNull();
      upperPane!.getBoundingClientRect = () => ({
        top: 0,
        left: 0,
        right: 360,
        bottom: 260,
        width: 360,
        height: 260,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });
      lowerPane!.getBoundingClientRect = () => ({
        top: 300,
        left: 0,
        right: 360,
        bottom: 620,
        width: 360,
        height: 320,
        x: 0,
        y: 300,
        toJSON: () => ({}),
      });

      // Initial mount must NOT auto-scroll
      act(() => {
        vi.runAllTimers();
      });
      expect(slideScrollTo).not.toHaveBeenCalled();

      const cuaWithin = within(cuaFrame);

      // Zero overhanging -top-7 badges and inline guide inside .wb-composer
      expect(cuaFrame.querySelectorAll('.-top-7').length).toBe(0);
      const promptTip = cuaWithin.getByText('Click to type prompt').closest('.guide-pointer-tip');
      expect(promptTip).not.toBeNull();
      expect(promptTip).not.toHaveClass('absolute');
      expect(promptTip).not.toHaveClass('-top-7');
      expect(promptTip).toHaveClass('guide-focus');
      expect(cuaFrame.querySelector('.wb-composer')?.contains(promptTip!)).toBe(true);

      // Concise idle helper text & responsive Virtual Screen title
      expect(
        cuaWithin.getByText('Click composer below to run CUA QA or record demo.'),
      ).toBeInTheDocument();
      expect(cuaWithin.getByText('Virtual Screen')).toHaveClass('sm:hidden');
      expect(cuaWithin.getByText('Virtual Browser Screen (1280x800)')).toHaveClass(
        'hidden',
        'sm:inline',
      );

      // Responsive scenario toggle & Send button collapse text below 640px
      const toggleBtn = cuaWithin.getByRole('button', { name: 'Switch to Video Demo' });
      expect(toggleBtn).toHaveClass('chrome-btn', 'btn-icon-mobile');
      expect(toggleBtn).toHaveAttribute('title', 'Switch to Video Demo');
      expect(toggleBtn.querySelector('span.hidden.sm\\:inline')).toHaveTextContent(
        'Switch to Video Demo',
      );

      const sendBtn = cuaWithin.getByRole('button', { name: /^Send$/i });
      expect(sendBtn).toHaveClass('btn', 'btn-sm', 'btn-primary', 'btn-icon-mobile');
      expect(sendBtn).toHaveAttribute('aria-label', 'Send');
      expect(sendBtn).toHaveAttribute('title', 'Send');
      expect(sendBtn.querySelector('span.hidden.sm\\:inline')).toHaveTextContent('Send');

      // Activate composer -> inline Send guide inside .wb-composer
      fireEvent.click(cuaWithin.getByRole('button', { name: /CUA request composer/i }));
      act(() => {
        vi.advanceTimersByTime(2000);
      });

      const sendTip = cuaWithin.getByText('Click Send').closest('.guide-pointer-tip');
      expect(sendTip).not.toBeNull();
      expect(sendTip).not.toHaveClass('absolute');
      expect(sendTip).not.toHaveClass('-top-7');
      expect(sendTip).toHaveClass('guide-focus');
      expect(cuaFrame.querySelector('.wb-composer')?.contains(sendTip!)).toBe(true);
      expect(cuaFrame.querySelectorAll('.-top-7').length).toBe(0);

      // Click Send -> immediately scrolls to lower Virtual Screen
      fireEvent.click(sendBtn);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      expect(slideScrollTo).toHaveBeenCalledTimes(1);
      expect(slideScrollTo).toHaveBeenLastCalledWith({ top: 288, behavior: 'smooth' });

      // Advance to completion (deterministic 4510ms with random=0) -> holds lower briefly (~750ms)
      act(() => {
        vi.advanceTimersByTime(4540);
      });
      expect(cuaWithin.getByText(/BUG CAUGHT:/i)).toBeInTheDocument();
      expect(cuaWithin.getByText(/RunResponse · Visual QA Finished/i)).toBeInTheDocument();
      expect(cuaWithin.getByText('f05')).toBeInTheDocument();
      expect(slideScrollTo).toHaveBeenCalledTimes(1);

      // After ~750ms hold, auto-scrolls back to upper RunResponse summary
      act(() => {
        vi.advanceTimersByTime(800);
      });
      act(() => {
        vi.runAllTimers();
      });
      expect(slideScrollTo).toHaveBeenCalledTimes(2);
      expect(slideScrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });

      // Icon-only ReplayIconButton
      const replayBtn = cuaWithin.getByRole('button', { name: 'Replay CUA scenario' });
      expect(replayBtn).toHaveClass('chrome-btn', 'chrome-btn-icon');
      expect(replayBtn).toHaveAttribute('title', 'Replay');
      expect(replayBtn.textContent).toBe('');

      // Replay while holding 'lower' at done cancels timer & resets back to 'upper'
      fireEvent.click(replayBtn);
      fireEvent.click(cuaWithin.getByRole('button', { name: /CUA request composer/i }));
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      fireEvent.click(cuaWithin.getByRole('button', { name: /^Send$/i }));
      act(() => {
        vi.advanceTimersByTime(4550);
      });
      expect(slideScrollTo).toHaveBeenCalledTimes(3);
      expect(slideScrollTo).toHaveBeenLastCalledWith({ top: 288, behavior: 'smooth' });

      fireEvent.click(cuaWithin.getByRole('button', { name: 'Replay CUA scenario' }));
      act(() => {
        vi.runAllTimers();
      });
      expect(slideScrollTo).toHaveBeenCalledTimes(4);
      expect(slideScrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });
    } finally {
      randomSpy.mockRestore();
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia,
      });
    }
  });

  it('elevates StudioSlide active targets, tips, and mobile step 2 Apply Edit bar above .guide-spotlight-backdrop with guide-focus', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '2. No-Code App Studio' }));

    const studioFrame = document.querySelector('[data-block-id="app-studio"]') as HTMLElement;
    expect(studioFrame).not.toBeNull();
    const studioWithin = within(studioFrame);
    const spotlight = studioFrame.querySelector('.guide-spotlight-backdrop');
    expect(spotlight).toHaveClass('is-active');

    // Step 0: Visual Edit button + Click Visual Edit tip
    const visualEditBtn = studioWithin.getByRole('button', { name: /Visual Edit/i });
    const visualEditTip = studioWithin.getByText('Click Visual Edit').closest('.guide-pointer-tip');
    expect(visualEditBtn).toHaveClass('target-ring', 'guide-focus');
    expect(visualEditTip).toHaveClass('guide-pointer-tip', 'guide-focus');

    // Step 1 (click_kpi): #studioKpiBlock + Click KPI block tip
    fireEvent.click(visualEditBtn);
    expect(spotlight).toHaveClass('is-active');
    const kpiBlock = document.getElementById('studioKpiBlock');
    const kpiTip = studioWithin.getByText('Click KPI block').closest('.guide-pointer-tip');
    expect(kpiBlock).toHaveClass('target-ring', 'guide-focus');
    expect(kpiTip).toHaveClass('guide-pointer-tip', 'guide-focus');

    // Step 1 (crop_table): #studioTableBlock + Drag across table tip
    fireEvent.click(studioWithin.getByRole('button', { name: /Try Drag-Crop Demo/i }));
    fireEvent.click(studioWithin.getByRole('button', { name: /Visual Edit/i }));
    const tableBlock = document.getElementById('studioTableBlock');
    const tableTip = studioWithin.getByText('Drag across table').closest('.guide-pointer-tip');
    expect(tableBlock).toHaveClass('target-ring', 'guide-focus');
    expect(tableTip).toHaveClass('guide-pointer-tip', 'guide-focus');

    // Switch back to click_kpi and advance to Step 2
    fireEvent.click(studioWithin.getByRole('button', { name: /Switch to Block Click/i }));
    fireEvent.click(studioWithin.getByRole('button', { name: /Visual Edit/i }));
    fireEvent.click(document.getElementById('studioKpiBlock')!);
    expect(spotlight).toHaveClass('is-active');

    // Step 2: Apply Edit bar has relative + guide-focus (for <768px mobile flow),
    // and both Click Apply tip and Apply Edit button carry guide-focus.
    const applyBtn = studioWithin.getByRole('button', { name: /Apply Edit/i });
    const applyBar = applyBtn.closest('.ag-animate-msg-enter') as HTMLElement;
    const applyTip = studioWithin.getByText('Click Apply').closest('.guide-pointer-tip');

    expect(applyBar).not.toBeNull();
    expect(applyBar).toHaveClass('relative', 'guide-focus', 'md:absolute', 'z-20');
    expect(applyBar).not.toHaveClass('absolute');
    expect(applyTip).toHaveClass('guide-pointer-tip', 'guide-focus');
    expect(applyBtn).toHaveClass('target-ring', 'guide-focus');
  });

  it('contains zero native <input> or <textarea> elements across all 4 app simulators and supports label click & keyboard Enter/Space in AskAskSlide', () => {
    vi.useFakeTimers();

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </ThemeProvider>,
    );

    const appBlockIds = ['app-workbench', 'app-studio', 'app-askask', 'app-cua'];
    for (const blockId of appBlockIds) {
      const frame = document.querySelector(`[data-block-id="${blockId}"]`) as HTMLElement | null;
      expect(frame).not.toBeNull();
      expect(frame!.querySelectorAll('input, textarea').length).toBe(0);
    }

    fireEvent.click(screen.getByRole('button', { name: '3. Use Agent to Improve Agent' }));
    const askFrame = document.querySelector('[data-block-id="app-askask"]') as HTMLElement;
    const askWithin = within(askFrame);

    // Clicking the Question label triggers click-to-type identically to clicking the box
    fireEvent.click(askWithin.getByText('1. Tester Question'));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(
      askWithin.getByText('Can unused annual leave carry over past Q1?'),
    ).toBeInTheDocument();

    fireEvent.click(askWithin.getByRole('button', { name: /^Send$/i }));

    // Keyboard Enter on Expected Rubric role="button" triggers click-to-type
    const expComposer = askWithin.getByRole('button', { name: /Expected Answer \/ Rubric/i });
    fireEvent.keyDown(expComposer, { key: 'Enter' });
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(
      askWithin.getByText(
        'State 5-day carry-over cap to Mar 31 and reference Self-Service Portal sign-off.',
      ),
    ).toBeInTheDocument();
  });
});
