import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { BrowserWindow } from './BrowserWindow';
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
  { id: 'T001', title: 'Overseas client meal receipt policy', state: 'ready', statusLabel: 'Ready', detail: '' },
  { id: 'T002', title: 'Medical claim ceiling & dependents', state: 'ready', statusLabel: 'Ready', detail: '' },
  { id: 'T003', title: 'Cross-border reimbursement cutoff', state: 'ready', statusLabel: 'Ready', detail: '' },
  { id: 'T004', title: 'Unapproved vendor invoice escalation', state: 'ready', statusLabel: 'Ready', detail: '' },
];

const DEFAULT_QUESTION = 'Can unused annual leave carry over past Q1?';
const DEFAULT_EXPECTED =
  'State 5-day carry-over cap to Mar 31 and reference Self-Service Portal sign-off.';

export const AskAskSlide = () => {
  const [phase, setPhase] = useState<0 | 1 | 2 | 3 | 4 | 5 | 6>(0);
  const [question, setQuestion] = useState('');
  const [sentQuestion, setSentQuestion] = useState('');
  const [expected, setExpected] = useState('');
  const [isReviewing, setIsReviewing] = useState(false);
  const [cases, setCases] = useState<RegressionCase[]>(INITIAL_CASES);
  const [meanVal, setMeanVal] = useState('--');
  const [passAtVal, setPassAtVal] = useState('--');
  const [passPowVal, setPassPowVal] = useState('--');
  const [coachVisible, setCoachVisible] = useState(true);
  const [coachText, setCoachText] = useState('Step 1: Click (or type) User Question, then Send');

  const qStartedRef = useRef(false);
  const eStartedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const { start: startTypewriter, cancel: cancelTypewriter } = useTypewriter();

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      cancelTypewriter();
    };
  }, [clearTimers, cancelTypewriter]);

  const handleReset = () => {
    clearTimers();
    cancelTypewriter();
    qStartedRef.current = false;
    eStartedRef.current = false;
    setPhase(0);
    setQuestion('');
    setSentQuestion('');
    setExpected('');
    setIsReviewing(false);
    setCases(INITIAL_CASES);
    setMeanVal('--');
    setPassAtVal('--');
    setPassPowVal('--');
    setCoachVisible(true);
    setCoachText('Step 1: Click (or type) User Question, then Send');
  };

  const handleQuestionFocus = () => {
    if (qStartedRef.current || question.trim() || phase > 0) return;
    qStartedRef.current = true;
    startTypewriter(
      DEFAULT_QUESTION,
      (slice) => setQuestion(slice),
      () => {
        setCoachText('Click "Send" (or edit question first)');
      },
      15,
    );
  };

  const handleQuestionChange = (val: string) => {
    qStartedRef.current = true;
    cancelTypewriter();
    setQuestion(val);
    if (val.trim() && phase === 0) {
      setCoachText('Click "Send" to test Enterprise Chatbot');
    }
  };

  const handleSendQuestion = () => {
    const q = question.trim();
    if (!q || phase > 0) return;
    setSentQuestion(q);
    setPhase(1);
    setCoachText('Step 2: Click Expected box (or type criteria)');
    trackEvent('interaction', 'askask_playground_send', { target: 'draft_05' });
  };

  const handleExpectedFocus = () => {
    if (phase < 1 || eStartedRef.current || expected.trim()) return;
    eStartedRef.current = true;
    startTypewriter(
      DEFAULT_EXPECTED,
      (slice) => setExpected(slice),
      () => {
        setPhase((prev) => (prev === 1 ? 2 : prev));
        setCoachText('Step 3: Click "3. AI Review"');
      },
      14,
    );
  };

  const handleExpectedChange = (val: string) => {
    eStartedRef.current = true;
    cancelTypewriter();
    setExpected(val);
    if (phase >= 1 && val.trim()) {
      setPhase((prev) => (prev === 1 ? 2 : prev));
      setCoachText('Step 3: Click "3. AI Review"');
    }
  };

  const handleAiReview = () => {
    if (phase !== 2 || isReviewing) return;
    setIsReviewing(true);
    const tid = window.setTimeout(() => {
      setIsReviewing(false);
      setPhase(3);
      setCoachText('Step 4: Click "4. Save to Suite"');
    }, 520);
    timersRef.current.push(tid);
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
    setCoachText('Step 5: Click "5. Run All Tests (5x)"');
  };

  const handleRunAll = () => {
    if (phase !== 4) return;
    setPhase(5);
    setCoachVisible(false);
    trackEvent('interaction', 'askask_run_regression_5x', { target: '5_cases' });

    setCases((prev) =>
      prev.map((c) => ({
        ...c,
        state: 'loading',
        statusLabel: 'Evaluating',
        detail: '',
      })),
    );

    const outcomes: {
      id: string;
      delay: number;
      state: CaseState;
      statusLabel: string;
      detail: string;
      onTick?: () => void;
    }[] = [
      {
        id: 'T001',
        delay: 480,
        state: 'pass',
        statusLabel: 'PASS 1.0',
        detail: 'R1..R5: 5/5 passed',
      },
      {
        id: 'T002',
        delay: 920,
        state: 'pass',
        statusLabel: 'PASS 1.0',
        detail: 'R1..R5: 5/5 passed',
        onTick: () => setMeanVal('100%'),
      },
      {
        id: 'T003',
        delay: 1360,
        state: 'partial',
        statusLabel: 'FLAKY 0.8',
        detail: 'R1..R5: 4/5 passed (R3 missed portal link)',
        onTick: () => setMeanVal('93.3%'),
      },
      {
        id: 'T004',
        delay: 1800,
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
        delay: 2240,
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

    for (const outcome of outcomes) {
      const tid = window.setTimeout(() => {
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
      }, outcome.delay);
      timersRef.current.push(tid);
    }
  };

  const renderCaseStatus = (c: RegressionCase) => {
    if (c.state === 'loading') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-solar-orange leading-none">
          <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
          <span>{c.statusLabel}</span>
        </span>
      );
    }
    if (c.state === 'pass') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-bea-emerald leading-none">
          <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{c.statusLabel}</span>
        </span>
      );
    }
    if (c.state === 'partial') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-solar-orange leading-none">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{c.statusLabel}</span>
        </span>
      );
    }
    if (c.state === 'fail') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-solar-red leading-none">
          <XCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{c.statusLabel}</span>
        </span>
      );
    }
    return <span className="text-xs text-bea-text-secondary">{c.statusLabel}</span>;
  };

  return (
    <BrowserWindow
      url="https://askask.internal.app/projects/enterprise-ai-chatbot"
      usageNote="Governing Enterprise AI Chatbots"
      blockId="app-askask"
      blockName="AskAsk*"
      filePath="src/components/keynote/AskAskSlide.tsx"
    >
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="mission-bar">
          <span className="text-xs text-bea-text-secondary">
            Tester to Developer: Type Question, Type Expected, AI Review, Save, Run 5x
          </span>

          <div className="flex items-center gap-2">
            {coachVisible && (
              <span className="coach-cue">
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{coachText}</span>
              </span>
            )}
            {phase > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="btn btn-sm btn-secondary btn-icon"
                aria-label="Reset AskAsk simulator"
                title="Reset AskAsk simulator"
              >
                <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[0.96fr_1.04fr]">
          {/* Left: Tester Playground */}
          <div className="flex flex-col min-h-0 px-3.5 py-3 gap-2 border-b md:border-b-0 md:border-r border-bea-border">
            <div className="text-xs font-bold text-bea-text-secondary">
              Tester Playground · Draft-05
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="askPromptInput"
                className="text-xs font-semibold text-bea-text-secondary"
              >
                1. Tester Question (click to auto-type or write your own):
              </label>
              <div className="flex gap-1.5">
                <input
                  id="askPromptInput"
                  type="text"
                  value={question}
                  onFocus={handleQuestionFocus}
                  onChange={(e) => handleQuestionChange(e.target.value)}
                  disabled={phase > 0}
                  placeholder="Click here to type test question..."
                  className={`flex-1 rounded-lg border border-bea-border-strong bg-bea-canvas text-bea-text-strong px-2.5 py-1.5 text-xs outline-none ${
                    phase === 0 && !question.trim() ? 'target-ring' : ''
                  }`}
                />
                <button
                  type="button"
                  disabled={!question.trim() || phase > 0}
                  onClick={handleSendQuestion}
                  className={`btn btn-sm btn-primary ${
                    question.trim() && phase === 0 ? 'target-ring' : ''
                  }`}
                >
                  <span>Send</span>
                </button>
              </div>
            </div>

            {sentQuestion && (
              <div className="flex flex-col gap-1.5">
                <div className="rounded-lg border border-bea-border bg-bea-surface-subtle px-2.5 py-2 text-xs leading-relaxed">
                  <strong>Tester:</strong> {sentQuestion}
                </div>
                <div className="rounded-lg border border-bea-border bg-bea-canvas px-2.5 py-2 text-xs leading-relaxed">
                  <strong>Enterprise Chatbot:</strong> Up to 5 unused days carry over to Mar 31.
                  Extensions require People Ops approval via Self-Service Portal.
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="askExpectedInput"
                  className="text-xs font-semibold text-bea-text-secondary"
                >
                  2. Expected Answer / Rubric:
                </label>
                {phase >= 3 && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-bea-emerald leading-none">
                    <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>PASS 1.0</span>
                  </span>
                )}
              </div>
              <textarea
                id="askExpectedInput"
                rows={2}
                value={expected}
                onFocus={handleExpectedFocus}
                onChange={(e) => handleExpectedChange(e.target.value)}
                disabled={phase < 1 || phase >= 3}
                placeholder="Click here after sending to type expected criteria..."
                className={`w-full rounded-lg border border-bea-border-strong bg-bea-canvas text-bea-text-strong px-2.5 py-1.5 text-xs resize-none leading-snug outline-none ${
                  phase === 1 && !expected.trim() ? 'target-ring' : ''
                }`}
              />
            </div>

            <div className="flex items-center justify-end gap-1.5 mt-auto">
              <button
                type="button"
                disabled={phase !== 2 || isReviewing}
                onClick={handleAiReview}
                className={`btn btn-sm btn-secondary ${
                  phase === 2 && !isReviewing ? 'target-ring' : ''
                }`}
              >
                {isReviewing ? (
                  <>
                    <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
                    <span>Reviewing</span>
                  </>
                ) : phase >= 3 ? (
                  <>
                    <CheckCircle2 className="size-3.5 shrink-0 text-bea-emerald" aria-hidden="true" />
                    <span>Reviewed</span>
                  </>
                ) : (
                  <span>3. AI Review</span>
                )}
              </button>

              <button
                type="button"
                disabled={phase !== 3}
                onClick={handleSaveCase}
                className={`btn btn-sm btn-primary ${phase === 3 ? 'target-ring' : ''}`}
              >
                {phase >= 4 ? (
                  <>
                    <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Saved T005</span>
                  </>
                ) : (
                  <span>4. Save to Suite</span>
                )}
              </button>
            </div>
          </div>

          {/* Right: Developer Regression Suite */}
          <div className="flex flex-col min-h-0 px-3.5 py-3 gap-2 bg-bea-surface-subtle">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-bea-text-secondary">
                Developer Regression Suite
              </span>
              <button
                type="button"
                disabled={phase !== 4}
                onClick={handleRunAll}
                className={`btn btn-sm btn-primary ${phase === 4 ? 'target-ring' : ''}`}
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
                    <span>5. Run All Tests (5x)</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="px-2 py-1.5 rounded-lg bg-bea-canvas border border-bea-border text-center">
                <div className="text-sm font-bold text-bea-text-strong tabular-nums">{meanVal}</div>
                <div className="text-xs text-bea-text-secondary">Mean (5x)</div>
              </div>
              <div className="px-2 py-1.5 rounded-lg bg-bea-canvas border border-bea-border text-center">
                <div className="text-sm font-bold text-bea-text-strong tabular-nums">{passAtVal}</div>
                <div className="text-xs text-bea-text-secondary">Pass@5</div>
              </div>
              <div className="px-2 py-1.5 rounded-lg bg-bea-canvas border border-bea-border text-center">
                <div className="text-sm font-bold text-bea-text-strong tabular-nums">{passPowVal}</div>
                <div className="text-xs text-bea-text-secondary">Pass^5</div>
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
                  className={`case-card-sim ${
                    c.state === 'loading'
                      ? 'state-loading'
                      : c.state === 'pass'
                        ? 'state-pass'
                        : c.state === 'partial'
                          ? 'state-partial'
                          : c.state === 'fail'
                            ? 'state-fail'
                            : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-bea-text-primary">
                      <strong className="text-bea-text-strong">
                        {c.id === 'T005' ? 'T005 (New)' : c.id}
                      </strong>{' '}
                      · {c.title}
                    </span>
                    {renderCaseStatus(c)}
                  </div>

                  {c.state === 'loading' ? (
                    <div className="skeleton skeleton-text w-2/3" aria-hidden="true" />
                  ) : c.detail ? (
                    <div className="text-xs text-bea-text-secondary">{c.detail}</div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </BrowserWindow>
  );
};
