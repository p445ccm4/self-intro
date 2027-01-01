import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Archive,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Cloud,
  Compass,
  Eye,
  FileDown,
  Filter,
  Globe,
  Inbox,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  Mail,
  MousePointerClick,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Unlock,
  Users,
} from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import { fetchAdminDashboard, patchContactStatus } from '../services/telemetry';
import type {
  AdminDashboardData,
  ContactIntent,
  ContactSubmission,
} from '../types/ecosystem';

type InboxFilter = 'all' | ContactSubmission['status'];

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatIntentLabel(intent: ContactIntent): string {
  switch (intent) {
    case 'hiring':
      return 'Hiring / Leadership';
    case 'architecture':
      return 'Architecture Chat';
    case 'demo_access':
      return 'Private Demo / Repo Access';
    case 'general':
      return 'General';
  }
}

function getStatusTagClass(status: ContactSubmission['status']): string {
  switch (status) {
    case 'unread':
      return 'tag tag-brand';
    case 'replied':
      return 'tag tag-success';
    case 'archived':
      return 'tag tag-neutral';
  }
}

export const AdminPage = () => {
  const [passcode, setPasscode] = useState('');
  const [activePasscode, setActivePasscode] = useState('');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>('all');

  const handleUnlock = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetchAdminDashboard(passcode);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setActivePasscode(passcode);
      setData(res.data);
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch {
      setError('Failed to connect to admin telemetry service.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (!activePasscode || isRefreshing) return;
    setIsRefreshing(true);
    setError(null);

    try {
      const res = await fetchAdminDashboard(activePasscode);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setData(res.data);
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch {
      setError('Unable to refresh dashboard data.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLock = () => {
    setData(null);
    setActivePasscode('');
    setPasscode('');
    setError(null);
    setLastUpdated(null);
  };

  const handleStatusChange = async (
    id: string,
    nextStatus: ContactSubmission['status'],
  ) => {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        contacts: prev.contacts.map((c) =>
          c.id === id ? { ...c, status: nextStatus } : c,
        ),
      };
    });

    await patchContactStatus(activePasscode, id, nextStatus);
  };

  const renderTopNav = () => (
    <header className="max-w-7xl mx-auto mb-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <Link to="/" className="link">
          <ArrowLeft size={18} aria-hidden />
          <span>Back to Portfolio</span>
        </Link>
        <span className="tag tag-neutral">
          <ShieldCheck size={13} aria-hidden />
          Private Telemetry &amp; Inbox
        </span>
      </div>
      <ThemeToggle />
    </header>
  );

  if (!data) {
    return (
      <div className="min-h-screen px-4 sm:px-8 py-8 text-bea-text-primary">
        {renderTopNav()}

        <main className="max-w-md mx-auto mt-10 sm:mt-16">
          <div className="glass-panel p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-solar-red/10 text-solar-red">
                <Lock size={22} aria-hidden />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-bea-text-strong">
                  Admin Dashboard
                </h1>
                <p className="text-sm text-bea-text-secondary">
                  Visitor telemetry, funnel conversion &amp; contact inbox
                </p>
              </div>
            </div>

            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-passcode"
                  className="block text-sm font-medium text-bea-text-strong"
                >
                  Admin Passcode
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  className="input"
                  placeholder="Enter passcode..."
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (error) setError(null);
                  }}
                  disabled={isLoading}
                  autoFocus
                />
              </div>

              {error && (
                <div className="alert border-solar-red/40" role="alert">
                  <AlertCircle size={17} className="text-solar-red shrink-0 mt-0.5" aria-hidden />
                  <span className="text-sm text-bea-text-strong">{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-solar w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <Unlock size={16} aria-hidden />
                    <span>Unlock Dashboard</span>
                  </>
                )}
              </button>
            </form>

            <div className="alert">
              <Sparkles size={16} className="text-solar-orange shrink-0 mt-0.5" aria-hidden />
              <p className="text-xs text-bea-text-secondary leading-relaxed">
                In local/Vercel preview without{' '}
                <code className="font-mono font-semibold text-bea-text-primary">
                  ADMIN_PASSWORD
                </code>{' '}
                configured, enter any passcode (e.g.{' '}
                <code className="font-mono font-semibold text-bea-text-primary">
                  demo
                </code>
                ) to inspect live session telemetry &amp; sample dashboard.
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const maxDailyMetric = Math.max(
    1,
    ...data.dailySeries.flatMap((pt) => [pt.visitors, pt.interactions]),
  );

  const totalSourceCount = Math.max(
    1,
    data.sourceBreakdown.reduce((sum, s) => sum + s.count, 0),
  );
  const sortedSources = [...data.sourceBreakdown].sort((a, b) => b.count - a.count);

  const maxInteractionCount = Math.max(
    1,
    ...data.topInteractions.map((item) => item.count),
  );

  const unreadCount = data.contacts.filter((c) => c.status === 'unread').length;
  const repliedCount = data.contacts.filter((c) => c.status === 'replied').length;
  const archivedCount = data.contacts.filter((c) => c.status === 'archived').length;

  const filteredContacts =
    inboxFilter === 'all'
      ? data.contacts
      : data.contacts.filter((c) => c.status === inboxFilter);

  const kpiCards = [
    {
      label: 'Total Visitors',
      value: data.totalVisitors,
      icon: <Users size={18} aria-hidden />,
      accent: 'text-solar-red',
    },
    {
      label: 'Page Views',
      value: data.totalPageViews,
      icon: <Eye size={18} aria-hidden />,
      accent: 'text-bea-blue',
    },
    {
      label: 'Interactions',
      value: data.totalInteractions,
      icon: <MousePointerClick size={18} aria-hidden />,
      accent: 'text-solar-orange',
    },
    {
      label: 'AI Mockups Generated',
      value: data.aiGenerationsCount,
      icon: <Sparkles size={18} aria-hidden />,
      accent: 'text-bea-emerald',
    },
    {
      label: 'Resume Downloads',
      value: data.resumeDownloads,
      icon: <FileDown size={18} aria-hidden />,
      accent: 'text-bea-text-strong',
    },
  ];

  return (
    <div className="min-h-screen px-4 sm:px-8 py-8 text-bea-text-primary">
      {renderTopNav()}

      <main className="max-w-7xl mx-auto space-y-6">
        {/* 1) Mode Banner + Refresh + Lock */}
        <section className="glass-panel p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                data.mode === 'cloud'
                  ? 'bg-bea-emerald/15 text-bea-emerald'
                  : 'bg-solar-orange/15 text-solar-orange'
              }`}
            >
              {data.mode === 'cloud' ? (
                <Cloud size={20} aria-hidden />
              ) : (
                <Laptop size={20} aria-hidden />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-bea-text-strong">
                  {data.mode === 'cloud'
                    ? 'Cloud Live DB'
                    : 'Local Preview Mode (Browser Telemetry + Seeded Baseline)'}
                </h1>
                <span className={data.mode === 'cloud' ? 'tag tag-success' : 'tag tag-warning'}>
                  {data.mode === 'cloud' ? 'Live Production' : 'Preview Mode'}
                </span>
              </div>
              <p className="text-xs text-bea-text-secondary mt-0.5">
                {lastUpdated ? `Last synced at ${lastUpdated}` : 'Synced'} ·{' '}
                {unreadCount} unread message{unreadCount === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleRefresh}
              className="btn btn-glass btn-sm"
              disabled={isRefreshing}
            >
              <RefreshCw
                size={14}
                className={isRefreshing ? 'animate-spin' : undefined}
                aria-hidden
              />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              className="btn btn-glass btn-sm"
            >
              <Lock size={14} aria-hidden />
              <span>Lock</span>
            </button>
          </div>
        </section>

        {error && (
          <div className="alert border-solar-red/40" role="alert">
            <AlertCircle size={18} className="text-solar-red shrink-0" aria-hidden />
            <span className="text-sm text-bea-text-strong">{error}</span>
          </div>
        )}

        {/* 2) 5 KPI Cards */}
        <section
          aria-label="Key Performance Indicators"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          {kpiCards.map((kpi) => (
            <div key={kpi.label} className="card space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-bea-text-secondary">
                  {kpi.label}
                </span>
                <span className={kpi.accent}>{kpi.icon}</span>
              </div>
              <p className="text-3xl font-bold text-bea-text-strong tabular-nums">
                {kpi.value.toLocaleString()}
              </p>
            </div>
          ))}
        </section>

        {/* 3) 7-Day Daily Trend Chart */}
        <section className="glass-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <TrendingUp size={18} className="text-solar-red" aria-hidden />
              <h2 className="text-lg font-bold text-bea-text-strong">
                7-Day Daily Trend
              </h2>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-bea-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-solar-red inline-block" />
                Visitors
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-solar-orange inline-block" />
                Interactions
              </span>
            </div>
          </div>

          <div className="relative pt-4">
            <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-48 border-b border-bea-border pb-2">
              {data.dailySeries.map((point) => {
                const visitorPct = Math.max(
                  point.visitors > 0 ? 6 : 0,
                  Math.round((point.visitors / maxDailyMetric) * 100),
                );
                const interactionPct = Math.max(
                  point.interactions > 0 ? 6 : 0,
                  Math.round((point.interactions / maxDailyMetric) * 100),
                );

                return (
                  <div
                    key={point.date}
                    className="flex flex-col items-center justify-end h-full gap-1.5 group"
                    title={`${point.date}: ${point.visitors} visitors, ${point.views} views, ${point.interactions} interactions`}
                  >
                    <div className="text-[11px] font-mono text-bea-text-secondary opacity-85 group-hover:opacity-100 tabular-nums text-center leading-tight">
                      <span className="text-solar-red font-semibold">{point.visitors}</span>
                      <span className="mx-0.5 text-bea-text-secondary">/</span>
                      <span className="text-solar-orange font-semibold">{point.interactions}</span>
                    </div>

                    <div className="w-full flex items-end justify-center gap-1 sm:gap-1.5 flex-1 min-h-0 px-0.5 sm:px-2">
                      <div
                        className="w-1/2 max-w-[1.25rem] rounded-t-md bg-solar-red/85 group-hover:bg-solar-red transition-all duration-300"
                        style={{ height: `${visitorPct}%` }}
                        aria-label={`${point.date} visitors: ${point.visitors}`}
                      />
                      <div
                        className="w-1/2 max-w-[1.25rem] rounded-t-md bg-solar-orange/85 group-hover:bg-solar-orange transition-all duration-300"
                        style={{ height: `${interactionPct}%` }}
                        aria-label={`${point.date} interactions: ${point.interactions}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-4 pt-2">
              {data.dailySeries.map((point) => (
                <div
                  key={point.date}
                  className="text-center text-xs font-mono text-bea-text-secondary tabular-nums"
                >
                  {point.date}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4) Traffic Source Breakdown + Section Conversion Funnel */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Traffic Source Breakdown */}
          <div className="glass-panel p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Globe size={18} className="text-bea-blue" aria-hidden />
              <h2 className="text-lg font-bold text-bea-text-strong">
                Traffic Source Breakdown
              </h2>
            </div>

            <div className="space-y-3.5">
              {sortedSources.map((src) => {
                const share = Math.round((src.count / totalSourceCount) * 100);
                return (
                  <div key={src.source} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-bea-text-strong">
                        {src.source}
                      </span>
                      <span className="font-mono text-xs text-bea-text-secondary tabular-nums">
                        {src.count} ({share}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-bea-surface-subtle overflow-hidden border border-bea-border">
                      <div
                        className="h-full rounded-full bg-solar transition-all duration-500"
                        style={{ width: `${Math.max(share, 3)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section Conversion Funnel */}
          <div className="glass-panel p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Filter size={18} className="text-bea-emerald" aria-hidden />
              <h2 className="text-lg font-bold text-bea-text-strong">
                Section Conversion Funnel
              </h2>
            </div>

            <div className="space-y-3.5">
              {data.sectionFunnel.map((step, index) => (
                <div key={step.section} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-bea-text-strong truncate">
                      <span className="font-mono text-xs text-bea-text-secondary mr-1.5">
                        {index + 1}.
                      </span>
                      {step.label}
                    </span>
                    <span className="font-mono text-xs text-bea-text-secondary tabular-nums shrink-0">
                      {step.visitors} visitors ·{' '}
                      <span className="font-semibold text-bea-text-strong">
                        {step.rate}%
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-bea-surface-subtle overflow-hidden border border-bea-border">
                    <div
                      className="h-full rounded-full bg-bea-emerald/85 transition-all duration-500"
                      style={{ width: `${Math.max(step.rate, 3)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5) Top Clicked Interactions + Recent AI Mockup Prompts */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Clicked Interactions */}
          <div className="glass-panel p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <MousePointerClick size={18} className="text-solar-orange" aria-hidden />
              <h2 className="text-lg font-bold text-bea-text-strong">
                Top Clicked Interactions
              </h2>
            </div>

            {data.topInteractions.length === 0 ? (
              <p className="text-sm text-bea-text-secondary">
                No interaction events recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data.topInteractions.map((item, idx) => {
                  const pct = Math.round((item.count / maxInteractionCount) * 100);
                  return (
                    <div
                      key={item.name}
                      className="card py-2.5 px-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs text-bea-text-secondary w-5 shrink-0">
                            #{idx + 1}
                          </span>
                          <code className="font-mono text-xs sm:text-sm font-semibold text-bea-text-strong truncate">
                            {item.name}
                          </code>
                        </div>
                        <span className="tag tag-neutral tabular-nums shrink-0">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-bea-surface-subtle overflow-hidden">
                        <div
                          className="h-full rounded-full bg-solar-orange/80"
                          style={{ width: `${Math.max(pct, 4)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent AI Mockup Prompts */}
          <div className="glass-panel p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Sparkles size={18} className="text-solar-red" aria-hidden />
              <h2 className="text-lg font-bold text-bea-text-strong">
                Recent AI Mockup Prompts
              </h2>
            </div>

            {data.recentAiPrompts.length === 0 ? (
              <p className="text-sm text-bea-text-secondary">
                No AI mockup generations recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {data.recentAiPrompts.map((entry, idx) => (
                  <div
                    key={`${entry.timestamp}-${idx}`}
                    className="card space-y-2"
                  >
                    <p className="text-sm font-medium text-bea-text-strong leading-relaxed">
                      &ldquo;{entry.prompt}&rdquo;
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-bea-text-secondary">
                      <span className="tag tag-neutral">{entry.mode}</span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Clock size={12} aria-hidden />
                        {formatTimestamp(entry.timestamp)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 6) Recent Anonymous Visitor Journeys */}
        <section className="glass-panel p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Compass size={18} className="text-bea-blue" aria-hidden />
            <h2 className="text-lg font-bold text-bea-text-strong">
              Recent Anonymous Visitor Journeys
            </h2>
          </div>

          {data.recentJourneys.length === 0 ? (
            <p className="text-sm text-bea-text-secondary">
              No visitor journeys recorded yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.recentJourneys.map((journey) => (
                <div key={journey.visitorId} className="card space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold text-bea-text-strong truncate">
                        {journey.visitorId}
                      </p>
                      <p className="text-xs text-bea-text-secondary mt-0.5 inline-flex items-center gap-1">
                        <Clock size={12} aria-hidden />
                        {formatTimestamp(journey.lastSeen)} · {journey.eventsCount} events
                      </p>
                    </div>
                    <span className="tag tag-neutral shrink-0">
                      {journey.source}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-bea-text-secondary">
                      Sections Visited
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {journey.sections.map((sec, i) => (
                        <span key={`${sec}-${i}`} className="tag tag-neutral text-[11px]">
                          {sec}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-bea-text-secondary">
                      Interaction Highlights
                    </p>
                    <ul className="space-y-1 text-xs text-bea-text-primary">
                      {journey.highlights.map((hl, i) => (
                        <li key={`${hl}-${i}`} className="flex items-start gap-1.5">
                          <Activity size={12} className="text-solar-orange shrink-0 mt-0.5" aria-hidden />
                          <span className="break-words">{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 7) Contact Submissions Inbox */}
        <section className="glass-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Inbox size={18} className="text-solar-red" aria-hidden />
              <h2 className="text-lg font-bold text-bea-text-strong">
                Contact Submissions Inbox
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter inbox">
              {(
                [
                  { id: 'all', label: `All (${data.contacts.length})` },
                  { id: 'unread', label: `Unread (${unreadCount})` },
                  { id: 'replied', label: `Replied (${repliedCount})` },
                  { id: 'archived', label: `Archived (${archivedCount})` },
                ] as { id: InboxFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInboxFilter(tab.id)}
                  aria-pressed={inboxFilter === tab.id}
                  className={`btn btn-sm ${
                    inboxFilter === tab.id ? 'btn-solar' : 'btn-glass'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredContacts.length === 0 ? (
            <div className="card text-center py-8 text-sm text-bea-text-secondary">
              No contact submissions match this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredContacts.map((item) => (
                <article
                  key={item.id}
                  className="card space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-bea-text-strong">
                          {item.name}
                        </h3>
                        <span className={getStatusTagClass(item.status)}>
                          {item.status}
                        </span>
                        <span className="tag tag-neutral">
                          {formatIntentLabel(item.intent)}
                        </span>
                        {item.requestRepoAccess && (
                          <span className="tag tag-brand">
                            <KeyRound size={11} aria-hidden />
                            Repo / Demo Access
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-bea-text-secondary">
                        <span className="inline-flex items-center gap-1.5 text-bea-text-primary font-medium">
                          <Mail size={13} aria-hidden />
                          {item.contact}
                        </span>
                        {item.company && (
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 size={13} aria-hidden />
                            {item.company}
                          </span>
                        )}
                        {item.source && (
                          <span className="inline-flex items-center gap-1.5">
                            <Globe size={13} aria-hidden />
                            Source: {item.source}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <Clock size={13} aria-hidden />
                          {formatTimestamp(item.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Status Buttons */}
                    <div
                      className="flex flex-wrap items-center gap-2 shrink-0"
                      role="group"
                      aria-label={`Set status for ${item.name}`}
                    >
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(item.id, 'unread')}
                        aria-pressed={item.status === 'unread'}
                        className={`btn btn-sm ${
                          item.status === 'unread' ? 'btn-solar' : 'btn-glass'
                        }`}
                      >
                        <Mail size={13} aria-hidden />
                        <span>Unread</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(item.id, 'replied')}
                        aria-pressed={item.status === 'replied'}
                        className={`btn btn-sm ${
                          item.status === 'replied' ? 'btn-solar' : 'btn-glass'
                        }`}
                      >
                        <CheckCircle2 size={13} aria-hidden />
                        <span>Replied</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(item.id, 'archived')}
                        aria-pressed={item.status === 'archived'}
                        className={`btn btn-sm ${
                          item.status === 'archived' ? 'btn-solar' : 'btn-glass'
                        }`}
                      >
                        <Archive size={13} aria-hidden />
                        <span>Archived</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-bea-text-primary leading-relaxed whitespace-pre-wrap bg-bea-surface-subtle/60 border border-bea-border rounded-xl p-3.5">
                    {item.message}
                  </p>

                  {item.visitedSections.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-bea-text-secondary">
                      <span className="font-semibold mr-1">Visited sections:</span>
                      {item.visitedSections.map((sec, idx) => (
                        <span key={`${sec}-${idx}`} className="tag tag-neutral text-[11px]">
                          {sec}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default AdminPage;
