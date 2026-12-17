import React, { useState } from 'react';
import { Check, Code2, Copy, ExternalLink, Layers } from 'lucide-react';
import { useHarisVerse } from '../context/HarisVerseContext.tsx';

export function WordPressEmbedPage() {
  const { navigate } = useHarisVerse();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://your-harisverse-ai-host.run.app';

  const floatingScriptSnippet = `<script src="${origin}/embed.js" defer></script>`;

  const elementorIframeSnippet = `<div style="width: 100%; max-width: 1120px; margin: 0 auto;">
  <iframe
    src="${origin}/ai-assistant"
    title="HarisVerse AI Digital Marketing Assistant"
    style="width: 100%; height: 760px; border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 16px; background: #0a0a0b;"
    loading="lazy"
    allow="microphone; clipboard-write"
  ></iframe>
</div>`;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-emerald-400">WordPress & Elementor Integration</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
          Embed HarisVerse AI on harisverse.com
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-300">
          Add the floating emerald chatbot widget site-wide across your WordPress site without
          altering theme layouts, or embed the full-page assistant inside a dedicated Elementor
          page at <code className="font-mono text-emerald-300">harisverse.com/ai-assistant</code>.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        {/* Option 1: Site-wide Floating Widget */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#111614] p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-400">
              <Code2 className="h-4 w-4" />
              <h2 className="font-display text-lg font-semibold text-white">
                01. Site-Wide Floating Widget
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/widget')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              Preview Widget Frame
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            Injects an isolated bottom-right launcher and responsive iframe with high z-index and
            zero CSS collision with WordPress or Elementor menus.
          </p>

          <div className="mt-4 rounded-xl border border-white/10 bg-[#0A0A0B] p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[11px] text-zinc-400">Footer HTML Snippet</span>
              <button
                type="button"
                onClick={() => void copyText('script', floatingScriptSnippet)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1 text-xs text-zinc-200 hover:border-emerald-500/40 hover:text-emerald-300"
              >
                {copiedId === 'script' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-xs text-emerald-300">
              <code>{floatingScriptSnippet}</code>
            </pre>
          </div>

          <ol className="mt-5 space-y-2.5 text-xs leading-relaxed text-zinc-300">
            <li>
              <strong className="text-white">1.</strong> In WordPress Admin, install or open{' '}
              <span className="text-emerald-300">WPCode</span> (or Elementor Pro Custom Code).
            </li>
            <li>
              <strong className="text-white">2.</strong> Create a new HTML snippet set to{' '}
              <span className="text-white">Site Wide Footer</span> (`&lt;/body&gt;`).
            </li>
            <li>
              <strong className="text-white">3.</strong> Paste the script tag above, save, and
              activate. Clear any WordPress page cache.
            </li>
          </ol>
        </section>

        {/* Option 2: Dedicated Elementor /ai-assistant Page */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#111614] p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-400">
              <Layers className="h-4 w-4" />
              <h2 className="font-display text-lg font-semibold text-white">
                02. Elementor Full-Page Embed
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/ai-assistant')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              Open Full Page
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            Embed the full-page AI assistant directly inside a WordPress page at{' '}
            <code className="font-mono text-zinc-200">/ai-assistant</code> using Elementor&apos;s
            HTML widget.
          </p>

          <div className="mt-4 rounded-xl border border-white/10 bg-[#0A0A0B] p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[11px] text-zinc-400">Elementor HTML Widget</span>
              <button
                type="button"
                onClick={() => void copyText('elementor', elementorIframeSnippet)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1 text-xs text-zinc-200 hover:border-emerald-500/40 hover:text-emerald-300"
              >
                {copiedId === 'elementor' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-300">
              <code>{elementorIframeSnippet}</code>
            </pre>
          </div>

          <ol className="mt-5 space-y-2.5 text-xs leading-relaxed text-zinc-300">
            <li>
              <strong className="text-white">1.</strong> Create a WordPress Page with slug{' '}
              <code className="font-mono text-emerald-300">ai-assistant</code> and edit with
              Elementor.
            </li>
            <li>
              <strong className="text-white">2.</strong> Drag an{' '}
              <span className="text-white">HTML</span> widget into a full-width container.
            </li>
            <li>
              <strong className="text-white">3.</strong> Paste the iframe block above and publish.
            </li>
          </ol>
        </section>
      </div>
    </main>
  );
}
