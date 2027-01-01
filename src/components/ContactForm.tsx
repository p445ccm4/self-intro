import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Cloud,
  Cpu,
  KeyRound,
  Laptop,
  Loader2,
  Mail,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import { useSectionImpression } from '../hooks/useSectionTelemetry';
import { submitContact } from '../services/contact';
import type { ContactSubmitResult } from '../services/contact';
import { trackEvent } from '../services/telemetry';
import type { ContactIntent } from '../types/ecosystem';

interface IntentChip {
  id: ContactIntent;
  label: string;
  description: string;
}

const INTENT_CHIPS: IntentChip[] = [
  {
    id: 'hiring',
    label: 'Hiring / Leadership',
    description: 'AI Engineering Lead, Staff/Principal roles, or team building',
  },
  {
    id: 'architecture',
    label: 'Architecture Chat',
    description: 'Multi-agent platforms, LLM-as-a-Judge evals, or Cloud Run',
  },
  {
    id: 'demo_access',
    label: 'Private Demo / Repo Access',
    description: 'Request live walkthrough or private code repository access',
  },
  {
    id: 'general',
    label: 'General',
    description: 'Collaborations, speaking, or general questions',
  },
];

const DEMO_ACCESS_TEMPLATE =
  "Hi Michael, I'd like to request a private walkthrough or repository access for the Enterprise-level AI Agents & Evaluation Ecosystem.";

interface FieldErrors {
  name?: string;
  contact?: string;
  message?: string;
}

interface ContactFormProps {
  embedded?: boolean;
}

export const ContactForm = ({ embedded = false }: ContactFormProps) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  useSectionImpression('contact', sectionRef);

  const [intent, setIntent] = useState<ContactIntent>('hiring');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [company, setCompany] = useState('');
  const [requestRepoAccess, setRequestRepoAccess] = useState(false);
  const [message, setMessage] = useState('');

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<ContactSubmitResult | null>(null);

  const handleSelectIntent = (nextIntent: ContactIntent) => {
    setIntent(nextIntent);
    trackEvent('interaction', 'contact_intent_select', { target: nextIntent });

    if (nextIntent === 'demo_access') {
      setRequestRepoAccess(true);
      if (!message.trim()) {
        setMessage(DEMO_ACCESS_TEMPLATE);
        setErrors((prev) => ({ ...prev, message: undefined }));
      }
    }
  };

  const handleInsertTemplate = () => {
    setMessage(DEMO_ACCESS_TEMPLATE);
    setErrors((prev) => ({ ...prev, message: undefined }));
  };

  const validate = (): FieldErrors => {
    const nextErrors: FieldErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Please enter your name.';
    }
    if (!contact.trim()) {
      nextErrors.contact = 'Please enter an email address or LinkedIn handle.';
    }
    if (!message.trim()) {
      nextErrors.message = 'Please share a brief note or context.';
    }
    return nextErrors;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const response = await submitContact({
        name,
        contact,
        company,
        intent,
        requestRepoAccess,
        message,
      });

      if (!response.ok) {
        setSubmitError(response.error ?? 'Unable to submit your message. Please try again.');
        return;
      }

      setResult(response);
    } catch {
      setSubmitError('Unexpected error while sending your message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setName('');
    setContact('');
    setCompany('');
    setMessage('');
    setIntent('hiring');
    setRequestRepoAccess(false);
    setErrors({});
    setSubmitError(null);
  };

  const activeIntentMeta = INTENT_CHIPS.find((c) => c.id === intent) ?? INTENT_CHIPS[0];

  const getIntentIcon = (id: ContactIntent) => {
    switch (id) {
      case 'hiring':
        return <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />;
      case 'architecture':
        return <Cpu className="size-3.5 shrink-0" aria-hidden="true" />;
      case 'demo_access':
        return <KeyRound className="size-3.5 shrink-0" aria-hidden="true" />;
      case 'general':
        return <MessageSquare className="size-3.5 shrink-0" aria-hidden="true" />;
    }
  };

  return (
    <section
      id="contact"
      ref={sectionRef}
      className={embedded ? 'w-full max-w-5xl mx-auto' : 'py-20 px-4 max-w-6xl mx-auto'}
      aria-labelledby="contact-heading"
      data-ai-block="true"
      data-block-id="contact-slide"
      data-block-name="Contact Form"
      data-file-path="src/components/ContactForm.tsx"
    >
      {!embedded && (
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-bea-text-secondary mb-3 leading-none">
            <Mail className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Direct Connection</span>
          </span>
          <h2
            id="contact-heading"
            className="text-4xl font-bold mb-4 solar-on-white"
          >
            Let&apos;s Build Something Reliable
          </h2>
          <p className="text-bea-text-secondary text-base leading-relaxed">
            Reach out for AI leadership roles, multi-agent &amp; evaluation architecture discussions,
            or a private walkthrough of Enterprise-level AI Agents &amp; internal developer platforms.
          </p>
        </div>
      )}

      <div className="glass-panel p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Context Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="card space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-bea-text-strong">
                <Sparkles size={16} className="text-solar-orange" aria-hidden />
                What we can discuss
              </div>
              <ul className="space-y-2.5 text-sm text-bea-text-secondary">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-solar-red shrink-0" />
                  <span>
                    Designing closed-loop AI agent platforms (workspace execution, web app studio,
                    visual QA, and automated multi-turn evaluations).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-solar-orange shrink-0" />
                  <span>
                    Evaluating Enterprise HR Advisory &amp; Enterprise Legal &amp; Compliance
                    Chatbots with Pass@N / Pass^N stability metrics.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-bea-emerald shrink-0" />
                  <span>
                    Requesting a sanitized live demo or private code walkthrough for hiring teams.
                  </span>
                </li>
              </ul>
            </div>

            <div className="card space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-bea-text-secondary">
                Selected Topic
              </p>
              <div className="flex items-center gap-2 text-sm font-semibold text-bea-text-strong">
                {getIntentIcon(activeIntentMeta.id)}
                <span>{activeIntentMeta.label}</span>
              </div>
              <p className="text-xs text-bea-text-secondary leading-relaxed">
                {activeIntentMeta.description}
              </p>
            </div>
          </div>

          {/* Right Form / Confirmation Column */}
          <div className="lg:col-span-7">
            {result?.ok ? (
              <div
                className="card border-bea-border-strong space-y-5"
                role="status"
                aria-live="polite"
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-xl bg-bea-emerald/15 text-bea-emerald shrink-0">
                    <CheckCircle2 size={24} aria-hidden />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-xl font-bold text-bea-text-strong">
                      Message Received, {result.submission?.name}
                    </h3>
                    <p className="text-sm text-bea-text-secondary">
                      Thanks for reaching out regarding{' '}
                      <span className="font-semibold text-bea-text-primary">
                        {INTENT_CHIPS.find((c) => c.id === result.submission?.intent)?.label ??
                          result.submission?.intent}
                      </span>
                      .
                    </p>
                  </div>
                </div>

                {/* Delivery Mode Distinction */}
                <div className="alert">
                  {result.delivery === 'cloud' ? (
                    <>
                      <Cloud size={18} className="text-bea-emerald shrink-0 mt-0.5" aria-hidden />
                      <div className="space-y-1">
                        <p className="font-semibold text-bea-text-strong text-sm">
                          Cloud Delivery Confirmed
                        </p>
                        <p className="text-xs text-bea-text-secondary leading-relaxed">
                          Your inquiry was persisted directly to the cloud inbox and queued for
                          immediate follow-up.
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <Laptop size={18} className="text-solar-orange shrink-0 mt-0.5" aria-hidden />
                      <div className="space-y-1">
                        <p className="font-semibold text-bea-text-strong text-sm">
                          Saved in Local Preview Mode
                        </p>
                        <p className="text-xs text-bea-text-secondary leading-relaxed">
                          Cloud delivery endpoints are not configured in this preview environment.
                          Your submission was saved locally and is immediately visible in the{' '}
                          <span className="font-mono font-semibold text-bea-text-primary">
                            /admin
                          </span>{' '}
                          inbox for inspection.
                        </p>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-bea-text-secondary leading-none">
                    <span>
                      {result.delivery === 'cloud' ? 'Cloud Inbox' : 'Local Preview Storage'}
                    </span>
                  </span>
                  {result.submission?.requestRepoAccess && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-solar-red leading-none">
                      <KeyRound className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>Private Demo / Repo Access Requested</span>
                    </span>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn btn-glass"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Quick Intent Chips */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-bea-text-secondary">
                    Quick Intent
                  </span>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Inquiry intent">
                    {INTENT_CHIPS.map((chip) => {
                      const isActive = intent === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => handleSelectIntent(chip.id)}
                          aria-pressed={isActive}
                          className={`btn btn-sm ${isActive ? 'btn-solar' : 'btn-glass'}`}
                        >
                          {getIntentIcon(chip.id)}
                          <span>{chip.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {submitError && (
                  <div className="alert border-solar-red/40" role="alert">
                    <AlertCircle size={18} className="text-solar-red shrink-0 mt-0.5" aria-hidden />
                    <span className="text-sm text-bea-text-strong">{submitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-medium text-bea-text-strong"
                    >
                      Name <span className="text-solar-red">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      className="input"
                      placeholder="Alex Wong"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      disabled={isSubmitting}
                    />
                    {errors.name && (
                      <p id="contact-name-error" className="text-xs text-solar-red font-medium">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-handle"
                      className="block text-sm font-medium text-bea-text-strong"
                    >
                      Email or LinkedIn Handle <span className="text-solar-red">*</span>
                    </label>
                    <input
                      id="contact-handle"
                      type="text"
                      className="input"
                      placeholder="alex@company.com or linkedin.com/in/..."
                      value={contact}
                      onChange={(e) => {
                        setContact(e.target.value);
                        if (errors.contact) setErrors((prev) => ({ ...prev, contact: undefined }));
                      }}
                      aria-invalid={Boolean(errors.contact)}
                      aria-describedby={errors.contact ? 'contact-handle-error' : undefined}
                      disabled={isSubmitting}
                    />
                    {errors.contact && (
                      <p id="contact-handle-error" className="text-xs text-solar-red font-medium">
                        {errors.contact}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-company"
                    className="block text-sm font-medium text-bea-text-strong"
                  >
                    Company / Team <span className="text-xs font-normal text-bea-text-secondary">(optional)</span>
                  </label>
                  <input
                    id="contact-company"
                    type="text"
                    className="input"
                    placeholder="AI Platform Engineering / Recruiting Team"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    disabled={isSubmitting}
                  />
                </div>

                {/* Checkbox */}
                <label className="flex items-center gap-3 p-3 rounded-xl border border-bea-border bg-bea-card/60 cursor-pointer select-none hover:border-bea-border-strong transition-colors">
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={requestRepoAccess}
                    onChange={(e) => setRequestRepoAccess(e.target.checked)}
                    disabled={isSubmitting}
                  />
                  <span className="text-sm font-medium text-bea-text-strong">
                    Also request private repo / live demo access
                  </span>
                </label>

                {/* Message */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="contact-message"
                      className="block text-sm font-medium text-bea-text-strong"
                    >
                      Message <span className="text-solar-red">*</span>
                    </label>
                    {intent === 'demo_access' && !message.trim() && (
                      <button
                        type="button"
                        onClick={handleInsertTemplate}
                        className="text-xs font-semibold text-bea-blue hover:underline"
                      >
                        Insert demo request template
                      </button>
                    )}
                  </div>
                  <textarea
                    id="contact-message"
                    rows={4}
                    className="input min-h-[7.5rem] resize-y py-2.5"
                    placeholder="Share context about your team, role, or architecture topic..."
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                    }}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    disabled={isSubmitting}
                  />
                  {errors.message && (
                    <p id="contact-message-error" className="text-xs text-solar-red font-medium">
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <p className="hint-text">
                    Anonymous section journey metadata is attached to help tailor responses.
                  </p>
                  <button
                    type="submit"
                    className="btn btn-solar"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" aria-hidden />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Send size={16} aria-hidden />
                        <span>Send Message</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactForm;
