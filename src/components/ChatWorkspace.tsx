import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Globe,
  Languages,
  Loader2,
  Maximize2,
  MessageSquare,
  Mic,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useHarisVerse } from '../context/HarisVerseContext.tsx';
import type { LanguageMode, LeadSource } from '../shared/types.ts';
import { CtaButtonList } from './CtaActions.tsx';
import { ConversationalLeadFlow } from './LeadCaptureFlow.tsx';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';
import { VoiceAssistantPanel } from './VoiceAssistantPanel.tsx';

export function ChatWorkspace({
  mode,
  isEmbedIframe = false,
}: {
  mode: 'full' | 'widget';
  isEmbedIframe?: boolean;
}) {
  const {
    config,
    messages,
    languageMode,
    setLanguageMode,
    searchMode,
    setSearchMode,
    isSending,
    chatError,
    sendMessage,
    retryLastMessage,
    resetConversation,
    leadFlowOpen,
    setLeadFlowOpen,
    openLeadFlow,
    setIsWidgetOpen,
    navigate,
  } = useHarisVerse();

  const [input, setInput] = useState('');
  const [interactionMode, setInteractionMode] = useState<'text' | 'voice'>('text');
  const [showSidebarMobile, setShowSidebarMobile] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, leadFlowOpen]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput('');
    await sendMessage(trimmed);
  };

  const leadSource: LeadSource = mode === 'full' ? 'full_page' : 'widget';

  const handleCloseWidget = () => {
    if (isEmbedIframe && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'harisverse:close' }, '*');
    } else {
      setIsWidgetOpen(false);
    }
  };

  const handleExpandToFull = () => {
    if (isEmbedIframe && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'harisverse:openFull' }, '*');
    } else {
      setIsWidgetOpen(false);
      navigate('/ai-assistant');
    }
  };

  const showSuggestedPrompts = messages.length <= 1;

  return (
    <div
      className={
        mode === 'full'
          ? 'flex h-full min-h-[calc(100vh-65px)] flex-col bg-[#0A0A0B] lg:flex-row'
          : 'flex h-full flex-col bg-[#0A0A0B]'
      }
    >
      {/* Sidebar for Full-Page Mode */}
      {mode === 'full' && (
        <aside className="w-full shrink-0 border-b border-white/[0.08] bg-[#0E1110] p-5 lg:w-80 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between lg:block">
            <div>
              <h1 className="text-base font-semibold tracking-tight text-white">
                {config.businessProfile.assistantName}
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                Digital Marketing Advisor · {config.businessProfile.ownerName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSidebarMobile((s) => !s)}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 lg:hidden"
            >
              {showSidebarMobile ? 'Hide Tools' : 'Assistant Tools'}
            </button>
          </div>

          <div className={`mt-5 space-y-5 ${showSidebarMobile ? 'block' : 'hidden lg:block'}`}>
            {/* Language Switcher */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <Languages className="h-3.5 w-3.5 text-emerald-400" />
                Conversation Language
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#0A0A0B] p-1 border border-white/[0.07]">
                {config.languagePreferences.supportedLanguages.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguageMode(lang.code as LanguageMode)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      languageMode === lang.code
                        ? 'bg-emerald-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {lang.nativeLabel}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500">
                Supports English, Malayalam, and Manglish automatically or manually.
              </p>
            </div>

            {/* Live Search Grounding Mode */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <Globe className="h-3.5 w-3.5 text-emerald-400" />
                Live Google Search
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0A0A0B] p-1 border border-white/[0.07]">
                {(
                  [
                    { id: 'auto', label: 'Smart' },
                    { id: 'force', label: 'Always' },
                    { id: 'off', label: 'Off' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSearchMode(item.id)}
                    className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                      searchMode === item.id
                        ? 'bg-emerald-600/90 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500">
                Smart mode triggers live web search for recent SEO, Ads, Instagram, or AI updates.
              </p>
            </div>

            {/* Quick Service Inquiry */}
            <div className="border-t border-white/[0.08] pt-4">
              <p className="mb-2 text-xs font-medium text-zinc-300">Explore Services</p>
              <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                {config.services.map((service) => (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() =>
                      void sendMessage(`Tell me about ${service.title} and how it can help my business.`)
                    }
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-300 transition-colors hover:bg-white/[0.05] hover:text-emerald-300"
                  >
                    <span className="truncate">
                      {service.number}. {service.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Mode Switcher: Text vs Voice */}
            <div className="space-y-2 border-t border-white/[0.08] pt-4">
              <p className="text-xs font-medium text-zinc-300">Interaction Mode</p>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.07] bg-[#0A0A0B] p-1">
                <button
                  type="button"
                  onClick={() => setInteractionMode('text')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    interactionMode === 'text'
                      ? 'bg-emerald-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Text
                </button>
                <button
                  type="button"
                  onClick={() => setInteractionMode('voice')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    interactionMode === 'voice'
                      ? 'bg-emerald-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  Voice
                </button>
              </div>
            </div>

            {/* Direct Enquiry & Reset */}
            <div className="space-y-2 border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={() => {
                  setInteractionMode('text');
                  openLeadFlow();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-emerald-500"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Request Custom Quote
              </button>
              <button
                type="button"
                onClick={resetConversation}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.05]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Conversation
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Main Conversation Column */}
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Compact Widget Header */}
        {mode === 'widget' && (
          <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0E1110] px-4 py-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-white">
                {config.businessProfile.assistantName}
              </h2>
              <p className="truncate text-[11px] text-zinc-400">
                English · Malayalam · Manglish
              </p>
            </div>
            <div className="flex items-center gap-1">
              <select
                aria-label="Select chat language"
                value={languageMode}
                onChange={(e) => setLanguageMode(e.target.value as LanguageMode)}
                className="rounded-md border border-white/10 bg-[#0A0A0B] px-2 py-1 text-[11px] text-zinc-200 focus:border-emerald-500 focus:outline-none"
              >
                {config.languagePreferences.supportedLanguages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  setInteractionMode((prev) => (prev === 'voice' ? 'text' : 'voice'))
                }
                title={interactionMode === 'voice' ? 'Switch to text chat' : 'Switch to voice chat'}
                aria-label={
                  interactionMode === 'voice' ? 'Switch to text chat' : 'Start voice conversation'
                }
                className={`rounded-md p-1.5 transition-colors ${
                  interactionMode === 'voice'
                    ? 'bg-emerald-600 text-white'
                    : 'text-emerald-400 hover:bg-white/10 hover:text-emerald-300'
                }`}
              >
                {interactionMode === 'voice' ? (
                  <MessageSquare className="h-3.5 w-3.5" />
                ) : (
                  <Mic className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={resetConversation}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleExpandToFull}
                title="Open full-page AI assistant"
                aria-label="Open full-page AI assistant"
                className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCloseWidget}
                title="Minimize chat"
                aria-label="Minimize chat"
                className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                {isEmbedIframe ? <Minimize2 className="h-3.5 w-3.5" /> : <X className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

        {/* Full-Page Top Mode Strip */}
        {mode === 'full' && (
          <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0E1110]/70 px-4 py-2.5 sm:px-6">
            <span className="text-xs text-zinc-400">
              {interactionMode === 'voice'
                ? 'Real-time Voice-to-Voice Mode · Gemini Live API'
                : 'Text & Search Grounded Strategy Chat'}
            </span>
            <button
              type="button"
              onClick={() =>
                setInteractionMode((prev) => (prev === 'voice' ? 'text' : 'voice'))
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                interactionMode === 'voice'
                  ? 'border border-white/15 bg-[#111614] text-zinc-200 hover:text-white'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
              }`}
            >
              {interactionMode === 'voice' ? (
                <>
                  <MessageSquare className="h-3.5 w-3.5" />
                  Switch to Text Chat
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" />
                  Talk Live (Voice Mode)
                </>
              )}
            </button>
          </div>
        )}

        {interactionMode === 'voice' ? (
          <div className="min-h-0 flex-1 overflow-hidden">
            <VoiceAssistantPanel
              compact={mode === 'widget'}
              onSwitchToText={() => setInteractionMode('text')}
            />
          </div>
        ) : (
          <>
        {/* Scrollable Message Thread */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          <div className={mode === 'full' ? 'mx-auto max-w-3xl space-y-5' : 'space-y-4'}>
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-3 sm:max-w-[84%] ${
                      isUser
                        ? 'bg-emerald-700/90 text-white border border-emerald-500/30'
                        : 'bg-[#111614] text-[#E6ECE9] border border-white/[0.08]'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap text-[14px] leading-relaxed">
                        {msg.content}
                      </p>
                    ) : (
                      <MarkdownRenderer content={msg.content} />
                    )}

                    {/* Search Unavailability Notice */}
                    {msg.searchUnavailableNote && (
                      <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-950/20 px-3 py-2 text-[11px] text-amber-200">
                        {msg.searchUnavailableNote}
                      </div>
                    )}

                    {/* Grounded Citations */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 border-t border-white/[0.08] pt-2.5">
                        <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                          <Globe className="h-3 w-3" />
                          Sources verified via Google Search
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.citations.map((c) => (
                            <a
                              key={c.url}
                              href={c.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex max-w-full items-center gap-1 rounded-md border border-white/10 bg-[#0A0A0B] px-2 py-1 text-[11px] text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300"
                            >
                              <span className="truncate max-w-[180px]">{c.title}</span>
                              <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Contextual Service Recommendations & CTAs */}
                  {!isUser &&
                    (msg.recommendedCtas?.length ||
                      msg.suggestLeadCapture ||
                      msg.recommendedServices?.length) && (
                      <div className="mt-2.5 max-w-[92%] space-y-2 sm:max-w-[84%]">
                        {msg.recommendedServices && msg.recommendedServices.length > 0 && (
                          <div className="text-[11px] text-zinc-400">
                            Relevant services:{' '}
                            <span className="text-emerald-300">
                              {msg.recommendedServices.join(' · ')}
                            </span>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          {msg.recommendedCtas && msg.recommendedCtas.length > 0 && (
                            <CtaButtonList
                              ctaIds={msg.recommendedCtas}
                              serviceContext={msg.recommendedServices?.[0]}
                              inChat
                            />
                          )}
                          {msg.suggestLeadCapture && !leadFlowOpen && (
                            <button
                              type="button"
                              onClick={() => openLeadFlow(msg.recommendedServices?.[0])}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/50 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-900/50"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              Start Guided Quote Form
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                </div>
              );
            })}

            {/* Suggested Prompts at Conversation Start */}
            {showSuggestedPrompts && (
              <div className="pt-1">
                <p className="mb-2 text-xs font-medium text-zinc-400">
                  Suggested questions to get started
                </p>
                <div className="flex flex-wrap gap-2">
                  {config.businessProfile.suggestedPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isSending}
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-lg border border-white/10 bg-[#111614] px-3 py-1.5 text-left text-xs text-zinc-200 transition-colors hover:border-emerald-500/40 hover:bg-emerald-950/30 hover:text-white disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading Indicator */}
            {isSending && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#111614] px-4 py-3 text-xs text-zinc-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                  Thinking through strategy...
                </div>
              </div>
            )}

            {/* Error State with Retry */}
            {chatError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-950/25 px-4 py-3 text-xs text-rose-200"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{chatError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void retryLastMessage()}
                  className="rounded-md border border-rose-400/30 bg-rose-900/40 px-2.5 py-1 font-medium text-white hover:bg-rose-800/60"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Inline Conversational Lead Collection Flow */}
            {leadFlowOpen && (
              <ConversationalLeadFlow
                source={leadSource}
                onClose={() => setLeadFlowOpen(false)}
              />
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-white/[0.08] bg-[#0E1110] p-3 sm:px-6 sm:py-4"
        >
          <div className={mode === 'full' ? 'mx-auto max-w-3xl' : ''}>
            <div className="flex items-end gap-2 rounded-xl border border-white/15 bg-[#0A0A0B] p-2 focus-within:border-emerald-500/60">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmit();
                  }
                }}
                placeholder="Ask about SEO, Instagram, Google Ads, websites — in English, Malayalam, or Manglish..."
                aria-label="Message HarisVerse AI"
                className="max-h-32 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setInteractionMode('voice')}
                title="Switch to real-time voice conversation"
                aria-label="Start real-time voice conversation"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-950/50 text-emerald-300 transition-colors hover:bg-emerald-900/60 hover:text-white"
              >
                <Mic className="h-4 w-4" />
              </button>
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-zinc-500">
              <span>HarisVerse AI · Custom quotes only · No fabricated metrics</span>
              {!leadFlowOpen && (
                <button
                  type="button"
                  onClick={() => openLeadFlow()}
                  className="font-medium text-emerald-400 hover:text-emerald-300"
                >
                  Request Quote
                </button>
              )}
            </div>
          </div>
        </form>
          </>
        )}
      </div>
    </div>
  );
}
