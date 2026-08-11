import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { db, doc, setDoc, getDoc } from '../config/firebase';
import { UserData, LessonProgress, EvolutionEntry } from '../types';
import { LESSONS } from '../data/lessonsData';
import { checkStreak } from '../utils/streak';

interface ProgressContextType {
  userData: UserData;
  lessonProg: (id: number) => LessonProgress;
  lessonUnlocked: (id: number) => boolean;
  completeStep: (lessonId: number) => void;
  finishTest: (lessonId: number, score: number, total: number) => { stars: number; xpGained: number; isFirstCompletion: boolean };
  totalStars: () => number;
  maxStars: () => number;
  toastMsg: string | null;
  showToast: (msg: string) => void;
  resetProgress: () => void;
}

const DEFAULT_USER_DATA: UserData = {
  xp: 0,
  streak: 1,
  lastDay: null,
  lessons: {},
  evolutions: []
};

const ProgressContext = createContext<ProgressContextType | undefined>(undefined);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isCloud } = useAuth();
  const [userData, setUserData] = useState<UserData>(DEFAULT_USER_DATA);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const dataKey = useCallback(() => {
    return 'al_data_' + (user?.uid || 'guest');
  }, [user]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // Guardar datos en Firestore y/o LocalStorage
  const persistData = useCallback(async (data: UserData) => {
    const key = dataKey();
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn("LocalStorage save error", e);
    }

    if (isCloud && db && user?.uid && !user.isAnonymous) {
      try {
        await setDoc(doc(db, 'users', user.uid), data, { merge: true });
      } catch (err) {
        console.warn("Firestore save error", err);
      }
    }
  }, [dataKey, isCloud, user]);

  // Cargar datos
  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      let loadedData: UserData | null = null;

      // 1. Intentar Firestore si hay nube
      if (isCloud && db && user?.uid && !user.isAnonymous) {
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          if (snap.exists()) {
            loadedData = snap.data() as UserData;
          }
        } catch (e) {
          console.warn("Firestore load error, falling back to local", e);
        }
      }

      // 2. Fallback a LocalStorage si no había data en Firestore
      if (!loadedData) {
        try {
          const raw = localStorage.getItem(dataKey());
          if (raw) loadedData = JSON.parse(raw);
        } catch (e) {
          console.warn("LocalStorage parse error", e);
        }
      }

      if (!loadedData) {
        loadedData = { ...DEFAULT_USER_DATA };
      }

      // Validar estructuras
      loadedData.lessons = loadedData.lessons || {};
      loadedData.evolutions = loadedData.evolutions || [];

      // Verificar Racha
      const streakResult = checkStreak(loadedData.lastDay, loadedData.streak);
      loadedData.streak = streakResult.streak;
      loadedData.lastDay = streakResult.lastDay;

      if (isMounted) {
        setUserData(loadedData);
        persistData(loadedData);
      }
    };

    load();

    return () => { isMounted = false; };
  }, [user, isCloud, dataKey, persistData]);

  const lessonProg = (id: number): LessonProgress => {
    if (!userData.lessons[id]) {
      return { steps: 0, testDone: false, stars: 0 };
    }
    return userData.lessons[id];
  };

  const lessonUnlocked = (id: number): boolean => {
    if (id === 1) return true;
    const prevProg = lessonProg(id - 1);
    return prevProg.testDone;
  };

  const completeStep = (lessonId: number) => {
    setUserData((prev) => {
      const current = prev.lessons[lessonId] || { steps: 0, testDone: false, stars: 0 };
      const lessonDef = LESSONS.find((l) => l.id === lessonId);
      const maxSteps = lessonDef ? lessonDef.steps.length : 4;
      
      const newSteps = Math.min(maxSteps, current.steps + 1);
      const newXp = prev.xp + 10;
      
      const updatedLessons = {
        ...prev.lessons,
        [lessonId]: { ...current, steps: newSteps }
      };

      const newEvolutions: EvolutionEntry[] = [...(prev.evolutions || [])];
      if (newSteps === maxSteps && current.steps < maxSteps) {
        showToast('🎯 ¡Test desbloqueado!');
        newEvolutions.unshift({
          id: 'evo_' + Date.now(),
          timestamp: Date.now(),
          dateStr: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
          type: 'lesson_finished',
          title: `Lección ${lessonId}: ${lessonDef?.title || 'Completada'}`,
          xpEarned: 10
        });
      }

      const updated = {
        ...prev,
        xp: newXp,
        lessons: updatedLessons,
        evolutions: newEvolutions
      };

      persistData(updated);
      return updated;
    });
  };

  const finishTest = (lessonId: number, score: number, total: number) => {
    const pct = score / total;
    const stars = pct >= 0.99 ? 3 : pct >= 0.6 ? 2 : 1;
    const xpGained = score * 15 + 10;

    let isFirstCompletion = false;

    setUserData((prev) => {
      const current = prev.lessons[lessonId] || { steps: 0, testDone: false, stars: 0 };
      isFirstCompletion = !current.testDone;

      const newStars = Math.max(current.stars || 0, stars);
      const updatedLessons = {
        ...prev.lessons,
        [lessonId]: { ...current, testDone: true, stars: newStars }
      };

      const lessonDef = LESSONS.find((l) => l.id === lessonId);
      const newEvolutions: EvolutionEntry[] = [
        {
          id: 'evo_' + Date.now(),
          timestamp: Date.now(),
          dateStr: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
          type: 'test_completed',
          title: `Test ${lessonId}: ${lessonDef?.title || ''}`,
          score: `${score}/${total}`,
          stars,
          xpEarned: xpGained
        },
        ...(prev.evolutions || [])
      ];

      const updated = {
        ...prev,
        xp: prev.xp + xpGained,
        lessons: updatedLessons,
        evolutions: newEvolutions
      };

      persistData(updated);
      return updated;
    });

    return { stars, xpGained, isFirstCompletion };
  };

  const totalStars = () => {
    return Object.values(userData.lessons).reduce((acc, l) => acc + (l.stars || 0), 0);
  };

  const maxStars = () => LESSONS.length * 3;

  const resetProgress = () => {
    const empty = { ...DEFAULT_USER_DATA };
    setUserData(empty);
    persistData(empty);
    showToast("Progreso reiniciado");
  };

  return (
    <ProgressContext.Provider value={{
      userData,
      lessonProg,
      lessonUnlocked,
      completeStep,
      finishTest,
      totalStars,
      maxStars,
      toastMsg,
      showToast,
      resetProgress
    }}>
      {children}
    </ProgressContext.Provider>
  );
};

export const useProgress = () => {
  const context = useContext(ProgressContext);
  if (!context) throw new Error("useProgress debe usarse dentro de ProgressProvider");
  return context;
};
