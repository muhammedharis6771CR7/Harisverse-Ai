export type LanguageMode = 'auto' | 'en' | 'ml' | 'manglish';

export type CtaActionId = 'whatsapp' | 'consultation' | 'quote' | 'contact' | 'email';

export interface ServiceFaq {
  question: string;
  answer: string;
}

export interface ServiceItem {
  id: string;
  number: string;
  slug: string;
  title: string;
  shortDescription: string;
  whatItMeans: string;
  whoNeedsIt: string[];
  keyBenefits: string[];
  typicalDeliverables: string[];
  howItHelps: string;
  faqs: ServiceFaq[];
  recommendedCta: CtaActionId;
  ctaLabel: string;
}

export interface CtaOption {
  id: CtaActionId;
  label: string;
  description: string;
  destination: string;
}

export interface HarisVerseConfig {
  businessProfile: {
    brandName: string;
    assistantName: string;
    ownerName: string;
    businessIdentity: string;
    website: string;
    serviceCoverage: string;
    welcomeMessage: string;
    suggestedPrompts: string[];
  };
  contactDetails: {
    whatsappNumber: string;
    whatsappLinkBase: string;
    email: string;
    instagramUrl: string;
    instagramHandle: string;
  };
  languagePreferences: {
    defaultMode: LanguageMode;
    supportedLanguages: Array<{
      code: LanguageMode;
      label: string;
      nativeLabel: string;
    }>;
  };
  ctaOptions: CtaOption[];
  leadNotificationSettings: {
    ownerNotificationEmail: string;
    enableWhatsAppFallback: boolean;
    autoPromptLeadAfterMessages: number;
  };
  voiceName?: VoicePresetName;
  aiSystemInstructions: string;
  services: ServiceItem[];
}

export interface GroundingCitation {
  title: string;
  url: string;
}

export type LeadStatus = 'new' | 'contacted' | 'quoted' | 'archived';

export type LeadSource = 'widget' | 'full_page' | 'contact_form';

export interface LeadSubmissionInput {
  fullName: string;
  businessName: string;
  whatsappNumber: string;
  email: string;
  requiredService: string;
  businessWebsite?: string;
  mainGoal: string;
  consentGiven: boolean;
  source: LeadSource;
  languageDetected?: string;
}

export interface StoredLead extends LeadSubmissionInput {
  id: string;
  createdAt: string;
  status: LeadStatus;
  emailNotificationStatus: 'sent' | 'not_configured' | 'failed';
  emailNotificationNote: string;
}

export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatApiRequest {
  message: string;
  history: ChatTurnMessage[];
  languageMode: LanguageMode;
  useLiveSearch?: boolean;
  collectedLeadDraft?: Partial<LeadSubmissionInput>;
}

export interface ChatApiResponse {
  reply: string;
  detectedLanguage: 'en' | 'ml' | 'manglish';
  usedLiveSearch: boolean;
  searchUnavailableNote?: string;
  citations: GroundingCitation[];
  recommendedServices: string[];
  recommendedCtas: CtaActionId[];
  suggestLeadCapture: boolean;
}

export interface IntegrationHealth {
  geminiConfigured: boolean;
  resendConfigured: boolean;
  whatsappCloudConfigured: boolean;
  adminConfigured: boolean;
  adminClaimed: boolean;
}

export type VoiceState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'error';

export type VoicePresetName = 'Zephyr' | 'Puck' | 'Kore' | 'Charon' | 'Fenrir';

export interface VoiceLeadDraft {
  fullName?: string;
  businessName?: string;
  whatsappNumber?: string;
  email?: string;
  requiredService?: string;
  businessWebsite?: string;
  mainGoal?: string;
  userConfirmedConsent?: boolean;
}

export interface VoiceSessionTokenResponse {
  token: string;
  expiresAt: number;
  wsPath: string;
  voiceName: VoicePresetName;
}

