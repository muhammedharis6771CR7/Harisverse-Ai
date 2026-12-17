import React from 'react';
import { AdminPage } from './components/AdminPage.tsx';
import { ChatWorkspace } from './components/ChatWorkspace.tsx';
import { FloatingWidget, StandaloneWidgetFrame } from './components/FloatingWidget.tsx';
import { HomePage } from './components/HomePage.tsx';
import { TopNav } from './components/TopNav.tsx';
import { WordPressEmbedPage } from './components/WordPressEmbedPage.tsx';
import { HarisVerseProvider, useHarisVerse } from './context/HarisVerseContext.tsx';

function AppRouter() {
  const { currentPath } = useHarisVerse();

  if (currentPath === '/widget') {
    return <StandaloneWidgetFrame />;
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F3F5F4]">
      <TopNav />
      {currentPath === '/ai-assistant' ? (
        <main className="h-[calc(100vh-65px)]">
          <ChatWorkspace mode="full" />
        </main>
      ) : currentPath === '/wordpress-embed' ? (
        <WordPressEmbedPage />
      ) : currentPath === '/admin' ? (
        <AdminPage />
      ) : (
        <HomePage />
      )}
      <FloatingWidget />
    </div>
  );
}

export default function App() {
  return (
    <HarisVerseProvider>
      <AppRouter />
    </HarisVerseProvider>
  );
}
