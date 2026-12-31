import { getSupabaseConfig, supabaseFetch } from './_store.ts';

interface ContactBody {
  id?: string;
  name?: string;
  contact?: string;
  company?: string;
  intent?: string;
  requestRepoAccess?: boolean;
  message?: string;
  source?: string;
  visitedSections?: string[];
  createdAt?: string;
}

async function sendResendNotification(payload: ContactBody): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const toEmail = process.env.CONTACT_NOTIFY_EMAIL?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || 'Portfolio <onboarding@resend.dev>';

  if (!apiKey || !toEmail) return;

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject: `[Self-Intro] ${payload.intent || 'Message'} from ${payload.name}`,
      text: [
        `Name: ${payload.name}`,
        `Contact: ${payload.contact}`,
        `Company: ${payload.company || '-'}`,
        `Intent: ${payload.intent || 'general'}`,
        `Private Repo Access Requested: ${payload.requestRepoAccess ? 'Yes' : 'No'}`,
        `Source: ${payload.source || 'Direct'}`,
        `Sections Visited: ${(payload.visitedSections || []).join(', ') || '-'}`,
        '',
        'Message:',
        payload.message || '',
      ].join('\n'),
    }),
  });
}

export async function POST(request: Request): Promise<Response> {
  let body: ContactBody;
  try {
    body = (await request.json()) as ContactBody;
  } catch {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const name = body.name?.trim() || '';
  const contact = body.contact?.trim() || '';
  const message = body.message?.trim() || '';

  if (!name || !contact || !message) {
    return Response.json(
      { error: 'Name, contact, and message are required.' },
      { status: 400 },
    );
  }

  const cfg = getSupabaseConfig();
  if (!cfg) {
    return Response.json(
      { ok: false, configured: false, delivery: 'local-preview' },
      { status: 501 },
    );
  }

  const row = {
    id: (body.id || `cnt_${crypto.randomUUID().slice(0, 8)}`).slice(0, 64),
    name: name.slice(0, 120),
    contact: contact.slice(0, 160),
    company: body.company ? body.company.trim().slice(0, 120) : null,
    intent: (body.intent || 'general').slice(0, 40),
    request_repo_access: Boolean(body.requestRepoAccess),
    message: message.slice(0, 2000),
    source: body.source ? body.source.slice(0, 64) : 'Direct',
    visited_sections: Array.isArray(body.visitedSections)
      ? body.visitedSections.slice(0, 12)
      : [],
    status: 'unread',
    created_at: body.createdAt || new Date().toISOString(),
  };

  const dbRes = await supabaseFetch(cfg, 'contact_submissions', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify(row),
  });

  if (!dbRes.ok) {
    return Response.json(
      { error: 'Failed to persist contact submission.' },
      { status: 502 },
    );
  }

  try {
    await sendResendNotification(body);
  } catch {
    // Do not fail submission if optional email notification errors
  }

  return Response.json({ ok: true, delivery: 'cloud' }, { status: 201 });
}
