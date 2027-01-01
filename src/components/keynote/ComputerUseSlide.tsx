import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  BellRing,
  CheckCircle2,
  Eye,
  Film,
  Loader2,
  Monitor,
  MousePointer2,
  RotateCcw,
  Send,
  Terminal,
  Video,
} from 'lucide-react';
import { BrowserWindow } from './BrowserWindow';
import { useTypewriter } from './useTypewriter';
import { trackEvent } from '../../services/telemetry';

type CuaScenarioId = 'qa' | 'video';
type CuaStepStatus = 'running' | 'done';
type CuaStepAnim = 'enter' | 'done';

interface CuaStepState {
  id: string;
  label: string;
  statusText: string;
  status: CuaStepStatus;
  anim?: CuaStepAnim;
}

interface CuaScenario {
  id: CuaScenarioId;
  toggleLabel: string;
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
  okFlag: boolean;
  consoleErrors: number;
  summaryTitle: string;
  summaryDetail: string;
  teamsStatus: string;
}

const CUA_SCENARIOS: Record<CuaScenarioId, CuaScenario> = {
  qa: {
    id: 'qa',
    toggleLabel: 'Switch to Video Demo',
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
    okFlag: false,
    consoleErrors: 1,
    summaryTitle: 'Visual QA Finished',
    summaryDetail:
      'Caught missing VP approval guard on $18,500 claim & captured HTTP 500. Dispatched Teams QA Alert with signed PNGs.',
    teamsStatus: 'QA alert',
  },
  video: {
    id: 'video',
    toggleLabel: 'Switch to Visual QA',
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
    okFlag: true,
    consoleErrors: 0,
    summaryTitle: 'Release Demo Recorded',
    summaryDetail:
      'Captured smooth cursor walkthrough, transcoded 412 KB GIF + MP4 + contact-sheet.png & queued Teams Release Card.',
    teamsStatus: 'sent',
  },
};

const FRAMES = ['f00', 'f01', 'f02', 'f03', 'f04', 'f05'];

function jitter(minMs: number, maxMs: number): number {
  return minMs + Math.floor(Math.random() * (maxMs - minMs + 1));
}

function renderCuaStepIcon(id: string) {
  const cls = 'size-3.5 shrink-0 text-[var(--ag-teal)]';
  switch (id) {
    case 'launch':
      return <Monitor className={cls} aria-hidden="true" />;
    case 'vision':
      return <Eye className={cls} aria-hidden="true" />;
    case 'mouse':
      return <MousePointer2 className={cls} aria-hidden="true" />;
    case 'keyboard':
      return <Terminal className={cls} aria-hidden="true" />;
    case 'media':
      return <Film className={cls} aria-hidden="true" />;
    case 'teams':
      return <BellRing className={cls} aria-hidden="true" />;
    default:
      return <CheckCircle2 className={cls} aria-hidden="true" />;
  }
}

export const ComputerUseSlide = () => {
  const [scenarioId, setScenarioId] = useState<CuaScenarioId>('qa');
  const [typedPrompt, setTypedPrompt] = useState('');
  const [isTypingPrompt, setIsTypingPrompt] = useState(false);
  const [promptReady, setPromptReady] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');

  const [chatSteps, setChatSteps] = useState<CuaStepState[]>([]);
  const [recState, setRecState] = useState<'STANDBY' | 'REC · LIVE' | 'SAVED'>('STANDBY');
  const [activeField, setActiveField] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [f1Display, setF1Display] = useState('');
  const [f2Display, setF2Display] = useState('');
  const [f3Display, setF3Display] = useState('');
  const [showBanner, setShowBanner] = useState(false);

  const [cursorActive, setCursorActive] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: string; y: string }>({ x: '28px', y: '28px' });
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
      setChatSteps([]);
      setRecState('STANDBY');
      setActiveField(0);
      setF1Display(`${nextSc.f1Label} (waiting...)`);
      setF2Display(`${nextSc.f2Label} (waiting...)`);
      setF3Display(nextSc.f3Init);
      setShowBanner(false);
      setCursorActive(false);
      setCursorPos({ x: '28px', y: '28px' });
      setRipplePos(null);
    },
    [cancelFieldTypewriter, cancelPromptTypewriter, clearTimers],
  );

  useEffect(() => {
    setF1Display(`${sc.f1Label} (waiting...)`);
    setF2Display(`${sc.f2Label} (waiting...)`);
    setF3Display(sc.f3Init);
  }, [sc.f1Label, sc.f2Label, sc.f3Init]);

  const moveCursorTo = useCallback(
    (
      targetEl: HTMLElement | null,
      fallbackPx: { x: string; y: string },
      onArrive: () => void,
    ) => {
      const canvas = canvasRef.current;
      let nextPos = fallbackPx;
      if (canvas && targetEl) {
        const cRect = canvas.getBoundingClientRect();
        const tRect = targetEl.getBoundingClientRect();
        if (cRect.width > 0 && cRect.height > 0 && tRect.width > 0 && tRect.height > 0) {
          const left = tRect.left - cRect.left - canvas.clientLeft + tRect.width * 0.5;
          const top = tRect.top - cRect.top - canvas.clientTop + tRect.height * 0.5;
          nextPos = { x: `${Math.round(left)}px`, y: `${Math.round(top)}px` };
        }
      }
      setCursorPos(nextPos);
      schedule(() => {
        setRipplePos({ x: nextPos.x, y: nextPos.y, key: Date.now() + Math.random() });
        onArrive();
      }, 520);
    },
    [schedule],
  );

  const startStep = useCallback((id: string, label: string, statusText: string) => {
    setChatSteps((prev) => [
      ...prev,
      { id, label, statusText, status: 'running', anim: 'enter' },
    ]);
  }, []);

  const finishStep = useCallback(
    (id: string, statusText?: string) => {
      setChatSteps((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                status: 'done',
                statusText: statusText ?? s.statusText,
                anim: 'done',
              }
            : s,
        ),
      );
      schedule(() => {
        setChatSteps((prev) =>
          prev.map((s) => (s.id === id ? { ...s, anim: undefined } : s)),
        );
      }, 700);
    },
    [schedule],
  );

  const handleComposerActivate = () => {
    if (phase !== 'idle' || isTypingPrompt || promptReady) return;
    setIsTypingPrompt(true);
    startPromptTypewriter(
      sc.prompt,
      (slice) => setTypedPrompt(slice),
      () => {
        setIsTypingPrompt(false);
        setPromptReady(true);
      },
      14,
    );
  };

  const handleSend = () => {
    if (phase !== 'idle' || !promptReady) return;
    clearTimers();
    setPhase('running');
    setRecState('REC · LIVE');
    setCursorActive(true);
    setChatSteps([]);
    trackEvent('interaction', 'cua_launch_run', { target: scenarioId });

    startStep('launch', 'Launch Chromium 1280x800', 'Ready');

    schedule(() => {
      finishStep('launch', 'Ready');
      startStep('vision', 'Gemini Vision · _EXTRACT_ELEMENTS_JS', '42 nodes');

      schedule(() => {
        finishStep('vision', '42 nodes');
        startStep('mouse', 'page.mouse.move(steps=14) + click', 'Focused');

        moveCursorTo(f1Ref.current, { x: '180px', y: '105px' }, () => {
          setActiveField(1);
          finishStep('mouse', 'Clicked');
          startStep('keyboard', `keyboard.type(${sc.f1Val})`, 'Typing');

          startFieldTypewriter(
            `${sc.f1Label} ${sc.f1Val}`,
            (slice) => setF1Display(slice),
            () => {
              setActiveField(0);
              moveCursorTo(f2Ref.current, { x: '180px', y: '165px' }, () => {
                setActiveField(2);
                startFieldTypewriter(
                  `${sc.f2Label} ${sc.f2Val}`,
                  (slice) => setF2Display(slice),
                  () => {
                    setActiveField(0);
                    finishStep('keyboard', '2 fields');

                    moveCursorTo(f3Ref.current, { x: '130px', y: '225px' }, () => {
                      setActiveField(3);
                      setF3Display(sc.f3Val);

                      schedule(() => {
                        setActiveField(0);
                        moveCursorTo(btnRef.current, { x: '340px', y: '225px' }, () => {
                          setActiveField(4);
                          schedule(() => {
                            setActiveField(0);
                            setShowBanner(true);
                            startStep('media', 'Transcode .webm -> GIF + contact-sheet.png', '412 KB');

                            schedule(() => {
                              finishStep('media', '412 KB');
                              setRecState('SAVED');
                              startStep('teams', 'Teams Release Alert', sc.teamsStatus);

                              schedule(() => {
                                finishStep('teams', sc.teamsStatus);
                                setPhase('done');
                                trackEvent('interaction', 'cua_mission_complete', {
                                  target: scenarioId,
                                });
                              }, jitter(250, 380));
                            }, jitter(310, 460));
                          }, 180);
                        });
                      }, jitter(180, 260));
                    });
                  },
                  15,
                );
              });
            },
            15,
          );
        });
      }, jitter(280, 420));
    }, jitter(240, 360));
  };

  const showComposerGuide = phase === 'idle' && !promptReady && !isTypingPrompt;
  const showSendGuide = phase === 'idle' && promptReady && !isTypingPrompt;
  const composerInactive = phase !== 'idle' || isTypingPrompt || promptReady;

  return (
    <BrowserWindow
      url="https://workbench.internal.app/tools/computer-use-agent"
      usageNote="Headless Chromium + Gemini Vision"
      isGuiding={showComposerGuide || showSendGuide}
      headerActions={
        <>
          <button
            type="button"
            disabled={phase === 'running' || isTypingPrompt}
            onClick={() => resetScenario(scenarioId === 'qa' ? 'video' : 'qa')}
            className="chrome-btn"
          >
            {scenarioId === 'qa' ? (
              <Video className="size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Eye className="size-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{sc.toggleLabel}</span>
          </button>
          {phase === 'done' && (
            <button
              type="button"
              onClick={() => resetScenario(scenarioId)}
              className="chrome-btn"
              aria-label="Replay CUA scenario"
            >
              <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Replay</span>
            </button>
          )}
        </>
      }
      blockId="app-cua"
      blockName="Computer-Use Agent"
      filePath="src/components/keynote/ComputerUseSlide.tsx"
    >
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[0.92fr_1.08fr]">
        {/* Left: CUA Agent Workbench */}
        <div className="border-b md:border-b-0 md:border-r border-[var(--ag-border)] bg-[var(--ag-canvas)] flex flex-col min-h-[220px] max-h-[270px] md:min-h-0 md:max-h-none">
          <div
            ref={chatStreamRef}
            className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 flex flex-col gap-2.5"
          >
            {phase === 'idle' ? (
              <div className="ag-animate-msg-enter m-auto max-w-xs text-center space-y-2 px-2">
                <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ag-border)] bg-[var(--ag-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ag-teal)]">
                  <Monitor className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Chromium 1280x800 · Gemini Vision</span>
                </div>
                <p className="m-0 text-xs text-[var(--ag-text)] leading-relaxed">
                  Click the composer below to type your{' '}
                  {scenarioId === 'qa' ? 'Visual QA' : 'feature video recording'} request, then
                  click <strong className="text-[var(--ag-text-strong)]">Send</strong>.
                </p>
              </div>
            ) : (
              <>
                <div className="ag-animate-msg-enter self-end max-w-[88%] rounded-[10px] rounded-br-[3px] border border-[var(--ag-border)] bg-[var(--ag-card)] px-3 py-2 text-xs font-medium text-[var(--ag-text-strong)] shadow-xs">
                  {sc.prompt}
                </div>

                <div
                  className={`ag-turn-card ag-animate-msg-enter space-y-1.5 ${
                    phase === 'running' ? 'ag-streaming-card' : ''
                  } ${phase === 'done' ? 'ag-animate-card-sweep' : ''}`}
                >
                  {chatSteps.map((st) => {
                    const animCls =
                      st.anim === 'enter'
                        ? 'ag-animate-step-enter'
                        : st.anim === 'done'
                          ? 'ag-animate-step-done'
                          : '';
                    return (
                      <div
                        key={st.id}
                        className={`ag-step-row flex items-center justify-between gap-2 ${animCls}`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          {st.status === 'running' ? (
                            <Loader2
                              className="size-3.5 shrink-0 animate-spin text-[var(--ag-vibrant-orange)]"
                              aria-hidden="true"
                            />
                          ) : (
                            <CheckCircle2
                              className="size-3.5 shrink-0 text-[var(--ag-emerald)]"
                              aria-hidden="true"
                            />
                          )}
                          {renderCuaStepIcon(st.id)}
                          <span className="truncate font-mono text-[11px] text-[var(--ag-text-strong)]">
                            {st.label}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 font-mono text-[11px] font-semibold tabular-nums ${
                            st.status === 'running'
                              ? 'text-[var(--ag-vibrant-orange)]'
                              : 'text-[var(--ag-emerald)]'
                          }`}
                        >
                          {st.status === 'running' ? 'Running...' : st.statusText}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {phase === 'done' && (
                  <div
                    className={`ag-animate-msg-enter rounded-lg border px-3 py-2.5 text-xs leading-relaxed ${
                      sc.okFlag
                        ? 'border-[var(--ag-emerald)]/50 bg-[var(--ag-emerald)]/10'
                        : 'border-[var(--ag-primary-red)]/60 bg-[var(--ag-primary-red)]/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <strong className="text-[var(--ag-text-strong)]">
                        RunResponse · {sc.summaryTitle}
                      </strong>
                      <span
                        className={`font-mono text-[11px] font-bold ${
                          sc.okFlag ? 'text-[var(--ag-emerald)]' : 'text-[var(--ag-primary-red)]'
                        }`}
                      >
                        {sc.okFlag ? 'ok: true' : 'ok: false'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] mb-1.5 text-[var(--ag-text-muted)]">
                      <span>
                        console_errors:{' '}
                        <strong
                          className={
                            sc.consoleErrors > 0
                              ? 'text-[var(--ag-primary-red)]'
                              : 'text-[var(--ag-emerald)]'
                          }
                        >
                          {sc.consoleErrors}
                        </strong>
                      </span>
                      <span>viewport: 1280x800</span>
                    </div>

                    <p className="m-0 text-[var(--ag-text-strong)]">{sc.summaryDetail}</p>

                    <div className="grid grid-cols-6 gap-1 mt-2">
                      {FRAMES.map((frame, idx) => {
                        const isFinal = idx === FRAMES.length - 1;
                        return (
                          <div
                            key={frame}
                            className={`rounded border px-1 py-1 text-center font-mono text-[11px] bg-[var(--ag-card)] ${
                              isFinal
                                ? sc.okFlag
                                  ? 'border-[var(--ag-emerald)] text-[var(--ag-emerald)] font-bold'
                                  : 'border-[var(--ag-primary-red)] text-[var(--ag-primary-red)] font-bold'
                                : 'border-[var(--ag-border-strong)] text-[var(--ag-text-muted)]'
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

          <div className="wb-composer relative shrink-0 flex items-center gap-2">
            {showComposerGuide && (
              <div className="guide-pointer-tip absolute -top-7 left-3 z-30">
                <ArrowDown className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Click to type prompt</span>
              </div>
            )}
            {showSendGuide && (
              <div className="guide-pointer-tip absolute -top-7 right-3 z-30">
                <ArrowDown className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Click Send</span>
              </div>
            )}

            <div className={`relative flex-1 min-w-0 ${showComposerGuide ? 'guide-focus' : ''}`}>
              <div
                role="button"
                tabIndex={0}
                aria-label="CUA request composer"
                aria-disabled={composerInactive}
                onClick={handleComposerActivate}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleComposerActivate();
                  }
                }}
                className={`min-h-[36px] rounded-lg border border-[var(--ag-border-strong)] bg-[var(--ag-canvas)] px-2.5 py-1.5 text-xs flex items-center ${
                  composerInactive ? 'cursor-default' : 'cursor-pointer'
                } ${showComposerGuide ? 'target-ring' : ''}`}
              >
                <span
                  className={`truncate ${
                    typedPrompt ? 'text-[var(--ag-text-strong)]' : 'text-[var(--ag-text-muted)]'
                  }`}
                >
                  {typedPrompt || 'Click here to ask CUA to QA or record demo...'}
                </span>
                {isTypingPrompt && <span className="typing-caret shrink-0" aria-hidden="true" />}
              </div>
            </div>

            <button
              type="button"
              disabled={!promptReady || phase !== 'idle'}
              onClick={handleSend}
              className={`btn btn-sm btn-primary shrink-0 ${
                showSendGuide ? 'target-ring guide-focus' : ''
              }`}
            >
              <Send className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Send</span>
            </button>
          </div>
        </div>

        {/* Right: Virtual Browser Screen */}
        <div className="px-3.5 py-3 flex flex-col gap-2 min-h-[285px] md:min-h-0 bg-[var(--ag-card)]">
          <div className="flex items-center justify-between text-xs text-[var(--ag-text-muted)]">
            <span className="font-semibold text-[var(--ag-text-strong)]">
              Virtual Browser Screen (1280x800)
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-bold leading-none ${
                recState === 'REC · LIVE'
                  ? 'text-[var(--ag-primary-red)]'
                  : recState === 'SAVED'
                    ? 'text-[var(--ag-emerald)]'
                    : 'text-[var(--ag-text-muted)]'
              }`}
            >
              <span
                className={`size-2 rounded-full shrink-0 ${
                  recState === 'REC · LIVE'
                    ? 'bg-[var(--ag-primary-red)]'
                    : recState === 'SAVED'
                      ? 'bg-[var(--ag-emerald)]'
                      : 'bg-[var(--ag-text-muted)]'
                }`}
              />
              <span>{recState}</span>
            </span>
          </div>

          <div
            ref={canvasRef}
            data-ai-block="true"
            data-block-id="cua-virtual-screen"
            data-block-name="Virtual Browser Screen"
            data-file-path="src/components/keynote/ComputerUseSlide.tsx"
            className="relative flex-1 rounded-xl border border-[var(--ag-border-strong)] bg-[var(--ag-canvas)] p-3.5 flex flex-col justify-between gap-2 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 min-w-0">
              <strong className="text-xs sm:text-sm text-[var(--ag-text-strong)] truncate">
                {sc.title}
              </strong>
              <span className="text-xs font-mono text-[var(--ag-text-muted)] truncate shrink-0 max-w-[45%]">
                {sc.url}
              </span>
            </div>

            <div
              ref={f1Ref}
              className={`px-2.5 py-2 rounded-lg border text-xs transition-all duration-200 text-[var(--ag-text-strong)] ${
                activeField === 1
                  ? 'border-[#2563EB] bg-[#2563EB]/12 shadow-[0_0_0_2px_rgba(37,99,235,0.28)]'
                  : 'border-[var(--ag-border)] bg-[var(--ag-card)]'
              }`}
            >
              {f1Display}
            </div>

            <div
              ref={f2Ref}
              className={`px-2.5 py-2 rounded-lg border text-xs transition-all duration-200 text-[var(--ag-text-strong)] ${
                activeField === 2
                  ? 'border-[#2563EB] bg-[#2563EB]/12 shadow-[0_0_0_2px_rgba(37,99,235,0.28)]'
                  : 'border-[var(--ag-border)] bg-[var(--ag-card)]'
              }`}
            >
              {f2Display}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span
                ref={f3Ref}
                className={`flex-1 px-2.5 py-2 rounded-lg border text-xs transition-all duration-200 truncate text-[var(--ag-text-strong)] ${
                  activeField === 3
                    ? 'border-[#2563EB] bg-[#2563EB]/12 shadow-[0_0_0_2px_rgba(37,99,235,0.28)]'
                    : 'border-[var(--ag-border)] bg-[var(--ag-card)]'
                }`}
              >
                {f3Display}
              </span>
              <button
                ref={btnRef}
                type="button"
                tabIndex={-1}
                className={`btn btn-sm btn-primary pointer-events-none shrink-0 transition-all duration-200 ${
                  activeField === 4
                    ? '!bg-[#2563EB] !border-[#2563EB] shadow-[0_0_0_3px_rgba(37,99,235,0.34),0_0_18px_rgba(37,99,235,0.45)]'
                    : ''
                }`}
              >
                <span>{sc.btnText}</span>
              </button>
            </div>

            {showBanner && (
              <div
                className={`ag-animate-msg-enter rounded-lg border px-3 py-2 text-xs font-semibold flex items-start gap-2.5 ${
                  sc.okFlag
                    ? 'border-[var(--ag-emerald)] bg-[var(--ag-emerald)]/10 text-[var(--ag-emerald)]'
                    : 'border-[var(--ag-primary-red)] bg-[var(--ag-primary-red)]/10 text-[var(--ag-primary-red)]'
                }`}
              >
                {sc.okFlag ? (
                  <CheckCircle2 className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="flex-1">{sc.resultText}</div>
                <span className="font-mono shrink-0">
                  {sc.okFlag ? 'ok: true' : 'ok: false'}
                </span>
              </div>
            )}

            <div
              className={`sim-cursor ${cursorActive ? 'active' : ''}`}
              style={{ left: cursorPos.x, top: cursorPos.y }}
              aria-hidden="true"
            >
              <span className="sim-cursor-halo" />
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M0 0L16 10.5L9.5 13L6.5 20.5L0 0Z"
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                />
              </svg>
            </div>

            {ripplePos && (
              <div
                id="cuaRipple"
                key={ripplePos.key}
                className="click-ripple pop"
                style={{ left: ripplePos.x, top: ripplePos.y }}
              />
            )}
          </div>
        </div>
      </div>
    </BrowserWindow>
  );
};
