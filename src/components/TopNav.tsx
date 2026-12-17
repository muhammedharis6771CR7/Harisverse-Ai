import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useHarisVerse } from '../context/HarisVerseContext.tsx';

export function TopNav() {
  const { config, currentPath, navigate } = useHarisVerse();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Services', href: '/#services', match: '/' },
    { label: 'AI Assistant', href: '/ai-assistant', match: '/ai-assistant' },
    { label: 'WordPress Embed', href: '/wordpress-embed', match: '/wordpress-embed' },
    { label: 'Admin', href: '/admin', match: '/admin' },
  ];

  const handleLink = (href: string) => {
    setMobileOpen(false);
    navigate(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0A0A0B]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single clean wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('/');
          }}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded"
        >
          {config.businessProfile.brandName}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
        >
          {navItems.map((item) => {
            const isActive =
              item.match === '/'
                ? currentPath === '/' && item.href === '/#services'
                : currentPath === item.match;
            return (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(item.href);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                  isActive ? 'text-emerald-400' : ''
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('/ai-assistant')}
            className="hidden sm:inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Open HarisVerse AI
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-zinc-300 md:hidden hover:bg-white/5"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-[#0E1110] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(item.href);
                }}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-white/[0.05] hover:text-emerald-400"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => handleLink('/ai-assistant')}
              className="mt-2 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500"
            >
              Open HarisVerse AI
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
