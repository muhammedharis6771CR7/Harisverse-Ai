import React, { useEffect } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { useHarisVerse } from '../context/HarisVerseContext.tsx';
import { ChatWorkspace } from './ChatWorkspace.tsx';

export function FloatingWidget() {
  const { isWidgetOpen, setIsWidgetOpen, currentPath } = useHarisVerse();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isWidgetOpen) {
        setIsWidgetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWidgetOpen, setIsWidgetOpen]);

  // Hide floating widget on the dedicated full-page /ai-assistant and /widget embed views
  if (currentPath === '/ai-assistant' || currentPath === '/widget') {
    return null;
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end sm:right-6 sm:bottom-6">
      {isWidgetOpen && (
        <div
          role="dialog"
          aria-label="HarisVerse AI Chat Widget"
          className="mb-3 h-[min(600px,calc(100vh-110px))] w-[min(410px,calc(100vw-28px))] overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#0A0A0B] shadow-2xl shadow-black/80 transition-all duration-200"
        >
          <ChatWorkspace mode="widget" />
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsWidgetOpen((prev) => !prev)}
        aria-expanded={isWidgetOpen}
        aria-label={isWidgetOpen ? 'Close HarisVerse AI chat' : 'Open HarisVerse AI chat'}
        className="animate-widget-float emerald-ring-glow inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-800 via-emerald-600 to-emerald-500 text-white transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
      >
        {isWidgetOpen ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
      </button>
    </div>
  );
}

export function StandaloneWidgetFrame() {
  return (
    <div className="h-screen w-screen overflow-hidden bg-[#0A0A0B]">
      <ChatWorkspace mode="widget" isEmbedIframe />
    </div>
  );
}
