// Shared lightweight persistence & security helpers for Vercel Serverless Functions.
// Supports Supabase REST API (recommended) with zero external npm dependencies.

export interface SupabaseConfig {
  url: string;
  serviceKey: string;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return { url: url.replace(/\/+$/, ''), serviceKey };
}

export async function supabaseFetch(
  cfg: SupabaseConfig,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('apikey', cfg.serviceKey);
  headers.set('Authorization', `Bearer ${cfg.serviceKey}`);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    headers,
  });
}

export async function hashDailyIp(request: Request): Promise<string> {
  const forwarded = request.headers.get('x-forwarded-for') ?? '';
  const ip = forwarded.split(',')[0]?.trim() || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.ANALYTICS_SALT?.trim() || 'self-intro-daily-salt';
  const data = new TextEncoder().encode(`${day}:${ip}:${salt}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function checkAdminAuth(request: Request): {
  configured: boolean;
  authorized: boolean;
} {
  const expected = process.env.ADMIN_PASSWORD?.trim();
  if (!expected) {
    return { configured: false, authorized: false };
  }
  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  return { configured: true, authorized: token === expected };
}
