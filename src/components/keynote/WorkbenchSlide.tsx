import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Send,
} from 'lucide-react';
import { BrowserWindow } from './BrowserWindow';
import { useTypewriter } from './useTypewriter';
import { trackEvent } from '../../services/telemetry';

type ScenarioId = 'rate' | 'jwt' | 'gcs';

interface ToolStep {
  id: string;
  name: string;
  arg: string;
  statusText: string;
  body: string;
  defaultOpen?: boolean;
  isTestPass?: boolean;
}

interface WorkbenchScenario {
  id: ScenarioId;
  tabLabel: string;
  prompt: string;
  file: string;
  testFile: string;
  diffLines: string[];
  summaryLead: string;
  summaryBody: string;
  summaryVerify: string;
}

const SCENARIOS: Record<ScenarioId, WorkbenchScenario> = {
  rate: {
    id: 'rate',
    tabLabel: '1. Add Rate Limit + Tests',
    prompt: 'Add 30 req/min rate limiting & pytest coverage to @src/api/claims.py',
    file: 'src/api/claims.py',
    testFile: 'tests/test_claims_rate_limit.py',
    diffLines: [
      '+ @rate_limit(max_requests=30, window="1m", key="user_id")',
      '+ async def submit_claim(payload: ClaimIn): ...',
    ],
    summaryLead: 'Completed',
    summaryBody:
      'Added Redis-backed @rate_limit(30/min) decorator to src/api/claims.py, generated 4 boundary tests in tests/test_claims_rate_limit.py, and verified',
    summaryVerify: '18 passed in 0.74s',
  },
  jwt: {
    id: 'jwt',
    tabLabel: '2. Fix JWT Expiry Bug',
    prompt: 'Fix silent JWT expiry bypass in @src/auth/verify.py and add regression test',
    file: 'src/auth/verify.py',
    testFile: 'tests/test_auth_jwt.py',
    diffLines: [
      '+ if claims.exp <= now_utc().timestamp():',
      '+     raise HTTPException(401, "Token expired")',
    ],
    summaryLead: 'Completed',
    summaryBody:
      'Fixed skewed UTC expiry comparison in src/auth/verify.py so expired tokens reject with 401 Unauthorized, added regression fixture, and verified',
    summaryVerify: '18 passed in 0.62s',
  },
  gcs: {
    id: 'gcs',
    tabLabel: '3. Signed GCS Export',
    prompt: 'Stream CSV exports directly to GCS signed URLs in @src/export/report.py',
    file: 'src/export/report.py',
    testFile: 'tests/test_export_signed_url.py',
    diffLines: [
      '+ url = sign_v4_blob(bucket=ARTIFACTS_BUCKET, ttl_hours=24)',
      '+ return ExportResponse(signed_url=url)',
    ],
    summaryLead: 'Completed',
    summaryBody:
      'Replaced temp buffering with IAM V4 signed URL streaming in src/export/report.py, added unit test suite, and verified',
    summaryVerify: '18 passed in 0.81s',
  },
};

const SCENARIO_ORDER: ScenarioId[] = ['rate', 'jwt', 'gcs'];

export const WorkbenchSlide = () => {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('rate');
  const [typedText, setTypedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typedReady, setTypedReady] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'running_pre' | 'awaiting_approval' | 'running_post' | 'done'>('idle');
  const [tools, setTools] = useState<ToolStep[]>([]);
  const [coachText, setCoachText] = useState('Step 1: Click the composer box below');
  const [coachVisible, setCoachVisible] = useState(true);

  const timersRef = useRef<number[]>([]);
  const streamRef = useRef<HTMLDivElement | null>(null);
  const { start: startTypewriter, cancel: cancelTypewriter } = useTypewriter();

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
      cancelTypewriter();
    };
  }, [clearAllTimers, cancelTypewriter]);

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [tools, phase]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const resetScenario = useCallback(
    (nextId: ScenarioId) => {
      clearAllTimers();
      cancelTypewriter();
      setScenarioId(nextId);
      setTypedText('');
      setIsTyping(false);
      setTypedReady(false);
      setPhase('idle');
      setTools([]);
      setCoachVisible(true);
      setCoachText('Step 1: Click the composer box below');
    },
    [cancelTypewriter, clearAllTimers],
  );

  const scenario = SCENARIOS[scenarioId];
  const isBusy = phase === 'running_pre' || phase === 'awaiting_approval' || phase === 'running_post';

  const handleComposerActivate = () => {
    if (isBusy || isTyping || typedReady || phase === 'done') return;
    setIsTyping(true);
    setCoachText('Typing prompt...');
    startTypewriter(
      scenario.prompt,
      (slice) => setTypedText(slice),
      () => {
        setIsTyping(false);
        setTypedReady(true);
        setCoachText('Step 2: Click "Send"');
      },
      15,
    );
  };

  const handleSend = () => {
    if (isBusy || !typedReady) return;
    setPhase('running_pre');
    setCoachVisible(false);
    setTools([]);
    trackEvent('interaction', 'workbench_send_prompt', { target: scenarioId });

    const preSteps: { delay: number; step: ToolStep }[] = [
      {
        delay: 140,
        step: {
          id: 't1',
          name: 'manage_checklist',
          arg: 'create 3-step plan',
          statusText: '3 tasks',
          body: 'Inspect module -> Patch -> Run pytest',
        },
      },
      {
        delay: 340,
        step: {
          id: 't2',
          name: 'list_dir',
          arg: 'src/api/ & tests/',
          statusText: '12 entries',
          body: 'claims.py, middleware.py, auth/, export/',
        },
      },
      {
        delay: 560,
        step: {
          id: 't3',
          name: 'view_file',
          arg: `${scenario.file} (L1-L94)`,
          statusText: '94 lines',
          body: 'Inspecting handler signatures and error responses...',
        },
      },
      {
        delay: 780,
        step: {
          id: 't4',
          name: 'grep_search',
          arg: 'existing decorators & fixtures',
          statusText: '4 hits',
          body: 'tests/conftest.py:22 · client fixture ready',
        },
      },
      {
        delay: 1000,
        step: {
          id: 't5',
          name: 'view_file',
          arg: 'tests/conftest.py (L1-L48)',
          statusText: '48 lines',
          body: 'AsyncClient + test fixtures available',
        },
      },
    ];

    for (const item of preSteps) {
      schedule(() => {
        setTools((prev) => [...prev, item.step]);
      }, item.delay);
    }

    schedule(() => {
      setPhase('awaiting_approval');
      setCoachVisible(true);
      setCoachText('Step 3: Click "Approve & Continue" to patch & test');
    }, 1220);
  };

  const handleApprove = () => {
    if (phase !== 'awaiting_approval') return;
    setPhase('running_post');
    setCoachVisible(false);
    trackEvent('interaction', 'workbench_approve_action', { target: scenarioId });

    schedule(() => {
      setTools((prev) => [
        ...prev,
        {
          id: 't6',
          name: 'edit_file',
          arg: scenario.file,
          statusText: '+12 / -2',
          body: scenario.diffLines.join('\n'),
          defaultOpen: true,
        },
      ]);
    }, 200);

    schedule(() => {
      setTools((prev) => [
        ...prev,
        {
          id: 't7',
          name: 'write_to_file',
          arg: scenario.testFile,
          statusText: '+34 lines',
          body: 'def test_regression_guard(): assert resp.status_code in (200, 401, 429)',
        },
      ]);
    }, 500);

    schedule(() => {
      setTools((prev) => [
        ...prev,
        {
          id: 't8',
          name: 'run_command',
          arg: 'uv run pytest -q',
          statusText: '18 passed',
          body: '$ uv run pytest -q\n18 passed in 0.74s',
          defaultOpen: true,
          isTestPass: true,
        },
      ]);
    }, 820);

    schedule(() => {
      setPhase('done');
      trackEvent('interaction', 'workbench_mission_complete', { target: scenarioId });
    }, 1140);
  };

  return (
    <BrowserWindow
      url="https://workbench.internal.app/workspaces/claims-api"
      usageNote="Used daily by 3 engineers"
      blockId="app-workbench"
      blockName="Antigravity Workbench"
      filePath="src/components/keynote/WorkbenchSlide.tsx"
    >
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="mission-bar">
          <div className="keynote-tabs" role="tablist" aria-label="Workbench tasks">
            {SCENARIO_ORDER.map((id) => {
              const s = SCENARIOS[id];
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={scenarioId === id}
                  disabled={isBusy || isTyping}
                  onClick={() => resetScenario(id)}
                  className="keynote-tab"
                >
                  <span>{s.tabLabel}</span>
                </button>
              );
            })}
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
                aria-label="Replay Workbench task"
                title="Replay Workbench task"
              >
                <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div
          ref={streamRef}
          className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col gap-2"
        >
          {phase === 'idle' ? (
            <div className="text-xs sm:text-sm text-bea-text-secondary m-auto text-center max-w-md leading-relaxed">
              Select a task tab above, then click the composer box below to type the engineering
              prompt and watch 8 workspace tools execute.
            </div>
          ) : (
            <>
              <div className="self-end max-w-[80%] bg-solar-red text-white px-3 py-2 rounded-[10px] rounded-br-[3px] text-xs sm:text-sm font-medium">
                {scenario.prompt}
              </div>

              <div className="border border-bea-border bg-bea-surface-subtle rounded-lg px-3 py-1.5 text-xs text-bea-text-secondary">
                {phase === 'done' ? (
                  <span>Thought for 1.6s · Executed 8 tools + 1 human approval gate</span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 leading-none">
                    <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
                    <span>Inspecting module boundaries &amp; test coverage...</span>
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                {tools.map((tool) => (
                  <details
                    key={tool.id}
                    open={tool.defaultOpen}
                    className="border border-bea-border bg-bea-canvas rounded-lg overflow-hidden"
                  >
                    <summary className="px-3 py-1.5 flex items-center justify-between gap-2 text-xs cursor-pointer list-none">
                      <span className="min-w-0 truncate">
                        <strong className="font-mono text-bea-text-strong">{tool.name}</strong>
                        <span className="text-bea-text-secondary"> · {tool.arg}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-bea-emerald shrink-0 leading-none">
                        <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>{tool.statusText}</span>
                      </span>
                    </summary>
                    <div className="border-t border-bea-border bg-bea-surface-subtle px-3 py-2 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                      {tool.isTestPass ? (
                        <div className="space-y-0.5">
                          <div>$ uv run pytest -q</div>
                          <div className="text-bea-emerald font-bold">18 passed in 0.74s</div>
                        </div>
                      ) : (
                        tool.body
                      )}
                    </div>
                  </details>
                ))}
              </div>

              {phase === 'awaiting_approval' && (
                <div className="border border-solar-orange/60 bg-solar-orange/10 rounded-lg p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs text-bea-text-strong">
                      Approval Gate (Ask First) · edit_file({scenario.file})
                    </strong>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-solar-orange leading-none">
                      <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>Waiting</span>
                    </span>
                  </div>
                  <div className="rounded-md border border-bea-border bg-bea-canvas px-2.5 py-2 font-mono text-xs space-y-0.5">
                    {scenario.diffLines.map((line) => (
                      <div
                        key={line}
                        className="bg-bea-emerald/15 text-bea-deep-teal dark:text-bea-emerald px-1.5 py-0.5 rounded"
                      >
                        {line}
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleApprove}
                      className="btn btn-sm btn-primary target-ring"
                    >
                      <span>Approve &amp; Continue</span>
                    </button>
                  </div>
                </div>
              )}

              {(phase === 'running_post' || phase === 'done') && (
                <div className="border border-bea-emerald/40 bg-bea-emerald/5 rounded-lg px-3 py-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-bea-emerald leading-none">
                    <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {phase === 'done'
                        ? 'Approved — Patch applied & verified'
                        : 'Approved — Applying patch & running tests'}
                    </span>
                  </span>
                </div>
              )}

              {phase === 'done' && (
                <div className="border border-bea-emerald/50 bg-bea-emerald/10 rounded-lg px-3 py-2.5 text-xs leading-relaxed text-bea-text-primary">
                  <strong className="text-bea-text-strong">{scenario.summaryLead}</strong> —{' '}
                  {scenario.summaryBody}{' '}
                  <strong className="text-bea-emerald">{scenario.summaryVerify}</strong>.
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-3.5 py-2.5 border-t border-bea-border bg-bea-surface-subtle flex items-center gap-2.5">
          <div
            role="button"
            tabIndex={0}
            aria-label="Workbench engineering prompt composer"
            onClick={handleComposerActivate}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleComposerActivate();
              }
            }}
            className={`flex-1 min-h-[36px] rounded-lg border border-bea-border-strong bg-bea-canvas px-3 py-1.5 text-xs sm:text-sm flex items-center overflow-hidden cursor-pointer ${
              phase === 'idle' && !typedReady && !isTyping ? 'target-ring' : ''
            }`}
          >
            <span className={typedText ? 'text-bea-text-primary' : 'text-bea-text-secondary'}>
              {typedText || 'Click here to type your engineering prompt...'}
            </span>
            {isTyping && <span className="typing-caret" aria-hidden="true" />}
          </div>

          <button
            type="button"
            disabled={!typedReady || isBusy}
            onClick={handleSend}
            className={`btn btn-sm btn-primary ${typedReady && !isBusy ? 'target-ring' : ''}`}
          >
            <Send className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Send</span>
          </button>
        </div>
      </div>
    </BrowserWindow>
  );
};
