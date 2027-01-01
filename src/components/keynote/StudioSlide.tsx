import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import { BrowserWindow } from './BrowserWindow';
import { trackEvent } from '../../services/telemetry';

type StudioMissionId = 'click_kpi' | 'crop_table' | 'add_banner';

interface StudioMissionSpec {
  id: StudioMissionId;
  tabLabel: string;
  gestureHint: string;
  targetTag: string;
  desc: string;
}

const MISSIONS: Record<StudioMissionId, StudioMissionSpec> = {
  click_kpi: {
    id: 'click_kpi',
    tabLabel: '1. Click KPI Block',
    gestureHint: 'Step 2: Click ONLY the glowing KPI Metrics block',
    targetTag: '@block:kpi-metrics',
    desc: 'Highlight SLA breaches in amber & show breach indicator',
  },
  crop_table: {
    id: 'crop_table',
    tabLabel: '2. Drag to Crop Table',
    gestureHint: 'Step 2: Drag across the glowing Requests Table to crop',
    targetTag: '@area:preview-crop.png',
    desc: 'Add Search input + Q4 Status Filter to Submissions Table',
  },
  add_banner: {
    id: 'add_banner',
    tabLabel: '3. Add SLA Banner',
    gestureHint: 'Step 2: Click the glowing "+ Add SLA Alert Banner" slot',
    targetTag: '@space:below-table',
    desc: 'Insert SLA Escalation Alert Banner component',
  },
};

const MISSION_ORDER: StudioMissionId[] = ['click_kpi', 'crop_table', 'add_banner'];

const AGENT_PATCH_STEPS = [
  '1. Inspecting app screen & DOM anchor',
  '2. Reading app/web/src/app/dashboard/page.tsx',
  '3. Resolving layout tokens & table schema',
  '4. Applying TSX patch (+14 / -3 lines)',
  '5. Running tsc --noEmit (0 errors)',
  '6. Completing live DOM morph',
];

export const StudioSlide = () => {
  const [mission, setMission] = useState<StudioMissionId>('click_kpi');
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [turnStatus, setTurnStatus] = useState<'Waiting' | 'Updating...' | 'Synced'>('Waiting');
  const [coachVisible, setCoachVisible] = useState(true);
  const [coachText, setCoachText] = useState('Step 1: Click "Visual Edit" on the toolbar');

  const [kpiUpdated, setKpiUpdated] = useState(false);
  const [tableUpdated, setTableUpdated] = useState(false);
  const [bannerAdded, setBannerAdded] = useState(false);
  const [morphBlock, setMorphBlock] = useState<string | null>(null);
  const [updatingBlock, setUpdatingBlock] = useState<string | null>(null);

  const [chatUserMention, setChatUserMention] = useState<{ tag: string; desc: string } | null>(null);
  const [chatSteps, setChatSteps] = useState<string[]>([]);

  const [cropRect, setCropRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  const previewRef = useRef<HTMLDivElement | null>(null);
  const tableRef = useRef<HTMLDivElement | null>(null);
  const chatLogRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [chatSteps, chatUserMention]);

  const resetMission = useCallback(
    (nextMission: StudioMissionId) => {
      clearTimers();
      setMission(nextMission);
      setStep(0);
      setTurnStatus('Waiting');
      setCoachVisible(true);
      setCoachText('Step 1: Click "Visual Edit" on the toolbar');
      setUpdatingBlock(null);
      setMorphBlock(null);
      setCropRect(null);
      setChatUserMention(null);
      setChatSteps([]);
    },
    [clearTimers],
  );

  const spec = MISSIONS[mission];

  const handleToggleVisualEdit = () => {
    if (step !== 0) return;
    setStep(1);
    setCoachText(spec.gestureHint);
  };

  const selectTargetForMission = useCallback(() => {
    setStep(2);
    setCoachText('Step 3: Click "Apply Edit"');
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

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!dragged) return;
      const clearId = window.setTimeout(() => setCropRect(null), 450);
      timersRef.current.push(clearId);
      selectTargetForMission();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleApplyEdit = () => {
    if (step !== 2) return;
    setStep(3);
    setCoachVisible(false);
    setTurnStatus('Updating...');
    setUpdatingBlock(mission);
    setChatUserMention({ tag: spec.targetTag, desc: spec.desc });
    setChatSteps([]);
    trackEvent('interaction', 'studio_apply_visual_edit', { target: mission });

    AGENT_PATCH_STEPS.forEach((txt, idx) => {
      const tid = window.setTimeout(() => {
        setChatSteps((prev) => [...prev, txt]);
        if (idx === AGENT_PATCH_STEPS.length - 1) {
          setUpdatingBlock(null);
          if (mission === 'click_kpi') setKpiUpdated(true);
          if (mission === 'crop_table') setTableUpdated(true);
          if (mission === 'add_banner') setBannerAdded(true);
          setStep(4);
          setTurnStatus('Synced');
          setMorphBlock(mission);
          trackEvent('interaction', 'studio_mission_complete', { target: mission });
          const clearMorph = window.setTimeout(() => setMorphBlock(null), 1000);
          timersRef.current.push(clearMorph);
        }
      }, 210 * (idx + 1));
      timersRef.current.push(tid);
    });
  };

  const isTarget = (m: StudioMissionId) => step === 1 && mission === m;
  const isDimmed = (m?: StudioMissionId) => step === 1 && mission !== m;

  return (
    <BrowserWindow
      url="https://studio.internal.app/apps/policy-tracker"
      usageNote="2 non-tech colleagues shipping apps"
      blockId="app-studio"
      blockName="WebApp Studio"
      filePath="src/components/keynote/StudioSlide.tsx"
    >
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="mission-bar">
          <div className="keynote-tabs" role="tablist" aria-label="Studio visual edit missions">
            {MISSION_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mission === id}
                disabled={step === 3}
                onClick={() => resetMission(id)}
                className="keynote-tab"
              >
                <span>{MISSIONS[id].tabLabel}</span>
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
            {step === 4 && (
              <button
                type="button"
                onClick={() => resetMission(mission)}
                className="btn btn-sm btn-secondary btn-icon"
                aria-label="Replay Studio mission"
                title="Replay Studio mission"
              >
                <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[0.85fr_1.15fr]">
          {/* Left: AI Builder Chat */}
          <div className="border-b md:border-b-0 md:border-r border-bea-border bg-bea-surface-subtle flex flex-col min-h-0">
            <div className="px-3 py-2 border-b border-bea-border flex items-center justify-between text-xs font-semibold text-bea-text-secondary">
              <span>AI Builder Chat</span>
              <span className="inline-flex items-center gap-1.5 leading-none">
                {turnStatus === 'Updating...' && (
                  <Loader2 className="size-3.5 shrink-0 animate-spin text-solar-orange" aria-hidden="true" />
                )}
                <span>{turnStatus}</span>
              </span>
            </div>

            <div
              ref={chatLogRef}
              className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 text-xs leading-relaxed"
            >
              <div className="px-2.5 py-2 rounded-lg bg-bea-canvas border border-bea-border text-bea-text-primary">
                <strong>Studio Agent:</strong> Pick a mission tab above and follow the highlighted
                target on the preview.
              </div>

              {chatUserMention && (
                <div className="px-2.5 py-2 rounded-lg bg-solar-red/10 border border-solar-red/35 text-bea-text-primary">
                  <span className="font-mono font-bold text-solar-red mr-1.5">
                    {chatUserMention.tag}
                  </span>
                  <span>{chatUserMention.desc}</span>
                </div>
              )}

              {chatSteps.map((txt) => (
                <div
                  key={txt}
                  className="px-2.5 py-1.5 rounded-md bg-bea-canvas border border-bea-border flex items-center justify-between gap-2"
                >
                  <span className="text-bea-text-primary">{txt}</span>
                  <CheckCircle2
                    className="size-3.5 shrink-0 text-bea-emerald"
                    aria-hidden="true"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Right: Live Preview Stage */}
          <div className="flex flex-col min-h-0 relative">
            <div className="px-3 py-2 border-b border-bea-border bg-bea-surface-subtle flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleToggleVisualEdit}
                className={`btn btn-sm ${
                  step === 0 ? 'btn-secondary target-ring' : 'btn-primary'
                }`}
              >
                <Pencil className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{step >= 1 ? 'Done Editing' : 'Visual Edit'}</span>
              </button>

              {step >= 1 ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-solar-red leading-none">
                  <span className="size-2 rounded-full bg-solar-red shrink-0" />
                  <span>EDITING</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-bea-emerald leading-none">
                  <span className="size-2 rounded-full bg-bea-emerald shrink-0" />
                  <span>LIVE</span>
                </span>
              )}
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
                  className="absolute border-2 border-dashed border-solar-red bg-solar-red/10 rounded-md pointer-events-none z-10"
                  style={{
                    left: cropRect.left,
                    top: cropRect.top,
                    width: cropRect.width,
                    height: cropRect.height,
                  }}
                />
              )}

              {/* Header block (non-target) */}
              <div className={`ai-block-sim ${isDimmed() ? 'is-dimmed' : ''}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-bea-text-strong">
                      Team Policy &amp; Leave Tracker
                    </div>
                    <div className="text-xs text-bea-text-secondary">Q4 Compliance Overview</div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-bea-emerald">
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
                onClick={() => handleBlockClick('click_kpi')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleBlockClick('click_kpi');
                  }
                }}
                className={`ai-block-sim ${isTarget('click_kpi') ? 'target-ring cursor-pointer' : ''} ${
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
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <div className="text-xs text-bea-text-secondary">Open Requests</div>
                      <div className="text-lg font-bold text-bea-text-strong">24</div>
                    </div>
                    <div>
                      <div className="text-xs text-bea-text-secondary">Auto-Cleared</div>
                      <div className="text-lg font-bold text-bea-emerald">94%</div>
                    </div>
                    <div>
                      <div className="text-xs text-bea-text-secondary">Avg SLA</div>
                      <div
                        className={`text-lg font-bold ${
                          kpiUpdated ? 'text-solar-orange' : 'text-solar-red'
                        }`}
                      >
                        {kpiUpdated ? '1.2h (2 Near SLA)' : '1.2h'}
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
                className={`ai-block-sim ${isTarget('crop_table') ? 'target-ring' : ''} ${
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
                  <>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-bea-text-strong">
                        {tableUpdated
                          ? 'Recent Submissions · Search + Q4 Filter'
                          : 'Recent Submissions (Drag across me in Mission 2)'}
                      </span>
                      {isTarget('crop_table') && (
                        <button
                          type="button"
                          onClick={selectTargetForMission}
                          className="sr-only"
                        >
                          Select Submissions Table Crop
                        </button>
                      )}
                    </div>
                    <div className="text-xs text-bea-text-secondary flex items-center justify-between">
                      <span>#REQ-108 · Overseas Meal Policy</span>
                      <span className="text-bea-emerald font-bold">Approved</span>
                    </div>
                  </>
                )}
              </div>

              {/* Mission 3 Inserted Banner */}
              {bannerAdded && (
                <div
                  className={`ai-block-sim border-solar-orange ${
                    morphBlock === 'add_banner' ? 'morph-success' : ''
                  }`}
                >
                  <strong className="text-xs text-solar-orange">SLA Alert Banner:</strong>{' '}
                  <span className="text-xs text-bea-text-primary">
                    2 claims approaching 2h People Ops SLA cutoff.
                  </span>
                </div>
              )}

              {/* Mission 3 Target: Empty Slot */}
              <div
                id="studioAddSlot"
                role="button"
                tabIndex={isTarget('add_banner') ? 0 : -1}
                aria-busy={updatingBlock === 'add_banner'}
                onClick={() => handleBlockClick('add_banner')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleBlockClick('add_banner');
                  }
                }}
                className={`ai-block-sim border-dashed text-center ${
                  isTarget('add_banner') ? 'target-ring cursor-pointer' : ''
                } ${isDimmed('add_banner') ? 'is-dimmed' : ''} ${
                  step === 2 && mission === 'add_banner' ? 'is-selected' : ''
                }`}
              >
                {updatingBlock === 'add_banner' ? (
                  <div className="space-y-2 py-1 text-left">
                    <span className="sr-only" role="status">
                      Loading...
                    </span>
                    <div className="skeleton skeleton-text w-2/5" aria-hidden="true" />
                    <div className="skeleton skeleton-text w-3/4" aria-hidden="true" />
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-solar-red">
                    + Add SLA Alert Banner Here (Mission 3)
                  </span>
                )}
              </div>
            </div>

            {step === 2 && (
              <div className="absolute left-3 right-3 bottom-2.5 z-20 bg-bea-canvas border border-solar-red rounded-lg px-3 py-2 shadow-lg flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-solar-red shrink-0">
                  {spec.targetTag}
                </span>
                <span className="text-xs text-bea-text-primary flex-1 truncate">{spec.desc}</span>
                <button
                  type="button"
                  onClick={handleApplyEdit}
                  className="btn btn-sm btn-primary target-ring"
                >
                  <span>Apply Edit</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </BrowserWindow>
  );
};
