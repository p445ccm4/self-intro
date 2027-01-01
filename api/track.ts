import { getSupabaseConfig, hashDailyIp, supabaseFetch } from './_store.ts';

interface TrackBody {
  id?: string;
  visitorId?: string;
  sessionId?: string;
  timestamp?: string;
  type?: string;
  name?: string;
  target?: string;
  source?: string;
  meta?: Record<string, string | number | boolean>;
}

const ALLOWED_TYPES = new Set([
  'page_view',
  'section_view',
  'interaction',
  'ai_mockup_generated',
  'contact_submit',
]);

export async function POST(request: Request): Promise<Response> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return Response.json(
      { ok: false, configured: false, mode: 'local-fallback' },
      { status: 501 },
    );
  }

  let body: TrackBody;
  try {
    body = (await request.json()) as TrackBody;
  } catch {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  if (!body.type || !ALLOWED_TYPES.has(body.type) || !body.name) {
    return Response.json({ error: 'Invalid analytics event' }, { status: 400 });
  }

  const ipHash = await hashDailyIp(request);

  const row = {
    event_id: (body.id || crypto.randomUUID()).slice(0, 64),
    visitor_id: (body.visitorId || ipHash).slice(0, 64),
    session_id: (body.sessionId || 'unknown').slice(0, 64),
    ip_daily_hash: ipHash,
    event_type: body.type,
    event_name: body.name.slice(0, 120),
    target: body.target ? body.target.slice(0, 160) : null,
    source: body.source ? body.source.slice(0, 64) : 'Direct',
    meta: body.meta ?? {},
    created_at: body.timestamp || new Date().toISOString(),
  };

  const res = await supabaseFetch(cfg, 'telemetry_events', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify(row),
  });

  if (!res.ok) {
    return Response.json({ ok: false, error: 'Failed to store event' }, { status: 502 });
  }

  return Response.json({ ok: true, mode: 'cloud' }, { status: 201 });
}
