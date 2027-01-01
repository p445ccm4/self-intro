import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileSpreadsheet,
  Scale,
  User,
  XCircle,
} from 'lucide-react';
import type { ScenarioPack } from '../../types/ecosystem';
import { trackEvent } from '../../services/telemetry';

interface AskAskMockupProps {
  scenario: ScenarioPack;
  onNextStep?: () => void;
}

export const AskAskMockup = ({ scenario, onNextStep }: AskAskMockupProps) => {
  const { askask } = scenario;
  const [selectedEnv, setSelectedEnv] = useState<string>(askask.envFlow[2] ?? 'uat');
  const [selectedCaseIdx, setSelectedCaseIdx] = useState<number>(0);
  const [selectedRunIdx, setSelectedRunIdx] = useState<number>(0);
  const [showXlsxPreview, setShowXlsxPreview] = useState<boolean>(false);

  useEffect(() => {
    setSelectedEnv(askask.envFlow[2] ?? askask.envFlow[0] ?? 'uat');
    setSelectedCaseIdx(0);
    setSelectedRunIdx(0);
    setShowXlsxPreview(false);
  }, [scenario.id, askask.envFlow]);

  const activeCase = askask.cases[selectedCaseIdx] ?? askask.cases[0];
  const runs = activeCase?.runs ?? [];
  const activeRun = runs[selectedRunIdx] ?? runs[0];

  const handleToggleRun = (idx: number) => {
    setSelectedRunIdx(idx);
    const run = runs[idx];
    trackEvent('interaction', 'askask_toggle_flaky_run', {
      target: run ? `run_${run.runIndex}_${run.status}` : `run_${idx}`,
    });
  };

  const handleSelectCase = (idx: number) => {
    setSelectedCaseIdx(idx);
    setSelectedRunIdx(0);
  };

  return (
    <div className="glass-panel p-4 sm:p-6 space-y-5">
      {/* Header & Environment Flow */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-bea-border pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tag tag-neutral font-mono text-[11px]">STEP 04 · ASKASK* EVAL</span>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-bea-surface-subtle border border-bea-border text-bea-text-secondary">
              Suite: {askask.suiteId}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-bea-text-strong">
            {askask.agentName}
          </h3>
        </div>

        {/* sbx -> dev -> uat -> prod Environment Flow Pills */}
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Environment progression">
          {askask.envFlow.map((env, idx) => {
            const active = env === selectedEnv;
            return (
              <div key={env} className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedEnv(env)}
                  className={`px-2.5 py-1 rounded-full font-mono text-xs font-semibold uppercase transition-all border ${
                    active
                      ? 'btn-solar shadow-xs'
                      : 'bg-bea-surface-subtle border-bea-border text-bea-text-secondary hover:text-bea-text-strong'
                  }`}
                  aria-pressed={active}
                >
                  {env}
                </button>
                {idx < askask.envFlow.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-bea-text-secondary shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card p-3.5">
          <div className="text-[11px] text-bea-text-secondary font-medium">
            Mean Score ({selectedEnv.toUpperCase()})
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold text-bea-text-strong tabular-nums">
              {askask.meanScore}
            </span>
            <span className="text-xs font-mono text-bea-text-secondary">{askask.stdDev}</span>
          </div>
        </div>

        <div className="card p-3.5">
          <div className="text-[11px] text-bea-text-secondary font-medium">
            Pass@5 (Any Success)
          </div>
          <div className="text-xl font-bold text-bea-text-strong mt-1 tabular-nums">
            {askask.passAt5}
          </div>
        </div>

        <div className="card p-3.5">
          <div className="text-[11px] text-bea-text-secondary font-medium">
            Pass^5 (All-5 Strict)
          </div>
          <div className="text-xl font-bold text-bea-text-strong mt-1 tabular-nums">
            {askask.passPow5}
          </div>
        </div>

        <div className="card p-3.5">
          <div className="text-[11px] text-bea-text-secondary font-medium">Flaky Cases</div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xl font-bold text-bea-text-strong tabular-nums">
              {askask.flakyCount}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/15 border border-amber-500/35 text-bea-text-strong">
              <AlertTriangle className="w-3 h-3 text-solar-orange" />
              Needs Grounding
            </span>
          </div>
        </div>
      </div>

      {/* Case Inspector + Run Toggle */}
      {activeCase && activeRun && (
        <div className="card p-4 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-bea-border pb-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {askask.cases.length > 1 ? (
                  <div className="inline-flex items-center gap-1">
                    {askask.cases.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCase(idx)}
                        className={`px-2 py-0.5 rounded font-mono text-xs font-bold border transition-all ${
                          idx === selectedCaseIdx
                            ? 'bg-bea-card border-bea-border-strong text-bea-text-strong'
                            : 'bg-bea-surface-subtle border-bea-border text-bea-text-secondary hover:text-bea-text-strong'
                        }`}
                      >
                        {c.id}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-bea-surface-subtle border border-bea-border text-bea-text-strong">
                    Case {activeCase.id}
                  </span>
                )}
                <span className="text-xs text-bea-text-secondary">
                  Expected: {activeCase.expectedBehavior}
                </span>
              </div>
              <p className="text-sm font-semibold text-bea-text-strong">{activeCase.question}</p>
            </div>

            {/* Run 1 (PASS) vs Flaky Run Toggle */}
            <div
              className="inline-flex flex-wrap p-1 rounded-xl bg-bea-surface-subtle border border-bea-border shrink-0 gap-1"
              role="group"
              aria-label="Compare evaluation runs"
            >
              {runs.map((r, idx) => {
                const active = idx === selectedRunIdx;
                return (
                  <button
                    key={r.runIndex}
                    type="button"
                    onClick={() => handleToggleRun(idx)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                      active
                        ? 'bg-bea-card text-bea-text-strong border border-bea-border-strong shadow-xs'
                        : 'text-bea-text-secondary hover:text-bea-text-strong border border-transparent'
                    }`}
                    aria-pressed={active}
                  >
                    {r.status === 'PASS' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-bea-emerald" />
                    ) : r.status === 'PARTIAL' ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-solar-orange" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-solar-red" />
                    )}
                    <span>
                      Run {r.runIndex} ({r.status})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-turn Transcript + LLM-as-a-Judge Reasoning */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-bea-text-secondary">
                Multi-Turn Conversation Trace · Run #{activeRun.runIndex}
              </div>
              <div className="space-y-2.5">
                {activeRun.turns.map((turn, tIdx) => (
                  <div key={tIdx} className="space-y-2">
                    <div className="rounded-xl bg-bea-surface-subtle border border-bea-border p-3 flex items-start gap-2.5">
                      <User className="w-4 h-4 text-bea-text-secondary mt-0.5 shrink-0" />
                      <div className="text-xs text-bea-text-primary leading-relaxed">
                        <span className="font-semibold text-bea-text-strong mr-1.5">
                          Turn {tIdx + 1} User:
                        </span>
                        {turn.user}
                      </div>
                    </div>
                    <div className="rounded-xl bg-bea-card border border-bea-border p-3 flex items-start gap-2.5">
                      <Bot className="w-4 h-4 text-bea-blue mt-0.5 shrink-0" />
                      <div className="text-xs text-bea-text-primary leading-relaxed">
                        <span className="font-semibold text-bea-text-strong mr-1.5">
                          Agent Response:
                        </span>
                        {turn.agent}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-3">
              <div
                className={`rounded-xl border p-4 space-y-2.5 ${
                  activeRun.status === 'PASS'
                    ? 'border-emerald-500/35 bg-emerald-500/10'
                    : activeRun.status === 'PARTIAL'
                      ? 'border-amber-500/35 bg-amber-500/10'
                      : 'border-red-500/35 bg-red-500/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-bea-text-strong">
                    <Scale className="w-4 h-4 text-solar-orange" />
                    <span>Gemini LLM-as-a-Judge</span>
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-bea-card border border-bea-border text-bea-text-strong">
                    Score: {activeRun.score.toFixed(1)} · {activeRun.status}
                  </span>
                </div>
                <p className="text-xs text-bea-text-primary leading-relaxed">
                  {activeRun.judgeReason}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowXlsxPreview((v) => !v)}
                className={`btn btn-sm w-full justify-between ${
                  showXlsxPreview ? 'btn-solar' : 'btn-glass'
                }`}
                aria-expanded={showXlsxPreview}
              >
                <span className="inline-flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Preview .xlsx Write-Back</span>
                </span>
                <span className="font-mono text-[11px]">
                  {showXlsxPreview ? 'Hide' : 'Show Columns'}
                </span>
              </button>
            </div>
          </div>

          {/* .xlsx Write-Back Preview */}
          {showXlsxPreview && (
            <div className="rounded-xl border border-bea-border overflow-x-auto bg-bea-surface-subtle/50 animate-pill-fade">
              <div className="px-3.5 py-2 border-b border-bea-border flex items-center justify-between text-xs">
                <span className="font-semibold text-bea-text-strong">
                  Business Excel Write-Back Preview (SQLite SSOT &rarr; Original Columns)
                </span>
                <span className="font-mono text-[11px] text-bea-text-secondary">
                  Zero target-repo pollution
                </span>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Case ID</th>
                    <th>Actual Answer</th>
                    <th>Actual Source</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-mono text-xs font-bold text-bea-text-strong">
                      {askask.xlsxRowPreview.caseId}
                    </td>
                    <td className="text-xs text-bea-text-primary">
                      {askask.xlsxRowPreview.actualAnswer}
                    </td>
                    <td className="font-mono text-xs text-bea-blue">
                      {askask.xlsxRowPreview.actualSource}
                    </td>
                    <td className="text-xs text-bea-text-secondary">
                      {askask.xlsxRowPreview.remarks}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Next Step Closing the Loop */}
      {onNextStep && (
        <div className="flex justify-end">
          <button type="button" onClick={onNextStep} className="btn btn-sm btn-glass">
            <span>Close Loop &rarr; Back to 1. Antigravity Workbench</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
