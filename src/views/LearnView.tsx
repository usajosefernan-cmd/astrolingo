import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';
import { LESSONS } from '../data/lessonsData';
import { ArrowRight, Lock, CheckCircle2, Sparkles } from 'lucide-react';

interface LearnViewProps {
  onOpenLesson: (id: number) => void;
  onOpenExplore: () => void;
  onOpenProfile: () => void;
}

export const LearnView: React.FC<LearnViewProps> = ({ onOpenLesson, onOpenExplore, onOpenProfile }) => {
  const { user, isCloud } = useAuth();
  const { lessonProg, lessonUnlocked, totalStars, maxStars, userData } = useProgress();

  const completedLessonsCount = Object.values(userData.lessons).filter(l => l.testDone).length;

  return (
    <div className="py-3 space-y-4 max-w-md mx-auto">
      
      {/* Cloud Status Card */}
      <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{isCloud && !user?.isAnonymous ? '☁️' : '👽'}</span>
          <div>
            <p className="text-xs font-bold text-white">Hola, {user?.displayName || 'Astronauta'}</p>
            <p className="text-[10px] text-slate-400">
              {isCloud && !user?.isAnonymous
                ? 'Progreso en tiempo real con Firebase'
                : 'Modo local · Guardado en este dispositivo'}
            </p>
          </div>
        </div>

        {(!isCloud || user?.isAnonymous) && (
          <button 
            onClick={onOpenProfile}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 text-white text-[10px] font-extrabold shadow active:scale-95 transition-all"
          >
            Crear cuenta
          </button>
        )}
      </div>

      {/* Android APK Download & WhatsApp Share Card */}
      <div className="bg-gradient-to-r from-emerald-950/80 via-slate-900/90 to-cyan-950/80 border border-emerald-500/40 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-2xl font-bold text-emerald-400">
              🤖
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                <span>App Nativa para Android</span>
                <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-extrabold border border-emerald-400/30">v2.0 APK</span>
              </h3>
              <p className="text-[11px] text-slate-300">Descarga la app directa en tu móvil o envíala por WhatsApp</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <a
            href="./astrolingo-v2.zip"
            download="astrolingo-v2.zip"
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white text-xs font-extrabold shadow-lg shadow-emerald-900/30 active:scale-95 transition-all text-center"
          >
            <span className="text-base">🤖</span>
            <span>Descargar APK (ZIP)</span>
          </a>

          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent('🚀 *AstroLingo* - ¡Aprende Astrofísica y Explora el Universo en 3D!\n\n📱 *Descarga la App Nativa para Android (APK):*\nhttps://astrolingo.web.app/astrolingo-v2.zip\n\n🌐 *O accede a la Web:* https://astrolingo.web.app')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-500 hover:to-emerald-600 text-white text-xs font-extrabold shadow-lg shadow-green-900/30 active:scale-95 transition-all text-center border border-green-400/30"
          >
            <span className="text-base">💬</span>
            <span>Enviar por WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Space Lab Banner */}
      <button 
        onClick={onOpenExplore}
        className="w-full text-left rounded-2xl p-4 border-b-4 border-indigo-950 shadow-xl shadow-indigo-950/40 transform hover:-translate-y-0.5 transition-all group"
        style={{ background: 'linear-gradient(120deg, #312e81, #0e7490)' }}
      >
        <div className="flex items-center gap-3">
          <span className="text-3xl animate-float group-hover:scale-110 transition-transform">🛰️</span>
          <div className="flex-1">
            <div className="flex items-center gap-1">
              <span className="font-display font-bold text-white text-base">Laboratorio Espacial 3D</span>
              <Sparkles className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
            </div>
            <p className="text-xs text-cyan-200">Explora a tu gusto · 8 escalas de magnitud astronómicas</p>
          </div>
          <ArrowRight className="w-5 h-5 text-white transition-transform group-hover:translate-x-1" />
        </div>
      </button>

      {/* Metrics Summary */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-slate-900/60 border border-white/10 rounded-xl p-2 text-center">
          <p className="font-display text-lg font-bold text-amber-400">{userData.xp}</p>
          <p className="text-[9px] text-slate-400 font-bold uppercase">XP ⚡</p>
        </div>
        <div className="bg-slate-900/60 border border-white/10 rounded-xl p-2 text-center">
          <p className="font-display text-lg font-bold text-yellow-300">{totalStars()}/{maxStars()}</p>
          <p className="text-[9px] text-slate-400 font-bold uppercase">Estrellas ⭐</p>
        </div>
        <div className="bg-slate-900/60 border border-white/10 rounded-xl p-2 text-center">
          <p className="font-display text-lg font-bold text-emerald-400">{completedLessonsCount}/{LESSONS.length}</p>
          <p className="text-[9px] text-slate-400 font-bold uppercase">Lecciones</p>
        </div>
      </div>

      {/* Title */}
      <div>
        <h2 className="font-display text-xl font-bold text-white">Lecciones astronómicas 📡</h2>
        <p className="text-xs text-slate-400 leading-relaxed mt-0.5">
          Cada lección: explicación paso a paso con visores 3D interactivos y datos actualizados.
        </p>
      </div>

      {/* Lessons Path */}
      <div className="space-y-4 px-1 pb-6">
        {LESSONS.map((l, i) => {
          const unlocked = lessonUnlocked(l.id);
          const prog = lessonProg(l.id);

          return (
            <div 
              key={l.id} 
              className={`relative ${unlocked ? 'cursor-pointer group' : 'cursor-not-allowed'}`}
              onClick={() => unlocked && onOpenLesson(l.id)}
            >
              {/* Connector line */}
              {i < LESSONS.length - 1 && (
                <div className="absolute left-8 top-16 bottom-[-1.6rem] w-1 bg-white/5 pointer-events-none" />
              )}

              <div className="flex items-center gap-4">
                {/* Lesson Icon Node */}
                <div className={`relative z-10 w-16 h-16 rounded-full bg-gradient-to-br ${
                  unlocked ? 'from-indigo-500 to-cyan-600' : 'from-slate-800 to-slate-900 grayscale'
                } flex items-center justify-center text-3xl border-b-4 border-black/40 shadow-lg shrink-0 transition-transform ${
                  unlocked ? 'group-hover:scale-105' : ''
                }`}>
                  {unlocked ? l.icon : <Lock className="w-6 h-6 text-slate-500" />}
                  {prog.testDone && (
                    <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-950 text-xs flex items-center justify-center font-extrabold text-white">
                      ✓
                    </span>
                  )}
                </div>

                {/* Lesson Info Card */}
                <div className={`flex-1 bg-slate-900/80 border border-white/10 rounded-2xl overflow-hidden ${
                  unlocked ? 'hover:bg-slate-800/90 hover:border-indigo-400/40' : 'opacity-50'
                } transition-all`}>
                  {l.hero ? (
                    <div 
                      className="h-16 bg-cover bg-center" 
                      style={{ backgroundImage: `url('${l.hero}')` }}
                    />
                  ) : (
                    <div className="h-16 bg-gradient-to-r from-indigo-900/60 to-cyan-900/60 flex items-center justify-center text-3xl">
                      {l.icon}
                    </div>
                  )}

                  <div className="p-3 space-y-1">
                    <h3 className="font-display font-bold text-white text-sm leading-tight">{l.title}</h3>
                    <p className="text-[10px] text-slate-400">{l.tag}</p>

                    {/* Progress Bar */}
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <div className="h-1.5 flex-1 bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
                          style={{ width: `${((prog.steps + (prog.testDone ? 1 : 0)) / 5) * 100}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-yellow-300 font-extrabold shrink-0">
                        {prog.testDone 
                          ? ('⭐'.repeat(prog.stars) || '☆') 
                          : (unlocked ? `${prog.steps}/4 📖` : '🔒')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
