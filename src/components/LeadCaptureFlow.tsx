import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  X,
} from 'lucide-react';
import {
  useHarisVerse,
  type LeadSubmissionOutcome,
} from '../context/HarisVerseContext.tsx';
import type { LeadSource } from '../shared/types.ts';

interface LeadDraft {
  fullName: string;
  businessName: string;
  whatsappNumber: string;
  email: string;
  requiredService: string;
  businessWebsite: string;
  mainGoal: string;
  consentGiven: boolean;
}

function validateField(step: number, draft: LeadDraft): string | null {
  if (step === 0) {
    return draft.fullName.trim().length >= 2
      ? null
      : 'Please enter your full name (at least 2 characters).';
  }
  if (step === 1) {
    return draft.businessName.trim().length >= 2
      ? null
      : 'Please enter your business, company, or personal brand name.';
  }
  if (step === 2) {
    const cleaned = draft.whatsappNumber.replace(/[\s\-().]/g, '');
    return /^\+[1-9]\d{6,14}$/.test(cleaned)
      ? null
      : 'Include your country code starting with + (for example, +919745217431).';
  }
  if (step === 3) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.email.trim())
      ? null
      : 'Please enter a valid email address.';
  }
  if (step === 4) {
    return draft.requiredService.trim().length >= 2
      ? null
      : 'Please choose the digital marketing service you need.';
  }
  if (step === 5) {
    const raw = draft.businessWebsite.trim();
    if (!raw) return null;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const parsed = new URL(normalized);
      if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.includes('.')) {
        return null;
      }
      return 'Please enter a valid website URL or leave this optional field empty.';
    } catch {
      return 'Please enter a valid website URL or leave this optional field empty.';
    }
  }
  if (step === 6) {
    return draft.mainGoal.trim().length >= 8
      ? null
      : 'Tell us briefly what you want to achieve (at least 8 characters).';
  }
  return null;
}

export function ConversationalLeadFlow({
  source,
  onClose,
}: {
  source: LeadSource;
  onClose: () => void;
}) {
  const { config, preselectedService, languageMode, lastLeadOutcome, setLastLeadOutcome } =
    useHarisVerse();

  const [step, setStep] = useState(0);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [draft, setDraft] = useState<LeadDraft>({
    fullName: '',
    businessName: '',
    whatsappNumber: '',
    email: '',
    requiredService: preselectedService || config.services[0]?.title || '',
    businessWebsite: '',
    mainGoal: '',
    consentGiven: false,
  });

  useEffect(() => {
    if (preselectedService) {
      setDraft((prev) => ({ ...prev, requiredService: preselectedService }));
    }
  }, [preselectedService]);

  const totalSteps = 7;

  const stepMeta = [
    {
      question: '1 of 7 · What is your full name?',
      placeholder: 'e.g., Arjun Menon',
      type: 'text',
      key: 'fullName' as const,
    },
    {
      question: '2 of 7 · What is your business or brand name?',
      placeholder: 'e.g., Malabar Roasters',
      type: 'text',
      key: 'businessName' as const,
    },
    {
      question: '3 of 7 · Your WhatsApp number (with country code)',
      placeholder: 'e.g., +919876543210',
      type: 'tel',
      key: 'whatsappNumber' as const,
    },
    {
      question: '4 of 7 · Your email address',
      placeholder: 'e.g., founder@company.com',
      type: 'email',
      key: 'email' as const,
    },
    {
      question: '5 of 7 · Which digital marketing service do you need?',
      placeholder: '',
      type: 'select',
      key: 'requiredService' as const,
    },
    {
      question: '6 of 7 · Your business website (Optional)',
      placeholder: 'https://yourbusiness.com (or skip)',
      type: 'url',
      key: 'businessWebsite' as const,
    },
    {
      question: '7 of 7 · What is your main marketing goal?',
      placeholder: 'Describe what you want to achieve, target market, or current challenge...',
      type: 'textarea',
      key: 'mainGoal' as const,
    },
  ];

  const handleNext = () => {
    const err = validateField(step, draft);
    if (err) {
      setFieldError(err);
      return;
    }
    setFieldError(null);
    setStep((s) => Math.min(totalSteps, s + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.consentGiven) {
      setSubmitError('Please confirm consent before submitting your enquiry.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        ...draft,
        source,
        languageDetected: languageMode,
      };
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const firstFieldErr = data.errors
          ? Object.values(data.errors as Record<string, string>)[0]
          : null;
        throw new Error(firstFieldErr || data.error || 'Could not submit enquiry.');
      }

      const outcome: LeadSubmissionOutcome = {
        leadId: data.leadId,
        createdAt: data.createdAt,
        emailNotificationStatus: data.emailNotificationStatus,
        emailNotificationNote: data.emailNotificationNote,
        whatsappPrefillUrl: data.whatsappPrefillUrl,
        submittedData: payload,
      };
      setLastLeadOutcome(outcome);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (lastLeadOutcome) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-[#111614] p-4 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="font-semibold text-white">Enquiry Saved ({lastLeadOutcome.leadId})</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enquiry confirmation"
            className="rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className={`mt-3 rounded-lg border p-3 text-xs leading-relaxed ${
            lastLeadOutcome.emailNotificationStatus === 'sent'
              ? 'border-emerald-500/25 bg-emerald-950/30 text-emerald-200'
              : 'border-amber-500/30 bg-amber-950/25 text-amber-200'
          }`}
        >
          <div className="mb-1 flex items-center gap-1.5 font-medium">
            {lastLeadOutcome.emailNotificationStatus === 'sent' ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span>
              {lastLeadOutcome.emailNotificationStatus === 'sent'
                ? 'Email Notification Sent'
                : lastLeadOutcome.emailNotificationStatus === 'not_configured'
                  ? 'Email Automation Pending Setup'
                  : 'Email Delivery Issue'}
            </span>
          </div>
          <p>{lastLeadOutcome.emailNotificationNote}</p>
        </div>

        <p className="mt-3 text-xs text-zinc-300">
          To message Muhammed Haris directly with your enquiry summary pre-filled, review and send it on WhatsApp:
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={lastLeadOutcome.whatsappPrefillUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-500"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Review & Send on WhatsApp
            <ExternalLink className="h-3 w-3" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
          >
            Return to Chat
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-emerald-500/25 bg-[#111614] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-emerald-400">
            Custom Quotation & Consultation Enquiry
          </p>
          <p className="text-xs text-zinc-400">
            {step < totalSteps ? 'One step at a time · Tailored quote' : 'Review & Confirm Consent'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close lead capture"
          className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="mb-4 h-1 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full bg-emerald-500 transition-all duration-200"
          style={{ width: `${Math.round(((step + 1) / (totalSteps + 1)) * 100)}%` }}
        />
      </div>

      {step < totalSteps ? (
        <div>
          <label className="mb-2 block text-sm font-medium text-white">
            {stepMeta[step].question}
          </label>

          {stepMeta[step].type === 'select' ? (
            <select
              value={draft.requiredService}
              onChange={(e) => {
                setDraft((p) => ({ ...p, requiredService: e.target.value }));
                setFieldError(null);
              }}
              className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              {config.services.map((service) => (
                <option key={service.id} value={service.title}>
                  {service.number}. {service.title}
                </option>
              ))}
            </select>
          ) : stepMeta[step].type === 'textarea' ? (
            <textarea
              rows={3}
              value={draft.mainGoal}
              onChange={(e) => {
                setDraft((p) => ({ ...p, mainGoal: e.target.value }));
                setFieldError(null);
              }}
              placeholder={stepMeta[step].placeholder}
              className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          ) : (
            <input
              type={stepMeta[step].type}
              value={draft[stepMeta[step].key] as string}
              onChange={(e) => {
                const val = e.target.value;
                setDraft((p) => ({ ...p, [stepMeta[step].key]: val }));
                setFieldError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleNext();
                }
              }}
              placeholder={stepMeta[step].placeholder}
              className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          )}

          {fieldError && (
            <p className="mt-2 text-xs text-rose-400" role="alert">
              {fieldError}
            </p>
          )}

          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => {
                setFieldError(null);
                setStep((s) => Math.max(0, s - 1));
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/5 disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            <div className="flex items-center gap-2">
              {step === 5 && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft((p) => ({ ...p, businessWebsite: '' }));
                    setFieldError(null);
                    setStep(6);
                  }}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-zinc-400 hover:text-white"
                >
                  Skip Optional
                </button>
              )}
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-500"
              >
                {step === totalSteps - 1 ? 'Review Details' : 'Next'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5 rounded-lg border border-white/10 bg-[#0A0A0B] p-3 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Name</span>
              <span className="text-right font-medium text-white">{draft.fullName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Business</span>
              <span className="text-right text-zinc-200">{draft.businessName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">WhatsApp</span>
              <span className="font-mono text-right text-zinc-200 tabular-nums">
                {draft.whatsappNumber}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Email</span>
              <span className="text-right text-zinc-200">{draft.email}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Service</span>
              <span className="text-right text-emerald-400">{draft.requiredService}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Website</span>
              <span className="text-right text-zinc-300">
                {draft.businessWebsite.trim() || 'Not provided'}
              </span>
            </div>
            <div className="border-t border-white/10 pt-2">
              <span className="block text-zinc-400">Main Goal</span>
              <p className="mt-0.5 text-zinc-200">{draft.mainGoal}</p>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={draft.consentGiven}
              onChange={(e) => {
                setDraft((p) => ({ ...p, consentGiven: e.target.checked }));
                setSubmitError(null);
              }}
              className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#0A0A0B] text-emerald-500 focus:ring-emerald-500"
            />
            <span>
              I consent to send these details to Muhammed Haris (HarisVerse) to respond to my
              digital marketing enquiry.
            </span>
          </label>

          {submitError && (
            <p className="text-xs text-rose-400" role="alert">
              {submitError}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setStep(0)}
              className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
            >
              Edit Details
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Submit Enquiry
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
