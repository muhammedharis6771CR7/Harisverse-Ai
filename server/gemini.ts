import { GoogleGenAI } from '@google/genai';
import type {
  ChatApiRequest,
  ChatApiResponse,
  CtaActionId,
  GroundingCitation,
  HarisVerseConfig,
} from '../src/shared/types.ts';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function detectUserLanguage(
  text: string,
  mode: ChatApiRequest['languageMode']
): 'en' | 'ml' | 'manglish' {
  if (mode === 'en' || mode === 'ml' || mode === 'manglish') {
    return mode;
  }
  if (/[\u0D00-\u0D7F]/.test(text)) {
    return 'ml';
  }
  const lower = text.toLowerCase();
  const manglishTokens = [
    'entha',
    'enthu',
    'njan',
    'ente',
    'njangal',
    'venam',
    'venda',
    'cheyyan',
    'cheyyam',
    'cheyyum',
    'engane',
    'ethra',
    'evide',
    'sugham',
    'adipoli',
    'sheri',
    'mone',
    'chettan',
    'bro',
    'machane',
    'kollam',
    'tharumo',
    'parayamo',
    'ariyaamo',
    'ariyamo',
    'undoo',
    'undo',
    'alle',
    'pinne',
    'athu',
    'ithu',
    'valare',
    'nalla',
    'kooduthal',
    'mathi',
    'kurachu',
    'ningal',
    'namukku',
    'businessinu',
    'websiteinu',
  ];
  const words = lower.split(/[^a-z]+/).filter(Boolean);
  const matches = words.filter((w) => manglishTokens.includes(w)).length;
  if (matches >= 1) {
    return 'manglish';
  }
  return 'en';
}

function shouldTriggerLiveSearch(message: string, explicitToggle?: boolean): boolean {
  if (explicitToggle === true) {
    return true;
  }
  if (explicitToggle === false) {
    return false;
  }
  const lower = message.toLowerCase();
  const currentKeywords = [
    'latest',
    'recent',
    'current',
    'today',
    'this year',
    '2025',
    '2026',
    '2027',
    'update',
    'updates',
    'algorithm change',
    'core update',
    'new feature',
    'trends',
    'trending',
    'ai tool',
    'ai tools',
    'instagram update',
    'meta ads update',
    'google ads update',
    'seo update',
    'search console update',
    'ga4 update',
  ];
  return currentKeywords.some((kw) => lower.includes(kw));
}

function analyzeRecommendations(
  userMessage: string,
  replyText: string,
  historyLength: number,
  config: HarisVerseConfig
): {
  recommendedServices: string[];
  recommendedCtas: CtaActionId[];
  suggestLeadCapture: boolean;
} {
  const combined = `${userMessage} ${replyText}`.toLowerCase();

  const serviceMatchers: Array<{ title: string; terms: string[] }> = [
    { title: 'Instagram Marketing', terms: ['instagram', 'reels', 'ig ', 'insta'] },
    { title: 'Social Media Marketing (SMM)', terms: ['social media', 'smm', 'linkedin', 'facebook page', 'content calendar'] },
    { title: 'Search Engine Optimization (SEO)', terms: ['seo', 'search engine', 'ranking', 'keyword', 'backlink', 'search console', 'organic traffic'] },
    { title: 'Google Ads', terms: ['google ads', 'ppc', 'search ads', 'display ads', 'adwords'] },
    { title: 'Meta Ads (Facebook & Instagram Ads)', terms: ['meta ads', 'facebook ads', 'instagram ads', 'retargeting', 'pixel'] },
    { title: 'Content Creation & Strategy', terms: ['content creation', 'copywriting', 'caption', 'creative strategy', 'script'] },
    { title: 'Website Development', terms: ['website', 'wordpress', 'landing page', 'ux/ui', 'web design', 'elementor'] },
    { title: 'Personal Branding', terms: ['personal brand', 'authority', 'positioning', 'founder brand'] },
    { title: 'YouTube Marketing', terms: ['youtube', 'thumbnail', 'channel', 'shorts', 'retention'] },
    { title: 'Email Marketing', terms: ['email marketing', 'newsletter', 'automation', 'drip', 'lead nurturing'] },
    { title: 'Other Digital Marketing Services', terms: ['ga4', 'analytics', 'tracking', 'ai tool', 'troubleshoot', 'audit'] },
  ];

  const validTitles = new Set(config.services.map((s) => s.title));
  const matchedServices = serviceMatchers
    .filter((m) => validTitles.has(m.title) && m.terms.some((t) => combined.includes(t)))
    .map((m) => m.title)
    .slice(0, 3);

  const intentSignals = [
    'price',
    'pricing',
    'cost',
    'quote',
    'quotation',
    'budget',
    'hire',
    'need ',
    'want ',
    'help me',
    'start',
    'consultation',
    'contact',
    'whatsapp',
    'enquiry',
    'venam',
    'ethra',
    'cheyyan',
    'വേണം',
    'വില',
  ];
  const hasCommercialIntent = intentSignals.some((sig) => userMessage.toLowerCase().includes(sig));

  let recommendedCtas: CtaActionId[] = [];
  if (combined.includes('whatsapp') || combined.includes('chat directly')) {
    recommendedCtas = ['whatsapp', 'quote'];
  } else if (
    combined.includes('price') ||
    combined.includes('pricing') ||
    combined.includes('quote') ||
    combined.includes('quotation') ||
    combined.includes('cost') ||
    combined.includes('ethra')
  ) {
    recommendedCtas = ['quote', 'whatsapp'];
  } else if (
    combined.includes('which') ||
    combined.includes('strategy') ||
    combined.includes('consult') ||
    combined.includes('not sure')
  ) {
    recommendedCtas = ['consultation', 'contact'];
  } else if (combined.includes('email')) {
    recommendedCtas = ['email', 'contact'];
  } else if (hasCommercialIntent || historyLength >= 4) {
    recommendedCtas = ['consultation', 'whatsapp'];
  } else {
    recommendedCtas = ['consultation'];
  }

  return {
    recommendedServices: matchedServices,
    recommendedCtas: recommendedCtas.slice(0, 2),
    suggestLeadCapture:
      hasCommercialIntent ||
      historyLength >= config.leadNotificationSettings.autoPromptLeadAfterMessages * 2,
  };
}

function buildSystemPrompt(
  config: HarisVerseConfig,
  detectedLang: 'en' | 'ml' | 'manglish',
  usedLiveSearch: boolean
): string {
  const serviceSummary = config.services
    .map((s) => `- ${s.number}. ${s.title}: ${s.shortDescription}`)
    .join('\n');

  const languageDirective =
    detectedLang === 'ml'
      ? 'Respond in clear, natural Malayalam (മലയാളം script). Keep essential digital marketing terms readable.'
      : detectedLang === 'manglish'
        ? 'Respond in friendly, clear Manglish (Malayalam written naturally in English letters), matching a helpful professional tone.'
        : 'Respond in clear, polished, professional English suitable for international businesses.';

  const searchDirective = usedLiveSearch
    ? 'Live Google Search grounding is ENABLED for this response. Prefer authoritative, up-to-date sources, distinguish confirmed facts from strategic recommendations, and do not fabricate dates or statistics.'
    : 'Provide practical, structured evergreen marketing education and strategy. If the user asks about a brand-new platform change that needs live verification, advise them they can toggle Live Google Search.';

  return `${config.aiSystemInstructions}

BUSINESS PROFILE:
- Brand: ${config.businessProfile.brandName}
- Assistant: ${config.businessProfile.assistantName}
- Owner: ${config.businessProfile.ownerName} (${config.businessProfile.businessIdentity})
- Website: ${config.businessProfile.website}
- Coverage: ${config.businessProfile.serviceCoverage}
- Contact: WhatsApp ${config.contactDetails.whatsappNumber} | Email ${config.contactDetails.email} | Instagram ${config.contactDetails.instagramHandle}

AVAILABLE SERVICES (11 Categories):
${serviceSummary}

CUSTOM QUOTATION POLICY:
- Never invent or state fixed prices or starting rates. Explain clearly that HarisVerse uses a custom quotation model tailored to business scope, goals, and channels, and invite the visitor to share their requirements for a custom quote or direct WhatsApp discussion.

LEAD QUALIFICATION:
- When a user wants a quote, consultation, or service help, guide them naturally without overwhelming them. Note they can use the built-in "Request Custom Quote / Enquiry" flow right inside this chat or talk directly on WhatsApp.

CURRENT TURN DIRECTIVES:
- Language: ${languageDirective}
- Grounding: ${searchDirective}
- Format: Use clean Markdown (concise headings, numbered steps, bullet points, bold emphasis) with practical examples when helpful. Never pretend to be human.`;
}

function extractCitations(steps: unknown): GroundingCitation[] {
  if (!Array.isArray(steps)) {
    return [];
  }
  const seen = new Set<string>();
  const citations: GroundingCitation[] = [];

  for (const step of steps as Array<Record<string, unknown>>) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (block?.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations as Array<Record<string, unknown>>) {
            if (ann?.type === 'url_citation' && typeof ann.url === 'string' && ann.url) {
              if (!seen.has(ann.url)) {
                seen.add(ann.url);
                citations.push({
                  url: ann.url,
                  title:
                    typeof ann.title === 'string' && ann.title.trim()
                      ? ann.title.trim()
                      : new URL(ann.url).hostname,
                });
              }
            }
          }
        }
      }
    }
  }
  return citations.slice(0, 6);
}

export async function generateAssistantReply(
  reqBody: ChatApiRequest,
  config: HarisVerseConfig
): Promise<ChatApiResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable HarisVerse AI responses.'
    );
  }

  const detectedLanguage = detectUserLanguage(reqBody.message, reqBody.languageMode);
  const wantSearch = shouldTriggerLiveSearch(reqBody.message, reqBody.useLiveSearch);

  const boundedHistory = Array.isArray(reqBody.history) ? reqBody.history.slice(-12) : [];
  const inputSteps = [
    ...boundedHistory.map((turn) => ({
      type: (turn.role === 'user' ? 'user_input' : 'model_output') as
        | 'user_input'
        | 'model_output',
      content: [{ type: 'text' as const, text: turn.content }],
    })),
    {
      type: 'user_input' as const,
      content: [{ type: 'text' as const, text: reqBody.message }],
    },
  ];

  const systemInstruction = buildSystemPrompt(config, detectedLanguage, wantSearch);

  let replyText = '';
  let citations: GroundingCitation[] = [];
  let usedLiveSearch = false;
  let searchUnavailableNote: string | undefined;

  if (wantSearch) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: inputSteps,
        system_instruction: systemInstruction,
        tools: [{ type: 'google_search' }],
        store: false,
      });
      replyText = interaction.output_text?.trim() || '';
      citations = extractCitations(interaction.steps);
      usedLiveSearch = true;
    } catch {
      searchUnavailableNote =
        'Live Google Search grounding was unavailable for this request, so this response relies on general marketing knowledge and recent details may not reflect the latest platform updates.';
    }
  }

  if (!replyText) {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: inputSteps,
      system_instruction: buildSystemPrompt(config, detectedLanguage, false),
      store: false,
    });
    replyText = interaction.output_text?.trim() || '';
  }

  if (!replyText) {
    throw new Error('No response text was returned by the AI model. Please try again.');
  }

  const analysis = analyzeRecommendations(
    reqBody.message,
    replyText,
    boundedHistory.length,
    config
  );

  return {
    reply: replyText,
    detectedLanguage,
    usedLiveSearch,
    searchUnavailableNote,
    citations,
    recommendedServices: analysis.recommendedServices,
    recommendedCtas: analysis.recommendedCtas,
    suggestLeadCapture: analysis.suggestLeadCapture,
  };
}

export async function runGroundedSearchQuery(query: string): Promise<{
  summary: string;
  citations: GroundingCitation[];
  searchAvailable: boolean;
}> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      summary: 'Search unavailable because GEMINI_API_KEY is not configured.',
      citations: [],
      searchAvailable: false,
    };
  }
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: `Search for current, factual digital marketing information on: ${query}. Provide a concise, accurate summary distinguishing confirmed facts from recommendations.`,
      tools: [{ type: 'google_search' }],
      store: false,
    });
    const summary = interaction.output_text?.trim() || 'No grounded summary returned.';
    const citations = extractCitations(interaction.steps);
    return { summary, citations, searchAvailable: true };
  } catch {
    return {
      summary:
        'Live Google Search grounding is temporarily unavailable. Respond using general marketing principles and honestly note that recent updates should be verified independently.',
      citations: [],
      searchAvailable: false,
    };
  }
}

