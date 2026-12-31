import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  Database,
  GitCommitHorizontal,
  History,
  Layers,
  Lock,
  Rocket,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { ScenarioPack } from '../../types/ecosystem';
import { trackEvent } from '../../services/telemetry';

interface StudioMockupProps {
  scenario: ScenarioPack;
  onNextStep?: () => void;
}

type ViewScope = 'single' | 'fleet';
type WorkspaceTab = 'preview' | 'history' | 'manage';

export const StudioMockup = ({ scenario, onNextStep }: StudioMockupProps) => {
  const { studio } = scenario;
  const [scope, setScope] = useState<ViewScope>('single');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('preview');
  const [selectedRowId, setSelectedRowId] = useState<string>(
    studio.previewItems[0]?.id ?? '',
  );
  const [unreleasedOpen, setUnreleasedOpen] = useState<boolean>(true);
  const [unreleasedDiscarded, setUnreleasedDiscarded] = useState<boolean>(false);
  const [publishModalOpen, setPublishModalOpen] = useState<boolean>(false);
  const [publishedSuccess, setPublishedSuccess] = useState<boolean>(false);

  useEffect(() => {
    setScope('single');
    setActiveTab('preview');
    setSelectedRowId(studio.previewItems[0]?.id ?? '');
    setUnreleasedOpen(true);
    setUnreleasedDiscarded(false);
    setPublishModalOpen(false);
    setPublishedSuccess(false);
  }, [scenario.id, studio.previewItems]);

  const handleOpenPublishModal = () => {
    setPublishedSuccess(false);
    setPublishModalOpen(true);
    trackEvent('interaction', 'studio_open_publish_modal', { target: studio.appName });
  };

  const handleConfirmPublish = () => {
    setPublishedSuccess(true);
    trackEvent('interaction', 'studio_confirm_publish', { target: studio.version });
  };

  const fleetCards = [
    {
      name: studio.appName,
      version: studio.version,
      status: 'Healthy',
      persistence: studio.persistence,
      owner: 'Colleague A',
      active: true,
    },
    {
      name: 'policy-qa-portal',
      version: 'v0.5.2',
      status: 'Healthy',
      persistence: 'PostgreSQL + GCS',
      owner: 'Colleague B',
      active: false,
    },
    {
      name: 'ops-checklist-draft',
      version: 'Draft',
      status: 'Draft',
      persistence: 'SQLite (Local Preview)',
      owner: 'Colleague C',
      active: false,
    },
  ];

  const nextSemver = studio.version.startsWith('v0.')
    ? `v0.${Number(studio.version.split('.')[1] ?? 1) + 1}.0`
    : 'v0.4.0';

  return (
    <div className="glass-panel p-4 sm:p-6 space-y-5 relative">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-bea-border pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tag tag-neutral font-mono text-[11px]">STEP 02 · WEBAPP STUDIO</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/15 border border-emerald-500/35 text-bea-text-strong">
              <Lock className="w-3 h-3 text-bea-emerald" />
              Private IAM
            </span>
            <span className="font-mono text-xs text-bea-text-secondary">{studio.version}</span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-bea-text-strong truncate">
            {studio.appName} — Cloud Run Workspace
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Fleet vs Single App Toggle */}
          <div
            className="inline-flex p-1 rounded-xl bg-bea-surface-subtle border border-bea-border"
            role="group"
            aria-label="Studio view mode"
          >
            <button
              type="button"
              onClick={() => setScope('fleet')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                scope === 'fleet'
                  ? 'bg-bea-card text-bea-text-strong border border-bea-border-strong'
                  : 'text-bea-text-secondary hover:text-bea-text-strong border border-transparent'
              }`}
              aria-pressed={scope === 'fleet'}
            >
              All Apps Fleet
            </button>
            <button
              type="button"
              onClick={() => setScope('single')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                scope === 'single'
                  ? 'bg-bea-card text-bea-text-strong border border-bea-border-strong'
                  : 'text-bea-text-secondary hover:text-bea-text-strong border border-transparent'
              }`}
              aria-pressed={scope === 'single'}
            >
              Single App Workspace
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenPublishModal}
            className="btn btn-sm btn-solar"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>Publish / Update</span>
          </button>
        </div>
      </div>

      {/* Fleet View */}
      {scope === 'fleet' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-bea-text-secondary">
            <span>Internal Cloud Run Fleet · IAM Authenticated</span>
            <span>3 Isolated Apps</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {fleetCards.map((app) => (
              <button
                key={app.name}
                type="button"
                onClick={() => setScope('single')}
                className={`card text-left p-4 space-y-3 transition-all hover:border-bea-border-strong ${
                  app.active ? 'ring-1 ring-amber-400/60' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-bea-text-strong truncate">
                    {app.name}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                      app.status === 'Healthy'
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-bea-text-strong'
                        : 'bg-amber-500/15 border-amber-500/35 text-bea-text-strong'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>
                <div className="space-y-1 text-xs text-bea-text-secondary">
                  <div className="flex justify-between">
                    <span>Revision</span>
                    <span className="font-mono text-bea-text-strong">{app.version}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Persistence</span>
                    <span className="text-bea-text-primary truncate max-w-[140px]">
                      {app.persistence}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Builder</span>
                    <span className="text-bea-text-primary">{app.owner}</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-bea-border flex items-center justify-between text-xs font-semibold text-bea-blue">
                  <span>Open Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* Single App Workspace */
        <div className="space-y-4">
          {/* Workspace Tabs */}
          <div className="tabs-list" role="tablist" aria-label="Single App Workspace Tabs">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preview'}
              onClick={() => setActiveTab('preview')}
              className="tab-item"
            >
              <Layers className="w-4 h-4" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'history'}
              onClick={() => setActiveTab('history')}
              className="tab-item"
            >
              <History className="w-4 h-4" />
              <span>History</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'manage'}
              onClick={() => setActiveTab('manage')}
              className="tab-item"
            >
              <Settings2 className="w-4 h-4" />
              <span>Manage</span>
            </button>
          </div>

          {activeTab === 'preview' && (
            <div className="space-y-4">
              <div className="card p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-bea-text-strong">
                      {studio.previewTitle}
                    </h4>
                    <p className="text-xs text-bea-text-secondary">{studio.previewSubtitle}</p>
                  </div>
                  <span className="tag tag-neutral font-mono text-[11px] self-start">
                    Live Sandbox Preview
                  </span>
                </div>

                {/* Live KPIs */}
                <div className="grid grid-cols-3 gap-2.5">
                  {studio.previewMetrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl bg-bea-surface-subtle border border-bea-border p-3"
                    >
                      <div className="text-[11px] text-bea-text-secondary">{m.label}</div>
                      <div className="text-lg sm:text-xl font-bold text-bea-text-strong mt-0.5 tabular-nums">
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Interactive Preview Table */}
                <div className="rounded-xl border border-bea-border overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Workflow Item</th>
                        <th>Owner</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studio.previewItems.map((item) => {
                        const isSelected = item.id === selectedRowId;
                        return (
                          <tr
                            key={item.id}
                            onClick={() => setSelectedRowId(item.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-bea-surface-subtle font-medium' : ''
                            }`}
                          >
                            <td className="font-mono text-xs text-bea-text-strong">{item.id}</td>
                            <td className="text-bea-text-strong">{item.title}</td>
                            <td className="text-bea-text-secondary text-xs">{item.owner}</td>
                            <td>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                  item.status === 'Verified' ||
                                  item.status === 'Cleared' ||
                                  item.status === 'Ready' ||
                                  item.status === 'Active'
                                    ? 'bg-emerald-500/15 border-emerald-500/35 text-bea-text-strong'
                                    : 'bg-amber-500/15 border-amber-500/35 text-bea-text-strong'
                                }`}
                              >
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="card p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-bea-text-strong">
                    Forward-Only SemVer Release Timeline
                  </h4>
                  <p className="text-xs text-bea-text-secondary">
                    Every edit creates a lightweight checkpoint; releases increment immutable SemVer tags.
                  </p>
                </div>
                {unreleasedDiscarded && (
                  <button
                    type="button"
                    onClick={() => {
                      setUnreleasedDiscarded(false);
                      setUnreleasedOpen(true);
                    }}
                    className="btn btn-sm btn-glass"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore Draft</span>
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {studio.checkpoints.map((cp, idx) => {
                  const isUnreleased = cp.tag.toLowerCase().includes('unreleased') || cp.tag.toLowerCase().includes('draft');
                  if (isUnreleased && unreleasedDiscarded) return null;

                  if (isUnreleased) {
                    return (
                      <div
                        key={`${cp.tag}-${idx}`}
                        className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setUnreleasedOpen((v) => !v)}
                            className="flex items-center gap-2 text-left text-xs font-bold text-bea-text-strong"
                          >
                            {unreleasedOpen ? (
                              <ChevronDown className="w-4 h-4 shrink-0" />
                            ) : (
                              <ChevronRight className="w-4 h-4 shrink-0" />
                            )}
                            <span className="font-mono px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40">
                              {cp.tag}
                            </span>
                            <span>Unreleased Workspace Checkpoint</span>
                          </button>
                          <span className="text-[11px] text-bea-text-secondary">{cp.timestamp}</span>
                        </div>
                        {unreleasedOpen && (
                          <div className="pl-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <p className="text-xs text-bea-text-primary">{cp.headline}</p>
                            <button
                              type="button"
                              onClick={() => setUnreleasedDiscarded(true)}
                              className="btn btn-sm btn-glass self-start sm:self-auto"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-solar-red" />
                              <span>Discard Changes</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={`${cp.tag}-${idx}`}
                      className="rounded-xl border border-bea-border bg-bea-surface-subtle p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GitCommitHorizontal className="w-4 h-4 text-bea-emerald shrink-0" />
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-bea-card border border-bea-border text-bea-text-strong">
                          {cp.tag}
                        </span>
                        <span className="text-xs sm:text-sm text-bea-text-primary truncate">
                          {cp.headline}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                        {cp.status === 'live' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/15 border border-emerald-500/35 text-bea-text-strong">
                            Live Revision
                          </span>
                        )}
                        <span className="text-[11px] text-bea-text-secondary">{cp.timestamp}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'manage' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="card p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-bea-text-strong">
                  <Database className="w-4 h-4 text-bea-blue" />
                  <span>Auto-Detected Persistence</span>
                </div>
                <p className="text-sm font-semibold text-bea-text-strong">{studio.persistence}</p>
                <p className="text-xs text-bea-text-secondary leading-relaxed">
                  Automatically provisions isolated PostgreSQL schemas and GCS object storage on publish without manual Terraform steps.
                </p>
              </div>
              <div className="card p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-bea-text-strong">
                  <ShieldCheck className="w-4 h-4 text-bea-emerald" />
                  <span>IAM &amp; Ingress Policy</span>
                </div>
                <p className="text-sm font-mono font-semibold text-bea-text-strong">
                  {studio.accessMode}
                </p>
                <p className="text-xs text-bea-text-secondary leading-relaxed">
                  Zero public endpoints. Traffic is authenticated via corporate Identity Token before reaching container routes.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer Next Step */}
      {onNextStep && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onNextStep}
            className="btn btn-sm btn-glass"
          >
            <span>Next Step in Loop: 3. Computer-Use QA</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Inline Publish Confirmation Modal */}
      {publishModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Cloud Run Publish"
        >
          <div className="glass-panel max-w-md w-full p-5 space-y-4 shadow-2xl border border-bea-border-strong">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-bea-surface-subtle border border-bea-border flex items-center justify-center">
                  <Cloud className="w-4 h-4 text-solar-orange" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-bea-text-strong">
                    Publish / Update Cloud Run Revision
                  </h4>
                  <p className="text-xs text-bea-text-secondary font-mono">{studio.appName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPublishModalOpen(false)}
                className="btn btn-sm btn-icon btn-glass"
                aria-label="Close publish modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-bea-surface-subtle border border-bea-border p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-bea-text-secondary">Release SemVer Tag</span>
                <span className="font-mono font-bold px-2 py-0.5 rounded bg-bea-card border border-bea-border text-bea-text-strong">
                  {nextSemver}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-bea-text-secondary">Auto-Detected Persistence</span>
                <span className="font-semibold text-bea-text-strong text-right">
                  {studio.persistence}
                </span>
              </div>
              <div className="pt-2 border-t border-bea-border flex flex-wrap items-center justify-between gap-2">
                <span className="text-bea-text-secondary">Access Policy</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] font-semibold bg-emerald-500/15 border border-emerald-500/35 text-bea-text-strong">
                  <Lock className="w-3 h-3 text-bea-emerald" />
                  {studio.accessMode}
                </span>
              </div>
            </div>

            {publishedSuccess ? (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 p-3 flex items-center gap-2 text-xs font-semibold text-bea-text-strong">
                <CheckCircle2 className="w-4 h-4 text-bea-emerald shrink-0" />
                <span>
                  Revision {nextSemver} promoted with private IAM routing! Handing off to Computer-Use QA.
                </span>
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPublishModalOpen(false)}
                className="btn btn-sm btn-glass"
              >
                {publishedSuccess ? 'Close' : 'Cancel'}
              </button>
              {!publishedSuccess && (
                <button
                  type="button"
                  onClick={handleConfirmPublish}
                  className="btn btn-sm btn-solar"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Confirm Deploy {nextSemver}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
