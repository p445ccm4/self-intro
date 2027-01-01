import { checkAdminAuth, getSupabaseConfig, supabaseFetch } from './_store.ts';

interface EventRow {
  event_id: string;
  visitor_id: string;
  session_id: string;
  event_type: string;
  event_name: string;
  target: string | null;
  source: string | null;
  created_at: string;
}

interface ContactRow {
  id: string;
  name: string;
  contact: string;
  company: string | null;
  intent: string;
  request_repo_access: boolean;
  message: string;
  source: string | null;
  visited_sections: string[] | null;
  status: 'unread' | 'replied' | 'archived';
  created_at: string;
}

const FUNNEL_SECTIONS = [
  { section: 'hero', label: 'Hero · 1-Month Impact' },
  { section: 'ecosystem-loop', label: '4-App Closed-Loop Flywheel' },
  { section: 'mockups-showcase', label: 'Interactive Sanitized Mockups' },
  { section: 'timeline', label: 'Career Timeline & Skills' },
  { section: 'contact', label: 'Contact Form' },
];

export async function GET(request: Request): Promise<Response> {
  const auth = checkAdminAuth(request);
  const cfg = getSupabaseConfig();

  if (!auth.configured || !cfg) {
    return Response.json(
      { ok: false, configured: false, mode: 'local-fallback' },
      { status: 501 },
    );
  }

  if (!auth.authorized) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [eventsRes, contactsRes] = await Promise.all([
    supabaseFetch(
      cfg,
      'telemetry_events?select=*&order=created_at.desc&limit=1000',
    ),
    supabaseFetch(
      cfg,
      'contact_submissions?select=*&order=created_at.desc&limit=100',
    ),
  ]);

  if (!eventsRes.ok || !contactsRes.ok) {
    return Response.json({ error: 'Failed to load analytics' }, { status: 502 });
  }

  const events = (await eventsRes.json()) as EventRow[];
  const contactRows = (await contactsRes.json()) as ContactRow[];

  const uniqueVisitors = new Set(events.map((e) => e.visitor_id));
  const totalVisitors = uniqueVisitors.size;
  const totalPageViews = events.filter((e) => e.event_type === 'page_view').length;
  const totalInteractions = events.filter((e) => e.event_type === 'interaction').length;
  const aiGenerationsCount = events.filter(
    (e) => e.event_type === 'ai_mockup_generated',
  ).length;
  const resumeDownloads = events.filter(
    (e) => e.event_type === 'interaction' && e.event_name === 'resume_download',
  ).length;

  const today = new Date();
  const dayBuckets = new Map<
    string,
    { visitors: Set<string>; views: number; interactions: number }
  >();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    dayBuckets.set(d.toISOString().slice(0, 10), {
      visitors: new Set(),
      views: 0,
      interactions: 0,
    });
  }

  for (const ev of events) {
    const key = ev.created_at.slice(0, 10);
    const bucket = dayBuckets.get(key);
    if (bucket) {
      bucket.visitors.add(ev.visitor_id);
      if (ev.event_type === 'page_view') bucket.views += 1;
      if (ev.event_type === 'interaction') bucket.interactions += 1;
    }
  }

  const dailySeries = Array.from(dayBuckets.entries()).map(([date, b]) => ({
    date: date.slice(5),
    visitors: b.visitors.size,
    views: b.views,
    interactions: b.interactions,
  }));

  const sourceMap = new Map<string, number>();
  for (const ev of events) {
    if (ev.event_type === 'page_view') {
      const s = ev.source || 'Direct';
      sourceMap.set(s, (sourceMap.get(s) ?? 0) + 1);
    }
  }

  const sectionFunnel = FUNNEL_SECTIONS.map((s) => {
    const set = new Set(
      events
        .filter((e) => e.event_type === 'section_view' && e.event_name === s.section)
        .map((e) => e.visitor_id),
    );
    const count = set.size;
    return {
      section: s.section,
      label: s.label,
      visitors: count,
      rate: totalVisitors > 0 ? Math.round((count / totalVisitors) * 100) : 0,
    };
  });

  const interactionCounts = new Map<string, number>();
  for (const ev of events) {
    if (ev.event_type === 'interaction') {
      interactionCounts.set(
        ev.event_name,
        (interactionCounts.get(ev.event_name) ?? 0) + 1,
      );
    }
  }
  const topInteractions = Array.from(interactionCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({ name, count }));

  const journeyMap = new Map<
    string,
    {
      source: string;
      lastSeen: string;
      eventsCount: number;
      sections: Set<string>;
      highlights: string[];
    }
  >();

  for (const ev of events) {
    const entry = journeyMap.get(ev.visitor_id) ?? {
      source: ev.source || 'Direct',
      lastSeen: ev.created_at,
      eventsCount: 0,
      sections: new Set<string>(),
      highlights: [],
    };
    entry.eventsCount += 1;
    if (ev.event_type === 'section_view') {
      entry.sections.add(ev.event_name);
    }
    if (
      (ev.event_type === 'interaction' || ev.event_type === 'ai_mockup_generated') &&
      entry.highlights.length < 4
    ) {
      entry.highlights.push(
        ev.target ? `${ev.event_name} (${ev.target})` : ev.event_name,
      );
    }
    journeyMap.set(ev.visitor_id, entry);
  }

  const recentJourneys = Array.from(journeyMap.entries())
    .slice(0, 10)
    .map(([visitorId, j]) => ({
      visitorId,
      source: j.source,
      lastSeen: j.lastSeen,
      eventsCount: j.eventsCount,
      sections: Array.from(j.sections),
      highlights: j.highlights,
    }));

  const recentAiPrompts = events
    .filter((e) => e.event_type === 'ai_mockup_generated')
    .slice(0, 10)
    .map((e) => ({
      prompt: e.target || 'Custom Scenario',
      mode: e.event_name,
      timestamp: e.created_at,
    }));

  const contacts = contactRows.map((c) => ({
    id: c.id,
    name: c.name,
    contact: c.contact,
    company: c.company ?? undefined,
    intent: c.intent,
    requestRepoAccess: c.request_repo_access,
    message: c.message,
    source: c.source ?? undefined,
    visitedSections: c.visited_sections ?? [],
    createdAt: c.created_at,
    status: c.status,
  }));

  return Response.json({
    mode: 'cloud',
    totalVisitors,
    totalPageViews,
    totalInteractions,
    aiGenerationsCount,
    resumeDownloads,
    dailySeries,
    sourceBreakdown: Array.from(sourceMap.entries()).map(([source, count]) => ({
      source,
      count,
    })),
    sectionFunnel,
    topInteractions,
    recentJourneys,
    contacts,
    recentAiPrompts,
  });
}

export async function PATCH(request: Request): Promise<Response> {
  const auth = checkAdminAuth(request);
  const cfg = getSupabaseConfig();
  if (!auth.configured || !cfg) {
    return Response.json({ ok: false, configured: false }, { status: 501 });
  }
  if (!auth.authorized) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { id?: string; status?: string };
  try {
    body = (await request.json()) as { id?: string; status?: string };
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.id || !body.status || !['unread', 'replied', 'archived'].includes(body.status)) {
    return Response.json({ error: 'Invalid status update' }, { status: 400 });
  }

  const res = await supabaseFetch(
    cfg,
    `contact_submissions?id=eq.${encodeURIComponent(body.id)}`,
    {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ status: body.status }),
    },
  );

  if (!res.ok) {
    return Response.json({ error: 'Update failed' }, { status: 502 });
  }

  return Response.json({ ok: true });
}
