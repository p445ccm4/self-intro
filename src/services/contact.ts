import type { ContactIntent, ContactSubmission } from '../types/ecosystem';
import {
  detectTrafficSource,
  getVisitedSectionNames,
  saveLocalContact,
  trackEvent,
} from './telemetry';

export interface ContactFormInput {
  name: string;
  contact: string;
  company?: string;
  intent: ContactIntent;
  requestRepoAccess: boolean;
  message: string;
}

export interface ContactSubmitResult {
  ok: boolean;
  delivery: 'cloud' | 'local-preview';
  submission?: ContactSubmission;
  error?: string;
}

export async function submitContact(
  input: ContactFormInput,
): Promise<ContactSubmitResult> {
  const name = input.name.trim();
  const contact = input.contact.trim();
  const message = input.message.trim();

  if (!name || !contact || !message) {
    return {
      ok: false,
      delivery: 'local-preview',
      error: 'Please fill in your name, contact detail, and message.',
    };
  }

  const submission: ContactSubmission = {
    id: `cnt_${Date.now().toString(36)}`,
    name,
    contact,
    company: input.company?.trim() || undefined,
    intent: input.intent,
    requestRepoAccess: input.requestRepoAccess,
    message,
    source: detectTrafficSource(),
    visitedSections: getVisitedSectionNames(),
    createdAt: new Date().toISOString(),
    status: 'unread',
  };

  saveLocalContact(submission);
  trackEvent('contact_submit', input.intent, {
    target: input.requestRepoAccess ? 'repo_access_requested' : 'standard',
  });

  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(submission),
    });

    if (res.ok) {
      const json = (await res.json()) as { delivery?: 'cloud' | 'local-preview' };
      return {
        ok: true,
        delivery: json.delivery === 'cloud' ? 'cloud' : 'local-preview',
        submission,
      };
    }
  } catch {
    // Graceful fallback when Vercel backend secrets aren't configured yet
  }

  return {
    ok: true,
    delivery: 'local-preview',
    submission,
  };
}
