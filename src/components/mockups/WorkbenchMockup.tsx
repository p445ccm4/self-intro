import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileCode2,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import type { ExecutionMode, ScenarioPack } from '../../types/ecosystem';
import { trackEvent } from '../../services/telemetry';

interface WorkbenchMockupProps {
  scenario: ScenarioPack;
  onNextStep?: () => void;
}

const MODE_OPTIONS: {
  id: ExecutionMode;
  label: string;
  badge: string;
  desc: string;
}[] = [
  {
    id: 'read_only',
    label: 'View Only',
    badge: 'Read-Only Guard',
    desc: 'Inspects files & logs only. All file writes and shell mutations are blocked by policy.',
  },
  {
    id: 'ask_before_fix',
    label: 'Ask First',
    badge: 'HITL Approval',
    desc: 'Reads freely; pauses every file edit or mutating command behind an SSE ApprovalCard.',
  },
  {
    id: 'sandboxed_auto',
    label: 'Auto-Run',
    badge: 'Sandboxed TDD',
    desc: 'Runs scoped local unit tests automatically while gating external pushes & destructive calls.',
  },
  {
    id: 'unsandboxed_auto',
    label: 'Full',
    badge: 'Full Autonomy',
    desc: 'Executes chained refactor & verification steps inside an isolated branch with full audit trace.',
  },
];

export const WorkbenchMockup = ({ scenario, onNextStep }: WorkbenchMockupProps) => {
  const { workbench } = scenario;
  const [mode, setMode] = useState<ExecutionMode>(workbench.defaultMode);
  const [approvalState, setApprovalState] = useState<'pending' | 'approved' | 'rejected'>('pending');

  useEffect(() => {
    setMode(workbench.defaultMode);
    setApprovalState('pending');
  }, [scenario.id, workbench.defaultMode]);

  const handleModeChange = (nextMode: ExecutionMode) => {
    setMode(nextMode);
    setApprovalState('pending');
    trackEvent('interaction', 'workbench_switch_mode', { target: nextMode });
  };

  const handleApprove = () => {
    if (mode === 'read_only') return;
    setApprovalState('approved');
    trackEvent('interaction', 'workbench_approve_action', { target: workbench.fileTarget });
  };

  const handleReject = () => {
    if (mode === 'read_only') return;
    setApprovalState('rejected');
    trackEvent('interaction', 'workbench_reject_action', { target: workbench.fileTarget });
  };

  const activeModeMeta = MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[1];
  const isReadOnly = mode === 'read_only';
  const isAutoMode = mode === 'sandboxed_auto' || mode === 'unsandboxed_auto';

  return (
    <div className="glass-panel p-4 sm:p-6 space-y-5">
      {/* Window Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-bea-border pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tag tag-neutral font-mono text-[11px]">STEP 01 · WORKBENCH</span>
            <span className="tag tag-brand">{scenario.domainTag}</span>
            <span className="text-xs text-bea-text-secondary truncate">
              Persona: {scenario.colleaguePersona}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-bea-text-strong">
            {workbench.taskTitle}
          </h3>
        </div>

        {/* 4-Way Execution Mode Toggle */}
        <div
          className="inline-grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-bea-surface-subtle border border-bea-border shrink-0"
          role="group"
          aria-label="Execution mode policy"
        >
          {MODE_OPTIONS.map((opt) => {
            const active = opt.id === mode;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleModeChange(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-bea-card text-bea-text-strong border border-bea-border-strong shadow-xs'
                    : 'text-bea-text-secondary hover:text-bea-text-strong border border-transparent'
                }`}
                aria-pressed={active}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode Description Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-bea-surface-subtle border border-bea-border text-xs">
        <div className="flex items-center gap-2 text-bea-text-primary">
          <ShieldCheck className="w-4 h-4 text-bea-emerald shrink-0" />
          <span className="font-semibold text-bea-text-strong">{activeModeMeta.badge}:</span>
          <span className="text-bea-text-secondary">{activeModeMeta.desc}</span>
        </div>
        <span className="font-mono text-[11px] text-bea-text-secondary">
          SSE Stream · ApprovalBroker
        </span>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Agent Reasoning + Proposed Diff & Command */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="card p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-bea-text-strong">
                <Sparkles className="w-4 h-4 text-solar-orange shrink-0" />
                <span>Agent Thinking Summary</span>
              </div>
              <span className="tag tag-neutral font-mono text-[11px]">Isolated Sandbox</span>
            </div>
            <p className="text-sm text-bea-text-primary leading-relaxed">
              {workbench.thinkingSummary}
            </p>
          </div>

          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-bea-text-strong">
                <FileCode2 className="w-4 h-4 text-bea-blue shrink-0" />
                <span>Proposed File Edit</span>
              </div>
              <code className="text-xs font-mono px-2 py-0.5 rounded bg-bea-surface-subtle border border-bea-border text-bea-text-strong">
                {workbench.fileTarget}
              </code>
            </div>

            <div className="rounded-lg bg-slate-950 text-slate-100 p-3 font-mono text-xs space-y-1 overflow-x-auto border border-white/10">
              <div className="text-slate-400"># {workbench.proposedAction}</div>
              <div className="text-emerald-400">+ @mutating_tool(requires_approval=True)</div>
              <div className="text-emerald-400">
                + def apply_validated_change(payload: WorkflowInput) -&gt; AuditResult:
              </div>
              <div className="text-slate-300">
                &nbsp;&nbsp;&nbsp;&nbsp;return broker.execute_in_worktree(payload)
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-bea-surface-subtle border border-bea-border px-3 py-2 font-mono text-xs text-bea-text-primary overflow-x-auto">
              <Terminal className="w-3.5 h-3.5 text-bea-text-secondary shrink-0" />
              <span className="truncate">{workbench.commandPreview}</span>
            </div>
          </div>
        </div>

        {/* Right: Interactive SSE ApprovalCard / Guardrail */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3.5">
          <div className="card p-4 space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-bea-text-secondary">
                  SSE ApprovalCard
                </span>
                {isReadOnly ? (
                  <span className="tag tag-danger">
                    <Lock className="w-3 h-3" />
                    Policy Blocked
                  </span>
                ) : approvalState === 'approved' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/15 border border-emerald-500/35 text-bea-text-strong">
                    <CheckCircle2 className="w-3.5 h-3.5 text-bea-emerald" />
                    Approved
                  </span>
                ) : approvalState === 'rejected' ? (
                  <span className="tag tag-danger">
                    <XCircle className="w-3.5 h-3.5" />
                    Rejected
                  </span>
                ) : isAutoMode ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/15 border border-amber-500/35 text-bea-text-strong">
                    {mode === 'sandboxed_auto' ? 'Auto-Queued in Sandbox' : 'Full Mode Active'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/15 border border-amber-500/35 text-bea-text-strong">
                    Awaiting Human
                  </span>
                )}
              </div>

              <div>
                <p className="text-sm font-semibold text-bea-text-strong">
                  {workbench.proposedAction}
                </p>
                <p className="text-xs text-bea-text-secondary mt-1 leading-relaxed">
                  {workbench.guardNote}
                </p>
              </div>

              {isReadOnly ? (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-bea-text-strong">
                    <ShieldAlert className="w-4 h-4 text-solar-red shrink-0" />
                    <span>View Only Policy Guardrail Active</span>
                  </div>
                  <p className="text-xs text-bea-text-secondary leading-relaxed">
                    Mutations are disabled in <code className="font-mono">read_only</code> mode.
                    Switch to <strong>Ask First</strong> or <strong>Auto-Run</strong> to authorize
                    file edits and verification commands.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-bea-border bg-bea-surface-subtle p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-bea-text-secondary">
                    <span>Target Scope</span>
                    <span className="font-mono text-bea-text-strong">Worktree Branch</span>
                  </div>
                  <div className="flex items-center justify-between text-bea-text-secondary">
                    <span>Verification</span>
                    <span className="font-mono text-bea-text-strong">pytest · zero prod access</span>
                  </div>
                  {approvalState === 'approved' && (
                    <div className="pt-2 mt-2 border-t border-bea-border text-bea-text-strong font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-bea-emerald shrink-0" />
                      <span>
                        Patch applied to sandbox &amp; unit tests passed (100%). Ready for Studio preview.
                      </span>
                    </div>
                  )}
                  {approvalState === 'rejected' && (
                    <div className="pt-2 mt-2 border-t border-bea-border text-bea-text-strong font-medium flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-solar-red shrink-0" />
                      <span>
                        Mutation halted cleanly. Agent rolled back diff &amp; requested revised instructions.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-2 border-t border-bea-border flex flex-wrap items-center justify-between gap-2">
              {isReadOnly ? (
                <button
                  type="button"
                  onClick={() => handleModeChange('ask_before_fix')}
                  className="btn btn-sm btn-solar w-full"
                >
                  Switch to Ask First Mode
                </button>
              ) : approvalState === 'pending' ? (
                <div className="flex items-center gap-2 w-full">
                  <button
                    type="button"
                    onClick={handleApprove}
                    className="btn btn-sm btn-solar flex-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isAutoMode ? 'Confirm Auto-Run' : 'Approve'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReject}
                    className="btn btn-sm btn-glass flex-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setApprovalState('pending')}
                  className="btn btn-sm btn-glass w-full"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Approval Demo</span>
                </button>
              )}
            </div>
          </div>

          {onNextStep && (
            <button
              type="button"
              onClick={onNextStep}
              className="btn btn-sm btn-glass w-full justify-between"
            >
              <span>Next Step in Loop: 2. WebApp Studio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
