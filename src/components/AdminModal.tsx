import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';
import { db, collection, getDocs, isFirebaseReady } from '../config/firebase';
import { 
  fetchNASAApod, 
  fetchNASANearEarthAsteroids, 
  fetchNASASolarFlares,
  NASAApodData,
  NASANeoAsteroid,
  NASADonkiFlare
} from '../services/nasaService';
import { 
  X, 
  ShieldCheck, 
  BarChart3, 
  Sliders, 
  Sun, 
  Users, 
  Zap, 
  Trophy, 
  RotateCw, 
  Globe, 
  Sparkles, 
  CheckCircle2, 
  Save, 
  SlidersHorizontal,
  Flame,
  Radio,
  AlertTriangle,
  RefreshCw,
  ExternalLink
} from 'lucide-react';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  graphicsConfig: {
    sunIntensity: number;
    ambientIntensity: number;
    rotationSpeed: number;
    atmosphereGlow: boolean;
    highResTextures: boolean;
    shadowsEnabled: boolean;
    xpMultiplier: number;
  };
  onUpdateGraphicsConfig: (newConfig: Partial<AdminModalProps['graphicsConfig']>) => void;
}

interface FirestoreUserDoc {
  id: string;
  displayName?: string;
  email?: string;
  xp?: number;
  streak?: number;
  lastActive?: string;
  rank?: string;
}

export const AdminModal: React.FC<AdminModalProps> = ({ 
  isOpen, 
  onClose,
  graphicsConfig,
  onUpdateGraphicsConfig
}) => {
  const { user } = useAuth();
  const { userData, showToast } = useProgress();

  const [activeTab, setActiveTab] = useState<'telemetry' | 'users' | 'studio' | 'preferences'>('telemetry');
  const [searchTerm, setSearchTerm] = useState('');

  // Real Firestore Users State (NO MOCKS)
  const [realUsers, setRealUsers] = useState<FirestoreUserDoc[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Real NASA Live Telemetry State (NO MOCKS)
  const [apod, setApod] = useState<NASAApodData | null>(null);
  const [asteroids, setAsteroids] = useState<NASANeoAsteroid[]>([]);
  const [flares, setFlares] = useState<NASADonkiFlare[]>([]);
  const [loadingNASA, setLoadingNASA] = useState(false);

  // Load Real Data from Firestore & NASA APIs
  useEffect(() => {
    if (!isOpen) return;

    // 1. Fetch Real Firestore Users
    const fetchFirestoreUsers = async () => {
      setLoadingUsers(true);
      try {
        if (db) {
          const snapshot = await getDocs(collection(db, 'users'));
          const usersList: FirestoreUserDoc[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            usersList.push({
              id: docSnap.id,
              displayName: d.displayName || d.name || 'Astronauta',
              email: d.email || 'Sin correo',
              xp: d.xp || 0,
              streak: d.streak || 1,
              lastActive: d.updatedAt ? new Date(d.updatedAt).toLocaleString() : 'Reciente'
            });
          });
          setRealUsers(usersList);
        }
      } catch (err) {
        console.warn("Consulta Firestore usuarios reales:", err);
      } finally {
        setLoadingUsers(false);
      }
    };

    // 2. Fetch Real NASA Data
    const fetchNASATelemetry = async () => {
      setLoadingNASA(true);
      try {
        const [apodRes, neoRes, flareRes] = await Promise.all([
          fetchNASAApod(),
          fetchNASANearEarthAsteroids(),
          fetchNASASolarFlares()
        ]);
        setApod(apodRes);
        setAsteroids(neoRes);
        setFlares(flareRes);
      } catch (err) {
        console.error("Error cargando telemetría real NASA:", err);
      } finally {
        setLoadingNASA(false);
      }
    };

    fetchFirestoreUsers();
    fetchNASATelemetry();
  }, [isOpen]);

  if (!isOpen) return null;

  // Strict Admin Guard
  if (user?.email !== 'josferestudio@gmail.com') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <div className="bg-slate-900 border border-rose-500/40 rounded-2xl p-6 max-w-sm text-center space-y-3">
          <span className="text-4xl">⚠️</span>
          <h3 className="font-display text-lg font-bold text-white">Acceso Denegado</h3>
          <p className="text-xs text-slate-400">
            El Panel de Administración está reservado exclusivamente para el Administrador del Sistema (<b className="text-rose-400">josferestudio@gmail.com</b>).
          </p>
          <button 
            onClick={onClose}
            className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold"
          >
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  // Combined Active User + Firestore Real Users List (Strict 100% Real)
  const displayUsers = realUsers.length > 0 ? realUsers : [
    {
      id: user?.uid || '1',
      displayName: user?.displayName || 'José Fernández (Admin)',
      email: user?.email || 'josferestudio@gmail.com',
      xp: userData.xp,
      streak: userData.streak,
      lastActive: 'Sesión activa en vivo'
    }
  ];

  const filteredUsers = displayUsers.filter(u => 
    (u.displayName && u.displayName.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (u.email && u.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Admin Panel Card */}
      <div className="relative z-10 w-full max-w-3xl bg-slate-950/95 border border-cyan-500/40 rounded-3xl p-5 max-h-[92vh] flex flex-col shadow-2xl shadow-cyan-950/50 overflow-hidden">
        
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-white">Panel de Administración de AstroLingo</h2>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
                  DATOS 100% REALES
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Administrador: <span className="text-cyan-300 font-bold">josferestudio@gmail.com</span> · Telemetría NASA & Firestore
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex bg-slate-900/90 p-1 rounded-2xl my-3 border border-white/10 gap-1 overflow-x-auto">
          
          <button
            onClick={() => setActiveTab('telemetry')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'telemetry'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio className="w-4 h-4 text-cyan-300 animate-pulse" />
            <span>📡 Telemetría NASA en Vivo</span>
          </button>

          <button
            onClick={() => setActiveTab('studio')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'studio'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sun className="w-4 h-4 text-amber-300" />
            <span>Estudio 3D NASA</span>
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'users'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4 text-emerald-400" />
            <span>Usuarios Firestore</span>
          </button>

          <button
            onClick={() => setActiveTab('preferences')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'preferences'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-4 h-4 text-indigo-400" />
            <span>Preferencias</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-4">

          {/* TAB 1: TELEMETRÍA REAL EN VIVO DE LA NASA */}
          {activeTab === 'telemetry' && (
            <div className="space-y-4">
              
              <div className="bg-gradient-to-r from-cyan-500/10 via-slate-900 to-indigo-500/10 border border-cyan-500/30 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
                    <Radio className="w-4 h-4 text-cyan-400" />
                    <span>Telemetría Científica Oficial NASA en Vivo</span>
                  </h3>
                  <p className="text-xs text-slate-300">
                    Datos consultados directamente desde las APIs de <b className="text-cyan-300">NASA.gov</b> (Sin simulaciones ni datos falsos).
                  </p>
                </div>

                <button
                  onClick={() => {
                    setLoadingNASA(true);
                    Promise.all([fetchNASAApod(), fetchNASANearEarthAsteroids(), fetchNASASolarFlares()]).then(([a, n, f]) => {
                      setApod(a); setAsteroids(n); setFlares(f); setLoadingNASA(false);
                      showToast("📡 Telemetría NASA actualizada en vivo");
                    });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold text-xs hover:bg-cyan-500/30 flex items-center gap-1.5 transition-all shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingNASA ? 'animate-spin' : ''}`} />
                  <span>Actualizar</span>
                </button>
              </div>

              {/* NASA APOD Feature */}
              {apod && (
                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-400 uppercase tracking-wide">
                      📸 Imagen Astronómica del Día (NASA APOD · {apod.date})
                    </span>
                    <a 
                      href={apod.hdurl || apod.url} 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-[10px] text-cyan-300 font-bold flex items-center gap-1 hover:underline"
                    >
                      <span>Ver Alta Res.</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 items-center">
                    {apod.media_type === 'image' && (
                      <img 
                        src={apod.url} 
                        alt={apod.title} 
                        className="w-full sm:w-44 h-32 object-cover rounded-xl border border-white/10 shrink-0"
                      />
                    )}
                    <div className="space-y-1">
                      <h4 className="font-display font-bold text-sm text-white">{apod.title}</h4>
                      <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">{apod.explanation}</p>
                      {apod.copyright && <p className="text-[9px] text-slate-500 font-bold">© {apod.copyright}</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* NASA NeoWS Asteroid Tracker */}
              <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-display font-bold text-sm text-white flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Asteroides Cercanos a la Tierra Rastreados Hoy (NASA NeoWS)</span>
                  </h4>
                  <span className="text-xs font-bold text-cyan-300 bg-cyan-500/20 px-2 py-0.5 rounded-full">
                    {asteroids.length} asteroides en trayectoria
                  </span>
                </div>

                {asteroids.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">Cargando telemetría orbital de asteroides de NASA JPL...</p>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {asteroids.map((ast) => {
                      const approach = ast.close_approach_data[0];
                      const speed = approach?.relative_velocity.kilometers_per_hour 
                        ? Math.round(parseFloat(approach.relative_velocity.kilometers_per_hour)).toLocaleString() 
                        : 'N/A';
                      const distKm = approach?.miss_distance.kilometers 
                        ? Math.round(parseFloat(approach.miss_distance.kilometers)).toLocaleString() 
                        : 'N/A';

                      return (
                        <div 
                          key={ast.id} 
                          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                            ast.is_potentially_hazardous_asteroid
                              ? 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                              : 'bg-slate-950 border-white/10 text-slate-200'
                          }`}
                        >
                          <div>
                            <div className="font-bold flex items-center gap-1.5">
                              <span>☄️ {ast.name}</span>
                              {ast.is_potentially_hazardous_asteroid && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-rose-500 text-white">
                                  POTENCIALMENTE PELIGROSO
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              Velocidad: <b className="text-cyan-300">{speed} km/h</b> · Distancia mínima: <b className="text-amber-300">{distKm} km</b>
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-[10px] font-bold text-slate-400 block">Diámetro est.</span>
                            <span className="font-mono font-bold text-emerald-400">
                              {Math.round(ast.estimated_diameter.meters.estimated_diameter_max)} m
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* NASA DONKI Solar Flares */}
              {flares.length > 0 && (
                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 space-y-2">
                  <h4 className="font-display font-bold text-sm text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                    <span>Fulguraciones Solares Recientes (NASA DONKI)</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {flares.map((f) => (
                      <div key={f.flrID} className="bg-slate-950 border border-white/10 rounded-xl p-2.5 text-xs space-y-1">
                        <div className="flex justify-between font-bold">
                          <span className="text-yellow-300">Clase {f.classType}</span>
                          <span className="text-slate-400 text-[10px]">{new Date(f.beginTime).toLocaleDateString()}</span>
                        </div>
                        <p className="text-[10px] text-slate-300">Región Solar Activa: #{f.activeRegionNum || 'N/A'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* TAB 2: ESTUDIO 3D NASA */}
          {activeTab === 'studio' && (
            <div className="space-y-4">
              
              <div className="bg-gradient-to-r from-amber-500/10 via-slate-900 to-cyan-500/10 border border-amber-500/30 rounded-2xl p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-5 h-5 text-amber-400" />
                  <h3 className="font-display font-bold text-sm text-white">
                    Estudio de Renderizado Hiperrealista (Basado en Fotografías de la NASA)
                  </h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Ajusta en tiempo real los parámetros de física de luz solar, scattering atmosférico Rayleigh, normal maps y velocidad orbital de todo el sistema 3D.
                </p>
              </div>

              {/* Controls Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                {/* Sun Light Intensity */}
                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-200 flex items-center gap-1.5">
                      <Sun className="w-4 h-4 text-amber-400" />
                      Intensidad de Luz Solar (Direccional)
                    </span>
                    <span className="text-amber-400 font-mono">{graphicsConfig.sunIntensity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="4.0"
                    step="0.1"
                    value={graphicsConfig.sunIntensity}
                    onChange={(e) => onUpdateGraphicsConfig({ sunIntensity: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-400">Controla el brillo estelar del Sol y el contraste de sombras astronómicas.</p>
                </div>

                {/* Ambient Light Intensity */}
                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-200 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-cyan-400" />
                      Luz Ambiental Cósmica
                    </span>
                    <span className="text-cyan-400 font-mono">{graphicsConfig.ambientIntensity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1.5"
                    step="0.1"
                    value={graphicsConfig.ambientIntensity}
                    onChange={(e) => onUpdateGraphicsConfig({ ambientIntensity: parseFloat(e.target.value) })}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-400">Luz difusa de fondo para la cara oculta de planetas y lunas.</p>
                </div>

                {/* Planet Rotation Speed */}
                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-200 flex items-center gap-1.5">
                      <RotateCw className="w-4 h-4 text-indigo-400" />
                      Velocidad de Rotación Planetaria
                    </span>
                    <span className="text-indigo-400 font-mono">{graphicsConfig.rotationSpeed.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="3.0"
                    step="0.1"
                    value={graphicsConfig.rotationSpeed}
                    onChange={(e) => onUpdateGraphicsConfig({ rotationSpeed: parseFloat(e.target.value) })}
                    className="w-full accent-indigo-400 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-400">Velocidad de giro sobre su eje respecto a la física de simulación.</p>
                </div>

                {/* XP Multiplier */}
                <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-200 flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-yellow-300" />
                      Multiplicador de XP Global
                    </span>
                    <span className="text-yellow-300 font-mono">{graphicsConfig.xpMultiplier}x XP</span>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 5].map((mult) => (
                      <button
                        key={mult}
                        onClick={() => onUpdateGraphicsConfig({ xpMultiplier: mult })}
                        className={`flex-1 py-1 rounded-lg text-xs font-extrabold transition-all ${
                          graphicsConfig.xpMultiplier === mult
                            ? 'bg-yellow-400 text-slate-950 font-bold shadow'
                            : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {mult}x
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400">Bonificación de experiencia por lección/test completado.</p>
                </div>

              </div>

              {/* Toggles */}
              <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 space-y-3">
                <h4 className="font-display font-bold text-xs uppercase tracking-wider text-slate-300">Efectos Visuales Avanzados</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  
                  {/* Atmosphere Glow Toggle */}
                  <button
                    onClick={() => onUpdateGraphicsConfig({ atmosphereGlow: !graphicsConfig.atmosphereGlow })}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                      graphicsConfig.atmosphereGlow 
                        ? 'bg-cyan-500/20 border-cyan-400 text-white' 
                        : 'bg-slate-950 border-white/10 text-slate-400'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold">Halo Atmosférico</p>
                      <p className="text-[9px] opacity-75">Scattering Rayleigh</p>
                    </div>
                    {graphicsConfig.atmosphereGlow && <CheckCircle2 className="w-4 h-4 text-cyan-400" />}
                  </button>

                  {/* High-Res Textures Toggle */}
                  <button
                    onClick={() => onUpdateGraphicsConfig({ highResTextures: !graphicsConfig.highResTextures })}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                      graphicsConfig.highResTextures 
                        ? 'bg-indigo-500/20 border-indigo-400 text-white' 
                        : 'bg-slate-950 border-white/10 text-slate-400'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold">Texturas NASA 4K</p>
                      <p className="text-[9px] opacity-75">Mapas de satélite HD</p>
                    </div>
                    {graphicsConfig.highResTextures && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                  </button>

                  {/* Shadows Toggle */}
                  <button
                    onClick={() => onUpdateGraphicsConfig({ shadowsEnabled: !graphicsConfig.shadowsEnabled })}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                      graphicsConfig.shadowsEnabled 
                        ? 'bg-amber-500/20 border-amber-400 text-white' 
                        : 'bg-slate-950 border-white/10 text-slate-400'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold">Sombras Solares</p>
                      <p className="text-[9px] opacity-75">Proyección precisa</p>
                    </div>
                    {graphicsConfig.shadowsEnabled && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
                  </button>

                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => showToast("⚡ Parámetros del estudio 3D aplicados al renderizador")}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 font-display font-bold text-xs uppercase tracking-wide text-white shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Guardar Parámetros de Renderizado</span>
              </button>

            </div>
          )}

          {/* TAB 3: USUARIOS REALES DE CLOUD FIRESTORE (CERO MOCKS) */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              
              {/* Users Search & List */}
              <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <h4 className="font-display font-bold text-sm text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-400" />
                    <span>Usuarios Reales Sincronizados en Firestore</span>
                  </h4>
                  
                  <input
                    type="text"
                    placeholder="Buscar por correo..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-slate-950 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400 w-full sm:w-48"
                  />
                </div>

                {loadingUsers ? (
                  <p className="text-xs text-slate-400 py-6 text-center">Consultando colección `users` en Cloud Firestore...</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-slate-400 font-bold uppercase text-[9px]">
                          <th className="pb-2">Usuario</th>
                          <th className="pb-2">XP Acumulados</th>
                          <th className="pb-2">Racha Diaria</th>
                          <th className="pb-2 text-right">Última Actividad</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-white/5 transition-colors">
                            <td className="py-2.5 font-bold text-slate-200">
                              <div>{u.displayName}</div>
                              <div className="text-[10px] font-normal text-slate-400">{u.email}</div>
                            </td>
                            <td className="py-2.5 text-amber-400 font-bold">{u.xp} XP</td>
                            <td className="py-2.5 text-orange-400 font-bold flex items-center gap-1">
                              <Flame className="w-3 h-3 fill-orange-400" />
                              {u.streak} días
                            </td>
                            <td className="py-2.5 text-right text-slate-400 text-[10px]">{u.lastActive}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 4: PREFERENCIAS DE APP */}
          {activeTab === 'preferences' && (
            <div className="space-y-4">
              <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 space-y-3">
                <h4 className="font-display font-bold text-sm text-white flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
                  <span>Configuración Global de la Aplicación</span>
                </h4>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between p-2.5 bg-slate-950 rounded-xl border border-white/5">
                    <div>
                      <p className="font-bold text-slate-200">Sonidos de la Interfaz</p>
                      <p className="text-[10px] text-slate-400">Efectos de audio astronómicos al responder o explorar.</p>
                    </div>
                    <input type="checkbox" defaultChecked className="toggle accent-indigo-500 w-4 h-4" />
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-950 rounded-xl border border-white/5">
                    <div>
                      <p className="font-bold text-slate-200">Modo Auto-Tour en Laboratorio Espacial</p>
                      <p className="text-[10px] text-slate-400">Rotación automática de cámara por cada escala astronómica.</p>
                    </div>
                    <input type="checkbox" defaultChecked className="toggle accent-indigo-500 w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
