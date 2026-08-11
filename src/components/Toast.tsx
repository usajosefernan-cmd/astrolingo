import React from 'react';
import { useProgress } from '../context/ProgressContext';

export const Toast: React.FC = () => {
  const { toastMsg } = useProgress();

  if (!toastMsg) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 border border-cyan-400/40 backdrop-blur-xl px-5 py-2.5 rounded-2xl shadow-2xl text-sm font-extrabold text-cyan-200 animate-bounce flex items-center gap-2 pointer-events-none">
      <span>🚀</span>
      <span>{toastMsg}</span>
    </div>
  );
};
