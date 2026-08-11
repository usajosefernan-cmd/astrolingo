import React from 'react';
import { useProgress } from '../context/ProgressContext';
import { LESSONS } from '../data/lessonsData';
import { Mini3DViewer } from '../components/Mini3DViewer';
import { X, ArrowRight, Trophy } from 'lucide-react';

interface LessonStepViewProps {
  lessonId: number;
  onExit: () => void;
  onStartTest: (id: number) => void;
}

export const LessonStepView: React.FC<LessonStepViewProps> = ({ lessonId, onExit, onStartTest }) => {
  const { lessonProg, completeStep } = useProgress();

  const lesson = LESSONS.find((l) => l.id === lessonId);
  if (!lesson) return null;

  const prog = lessonProg(lessonId);
  const isFinished = prog.steps >= lesson.steps.length;

  if (isFinished) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6 max-w-md mx-auto">
        <div className="text-6xl mb-4 animate-float">🎯</div>
        <h2 className="font-display text-2xl font-bold text-white mb-2">¡Lección completada!</h2>
        <p className="text-sm text-slate-300 mb-6 leading-relaxed">
          Ya dominas la lección <b>{lesson.title}</b>. Demuéstralo en el test y gana hasta 3 ⭐.
        </p>

        <button 
          onClick={() => onStartTest(lesson.id)}
          className="w-full py-3.5 rounded-xl font-display font-bold text-sm uppercase bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white border-b-4 border-emerald-800 active:translate-y-1 active:border-b-0 shadow-lg shadow-emerald-950/40 transition-all flex items-center justify-center gap-2"
        >
          <Trophy className="w-4 h-4" />
          <span>Empezar el test 🎯</span>
        </button>

        <button 
          onClick={onExit}
          className="mt-3 w-full py-3 rounded-xl font-extrabold text-sm text-slate-300 bg-slate-900 border border-white/10 hover:bg-slate-800 transition-all"
        >
          ← Volver a lecciones
        </button>
      </div>
    );
  }

  const currentStep = lesson.steps[prog.steps];

  const handleNext = () => {
    completeStep(lessonId);
  };

  return (
    <div className="py-3 flex flex-col h-full max-w-md mx-auto">
      {/* Top Header */}
      <div className="flex items-center gap-3 mb-3 shrink-0">
        <button 
          onClick={onExit}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-extrabold text-rose-300 hover:bg-rose-500/20 transition-all flex items-center gap-1"
        >
          <X className="w-3.5 h-3.5" />
          <span>Salir</span>
        </button>

        {/* Progress Bar */}
        <div className="flex-1 h-2 bg-slate-900 rounded-full overflow-hidden border border-white/5">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${(prog.steps / lesson.steps.length) * 100}%` }}
          />
        </div>

        <span className="text-xs font-extrabold text-slate-400 shrink-0">
          Paso {prog.steps + 1}/{lesson.steps.length}
        </span>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto space-y-3 pb-2 pr-1">
        <div className="bg-slate-900/90 border border-indigo-500/20 rounded-3xl overflow-hidden shadow-xl">
          
          {/* Mini 3D Viewer Container */}
          <div className="h-48 relative bg-black/40 border-b border-white/10">
            <Mini3DViewer sceneType={currentStep.scene} />
          </div>

          {/* Step Text Info */}
          <div className="p-5 space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-3xl shrink-0">{currentStep.icon}</span>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-cyan-300 font-extrabold">
                  {lesson.icon} {lesson.title}
                </p>
                <h2 className="font-display text-lg font-bold text-white leading-tight">
                  {currentStep.t}
                </h2>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {currentStep.text}
            </p>

            {/* Comparison Box */}
            <div className="bg-fuchsia-500/10 border border-fuchsia-400/30 rounded-2xl p-3 text-xs text-fuchsia-100 space-y-1">
              <p>🤯 <b>Comparación brutal:</b></p>
              <p className="opacity-95">{currentStep.wow}</p>
            </div>

            {/* 2026 Real Data Box */}
            <div className="bg-cyan-500/10 border border-cyan-400/30 rounded-2xl p-3 text-xs text-cyan-100 space-y-1">
              <p>📡 <b>Hoy · agosto 2026:</b></p>
              <p className="opacity-95">{currentStep.now || 'La ciencia sigue avanzando: esto es solo el principio.'}</p>
            </div>
          </div>

        </div>
      </div>

      {/* Bottom Action Button */}
      <div className="pt-2 shrink-0">
        <button 
          onClick={handleNext}
          className="w-full py-3.5 rounded-xl font-display font-bold uppercase text-sm bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white border-b-4 border-emerald-800 active:translate-y-1 active:border-b-0 shadow-lg shadow-emerald-950/40 transition-all flex items-center justify-center gap-2"
        >
          <span>{prog.steps === lesson.steps.length - 1 ? 'Terminar lección 🎯' : 'Siguiente paso →'}</span>
        </button>
      </div>

    </div>
  );
};
