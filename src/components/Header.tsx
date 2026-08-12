import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';
import { Zap, Flame } from 'lucide-react';

interface HeaderProps {
  onOpenProfile: () => void;
  onOpenAdmin?: () => void;
  onNavigateHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenProfile, onOpenAdmin, onNavigateHome }) => {
  const { user, isCloud } = useAuth();
  const { userData } = useProgress();
  const isAdmin = user?.email === 'josferestudio@gmail.com';

  const initial = user?.displayName ? user.displayName[0].toUpperCase() : (user?.email ? user.email[0].toUpperCase() : '👤');

  return (
    <header className="p-3 flex justify-between items-center border-b border-white/10 bg-slate-950/90 backdrop-blur-md z-30 sticky top-0">
      <div 
        className="flex items-center gap-2 cursor-pointer group"
        onClick={onNavigateHome}
      >
        <span className="text-2xl transition-transform duration-300 group-hover:scale-110">🪐</span>
        <h1 className="font-display font-bold text-lg tracking-tight">
          Astro<span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">Lingo</span>
        </h1>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenProfile();
          }}
          className={`ml-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold transition-all border ${
            isCloud && !user?.isAnonymous
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30 hover:bg-emerald-500/30'
              : 'bg-indigo-500/20 text-cyan-200 border-indigo-400/30 hover:bg-indigo-500/30'
          }`}
        >
          {isCloud && !user?.isAnonymous 
            ? `☁️ ${user?.displayName || 'Astronauta'}` 
            : '👽 Invitado · Regístrate'}
        </button>
      </div>

      <div className="flex items-center gap-2">
        <a
          href="./astrolingo-v2.zip"
          download="astrolingo-v2.zip"
          title="Descargar App Android (APK ZIP)"
          className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/30 transition-all transform hover:scale-105 active:scale-95 shadow"
        >
          <span>🤖</span>
          <span className="hidden sm:inline">APK ZIP</span>
        </a>

        {isAdmin && onOpenAdmin && (
          <button
            onClick={onOpenAdmin}
            className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-amber-400 to-cyan-400 text-slate-950 hover:from-amber-300 hover:to-cyan-300 transition-all transform hover:scale-105 active:scale-95 shadow-md shadow-amber-400/20 flex items-center gap-1"
          >
            <span>👑</span>
            <span className="hidden sm:inline">Admin</span>
          </button>
        )}

        <div className="flex items-center gap-1 text-amber-400 font-extrabold text-xs bg-amber-400/10 px-2 py-1 rounded-full border border-amber-400/20">
          <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-400 animate-pulse" />
          <span>{userData.xp}</span>
        </div>
        
        <div className="flex items-center gap-1 text-rose-400 font-extrabold text-xs bg-rose-400/10 px-2 py-1 rounded-full border border-rose-400/20">
          <Flame className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
          <span>{userData.streak}</span>
        </div>

        <button
          onClick={onOpenProfile}
          className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-bold text-sm transition-all transform hover:scale-105 active:scale-95 shadow-md overflow-hidden ${
            isCloud && !user?.isAnonymous
              ? 'border-emerald-400 bg-gradient-to-br from-indigo-600 to-emerald-600 text-white'
              : 'border-white/20 bg-slate-900 text-slate-300 hover:border-indigo-400'
          }`}
        >
          {user?.photoURL ? (
            <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <span>{initial}</span>
          )}
        </button>
      </div>
    </header>
  );
};
