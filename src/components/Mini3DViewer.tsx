import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { loadNASATexture, createAtmosphereGlow } from '../utils/nasaTextures';

interface Mini3DViewerProps {
  sceneType: string;
}

export const Mini3DViewer: React.FC<Mini3DViewerProps> = ({ sceneType }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const holder = containerRef.current;
    if (!holder) return;

    let rafId = 0;
    let updaters: ((t: number, dt: number) => void)[] = [];
    let drag = false;
    let lx = 0, ly = 0;
    let rotY = 0, rotX = 0;
    let autoRot = 0;

    const canvas = document.createElement('canvas');
    canvas.className = "w-full h-full block touch-none cursor-grab active:cursor-grabbing";
    holder.appendChild(canvas);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, holder.clientWidth / Math.max(1, holder.clientHeight), 0.1, 500);
    camera.position.set(0, 1.2, 6);

    const group = new THREE.Group();
    scene.add(group);

    // Glow Texture generator
    const makeGlowTex = () => {
      const cvs = document.createElement('canvas'); cvs.width = cvs.height = 256;
      const ctx = cvs.getContext('2d');
      if (ctx) {
        const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.25, 'rgba(255,255,255,0.4)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      }
      return new THREE.CanvasTexture(cvs);
    };
    const glowTex = makeGlowTex();

    const addGlow = (size: number, color: THREE.ColorRepresentation, opacity = 1) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.scale.set(size, size, 1);
      return sp;
    };

    const makeLabel = (text: string, scale = 1, bg = 'rgba(15,23,42,0.78)') => {
      const fs = 40, pad = 26;
      const cvs = document.createElement('canvas');
      let ctx = cvs.getContext('2d')!;
      ctx.font = `800 ${fs}px Nunito, Arial, sans-serif`;
      const tw = ctx.measureText(text).width;
      cvs.width = Math.ceil(tw + pad * 2);
      cvs.height = Math.ceil(fs * 1.7);
      ctx = cvs.getContext('2d')!;
      ctx.font = `800 ${fs}px Nunito, Arial, sans-serif`;
      const w = cvs.width, h = cvs.height, r = h / 2;
      ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(w - r, 0); ctx.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(r, h); ctx.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
      ctx.fillStyle = bg; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, w / 2, h / 2 + 2);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cvs), transparent: true, depthWrite: false }));
      const k = 0.021 * scale;
      sp.scale.set(w * k, h * k, 1);
      return sp;
    };

    const addStars = (n: number, r: number, size = 0.06) => {
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const rr = r * (0.6 + Math.random() * 0.4), th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
        pos[i * 3] = rr * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = rr * Math.sin(ph) * Math.sin(th); pos[i * 3 + 2] = rr * Math.cos(ph);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size, transparent: true, opacity: 0.8, depthWrite: false })));
    };

    const addLight = () => {
      scene.add(new THREE.AmbientLight(0x445577, 0.9));
      const d = new THREE.DirectionalLight(0xfff5ea, 2.2);
      d.position.set(6, 4, 5);
      scene.add(d);
    };

    // Construct Mini Scenes with Photorealistic NASA Textures
    const sceneBuilders: Record<string, () => void> = {
      'earth-moon': () => {
        addLight(); addStars(300, 40);
        
        // Photorealistic Earth with Specular & Normal Maps
        const earthMat = new THREE.MeshStandardMaterial({
          map: loadNASATexture('earthDay'),
          specularMap: loadNASATexture('earthSpecular'),
          normalMap: loadNASATexture('earthNormal'),
          roughness: 0.45,
          metalness: 0.1
        });
        const e = new THREE.Mesh(new THREE.SphereGeometry(1.1, 64, 64), earthMat);
        e.rotation.z = THREE.MathUtils.degToRad(23.4); // Axial tilt
        group.add(e);

        // Rayleigh Atmospheric Glow Shader
        const atmosphere = createAtmosphereGlow(0x00bfff, 0.45, 1.15);
        e.add(atmosphere);

        // Earth Cloud Layer
        const cloudsMat = new THREE.MeshStandardMaterial({
          map: loadNASATexture('earthClouds'),
          transparent: true,
          opacity: 0.4,
          blending: THREE.NormalBlending
        });
        const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.13, 64, 64), cloudsMat);
        e.add(clouds);

        // Photorealistic Moon
        const moonMat = new THREE.MeshStandardMaterial({
          map: loadNASATexture('moon'),
          roughness: 0.9
        });
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 48, 48), moonMat);
        group.add(m);
        const l = makeLabel('Luna 🌙', 0.6); m.add(l); l.position.y = 0.6;

        updaters.push((t, dt) => {
          e.rotation.y += dt * 0.2;
          clouds.rotation.y += dt * 0.26; // Clouds drift slightly faster
          const a = t * 0.35;
          m.position.set(Math.cos(a) * 2.7, 0.2, Math.sin(a) * 2.7);
          m.rotation.y += dt * 0.1;
        });
        camera.position.set(0, 1.4, 5.6);
      },
      'moon': () => {
        addLight(); addStars(300, 40);
        const moonMat = new THREE.MeshStandardMaterial({
          map: loadNASATexture('moon'),
          roughness: 0.85
        });
        const m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 64, 64), moonMat);
        group.add(m);
        updaters.push((_, dt) => { m.rotation.y += dt * 0.15; });
        camera.position.set(0, 0.6, 4.4);
      },
      'starship': () => {
        addLight(); addStars(250, 40);
        const g = group;
        const steel = new THREE.MeshPhongMaterial({ color: 0xb9bec6, shininess: 70, specular: 0x999999 });
        const dark = new THREE.MeshPhongMaterial({ color: 0x23272c, shininess: 30 });
        const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 2.6, 32), steel); booster.position.y = -0.7; g.add(booster);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.25, 32), dark); band.position.y = 0.55; g.add(band);
        const ship = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.4, 32), steel); ship.position.y = 1.4; g.add(ship);
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.8, 32), steel); nose.position.y = 2.5; g.add(nose);
        for (let i = 0; i < 4; i++) {
          const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.4), dark);
          const a = (i * Math.PI) / 2;
          f.position.set(Math.cos(a) * 0.45, -1.7, Math.sin(a) * 0.45); f.rotation.y = -a; g.add(f);
        }
        const flame = addGlow(1.6, 0xff9933, 0.9); flame.position.y = -2.3; g.add(flame);
        const lbl = makeLabel('124 m · 33 Raptor 3', 0.7); lbl.position.y = -3.1; g.add(lbl);
        updaters.push((t) => {
          (flame.material as THREE.SpriteMaterial).opacity = 0.6 + 0.35 * Math.abs(Math.sin(t * 20));
          flame.scale.set(1.4 + 0.3 * Math.sin(t * 23), 1.4 + 0.3 * Math.sin(t * 23), 1);
        });
        camera.position.set(0, 0.8, 6.4);
      },
      'solar': () => {
        addLight(); addStars(350, 40);
        const sunMat = new THREE.MeshBasicMaterial({ map: loadNASATexture('sun') });
        const sun = new THREE.Mesh(new THREE.SphereGeometry(0.85, 48, 48), sunMat);
        group.add(sun); group.add(addGlow(3.6, 0xffbb44, 0.95));

        const planetTexKeys: (keyof typeof NASA_TEXTURE_URLS)[] = [
          'mercury', 'venus', 'earthDay', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'
        ];
        const PD = [
          [0.12, 1.5], [0.18, 2.1], [0.19, 2.7], [0.15, 3.3],
          [0.42, 4.2], [0.36, 5.0], [0.26, 5.7], [0.25, 6.3]
        ];
        const ps: any[] = [];
        PD.forEach((p, i) => {
          const texKey = planetTexKeys[i];
          const mat = new THREE.MeshStandardMaterial({ map: loadNASATexture(texKey), roughness: 0.6 });
          const m = new THREE.Mesh(new THREE.SphereGeometry(p[0] as number, 32, 32), mat);
          group.add(m); 
          ps.push({ m, d: p[1], a: Math.random() * 6, s: 1 / (i * 0.4 + 2) });
        });
        updaters.push((t, dt) => {
          sun.rotation.y += dt * 0.08;
          ps.forEach((p) => { 
            p.a += dt * p.s * 0.6; 
            p.m.position.set(Math.cos(p.a) * p.d, 0, Math.sin(p.a) * p.d); 
            p.m.rotation.y += dt * 0.2;
          });
        });
        camera.position.set(0, 4, 7.5);
      },
      'stars': () => {
        addStars(400, 40);
        const S: [number, string, number][] = [[0xff7755, '3.000 °C', -2.6], [0xffdd66, '5.500 °C (Sol)', 0], [0xbcd4ff, '30.000 °C', 2.6]];
        S.forEach((s) => {
          const core = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 24), new THREE.MeshBasicMaterial({ color: s[0] }));
          core.position.set(s[2], 0, 0); group.add(core);
          const gl = addGlow(2.4, s[0], 0.9); gl.position.copy(core.position); group.add(gl);
          const l = makeLabel(s[1], 0.55); l.position.set(s[2], -1, 0); group.add(l);
        });
        camera.position.set(0, 0.6, 6);
      },
      'galaxy': () => {
        addStars(300, 45);
        group.add(addGlow(2.6, 0xffdf9e, 0.6));
        const mk = addGlow(0.5, 0xffee88, 1); mk.position.set(2.2, 0.4, 0.8); group.add(mk);
        const l = makeLabel('☀️ Estás aquí', 0.55, 'rgba(180,83,9,0.8)'); l.position.set(2.2, 1.1, 0.8); group.add(l);
        camera.position.set(0, 2.5, 5.5);
      },
      'voyager': () => {
        addStars(300, 40);
        group.add(addGlow(1.6, 0xffcc66, 0.9));
        const v = addGlow(0.7, 0x9fd8ff, 1); group.add(v);
        const vl = makeLabel('Voyager 1 📡', 0.55); group.add(vl);
        const shell = new THREE.Mesh(new THREE.SphereGeometry(4.6, 24, 16), new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.12 }));
        group.add(shell);
        const sl = makeLabel('1 día-luz (nov 2026)', 0.6, 'rgba(8,145,178,0.6)'); sl.position.set(0, 4.9, 0); group.add(sl);
        updaters.push((t) => {
          const d = 2.5 + 0.8 * Math.sin(t * 0.3);
          v.position.set(d, 0.15, 0); vl.position.set(d, 0.7, 0);
        });
        camera.position.set(0, 2, 7);
      },
      'blackhole': () => {
        addStars(300, 40);
        const bh = new THREE.Mesh(new THREE.SphereGeometry(0.9, 48, 48), new THREE.MeshBasicMaterial({ color: 0x000000 }));
        group.add(bh);
        const ring = addGlow(4.5, 0xff8833, 0.9); ring.scale.set(4.5, 1.4, 1); group.add(ring);
        const disk = new THREE.Mesh(new THREE.RingGeometry(1.1, 2.6, 64), new THREE.MeshBasicMaterial({ color: 0xffaa44, side: THREE.DoubleSide, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending }));
        disk.rotation.x = Math.PI / 2.3; group.add(disk);
        const l = makeLabel('Sagitario A* 🕳️', 0.6); l.position.y = 2.6; group.add(l);
        updaters.push((_, dt) => { disk.rotation.z += dt * 0.4; });
        camera.position.set(0, 1.2, 6);
      }
    };

    (sceneBuilders[sceneType] || sceneBuilders['earth-moon'])();

    renderer.setSize(holder.clientWidth, holder.clientHeight, false);

    // Pointer events
    const onPointerDown = (e: PointerEvent) => { drag = true; lx = e.clientX; ly = e.clientY; };
    const onPointerMove = (e: PointerEvent) => {
      if (!drag) return;
      rotY += (e.clientX - lx) * 0.006;
      rotX = Math.max(-0.8, Math.min(0.8, rotX + (e.clientY - ly) * 0.004));
      lx = e.clientX; ly = e.clientY;
    };
    const onPointerUp = () => { drag = false; };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let lastTime = performance.now();
    const animateLoop = (now: number) => {
      rafId = requestAnimationFrame(animateLoop);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!drag) autoRot += dt * 0.18;
      group.rotation.y = rotY + autoRot;
      group.rotation.x = rotX;

      updaters.forEach((f) => f(now / 1000, dt));
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animateLoop);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
      canvas.remove();
    };
  }, [sceneType]);

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-slate-950/60 rounded-2xl">
      <span className="absolute top-2 right-2 text-[9px] bg-slate-900/80 border border-white/10 px-2.5 py-0.5 rounded-full text-cyan-200 font-bold z-10 pointer-events-none">
        🖱️ Arrastra en 3D
      </span>
    </div>
  );
};
