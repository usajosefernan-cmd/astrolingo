import React from 'react';

interface BottomNavProps {
  activeTab: 'learn' | 'retos' | 'explore';
  onTabChange: (tab: 'learn' | 'retos' | 'explore') => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  return (
    <nav className="flex border-t border-white/10 bg-slate-950/95 backdrop-blur-md z-30 sticky bottom-0">
      <button
        onClick={() => onTabChange('learn')}
        className={`flex-1 py-2.5 flex flex-col items-center gap-0.5 text-xs font-extrabold transition-colors ${
          activeTab === 'learn' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'
        }`}
      >
        <span className="text-xl">📖</span>
        <span>Aprender</span>
      </button>

      <button
        onClick={() => onTabChange('retos')}
        className={`flex-1 py-2.5 flex flex-col items-center gap-0.5 text-xs font-extrabold transition-colors ${
          activeTab === 'retos' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'
        }`}
      >
        <span className="text-xl">🎯</span>
        <span>Retos</span>
      </button>

      <button
        onClick={() => onTabChange('explore')}
        className={`flex-1 py-2.5 flex flex-col items-center gap-0.5 text-xs font-extrabold transition-colors relative ${
          activeTab === 'explore' ? 'text-cyan-400' : 'text-slate-500 hover:text-slate-300'
        }`}
      >
        <span className="text-xl">🚀</span>
        <span>Explorar</span>
        {activeTab !== 'explore' && (
          <span className="absolute top-1 right-[20%] px-1.5 py-0.5 rounded bg-cyan-400 text-[8px] text-slate-950 font-extrabold shadow-sm animate-pulse">
            3D
          </span>
        )}
      </button>
    </nav>
  );
};
