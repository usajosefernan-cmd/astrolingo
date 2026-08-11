import React, { useState } from 'react';
import { useProgress } from '../context/ProgressContext';
import { LESSONS } from '../data/lessonsData';
import { Question, ChoiceQuestion, OrderQuestion } from '../types';
import { X, CheckCircle2, XCircle, RotateCcw, ArrowRight, Star, Trophy } from 'lucide-react';

interface TestViewProps {
  lessonId: number;
  onExit: () => void;
  onContinueHome: () => void;
}

interface AnswerRecord {
  ok: boolean;
  q: string;
  correct: string;
}

export const TestView: React.FC<TestViewProps> = ({ lessonId, onExit, onContinueHome }) => {
  const { finishTest } = useProgress();

  const lesson = LESSONS.find((l) => l.id === lessonId);
  const questions = lesson ? lesson.test : [];

  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [answersRecord, setAnswersRecord] = useState<AnswerRecord[]>([]);

  // Selection states
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [orderAnswer, setOrderAnswer] = useState<string[]>([]);
  const [orderPool, setOrderPool] = useState<string[]>(() => {
    if (questions[0] && questions[0].type === 'order') {
      const q = questions[0] as OrderQuestion;
      return [...q.items].sort(() => Math.random() - 0.5);
    }
    return [];
  });

  const [feedback, setFeedback] = useState<{ isChecked: boolean; isOk: boolean; correctText: string } | null>(null);
  const [summary, setSummary] = useState<{ finished: boolean; stars: number; xpGained: number; isFirst: boolean } | null>(null);

  if (!lesson || questions.length === 0) return null;

  const currentQ: Question = questions[currentIdx];

  const handleSelectChoice = (idx: number) => {
    if (feedback?.isChecked) return;
    setSelectedOption(idx);
  };

  const handleOrderPickPool = (item: string, index: number) => {
    if (feedback?.isChecked) return;
    const newPool = [...orderPool];
    newPool.splice(index, 1);
    setOrderPool(newPool);
    setOrderAnswer((prev) => [...prev, item]);
  };

  const handleOrderRemoveAnswer = (item: string, index: number) => {
    if (feedback?.isChecked) return;
    const newAns = [...orderAnswer];
    newAns.splice(index, 1);
    setOrderAnswer(newAns);
    setOrderPool((prev) => [...prev, item]);
  };

  const isCheckDisabled = () => {
    if (feedback?.isChecked) return false;
    if (currentQ.type === 'choice') return selectedOption === null;
    if (currentQ.type === 'order') return orderAnswer.length !== currentQ.items.length;
    return true;
  };

  const handleCheckAnswer = () => {
    if (feedback?.isChecked) {
      // Continue to next question
      if (currentIdx < questions.length - 1) {
        const nextIndex = currentIdx + 1;
        setCurrentIdx(nextIndex);
        setSelectedOption(null);
        setFeedback(null);

        const nextQ = questions[nextIndex];
        if (nextQ.type === 'order') {
          setOrderAnswer([]);
          setOrderPool([...nextQ.items].sort(() => Math.random() - 0.5));
        }
      } else {
        // Finish test
        const result = finishTest(lessonId, score, questions.length);
        setSummary({
          finished: true,
          stars: result.stars,
          xpGained: result.xpGained,
          isFirst: result.isFirstCompletion
        });
      }
      return;
    }

    // Evaluate answer
    let ok = false;
    let correctText = '';

    if (currentQ.type === 'choice') {
      const cq = currentQ as ChoiceQuestion;
      ok = selectedOption === cq.answer;
      correctText = cq.options[cq.answer];
    } else {
      const oq = currentQ as OrderQuestion;
      ok = orderAnswer.join('|') === oq.correctOrder.join('|');
      correctText = oq.correctOrder.join(' → ');
    }

    if (ok) {
      setScore((prev) => prev + 1);
    }

    setAnswersRecord((prev) => [...prev, { ok, q: currentQ.question, correct: correctText }]);
    setFeedback({ isChecked: true, isOk: ok, correctText });
  };

  // SUMMARY SCREEN
  if (summary?.finished) {
    const nextLesson = LESSONS.find((l) => l.id === lessonId + 1);

    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6 max-w-md mx-auto space-y-4">
        <div className="text-6xl mb-1 animate-float">🏆</div>
        <h2 className="font-display text-2xl font-bold text-amber-400">¡Test superado!</h2>

        {/* Stars */}
        <div className="flex gap-2 text-4xl">
          {[0, 1, 2].map((i) => (
            <span 
              key={i} 
              className={`inline-block transition-transform ${i < summary.stars ? 'text-yellow-400 scale-110' : 'text-slate-700'}`}
            >
              ⭐
            </span>
          ))}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 w-full">
          <div className="bg-slate-900/80 border border-amber-400/30 rounded-2xl p-3 text-center">
            <p className="text-slate-400 text-xs font-bold">XP Ganados</p>
            <p className="font-display text-2xl font-bold text-amber-400">+{summary.xpGained}</p>
          </div>

          <div className="bg-slate-900/80 border border-emerald-400/30 rounded-2xl p-3 text-center">
            <p className="text-slate-400 text-xs font-bold">Aciertos</p>
            <p className="font-display text-2xl font-bold text-emerald-400">{score}/{questions.length}</p>
          </div>
        </div>

        {/* Breakdown List */}
        <div className="w-full bg-slate-900/90 border border-white/10 rounded-2xl p-3.5 text-left max-h-40 overflow-y-auto space-y-2">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Desglose de respuestas</p>
          {answersRecord.map((a, idx) => (
            <div key={idx} className="flex gap-2 items-start text-xs border-b border-white/5 pb-1.5 last:border-0">
              <span className="shrink-0">{a.ok ? '✅' : '❌'}</span>
              <div className="flex-1">
                <p className="font-bold text-slate-200">{a.q}</p>
                {!a.ok && <p className="text-[11px] text-emerald-300 font-semibold">→ Correcta: {a.correct}</p>}
              </div>
            </div>
          ))}
        </div>

        {summary.isFirst && nextLesson && (
          <div className="w-full text-xs font-extrabold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl px-4 py-2.5">
            🔓 ¡Nueva lección desbloqueada: <b>{nextLesson.title}</b>!
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 w-full pt-2">
          <button 
            onClick={() => {
              setCurrentIdx(0);
              setScore(0);
              setAnswersRecord([]);
              setSelectedOption(null);
              setOrderAnswer([]);
              setFeedback(null);
              setSummary(null);
            }}
            className="flex-1 py-3 rounded-xl font-extrabold text-xs uppercase bg-slate-900 border border-white/10 text-slate-200 hover:bg-slate-800 transition-all flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Repetir</span>
          </button>

          <button 
            onClick={onContinueHome}
            className="flex-1 py-3 rounded-xl font-display font-bold text-xs uppercase bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white shadow-lg active:scale-95 transition-all"
          >
            Continuar
          </button>
        </div>
      </div>
    );
  }

  // QUESTION SCREEN
  const progressPct = ((currentIdx) / questions.length) * 100;

  return (
    <div className="h-full flex flex-col max-w-md mx-auto py-3">
      
      {/* Top Bar */}
      <div className="flex items-center gap-3 mb-2 shrink-0">
        <button 
          onClick={onExit}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-extrabold text-rose-300 hover:bg-rose-500/20 transition-all flex items-center gap-1"
        >
          <X className="w-3.5 h-3.5" />
          <span>Salir</span>
        </button>

        <div className="flex-1 h-3 bg-slate-900 rounded-full overflow-hidden border border-white/5">
          <div 
            className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <span className="text-xs font-extrabold text-indigo-300 shrink-0 flex items-center gap-1">
          <Trophy className="w-3.5 h-3.5" />
          <span>Test</span>
        </span>
      </div>

      {/* Questions Tracker Dots */}
      <div className="flex justify-center gap-1.5 mb-4 shrink-0">
        {questions.map((_, idx) => {
          let cls = 'bg-slate-800 border border-white/10';
          if (idx < answersRecord.length) {
            cls = answersRecord[idx].ok ? 'bg-emerald-500' : 'bg-rose-500';
          } else if (idx === currentIdx) {
            cls = 'bg-cyan-400 animate-pulse';
          }
          return <span key={idx} className={`w-2.5 h-2.5 rounded-full ${cls}`} />;
        })}
      </div>

      {/* Main Question Card */}
      <div className="flex-1 flex flex-col justify-center pb-4 pr-1 overflow-y-auto">
        {currentQ.type === 'choice' ? (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-white text-center leading-snug">
              {currentQ.question}
            </h2>

            <div className="grid grid-cols-1 gap-2.5">
              {(currentQ as ChoiceQuestion).options.map((opt, i) => {
                const isSelected = selectedOption === i;
                return (
                  <button
                    key={i}
                    onClick={() => handleSelectChoice(i)}
                    className={`p-3.5 rounded-2xl text-left font-bold text-sm border-2 transition-all flex items-center gap-3 ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/30 translate-y-0.5'
                        : 'bg-slate-900/80 border-white/10 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className={`w-6 h-6 rounded-lg text-center text-xs leading-6 font-extrabold border ${
                      isSelected ? 'bg-white text-indigo-900 border-white' : 'border-slate-600 text-slate-400'
                    }`}>
                      {i + 1}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-center space-y-1">
              <h2 className="font-display text-base font-bold text-white">
                {currentQ.question}
              </h2>
              <p className="text-slate-400 text-xs">Toca las fichas en orden correcto</p>
            </div>

            {/* Chosen Order Box */}
            <div className="min-h-[70px] flex flex-wrap gap-2 justify-center items-center p-3 rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900/40">
              {orderAnswer.length === 0 ? (
                <span className="text-slate-500 text-xs">Tu respuesta aparecerá aquí…</span>
              ) : (
                orderAnswer.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleOrderRemoveAnswer(item, idx)}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 border-b-2 border-indigo-800 font-extrabold text-xs text-white shadow active:translate-y-0.5"
                  >
                    {idx + 1}. {item}
                  </button>
                ))
              )}
            </div>

            {/* Available Pool */}
            <div className="flex flex-wrap gap-2 justify-center pt-2">
              {orderPool.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleOrderPickPool(item, idx)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-600 font-extrabold text-xs text-slate-200 hover:bg-slate-700 shadow"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Check / Continue Bar */}
      <div className="pt-2 shrink-0 space-y-2">
        {feedback && (
          <div className={`p-3 rounded-2xl border flex items-center gap-3 ${
            feedback.isOk 
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300' 
              : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
          }`}>
            {feedback.isOk ? <CheckCircle2 className="w-6 h-6 shrink-0" /> : <XCircle className="w-6 h-6 shrink-0" />}
            <div>
              <p className="font-display font-bold text-sm">
                {feedback.isOk ? '¡Brutal! 🚀' : 'Uy, casi.'}
              </p>
              {!feedback.isOk && (
                <p className="text-xs opacity-90">La correcta era: {feedback.correctText}</p>
              )}
            </div>
          </div>
        )}

        <button
          onClick={handleCheckAnswer}
          disabled={isCheckDisabled()}
          className={`w-full py-3.5 rounded-xl font-display font-bold text-sm uppercase tracking-wide transition-all shadow-lg border-b-4 ${
            feedback?.isChecked
              ? (feedback.isOk 
                  ? 'bg-emerald-500 border-emerald-800 text-white shadow-emerald-950/50' 
                  : 'bg-rose-500 border-rose-800 text-white shadow-rose-950/50')
              : 'bg-indigo-600 border-indigo-900 hover:bg-indigo-500 text-white disabled:opacity-40 disabled:border-b-0'
          }`}
        >
          {feedback?.isChecked ? 'Continuar →' : 'Comprobar'}
        </button>
      </div>

    </div>
  );
};
