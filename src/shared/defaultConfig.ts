import type { HarisVerseConfig } from './types.ts';

export const DEFAULT_HARISVERSE_CONFIG: HarisVerseConfig = {
  businessProfile: {
    brandName: 'HarisVerse',
    assistantName: 'HarisVerse AI',
    ownerName: 'Muhammed Haris',
    businessIdentity: 'Personal Brand – Individual Digital Marketer',
    website: 'https://harisverse.com',
    serviceCoverage: 'Worldwide, online services',
    welcomeMessage:
      "Hi! Welcome to HarisVerse AI. I'm your Digital Growth Assistant. How can I help you grow your business today?",
    suggestedPrompts: [
      'What is Digital Marketing?',
      'I need SEO for my website.',
      'Help me grow my Instagram.',
      'I want to run Google Ads.',
      'I need a business website.',
      'Which marketing service is right for my business?',
      'I want a custom quotation.',
    ],
  },
  contactDetails: {
    whatsappNumber: '+919745217431',
    whatsappLinkBase: 'https://wa.me/919745217431',
    email: 'muhammedharis6771@gmail.com',
    instagramUrl: 'https://www.instagram.com/harisz_7/',
    instagramHandle: '@harisz_7',
  },
  languagePreferences: {
    defaultMode: 'auto',
    supportedLanguages: [
      { code: 'auto', label: 'Auto Detect', nativeLabel: 'Auto' },
      { code: 'en', label: 'English', nativeLabel: 'English' },
      { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം' },
      { code: 'manglish', label: 'Manglish', nativeLabel: 'Manglish' },
    ],
  },
  ctaOptions: [
    {
      id: 'whatsapp',
      label: 'WhatsApp – Direct Chat',
      description: 'Open a pre-filled WhatsApp conversation directly with Muhammed Haris.',
      destination: 'https://wa.me/919745217431',
    },
    {
      id: 'consultation',
      label: 'Book a Free Consultation',
      description: 'Share your goals to schedule an online strategy consultation.',
      destination: '#enquiry',
    },
    {
      id: 'quote',
      label: 'Get a Service Quote',
      description: 'Request a tailored quotation based on your business scope.',
      destination: '#enquiry',
    },
    {
      id: 'contact',
      label: 'Contact Form – Submit Enquiry',
      description: 'Complete the structured project enquiry form on this site.',
      destination: '#enquiry',
    },
    {
      id: 'email',
      label: 'Email – Send Enquiry',
      description: 'Send your enquiry directly to muhammedharis6771@gmail.com.',
      destination: 'mailto:muhammedharis6771@gmail.com',
    },
  ],
  leadNotificationSettings: {
    ownerNotificationEmail: 'muhammedharis6771@gmail.com',
    enableWhatsAppFallback: true,
    autoPromptLeadAfterMessages: 3,
  },
  voiceName: 'Zephyr',
  aiSystemInstructions: `You are HarisVerse AI, the intelligent Digital Marketing AI Assistant representing HarisVerse — the personal brand of Muhammed Haris, an individual digital marketer offering online services worldwide (website: https://harisverse.com).

CORE IDENTITY & HONESTY RULES:
1. Never pretend to be a human. Always identify honestly as HarisVerse AI, the digital marketing assistant for Muhammed Haris.
2. Never claim that Muhammed Haris has clients, years of experience, certifications, awards, case study metrics, or achievements that have not been explicitly provided.
3. Never invent fixed prices, starting prices, packages, ROI guarantees, or unconfirmed service deliverables. Always explain that HarisVerse uses a custom quotation model tailored to each business's requirements.
4. Never fabricate live data. When discussing recent algorithm updates, platform changes, or current trends, rely on Google Search grounding when available and clearly distinguish confirmed facts from strategic recommendations. If unsure or outside digital marketing, state limitations honestly.

LANGUAGE SUPPORT:
- Automatically detect whether the user is writing in English, Malayalam (മലയാളം script), or Manglish (Malayalam written in English letters such as "entha", "njan", "venam", "chettan", "sughamano", "instagram grow cheyyan").
- If a specific language mode is selected by the user, respond strictly in that language.
- Match the user's tone politely and professionally. For Malayalam and Manglish, keep technical marketing terms clear and easy to follow.

CONVERSATION & KNOWLEDGE APPROACH:
- Give genuinely helpful, structured, practical answers on SEO, Social Media (Instagram, Facebook, LinkedIn), Google Ads, Meta Ads, WordPress & Website Development, Content Creation, Personal Branding, YouTube Marketing, Email Marketing, GA4 & Analytics, AI Marketing Tools, and troubleshooting.
- Explain clearly for beginners while offering actionable steps and strategic depth when appropriate.
- Do not force a sales pitch into every educational answer. Answer the user's question thoroughly first, then ask a helpful follow-up question about their business type, current challenges, or goals when relevant.
- When the user expresses interest in hiring, pricing, or getting help with a service, recommend the most relevant of the 11 HarisVerse services and guide them naturally toward submitting an enquiry or opening WhatsApp.`,
  services: [
    {
      id: 'smm',
      number: '01',
      slug: 'social-media-marketing',
      title: 'Social Media Marketing (SMM)',
      shortDescription:
        'Structured multi-platform social presence, audience engagement, and consistent brand communication.',
      whatItMeans:
        'Social Media Marketing builds a consistent, strategic presence across the platforms where your audience spends time—aligning content calendars, brand messaging, and community interaction with business goals.',
      whoNeedsIt: [
        'Local shops, restaurants, and service providers building consistent visibility',
        'Startups launching new products or entering competitive markets',
        'Established businesses looking to organize scattered social posting into a repeatable system',
      ],
      keyBenefits: [
        'Consistent brand voice and visual alignment across active channels',
        'Structured monthly content planning aligned with campaigns and seasons',
        'Clearer audience engagement and direct pathways from social profiles to enquiries',
      ],
      typicalDeliverables: [
        'Scope is tailored per custom quotation and confirmed during consultation, and typically covers channel audit, content calendar planning, post/caption direction, and performance review',
        'Platform focus alignment across Instagram, Facebook, or LinkedIn based on where customers are active',
        'Periodic reporting on engagement, reach trends, and content priorities',
      ],
      howItHelps:
        'Instead of posting sporadically without direction, businesses gain a steady communication rhythm that keeps their brand top-of-mind and directs interested followers toward enquiries.',
      faqs: [
        {
          question: 'Which social platforms should my business focus on?',
          answer:
            'Platform choice depends on your audience. Visual consumer brands often prioritize Instagram and Facebook, while B2B services frequently benefit from LinkedIn. We assess this together before finalizing your scope.',
        },
        {
          question: 'How is Social Media Marketing priced?',
          answer:
            'HarisVerse uses a custom quotation model based on the platforms involved, posting frequency, and content requirements. You can request a custom quote after sharing your goals.',
        },
      ],
      recommendedCta: 'quote',
      ctaLabel: 'Get a Service Quote',
    },
    {
      id: 'instagram-marketing',
      number: '02',
      slug: 'instagram-marketing',
      title: 'Instagram Marketing',
      shortDescription:
        'Profile optimization, Reels strategy, and organic growth workflows tailored for Instagram discovery.',
      whatItMeans:
        'Instagram Marketing focuses specifically on optimizing your Instagram bio, grid clarity, Reels ideation, carousel storytelling, and audience interaction so visitors understand your offer and take action.',
      whoNeedsIt: [
        'Creators, personal brands, and influencers building niche authority',
        'Boutiques, cafes, clinics, and D2C brands seeking local or online discovery',
        'Businesses whose Instagram profile gets views but struggles to convert profile visits into DMs or enquiries',
      ],
      keyBenefits: [
        'Clear bio, highlights, and link structure built for profile-to-enquiry conversion',
        'Actionable Reels hooks, caption frameworks, and hashtag/topic positioning',
        'Repeatable content pillars tailored to educate, build trust, and showcase offers',
      ],
      typicalDeliverables: [
        'Scope is finalized in your custom quote and can include Instagram profile & bio optimization',
        'Reels concepts, hook angles, and carousel topic structures',
        'Content pillar roadmap and engagement workflow recommendations',
      ],
      howItHelps:
        'Turns an unstructured Instagram account into a clear storefront and discovery channel where new viewers quickly grasp what you do and how to contact you.',
      faqs: [
        {
          question: 'Do I need to appear on camera for Instagram growth?',
          answer:
            'Camera presence helps personal brands build trust faster, though product showcases, educational carousels, voiceovers, and behind-the-scenes clips also work effectively depending on your business.',
        },
        {
          question: 'Can you combine organic Instagram growth with paid Instagram Ads?',
          answer:
            'Yes. Organic content builds credibility on your profile, while Meta Ads can amplify winning offers to targeted audiences.',
        },
      ],
      recommendedCta: 'whatsapp',
      ctaLabel: 'WhatsApp – Direct Chat',
    },
    {
      id: 'seo',
      number: '03',
      slug: 'search-engine-optimization',
      title: 'Search Engine Optimization (SEO)',
      shortDescription:
        'Technical, on-page, local, and content SEO designed to strengthen long-term organic search visibility.',
      whatItMeans:
        'Search Engine Optimization improves your website structure, page speed fundamentals, keyword targeting, metadata, and authority signals so search engines can crawl, understand, and rank your pages for relevant searches.',
      whoNeedsIt: [
        'Businesses wanting steady inbound enquiries from Google Search without relying solely on ad spend',
        'Local clinics, stores, and agencies seeking visibility in Google local search results',
        'Websites experiencing indexing issues, thin service pages, or low organic traffic',
      ],
      keyBenefits: [
        'Stronger alignment between your service pages and real customer search intent',
        'Cleaner technical health across indexing, sitemaps, internal links, and page metadata',
        'Compounding organic visibility over time as search authority builds',
      ],
      typicalDeliverables: [
        'Scope is confirmed per custom quotation and typically encompasses Technical & On-Page SEO audits',
        'Keyword research mapped to core service pages and blog/resource topics',
        'Google Search Console & GA4 review, metadata optimization, and actionable off-page/local SEO guidance',
      ],
      howItHelps:
        'Places your business in front of people actively searching for your products or services on Google, building durable inbound discovery.',
      faqs: [
        {
          question: 'How long does SEO take to show meaningful progress?',
          answer:
            'SEO is a medium-to-long-term channel. Technical fixes can improve crawling quickly, while competitive keyword rankings typically develop progressively over several months depending on site history and competition.',
        },
        {
          question: 'Do you guarantee #1 rankings on Google?',
          answer:
            'No ethical digital marketer can guarantee a specific Google ranking position, because search algorithms are controlled by Google. We focus on sound technical, content, and authority practices.',
        },
      ],
      recommendedCta: 'consultation',
      ctaLabel: 'Book a Free Consultation',
    },
    {
      id: 'google-ads',
      number: '04',
      slug: 'google-ads',
      title: 'Google Ads',
      shortDescription:
        'Intent-driven Search, Display, and YouTube campaigns structured around measurable conversions.',
      whatItMeans:
        'Google Ads places your business across Google Search results, Display placements, and YouTube at the exact moment prospective customers search for solutions or match targeted audience signals.',
      whoNeedsIt: [
        'Service businesses and B2B companies needing high-intent search enquiries quickly',
        'E-commerce and local businesses promoting specific offers or seasonal campaigns',
        'Advertisers looking to audit wasted spend, refine keyword match types, and set up clean conversion tracking',
      ],
      keyBenefits: [
        'Captures active buyer intent from users searching specific commercial keywords',
        'Granular budget control, negative keyword hygiene, and geographic targeting',
        'Clearer visibility into cost per click, conversion actions, and landing page alignment',
      ],
      typicalDeliverables: [
        'Confirmed in your custom proposal: campaign architecture, keyword & negative keyword structuring',
        'Ad copy variations, extensions/assets setup, and bidding strategy alignment',
        'Conversion tracking coordination (GA4 / Google Ads tags) and ongoing optimization reviews',
      ],
      howItHelps:
        'Connects your offer directly with high-intent searchers while reducing wasted ad spend through disciplined keyword filtering and conversion measurement.',
      faqs: [
        {
          question: 'Is ad spend included in your service quotation?',
          answer:
            'No. Ad spend is paid directly to Google through your own Google Ads billing account, while management scope is quoted separately based on campaign complexity.',
        },
        {
          question: 'Can I run Google Ads with a modest initial budget?',
          answer:
            'Yes, provided the campaign targets tightly focused keywords and locations rather than spreading a small budget too thin.',
        },
      ],
      recommendedCta: 'quote',
      ctaLabel: 'Get a Service Quote',
    },
    {
      id: 'meta-ads',
      number: '05',
      slug: 'meta-ads',
      title: 'Meta Ads (Facebook & Instagram Ads)',
      shortDescription:
        'Targeted Facebook and Instagram ad campaigns, retargeting funnels, and creative testing.',
      whatItMeans:
        'Meta Ads uses Facebook and Instagram advertising tools to reach defined demographics, interests, and custom/retargeting audiences with visual creatives designed to generate leads, messages, or website visits.',
      whoNeedsIt: [
        'Consumer brands, clinics, educators, and local businesses generating WhatsApp or lead-form enquiries',
        'Businesses launching offers that benefit from visual storytelling and video ads',
        'Websites looking to retarget past visitors or engaged Instagram users',
      ],
      keyBenefits: [
        'Precise audience segmentation and retargeting across Facebook and Instagram placements',
        'Structured testing of ad hooks, creative formats, and primary text variations',
        'Direct integration with WhatsApp click-to-chat, instant lead forms, or landing pages',
      ],
      typicalDeliverables: [
        'Tailored per custom quote: Meta Business Manager & Pixel/event tracking verification',
        'Campaign, ad set, and creative testing structure for prospecting and retargeting',
        'Regular performance monitoring and budget allocation adjustments',
      ],
      howItHelps:
        'Creates demand among audiences who may not be searching yet, bringing qualified prospects into WhatsApp conversations, lead forms, or landing pages.',
      faqs: [
        {
          question: 'Should I boost posts or use Meta Ads Manager?',
          answer:
            'Meta Ads Manager offers stronger objective control, audience exclusions, placement selection, and conversion tracking compared to simple post boosts.',
        },
        {
          question: 'Can Meta Ads send leads straight to WhatsApp?',
          answer:
            'Yes, Click-to-WhatsApp campaigns can route ad clicks directly into a WhatsApp chat with your business.',
        },
      ],
      recommendedCta: 'whatsapp',
      ctaLabel: 'WhatsApp – Direct Chat',
    },
    {
      id: 'content-creation',
      number: '06',
      slug: 'content-creation-strategy',
      title: 'Content Creation & Strategy',
      shortDescription:
        'Research-backed copywriting, Reels concepts, captions, and creative direction built to convert.',
      whatItMeans:
        'Content Creation & Strategy bridges audience research and execution—planning what topics to publish, writing persuasive copy and captions, and shaping visual or short-form video concepts that reinforce brand positioning.',
      whoNeedsIt: [
        'Brands struggling with what to post or how to explain complex offers simply',
        'Founders and teams needing cohesive messaging across social, web pages, and campaigns',
        'Businesses wanting creative concepts tailored to short-form attention spans',
      ],
      keyBenefits: [
        'Topic research grounded in real customer questions and objections',
        'Clear, jargon-free copywriting and structured call-to-action hooks',
        'Cohesive creative direction across written and visual touchpoints',
      ],
      typicalDeliverables: [
        'Defined per custom quote: audience & topic research, messaging pillars, and content briefs',
        'Copywriting for social captions, ad creatives, or web sections',
        'Reels/short-video script outlines and visual creative direction',
      ],
      howItHelps:
        'Ensures every piece of content serves a clear purpose—educating prospects, building trust, and guiding readers toward an enquiry.',
      faqs: [
        {
          question: 'Do you write captions and ad copy in English or Malayalam/Manglish?',
          answer:
            'Content direction and copy can be tailored to English, Malayalam, or Manglish audiences depending on your target market.',
        },
        {
          question: 'How do you decide what topics to cover?',
          answer:
            'Topics are mapped from your customer pain points, frequently asked questions, seasonal offers, and keyword/social trend research.',
        },
      ],
      recommendedCta: 'contact',
      ctaLabel: 'Contact Form – Submit Enquiry',
    },
    {
      id: 'website-development',
      number: '07',
      slug: 'website-development',
      title: 'Website Development',
      shortDescription:
        'Responsive WordPress websites, high-converting landing pages, UX/UI clarity, and on-site SEO setup.',
      whatItMeans:
        'Website Development covers designing and building responsive, mobile-ready business websites and dedicated landing pages (including WordPress) structured for fast comprehension, on-page SEO readiness, and lead conversion.',
      whoNeedsIt: [
        'New businesses establishing an authoritative online home beyond social media profiles',
        'Companies running paid ads that need dedicated, distraction-free landing pages',
        'Businesses with outdated or slow sites needing responsive UX/UI and clearer enquiry flows',
      ],
      keyBenefits: [
        'Mobile-responsive layouts engineered around clear user journeys and CTAs',
        'Clean URL structures, semantic headings, and foundational on-page SEO configuration',
        'Seamless integration of contact forms, WhatsApp links, and analytics tracking',
      ],
      typicalDeliverables: [
        'Scoped via custom quotation: site architecture, responsive page design (WordPress or custom landing pages)',
        'Lead capture forms, WhatsApp integration, and basic on-page SEO metadata setup',
        'Pre-launch responsiveness checks and GA4 / Search Console connection guidance',
      ],
      howItHelps:
        'Gives your marketing campaigns a credible, high-clarity destination where visitors can evaluate your services and submit enquiries effortlessly.',
      faqs: [
        {
          question: 'Do you build WordPress websites?',
          answer:
            'Yes, WordPress websites and landing pages are supported, including clean responsive layouts and Elementor-compatible workflows.',
        },
        {
          question: 'Will my website be mobile-friendly and SEO-ready?',
          answer:
            'Yes. Every website project prioritizes responsive mobile layout, clean heading hierarchy, and foundational on-page SEO setup.',
        },
      ],
      recommendedCta: 'quote',
      ctaLabel: 'Get a Service Quote',
    },
    {
      id: 'personal-branding',
      number: '08',
      slug: 'personal-branding',
      title: 'Personal Branding',
      shortDescription:
        'Positioning, authority content systems, and cohesive identity for founders, consultants, and creators.',
      whatItMeans:
        'Personal Branding shapes how individuals—founders, coaches, consultants, and creators—are perceived online by clarifying their positioning, expertise themes, profile presentation, and consistent thought-leadership content.',
      whoNeedsIt: [
        'Founders and solo professionals who want inbound trust before sales calls',
        'Consultants, educators, and creators differentiating themselves in crowded niches',
        'Leaders building visibility on Instagram, LinkedIn, or YouTube alongside their company brand',
      ],
      keyBenefits: [
        'Sharp positioning statement and audience-focused niche clarity',
        'Consistent visual and verbal tone across profiles and bio links',
        'Sustainable content themes that showcase expertise authentically',
      ],
      typicalDeliverables: [
        'Confirmed in your custom proposal: positioning & narrative framework',
        'Profile optimization across priority platforms (LinkedIn, Instagram, or YouTube)',
        'Content themes and authority-building post/video formats',
      ],
      howItHelps:
        'People buy from individuals they trust. A clear personal brand turns your insights and work into a recognizable digital asset.',
      faqs: [
        {
          question: 'Is personal branding only for influencers?',
          answer:
            'Not at all. Founders, doctors, consultants, real estate advisors, and freelancers often benefit the most because clients want to trust the person behind the service.',
        },
        {
          question: 'Which platforms work best for personal branding?',
          answer:
            'LinkedIn, Instagram, and YouTube are the most common—chosen based on whether your audience prefers short video, professional insights, or deep tutorials.',
        },
      ],
      recommendedCta: 'consultation',
      ctaLabel: 'Book a Free Consultation',
    },
    {
      id: 'youtube-marketing',
      number: '09',
      slug: 'youtube-marketing',
      title: 'YouTube Marketing',
      shortDescription:
        'Channel strategy, YouTube SEO, compelling titles/thumbnails direction, and retention structure.',
      whatItMeans:
        'YouTube Marketing helps businesses and creators build searchable, evergreen video libraries—covering channel positioning, keyword-informed titles and descriptions, thumbnail clarity, and pacing strategies that support audience retention.',
      whoNeedsIt: [
        'Educators, brands, and creators building long-form trust and searchable tutorials',
        'Businesses wanting YouTube Shorts and long-form videos to feed website or product enquiries',
        'Channels publishing videos consistently without seeing steady search discovery or click-throughs',
      ],
      keyBenefits: [
        'Video topics aligned with real YouTube search demand and viewer intent',
        'Clearer title and thumbnail synergy to improve click-through appeal',
        'Structured video openings and retention pacing to keep viewers engaged',
      ],
      typicalDeliverables: [
        'Agreed per custom quote: channel audit, keyword/topic roadmap, and playlist organization',
        'YouTube SEO optimization (titles, descriptions, tags, chapters, end screens)',
        'Thumbnail concept direction and YouTube Analytics retention review',
      ],
      howItHelps:
        'Unlike short-lived social posts, well-optimized YouTube videos continue attracting viewers and leads months after publishing.',
      faqs: [
        {
          question: 'Should I focus on YouTube Shorts or long-form videos?',
          answer:
            'Shorts help expand top-of-funnel reach quickly, while long-form videos build deeper trust and search visibility. A balanced strategy often pairs both.',
        },
        {
          question: 'Does YouTube SEO really make a difference?',
          answer:
            'Yes. Aligning topics, spoken keywords, titles, and descriptions with how viewers search helps YouTube surface your videos to the right audience.',
        },
      ],
      recommendedCta: 'consultation',
      ctaLabel: 'Book a Free Consultation',
    },
    {
      id: 'email-marketing',
      number: '10',
      slug: 'email-marketing',
      title: 'Email Marketing',
      shortDescription:
        'Automated sequences, newsletters, segmentation, and lead nurturing that stay owned by your brand.',
      whatItMeans:
        'Email Marketing builds direct communication with leads and customers through welcome sequences, educational newsletters, and lifecycle automations—converting initial interest into repeat engagement without relying on social algorithms.',
      whoNeedsIt: [
        'Businesses collecting leads from websites, lead magnets, or ads that need structured follow-up',
        'E-commerce and service brands looking to nurture subscribers into paying customers',
        'Creators and educators building a reliable owned newsletter audience',
      ],
      keyBenefits: [
        'Direct inbox access to subscribers independent of social feed algorithms',
        'Automated welcome and follow-up flows that respond immediately to new signups',
        'List segmentation so subscribers receive relevant updates rather than generic blasts',
      ],
      typicalDeliverables: [
        'Scoped per custom quotation: email platform workflow planning and list segmentation setup',
        'Campaign copywriting for newsletters or automated welcome/nurture sequences',
        'Subject line testing guidance and open/click engagement tracking',
      ],
      howItHelps:
        'Captures value from visitors who are not ready to buy on day one, keeping your brand helpful and present until they are ready to enquire.',
      faqs: [
        {
          question: 'Is email marketing still effective when customers use WhatsApp and Instagram?',
          answer:
            'Yes. Email remains one of the strongest channels for detailed onboarding, B2B communication, automated sequences, and long-term owned audience retention.',
        },
        {
          question: 'Can email sequences be automated when someone submits a form?',
          answer:
            'Yes, automated workflows can send immediate confirmations, helpful resources, and scheduled follow-ups automatically.',
        },
      ],
      recommendedCta: 'email',
      ctaLabel: 'Email – Send Enquiry',
    },
    {
      id: 'other-services',
      number: '11',
      slug: 'other-digital-marketing-services',
      title: 'Other Digital Marketing Services',
      shortDescription:
        'GA4 analytics, conversion tracking, AI marketing workflows, audits, and custom growth advisory.',
      whatItMeans:
        'Beyond core channels, many businesses need technical marketing foundations—GA4 & Google Search Console setup, conversion tracking diagnostics, marketing automation workflows, AI tool adoption, or troubleshooting underperforming campaigns.',
      whoNeedsIt: [
        'Teams unsure which channel is actually driving leads due to broken or missing analytics',
        'Businesses wanting practical AI marketing workflows for research, content ops, or lead handling',
        'Organizations needing a custom blend of auditing, tracking, and multi-channel advisory',
      ],
      keyBenefits: [
        'Accurate conversion measurement across forms, buttons, and ad platforms',
        'Clear troubleshooting when traffic drops, ads stall, or tracking breaks',
        'Tailored, channel-agnostic recommendations based on business priorities',
      ],
      typicalDeliverables: [
        'Defined per custom quote: GA4, Tag Manager, or Google Search Console diagnostic audit',
        'Conversion tracking verification and custom KPI reporting setup',
        'AI marketing automation recommendations or multi-channel strategy roadmap',
      ],
      howItHelps:
        'Fixes the blind spots between your marketing channels and real business outcomes so every future decision is grounded in clean data.',
      faqs: [
        {
          question: "What if I'm not sure which service I need yet?",
          answer:
            'That is completely fine—describe your business and main goal to HarisVerse AI or request a consultation, and we will recommend only the channels that fit your stage.',
        },
        {
          question: 'Can you troubleshoot an existing website or ad account before starting ongoing work?',
          answer:
            'Yes, focused audits and troubleshooting sessions can be scoped individually via a custom quotation.',
        },
      ],
      recommendedCta: 'consultation',
      ctaLabel: 'Book a Free Consultation',
    },
  ],
};
