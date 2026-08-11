import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LEVELS_CONFIG, SPACE_INFO } from '../data/exploreData';
import { SpaceObjectInfo } from '../types';
import { loadNASATexture, createAtmosphereGlow } from '../utils/nasaTextures';
import { X, Play, Pause, ChevronUp, ChevronDown, ArrowLeft, Sparkles, Zap } from 'lucide-react';

interface SpaceLabViewProps {
  onBackToLearn: () => void;
  graphicsConfig?: {
    sunIntensity: number;
    ambientIntensity: number;
    rotationSpeed: number;
    atmosphereGlow: boolean;
    highResTextures: boolean;
    shadowsEnabled: boolean;
    xpMultiplier: number;
  };
}

export const SpaceLabView: React.FC<SpaceLabViewProps> = ({ onBackToLearn, graphicsConfig }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  
  const [showBriefing, setShowBriefing] = useState(true);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [isWarping, setIsWarping] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(true);
  const [activeObjInfo, setActiveObjInfo] = useState<SpaceObjectInfo | null>(null);
  const [isTourActive, setIsTourActive] = useState(false);

  // References for Three.js state
  const threeState = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    clock: THREE.Clock;
    updaters: ((t: number, dt: number) => void)[];
    clickables: THREE.Mesh[];
    introAnimation: { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number } | null;
  } | null>(null);

  // Textures and Glows cache
  const glowTexRef = useRef<THREE.CanvasTexture | null>(null);

  const makeGlowTexture = () => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.4)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  };

  const addGlow = (size: number, color: THREE.ColorRepresentation, opacity = 1) => {
    if (!glowTexRef.current) glowTexRef.current = makeGlowTexture();
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexRef.current, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.set(size, size, 1);
    return s;
  };

  const makeLabel = (text: string, opts: { scale?: number; bg?: string; color?: string } = {}) => {
    const scale = opts.scale || 1, fs = 40, pad = 26;
    const c = document.createElement('canvas'); let ctx = c.getContext('2d')!;
    ctx.font = `800 ${fs}px Nunito, Arial, sans-serif`; const tw = ctx.measureText(text).width;
    c.width = Math.ceil(tw + pad * 2); c.height = Math.ceil(fs * 1.7); ctx = c.getContext('2d')!;
    ctx.font = `800 ${fs}px Nunito, Arial, sans-serif`;
    const w = c.width, h = c.height, r = h / 2;
    ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(w - r, 0); ctx.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(r, h); ctx.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
    ctx.fillStyle = opts.bg || 'rgba(15,23,42,0.78)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = opts.color || '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, w / 2, h / 2 + 2);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    const k = 0.021 * scale;
    sp.scale.set(w * k, h * k, 1);
    return sp;
  };

  const addClickProxy = (parent: THREE.Object3D, radius: number, info: SpaceObjectInfo, pos?: THREE.Vector3) => {
    const proxy = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    proxy.userData.info = info;
    if (pos) proxy.position.copy(pos);
    parent.add(proxy);
    if (threeState.current) threeState.current.clickables.push(proxy);
    return proxy;
  };

  const setCamera = (pos: THREE.Vector3, minD: number, maxD: number) => {
    if (!threeState.current) return;
    const { controls, camera } = threeState.current;
    controls.minDistance = minD; controls.maxDistance = maxD; controls.target.set(0, 0, 0);
    const start = pos.clone().multiplyScalar(1.8); camera.position.copy(start);
    threeState.current.introAnimation = { from: start, to: pos.clone(), t: 0, dur: 1.6 };
    controls.update();
  };

  const clearScene = () => {
    if (!threeState.current) return;
    const { scene } = threeState.current;
    threeState.current.updaters = [];
    threeState.current.introAnimation = null;
    threeState.current.clickables = [];
    scene.traverse((o: any) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => m.dispose());
    });
    while (scene.children.length) scene.remove(scene.children[0]);
  };

  const addStars = (count: number, spread: number, size = 0.3, opacity = 0.8, color = 0xffffff) => {
    if (!threeState.current) return;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = spread * (0.55 + Math.random() * 0.45), th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th); pos[i * 3 + 2] = r * Math.cos(ph);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false }));
    threeState.current.scene.add(p);
  };

  // Build functions for the 8 levels
  const levelBuilders: Record<string, () => void> = {
    earth: () => {
      if (!threeState.current) return;
      const { scene, updaters } = threeState.current;

      const sunPower = graphicsConfig?.sunIntensity || 2.5;
      const ambientPower = graphicsConfig?.ambientIntensity || 0.6;
      const rotMult = graphicsConfig?.rotationSpeed || 1.0;

      // 1. Photorealistic NASA Earth Mesh (Blue Marble + Specular Water + Terrain Normal)
      const earthMat = new THREE.MeshStandardMaterial({
        map: loadNASATexture('earthDay'),
        roughnessMap: loadNASATexture('earthSpecular'),
        normalMap: loadNASATexture('earthNormal'),
        roughness: 0.65,
        metalness: 0.05
      });
      const earth = new THREE.Mesh(new THREE.SphereGeometry(2, 96, 96), earthMat);
      earth.rotation.z = THREE.MathUtils.degToRad(23.44); // Real Earth axial tilt
      earth.castShadow = true;
      earth.receiveShadow = true;
      scene.add(earth);

      // 2. Rayleigh Atmospheric Glow Halo
      if (graphicsConfig?.atmosphereGlow !== false) {
        earth.add(createAtmosphereGlow(0x3a82ee, 0.55, 1.05));
      }

      // 3. Earth Independent Cloud Cover Layer
      const cloudsMat = new THREE.MeshStandardMaterial({
        map: loadNASATexture('earthClouds'),
        transparent: true,
        opacity: 0.52,
        blending: THREE.NormalBlending,
        depthWrite: false
      });
      const clouds = new THREE.Mesh(new THREE.SphereGeometry(2.03, 96, 96), cloudsMat);
      earth.add(clouds);

      addClickProxy(scene, 2.4, SPACE_INFO.earth);

      // 4. Photorealistic NASA Lunar Surface Mesh (LROC Albedo + LOLA Topography Bump Map)
      const moonMat = new THREE.MeshStandardMaterial({
        map: loadNASATexture('moon'),
        bumpMap: loadNASATexture('moon'),
        bumpScale: 0.04,
        roughness: 0.88,
        metalness: 0.05
      });
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.54, 64, 64), moonMat);
      moon.rotation.z = THREE.MathUtils.degToRad(6.68); // Real Moon axial tilt
      moon.castShadow = true;
      moon.receiveShadow = true;
      scene.add(moon); addClickProxy(moon, 0.9, SPACE_INFO.moon);

      // 5. Sun Directional Light Source (5778 K color temperature)
      const dl = new THREE.DirectionalLight(0xfff8ee, sunPower);
      dl.position.set(9, 4, 7);
      dl.castShadow = true;
      scene.add(dl);
      scene.add(new THREE.AmbientLight(0x1a2836, ambientPower));

      addStars(3500, 160, 0.35); addStars(400, 160, 0.7, 0.6, 0xaaccff);

      let ma = 0;
      updaters.push((_, dt) => {
        earth.rotation.y += dt * 0.08 * rotMult;
        clouds.rotation.y += dt * 0.11 * rotMult; // Clouds drift independently
        ma += dt * 0.1 * rotMult;
        moon.position.set(Math.cos(ma) * 5.8, 0.5, Math.sin(ma) * 5.8);
        moon.rotation.y += dt * 0.04 * rotMult;
      });
      setCamera(new THREE.Vector3(0, 1.2, 6.4), 3, 40);
    },
    solar: () => {
      if (!threeState.current) return;
      const { scene, updaters } = threeState.current;
      const sunPower = graphicsConfig?.sunIntensity || 2.5;

      const sunMat = new THREE.MeshBasicMaterial({ map: loadNASATexture('sun') });
      const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(2.4, 64, 64), sunMat);
      sunMesh.add(addGlow(12, 0xffaa00, 0.9));
      scene.add(sunMesh); addClickProxy(sunMesh, 3.2, SPACE_INFO.sun);

      const sl = new THREE.PointLight(0xfffaed, sunPower * 2, 400);
      scene.add(sl);
      scene.add(new THREE.AmbientLight(0x223344, 0.4));

      const pData = [
        { key: 'mercury', r: 0.22, d: 4.2, sp: 0.9, info: SPACE_INFO.mercury, texKey: 'mercury' as const },
        { key: 'venus', r: 0.45, d: 6.5, sp: 0.6, info: SPACE_INFO.venus, texKey: 'venus' as const },
        { key: 'earth', r: 0.48, d: 9.5, sp: 0.4, info: SPACE_INFO.earth, texKey: 'earthDay' as const },
        { key: 'mars', r: 0.32, d: 13.0, sp: 0.3, info: SPACE_INFO.mars, texKey: 'mars' as const },
        { key: 'jupiter', r: 1.2, d: 18.5, sp: 0.18, info: SPACE_INFO.jupiter, texKey: 'jupiter' as const },
        { key: 'saturn', r: 0.95, d: 24.5, sp: 0.12, info: SPACE_INFO.saturn, hasRings: true, texKey: 'saturn' as const },
        { key: 'uranus', r: 0.65, d: 30.0, sp: 0.08, info: SPACE_INFO.uranus, texKey: 'uranus' as const },
        { key: 'neptune', r: 0.62, d: 35.0, sp: 0.06, info: SPACE_INFO.neptune, texKey: 'neptune' as const }
      ];

      pData.forEach((pd) => {
        const oMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 });
        const oGeom = new THREE.BufferGeometry();
        const pts: number[] = [];
        for (let i = 0; i <= 128; i++) {
          const a = (i / 128) * Math.PI * 2;
          pts.push(Math.cos(a) * pd.d, 0, Math.sin(a) * pd.d);
        }
        oGeom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        scene.add(new THREE.Line(oGeom, oMat));

        const mat = new THREE.MeshStandardMaterial({ map: loadNASATexture(pd.texKey), roughness: 0.7 });
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(pd.r, 48, 48), mat);
        scene.add(mesh); addClickProxy(mesh, pd.r * 1.5, pd.info);

        if (pd.hasRings) {
          const rGeom = new THREE.RingGeometry(pd.r * 1.3, pd.r * 2.3, 64);
          const rMat = new THREE.MeshStandardMaterial({ map: loadNASATexture('saturnRing'), side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
          const ring = new THREE.Mesh(rGeom, rMat);
          ring.rotation.x = Math.PI / 2.3;
          mesh.add(ring);
        }

        let angle = Math.random() * Math.PI * 2;
        updaters.push((_, dt) => {
          angle += dt * pd.sp * 0.15;
          mesh.position.set(Math.cos(angle) * pd.d, 0, Math.sin(angle) * pd.d);
          mesh.rotation.y += dt * 0.5;
        });
      });

      addStars(4000, 300, 0.4);
      setCamera(new THREE.Vector3(0, 18, 38), 5, 120);
    },
    heliosphere: () => {
      if (!threeState.current) return;
      const { scene, updaters } = threeState.current;

      const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(0.8, 32, 32), new THREE.MeshBasicMaterial({ color: 0xffdd66 }));
      sunMesh.add(addGlow(6, 0xffaa00, 1));
      scene.add(sunMesh); addClickProxy(sunMesh, 1.2, SPACE_INFO.heliosphere);

      const bubbleGeom = new THREE.SphereGeometry(12, 64, 64);
      const bubbleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.12, wireframe: true });
      const bubble = new THREE.Mesh(bubbleGeom, bubbleMat);
      scene.add(bubble);

      const label = makeLabel('Heliosfera (Burbuja Solar)', { color: '#38bdf8' });
      label.position.set(0, 13.5, 0);
      scene.add(label);

      addStars(3000, 200, 0.4);
      updaters.push((_, dt) => { bubble.rotation.y += dt * 0.03; });
      setCamera(new THREE.Vector3(0, 10, 24), 4, 60);
    },
    neighbors: () => {
      if (!threeState.current) return;
      const { scene, updaters } = threeState.current;

      const stars = [
        { name: 'Sol', pos: new THREE.Vector3(0, 0, 0), color: 0xffdd66, size: 0.7, info: SPACE_INFO.sun },
        { name: 'Próxima Centauri', pos: new THREE.Vector3(6, 0.5, -2), color: 0xff6644, size: 0.4, info: SPACE_INFO.proxima },
        { name: 'Alfa Centauri A', pos: new THREE.Vector3(6.5, 0.8, -2.2), color: 0xfffaaa, size: 0.65, info: SPACE_INFO.alphacentauri },
        { name: 'Sirio', pos: new THREE.Vector3(-8, 3, 5), color: 0xaaccff, size: 0.9, info: SPACE_INFO.sirius },
        { name: 'Estrella de Barnard', pos: new THREE.Vector3(1, -2, 7), color: 0xff5533, size: 0.35, info: SPACE_INFO.barnard },
        { name: 'Épsilon Eridani', pos: new THREE.Vector3(7, 5, 8), color: 0xffaa44, size: 0.55, info: SPACE_INFO.eridani }
      ];

      stars.forEach((s) => {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(s.size, 32, 32), new THREE.MeshBasicMaterial({ color: s.color }));
        mesh.position.copy(s.pos);
        mesh.add(addGlow(s.size * 5, s.color, 0.95));
        scene.add(mesh); addClickProxy(mesh, s.size * 1.8, s.info, s.pos);

        const lbl = makeLabel(`${s.name} (${s.info.distance})`, { scale: 0.8 });
        lbl.position.copy(s.pos).add(new THREE.Vector3(0, s.size + 0.6, 0));
        scene.add(lbl);
      });

      addStars(4500, 300, 0.4);
      updaters.push((t) => { scene.rotation.y = Math.sin(t * 0.05) * 0.08; });
      setCamera(new THREE.Vector3(0, 6, 22), 5, 70);
    },
    milkyway: () => {
      if (!threeState.current) return;
      const { scene, updaters } = threeState.current;

      const numStars = 45000;
      const pos = new Float32Array(numStars * 3);
      const cols = new Float32Array(numStars * 3);
      const c1 = new THREE.Color(0xffda9e), c2 = new THREE.Color(0x60a5fa), c3 = new THREE.Color(0xf472b6);

      for (let i = 0; i < numStars; i++) {
        const arm = i % 4;
        const rad = Math.pow(Math.random(), 1.5) * 16;
        const angle = rad * 0.45 + arm * (Math.PI / 2) + (Math.random() - 0.5) * 0.4;
        const x = Math.cos(angle) * rad + (Math.random() - 0.5) * 0.6;
        const z = Math.sin(angle) * rad + (Math.random() - 0.5) * 0.6;
        const y = (Math.random() - 0.5) * Math.exp(-rad * 0.15) * 1.8;

        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
        const mixCol = Math.random() > 0.6 ? c2 : (Math.random() > 0.3 ? c1 : c3);
        cols[i * 3] = mixCol.r; cols[i * 3 + 1] = mixCol.g; cols[i * 3 + 2] = mixCol.b;
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geom.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const pMat = new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false });
      const galaxy = new THREE.Points(geom, pMat);
      scene.add(galaxy); addClickProxy(galaxy, 14, SPACE_INFO.milkyway);

      const coreGlow = addGlow(9, 0xffeaaf, 1);
      scene.add(coreGlow);

      const sunMarker = makeLabel('📍 El Sol aquí', { scale: 0.75, bg: 'rgba(234,179,8,0.85)', color: '#000000' });
      sunMarker.position.set(5.5, 0.4, 3);
      scene.add(sunMarker);

      addStars(2000, 200, 0.5);
      updaters.push((_, dt) => { galaxy.rotation.y += dt * 0.04; });
      setCamera(new THREE.Vector3(0, 18, 22), 6, 60);
    },
    localgroup: () => {
      if (!threeState.current) return;
      const { scene, updaters } = threeState.current;

      const galaxies = [
        { name: 'Vía Láctea', pos: new THREE.Vector3(0, 0, 0), size: 2.2, color: 0x60a5fa, info: SPACE_INFO.milkyway },
        { name: 'Andrómeda (M31)', pos: new THREE.Vector3(-9, 1.5, -4), size: 2.8, color: 0xc084fc, info: SPACE_INFO.andromeda },
        { name: 'Triángulo (M33)', pos: new THREE.Vector3(7, -2, 5), size: 1.2, color: 0x38bdf8, info: SPACE_INFO.triangulum }
      ];

      galaxies.forEach((g) => {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(g.size, 32, 32), new THREE.MeshBasicMaterial({ color: g.color, transparent: true, opacity: 0.35 }));
        mesh.position.copy(g.pos);
        mesh.add(addGlow(g.size * 3.5, g.color, 0.9));
        scene.add(mesh); addClickProxy(mesh, g.size * 1.6, g.info, g.pos);

        const lbl = makeLabel(g.name);
        lbl.position.copy(g.pos).add(new THREE.Vector3(0, g.size + 0.8, 0));
        scene.add(lbl);
      });

      for (let i = 0; i < 45; i++) {
        const spr = addGlow(0.6 + Math.random() * 0.8, 0x94a3b8, 0.5);
        spr.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 30);
        scene.add(spr);
      }

      addStars(3000, 250, 0.3);
      updaters.push((t) => { scene.rotation.y = Math.sin(t * 0.03) * 0.1; });
      setCamera(new THREE.Vector3(0, 14, 26), 6, 80);
    },
    laniakea: () => {
      if (!threeState.current) return;
      const { scene, updaters } = threeState.current;

      const numPts = 12000;
      const pos = new Float32Array(numPts * 3);
      for (let i = 0; i < numPts; i++) {
        const t = Math.random() * Math.PI * 2;
        const r = Math.pow(Math.random(), 0.8) * 18;
        pos[i * 3] = Math.cos(t) * r + (Math.random() - 0.5) * 3;
        pos[i * 3 + 1] = (Math.random() - 0.5) * (20 - r) * 0.5;
        pos[i * 3 + 2] = Math.sin(t) * r + (Math.random() - 0.5) * 3;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.18, transparent: true, opacity: 0.7, depthWrite: false }));
      scene.add(p); addClickProxy(p, 16, SPACE_INFO.laniakea);

      const centerGlow = addGlow(7, 0xf472b6, 0.9);
      centerGlow.position.set(0, 0, 0);
      scene.add(centerGlow);

      const lbl = makeLabel('Gran Atractor', { bg: 'rgba(244,114,182,0.85)' });
      lbl.position.set(0, 2.5, 0);
      scene.add(lbl);

      addStars(2000, 250, 0.3);
      updaters.push((_, dt) => { p.rotation.y += dt * 0.02; });
      setCamera(new THREE.Vector3(0, 16, 28), 8, 90);
    },
    observable: () => {
      if (!threeState.current) return;
      const { scene, updaters } = threeState.current;

      const cmbGeom = new THREE.SphereGeometry(18, 64, 64);
      const cmbMat = new THREE.MeshBasicMaterial({ color: 0xf97316, wireframe: true, transparent: true, opacity: 0.25 });
      const cmb = new THREE.Mesh(cmbGeom, cmbMat);
      scene.add(cmb); addClickProxy(cmb, 18, SPACE_INFO.cmb);

      for (let i = 0; i < 250; i++) {
        const spr = addGlow(0.5 + Math.random() * 0.8, Math.random() > 0.5 ? 0x38bdf8 : 0xf472b6, 0.6);
        const r = Math.random() * 14; const th = Math.random() * Math.PI * 2; const ph = Math.acos(2 * Math.random() - 1);
        spr.position.set(r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph));
        scene.add(spr);
      }

      const lbl = makeLabel('Borde del Universo Observable (Fondo Cósmico)', { bg: 'rgba(249,115,22,0.85)', color: '#ffffff' });
      lbl.position.set(0, 19.5, 0);
      scene.add(lbl);

      updaters.push((_, dt) => { cmb.rotation.y -= dt * 0.015; });
      setCamera(new THREE.Vector3(0, 22, 34), 10, 120);
    }
  };

  // Switch scene levels
  const loadLevel = (index: number) => {
    if (isWarping) return;
    setIsWarping(true);
    setCurrentLevel(index);
    setActiveObjInfo(null);

    setTimeout(() => {
      clearScene();
      const levelKey = LEVELS_CONFIG[index].id;
      if (levelBuilders[levelKey]) {
        levelBuilders[levelKey]();
      }
      setIsWarping(false);
    }, 450);
  };

  // Setup Three.js Canvas
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02040a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, logarithmicDepthBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.rotateSpeed = 0.6;
    controls.zoomSpeed = 1.2;

    const clock = new THREE.Clock();

    threeState.current = {
      scene,
      camera,
      renderer,
      controls,
      clock,
      updaters: [],
      clickables: [],
      introAnimation: null
    };

    // Load initial Earth level
    loadLevel(0);

    // Click Raycaster for 3D Space Objects
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!threeState.current) return;
      raycaster.setFromCamera(mouse, threeState.current.camera);
      const intersects = raycaster.intersectObjects(threeState.current.clickables, true);

      if (intersects.length > 0) {
        const info = intersects[0].object.userData.info as SpaceObjectInfo;
        if (info) {
          setActiveObjInfo(info);
          setIsInfoOpen(true);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    // Animation Loop
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!threeState.current) return;

      const dt = threeState.current.clock.getDelta();
      const t = threeState.current.clock.getElapsedTime();

      // Handle intro camera animation
      if (threeState.current.introAnimation) {
        const anim = threeState.current.introAnimation;
        anim.t += dt;
        const progress = Math.min(anim.t / anim.dur, 1);
        const ease = 1 - Math.pow(1 - progress, 3); // Cubic Out
        threeState.current.camera.position.lerpVectors(anim.from, anim.to, ease);
        if (progress >= 1) threeState.current.introAnimation = null;
      }

      // Run updaters
      threeState.current.updaters.forEach((fn) => fn(t, dt));
      threeState.current.controls.update();
      threeState.current.renderer.render(threeState.current.scene, threeState.current.camera);
    };

    animate();

    const handleResize = () => {
      if (!mountRef.current || !threeState.current) return;
      const w = mountRef.current.clientWidth;
      const h = mountRef.current.clientHeight;
      threeState.current.camera.aspect = w / h;
      threeState.current.camera.updateProjectionMatrix();
      threeState.current.renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      clearScene();
    };
  }, []);

  const activeLevelConfig = LEVELS_CONFIG[currentLevel];

  return (
    <div className="relative w-full h-screen bg-slate-950 overflow-hidden font-sans text-slate-100 select-none">
      {/* Three.js Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Warp Transition Overlay */}
      {isWarping && (
        <div className="absolute inset-0 z-40 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center transition-all duration-300">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin mb-4" />
          <p className="font-display font-bold text-lg tracking-widest text-cyan-300 uppercase animate-pulse">
            Saltando en el espacio-tiempo...
          </p>
        </div>
      )}

      {/* Top Header Controls */}
      <div className="absolute top-4 left-4 right-4 z-30 flex items-center justify-between pointer-events-none">
        <button
          onClick={onBackToLearn}
          className="pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900/80 backdrop-blur-md border border-slate-700/60 text-slate-200 hover:text-white hover:bg-slate-800 transition-all shadow-lg active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-semibold text-sm">Aprender</span>
        </button>

        {/* Level Indicator Badge */}
        <div className="bg-slate-900/90 backdrop-blur-md border border-cyan-500/30 rounded-2xl px-5 py-2.5 shadow-xl text-center">
          <div className="text-[10px] font-mono tracking-widest uppercase text-cyan-400 font-bold">
            SALTO {currentLevel + 1} / {LEVELS_CONFIG.length}
          </div>
          <h1 className="font-display text-lg font-extrabold text-white tracking-wide">
            {activeLevelConfig.title}
          </h1>
          <div className="text-xs text-slate-400 font-medium">
            📏 {activeLevelConfig.scale}
          </div>
        </div>

        {/* Guided Tour Trigger */}
        <button
          onClick={() => setIsTourActive(!isTourActive)}
          className={`pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-xl backdrop-blur-md border transition-all shadow-lg active:scale-95 font-display font-semibold text-sm ${
            isTourActive
              ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
              : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:text-white'
          }`}
        >
          {isTourActive ? <Pause className="w-4 h-4 text-amber-400" /> : <Play className="w-4 h-4 text-cyan-400" />}
          <span>{isTourActive ? 'Pausar Tour' : 'Tour'}</span>
        </button>
      </div>

      {/* Bottom Floating Navigation Controls */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 bg-slate-900/90 backdrop-blur-xl border border-slate-700/60 p-2 rounded-2xl shadow-2xl">
        <button
          disabled={currentLevel === 0}
          onClick={() => loadLevel(currentLevel - 1)}
          className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 disabled:opacity-30 disabled:pointer-events-none transition-all active:scale-95"
        >
          <ChevronUp className="w-5 h-5 -rotate-90" />
        </button>

        {/* Level Dots */}
        <div className="flex items-center gap-1.5 px-2">
          {LEVELS_CONFIG.map((lvl, idx) => (
            <button
              key={lvl.id}
              onClick={() => loadLevel(idx)}
              className={`h-2.5 rounded-full transition-all ${
                currentLevel === idx ? 'w-7 bg-cyan-400 shadow-md shadow-cyan-500/50' : 'w-2.5 bg-slate-700 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>

        <button
          disabled={currentLevel === LEVELS_CONFIG.length - 1}
          onClick={() => loadLevel(currentLevel + 1)}
          className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-extrabold text-sm flex items-center gap-1.5 shadow-lg shadow-cyan-500/25 disabled:opacity-30 disabled:pointer-events-none transition-all active:scale-95"
        >
          <span>Saltar</span>
          <ChevronDown className="w-5 h-5 -rotate-90" />
        </button>
      </div>

      {/* Object Info Modal Card */}
      {activeObjInfo && isInfoOpen && (
        <div className="absolute top-20 right-4 z-30 w-80 max-w-[calc(100vw-2rem)] bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl p-5 shadow-2xl animate-in fade-in slide-in-from-right-4 duration-200">
          <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3 mb-3">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded-md border border-cyan-800/50">
                {activeObjInfo.subtitle}
              </span>
              <h3 className="font-display font-bold text-xl text-white mt-1">{activeObjInfo.title}</h3>
            </div>
            <button
              onClick={() => setIsInfoOpen(false)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed mb-4">{activeObjInfo.desc}</p>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            {activeObjInfo.stats.map((st, idx) => (
              <div key={idx} className="bg-slate-950/60 border border-slate-800/80 p-2 rounded-xl">
                <div className="text-[9px] font-mono uppercase text-slate-400">{st.label}</div>
                <div className="font-display font-bold text-xs text-cyan-300 truncate">{st.value}</div>
              </div>
            ))}
          </div>

          {/* Real Scientific Curiosity Fact */}
          <div className="bg-amber-950/40 border border-amber-500/30 rounded-xl p-3 flex items-start gap-2.5">
            <Zap className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-[11px] text-amber-200/90 leading-tight font-medium">
              <span className="font-bold text-amber-300 block mb-0.5">Dato Real NASA:</span>
              {activeObjInfo.fact}
            </div>
          </div>
        </div>
      )}

      {/* Briefing Overlay on First Entry */}
      {showBriefing && (
        <div className="absolute inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-6 text-center">
          <div className="max-w-sm space-y-4">
            <div className="text-5xl animate-float">🌍 → 🌌</div>
            <h2 className="font-display text-2xl font-bold text-white">Laboratorio Espacial 3D</h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              Explora a tu ritmo: 8 saltos de escala, de la Tierra al borde del universo observable. Arrastra en 3D y <b className="text-cyan-300">toca cualquier planeta, estrella o galaxia</b> para descubrir sus secretos. 🛰️
            </p>
            <button
              onClick={() => setShowBriefing(false)}
              className="w-full py-3.5 rounded-xl font-display font-bold text-base uppercase bg-gradient-to-r from-emerald-500 to-cyan-500 text-white border-b-4 border-emerald-800 shadow-lg active:translate-y-1 transition-all"
            >
              Entrar a explorar 🚀
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
