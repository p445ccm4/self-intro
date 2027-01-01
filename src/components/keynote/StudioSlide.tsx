import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Crop,
  FileCode2,
  Loader2,
  MousePointerClick,
  Pencil,
  RotateCcw,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { BrowserWindow } from './BrowserWindow';
import { trackEvent } from '../../services/telemetry';

type StudioMissionId = 'click_kpi' | 'crop_table';
type PatchStepStatus = 'running' | 'done';
type PatchStepAnim = 'enter' | 'done';

interface StudioMissionSpec {
  id: StudioMissionId;
  toggleLabel: string;
  targetTag: string;
  blockLabel: string;
  desc: string;
  guideHint: string;
}

interface PatchStepSpec {
  id: string;
  tool: string;
  label: string;
  statusText: string;
}

interface PatchStepState extends PatchStepSpec {
  status: PatchStepStatus;
  anim?: PatchStepAnim;
}

interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

const MISSIONS: Record<StudioMissionId, StudioMissionSpec> = {
  click_kpi: {
    id: 'click_kpi',
    toggleLabel: 'Try Drag-Crop Demo',
    targetTag: '@block:kpi-metrics',
    blockLabel: 'KPI Metrics',
    desc: 'Highlight SLA breaches in amber & show near-cutoff count',
    guideHint: 'Click KPI block',
  },
  crop_table: {
    id: 'crop_table',
    toggleLabel: 'Switch to Block Click',
    targetTag: '@area:preview-crop.png',
    blockLabel: 'Selected Area (1)',
    desc: 'Add Search input + Q4 Status Filter to Submissions Table',
    guideHint: 'Drag across table',
  },
};

const PATCH_STEPS: PatchStepSpec[] = [
  {
    id: 'inspect-dom',
    tool: 'inspect_dom',
    label: 'Resolving DOM block anchor & source file',
    statusText: 'matched',
  },
  {
    id: 'view-page',
    tool: 'view_file',
    label: 'Reading app/web/src/app/dashboard/page.tsx',
    statusText: '118 lines',
  },
  {
    id: 'resolve-schema',
    tool: 'analyze_tokens',
    label: 'Checking layout tokens & table schema',
    statusText: 'ready',
  },
  {
    id: 'edit-tsx',
    tool: 'edit_file',
    label: 'Applying TSX patch (+14 / -3 lines)',
    statusText: '+14 / -3',
  },
  {
    id: 'typecheck',
    tool: 'run_command',
    label: 'Running tsc --noEmit (0 errors)',
    statusText: '0 errors',
  },
  {
    id: 'dom-morph',
    tool: 'sync_preview',
    label: 'Completing live preview DOM morph',
    statusText: 'synced',
  },
];

export const StudioSlide = () => {
  const [mission, setMission] = useState<StudioMissionId>('click_kpi');
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [turnStatus, setTurnStatus] = useState<'Waiting' | 'Updating...' | 'Synced'>('Waiting');

  const [kpiUpdated, setKpiUpdated] = useState(false);
  const [tableUpdated, setTableUpdated] = useState(false);
  const [morphBlock, setMorphBlock] = useState<StudioMissionId | null>(null);
  const [updatingBlock, setUpdatingBlock] = useState<StudioMissionId | null>(null);

  const [chatUserMention, setChatUserMention] = useState<{ tag: string; desc: string } | null>(null);
  const [patchSteps, setPatchSteps] = useState<PatchStepState[]>([]);
  const [cropRect, setCropRect] = useState<RectBox | null>(null);

  const previewRef = useRef<HTMLDivElement | null>(null);
  const tableRef = useRef<HTMLDivElement | null>(null);
  const chatLogRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    dragCleanupRef.current?.();
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [patchSteps, chatUserMention, step]);

  const resetMission = useCallback(
    (nextMission: StudioMissionId, resetUpdatedState = false) => {
      clearTimers();
      setMission(nextMission);
      setStep(0);
      setTurnStatus('Waiting');
      setUpdatingBlock(null);
      setMorphBlock(null);
      setCropRect(null);
      setChatUserMention(null);
      setPatchSteps([]);
      if (resetUpdatedState) {
        if (nextMission === 'click_kpi') setKpiUpdated(false);
        if (nextMission === 'crop_table') setTableUpdated(false);
      }
    },
    [clearTimers],
  );

  const spec = MISSIONS[mission];

  const handleToggleVisualEdit = () => {
    if (step === 3) return;
    if (step === 0) {
      setStep(1);
      return;
    }
    if (step === 1 || step === 2) {
      setStep(0);
      setCropRect(null);
      return;
    }
    if (step === 4) {
      setStep(1);
      setCropRect(null);
    }
  };

  const selectTargetForMission = useCallback(() => {
    setStep(2);
  }, []);

  const handleBlockClick = (targetMission: StudioMissionId) => {
    if (step !== 1 || mission !== targetMission) return;
    if (targetMission === 'crop_table') return;
    selectTargetForMission();
  };

  const handlePreviewPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (step !== 1 || mission !== 'crop_table' || e.button !== 0) return;
    const previewEl = previewRef.current;
    const tableEl = tableRef.current;
    if (!previewEl || !tableEl || !tableEl.contains(e.target as Node)) return;

    dragCleanupRef.current?.();

    const rect = previewEl.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top + previewEl.scrollTop;
    let dragged = false;

    const onMove = (ev: PointerEvent) => {
      const cx = ev.clientX - rect.left;
      const cy = ev.clientY - rect.top + previewEl.scrollTop;
      if (!dragged && Math.hypot(cx - sx, cy - sy) > 12) {
        dragged = true;
      }
      if (dragged) {
        setCropRect({
          left: Math.min(sx, cx),
          top: Math.min(sy, cy),
          width: Math.abs(cx - sx),
          height: Math.abs(cy - sy),
        });
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      if (dragCleanupRef.current === cleanup) {
        dragCleanupRef.current = null;
      }
    };

    const onUp = () => {
      cleanup();
      if (!dragged) return;
      selectTargetForMission();
    };

    const onCancel = () => {
      cleanup();
      setCropRect(null);
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  const handleApplyEdit = () => {
    if (step !== 2) return;
    clearTimers();
    setStep(3);
    setCropRect(null);
    setTurnStatus('Updating...');
    setUpdatingBlock(mission);
    setChatUserMention({ tag: spec.targetTag, desc: spec.desc });
    setPatchSteps([]);
    trackEvent('interaction', 'studio_apply_visual_edit', { target: mission });

    let index = 0;

    const runNext = () => {
      if (index >= PATCH_STEPS.length) {
        setUpdatingBlock(null);
        if (mission === 'click_kpi') setKpiUpdated(true);
        if (mission === 'crop_table') setTableUpdated(true);
        setStep(4);
        setTurnStatus('Synced');
        setMorphBlock(mission);
        trackEvent('interaction', 'studio_mission_complete', { target: mission });
        schedule(() => setMorphBlock(null), 1000);
        return;
      }

      const current = PATCH_STEPS[index];
      index += 1;
      const jitterMs = 360 + Math.floor(Math.random() * 321);

      setPatchSteps((prev) => [...prev, { ...current, status: 'running', anim: 'enter' }]);

      schedule(() => {
        setPatchSteps((prev) =>
          prev.map((s) => (s.id === current.id ? { ...s, status: 'done', anim: 'done' } : s)),
        );
        schedule(() => {
          setPatchSteps((prev) =>
            prev.map((s) => (s.id === current.id ? { ...s, anim: undefined } : s)),
          );
        }, 720);
        schedule(runNext, 55);
      }, jitterMs);
    };

    schedule(runNext, 70);
  };

  const isTarget = (m: StudioMissionId) => step === 1 && mission === m;
  const isDimmed = (m?: StudioMissionId) => step === 1 && mission !== m;
  const isVisualEditActive = step === 1 || step === 2;

  return (
    <BrowserWindow
      url="https://studio.internal.app/apps/policy-tracker"
      usageNote="2 non-tech colleagues shipping apps"
      isGuiding={step === 0 || step === 1 || step === 2}
      headerActions={
        <>
          <button
            type="button"
            disabled={step === 3}
            onClick={() =>
              resetMission(mission === 'click_kpi' ? 'crop_table' : 'click_kpi', false)
            }
            className="chrome-btn"
          >
            {mission === 'click_kpi' ? (
              <Crop className="size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <MousePointerClick className="size-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{spec.toggleLabel}</span>
          </button>
          {step > 0 && (
            <button
              type="button"
              onClick={() => resetMission(mission, true)}
              className="chrome-btn"
              aria-label="Replay Studio mission"
            >
              <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Replay</span>
            </button>
          )}
        </>
      }
      blockId="app-studio"
      blockName="No-Code AI App Studio"
      filePath="src/components/keynote/StudioSlide.tsx"
    >
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[0.84fr_1.16fr]">
        {/* Left: Agent Workbench Panel */}
        <div className="border-b md:border-b-0 md:border-r border-[var(--ag-border)] bg-[var(--ag-canvas)] flex flex-col min-h-0 max-h-[220px] md:max-h-none">
          <div className="px-3 py-2 border-b border-[var(--ag-border)] bg-[var(--ag-card)] flex items-center justify-between text-xs font-semibold text-[var(--ag-text-muted)]">
            <span className="inline-flex items-center gap-1.5 text-[var(--ag-text-strong)]">
              <Sparkles className="size-3.5 shrink-0 text-[var(--ag-teal)]" aria-hidden="true" />
              <span>Builder Agent</span>
            </span>
            <span className="inline-flex items-center gap-1.5 leading-none">
              {turnStatus === 'Updating...' && (
                <Loader2
                  className="size-3.5 shrink-0 animate-spin text-[var(--ag-vibrant-orange)]"
                  aria-hidden="true"
                />
              )}
              {turnStatus === 'Synced' && (
                <CheckCircle2
                  className="size-3.5 shrink-0 text-[var(--ag-emerald)]"
                  aria-hidden="true"
                />
              )}
              <span
                className={
                  turnStatus === 'Synced'
                    ? 'text-[var(--ag-emerald)] font-bold'
                    : turnStatus === 'Updating...'
                      ? 'text-[var(--ag-vibrant-orange)] font-bold'
                      : ''
                }
              >
                {turnStatus}
              </span>
            </span>
          </div>

          <div
            ref={chatLogRef}
            className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5 text-xs leading-relaxed"
          >
            <div className="ag-turn-card text-[var(--ag-text)]">
              <strong className="text-[var(--ag-text-strong)]">App Builder:</strong> Toggle{' '}
              <strong className="text-[var(--ag-text-strong)]">Visual Edit</strong> on the live
              preview to{' '}
              {mission === 'click_kpi'
                ? 'click the KPI Metrics block'
                : 'drag-crop across the Submissions Table'}{' '}
              and patch the app in plain English.
            </div>

            {chatUserMention && (
              <div className="ag-animate-msg-enter self-end max-w-[92%] rounded-[10px] rounded-br-[3px] border border-[var(--ag-border)] bg-[var(--ag-card)] px-2.5 py-2 text-[var(--ag-text-strong)] shadow-xs">
                <span className="ag-sent-chip">{chatUserMention.tag}</span>
                <span>{chatUserMention.desc}</span>
              </div>
            )}

            {patchSteps.length > 0 && (
              <div
                className={`ag-turn-card ag-animate-msg-enter space-y-1.5 ${
                  step === 3 ? 'ag-streaming-card' : ''
                } ${step === 4 ? 'ag-animate-card-sweep' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--ag-text-muted)] pb-0.5">
                  <span className="inline-flex items-center gap-1.5 text-[var(--ag-text-strong)]">
                    <Wrench className="size-3.5 shrink-0 text-[var(--ag-teal)]" aria-hidden="true" />
                    <span>
                      {step === 3
                        ? 'Patching preview workspace...'
                        : `Applied ${patchSteps.length} actions`}
                    </span>
                  </span>
                  <span className="font-mono text-[var(--ag-teal)]">{spec.targetTag}</span>
                </div>

                {patchSteps.map((st) => {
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
                        <FileCode2
                          className="size-3.5 shrink-0 text-[var(--ag-teal)]"
                          aria-hidden="true"
                        />
                        <span className="truncate text-[var(--ag-text-strong)]">{st.label}</span>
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

                {step === 4 && (
                  <div className="ag-animate-msg-enter rounded-md border border-[var(--ag-emerald)]/45 bg-[var(--ag-emerald)]/10 px-2.5 py-1.5 text-[11px] text-[var(--ag-text-strong)] flex items-center gap-1.5">
                    <CheckCircle2
                      className="size-3.5 shrink-0 text-[var(--ag-emerald)]"
                      aria-hidden="true"
                    />
                    <span>Live preview updated — DOM morph verified cleanly.</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Authentic Preview Stage Mat + Browser Window */}
        <div className="preview-stage-mat min-h-[360px] md:min-h-0 relative">
          <div className={`preview-browser-window relative ${isVisualEditActive ? 'is-editing' : ''}`}>
            <div className="preview-browser-chrome">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                  <span className="preview-chrome-dot" />
                  <span className="preview-chrome-dot" />
                  <span className="preview-chrome-dot" />
                </div>
                <span className="hidden sm:inline truncate font-mono text-[11px] text-[var(--ag-text-muted)]">
                  /dashboard
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={step === 3}
                  onClick={handleToggleVisualEdit}
                  className={`chrome-btn ${
                    isVisualEditActive ? 'is-active' : ''
                  } ${step === 0 ? 'target-ring guide-focus' : ''}`}
                >
                  <Pencil className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{isVisualEditActive ? 'Done Editing' : 'Visual Edit'}</span>
                </button>

                {step === 0 && (
                  <div className="guide-pointer-tip guide-focus">
                    <ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Click Visual Edit</span>
                  </div>
                )}

                {isVisualEditActive ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--ag-primary-red)] leading-none">
                    <span className="size-2 rounded-full bg-[var(--ag-primary-red)] shrink-0" />
                    <span>EDITING</span>
                  </span>
                ) : step === 3 ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--ag-vibrant-orange)] leading-none">
                    <span className="size-2 rounded-full bg-[var(--ag-vibrant-orange)] shrink-0" />
                    <span>UPDATING</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--ag-emerald)] leading-none">
                    <span className="size-2 rounded-full bg-[var(--ag-emerald)] shrink-0" />
                    <span>LIVE</span>
                  </span>
                )}
              </div>
            </div>

            <div
              ref={previewRef}
              onPointerDown={handlePreviewPointerDown}
              className={`relative flex-1 min-h-0 px-3.5 py-3 overflow-y-auto flex flex-col gap-2.5 select-none touch-none ${
                step === 1 ? 'cursor-crosshair' : ''
              }`}
            >
              {cropRect && (
                <div
                  className="absolute border-2 border-dashed border-[var(--ag-primary-red)] bg-[var(--ag-primary-red)]/10 rounded-md pointer-events-none z-30"
                  style={{
                    left: cropRect.left,
                    top: cropRect.top,
                    width: cropRect.width,
                    height: cropRect.height,
                  }}
                />
              )}

              {/* Header block (non-target) */}
              <div
                className={`ai-block-sim ${isDimmed() ? 'is-dimmed' : ''}`}
                data-ai-block="true"
                data-block-id="policy-header"
                data-block-name="Policy Header"
                data-file-path="app/web/src/app/dashboard/page.tsx"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[var(--ag-text-strong)]">
                      Team Policy &amp; Leave Tracker
                    </div>
                    <div className="text-xs text-[var(--ag-text-muted)]">
                      Q4 Compliance Overview · People Ops
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ag-emerald)]">
                    <span className="size-1.5 rounded-full bg-[var(--ag-emerald)] shrink-0" />
                    <span>Active</span>
                  </span>
                </div>
              </div>

              {/* Mission 1 Target: KPI Metrics Block */}
              <div
                id="studioKpiBlock"
                role="button"
                tabIndex={isTarget('click_kpi') ? 0 : -1}
                aria-busy={updatingBlock === 'click_kpi'}
                data-ai-block="true"
                data-block-id="kpi-metrics"
                data-block-name="KPI Metrics"
                data-file-path="app/web/src/app/dashboard/page.tsx"
                onClick={() => handleBlockClick('click_kpi')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleBlockClick('click_kpi');
                  }
                }}
                className={`ai-block-sim ${isTarget('click_kpi') ? 'target-ring guide-focus cursor-pointer' : ''} ${
                  isDimmed('click_kpi') ? 'is-dimmed' : ''
                } ${step === 2 && mission === 'click_kpi' ? 'is-selected' : ''} ${
                  morphBlock === 'click_kpi' ? 'morph-success' : ''
                }`}
              >
                {updatingBlock === 'click_kpi' ? (
                  <div className="space-y-2 py-1">
                    <span className="sr-only" role="status">
                      Loading...
                    </span>
                    <div className="skeleton skeleton-text w-2/5" aria-hidden="true" />
                    <div className="skeleton skeleton-text w-4/5" aria-hidden="true" />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {isTarget('click_kpi') && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-semibold text-[var(--ag-primary-red)]">
                          kpi-metrics
                        </span>
                        <div className="guide-pointer-tip guide-focus">
                          <MousePointerClick className="size-3.5 shrink-0" aria-hidden="true" />
                          <span>{MISSIONS.click_kpi.guideHint}</span>
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <div className="text-xs text-[var(--ag-text-muted)]">Open Requests</div>
                        <div className="text-lg font-bold text-[var(--ag-text-strong)] tabular-nums">
                          24
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[var(--ag-text-muted)]">Auto-Cleared</div>
                        <div className="text-lg font-bold text-[var(--ag-emerald)] tabular-nums">
                          94%
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[var(--ag-text-muted)]">Avg SLA</div>
                        <div
                          className={`text-lg font-bold tabular-nums ${
                            kpiUpdated
                              ? 'text-[var(--ag-vibrant-orange)]'
                              : 'text-[var(--ag-primary-red)]'
                          }`}
                        >
                          {kpiUpdated ? '1.2h (2 Near SLA)' : '1.2h'}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Mission 2 Target: Requests Table */}
              <div
                ref={tableRef}
                id="studioTableBlock"
                aria-busy={updatingBlock === 'crop_table'}
                data-ai-block="true"
                data-block-id="submissions-table"
                data-block-name="Submissions Table"
                data-file-path="app/web/src/app/dashboard/page.tsx"
                className={`ai-block-sim ${isTarget('crop_table') ? 'target-ring guide-focus' : ''} ${
                  isDimmed('crop_table') ? 'is-dimmed' : ''
                } ${step === 2 && mission === 'crop_table' ? 'is-selected' : ''} ${
                  morphBlock === 'crop_table' ? 'morph-success' : ''
                }`}
              >
                {updatingBlock === 'crop_table' ? (
                  <div className="space-y-2 py-1">
                    <span className="sr-only" role="status">
                      Loading...
                    </span>
                    <div className="skeleton skeleton-text w-1/2" aria-hidden="true" />
                    <div className="skeleton skeleton-text w-5/6" aria-hidden="true" />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--ag-text-strong)]">
                        {tableUpdated
                          ? 'Recent Submissions · Search + Q4 Filter'
                          : 'Recent Submissions'}
                      </span>
                      {isTarget('crop_table') && (
                        <>
                          <div className="guide-pointer-tip guide-focus">
                            <Crop className="size-3.5 shrink-0" aria-hidden="true" />
                            <span>{MISSIONS.crop_table.guideHint}</span>
                          </div>
                          <button
                            type="button"
                            onClick={selectTargetForMission}
                            className="sr-only"
                          >
                            Select Submissions Table Crop
                          </button>
                        </>
                      )}
                    </div>

                    {tableUpdated && (
                      <div className="flex items-center gap-2 rounded-md border border-[var(--ag-border)] bg-[var(--ag-canvas)] px-2 py-1 text-[11px] text-[var(--ag-text-muted)]">
                        <Search className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="flex-1 truncate">Search requests by ID or policy...</span>
                        <span className="rounded border border-[var(--ag-border)] bg-[var(--ag-card)] px-1.5 py-0.5 font-semibold text-[var(--ag-text-strong)]">
                          Q4 · All
                        </span>
                      </div>
                    )}

                    <div className="text-xs text-[var(--ag-text)] flex items-center justify-between">
                      <span>#REQ-108 · Overseas Meal Policy</span>
                      <span className="text-[var(--ag-emerald)] font-bold">Approved</span>
                    </div>
                    <div className="text-xs text-[var(--ag-text)] flex items-center justify-between">
                      <span>#REQ-109 · Annual Leave Carry-Over</span>
                      <span className="text-[var(--ag-vibrant-orange)] font-bold">Pending</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Preview Slot */}
              <div
                id="studioAddSlot"
                data-ai-block="true"
                data-block-id="policy-footer"
                data-block-name="Policy SLA Footer"
                data-file-path="app/web/src/app/dashboard/page.tsx"
                className={`ai-block-sim border-dashed flex items-center justify-between gap-2 ${
                  isDimmed() ? 'is-dimmed' : ''
                }`}
              >
                <span className="text-xs text-[var(--ag-text-muted)]">
                  SLA Escalation Policy · 2h People Ops Cutoff
                </span>
                <ChevronRight
                  className="size-3.5 shrink-0 text-[var(--ag-text-muted)]"
                  aria-hidden="true"
                />
              </div>
            </div>

            {step === 2 && (
              <div className="ag-animate-msg-enter absolute left-3 right-3 bottom-2.5 z-20 bg-[var(--ag-card)] border border-[var(--ag-primary-red)] rounded-lg px-3 py-2 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="ag-sent-chip shrink-0">{spec.targetTag}</span>
                  <span className="text-xs text-[var(--ag-text-strong)] truncate">{spec.desc}</span>
                </div>
                <div className="flex items-center justify-end gap-2 shrink-0 self-end sm:self-auto">
                  <div className="guide-pointer-tip inline-flex">
                    <span>Click Apply</span>
                    <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyEdit}
                    className="btn btn-sm btn-primary target-ring"
                  >
                    <span>Apply Edit</span>
                    <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </BrowserWindow>
  );
};
