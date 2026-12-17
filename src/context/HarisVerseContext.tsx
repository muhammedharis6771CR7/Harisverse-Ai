import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_HARISVERSE_CONFIG } from '../shared/defaultConfig.ts';
import type {
  ChatApiResponse,
  CtaActionId,
  GroundingCitation,
  HarisVerseConfig,
  IntegrationHealth,
  LanguageMode,
  LeadSubmissionInput,
} from '../shared/types.ts';

export interface UiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  detectedLanguage?: 'en' | 'ml' | 'manglish';
  usedLiveSearch?: boolean;
  searchUnavailableNote?: string;
  citations?: GroundingCitation[];
  recommendedServices?: string[];
  recommendedCtas?: CtaActionId[];
  suggestLeadCapture?: boolean;
}

export interface LeadSubmissionOutcome {
  leadId: string;
  createdAt: string;
  emailNotificationStatus: 'sent' | 'not_configured' | 'failed';
  emailNotificationNote: string;
  whatsappPrefillUrl: string;
  submittedData: LeadSubmissionInput;
}

interface HarisVerseContextValue {
  config: HarisVerseConfig;
  setConfig: React.Dispatch<React.SetStateAction<HarisVerseConfig>>;
  health: IntegrationHealth | null;
  refreshHealth: () => Promise<void>;
  refreshConfig: () => Promise<void>;
  currentPath: string;
  navigate: (path: string) => void;
  isWidgetOpen: boolean;
  setIsWidgetOpen: React.Dispatch<React.SetStateAction<boolean>>;
  messages: UiChatMessage[];
  languageMode: LanguageMode;
  setLanguageMode: React.Dispatch<React.SetStateAction<LanguageMode>>;
  searchMode: 'auto' | 'force' | 'off';
  setSearchMode: React.Dispatch<React.SetStateAction<'auto' | 'force' | 'off'>>;
  isSending: boolean;
  chatError: string | null;
  lastFailedPrompt: string | null;
  sendMessage: (text: string) => Promise<void>;
  retryLastMessage: () => Promise<void>;
  resetConversation: () => void;
  leadFlowOpen: boolean;
  setLeadFlowOpen: React.Dispatch<React.SetStateAction<boolean>>;
  preselectedService: string;
  openLeadFlow: (serviceTitle?: string) => void;
  openAssistantWithPrompt: (prompt: string, targetMode?: 'widget' | 'full') => void;
  appendVoiceTurn: (
    userText: string,
    assistantText: string,
    citations?: GroundingCitation[]
  ) => void;
  lastLeadOutcome: LeadSubmissionOutcome | null;
  setLastLeadOutcome: React.Dispatch<React.SetStateAction<LeadSubmissionOutcome | null>>;
}

const HarisVerseContext = createContext<HarisVerseContextValue | null>(null);

function createWelcomeMessage(welcomeText: string): UiChatMessage {
  return {
    id: 'msg_welcome',
    role: 'assistant',
    content: welcomeText,
    timestamp: new Date().toISOString(),
    detectedLanguage: 'en',
  };
}

export function HarisVerseProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<HarisVerseConfig>(DEFAULT_HARISVERSE_CONFIG);
  const [health, setHealth] = useState<IntegrationHealth | null>(null);
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname || '/';
    }
    return '/';
  });
  const [isWidgetOpen, setIsWidgetOpen] = useState(false);

  const [messages, setMessages] = useState<UiChatMessage[]>(() => [
    createWelcomeMessage(DEFAULT_HARISVERSE_CONFIG.businessProfile.welcomeMessage),
  ]);
  const [languageMode, setLanguageMode] = useState<LanguageMode>('auto');
  const [searchMode, setSearchMode] = useState<'auto' | 'force' | 'off'>('auto');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const [leadFlowOpen, setLeadFlowOpen] = useState(false);
  const [preselectedService, setPreselectedService] = useState('');
  const [lastLeadOutcome, setLastLeadOutcome] = useState<LeadSubmissionOutcome | null>(null);

  const refreshConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = (await res.json()) as HarisVerseConfig;
        setConfig(data);
        setMessages((prev) => {
          if (prev.length === 1 && prev[0].id === 'msg_welcome') {
            return [createWelcomeMessage(data.businessProfile.welcomeMessage)];
          }
          return prev;
        });
      }
    } catch {
      // Keep default config when offline
    }
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = (await res.json()) as IntegrationHealth;
        setHealth(data);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    void refreshConfig();
    void refreshHealth();
  }, [refreshConfig, refreshHealth]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    if (typeof window === 'undefined') return;
    const [pathname, hash] = path.split('#');
    const targetPath = pathname || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', path);
      setCurrentPath(targetPath);
    }
    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isSending) return;

      setChatError(null);
      setLastFailedPrompt(null);

      const userMsg: UiChatMessage = {
        id: `msg_u_${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };

      const historyPayload = messages
        .filter((m) => m.id !== 'msg_welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => [...prev, userMsg]);
      setIsSending(true);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            languageMode,
            useLiveSearch:
              searchMode === 'force' ? true : searchMode === 'off' ? false : undefined,
          }),
        });

        const payload = (await res.json()) as Partial<ChatApiResponse> & { error?: string };

        if (!res.ok || !payload.reply) {
          throw new Error(payload.error || 'Failed to generate a response.');
        }

        const assistantMsg: UiChatMessage = {
          id: `msg_a_${Date.now()}`,
          role: 'assistant',
          content: payload.reply,
          timestamp: new Date().toISOString(),
          detectedLanguage: payload.detectedLanguage,
          usedLiveSearch: payload.usedLiveSearch,
          searchUnavailableNote: payload.searchUnavailableNote,
          citations: payload.citations,
          recommendedServices: payload.recommendedServices,
          recommendedCtas: payload.recommendedCtas,
          suggestLeadCapture: payload.suggestLeadCapture,
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to connect to HarisVerse AI right now.';
        setChatError(msg);
        setLastFailedPrompt(trimmed);
      } finally {
        setIsSending(false);
      }
    },
    [isSending, languageMode, messages, searchMode]
  );

  const retryLastMessage = useCallback(async () => {
    if (!lastFailedPrompt || isSending) return;
    const promptToRetry = lastFailedPrompt;
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === 'user' && last.content === promptToRetry) {
        return prev.slice(0, -1);
      }
      return prev;
    });
    await sendMessage(promptToRetry);
  }, [isSending, lastFailedPrompt, sendMessage]);

  const resetConversation = useCallback(() => {
    setMessages([createWelcomeMessage(config.businessProfile.welcomeMessage)]);
    setChatError(null);
    setLastFailedPrompt(null);
    setLeadFlowOpen(false);
    setLastLeadOutcome(null);
  }, [config.businessProfile.welcomeMessage]);

  const openLeadFlow = useCallback((serviceTitle?: string) => {
    if (serviceTitle) {
      setPreselectedService(serviceTitle);
    }
    setLastLeadOutcome(null);
    setLeadFlowOpen(true);
  }, []);

  const openAssistantWithPrompt = useCallback(
    (prompt: string, targetMode: 'widget' | 'full' = 'widget') => {
      if (targetMode === 'full') {
        navigate('/ai-assistant');
      } else {
        setIsWidgetOpen(true);
      }
      void sendMessage(prompt);
    },
    [navigate, sendMessage]
  );

  const appendVoiceTurn = useCallback(
    (userText: string, assistantText: string, citations?: GroundingCitation[]) => {
      const now = Date.now();
      const additions: UiChatMessage[] = [];
      if (userText.trim()) {
        additions.push({
          id: `msg_vu_${now}`,
          role: 'user',
          content: userText.trim(),
          timestamp: new Date(now).toISOString(),
        });
      }
      if (assistantText.trim()) {
        additions.push({
          id: `msg_va_${now + 1}`,
          role: 'assistant',
          content: assistantText.trim(),
          timestamp: new Date(now + 1).toISOString(),
          citations: citations && citations.length > 0 ? citations : undefined,
          usedLiveSearch: Boolean(citations && citations.length > 0),
        });
      }
      if (additions.length > 0) {
        setMessages((prev) => [...prev, ...additions]);
      }
    },
    []
  );

  return (
    <HarisVerseContext.Provider
      value={{
        config,
        setConfig,
        health,
        refreshHealth,
        refreshConfig,
        currentPath,
        navigate,
        isWidgetOpen,
        setIsWidgetOpen,
        messages,
        languageMode,
        setLanguageMode,
        searchMode,
        setSearchMode,
        isSending,
        chatError,
        lastFailedPrompt,
        sendMessage,
        retryLastMessage,
        resetConversation,
        leadFlowOpen,
        setLeadFlowOpen,
        preselectedService,
        openLeadFlow,
        openAssistantWithPrompt,
        appendVoiceTurn,
        lastLeadOutcome,
        setLastLeadOutcome,
      }}
    >
      {children}
    </HarisVerseContext.Provider>
  );
}

export function useHarisVerse(): HarisVerseContextValue {
  const ctx = useContext(HarisVerseContext);
  if (!ctx) {
    throw new Error('useHarisVerse must be used within HarisVerseProvider');
  }
  return ctx;
}
