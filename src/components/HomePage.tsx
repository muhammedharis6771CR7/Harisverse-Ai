import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Instagram,
  Loader2,
  Mail,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import {
  useHarisVerse,
  type LeadSubmissionOutcome,
} from '../context/HarisVerseContext.tsx';
import { CtaButtonList } from './CtaActions.tsx';

const HERO_IMAGE_PATH = '/src/assets/images/hero_harisverse_studio_1797499764129.jpg';
const GROWTH_IMAGE_PATH = '/src/assets/images/growth_architecture_visual_1797499764822.jpg';

export function HomePage() {
  const { config, navigate, openAssistantWithPrompt, setIsWidgetOpen } = useHarisVerse();
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    config.services[0]?.id || 'smm'
  );
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [growthImgFailed, setGrowthImgFailed] = useState(false);

  // Direct contact form state
  const [formData, setFormData] = useState({
    fullName: '',
    businessName: '',
    whatsappNumber: '',
    email: '',
    requiredService: config.services[0]?.title || '',
    businessWebsite: '',
    mainGoal: '',
    consentGiven: false,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formOutcome, setFormOutcome] = useState<LeadSubmissionOutcome | null>(null);

  const activeService =
    config.services.find((s) => s.id === selectedServiceId) || config.services[0];

  const handleServiceSelect = (serviceId: string) => {
    setSelectedServiceId(serviceId);
    setOpenFaqIndex(0);
    const chosen = config.services.find((s) => s.id === serviceId);
    if (chosen) {
      setFormData((prev) => ({ ...prev, requiredService: chosen.title }));
    }
  };

  const handleDirectFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setFormSubmitting(true);

    try {
      const payload = {
        ...formData,
        source: 'contact_form' as const,
        languageDetected: 'en',
      };
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) {
          setFieldErrors(data.errors as Record<string, string>);
        }
        throw new Error(data.error || 'Please review the highlighted fields.');
      }

      setFormOutcome({
        leadId: data.leadId,
        createdAt: data.createdAt,
        emailNotificationStatus: data.emailNotificationStatus,
        emailNotificationNote: data.emailNotificationNote,
        whatsappPrefillUrl: data.whatsappPrefillUrl,
        submittedData: payload,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setFormSubmitting(false);
    }
  };

  return (
    <main className="bg-[#0A0A0B] text-[#F3F5F4]">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 lg:pt-16 lg:pb-24">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-400">
                <span className="text-emerald-400">{config.businessProfile.ownerName}</span>
                <span aria-hidden="true">·</span>
                <span>{config.businessProfile.businessIdentity}</span>
                <span aria-hidden="true">·</span>
                <span>{config.businessProfile.serviceCoverage}</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-white [text-wrap:balance]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', lineHeight: 1.08 }}
              >
                Strategic digital marketing guidance, powered by HarisVerse AI.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-300">
                Ask practical questions across SEO, Meta & Google Ads, Instagram growth, WordPress
                websites, YouTube, and email marketing—in English, Malayalam, or Manglish—and
                request a tailored service quotation.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/ai-assistant')}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  Start Growth Chat
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#services"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center rounded-lg border border-white/15 bg-[#111614] px-5 py-3 text-sm font-medium text-zinc-200 transition-colors hover:border-emerald-500/40 hover:text-white"
                >
                  Explore 11 Services
                </a>
              </div>
            </div>

            {/* Quick Prompt Launcher Strip */}
            <div className="mt-10 border-t border-white/[0.08] pt-6">
              <p className="mb-3 text-xs font-medium text-zinc-400">
                Try asking HarisVerse AI right now
              </p>
              <div className="flex flex-wrap gap-2">
                {config.businessProfile.suggestedPrompts.slice(0, 4).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => openAssistantWithPrompt(prompt, 'widget')}
                    className="rounded-lg border border-white/10 bg-[#111614] px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-emerald-500/40 hover:text-emerald-300"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111614]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="HarisVerse dark emerald digital marketing studio workspace"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[320px] flex-col justify-end bg-gradient-to-br from-[#064E3B]/40 via-[#0E1110] to-[#0A0A0B] p-8">
                  <p className="font-display text-xl font-semibold text-white">HarisVerse AI</p>
                  <p className="mt-1 text-sm text-zinc-400">
                    Digital marketing strategy & custom service advisory
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0B]/90 via-[#0A0A0B]/20 to-transparent" />
              <div className="absolute right-5 bottom-5 left-5 flex flex-wrap items-center justify-between gap-3">
                <div className="glass-surface rounded-xl border border-white/10 px-4 py-2.5">
                  <p className="text-xs font-medium text-white">
                    {config.businessProfile.assistantName}
                  </p>
                  <p className="text-[11px] text-zinc-300">
                    Live Google Search Grounding · English · Malayalam · Manglish
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsWidgetOpen(true)}
                  className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-500"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Chat in Widget
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11 Digital Marketing Services Explorer */}
      <section id="services" className="border-t border-white/[0.08] bg-[#0C0E0D] py-16 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-emerald-400">Service Capabilities</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
              Eleven focused digital marketing services, tailored to your business goals.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Select any service below to review what it covers, who benefits most, typical
              deliverables confirmed during custom scoping, and common questions.
            </p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            {/* Numbered Service List */}
            <div className="space-y-1.5 lg:col-span-5">
              {config.services.map((service) => {
                const isSelected = service.id === activeService.id;
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => handleServiceSelect(service.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? 'border-emerald-500/45 bg-[#111915] text-white'
                        : 'border-white/[0.06] bg-[#0A0A0B] text-zinc-300 hover:border-white/15 hover:text-white'
                    }`}
                  >
                    <span className="min-w-0 truncate text-sm font-medium">
                      <span className="mr-2 font-mono text-xs text-emerald-400 tabular-nums">
                        {service.number}.
                      </span>
                      {service.title}
                    </span>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isSelected ? 'translate-x-0.5 text-emerald-400' : 'text-zinc-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Selected Service Dedicated Breakdown */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#111614] p-6 sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-white/[0.08] pb-5">
                <div>
                  <span className="font-mono text-xs text-emerald-400 tabular-nums">
                    Service {activeService.number} of 11
                  </span>
                  <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
                    {activeService.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openAssistantWithPrompt(
                      `Explain ${activeService.title} for my business and help me check if it fits my goals.`,
                      'widget'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/40 px-3 py-2 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-900/50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Ask AI About This Service
                </button>
              </div>

              <div className="mt-6 space-y-6 text-sm">
                <div>
                  <h4 className="text-xs font-semibold tracking-wide text-zinc-400">
                    What the service means
                  </h4>
                  <p className="mt-2 leading-relaxed text-zinc-200">{activeService.whatItMeans}</p>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-semibold tracking-wide text-zinc-400">
                      Who needs it
                    </h4>
                    <ul className="mt-2 space-y-2 text-zinc-300">
                      {activeService.whoNeedsIt.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold tracking-wide text-zinc-400">
                      Key benefits
                    </h4>
                    <ul className="mt-2 space-y-2 text-zinc-300">
                      {activeService.keyBenefits.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold tracking-wide text-zinc-400">
                    Typical deliverables (confirmed per custom quotation)
                  </h4>
                  <ul className="mt-2 space-y-2 text-zinc-300">
                    {activeService.typicalDeliverables.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-semibold tracking-wide text-zinc-400">
                    How it helps businesses
                  </h4>
                  <p className="mt-2 leading-relaxed text-zinc-200">{activeService.howItHelps}</p>
                </div>

                {/* FAQs */}
                <div className="border-t border-white/[0.08] pt-5">
                  <h4 className="mb-3 text-xs font-semibold tracking-wide text-zinc-400">
                    Frequently asked questions
                  </h4>
                  <div className="space-y-2">
                    {activeService.faqs.map((faq, idx) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div
                          key={faq.question}
                          className="rounded-xl border border-white/[0.08] bg-[#0A0A0B]"
                        >
                          <button
                            type="button"
                            onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-medium text-white"
                          >
                            <span>{faq.question}</span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <p className="border-t border-white/[0.06] px-4 py-3 text-xs leading-relaxed text-zinc-300">
                              {faq.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Contextual Enquiry CTA */}
                <div className="border-t border-white/[0.08] pt-5">
                  <p className="mb-3 text-xs text-zinc-400">
                    Ready to discuss {activeService.title}? Custom quotations are scoped after
                    understanding your goals.
                  </p>
                  <CtaButtonList
                    ctaIds={[activeService.recommendedCta, 'whatsapp', 'contact']}
                    serviceContext={activeService.title}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Custom Quotation Philosophy & Visual Split */}
      <section className="border-t border-white/[0.08] py-16 lg:py-24">
        <div className="mx-auto grid max-w-6xl items-stretch gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[280px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111614]">
              {!growthImgFailed ? (
                <img
                  src={GROWTH_IMAGE_PATH}
                  alt="Emerald glass architectural blocks symbolizing structured digital growth"
                  referrerPolicy="no-referrer"
                  onError={() => setGrowthImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[280px] items-center justify-center bg-gradient-to-br from-emerald-950/60 to-[#0A0A0B] p-8">
                  <p className="text-sm text-zinc-300">Custom Growth Architecture</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs font-medium text-emerald-400">Transparent Approach</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
              Custom quotations shaped around your actual business stage.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-300">
              Every startup, local shop, restaurant, personal brand, and established company has
              different priorities and budgets. Instead of fixed one-size-fits-all packages or
              inflated promises, Muhammed Haris scopes each engagement individually after reviewing
              your goals.
            </p>

            <div className="mt-6 grid gap-4 border-t border-white/[0.08] pt-6 sm:grid-cols-3">
              <div>
                <p className="text-xs font-medium text-zinc-400">WhatsApp Direct</p>
                <a
                  href={config.contactDetails.whatsappLinkBase}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm text-emerald-400 hover:text-emerald-300 tabular-nums"
                >
                  {config.contactDetails.whatsappNumber}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-400">Email</p>
                <a
                  href={`mailto:${config.contactDetails.email}`}
                  className="mt-1 block truncate text-sm text-zinc-200 hover:text-emerald-300"
                >
                  {config.contactDetails.email}
                </a>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-400">Instagram</p>
                <a
                  href={config.contactDetails.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-sm text-zinc-200 hover:text-emerald-300"
                >
                  <Instagram className="h-3.5 w-3.5 text-emerald-400" />
                  {config.contactDetails.instagramHandle}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Validated Direct Enquiry Form */}
      <section id="enquiry" className="border-t border-white/[0.08] bg-[#0C0E0D] py-16 lg:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-emerald-400">Request a Custom Quotation</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
              Submit your digital marketing enquiry
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Share your requirements below or start a guided chat in HarisVerse AI. Optional fields
              can be left blank.
            </p>
          </div>

          {formOutcome ? (
            <div className="mt-8 rounded-2xl border border-emerald-500/30 bg-[#111614] p-6">
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                <h3 className="font-display text-lg font-semibold text-white">
                  Enquiry Recorded ({formOutcome.leadId})
                </h3>
              </div>

              <div
                className={`mt-4 rounded-xl border p-4 text-sm ${
                  formOutcome.emailNotificationStatus === 'sent'
                    ? 'border-emerald-500/25 bg-emerald-950/30 text-emerald-200'
                    : 'border-amber-500/30 bg-amber-950/25 text-amber-200'
                }`}
              >
                <div className="mb-1 flex items-center gap-2 font-medium">
                  {formOutcome.emailNotificationStatus === 'sent' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                  )}
                  <span>
                    {formOutcome.emailNotificationStatus === 'sent'
                      ? 'Email notification delivered'
                      : 'Automated email delivery notice'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed">{formOutcome.emailNotificationNote}</p>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={formOutcome.whatsappPrefillUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  Review & Send on WhatsApp
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setFormOutcome(null);
                    setFormData({
                      fullName: '',
                      businessName: '',
                      whatsappNumber: '',
                      email: '',
                      requiredService: config.services[0]?.title || '',
                      businessWebsite: '',
                      mainGoal: '',
                      consentGiven: false,
                    });
                  }}
                  className="rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/5"
                >
                  Submit Another Enquiry
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleDirectFormSubmit}
              className="mt-8 space-y-5 rounded-2xl border border-white/[0.08] bg-[#111614] p-6 sm:p-8"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="lead-name" className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Full Name *
                  </label>
                  <input
                    id="lead-name"
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Your full name"
                    className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="lead-biz" className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Business / Company Name *
                  </label>
                  <input
                    id="lead-biz"
                    type="text"
                    required
                    value={formData.businessName}
                    onChange={(e) => setFormData((p) => ({ ...p, businessName: e.target.value }))}
                    placeholder="Your company or brand"
                    className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                  />
                  {fieldErrors.businessName && (
                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.businessName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="lead-wa" className="mb-1.5 block text-xs font-medium text-zinc-300">
                    WhatsApp Number (with country code) *
                  </label>
                  <input
                    id="lead-wa"
                    type="tel"
                    required
                    value={formData.whatsappNumber}
                    onChange={(e) => setFormData((p) => ({ ...p, whatsappNumber: e.target.value }))}
                    placeholder="+919876543210"
                    className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                  />
                  {fieldErrors.whatsappNumber && (
                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.whatsappNumber}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="lead-email" className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Email Address *
                  </label>
                  <input
                    id="lead-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@company.com"
                    className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="lead-service" className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Required Digital Marketing Service *
                  </label>
                  <select
                    id="lead-service"
                    value={formData.requiredService}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, requiredService: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {config.services.map((service) => (
                      <option key={service.id} value={service.title}>
                        {service.number}. {service.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="lead-web" className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Business Website (Optional)
                  </label>
                  <input
                    id="lead-web"
                    type="text"
                    value={formData.businessWebsite}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, businessWebsite: e.target.value }))
                    }
                    placeholder="https://yourwebsite.com"
                    className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                  />
                  {fieldErrors.businessWebsite && (
                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.businessWebsite}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="lead-goal" className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Main Goal *
                </label>
                <textarea
                  id="lead-goal"
                  rows={3}
                  required
                  value={formData.mainGoal}
                  onChange={(e) => setFormData((p) => ({ ...p, mainGoal: e.target.value }))}
                  placeholder="Share your business type, current challenges, and what outcomes you are targeting..."
                  className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
                {fieldErrors.mainGoal && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.mainGoal}</p>
                )}
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={formData.consentGiven}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, consentGiven: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#0A0A0B] text-emerald-500 focus:ring-emerald-500"
                />
                <span>
                  I consent to share these details with {config.businessProfile.ownerName} (
                  {config.businessProfile.brandName}) to prepare a custom service response.
                </span>
              </label>
              {fieldErrors.consentGiven && (
                <p className="text-xs text-rose-400">{fieldErrors.consentGiven}</p>
              )}

              {formError && (
                <p role="alert" className="text-xs text-rose-400">
                  {formError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
                >
                  {formSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit Enquiry
                </button>
                <a
                  href={`mailto:${config.contactDetails.email}?subject=${encodeURIComponent(
                    'HarisVerse Digital Marketing Enquiry'
                  )}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-emerald-300"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Or email {config.contactDetails.email} directly
                </a>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.08] bg-[#0A0A0B] py-10">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-display text-base font-bold text-white">
              {config.businessProfile.brandName}
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              {config.businessProfile.ownerName} · {config.businessProfile.serviceCoverage}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-400">
            <a
              href={config.contactDetails.whatsappLinkBase}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400"
            >
              WhatsApp {config.contactDetails.whatsappNumber}
            </a>
            <a href={`mailto:${config.contactDetails.email}`} className="hover:text-emerald-400">
              {config.contactDetails.email}
            </a>
            <a
              href={config.contactDetails.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400"
            >
              Instagram {config.contactDetails.instagramHandle}
            </a>
            <button
              type="button"
              onClick={() => navigate('/wordpress-embed')}
              className="hover:text-emerald-400"
            >
              WordPress Embed
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
