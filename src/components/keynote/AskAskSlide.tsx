import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  Plus,
  Scale,
  Send,
  Target,
  XCircle,
} from 'lucide-react';
import { BrowserWindow } from './BrowserWindow';
import { DuoPaneLayout, ReplayIconButton } from './KeynotePrimitives';
import { useTypewriter } from './useTypewriter';
import { trackEvent } from '../../services/telemetry';

type CaseState = 'ready' | 'loading' | 'pass' | 'partial' | 'fail';

interface RegressionCase {
  id: string;
  title: string;
  state: CaseState;
  statusLabel: string;
  detail: string;
}

const INITIAL_CASES: RegressionCase[] = [
  {
    id: 'T001',
    title: 'Overseas client meal receipt policy',
    state: 'ready',
    statusLabel: 'Ready',
    detail: '',
  },
  {
    id: 'T002',
    title: 'Medical claim ceiling & dependents',
    state: 'ready',
    statusLabel: 'Ready',
    detail: '',
  },
  {
    id: 'T003',
    title: 'Cross-border reimbursement cutoff',
    state: 'ready',
    statusLabel: 'Ready',
    detail: '',
  },
  {
    id: 'T004',
    title: 'Unapproved vendor invoice escalation',
    state: 'ready',
    statusLabel: 'Ready',
    detail: '',
  },
];

const DEFAULT_QUESTION = 'Can unused annual leave carry over past Q1?';
const DEFAULT_EXPECTED =
  'State 5-day carry-over cap to Mar 31 and reference Self-Service Portal sign-off.';

export const AskAskSlide = () => {
  const [phase, setPhase] = useState<0 | 1 | 2 | 3 | 4 | 5 | 6>(0);
  const [question, setQuestion] = useState('');
  const [isTypingQuestion, setIsTypingQuestion] = useState(false);
  const [questionReady, setQuestionReady] = useState(false);
  const [sentQuestion, setSentQuestion] = useState('');
  const [expected, setExpected] = useState('');
  const [isTypingExpected, setIsTypingExpected] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [cases, setCases] = useState<RegressionCase[]>(INITIAL_CASES);
  const [meanVal, setMeanVal] = useState('--');
  const [passAtVal, setPassAtVal] = useState('--');
  const [passPowVal, setPassPowVal] = useState('--');

  const timersRef = useRef<number[]>([]);
  const { start: startQuestionTypewriter, cancel: cancelQuestionTypewriter } = useTypewriter();
  const { start: startExpectedTypewriter, cancel: cancelExpectedTypewriter } = useTypewriter();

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
      cancelQuestionTypewriter();
      cancelExpectedTypewriter();
    };
  }, [clearTimers, cancelQuestionTypewriter, cancelExpectedTypewriter]);

  const handleReset = () => {
    clearTimers();
    cancelQuestionTypewriter();
    cancelExpectedTypewriter();
    setPhase(0);
    setQuestion('');
    setIsTypingQuestion(false);
    setQuestionReady(false);
    setSentQuestion('');
    setExpected('');
    setIsTypingExpected(false);
    setIsReviewing(false);
    setCases(INITIAL_CASES);
    setMeanVal('--');
    setPassAtVal('--');
    setPassPowVal('--');
  };

  const handleQuestionActivate = () => {
    if (phase !== 0 || isTypingQuestion || questionReady) return;
    setIsTypingQuestion(true);
    startQuestionTypewriter(
      DEFAULT_QUESTION,
      (slice) => setQuestion(slice),
      () => {
        setIsTypingQuestion(false);
        setQuestionReady(true);
      },
      15,
    );
  };

  const handleSendQuestion = () => {
    const q = question.trim();
    if (!q || !questionReady || phase > 0) return;
    setSentQuestion(q);
    setPhase(1);
    trackEvent('interaction', 'askask_playground_send', { target: 'draft_05' });
  };

  const handleExpectedActivate = () => {
    if (phase !== 1 || isTypingExpected) return;
    setIsTypingExpected(true);
    startExpectedTypewriter(
      DEFAULT_EXPECTED,
      (slice) => setExpected(slice),
      () => {
        setIsTypingExpected(false);
        setPhase((prev) => (prev === 1 ? 2 : prev));
      },
      14,
    );
  };

  const handleAiReview = () => {
    if (phase !== 2 || isReviewing) return;
    setIsReviewing(true);
    schedule(() => {
      setIsReviewing(false);
      setPhase(3);
    }, 560);
  };

  const handleSaveCase = () => {
    if (phase !== 3) return;
    setPhase(4);
    const shortTitle = sentQuestion.slice(0, 42);
    setCases((prev) => [
      ...prev,
      {
        id: 'T005',
        title: shortTitle,
        state: 'ready',
        statusLabel: 'Saved',
        detail: '',
      },
    ]);
  };

  const handleRunAll = () => {
    if (phase !== 4) return;
    setPhase(5);
    trackEvent('interaction', 'askask_run_regression_5x', { target: '5_cases' });

    setCases((prev) =>
      prev.map((c) => ({
        ...c,
        state: 'loading',
        statusLabel: 'Running R1..R5',
        detail: '',
      })),
    );

    const outcomes: {
      id: string;
      state: CaseState;
      statusLabel: string;
      detail: string;
      onTick?: () => void;
    }[] = [
      {
        id: 'T001',
        state: 'pass',
        statusLabel: 'PASS 1.0',
        detail: 'R1..R5: 5/5 passed',
      },
      {
        id: 'T002',
        state: 'pass',
        statusLabel: 'PASS 1.0',
        detail: 'R1..R5: 5/5 passed',
        onTick: () => setMeanVal('100%'),
      },
      {
        id: 'T003',
        state: 'partial',
        statusLabel: 'FLAKY 0.8',
        detail: 'R1..R5: 4/5 passed (R3 missed portal link)',
        onTick: () => setMeanVal('93.3%'),
      },
      {
        id: 'T004',
        state: 'fail',
        statusLabel: 'FAIL 0.2',
        detail: 'R1..R5: 1/5 passed (policy hallucination)',
        onTick: () => {
          setMeanVal('75.0%');
          setPassAtVal('100%');
          setPassPowVal('50.0%');
        },
      },
      {
        id: 'T005',
        state: 'pass',
        statusLabel: 'PASS 1.0',
        detail: 'R1..R5: 5/5 passed',
        onTick: () => {
          setMeanVal('80.0%');
          setPassAtVal('100%');
          setPassPowVal('60.0%');
          setPhase(6);
          trackEvent('interaction', 'askask_regression_complete', { target: '5x_suite' });
        },
      },
    ];

    let cumulativeMs = 0;
    for (const outcome of outcomes) {
      cumulativeMs += 380 + Math.floor(Math.random() * 140);
      schedule(() => {
        setCases((prev) =>
          prev.map((c) =>
            c.id === outcome.id
              ? {
                  ...c,
                  state: outcome.state,
                  statusLabel: outcome.statusLabel,
                  detail: outcome.detail,
                }
              : c,
          ),
        );
        outcome.onTick?.();
      }, cumulativeMs);
    }
  };

  const renderCaseStatus = (c: RegressionCase) => {
    if (c.state === 'loading') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ag-vibrant-orange)] leading-none shrink-0">
          <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
          <span>{c.statusLabel}</span>
        </span>
      );
    }
    if (c.state === 'pass') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ag-emerald)] leading-none shrink-0 tabular-nums">
          <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{c.statusLabel}</span>
        </span>
      );
    }
    if (c.state === 'partial') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ag-vibrant-orange)] leading-none shrink-0 tabular-nums">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{c.statusLabel}</span>
        </span>
      );
    }
    if (c.state === 'fail') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ag-primary-red)] leading-none shrink-0 tabular-nums">
          <XCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{c.statusLabel}</span>
        </span>
      );
    }
    return (
      <span className="text-xs text-[var(--ag-text-muted)] shrink-0">{c.statusLabel}</span>
    );
  };

  const showAiZone = isReviewing || phase >= 3;
  const showQuestionGuide = phase === 0 && !isTypingQuestion && !questionReady;
  const showSendGuide = phase === 0 && questionReady && !isTypingQuestion;
  const showExpectedGuide = phase === 1 && !isTypingExpected;
  const questionInactive = phase > 0 || isTypingQuestion || questionReady;
  const expectedInactive = phase !== 1 || isTypingExpected;

  const isGuiding =
    (phase === 0 && !isTypingQuestion) ||
    (phase === 1 && !isTypingExpected) ||
    (phase === 2 && !isReviewing) ||
    phase === 3 ||
    phase === 4;

  return (
    <BrowserWindow
      url="https://askask.internal.app/projects/enterprise-ai-chatbot"
      usageNote="Governing Enterprise AI Chatbots"
      isGuiding={isGuiding}
      headerActions={
        phase > 0 ? (
          <ReplayIconButton
            onClick={handleReset}
            ariaLabel="Replay Agent Eval workflow"
          />
        ) : undefined
      }
      blockId="app-askask"
      blockName="Agent Eval Harness"
      filePath="src/components/keynote/AskAskSlide.tsx"
    >
      <DuoPaneLayout
        desktopGridClass="md:grid-cols-[0.96fr_1.04fr]"
        activePane={phase >= 4 ? 'lower' : 'upper'}
        autoScrollEnabled={true}
        upperClassName="flex flex-col min-h-0 px-3.5 py-3 gap-2.5 border-b md:border-b-0 md:border-r border-[var(--ag-border)] bg-[var(--ag-card)]"
        lowerClassName="flex flex-col min-h-[280px] md:min-h-0 px-3.5 py-3 gap-2.5 bg-[var(--ag-canvas)]"
        upper={
          <>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--ag-text-strong)]">
              Tester Playground · Draft-05
            </span>
            {showQuestionGuide && (
              <div className="guide-pointer-tip guide-focus">
                <span>Click to auto-fill question</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </div>
            )}
            {showSendGuide && (
              <div className="guide-pointer-tip guide-focus">
                <span>Click Send</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <span
              id="askPromptLabel"
              onClick={handleQuestionActivate}
              className={`text-xs font-semibold text-[var(--ag-text-muted)] ${
                questionInactive ? '' : 'cursor-pointer'
              }`}
            >
              1. Tester Question
            </span>
            <div className="flex gap-1.5 items-center">
              <div
                className={`relative flex-1 min-w-0 rounded-lg ${
                  showQuestionGuide ? 'guide-focus' : ''
                }`}
              >
                <div
                  id="askPromptInput"
                  role="button"
                  tabIndex={0}
                  aria-labelledby="askPromptLabel"
                  aria-disabled={questionInactive}
                  onClick={handleQuestionActivate}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleQuestionActivate();
                    }
                  }}
                  className={`min-h-[32px] w-full rounded-lg border border-[var(--ag-border-strong)] bg-[var(--ag-canvas)] px-2.5 py-1.5 text-xs flex items-center ${
                    questionInactive ? 'cursor-default' : 'cursor-pointer'
                  } ${showQuestionGuide ? 'target-ring' : ''}`}
                >
                  <span
                    className={`truncate ${
                      question ? 'text-[var(--ag-text-strong)]' : 'text-[var(--ag-text-muted)]'
                    }`}
                  >
                    {question || 'Click here to enter tester question...'}
                  </span>
                  {isTypingQuestion && <span className="typing-caret shrink-0" aria-hidden="true" />}
                </div>
              </div>
              <button
                type="button"
                disabled={!questionReady || phase > 0}
                onClick={handleSendQuestion}
                aria-label="Send"
                title="Send"
                className={`btn btn-sm btn-primary btn-icon-mobile shrink-0 ${
                  showSendGuide ? 'target-ring guide-focus' : ''
                }`}
              >
                <Send className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </div>

          {sentQuestion && (
            <div className="ag-animate-msg-enter flex flex-col gap-1.5">
              <div className="rounded-lg border border-[var(--ag-border)] bg-[var(--ag-canvas)] px-2.5 py-2 text-xs leading-relaxed text-[var(--ag-text-strong)]">
                <strong>Tester:</strong> {sentQuestion}
              </div>
              <div className="rounded-lg border border-[var(--ag-border)] bg-[var(--ag-card)] px-2.5 py-2 text-xs leading-relaxed text-[var(--ag-text-strong)] shadow-xs">
                <strong>Enterprise Chatbot:</strong> Up to 5 unused days carry over to Mar 31.
                Extensions require People Ops approval via Self-Service Portal.
              </div>
            </div>
          )}

          {/* Attached 2-zone ExpectationCommentCard */}
          <aside
            aria-label="Turn 1 AI Review and Expected Answer"
            className="flex flex-col"
          >
            {showAiZone && (
              <div
                className={`exp-card-ai ag-animate-msg-enter rounded-b-none space-y-1.5 ${
                  isReviewing ? 'ag-streaming-card' : 'ag-animate-step-done'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ag-text-strong)] leading-none">
                    <Scale
                      className="size-3.5 shrink-0 text-[var(--ag-text-muted)]"
                      aria-hidden="true"
                    />
                    <span>AI Review</span>
                  </span>

                  {isReviewing ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ag-vibrant-orange)] leading-none">
                      <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
                      <span>Reviewing...</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ag-emerald)] leading-none tabular-nums">
                      <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>PASS 1.0</span>
                    </span>
                  )}
                </div>

                {isReviewing ? (
                  <div className="space-y-1.5 pt-0.5" aria-busy="true">
                    <span className="sr-only" role="status">
                      Loading...
                    </span>
                    <div className="skeleton skeleton-text w-[92%]" aria-hidden="true" />
                    <div className="skeleton skeleton-text w-[68%]" aria-hidden="true" />
                  </div>
                ) : (
                  <p className="m-0 text-xs text-[var(--ag-text)] leading-snug">
                    Judge verified 5-day carry-over cap, Mar 31 cutoff, and Self-Service Portal
                    sign-off.
                  </p>
                )}
              </div>
            )}

            <div className={`exp-card-expected space-y-1.5 ${showAiZone ? 'is-attached' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <span
                  id="askExpectedLabel"
                  onClick={handleExpectedActivate}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ag-text-muted)] leading-none ${
                    expectedInactive ? '' : 'cursor-pointer'
                  }`}
                >
                  <Target className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Expected Answer / Rubric</span>
                </span>
                {showExpectedGuide && (
                  <div className="guide-pointer-tip guide-focus">
                    <span>Click to auto-fill rubric</span>
                  </div>
                )}
              </div>
              <div
                className={`relative w-full rounded-lg ${
                  showExpectedGuide ? 'guide-focus' : ''
                }`}
              >
                <div
                  id="askExpectedInput"
                  role="button"
                  tabIndex={0}
                  aria-labelledby="askExpectedLabel"
                  aria-disabled={expectedInactive}
                  onClick={handleExpectedActivate}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleExpectedActivate();
                    }
                  }}
                  className={`min-h-[48px] w-full rounded-lg border border-[var(--ag-border-strong)] bg-[var(--ag-card)] px-2.5 py-1.5 text-xs leading-snug ${
                    expectedInactive ? 'cursor-default' : 'cursor-pointer'
                  } ${showExpectedGuide ? 'target-ring' : ''}`}
                >
                  <span
                    className={
                      expected ? 'text-[var(--ag-text-strong)]' : 'text-[var(--ag-text-muted)]'
                    }
                  >
                    {expected || 'Click here to add expected criteria...'}
                  </span>
                  {isTypingExpected && <span className="typing-caret" aria-hidden="true" />}
                </div>
              </div>
            </div>
          </aside>

          <div className="flex items-center justify-end gap-2 mt-auto pt-1">
            {phase === 2 && !isReviewing && (
              <div className="guide-pointer-tip guide-focus">
                <span>Run AI Judge</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </div>
            )}
            {phase === 3 && (
              <div className="guide-pointer-tip guide-focus">
                <span>Save to Suite</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </div>
            )}

            {phase < 3 ? (
              <button
                type="button"
                disabled={phase !== 2 || isReviewing}
                onClick={handleAiReview}
                className={`btn btn-sm btn-primary ${
                  phase === 2 && !isReviewing ? 'target-ring guide-focus' : ''
                }`}
              >
                {isReviewing ? (
                  <>
                    <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
                    <span>Reviewing</span>
                  </>
                ) : (
                  <>
                    <Scale className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>AI Review</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={phase !== 3}
                onClick={handleSaveCase}
                className={`btn btn-sm btn-primary ${phase === 3 ? 'target-ring guide-focus' : ''}`}
              >
                {phase >= 4 ? (
                  <>
                    <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Saved T005</span>
                  </>
                ) : (
                  <>
                    <Plus className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Save T005</span>
                  </>
                )}
              </button>
            )}
          </div>
        </>
        }
        lower={
          <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--ag-text-strong)]">
              Developer Regression Suite
            </span>

            <div className="flex items-center gap-2 shrink-0">
              {phase === 4 && (
                <div className="guide-pointer-tip guide-focus inline-flex">
                  <span>Run 5x eval</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </div>
              )}
              <button
                type="button"
                disabled={phase !== 4}
                onClick={handleRunAll}
                className={`btn btn-sm btn-primary ${phase === 4 ? 'target-ring guide-focus' : ''}`}
              >
                {phase === 5 ? (
                  <>
                    <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
                    <span>Running 5x</span>
                  </>
                ) : phase === 6 ? (
                  <>
                    <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Completed 5x</span>
                  </>
                ) : (
                  <>
                    <Play className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Run 5x Suite</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="px-2 py-1.5 rounded-lg bg-[var(--ag-card)] border border-[var(--ag-border)] text-center">
              <div className="text-sm font-bold text-[var(--ag-text-strong)] tabular-nums">
                {meanVal}
              </div>
              <div className="text-xs text-[var(--ag-text-muted)]">Mean (5x)</div>
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-[var(--ag-card)] border border-[var(--ag-border)] text-center">
              <div className="text-sm font-bold text-[var(--ag-text-strong)] tabular-nums">
                {passAtVal}
              </div>
              <div className="text-xs text-[var(--ag-text-muted)]">Pass@5</div>
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-[var(--ag-card)] border border-[var(--ag-border)] text-center">
              <div className="text-sm font-bold text-[var(--ag-text-strong)] tabular-nums">
                {passPowVal}
              </div>
              <div className="text-xs text-[var(--ag-text-muted)]">Pass^5</div>
            </div>
          </div>

          <div
            className="flex-1 overflow-y-auto flex flex-col gap-1.5"
            aria-busy={phase === 5}
          >
            {phase === 5 && (
              <span className="sr-only" role="status">
                Loading...
              </span>
            )}
            {cases.map((c) => (
              <div
                key={c.id}
                className={`case-card-real ${
                  c.state === 'loading'
                    ? 'is-loading'
                    : c.state === 'pass'
                      ? 'is-pass'
                      : c.state === 'partial'
                        ? 'is-partial'
                        : c.state === 'fail'
                          ? 'is-fail'
                          : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-[var(--ag-text)]">
                    <strong className="text-[var(--ag-text-strong)]">
                      {c.id === 'T005' ? 'T005 (New)' : c.id}
                    </strong>{' '}
                    · {c.title}
                  </span>
                  {renderCaseStatus(c)}
                </div>

                {c.state === 'loading' ? (
                  <div className="skeleton skeleton-text w-2/3" aria-hidden="true" />
                ) : c.detail ? (
                  <div className="text-xs text-[var(--ag-text-muted)]">{c.detail}</div>
                ) : null}
              </div>
            ))}
          </div>
        </>
        }
      />
    </BrowserWindow>
  );
};
