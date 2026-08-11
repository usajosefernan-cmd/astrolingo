import React from 'react';
import { useProgress } from '../context/ProgressContext';
import { LESSONS } from '../data/lessonsData';
import { Lock, Play, Star, Trophy } from 'lucide-react';

interface RetosViewProps {
  onStartTest: (id: number) => void;
}

export const RetosView: React.FC<RetosViewProps> = ({ onStartTest }) => {
  const { lessonProg } = useProgress();

  return (
    <div className="py-3 space-y-4 max-w-md mx-auto">
      <div>
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" />
          <h2 className="font-display text-xl font-bold text-white">Zona de Retos</h2>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed mt-0.5">
          Cada test se desbloquea al completar su lección. Repite para conseguir las 3 ⭐.
        </p>
      </div>

      <div className="space-y-3">
        {LESSONS.map((l) => {
          const prog = lessonProg(l.id);
          const unlocked = prog.steps >= l.steps.length;

          return (
            <div 
              key={l.id}
              className={`bg-slate-900/80 border border-white/10 rounded-2xl p-4 flex items-center gap-3.5 ${
                unlocked ? 'hover:border-indigo-400/40' : 'opacity-50'
              } transition-all`}
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-cyan-500/20 border border-indigo-400/30 flex items-center justify-center text-2xl shrink-0">
                {unlocked ? l.icon : <Lock className="w-5 h-5 text-slate-500" />}
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-display font-bold text-sm text-white truncate">
                  Test: {l.title}
                </p>
                <p className="text-[11px] text-slate-400">
                  {unlocked ? (
                    prog.testDone ? (
                      <span className="text-yellow-300 font-extrabold flex items-center gap-1">
                        <span>Completado ·</span>
                        <span>{'⭐'.repeat(prog.stars) || '☆'}</span>
                      </span>
                    ) : (
                      '¡Listo para jugar!'
                    )
                  ) : (
                    'Termina la lección para desbloquearlo'
                  )}
                </p>
              </div>

              {unlocked ? (
                <button
                  onClick={() => onStartTest(l.id)}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 border-b-4 border-indigo-900 text-white text-xs font-extrabold shadow flex items-center gap-1 active:translate-y-0.5 transition-all shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Jugar</span>
                </button>
              ) : (
                <span className="text-slate-600 text-xl px-2">🔒</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
