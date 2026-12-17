import React from 'react';
import {
  Calendar,
  FileText,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import { useHarisVerse } from '../context/HarisVerseContext.tsx';
import type { CtaActionId } from '../shared/types.ts';

function getCtaIcon(id: CtaActionId) {
  switch (id) {
    case 'whatsapp':
      return <MessageCircle className="h-3.5 w-3.5 shrink-0" />;
    case 'consultation':
      return <Calendar className="h-3.5 w-3.5 shrink-0" />;
    case 'quote':
      return <FileText className="h-3.5 w-3.5 shrink-0" />;
    case 'contact':
      return <Send className="h-3.5 w-3.5 shrink-0" />;
    case 'email':
      return <Mail className="h-3.5 w-3.5 shrink-0" />;
  }
}

export function CtaButtonList({
  ctaIds,
  serviceContext,
  inChat = false,
}: {
  ctaIds: CtaActionId[];
  serviceContext?: string;
  inChat?: boolean;
}) {
  const { config, openLeadFlow, navigate, setIsWidgetOpen } = useHarisVerse();

  const uniqueIds = Array.from(new Set(ctaIds));
  const options = uniqueIds
    .map((id) => config.ctaOptions.find((opt) => opt.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  if (options.length === 0) return null;

  const whatsappText = encodeURIComponent(
    serviceContext
      ? `Hello Muhammed Haris, I would like to discuss ${serviceContext} for my business via HarisVerse AI.`
      : 'Hello Muhammed Haris, I would like to discuss digital marketing services for my business via HarisVerse AI.'
  );

  const mailSubject = encodeURIComponent(
    serviceContext
      ? `HarisVerse Enquiry: ${serviceContext}`
      : 'HarisVerse Digital Marketing Enquiry'
  );

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt, idx) => {
        const isPrimary = idx === 0;
        const baseCls = isPrimary
          ? 'bg-emerald-600 text-white hover:bg-emerald-500 border border-emerald-500/40'
          : 'bg-[#111614] text-emerald-300 hover:bg-emerald-950/60 border border-emerald-500/25';

        if (opt.id === 'whatsapp') {
          return (
            <a
              key={opt.id}
              href={`${config.contactDetails.whatsappLinkBase}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${baseCls}`}
            >
              {getCtaIcon(opt.id)}
              {opt.label}
            </a>
          );
        }

        if (opt.id === 'email') {
          return (
            <a
              key={opt.id}
              href={`mailto:${config.contactDetails.email}?subject=${mailSubject}`}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${baseCls}`}
            >
              {getCtaIcon(opt.id)}
              {opt.label}
            </a>
          );
        }

        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              if (opt.id === 'contact' && !inChat) {
                setIsWidgetOpen(false);
                navigate('/#enquiry');
                return;
              }
              openLeadFlow(serviceContext);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${baseCls}`}
          >
            {getCtaIcon(opt.id)}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
