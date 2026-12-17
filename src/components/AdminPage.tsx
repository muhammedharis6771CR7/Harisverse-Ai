import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useHarisVerse } from '../context/HarisVerseContext.tsx';
import type {
  HarisVerseConfig,
  LeadStatus,
  StoredLead,
  VoicePresetName,
} from '../shared/types.ts';

type AdminTab = 'leads' | 'services' | 'settings' | 'docs';

export function AdminPage() {
  const { config, setConfig, health, refreshHealth, refreshConfig } = useHarisVerse();

  // Held in React memory only (never stored in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('leads');
  const [leads, setLeads] = useState<StoredLead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadFilter, setLeadFilter] = useState<'all' | LeadStatus>('all');
  const [leadQuery, setLeadQuery] = useState('');

  const [draftConfig, setDraftConfig] = useState<HarisVerseConfig>(() =>
    structuredClone(config)
  );
  const [editingServiceIdx, setEditingServiceIdx] = useState(0);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveNotice, setSaveNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setDraftConfig(structuredClone(config));
  }, [config]);

  const fetchLeads = useCallback(async (token: string) => {
    setLeadsLoading(true);
    try {
      const res = await fetch('/api/admin/leads', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { leads: StoredLead[] };
        setLeads(data.leads || []);
      }
    } finally {
      setLeadsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminToken) {
      void fetchLeads(adminToken);
    }
  }, [adminToken, fetchLeads]);

  const isClaimNeeded = health ? !health.adminConfigured && !health.adminClaimed : false;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = isClaimNeeded ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Authentication failed.');
      }
      setAdminToken(data.token as string);
      setPasscodeInput('');
      await refreshHealth();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLeadStatusChange = async (leadId: string, status: LeadStatus) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/leads/${encodeURIComponent(leadId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { lead: StoredLead };
      setLeads((prev) => prev.map((l) => (l.id === leadId ? data.lead : l)));
    }
  };

  const handleSaveConfig = async () => {
    if (!adminToken) return;
    setSaveBusy(true);
    setSaveNotice(null);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(draftConfig),
      });
      const data = await res.json();
      if (!res.ok || !data.config) {
        throw new Error(data.error || 'Failed to save configuration.');
      }
      setConfig(data.config as HarisVerseConfig);
      await refreshConfig();
      setSaveNotice({ ok: true, text: 'Configuration saved to server successfully.' });
    } catch (err) {
      setSaveNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Save failed.',
      });
    } finally {
      setSaveBusy(false);
    }
  };

  const filteredLeads = leads.filter((lead) => {
    const matchesStatus = leadFilter === 'all' || lead.status === leadFilter;
    const q = leadQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      lead.fullName.toLowerCase().includes(q) ||
      lead.businessName.toLowerCase().includes(q) ||
      lead.email.toLowerCase().includes(q) ||
      lead.requiredService.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  if (!adminToken) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-70px)] max-w-md items-center px-4 py-12">
        <div className="w-full rounded-2xl border border-white/[0.08] bg-[#111614] p-6 sm:p-8">
          <div className="flex items-center gap-2 text-emerald-400">
            {isClaimNeeded ? <KeyRound className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            <h1 className="font-display text-xl font-bold text-white">
              {isClaimNeeded ? 'First-Run Admin Setup' : 'HarisVerse Admin Console'}
            </h1>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            {isClaimNeeded
              ? 'No ADMIN_PASSCODE secret is set yet. Create an admin passcode (minimum 8 characters) to lock this configuration and enquiry console.'
              : 'Sign in with your admin passcode to manage leads, services, contact settings, and AI instructions.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="admin-pass" className="mb-1.5 block text-xs font-medium text-zinc-300">
                {isClaimNeeded ? 'Choose Admin Passcode' : 'Admin Passcode'}
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                minLength={isClaimNeeded ? 8 : 1}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter passcode"
                className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs text-rose-400">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isClaimNeeded ? 'Claim Admin Access' : 'Sign In'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const activeEditService = draftConfig.services[editingServiceIdx] || draftConfig.services[0];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Admin Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            HarisVerse Configuration & Enquiries
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Manage submitted leads, 11 service descriptions, AI instructions, and integration checks
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchLeads(adminToken)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setAdminToken(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
          >
            <LogOut className="h-3.5 w-3.5" />
            Lock Console
          </button>
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="mt-5 flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-[#111614] p-1.5">
        {(
          [
            { id: 'leads', label: `Enquiries (${leads.length})` },
            { id: 'services', label: '11 Services' },
            { id: 'settings', label: 'Brand & AI Instructions' },
            { id: 'docs', label: 'Setup, Deploy & Testing' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setSaveNotice(null);
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'bg-emerald-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Leads */}
      {activeTab === 'leads' && (
        <section className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={leadQuery}
                onChange={(e) => setLeadQuery(e.target.value)}
                placeholder="Search name, business, email..."
                className="w-full rounded-lg border border-white/10 bg-[#111614] py-2 pr-3 pl-9 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-[#111614] p-1">
              {(['all', 'new', 'contacted', 'quoted', 'archived'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setLeadFilter(status)}
                  className={`rounded-md px-2.5 py-1 text-xs capitalize transition-colors ${
                    leadFilter === status
                      ? 'bg-emerald-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {leadsLoading ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#111614] p-8 text-center text-xs text-zinc-400">
              Loading enquiries...
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#111614] p-8 text-center">
              <p className="text-sm font-medium text-white">No enquiries match this view yet</p>
              <p className="mt-1 text-xs text-zinc-400">
                Submitted enquiries from the chat widget, full-page assistant, or contact form will
                appear here securely.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111614]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-[#0E1110] text-zinc-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Contact</th>
                    <th className="px-4 py-3 font-medium">Service & Goal</th>
                    <th className="px-4 py-3 font-medium">Channel</th>
                    <th className="px-4 py-3 font-medium">Submitted</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredLeads.map((lead) => {
                    const waReply = `https://wa.me/${lead.whatsappNumber.replace(
                      /\D/g,
                      ''
                    )}?text=${encodeURIComponent(
                      `Hi ${lead.fullName}, thank you for contacting HarisVerse regarding ${lead.requiredService}. I reviewed your goal for ${lead.businessName}.`
                    )}`;
                    return (
                      <tr key={lead.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 align-top">
                          <div className="font-medium text-white">{lead.fullName}</div>
                          <div className="text-zinc-400">{lead.businessName}</div>
                          <div className="mt-1 font-mono text-[11px] text-emerald-400 tabular-nums">
                            {lead.whatsappNumber}
                          </div>
                          <div className="text-[11px] text-zinc-400">{lead.email}</div>
                        </td>
                        <td className="max-w-xs px-4 py-3 align-top">
                          <div className="font-medium text-emerald-300">{lead.requiredService}</div>
                          <p className="mt-1 line-clamp-3 text-zinc-300">{lead.mainGoal}</p>
                          {lead.businessWebsite && (
                            <a
                              href={lead.businessWebsite}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-emerald-300"
                            >
                              {lead.businessWebsite}
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </td>
                        <td className="px-4 py-3 align-top text-zinc-300">
                          <div>{lead.source}</div>
                          <div className="mt-0.5 text-[11px] text-zinc-500">
                            Email: {lead.emailNotificationStatus}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top font-mono text-[11px] text-zinc-400 tabular-nums">
                          {new Date(lead.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <select
                            aria-label={`Status for ${lead.fullName}`}
                            value={lead.status}
                            onChange={(e) =>
                              void handleLeadStatusChange(lead.id, e.target.value as LeadStatus)
                            }
                            className="rounded-md border border-white/15 bg-[#0A0A0B] px-2 py-1 text-xs text-white focus:border-emerald-500 focus:outline-none"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="quoted">Quoted</option>
                            <option value="archived">Archived</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right align-top">
                          <a
                            href={waReply}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-950/40 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-900/50"
                          >
                            <MessageCircle className="h-3 w-3" />
                            Reply
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Tab 2: 11 Services Editor */}
      {activeTab === 'services' && (
        <section className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-1 lg:col-span-4">
            {draftConfig.services.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setEditingServiceIdx(idx)}
                className={`w-full rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                  idx === editingServiceIdx
                    ? 'border-emerald-500/40 bg-[#111915] text-white'
                    : 'border-white/[0.06] bg-[#111614] text-zinc-400 hover:text-white'
                }`}
              >
                {s.number}. {s.title}
              </button>
            ))}
          </div>

          <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#111614] p-6 lg:col-span-8">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-white">
                Edit Service {activeEditService.number}
              </h2>
              <button
                type="button"
                disabled={saveBusy}
                onClick={() => void handleSaveConfig()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
            </div>

            {saveNotice && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs ${
                  saveNotice.ok
                    ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-200'
                    : 'border-rose-500/30 bg-rose-950/30 text-rose-200'
                }`}
              >
                {saveNotice.text}
              </div>
            )}

            <div className="space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-medium text-zinc-300">Service Title</label>
                <input
                  type="text"
                  value={activeEditService.title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraftConfig((prev) => {
                      const next = structuredClone(prev);
                      next.services[editingServiceIdx].title = val;
                      return next;
                    });
                  }}
                  className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-zinc-300">Short Description</label>
                <input
                  type="text"
                  value={activeEditService.shortDescription}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraftConfig((prev) => {
                      const next = structuredClone(prev);
                      next.services[editingServiceIdx].shortDescription = val;
                      return next;
                    });
                  }}
                  className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-zinc-300">What the Service Means</label>
                <textarea
                  rows={3}
                  value={activeEditService.whatItMeans}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraftConfig((prev) => {
                      const next = structuredClone(prev);
                      next.services[editingServiceIdx].whatItMeans = val;
                      return next;
                    });
                  }}
                  className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-zinc-300">
                  Typical Deliverables (one per line)
                </label>
                <textarea
                  rows={3}
                  value={activeEditService.typicalDeliverables.join('\n')}
                  onChange={(e) => {
                    const lines = e.target.value.split('\n');
                    setDraftConfig((prev) => {
                      const next = structuredClone(prev);
                      next.services[editingServiceIdx].typicalDeliverables = lines;
                      return next;
                    });
                  }}
                  className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-zinc-300">How It Helps Businesses</label>
                <textarea
                  rows={2}
                  value={activeEditService.howItHelps}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraftConfig((prev) => {
                      const next = structuredClone(prev);
                      next.services[editingServiceIdx].howItHelps = val;
                      return next;
                    });
                  }}
                  className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tab 3: Brand, Contact & AI System Instructions */}
      {activeTab === 'settings' && (
        <section className="mt-6 space-y-6 rounded-2xl border border-white/[0.08] bg-[#111614] p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-white">
              Business Profile, Contact & AI Instructions
            </h2>
            <button
              type="button"
              disabled={saveBusy}
              onClick={() => void handleSaveConfig()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Save All Settings
            </button>
          </div>

          {saveNotice && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs ${
                saveNotice.ok
                  ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-200'
                  : 'border-rose-500/30 bg-rose-950/30 text-rose-200'
              }`}
            >
              {saveNotice.text}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div>
              <label className="mb-1 block font-medium text-zinc-300">Brand Name</label>
              <input
                type="text"
                value={draftConfig.businessProfile.brandName}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    businessProfile: { ...p.businessProfile, brandName: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-zinc-300">Assistant Name</label>
              <input
                type="text"
                value={draftConfig.businessProfile.assistantName}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    businessProfile: { ...p.businessProfile, assistantName: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-zinc-300">WhatsApp Number</label>
              <input
                type="text"
                value={draftConfig.contactDetails.whatsappNumber}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    contactDetails: { ...p.contactDetails, whatsappNumber: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-zinc-300">Owner Notification Email</label>
              <input
                type="email"
                value={draftConfig.leadNotificationSettings.ownerNotificationEmail}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    leadNotificationSettings: {
                      ...p.leadNotificationSettings,
                      ownerNotificationEmail: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div>
              <label className="mb-1 block font-medium text-zinc-300">Welcome Message</label>
              <input
                type="text"
                value={draftConfig.businessProfile.welcomeMessage}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    businessProfile: { ...p.businessProfile, welcomeMessage: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-zinc-300">
                Live Voice Preset (Gemini Live)
              </label>
              <select
                value={draftConfig.voiceName || 'Zephyr'}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    voiceName: e.target.value as VoicePresetName,
                  }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-sm text-white"
              >
                <option value="Zephyr">Zephyr (Warm & Clear)</option>
                <option value="Puck">Puck (Conversational)</option>
                <option value="Kore">Kore (Calm & Structured)</option>
                <option value="Charon">Charon (Deep & Steady)</option>
                <option value="Fenrir">Fenrir (Confident)</option>
              </select>
            </div>
          </div>

          <div className="text-xs">
            <label className="mb-1 block font-medium text-zinc-300">AI System Instructions</label>
            <textarea
              rows={8}
              value={draftConfig.aiSystemInstructions}
              onChange={(e) =>
                setDraftConfig((p) => ({
                  ...p,
                  aiSystemInstructions: e.target.value,
                }))
              }
              className="w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 font-mono text-xs leading-relaxed text-zinc-200"
            />
          </div>
        </section>
      )}

      {/* Tab 4: Setup, Deployment & Testing Guide */}
      {activeTab === 'docs' && (
        <section className="mt-6 space-y-6">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111614] p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              Server Integration Readiness
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/[0.08] bg-[#0A0A0B] p-4 text-xs">
                <p className="font-medium text-white">Gemini AI (`GEMINI_API_KEY`)</p>
                <p className="mt-1 text-emerald-400">
                  {health?.geminiConfigured
                    ? 'Configured on server'
                    : 'Not configured — add GEMINI_API_KEY in Secrets'}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0A0A0B] p-4 text-xs">
                <p className="font-medium text-white">Resend Email (`RESEND_API_KEY`)</p>
                <p
                  className={`mt-1 ${
                    health?.resendConfigured ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {health?.resendConfigured
                    ? 'Configured and ready for automated lead emails'
                    : 'Optional setup pending — WhatsApp fallback active'}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0A0A0B] p-4 text-xs">
                <p className="font-medium text-white">WhatsApp Click-to-Chat & Cloud API</p>
                <p className="mt-1 text-emerald-400">
                  Click-to-chat active ({config.contactDetails.whatsappNumber}) · Cloud API:{' '}
                  {health?.whatsappCloudConfigured ? 'Configured' : 'Optional / Inactive'}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0A0A0B] p-4 text-xs">
                <p className="font-medium text-white">Admin Passcode (`ADMIN_PASSCODE`)</p>
                <p className="mt-1 text-emerald-400">
                  {health?.adminConfigured
                    ? 'Managed by environment secret'
                    : 'Protected by claimed first-run passcode'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-[#111614] p-6 text-xs leading-relaxed text-zinc-300">
              <h3 className="font-display text-base font-semibold text-white">
                Setup & Deployment Steps
              </h3>
              <ol className="mt-3 space-y-2">
                <li>1. Configure server environment secrets (`GEMINI_API_KEY`, optional `RESEND_API_KEY` + `RESEND_FROM_EMAIL`, `OWNER_NOTIFICATION_EMAIL`, `ADMIN_PASSCODE`).</li>
                <li>2. Run <code className="font-mono text-emerald-300">npm install</code> and <code className="font-mono text-emerald-300">npm run build</code> to bundle the React frontend into <code className="font-mono">dist/</code>.</li>
                <li>3. Start the production Express server with <code className="font-mono text-emerald-300">npm start</code> on port 3000.</li>
                <li>4. Copy the <code className="font-mono text-emerald-300">/embed.js</code> snippet from the WordPress Embed page into <code className="font-mono">https://harisverse.com</code>.</li>
              </ol>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#111614] p-6 text-xs leading-relaxed text-zinc-300">
              <h3 className="font-display text-base font-semibold text-white">
                Feature Testing Checklist
              </h3>
              <ul className="mt-3 space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>Test English, Malayalam (മലയാളം), and Manglish prompts in both the widget and <code className="font-mono">/ai-assistant</code>.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>Ask about a recent Google SEO or Instagram update to verify live Google Search citations render below the answer.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>Complete the 7-step lead capture flow, test email/phone validation, skip optional website, and verify the pre-filled WhatsApp summary link.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>Verify rate limiting and honest email setup notice when <code className="font-mono">RESEND_API_KEY</code> is unset.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
