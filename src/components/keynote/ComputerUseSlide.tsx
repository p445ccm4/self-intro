import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Send,
} from 'lucide-react';
import { BrowserWindow } from './BrowserWindow';
import { useTypewriter } from './useTypewriter';
import { trackEvent } from '../../services/telemetry';

type CuaScenarioId = 'qa' | 'video';

interface CuaScenario {
  id: CuaScenarioId;
  tabLabel: string;
  prompt: string;
  title: string;
  url: string;
  f1Label: string;
  f1Val: string;
  f2Label: string;
  f2Val: string;
  f3Init: string;
  f3Val: string;
  btnText: string;
  resultText: string;
  resultTag: string;
  isBug: boolean;
  summaryTitle: string;
  summaryDetail: string;
}

const CUA_SCENARIOS: Record<CuaScenarioId, CuaScenario> = {
  qa: {
    id: 'qa',
    tabLabel: '1. Perform Visual QA',
    prompt:
      'Perform visual QA on Expense Portal: submit an $18,500 claim and verify VP approval guard.',
    title: 'Expense Claim Portal · Staging',
    url: '/claims/new',
    f1Label: 'Purpose:',
    f1Val: 'Q4 Executive Summit',
    f2Label: 'Amount:',
    f2Val: '$18,500 (Policy Cap: $10,000)',
    f3Init: 'Receipt: None attached',
    f3Val: 'Receipt: summit_invoice.pdf',
    btnText: 'Submit Claim',
    resultText: 'BUG CAUGHT: Over-limit $18,500 submitted without VP warning + HTTP 500',
    resultTag: 'ok: false',
    isBug: true,
    summaryTitle: 'Visual QA Finished (ok: false)',
    summaryDetail:
      'Caught missing VP approval warning on $18,500 & captured HTTP 500. Sent Teams QA Alert + signed PNGs.',
  },
  video: {
    id: 'video',
    tabLabel: '2. Record New Feature Video',
    prompt:
      'Record a 1280x800 feature demo video & contact sheet for the new SLA Alert Banner.',
    title: 'Team Policy Tracker · Live Preview',
    url: '/dashboard?feature=sla-banner',
    f1Label: 'Filter:',
    f1Val: 'Q4 SLA Breaches (> 2h)',
    f2Label: 'Banner Rule:',
    f2Val: 'Auto-escalate to People Ops',
    f3Init: 'Export Format: GIF + MP4',
    f3Val: 'Export Format: 412 KB GIF + MP4',
    btnText: 'Publish Demo',
    resultText: 'RECORDED: Clean 412 KB GIF + 6-frame contact-sheet.png uploaded to GCS',
    resultTag: 'ok: true',
    isBug: false,
    summaryTitle: 'Release Demo Recorded (ok: true)',
    summaryDetail:
      'Captured smooth cursor walkthrough, transcoded 412 KB GIF + MP4 + contact-sheet.png & queued Teams Release Card.',
  },
};

const SCENARIO_ORDER: CuaScenarioId[] = ['qa', 'video'];
const FRAMES = ['f00', 'f01', 'f02', 'f03', 'f04', 'f05'];

export const ComputerUseSlide = () => {
  const [scenarioId, setScenarioId] = useState<CuaScenarioId>('qa');
  const [typedPrompt, setTypedPrompt] = useState('');
  const [isTypingPrompt, setIsTypingPrompt] = useState(false);
  const [promptReady, setPromptReady] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');
  const [coachVisible, setCoachVisible] = useState(true);
  const [coachText, setCoachText] = useState('Step 1: Click the composer box below');

  const [chatSteps, setChatSteps] = useState<{ label: string; status: string }[]>([]);
  const [recState, setRecState] = useState<'STANDBY' | 'REC · LIVE' | 'SAVED'>('STANDBY');
  const [activeField, setActiveField] = useState<0 | 1 | 2 | 3>(0);
  const [f1Display, setF1Display] = useState('');
  const [f2Display, setF2Display] = useState('');
  const [f3Display, setF3Display] = useState('');
  const [showBanner, setShowBanner] = useState(false);

  const [cursorActive, setCursorActive] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: string; y: string }>({ x: '50%', y: '50%' });
  const [ripplePos, setRipplePos] = useState<{ x: string; y: string; key: number } | null>(null);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const f1Ref = useRef<HTMLDivElement | null>(null);
  const f2Ref = useRef<HTMLDivElement | null>(null);
  const f3Ref = useRef<HTMLSpanElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const chatStreamRef = useRef<HTMLDivElement | null>(null);

  const timersRef = useRef<number[]>([]);
  const { start: startPromptTypewriter, cancel: cancelPromptTypewriter } = useTypewriter();
  const { start: startFieldTypewriter, cancel: cancelFieldTypewriter } = useTypewriter();

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      cancelPromptTypewriter();
      cancelFieldTypewriter();
    };
  }, [clearTimers, cancelPromptTypewriter, cancelFieldTypewriter]);

  useEffect(() => {
    if (chatStreamRef.current) {
      chatStreamRef.current.scrollTop = chatStreamRef.current.scrollHeight;
    }
  }, [chatSteps, phase]);

  const sc = CUA_SCENARIOS[scenarioId];

  const resetScenario = useCallback(
    (nextId: CuaScenarioId) => {
      clearTimers();
      cancelPromptTypewriter();
      cancelFieldTypewriter();
      const nextSc = CUA_SCENARIOS[nextId];
      setScenarioId(nextId);
      setTypedPrompt('');
      setIsTypingPrompt(false);
      setPromptReady(false);
      setPhase('idle');
      setCoachVisible(true);
      setCoachText('Step 1: Click the composer box below');
      setChatSteps([]);
      setRecState('STANDBY');
      setActiveField(0);
      setF1Display(`${nextSc.f1Label} (waiting...)`);
      setF2Display(`${nextSc.f2Label} (waiting...)`);
      setF3Display(nextSc.f3Init);
      setShowBanner(false);
      setCursorActive(false);
      setRipplePos(null);
    },
    [cancelFieldTypewriter, cancelPromptTypewriter, clearTimers],
  );

  // Sync initial screen field text on mount
  useEffect(() => {
    setF1Display(`${sc.f1Label} (waiting...)`);
    setF2Display(`${sc.f2Label} (waiting...)`);
    setF3Display(sc.f3Init);
  }, [sc.f1Label, sc.f2Label, sc.f3Init]);

  const moveCursorTo = useCallback(
    (
      targetEl: HTMLElement | null,
      fallbackPct: { x: string; y: string },
      onArrive: () => void,
    ) => {
      const canvas = canvasRef.current;
      let nextPos = fallbackPct;
      if (canvas && targetEl) {
        const cRect = canvas.getBoundingClientRect();
        const tRect = targetEl.getBoundingClientRect();
        if (cRect.width > 0 && cRect.height > 0 && tRect.width > 0 && tRect.height > 0) {
          const x = tRect.left - cRect.left + tRect.width * 0.5;
          const y = tRect.top - cRect.top + tRect.height * 0.5;
          nextPos = { x: `${x}px`, y: `${y}px` };
        }
      }
      setCursorPos(nextPos);
      schedule(() => {
        setRipplePos({ x: nextPos.x, y: nextPos.y, key: Date.now() + Math.random() });
        onArrive();
      }, 460);
    },
    [schedule],
  );

  const handleComposerActivate = () => {
    if (phase !== 'idle' || isTypingPrompt || promptReady) return;
    setIsTypingPrompt(true);
    setCoachText('Typing prompt...');
    startPromptTypewriter(
      sc.prompt,
      (slice) => setTypedPrompt(slice),
      () => {
        setIsTypingPrompt(false);
        setPromptReady(true);
        setCoachText('Step 2: Click "Send" to launch CUA');
      },
      15,
    );
  };

  const pushStep = (label: string, status: string) => {
    setChatSteps((prev) => [...prev, { label, status }]);
  };

  const handleSend = () => {
    if (phase !== 'idle' || !promptReady) return;
    setPhase('running');
    setCoachVisible(false);
    setRecState('REC · LIVE');
    setCursorActive(true);
    setChatSteps([{ label: 'Launch Chromium 1280x800', status: 'Ready' }]);
    trackEvent('interaction', 'cua_launch_run', { target: scenarioId });

    schedule(() => {
      pushStep('Gemini Vision · _EXTRACT_ELEMENTS_JS', '42 nodes');
      moveCursorTo(f1Ref.current, { x: '45%', y: '30%' }, () => {
        setActiveField(1);
        startFieldTypewriter(
          `${sc.f1Label} ${sc.f1Val}`,
          (slice) => setF1Display(slice),
          () => {
            setActiveField(0);
            pushStep('Mouse click + keyboard.type(field 1)', 'Done');
            moveCursorTo(f2Ref.current, { x: '45%', y: '48%' }, () => {
              setActiveField(2);
              startFieldTypewriter(
                `${sc.f2Label} ${sc.f2Val}`,
                (slice) => setF2Display(slice),
                () => {
                  setActiveField(0);
                  pushStep('Mouse click + keyboard.type(field 2)', 'Done');
                  moveCursorTo(f3Ref.current, { x: '35%', y: '66%' }, () => {
                    setActiveField(3);
                    setF3Display(sc.f3Val);
                    pushStep('Verify attachment / export format', 'Done');
                    schedule(() => {
                      setActiveField(0);
                      moveCursorTo(btnRef.current, { x: '84%', y: '66%' }, () => {
                        pushStep(`Mouse click(${sc.btnText})`, 'Done');
                        schedule(() => {
                          setShowBanner(true);
                          pushStep('Transcode .webm -> GIF + contact-sheet.png', '412 KB');
                          setRecState('SAVED');
                          setPhase('done');
                          trackEvent('interaction', 'cua_mission_complete', { target: scenarioId });
                        }, 360);
                      });
                    }, 260);
                  });
                },
                16,
              );
            });
          },
          16,
        );
      });
    }, 340);
  };

  return (
    <BrowserWindow
      url="https://workbench.internal.app/tools/computer-use-agent"
      usageNote="Headless Chromium + Gemini Vision"
      blockId="app-cua"
      blockName="Computer-Use Agent"
      filePath="src/components/keynote/ComputerUseSlide.tsx"
    >
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="mission-bar">
          <div className="keynote-tabs" role="tablist" aria-label="Computer-Use scenarios">
            {SCENARIO_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={scenarioId === id}
                disabled={phase === 'running' || isTypingPrompt}
                onClick={() => resetScenario(id)}
                className="keynote-tab"
              >
                <span>{CUA_SCENARIOS[id].tabLabel}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {coachVisible && (
              <span className="coach-cue">
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{coachText}</span>
              </span>
            )}
            {phase === 'done' && (
              <button
                type="button"
                onClick={() => resetScenario(scenarioId)}
                className="btn btn-sm btn-secondary btn-icon"
                aria-label="Replay CUA scenario"
                title="Replay CUA scenario"
              >
                <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[0.92fr_1.08fr]">
          {/* Left: Conversation */}
          <div className="border-b md:border-b-0 md:border-r border-bea-border bg-bea-surface-subtle flex flex-col min-h-0">
            <div
              ref={chatStreamRef}
              className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 flex flex-col gap-2"
            >
              {phase === 'idle' ? (
                <div className="text-xs text-bea-text-secondary m-auto text-center max-w-xs leading-relaxed">
                  Click the composer box below to type your QA or recording request, then click{' '}
                  <strong className="text-bea-text-strong">Send</strong> to watch CUA operate the
                  virtual browser on the right.
                </div>
              ) : (
                <>
                  <div className="self-end max-w-[85%] bg-solar-red text-white px-3 py-2 rounded-[10px] rounded-br-[3px] text-xs font-medium">
                    {sc.prompt}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {chatSteps.map((st, idx) => (
                      <div
                        key={`${st.label}-${idx}`}
                        className="px-2.5 py-1.5 rounded-md bg-bea-canvas border border-bea-border flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-bea-text-primary min-w-0 truncate">{st.label}</span>
                        <span className="inline-flex items-center gap-1 font-bold text-bea-emerald shrink-0 leading-none">
                          <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                          <span>{st.status}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  {phase === 'done' && (
                    <div
                      className={`rounded-lg border px-3 py-2.5 text-xs leading-relaxed ${
                        sc.isBug
                          ? 'border-solar-red/60 bg-solar-red/10'
                          : 'border-bea-emerald/50 bg-bea-emerald/10'
                      }`}
                    >
                      <strong className="text-bea-text-strong block mb-0.5">
                        {sc.summaryTitle}
                      </strong>
                      <span className="text-bea-text-primary">{sc.summaryDetail}</span>
                      <div className="grid grid-cols-6 gap-1 mt-2">
                        {FRAMES.map((frame, idx) => {
                          const isFinal = idx === FRAMES.length - 1;
                          return (
                            <div
                              key={frame}
                              className={`rounded border px-1 py-1 text-center text-xs bg-bea-canvas ${
                                isFinal
                                  ? sc.isBug
                                    ? 'border-solar-red text-solar-red font-bold'
                                    : 'border-bea-emerald text-bea-emerald font-bold'
                                  : 'border-solar-red/50 text-bea-text-secondary'
                              }`}
                            >
                              {frame}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="px-3 py-2 border-t border-bea-border bg-bea-surface-subtle flex items-center gap-2">
              <div
                role="button"
                tabIndex={0}
                aria-label="CUA request composer"
                onClick={handleComposerActivate}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleComposerActivate();
                  }
                }}
                className={`flex-1 min-h-[36px] rounded-lg border border-bea-border-strong bg-bea-canvas px-2.5 py-1.5 text-xs flex items-center overflow-hidden cursor-pointer ${
                  phase === 'idle' && !promptReady && !isTypingPrompt ? 'target-ring' : ''
                }`}
              >
                <span className={typedPrompt ? 'text-bea-text-primary' : 'text-bea-text-secondary'}>
                  {typedPrompt || 'Click here to ask CUA to QA or record demo...'}
                </span>
                {isTypingPrompt && <span className="typing-caret" aria-hidden="true" />}
              </div>

              <button
                type="button"
                disabled={!promptReady || phase !== 'idle'}
                onClick={handleSend}
                className={`btn btn-sm btn-primary ${
                  promptReady && phase === 'idle' ? 'target-ring' : ''
                }`}
              >
                <Send className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Send</span>
              </button>
            </div>
          </div>

          {/* Right: Virtual Browser Screen */}
          <div className="px-3.5 py-3 flex flex-col gap-2 min-h-0">
            <div className="flex items-center justify-between text-xs text-bea-text-secondary">
              <span>Virtual Browser Screen (1280x800)</span>
              <span
                className={`inline-flex items-center gap-1.5 font-bold leading-none ${
                  recState === 'REC · LIVE'
                    ? 'text-solar-red'
                    : recState === 'SAVED'
                      ? 'text-bea-emerald'
                      : 'text-bea-text-secondary'
                }`}
              >
                <span
                  className={`size-2 rounded-full shrink-0 ${
                    recState === 'REC · LIVE'
                      ? 'bg-solar-red'
                      : recState === 'SAVED'
                        ? 'bg-bea-emerald'
                        : 'bg-bea-text-secondary'
                  }`}
                />
                <span>{recState}</span>
              </span>
            </div>

            <div
              ref={canvasRef}
              className="relative flex-1 rounded-xl border border-bea-border-strong bg-bea-canvas p-3.5 flex flex-col justify-between gap-2 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-xs sm:text-sm text-bea-text-strong">{sc.title}</strong>
                <span className="text-xs font-mono text-bea-text-secondary">{sc.url}</span>
              </div>

              <div
                ref={f1Ref}
                className={`px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                  activeField === 1
                    ? 'border-solar-red bg-solar-red/10'
                    : 'border-bea-border bg-bea-surface-subtle'
                }`}
              >
                {f1Display}
              </div>

              <div
                ref={f2Ref}
                className={`px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                  activeField === 2
                    ? 'border-solar-red bg-solar-red/10'
                    : 'border-bea-border bg-bea-surface-subtle'
                }`}
              >
                {f2Display}
              </div>

              <div className="flex items-center justify-between gap-2">
                <span
                  ref={f3Ref}
                  className={`flex-1 px-2.5 py-2 rounded-lg border text-xs transition-colors truncate ${
                    activeField === 3
                      ? 'border-solar-red bg-solar-red/10'
                      : 'border-bea-border bg-bea-surface-subtle'
                  }`}
                >
                  {f3Display}
                </span>
                <button
                  ref={btnRef}
                  type="button"
                  tabIndex={-1}
                  className="btn btn-sm btn-primary pointer-events-none"
                >
                  <span>{sc.btnText}</span>
                </button>
              </div>

              {showBanner && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold flex items-start gap-2.5 ${
                    sc.isBug
                      ? 'border-solar-red bg-solar-red/10 text-solar-red'
                      : 'border-bea-emerald bg-bea-emerald/10 text-bea-emerald'
                  }`}
                >
                  {sc.isBug ? (
                    <AlertTriangle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="flex-1">{sc.resultText}</div>
                  <span className="font-mono shrink-0">{sc.resultTag}</span>
                </div>
              )}

              <svg
                className={`sim-cursor ${cursorActive ? 'active' : ''}`}
                style={{ left: cursorPos.x, top: cursorPos.y }}
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M1 1L17 11L10 13.5L7 21L1 1Z"
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                />
              </svg>

              {ripplePos && (
                <div
                  key={ripplePos.key}
                  className="click-ripple pop"
                  style={{ left: ripplePos.x, top: ripplePos.y }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </BrowserWindow>
  );
};
