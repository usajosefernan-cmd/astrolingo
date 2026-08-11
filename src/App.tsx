import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ProgressProvider } from './context/ProgressContext';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { ProfileModal } from './components/ProfileModal';
import { AdminModal } from './components/AdminModal';
import { Toast } from './components/Toast';

import { LearnView } from './views/LearnView';
import { LessonStepView } from './views/LessonStepView';
import { TestView } from './views/TestView';
import { RetosView } from './views/RetosView';
import { SpaceLabView } from './views/SpaceLabView';

const StarField: React.FC = () => {
  useEffect(() => {
    const container = document.getElementById('star-container');
    if (!container || container.childElementCount > 0) return;
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('div');
      s.className = 'star';
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 100 + '%';
      const w = Math.random() * 2.5 + 'px';
      s.style.width = w;
      s.style.height = w;
      s.style.animationDelay = Math.random() * 3 + 's';
      container.appendChild(s);
    }
  }, []);

  return <div id="star-container" className="fixed inset-0 z-0 pointer-events-none" />;
};

const MainContent: React.FC = () => {
  const [tab, setTab] = useState<'learn' | 'retos' | 'explore'>('learn');
  const [subView, setSubView] = useState<'home' | 'lesson' | 'test'>('home');
  const [selectedLessonId, setSelectedLessonId] = useState<number>(1);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);

  // 3D Rendering & App Admin Preferences
  const [graphicsConfig, setGraphicsConfig] = useState({
    sunIntensity: 2.2,
    ambientIntensity: 0.7,
    rotationSpeed: 1.0,
    atmosphereGlow: true,
    highResTextures: true,
    shadowsEnabled: true,
    xpMultiplier: 1
  });

  const handleUpdateGraphicsConfig = (newCfg: Partial<typeof graphicsConfig>) => {
    setGraphicsConfig(prev => ({ ...prev, ...newCfg }));
  };

  const handleTabChange = (newTab: 'learn' | 'retos' | 'explore') => {
    if (subView !== 'home' && newTab !== tab) {
      if (!confirm("¿Salir de la lección/test actual? Tu progreso se mantendrá guardado.")) {
        return;
      }
      setSubView('home');
    }
    setTab(newTab);
  };

  const handleOpenLesson = (id: number) => {
    setSelectedLessonId(id);
    setSubView('lesson');
  };

  const handleStartTest = (id: number) => {
    setSelectedLessonId(id);
    setSubView('test');
  };

  return (
    <div className="relative z-10 flex flex-col h-full w-full max-w-md mx-auto bg-slate-950/80 backdrop-blur-md shadow-2xl border-x border-white/5 overflow-hidden">
      
      {/* Header (Hidden in full-screen 3D explore view) */}
      {tab !== 'explore' && (
        <Header 
          onOpenProfile={() => setIsProfileOpen(true)}
          onOpenAdmin={() => setIsAdminOpen(true)}
          onNavigateHome={() => {
            setTab('learn');
            setSubView('home');
          }}
        />
      )}

      {/* Main View Area */}
      <main className="flex-1 overflow-y-auto p-4 relative">
        {tab === 'explore' ? (
          <SpaceLabView 
            onBackToLearn={() => setTab('learn')} 
            graphicsConfig={graphicsConfig}
          />
        ) : subView === 'lesson' ? (
          <LessonStepView 
            lessonId={selectedLessonId}
            onExit={() => setSubView('home')}
            onStartTest={(id) => {
              setSelectedLessonId(id);
              setSubView('test');
            }}
          />
        ) : subView === 'test' ? (
          <TestView 
            lessonId={selectedLessonId}
            onExit={() => setSubView('home')}
            onContinueHome={() => {
              setTab('learn');
              setSubView('home');
            }}
          />
        ) : tab === 'retos' ? (
          <RetosView onStartTest={handleStartTest} />
        ) : (
          <LearnView 
            onOpenLesson={handleOpenLesson}
            onOpenExplore={() => setTab('explore')}
            onOpenProfile={() => setIsProfileOpen(true)}
          />
        )}
      </main>

      {/* Bottom Navigation (Hidden during step/test or full 3D) */}
      {tab !== 'explore' && subView === 'home' && (
        <BottomNav activeTab={tab} onTabChange={handleTabChange} />
      )}

      {/* Profile & Evolutions Modal */}
      <ProfileModal 
        isOpen={isProfileOpen} 
        onClose={() => setIsProfileOpen(false)}
        onOpenAdmin={() => setIsAdminOpen(true)}
      />

      {/* Admin Panel Modal (Guarded for josferestudio@gmail.com) */}
      <AdminModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        graphicsConfig={graphicsConfig}
        onUpdateGraphicsConfig={handleUpdateGraphicsConfig}
      />

      {/* Global Toast Component */}
      <Toast />

    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <ProgressProvider>
        <div className="h-full w-full relative bg-[#030509]">
          <StarField />
          <MainContent />
        </div>
      </ProgressProvider>
    </AuthProvider>
  );
};

export default App;
