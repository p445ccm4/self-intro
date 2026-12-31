import type {
  AdminDashboardData,
  AnalyticsEvent,
  AnalyticsEventType,
  ContactSubmission,
} from '../types/ecosystem';

const EVENTS_KEY = 'self_intro_telemetry_events_v1';
const VISITOR_KEY = 'self_intro_visitor_id_v1';
const SESSION_KEY = 'self_intro_session_id_v1';
const CONTACTS_KEY = 'self_intro_contacts_v1';
const AI_PROMPTS_KEY = 'self_intro_ai_prompts_v1';

const SECTION_LABELS: { section: string; label: string }[] = [
  { section: 'hero', label: 'Hero · 1-Month Impact' },
  { section: 'ecosystem-loop', label: '4-App Closed-Loop Flywheel' },
  { section: 'mockups-showcase', label: 'Interactive Sanitized Mockups' },
  { section: 'timeline', label: 'Career Timeline & Skills' },
  { section: 'contact', label: 'Contact Form' },
];

function safeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing) return existing;
    const id = safeId('vis');
    localStorage.setItem(VISITOR_KEY, id);
    return id;
  } catch {
    return safeId('vis');
  }
}

export function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id = safeId('ses');
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return safeId('ses');
  }
}

export function detectTrafficSource(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const src = params.get('src') || params.get('utm_source');
    if (src) {
      const normalized = src.trim().toLowerCase();
      if (normalized.includes('resume')) return 'Resume';
      if (normalized.includes('linkedin')) return 'LinkedIn';
      if (normalized.includes('github')) return 'GitHub';
      return src.trim();
    }
    const ref = document.referrer.toLowerCase();
    if (ref.includes('linkedin')) return 'LinkedIn';
    if (ref.includes('github')) return 'GitHub';
    if (ref.includes('vercel')) return 'Preview Link';
    if (ref) return 'Referral';
    return 'Direct';
  } catch {
    return 'Direct';
  }
}

export function readLocalEvents(): AnalyticsEvent[] {
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as AnalyticsEvent[]) : [];
  } catch {
    return [];
  }
}

export function readLocalContacts(): ContactSubmission[] {
  try {
    const raw = localStorage.getItem(CONTACTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ContactSubmission[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalContact(item: ContactSubmission): void {
  try {
    const current = readLocalContacts();
    localStorage.setItem(CONTACTS_KEY, JSON.stringify([item, ...current].slice(0, 100)));
  } catch {
    // ignore storage quota failures
  }
}

export function updateLocalContactStatus(
  id: string,
  status: ContactSubmission['status'],
): void {
  try {
    const current = readLocalContacts();
    const updated = current.map((c) => (c.id === id ? { ...c, status } : c));
    localStorage.setItem(CONTACTS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage failures
  }
}

export function recordLocalAiPrompt(prompt: string, mode: string): void {
  try {
    const raw = localStorage.getItem(AI_PROMPTS_KEY);
    const current = raw ? (JSON.parse(raw) as { prompt: string; mode: string; timestamp: string }[]) : [];
    const next = [{ prompt, mode, timestamp: new Date().toISOString() }, ...current].slice(0, 40);
    localStorage.setItem(AI_PROMPTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function getVisitedSectionNames(): string[] {
  const events = readLocalEvents();
  const seen = new Set<string>();
  for (const ev of events) {
    if (ev.type === 'section_view') {
      seen.add(ev.name);
    }
  }
  return Array.from(seen);
}

export function trackEvent(
  type: AnalyticsEventType,
  name: string,
  extra?: { target?: string; meta?: Record<string, string | number | boolean> },
): void {
  const event: AnalyticsEvent = {
    id: safeId('evt'),
    visitorId: getOrCreateVisitorId(),
    sessionId: getOrCreateSessionId(),
    timestamp: new Date().toISOString(),
    type,
    name,
    target: extra?.target,
    source: detectTrafficSource(),
    meta: extra?.meta,
  };

  try {
    const events = readLocalEvents();
    localStorage.setItem(EVENTS_KEY, JSON.stringify([event, ...events].slice(0, 400)));
  } catch {
    // ignore storage errors
  }

  try {
    if (typeof fetch === 'function') {
      void fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
        keepalive: true,
      }).catch(() => undefined);
    }
  } catch {
    // non-blocking telemetry
  }
}

function buildLocalFallbackDashboard(): AdminDashboardData {
  const events = readLocalEvents();
  const contacts = readLocalContacts();
  const rawPrompts = (() => {
    try {
      const r = localStorage.getItem(AI_PROMPTS_KEY);
      return r ? (JSON.parse(r) as { prompt: string; mode: string; timestamp: string }[]) : [];
    } catch {
      return [];
    }
  })();

  const uniqueVisitors = new Set(events.map((e) => e.visitorId));
  const pageViews = events.filter((e) => e.type === 'page_view').length;
  const interactions = events.filter((e) => e.type === 'interaction').length;
  const aiGen = events.filter((e) => e.type === 'ai_mockup_generated').length;
  const resumeClicks = events.filter(
    (e) => e.type === 'interaction' && e.name === 'resume_download',
  ).length;

  // Build 7-day series seeded with realistic preview baseline + live browser events
  const today = new Date();
  const baselineCounts = [9, 14, 11, 18, 16, 22, 0];
  const dayMap = new Map<string, { visitors: Set<string>; views: number; interactions: number }>();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dayMap.set(key, { visitors: new Set(), views: 0, interactions: 0 });
  }

  for (const ev of events) {
    const key = ev.timestamp.slice(0, 10);
    const bucket = dayMap.get(key);
    if (bucket) {
      bucket.visitors.add(ev.visitorId);
      if (ev.type === 'page_view') bucket.views += 1;
      if (ev.type === 'interaction') bucket.interactions += 1;
    }
  }

  const dailySeries = Array.from(dayMap.entries()).map(([date, bucket], idx) => {
    const seed = baselineCounts[idx] ?? 0;
    return {
      date: date.slice(5),
      visitors: bucket.visitors.size + seed,
      views: bucket.views + Math.round(seed * 1.4),
      interactions: bucket.interactions + Math.round(seed * 2.8),
    };
  });

  const sourceMap = new Map<string, number>([
    ['LinkedIn', 42],
    ['Resume', 26],
    ['GitHub', 15],
    ['Direct', 9],
  ]);
  for (const ev of events) {
    if (ev.type === 'page_view' && ev.source) {
      sourceMap.set(ev.source, (sourceMap.get(ev.source) ?? 0) + 1);
    }
  }

  const baseVisitors = Math.max(uniqueVisitors.size, 1) + 92;
  const sectionVisitorsMap = new Map<string, Set<string>>();
  for (const s of SECTION_LABELS) {
    sectionVisitorsMap.set(s.section, new Set());
  }
  for (const ev of events) {
    if (ev.type === 'section_view') {
      sectionVisitorsMap.get(ev.name)?.add(ev.visitorId);
    }
  }

  const fallbackRates = [1.0, 0.86, 0.74, 0.52, 0.34];
  const sectionFunnel = SECTION_LABELS.map((s, idx) => {
    const realCount = sectionVisitorsMap.get(s.section)?.size ?? 0;
    const count = Math.round(92 * (fallbackRates[idx] ?? 0.3)) + realCount;
    const rate = Math.min(100, Math.round((count / baseVisitors) * 100));
    return {
      section: s.section,
      label: s.label,
      visitors: count,
      rate,
    };
  });

  const interactionMap = new Map<string, number>([
    ['flywheel_step_studio', 38],
    ['askask_toggle_flaky_run', 31],
    ['workbench_approve_action', 27],
    ['studio_open_publish_modal', 24],
    ['cua_play_qa_walkthrough', 21],
    ['resume_download', 17],
  ]);
  for (const ev of events) {
    if (ev.type === 'interaction') {
      interactionMap.set(ev.name, (interactionMap.get(ev.name) ?? 0) + 1);
    }
  }
  const topInteractions = Array.from(interactionMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({ name, count }));

  // Build real session journey from current browser + sample recruiter journeys
  const currentVisitor = getOrCreateVisitorId();
  const currentSections = getVisitedSectionNames();
  const currentHighlights = events
    .filter((e) => e.type === 'interaction' || e.type === 'ai_mockup_generated')
    .slice(0, 4)
    .map((e) => (e.target ? `${e.name} (${e.target})` : e.name));

  const recentJourneys = [
    ...(events.length > 0
      ? [
          {
            visitorId: `${currentVisitor} (You · Live Session)`,
            source: detectTrafficSource(),
            lastSeen: events[0]?.timestamp ?? new Date().toISOString(),
            eventsCount: events.length,
            sections: currentSections.length > 0 ? currentSections : ['hero'],
            highlights:
              currentHighlights.length > 0
                ? currentHighlights
                : ['Browsing homepage showcase'],
          },
        ]
      : []),
    {
      visitorId: 'vis_9f3a21c0 (Sample)',
      source: 'LinkedIn',
      lastSeen: new Date(Date.now() - 42 * 60_000).toISOString(),
      eventsCount: 11,
      sections: ['hero', 'ecosystem-loop', 'mockups-showcase', 'contact'],
      highlights: [
        'ai_mockup_generated (Wealth Advisory Tracker)',
        'askask_toggle_flaky_run',
        'resume_download',
      ],
    },
    {
      visitorId: 'vis_4b128e09 (Sample)',
      source: 'Resume',
      lastSeen: new Date(Date.now() - 3.5 * 3600_000).toISOString(),
      eventsCount: 8,
      sections: ['hero', 'ecosystem-loop', 'mockups-showcase', 'timeline'],
      highlights: [
        'workbench_switch_mode (ask_before_fix)',
        'studio_open_publish_modal',
        'cua_play_qa_walkthrough',
      ],
    },
  ];

  const sampleContact: ContactSubmission = {
    id: 'cnt_sample_01',
    name: 'Alex Wong (Sample Preview)',
    contact: 'alex.wong@example.com',
    company: 'FinTech AI Lab',
    intent: 'architecture',
    requestRepoAccess: true,
    message:
      'Impressive closed-loop eval setup. Would love to discuss how you structured Pass^N scoring and private Cloud Run publishing.',
    source: 'LinkedIn',
    visitedSections: ['hero', 'ecosystem-loop', 'mockups-showcase', 'contact'],
    createdAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
    status: 'unread',
  };

  return {
    mode: 'local-fallback',
    totalVisitors: baseVisitors,
    totalPageViews: 138 + pageViews,
    totalInteractions: 264 + interactions,
    aiGenerationsCount: 19 + aiGen,
    resumeDownloads: 17 + resumeClicks,
    dailySeries,
    sourceBreakdown: Array.from(sourceMap.entries()).map(([source, count]) => ({
      source,
      count,
    })),
    sectionFunnel,
    topInteractions,
    recentJourneys,
    contacts: contacts.length > 0 ? contacts : [sampleContact],
    recentAiPrompts:
      rawPrompts.length > 0
        ? rawPrompts
        : [
            {
              prompt: 'Client meeting prep tracker with compliance checklist',
              mode: 'ai-simulated',
              timestamp: new Date(Date.now() - 50 * 60_000).toISOString(),
            },
            {
              prompt: 'Internal IT incident triage portal + chatbot evals',
              mode: 'preset',
              timestamp: new Date(Date.now() - 4 * 3600_000).toISOString(),
            },
          ],
  };
}

export async function fetchAdminDashboard(
  passcode: string,
): Promise<{ ok: true; data: AdminDashboardData } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${passcode}`,
      },
    });

    if (res.status === 401 || res.status === 403) {
      return { ok: false, error: 'Invalid admin passcode.' };
    }

    if (res.ok) {
      const data = (await res.json()) as AdminDashboardData;
      return { ok: true, data };
    }
  } catch {
    // Fallback when running under Vite dev or unconfigured serverless preview
  }

  // Local preview mode accepts non-empty passcode (or default demo token)
  if (!passcode.trim()) {
    return { ok: false, error: 'Please enter a passcode (e.g. demo or your configured ADMIN_PASSWORD).' };
  }

  return { ok: true, data: buildLocalFallbackDashboard() };
}

export async function patchContactStatus(
  passcode: string,
  id: string,
  status: ContactSubmission['status'],
): Promise<void> {
  updateLocalContactStatus(id, status);
  try {
    await fetch('/api/admin', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${passcode}`,
      },
      body: JSON.stringify({ id, status }),
    });
  } catch {
    // fallback already updated localStorage
  }
}
