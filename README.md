# HarisVerse AI — Digital Marketing Assistant & Lead Platform

Full-stack AI-powered digital marketing assistant built for **HarisVerse** (**Muhammed Haris**, Individual Digital Marketer, Worldwide Online Services).

## Architecture

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 (Matte Black & Emerald Green UI)
- **Backend**: Express (`server.ts`) + `@google/genai` Interactions API (`gemini-4-hydrogen`) + Gemini Live API (`gemini-4-live`, `apiVersion: "v1beta"`) over WebSocket (`/api/live`)
- **Voice-to-Voice Audio**: 16kHz PCM microphone streaming, 24kHz gapless playback, live input/output transcripts, barge-in interruption, and voice lead capture
- **Live Grounding**: Google Search grounding (`google_search`) with `url_citation` source extraction
- **Lead Management**: Server-side repository (`server/store.ts`) + Resend email dispatch (`server/notifications.ts`) + WhatsApp click-to-chat pre-fill (`https://wa.me/919745217431`)
- **Admin Console**: `/admin` protected by server-side `scrypt` / `ADMIN_PASSCODE` + HMAC Bearer session token

## Environment Variables

Copy `.env.example` to `.env` (or configure secrets in your hosting platform):

- `GEMINI_API_KEY` — Required for HarisVerse AI text chat and Gemini Live real-time voice conversations.
- `APP_URL` — Public deployment URL used for WordPress embed snippets.
- `RESEND_API_KEY` — Optional Resend API key for automated lead email notifications.
- `RESEND_FROM_EMAIL` — Verified sender address in Resend (e.g. `HarisVerse AI <noreply@harisverse.com>`).
- `OWNER_NOTIFICATION_EMAIL` — Defaults to `muhammedharis6771@gmail.com`.
- `ADMIN_PASSCODE` — Optional env passcode for `/admin` (if unset, `/admin` renders a one-time first-run setup form).
- `WHATSAPP_CLOUD_API_TOKEN` & `WHATSAPP_PHONE_NUMBER_ID` — Optional WhatsApp Business Cloud API credentials.

## Local Development & Production Deployment

```bash
npm install
npm run dev      # Starts Express + Vite middleware + WS bridge on port 3000
npm run lint     # Type-checks TypeScript
npm run build    # Builds production frontend into dist/
npm start        # Runs production server (node server.ts) on port 3000
```

## WordPress / Elementor Integration (`https://harisverse.com`)

1. Visit `/wordpress-embed` in the running application to copy the ready-to-use `<script src=".../embed.js" defer></script>` snippet.
2. Paste it into your WordPress site footer via **WPCode** or **Elementor Pro Custom Code**.
3. For a dedicated full-page assistant on `harisverse.com/ai-assistant`, paste the Elementor HTML widget iframe snippet provided on `/wordpress-embed` (includes `allow="microphone; clipboard-write"` for voice mode).

## Feature Testing Checklist

1. **Real-Time Voice-to-Voice (`/ai-assistant` & Floating Widget)**: Click the Mic / "Talk Live (Voice Mode)" button, allow microphone permission, speak in English, Malayalam, or Manglish, verify live sound waves + transcripts + 24kHz voice reply, test speaking mid-reply to verify interruption, and test Mute, Stop Speaking, Replay, and Stop Mic & End controls.
2. **Voice Lead Collection & Grounding**: Ask about recent SEO/Instagram updates in Voice Mode to verify search citations, and provide lead details by voice to confirm read-back and consent before submission.
3. **Multilingual Text Chat**: Test prompts in English, Malayalam (`മലയാളം`), and Manglish, and verify manual language switching.
4. **11 Services Explorer**: Select each of the 11 services on `/` and verify explanations, FAQs, and contextual CTAs.
5. **Lead Collection & Validation**: Test invalid email/WhatsApp formats, optional website skipping, consent enforcement, and review screen in both the conversational chat flow and `#enquiry` form.
6. **Email & WhatsApp Fallback**: Submit an enquiry without `RESEND_API_KEY` set and verify the honest setup warning plus the pre-filled WhatsApp click-to-chat URL.
7. **Admin Console (`/admin`)**: Claim or sign in with your passcode, verify enquiries appear, update lead status, select a Gemini Live voice preset, edit a service/AI instruction, and confirm persistence.
