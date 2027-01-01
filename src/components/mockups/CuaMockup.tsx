import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Eye,
  Film,
  MousePointer2,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { ScenarioPack } from '../../types/ecosystem';
import { trackEvent } from '../../services/telemetry';

interface CuaMockupProps {
  scenario: ScenarioPack;
  onNextStep?: () => void;
}

const CURSOR_TARGETS: { x: string; y: string; label: string }[] = [
  { x: '22%', y: '24%', label: 'Hydrate & verify header' },
  { x: '48%', y: '44%', label: 'Click interactive filter' },
  { x: '72%', y: '62%', label: 'Inspect detail panel' },
  { x: '80%', y: '82%', label: 'Capture GIF & Contact Sheet' },
];

export const CuaMockup = ({ scenario, onNextStep }: CuaMockupProps) => {
  const { cua } = scenario;
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedStep, setCompletedStep] = useState<number>(cua.steps.length);
  const [activeCursorIdx, setActiveCursorIdx] = useState<number>(0);
  const [rippleKey, setRippleKey] = useState<number>(0);
  const [selectedFrameId, setSelectedFrameId] = useState<string>(
    cua.contactSheetFrames[0]?.id ?? 'f00',
  );
  const [mp4Toast, setMp4Toast] = useState<boolean>(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    setIsRunning(false);
    setCompletedStep(cua.steps.length);
    setActiveCursorIdx(0);
    setSelectedFrameId(cua.contactSheetFrames[0]?.id ?? 'f00');
    setMp4Toast(false);
    return clearTimers;
  }, [scenario.id, cua.steps.length, cua.contactSheetFrames]);

  const handleRunVisualQa = () => {
    clearTimers();
    setIsRunning(true);
    setCompletedStep(0);
    setActiveCursorIdx(0);
    setMp4Toast(false);
    trackEvent('interaction', 'cua_play_qa_walkthrough', { target: cua.teamsCard.appLabel });

    cua.steps.forEach((_, idx) => {
      const tMove = window.setTimeout(() => {
        setActiveCursorIdx(idx);
        setRippleKey((k) => k + 1);
        setSelectedFrameId(cua.contactSheetFrames[idx]?.id ?? `f0${idx}`);
      }, idx * 750 + 120);

      const tDone = window.setTimeout(() => {
        setCompletedStep(idx + 1);
        if (idx === cua.steps.length - 1) {
          setIsRunning(false);
        }
      }, idx * 750 + 620);

      timersRef.current.push(tMove, tDone);
    });
  };

  const cursorPos = CURSOR_TARGETS[activeCursorIdx] ?? CURSOR_TARGETS[0];

  return (
    <div className="glass-panel p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-bea-border pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tag tag-neutral font-mono text-[11px]">
              STEP 03 · COMPUTER-USE QA
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-blue-500/15 border border-blue-500/35 text-bea-text-strong">
              <Eye className="w-3 h-3 text-bea-blue" />
              Playwright + Gemini Vision
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-bea-text-strong">
            Automated Visual QA &amp; Teams Release Card
          </h3>
          <p className="text-xs text-bea-text-secondary truncate">{cua.goal}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRunVisualQa}
            disabled={isRunning}
            className="btn btn-sm btn-solar"
          >
            {isRunning ? (
              <>
                <CircleDot className="w-3.5 h-3.5 animate-pulse" />
                <span>Running QA ({completedStep}/{cua.steps.length})...</span>
              </>
            ) : (
              <>
                {completedStep === cua.steps.length ? (
                  <Play className="w-3.5 h-3.5" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}
                <span>Run Visual QA</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Grid: Mini Browser + Steps on Left, Teams Card on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Mini Browser Viewport + 4 QA Steps */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Simulated Chromium Window */}
          <div className="card p-0 overflow-hidden border border-bea-border">
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-bea-surface-subtle border-b border-bea-border">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <div className="flex-1 mx-2 px-2.5 py-0.5 rounded-md bg-bea-card border border-bea-border font-mono text-[11px] text-bea-text-secondary truncate">
                {cua.targetUrl}
              </div>
              <span className="font-mono text-[10px] text-bea-text-secondary">1280×800</span>
            </div>

            {/* Interactive Stage */}
            <div className="relative h-52 sm:h-56 p-4 bg-bea-surface-subtle/60 overflow-hidden select-none">
              {/* Mocked Internal App UI Elements */}
              <div className="grid grid-cols-12 gap-2.5 h-full">
                <div className="col-span-4 rounded-lg bg-bea-card border border-bea-border p-2.5 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-20 rounded bg-bea-border-strong" />
                    <div className="h-2 w-14 rounded bg-bea-border" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="px-2 py-1 rounded bg-blue-500/15 border border-blue-500/30 text-[10px] font-semibold text-bea-text-strong">
                      Verified Filter
                    </div>
                    <div className="px-2 py-1 rounded bg-bea-surface-subtle border border-bea-border text-[10px] text-bea-text-secondary">
                      Audit Queue
                    </div>
                  </div>
                </div>

                <div className="col-span-8 rounded-lg bg-bea-card border border-bea-border p-3 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-bea-text-strong">
                      {scenario.studio.previewTitle}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-semibold text-bea-text-strong">
                      IAM Auth OK
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {scenario.studio.previewMetrics.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-md bg-bea-surface-subtle border border-bea-border p-1.5"
                      >
                        <div className="text-[9px] text-bea-text-secondary truncate">{m.label}</div>
                        <div className="text-xs font-bold text-bea-text-strong">{m.value}</div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-bea-border">
                    <span className="text-[10px] text-bea-text-secondary font-mono">
                      {cursorPos.label}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-semibold">
                      Export QA
                    </span>
                  </div>
                </div>
              </div>

              {/* Simulated Gliding Cursor + #2563EB Click Ripple */}
              <div
                className="pointer-events-none absolute transition-all duration-500 ease-out z-10"
                style={{ left: cursorPos.x, top: cursorPos.y }}
              >
                {/* #2563EB Ripple */}
                <span
                  key={rippleKey}
                  className="absolute -left-3 -top-3 w-7 h-7 rounded-full border-2 animate-ping"
                  style={{ borderColor: '#2563EB', backgroundColor: 'rgba(37, 99, 235, 0.22)' }}
                />
                <span
                  className="absolute -left-1.5 -top-1.5 w-4 h-4 rounded-full"
                  style={{ backgroundColor: 'rgba(37, 99, 235, 0.35)' }}
                />
                <MousePointer2
                  className="w-5 h-5 drop-shadow-md relative"
                  style={{ color: '#2563EB', fill: '#FFFFFF' }}
                />
              </div>
            </div>
          </div>

          {/* 4-Step Execution Checklist */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {cua.steps.map((s, idx) => {
              const passed = idx < completedStep;
              const active = isRunning && idx === activeCursorIdx;
              return (
                <div
                  key={s.step}
                  className={`rounded-xl border px-3 py-2.5 flex items-start gap-2.5 transition-all ${
                    active
                      ? 'border-blue-500/60 bg-blue-500/10'
                      : passed
                        ? 'border-bea-border bg-bea-surface-subtle'
                        : 'border-bea-border bg-bea-card opacity-70'
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      passed ? 'text-bea-emerald' : 'text-bea-text-secondary opacity-40'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-bea-text-strong truncate">
                      {s.step}. {s.action}
                    </div>
                    <div className="font-mono text-[11px] text-bea-text-secondary truncate">
                      {s.target}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: 4-Frame Contact Sheet + Sanitized Teams Release Card */}
        <div className="lg:col-span-5 space-y-3.5 flex flex-col justify-between">
          {/* Contact Sheet Strip */}
          <div className="card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-bea-text-strong">4-Frame Contact Sheet</span>
              <span className="font-mono text-[11px] text-bea-text-secondary">
                GIF &le; 450 KB
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
              {cua.contactSheetFrames.map((frame, idx) => {
                const isSelected = frame.id === selectedFrameId;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => {
                      setSelectedFrameId(frame.id);
                      setActiveCursorIdx(idx);
                      setRippleKey((k) => k + 1);
                    }}
                    className={`rounded-lg border p-2 text-left transition-all ${
                      isSelected
                        ? 'border-blue-500/70 bg-blue-500/10'
                        : 'border-bea-border bg-bea-surface-subtle hover:border-bea-border-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-bea-text-secondary">
                      <span>{frame.label}</span>
                      <span className="w-2 h-2 rounded-full bg-blue-600" />
                    </div>
                    <div className="text-[11px] font-semibold text-bea-text-strong mt-1 truncate">
                      {frame.caption}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Microsoft Teams Release Card Preview */}
          <div className="card p-4 space-y-3 border-l-4" style={{ borderLeftColor: '#5B5FC7' }}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Send className="w-3.5 h-3.5 shrink-0" style={{ color: '#5B5FC7' }} />
                <span className="text-xs font-bold text-bea-text-strong truncate">
                  Microsoft Teams · Adaptive Release Card
                </span>
              </div>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-bea-surface-subtle border border-bea-border text-bea-text-strong">
                {cua.teamsCard.version}
              </span>
            </div>

            <div className="space-y-1">
              <h4 className="text-sm font-bold text-bea-text-strong">{cua.teamsCard.headline}</h4>
              <div className="flex items-center gap-1.5 text-[11px] text-bea-text-secondary">
                <ShieldCheck className="w-3.5 h-3.5 text-bea-emerald" />
                <span>Sanitized summary · Zero private endpoints exposed</span>
              </div>
            </div>

            <ul className="space-y-1.5 text-xs text-bea-text-primary">
              {cua.teamsCard.summaryBullets.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-bea-emerald mt-1.5 shrink-0" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 border-t border-bea-border flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMp4Toast((v) => !v)}
                className="btn btn-sm btn-glass w-full justify-between"
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Film className="w-3.5 h-3.5 text-bea-blue shrink-0" />
                  <span className="truncate">{cua.teamsCard.mp4Label}</span>
                </span>
                <span className="tag tag-neutral font-mono text-[10px]">.mp4</span>
              </button>
              {mp4Toast && (
                <p className="text-[11px] text-bea-text-secondary">
                  Demo preview: Auth frames trimmed cleanly; signed GCS media link attached for stakeholder sign-off.
                </p>
              )}
            </div>
          </div>

          {onNextStep && (
            <button
              type="button"
              onClick={onNextStep}
              className="btn btn-sm btn-glass w-full justify-between"
            >
              <span>Next Step in Loop: 4. AskAsk* Eval</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
