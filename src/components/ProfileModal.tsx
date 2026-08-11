import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';
import { getAstronautRank, formatDate } from '../utils/streak';
import { isFirebaseReady, getStoredFirebaseConfig, initFirebase } from '../config/firebase';
import { X, User, TrendingUp, Settings, LogOut, CheckCircle, ShieldAlert, Zap, Star, Flame, Trophy, Key, AlertCircle } from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAdmin?: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, onOpenAdmin }) => {
  const { 
    user, 
    isCloud, 
    authError, 
    setAuthError, 
    signInWithGoogle, 
    signInWithEmail, 
    signUpWithEmail, 
    signInGuest, 
    signOut 
  } = useAuth();
  
  const { userData, totalStars, maxStars, resetProgress, showToast } = useProgress();

  const [activeTab, setActiveTab] = useState<'profile' | 'evolutions' | 'settings'>('profile');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [loadingAction, setLoadingAction] = useState(false);

  // Custom Firebase config state
  const [customApiKey, setCustomApiKey] = useState(() => getStoredFirebaseConfig().apiKey || '');
  const [customAuthDomain, setCustomAuthDomain] = useState(() => getStoredFirebaseConfig().authDomain || '');
  const [customProjectId, setCustomProjectId] = useState(() => getStoredFirebaseConfig().projectId || '');

  if (!isOpen) return null;

  const rank = getAstronautRank(userData.xp);
  const testsDoneCount = Object.values(userData.lessons).filter(l => l.testDone).length;
  const isAdmin = user?.email === 'josferestudio@gmail.com';

  const handleGoogleSignIn = async () => {
    setLoadingAction(true);
    try {
      await signInWithGoogle();
      showToast("¡Sesión iniciada con Google!");
    } catch (e) {
      // Auth error is captured in context
    } finally {
      setLoadingAction(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAction(true);
    try {
      if (authMode === 'register') {
        if (!nameInput.trim()) {
          setAuthError('Escribe tu nombre de astronauta');
          setLoadingAction(false);
          return;
        }
        await signUpWithEmail(nameInput.trim(), emailInput.trim(), passInput);
        showToast("¡Cuenta de astronauta creada!");
      } else {
        await signInWithEmail(emailInput.trim(), passInput);
        showToast("¡Bienvenido de nuevo!");
      }
    } catch (err) {
      // Handled in context
    } finally {
      setLoadingAction(false);
    }
  };

  const handleSaveFirebaseConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const config = {
      apiKey: customApiKey.trim(),
      authDomain: customAuthDomain.trim(),
      projectId: customProjectId.trim(),
      storageBucket: `${customProjectId.trim()}.appspot.com`,
      messagingSenderId: "",
      appId: ""
    };
    localStorage.setItem('astrolingo_firebase_config', JSON.stringify(config));
    initFirebase(config);
    showToast("⚙️ Configuración guardada. Recargando...");
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative z-10 w-full max-w-md bg-slate-950/95 border border-indigo-500/30 rounded-t-3xl sm:rounded-3xl p-5 max-h-[90vh] flex flex-col shadow-2xl shadow-indigo-950 overflow-hidden">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{rank.icon}</span>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Perfil de Astronauta</h2>
              <p className="text-[10px] text-cyan-300 font-semibold">{rank.title}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex bg-slate-900/80 p-1 rounded-xl my-3 border border-white/5">
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'profile'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Cuenta</span>
          </button>

          <button
            onClick={() => setActiveTab('evolutions')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'evolutions'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Evolución</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'settings'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Config</span>
            </button>
          )}
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-4">
          
          {/* TAB 1: MI CUENTA */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              
              {/* User Avatar Card */}
              <div className="bg-gradient-to-br from-slate-900/90 to-indigo-950/50 border border-indigo-500/20 rounded-2xl p-4 text-center relative overflow-hidden">
                <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 p-1 shadow-lg shadow-indigo-500/20 mb-3">
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-3xl font-display font-bold">
                      {user?.displayName ? user.displayName[0].toUpperCase() : '👤'}
                    </div>
                  )}
                </div>

                <h3 className="font-display font-bold text-white text-base">
                  {user?.displayName || 'Astronauta Invitado'}
                </h3>
                <p className="text-xs text-slate-400">
                  {user?.email || (user?.isAnonymous ? 'Modo Anónimo Local' : 'Cuenta de Astronauta')}
                </p>

                <div className="mt-2 flex flex-col items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold border bg-indigo-500/10 text-indigo-300 border-indigo-400/30">
                    {isCloud && !user?.isAnonymous ? (
                      <>
                        <CheckCircle className="w-3 h-3 text-emerald-400" />
                        <span>Sincronizado en tiempo real con Firebase</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="w-3 h-3 text-amber-400" />
                        <span>Progreso guardado localmente</span>
                      </>
                    )}
                  </div>

                  {isAdmin && onOpenAdmin && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenAdmin();
                      }}
                      className="w-full mt-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-cyan-400 text-slate-950 font-extrabold text-xs shadow-md flex items-center justify-center gap-2 hover:from-amber-300 hover:to-cyan-300 transition-all"
                    >
                      <span>👑 Abrir Panel de Control de Administración</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Authentication Form if Guest or Logged Out */}
              {(!isCloud || user?.isAnonymous) && (
                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 space-y-3">
                  <div className="text-center">
                    <h4 className="font-display font-bold text-sm text-white">Guarda tu evolución en la nube</h4>
                    <p className="text-xs text-slate-400">Inicia sesión para sincronizar tus avances entre dispositivos.</p>
                  </div>

                  {/* Google OAuth Button */}
                  <button
                    onClick={handleGoogleSignIn}
                    disabled={loadingAction}
                    className="w-full py-2.5 px-4 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 disabled:opacity-50"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>Continuar con Google</span>
                  </button>

                  <div className="flex items-center gap-2 my-2 text-slate-500 text-[10px] uppercase font-bold">
                    <div className="flex-1 h-px bg-white/10"></div>
                    <span>o con email</span>
                    <div className="flex-1 h-px bg-white/10"></div>
                  </div>

                  {/* Email Login/Register Switch */}
                  <div className="flex bg-slate-950 p-1 rounded-xl">
                    <button
                      onClick={() => setAuthMode('login')}
                      className={`flex-1 py-1 text-xs font-bold rounded-lg transition-colors ${
                        authMode === 'login' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      Iniciar sesión
                    </button>
                    <button
                      onClick={() => setAuthMode('register')}
                      className={`flex-1 py-1 text-xs font-bold rounded-lg transition-colors ${
                        authMode === 'register' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      Crear cuenta
                    </button>
                  </div>

                  <form onSubmit={handleEmailAuth} className="space-y-2.5">
                    {authMode === 'register' && (
                      <input
                        type="text"
                        placeholder="Nombre de astronauta"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-400 outline-none"
                      />
                    )}

                    <input
                      type="email"
                      placeholder="Correo electrónico"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-400 outline-none"
                    />

                    <input
                      type="password"
                      placeholder="Contraseña (mín. 6 caracteres)"
                      value={passInput}
                      onChange={(e) => setPassInput(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-400 outline-none"
                    />

                    {authError && (
                      <div className="flex items-center gap-1.5 p-2 rounded-lg bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{authError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loadingAction}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 font-display font-bold text-xs uppercase tracking-wide text-white shadow-lg active:scale-95 disabled:opacity-50"
                    >
                      {authMode === 'register' ? 'Registrarme 🚀' : 'Entrar 🚀'}
                    </button>
                  </form>

                  <button
                    onClick={signInGuest}
                    className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-bold transition-all"
                  >
                    👽 Continuar como Invitado
                  </button>
                </div>
              )}

              {/* Sign Out Button if Logged In */}
              {isCloud && !user?.isAnonymous && (
                <button
                  onClick={async () => {
                    await signOut();
                    showToast("Sesión cerrada");
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-300 text-xs font-extrabold flex items-center justify-center gap-2 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Cerrar sesión de astronauta</span>
                </button>
              )}

            </div>
          )}

          {/* TAB 2: EVOLUCIÓN & ESTADÍSTICAS */}
          {activeTab === 'evolutions' && (
            <div className="space-y-4">
              
              {/* Quick Metrics Grid */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-900/80 border border-amber-400/30 rounded-2xl p-3 text-center">
                  <div className="flex justify-center text-amber-400 mb-1"><Zap className="w-5 h-5 fill-amber-400" /></div>
                  <p className="font-display text-lg font-bold text-amber-400">{userData.xp}</p>
                  <p className="text-[9px] font-bold text-slate-400">XP TOTAL</p>
                </div>

                <div className="bg-slate-900/80 border border-yellow-300/30 rounded-2xl p-3 text-center">
                  <div className="flex justify-center text-yellow-300 mb-1"><Star className="w-5 h-5 fill-yellow-300" /></div>
                  <p className="font-display text-lg font-bold text-yellow-300">{totalStars()}/{maxStars()}</p>
                  <p className="text-[9px] font-bold text-slate-400">ESTRELLAS</p>
                </div>

                <div className="bg-slate-900/80 border border-emerald-400/30 rounded-2xl p-3 text-center">
                  <div className="flex justify-center text-emerald-400 mb-1"><Trophy className="w-5 h-5" /></div>
                  <p className="font-display text-lg font-bold text-emerald-400">{testsDoneCount}</p>
                  <p className="text-[9px] font-bold text-slate-400">TESTS GANADOS</p>
                </div>
              </div>

              {/* Rank Progress Bar */}
              <div className="bg-slate-900/80 border border-indigo-500/20 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-300">Rango actual: <b className="text-cyan-300">{rank.title}</b></span>
                  <span className="text-indigo-400">{userData.xp} / 600 XP</span>
                </div>
                <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (userData.xp / 600) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Timeline of Evolutions */}
              <div className="space-y-2">
                <h4 className="font-display font-bold text-xs uppercase tracking-wider text-slate-400">
                  📜 Historial de Evolución del Astronauta
                </h4>

                {(!userData.evolutions || userData.evolutions.length === 0) ? (
                  <div className="text-center py-6 text-slate-500 text-xs bg-slate-900/40 rounded-2xl border border-white/5">
                    Aún no hay registros de evolución. ¡Completa tu primera lección! 🚀
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {userData.evolutions.map((evo) => (
                      <div key={evo.id} className="bg-slate-900/70 border border-white/5 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">
                            {evo.type === 'test_completed' ? '🏆' : '🎯'}
                          </span>
                          <div>
                            <p className="font-bold text-slate-200">{evo.title}</p>
                            <p className="text-[10px] text-slate-400">
                              {formatDate(evo.timestamp)} {evo.score ? `· Aciertos: ${evo.score}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="font-display font-bold text-amber-400 text-xs">+{evo.xpEarned} XP</span>
                          {evo.stars && (
                            <p className="text-[10px] text-yellow-300">
                              {'⭐'.repeat(evo.stars)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 3: CONFIGURACIÓN FIREBASE & AVANZADO (SOLO ADMIN) */}
          {activeTab === 'settings' && isAdmin && (
            <div className="space-y-4">
              <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Key className="w-4 h-4 text-cyan-400" />
                  <h4 className="font-display font-bold text-sm text-white">Configuración de Firebase</h4>
                </div>
                
                <p className="text-xs text-slate-400 leading-relaxed">
                  {isFirebaseReady() 
                    ? "☁️ Firebase está conectado y activo." 
                    : "⚠️ Ingresa la clave de tu proyecto Firebase Console para habilitar la autenticación real en la nube."}
                </p>

                <form onSubmit={handleSaveFirebaseConfig} className="space-y-2.5 pt-1">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">API Key (apiKey)</label>
                    <input
                      type="text"
                      value={customApiKey}
                      onChange={(e) => setCustomApiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-indigo-400 outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Auth Domain (authDomain)</label>
                    <input
                      type="text"
                      value={customAuthDomain}
                      onChange={(e) => setCustomAuthDomain(e.target.value)}
                      placeholder="mi-proyecto.firebaseapp.com"
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-indigo-400 outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Project ID (projectId)</label>
                    <input
                      type="text"
                      value={customProjectId}
                      onChange={(e) => setCustomProjectId(e.target.value)}
                      placeholder="mi-proyecto-id"
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-indigo-400 outline-none font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-display font-bold text-xs uppercase tracking-wide text-white transition-all shadow"
                  >
                    Guardar Configuración ⚙️
                  </button>
                </form>
              </div>

              {/* Reset Local Data */}
              <div className="pt-2">
                <button
                  onClick={() => {
                    if (confirm("¿Estás seguro de reiniciar todo tu progreso local?")) {
                      resetProgress();
                      onClose();
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-900 border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-bold transition-all"
                >
                  Reiniciar progreso local
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
