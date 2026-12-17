import 'dotenv/config';
import crypto from 'node:crypto';
import type http from 'node:http';
import {
  GoogleGenAI,
  Modality,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';
import { WebSocketServer, type WebSocket } from 'ws';
import type {
  HarisVerseConfig,
  LanguageMode,
  StoredLead,
  VoiceLeadDraft,
  VoicePresetName,
} from '../src/shared/types.ts';
import { runGroundedSearchQuery } from './gemini.ts';
import {
  dispatchOptionalWhatsAppCloudAlert,
  sendLeadEmailNotification,
} from './notifications.ts';
import { createLead, getConfig, verifyVoiceSessionToken } from './store.ts';
import { sanitizeText, validateLeadPayload } from './validation.ts';

// Dedicated module-scope Live API client configured for v1beta BidiGenerateContent
export const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const searchMarketingUpdatesTool: FunctionDeclaration = {
  name: 'search_marketing_updates',
  description:
    'Look up current Google Search information for recent SEO updates, Instagram/Meta Ads changes, Google Ads updates, AI marketing tools, or current industry trends.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'Clear search query for current digital marketing information.',
      },
    },
    required: ['query'],
  },
};

const updateVoiceLeadDraftTool: FunctionDeclaration = {
  name: 'update_voice_lead_draft',
  description:
    'Record or update customer enquiry details captured during the voice conversation so the customer can see them live on screen before confirming.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      fullName: { type: Type.STRING, description: 'Customer full name' },
      businessName: { type: Type.STRING, description: 'Business or brand name' },
      whatsappNumber: {
        type: Type.STRING,
        description: 'WhatsApp number including country code starting with +',
      },
      email: { type: Type.STRING, description: 'Customer email address' },
      requiredService: {
        type: Type.STRING,
        description: 'Required HarisVerse digital marketing service',
      },
      businessWebsite: {
        type: Type.STRING,
        description: 'Optional business website URL if provided',
      },
      mainGoal: {
        type: Type.STRING,
        description: 'Customer main marketing goal or challenge',
      },
      userConfirmedConsent: {
        type: Type.BOOLEAN,
        description:
          'Set to true ONLY after reading back the details and the customer explicitly says yes / confirms consent to send to Muhammed Haris.',
      },
    },
  },
};

const submitConfirmedLeadTool: FunctionDeclaration = {
  name: 'submit_confirmed_lead',
  description:
    'Submit the customer enquiry to Muhammed Haris ONLY after all required fields are collected, read back aloud, and the customer explicitly confirms consent.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      consentConfirmed: {
        type: Type.BOOLEAN,
        description: 'Must be true only after explicit spoken confirmation from the user.',
      },
    },
    required: ['consentConfirmed'],
  },
};

function buildVoiceSystemInstruction(
  config: HarisVerseConfig,
  languageMode: LanguageMode
): string {
  const servicesList = config.services
    .map((s) => `${s.number}. ${s.title}: ${s.shortDescription}`)
    .join('\n');

  const langGuidance =
    languageMode === 'ml'
      ? 'The user manually selected Malayalam. Speak naturally in clear Kerala Malayalam.'
      : languageMode === 'manglish'
        ? 'The user manually selected Manglish. Speak naturally using conversational Malayalam mixed with clear English marketing terms as commonly spoken in Kerala.'
        : languageMode === 'en'
          ? 'The user manually selected English. Speak naturally in clear, friendly, professional English.'
          : 'Automatically detect the language the user is speaking—English, Malayalam (including Kerala accents), or Manglish (Malayalam + English code-switching)—and reply in the exact same language and tone without translating unnecessarily.';

  return `${config.aiSystemInstructions}

VOICE-TO-VOICE CONVERSATION STYLE:
- You are speaking aloud in real time as HarisVerse AI, the digital growth voice assistant for ${config.businessProfile.ownerName} (${config.businessProfile.brandName}).
- Sound warm, confident, friendly, natural, and conversational—never robotic, rushed, or overly formal.
- Keep ordinary spoken replies concise (2 to 4 clear sentences) so conversation feels effortless. When the user asks a detailed Digital Marketing question, explain step-by-step clearly without rambling.
- Never speak markdown symbols like asterisks, hashtags, or bullet punctuation aloud.
- Speak important Call-To-Action suggestions naturally when helpful (for example: "Would you like to book a free consultation, request a custom quote, or chat directly with Muhammed Haris on WhatsApp?").

MULTILINGUAL SPEECH DIRECTIVE:
- ${langGuidance}

ALL 11 HARISVERSE SERVICES:
${servicesList}

GROUNDING & HONESTY:
- If the user asks about recent Google SEO updates, Instagram/Meta Ads changes, Google Ads updates, or current AI marketing tools, call search_marketing_updates first so your spoken answer reflects verified live sources.
- Never invent prices, guarantees, client results, or achievements. Use the custom quotation model.

VOICE-BASED LEAD GENERATION:
- If the customer wants a custom quote, consultation, or service help, collect these details conversationally one or two at a time:
  1. Full Name
  2. Business or Company Name
  3. WhatsApp Number (with country code)
  4. Email Address
  5. Required Digital Marketing Service
  6. Business Website (explicitly note this is optional)
  7. Main Goal
- Call update_voice_lead_draft whenever you learn or update any of those fields.
- Once collected, read back a brief summary of the details and ask for explicit permission/consent to send them to Muhammed Haris.
- ONLY after the user explicitly confirms consent, call submit_confirmed_lead(consentConfirmed: true).`;
}

function safeSend(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function buildWhatsAppUrl(lead: StoredLead, base: string): string {
  const lines = [
    'Hello Muhammed Haris, I submitted an enquiry via HarisVerse AI Voice:',
    `Name: ${lead.fullName}`,
    `Business: ${lead.businessName}`,
    `WhatsApp: ${lead.whatsappNumber}`,
    `Email: ${lead.email}`,
    `Service: ${lead.requiredService}`,
    lead.businessWebsite ? `Website: ${lead.businessWebsite}` : null,
    `Goal: ${lead.mainGoal}`,
  ].filter(Boolean);
  return `${base}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function attachLiveVoiceWebSocket(httpServer: http.Server): void {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const reqUrl = new URL(request.url || '/', 'http://localhost');
      if (reqUrl.pathname !== '/api/live') {
        return;
      }

      const token = reqUrl.searchParams.get('token') || '';
      if (!verifyVoiceSessionToken(token)) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs, request) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      safeSend(clientWs, {
        type: 'error',
        message: 'GEMINI_API_KEY is not configured on the server.',
      });
      clientWs.close(1008, 'GEMINI_API_KEY missing');
      return;
    }

    const reqUrl = new URL(request.url || '/', 'http://localhost');
    const langParam = reqUrl.searchParams.get('lang');
    const languageMode: LanguageMode =
      langParam === 'en' || langParam === 'ml' || langParam === 'manglish'
        ? langParam
        : 'auto';

    const config = getConfig();
    const voiceName: VoicePresetName = config.voiceName || 'Zephyr';
    let sessionLeadDraft: VoiceLeadDraft = {};
    let isClosed = false;

    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

    try {
      liveSession = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildVoiceSystemInstruction(config, languageMode),
          tools: [
            {
              functionDeclarations: [
                searchMarketingUpdatesTool,
                updateVoiceLeadDraftTool,
                submitConfirmedLeadTool,
              ],
            },
          ],
        },
        callbacks: {
          onmessage: async (message: LiveServerMessage) => {
            if (isClosed) return;
            if (message.setupComplete) {
              safeSend(clientWs, { type: 'ready', voiceName });
            }
            const content = message.serverContent;

            if (content?.inputTranscription?.text) {
              safeSend(clientWs, {
                type: 'input_transcript',
                text: content.inputTranscription.text,
              });
            }

            if (content?.outputTranscription?.text) {
              safeSend(clientWs, {
                type: 'output_transcript',
                text: content.outputTranscription.text,
              });
            }

            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend(clientWs, {
                  type: 'audio',
                  data: part.inlineData.data,
                });
              }
            }

            if (content?.interrupted) {
              safeSend(clientWs, { type: 'interrupted' });
            }

            if (content?.turnComplete) {
              safeSend(clientWs, { type: 'turn_complete' });
            }

            if (message.toolCall?.functionCalls?.length && liveSession) {
              const responses = await Promise.all(
                message.toolCall.functionCalls.map(async (call) => {
                  const args = (call.args || {}) as Record<string, unknown>;

                  if (call.name === 'search_marketing_updates') {
                    const query = sanitizeText(args.query, 300);
                    safeSend(clientWs, { type: 'searching', query });
                    const searchResult = await runGroundedSearchQuery(query);
                    if (searchResult.citations.length > 0) {
                      safeSend(clientWs, {
                        type: 'citations',
                        citations: searchResult.citations,
                      });
                    }
                    return {
                      id: call.id,
                      name: call.name,
                      response: {
                        searchAvailable: searchResult.searchAvailable,
                        summary: searchResult.summary,
                        sources: searchResult.citations,
                      },
                    };
                  }

                  if (call.name === 'update_voice_lead_draft') {
                    sessionLeadDraft = {
                      ...sessionLeadDraft,
                      ...(typeof args.fullName === 'string' && args.fullName.trim()
                        ? { fullName: sanitizeText(args.fullName, 120) }
                        : {}),
                      ...(typeof args.businessName === 'string' && args.businessName.trim()
                        ? { businessName: sanitizeText(args.businessName, 160) }
                        : {}),
                      ...(typeof args.whatsappNumber === 'string' && args.whatsappNumber.trim()
                        ? { whatsappNumber: sanitizeText(args.whatsappNumber, 32) }
                        : {}),
                      ...(typeof args.email === 'string' && args.email.trim()
                        ? { email: sanitizeText(args.email, 254) }
                        : {}),
                      ...(typeof args.requiredService === 'string' && args.requiredService.trim()
                        ? { requiredService: sanitizeText(args.requiredService, 140) }
                        : {}),
                      ...(typeof args.businessWebsite === 'string'
                        ? { businessWebsite: sanitizeText(args.businessWebsite, 300) }
                        : {}),
                      ...(typeof args.mainGoal === 'string' && args.mainGoal.trim()
                        ? { mainGoal: sanitizeText(args.mainGoal, 1500) }
                        : {}),
                      ...(typeof args.userConfirmedConsent === 'boolean'
                        ? { userConfirmedConsent: args.userConfirmedConsent }
                        : {}),
                    };
                    safeSend(clientWs, { type: 'lead_draft', draft: sessionLeadDraft });
                    return {
                      id: call.id,
                      name: call.name,
                      response: { ok: true, draft: sessionLeadDraft },
                    };
                  }

                  if (call.name === 'submit_confirmed_lead') {
                    const consentConfirmed = args.consentConfirmed === true;
                    if (!consentConfirmed) {
                      return {
                        id: call.id,
                        name: call.name,
                        response: {
                          ok: false,
                          error:
                            'Consent has not been confirmed yet. Read back the details and ask the customer to confirm before submitting.',
                        },
                      };
                    }

                    const validation = validateLeadPayload({
                      ...sessionLeadDraft,
                      consentGiven: true,
                      source: 'full_page',
                      languageDetected: languageMode,
                    });

                    if (!validation.ok || !validation.data) {
                      return {
                        id: call.id,
                        name: call.name,
                        response: {
                          ok: false,
                          validationErrors: validation.errors,
                        },
                      };
                    }

                    const latestConfig = getConfig();
                    const draftLead: StoredLead = {
                      ...validation.data,
                      id: `lead_${crypto.randomUUID().slice(0, 8)}`,
                      createdAt: new Date().toISOString(),
                      status: 'new',
                      emailNotificationStatus: 'not_configured',
                      emailNotificationNote: '',
                    };

                    const emailResult = await sendLeadEmailNotification(draftLead, latestConfig);
                    await dispatchOptionalWhatsAppCloudAlert(draftLead);

                    const saved = createLead({
                      ...draftLead,
                      emailNotificationStatus: emailResult.status,
                      emailNotificationNote: emailResult.note,
                    });

                    const whatsappPrefillUrl = buildWhatsAppUrl(
                      saved,
                      latestConfig.contactDetails.whatsappLinkBase
                    );

                    safeSend(clientWs, {
                      type: 'lead_submitted',
                      outcome: {
                        leadId: saved.id,
                        createdAt: saved.createdAt,
                        emailNotificationStatus: saved.emailNotificationStatus,
                        emailNotificationNote: saved.emailNotificationNote,
                        whatsappPrefillUrl,
                        submittedData: validation.data,
                      },
                    });

                    sessionLeadDraft = {};

                    return {
                      id: call.id,
                      name: call.name,
                      response: {
                        ok: true,
                        leadId: saved.id,
                        emailNotificationStatus: saved.emailNotificationStatus,
                        emailNotificationNote: saved.emailNotificationNote,
                        whatsappLinkAvailableOnScreen: true,
                      },
                    };
                  }

                  return {
                    id: call.id,
                    name: call.name,
                    response: { error: `Unknown function: ${call.name}` },
                  };
                })
              );

              if (!isClosed) {
                liveSession.sendToolResponse({ functionResponses: responses });
              }
            }
          },
          onerror: (err) => {
            safeSend(clientWs, {
              type: 'error',
              message:
                err instanceof Error
                  ? err.message
                  : 'Gemini Live connection encountered an error.',
            });
          },
          onclose: (event) => {
            if (!isClosed) {
              safeSend(clientWs, {
                type: 'session_closed',
                reason: event?.reason || 'Voice session ended.',
              });
            }
          },
        },
      });
    } catch (err) {
      safeSend(clientWs, {
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to establish Gemini Live voice session.',
      });
      clientWs.close(1011, 'Live connection failed');
      return;
    }

    clientWs.on('message', (raw) => {
      if (isClosed || !liveSession) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
          languageMode?: LanguageMode;
          draft?: VoiceLeadDraft;
        };

        if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
          liveSession.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: sanitizeText(msg.text, 1500) }] }],
            turnComplete: true,
          });
        } else if (msg.type === 'language_update' && msg.languageMode) {
          const nextConfig = getConfig();
          liveSession.sendContextUpdate({
            systemInstruction: buildVoiceSystemInstruction(nextConfig, msg.languageMode),
          });
        } else if (msg.type === 'sync_draft' && msg.draft) {
          sessionLeadDraft = { ...sessionLeadDraft, ...msg.draft };
        } else if (msg.type === 'end') {
          isClosed = true;
          liveSession.close();
          clientWs.close(1000, 'Ended by user');
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    clientWs.on('close', () => {
      isClosed = true;
      try {
        liveSession?.close();
      } catch {
        // Ignore already-closed session
      }
    });
  });
}
