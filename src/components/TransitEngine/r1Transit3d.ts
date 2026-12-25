import { prefersReducedMotion } from '../../lib/reduced-motion';

export interface R1WebGLCorridorHandle {
  canvas: HTMLCanvasElement;
  setProgress: (progress: number) => void;
  setStationPulse: (accentHex: number, strength: number) => void;
  destroy: () => void;
}

const STATION_ACCENT_HEX = [0xf0c48a, 0xff8a96, 0x5fe6ff, 0x2dc653] as const;

function createGlowTexture(THREE: typeof import('three')): import('three').CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(64, 64, 1, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255, 245, 224, 0.95)');
    grad.addColorStop(0.2, 'rgba(240, 196, 138, 0.52)');
    grad.addColorStop(0.55, 'rgba(240, 196, 138, 0.1)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function interpolateHexColor(
  THREE: typeof import('three'),
  progress: number,
): import('three').Color {
  const clamped = Math.max(0, Math.min(1, progress));
  const scaled = clamped * (STATION_ACCENT_HEX.length - 1);
  const idx = Math.min(STATION_ACCENT_HEX.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const from = new THREE.Color(STATION_ACCENT_HEX[idx]);
  const to = new THREE.Color(STATION_ACCENT_HEX[idx + 1]);
  return from.lerp(to, localT);
}

/**
 * Dynamically boots a pure code-drawn Three.js WebGL obsidian-and-lines corridor:
 * crisp glowing architectural wireframe rails, sleepers, OHE catenary portals,
 * viaduct arch contours, and receding horizon ridges on #07080b void.
 */
export async function mountR1WebGLCorridor(
  wrapper: HTMLElement,
): Promise<R1WebGLCorridorHandle | null> {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return null;
  }

  const THREE = await import('three');

  const canvas = document.createElement('canvas');
  canvas.className = 'r1-corridor__webgl';

  let renderer: import('three').WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  const gl = renderer.getContext();
  if (!gl) {
    renderer.dispose();
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090c14);
  scene.fog = new THREE.FogExp2(0x090c14, 0.0085);

  const w0 = wrapper.clientWidth || window.innerWidth || 1280;
  const h0 = wrapper.clientHeight || window.innerHeight || 720;
  renderer.setSize(w0, h0, false);

  const camera = new THREE.PerspectiveCamera(56, w0 / Math.max(1, h0), 0.25, 280);
  camera.position.set(-0.34, 2.25, 3.2);
  camera.lookAt(0.18, 1.5, -52);

  // Horizon radial accent aura & subtle pale moon halo
  const glowTex = createGlowTexture(THREE);
  const horizonSpriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf0c48a,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const horizonSprite = new THREE.Sprite(horizonSpriteMat);
  horizonSprite.position.set(1.2, 3.8, -145);
  horizonSprite.scale.set(130, 56, 1);
  scene.add(horizonSprite);

  const moonSpriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xdce8fa,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const moonSprite = new THREE.Sprite(moonSpriteMat);
  moonSprite.position.set(-20, 24, -155);
  moonSprite.scale.set(22, 22, 1);
  scene.add(moonSprite);

  // Subtle architectural night stars
  const starCount = 240;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 73) % 360) * (Math.PI / 180);
    const phi = (((i * 29) % 58) + 8) * (Math.PI / 180);
    const r = 140;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r + 7;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r - 40;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xf4efe6,
    size: 0.45,
    transparent: true,
    opacity: 0.55,
    sizeAttenuation: true,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // Crisp glowing twin broad-gauge rail lines & outer ballast guide lines
  const railLineMat = new THREE.LineBasicMaterial({
    color: 0xf7f2e8,
    transparent: true,
    opacity: 0.96,
  });
  const guideLineMat = new THREE.LineBasicMaterial({
    color: 0xf0c48a,
    transparent: true,
    opacity: 0.48,
  });

  const makeLongLine = (x: number, y: number, mat: import('three').LineBasicMaterial) => {
    const pts: Array<import('three').Vector3> = [];
    for (let s = 0; s <= 24; s++) {
      const z = 2.8 - (s / 24) * 222.8;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return { line: new THREE.Line(geo, mat), geo };
  };

  const leftRail = makeLongLine(-0.84, 0.04, railLineMat);
  const rightRail = makeLongLine(0.84, 0.04, railLineMat);
  const leftGuide = makeLongLine(-1.75, 0.0, guideLineMat);
  const rightGuide = makeLongLine(1.75, 0.0, guideLineMat);
  const topWireA = makeLongLine(0, 5.2, guideLineMat);
  const topWireB = makeLongLine(0, 5.95, guideLineMat);
  const edgeWireL = makeLongLine(-2.75, 6.25, guideLineMat);
  const edgeWireR = makeLongLine(2.75, 6.25, guideLineMat);
  scene.add(
    leftRail.line,
    rightRail.line,
    leftGuide.line,
    rightGuide.line,
    topWireA.line,
    topWireB.line,
    edgeWireL.line,
    edgeWireR.line,
  );

  // Receding hairline sleepers (updated cleanly as single batched LineSegments geometry)
  const SLEEPER_COUNT = 88;
  const SLEEPER_SPACING = 2.4;
  const sleeperPos = new Float32Array(SLEEPER_COUNT * 6);
  const sleeperGeo = new THREE.BufferGeometry();
  sleeperGeo.setAttribute('position', new THREE.BufferAttribute(sleeperPos, 3));
  const sleeperMat = new THREE.LineBasicMaterial({
    color: 0xd8d2c6,
    transparent: true,
    opacity: 0.62,
  });
  const sleeperLines = new THREE.LineSegments(sleeperGeo, sleeperMat);
  scene.add(sleeperLines);

  // Repeating OHE Traction Gantry Portal Frames as luminous architectural wireframes
  const PORTAL_COUNT = 20;
  const PORTAL_SPACING = 11.5;
  const portalPts: number[] = [];
  // Build one local portal outline in XZ/XY (two vertical masts + cross beam + diagonal brace + cantilever wire arm)
  const pushSeg = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
  ): void => {
    portalPts.push(x1, y1, z1, x2, y2, z2);
  };
  for (let i = 0; i < PORTAL_COUNT; i++) {
    // 8 segments per portal frame = 48 floats; positions overwritten cleanly per frame
    for (let s = 0; s < 8; s++) {
      pushSeg(0, 0, 0, 0, 0, 0);
    }
  }
  const portalPos = new Float32Array(portalPts);
  const portalGeo = new THREE.BufferGeometry();
  portalGeo.setAttribute('position', new THREE.BufferAttribute(portalPos, 3));
  const portalMat = new THREE.LineBasicMaterial({
    color: 0xf0e9dc,
    transparent: true,
    opacity: 0.68,
  });
  const portalLines = new THREE.LineSegments(portalGeo, portalMat);
  scene.add(portalLines);

  // Wireframe Arched Viaduct Silhouettes on left horizon ridge
  const ARCH_COUNT = 12;
  const ARCH_SPAN = 18;
  const ARCH_SEGMENTS = 12;
  const archPos = new Float32Array(ARCH_COUNT * (ARCH_SEGMENTS + 2) * 6);
  const archGeo = new THREE.BufferGeometry();
  archGeo.setAttribute('position', new THREE.BufferAttribute(archPos, 3));
  const archMat = new THREE.LineBasicMaterial({
    color: 0xf0c48a,
    transparent: true,
    opacity: 0.56,
  });
  const archLines = new THREE.LineSegments(archGeo, archMat);
  scene.add(archLines);

  // Delicate Horizon Aravalli / Skyline Polyline Ridge (left & right silhouette strokes)
  const makeHorizonRidge = (side: -1 | 1) => {
    const pts: Array<import('three').Vector3> = [];
    for (let i = 0; i <= 36; i++) {
      const z = 8 - i * 6;
      const x = side * (22 + Math.sin(i * 0.4) * 3.5);
      const y = 2.5 + Math.abs(Math.sin(i * 0.65) * 4.2 + Math.cos(i * 1.1) * 1.8);
      pts.push(new THREE.Vector3(x, y, z));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return { line: new THREE.Line(geo, archMat), geo };
  };
  const ridgeLeft = makeHorizonRidge(-1);
  const ridgeRight = makeHorizonRidge(1);
  scene.add(ridgeLeft.line, ridgeRight.line);

  // Lamp halo Sprites perched softly along right platform edge
  const lampSprites: Array<import('three').Sprite> = [];
  const lampSpriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf0c48a,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < PORTAL_COUNT; i++) {
    if (i % 2 === 0) {
      const sp = new THREE.Sprite(lampSpriteMat);
      sp.scale.set(3.2, 3.2, 1);
      scene.add(sp);
      lampSprites.push(sp);
    }
  }

  // Kinetic hairline night streaks flying past the coach window
  const STREAK_COUNT = 80;
  const streakPos = new Float32Array(STREAK_COUNT * 6);
  for (let i = 0; i < STREAK_COUNT; i++) {
    const sx = ((i * 41) % 24) - 12;
    const sy = ((i * 23) % 70) / 10 + 0.5;
    const sz = -((i * 2.1) % 160);
    streakPos[i * 6] = sx;
    streakPos[i * 6 + 1] = sy;
    streakPos[i * 6 + 2] = sz;
    streakPos[i * 6 + 3] = sx;
    streakPos[i * 6 + 4] = sy;
    streakPos[i * 6 + 5] = sz - 1.8;
  }
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
  const streakMat = new THREE.LineBasicMaterial({
    color: 0xf4d2a0,
    transparent: true,
    opacity: 0.32,
  });
  scene.add(new THREE.LineSegments(streakGeo, streakMat));

  let targetProgress = 0;
  let currentProgress = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pulseStrength = 0;
  let pulseAccent: import('three').Color | null = null;
  let inView = true;
  let destroyed = false;
  let rafId: number | null = null;

  const updateWorld = (dt: number): void => {
    const prev = currentProgress;
    currentProgress += (targetProgress - currentProgress) * Math.min(1, dt * 8);
    const velocity = Math.min(1, Math.abs(currentProgress - prev) * 140);
    pulseStrength = Math.max(0, pulseStrength - dt * 0.55);

    const accent = interpolateHexColor(THREE, currentProgress);
    if (pulseAccent && pulseStrength > 0.02) {
      accent.lerp(pulseAccent, Math.min(1, pulseStrength * 0.7));
    }

    horizonSpriteMat.color.copy(accent);
    horizonSpriteMat.opacity = 0.24 + pulseStrength * 0.26;
    lampSpriteMat.color.copy(accent);
    guideLineMat.color.copy(accent);
    archMat.color.copy(accent);
    streakMat.color.copy(accent);

    const travelMeters = currentProgress * 320;

    // 1. Update sleepers
    const sleeperLoopLen = SLEEPER_COUNT * SLEEPER_SPACING;
    const sleeperOffset = travelMeters % SLEEPER_SPACING;
    const sAttr = sleeperGeo.getAttribute('position') as import('three').BufferAttribute;
    const sArr = sAttr.array as Float32Array;
    for (let i = 0; i < SLEEPER_COUNT; i++) {
      let z = 8 - i * SLEEPER_SPACING + sleeperOffset;
      if (z > 8) z -= sleeperLoopLen;
      const o = i * 6;
      sArr[o] = -1.28;
      sArr[o + 1] = 0.01;
      sArr[o + 2] = z;
      sArr[o + 3] = 1.28;
      sArr[o + 4] = 0.01;
      sArr[o + 5] = z;
    }
    sAttr.needsUpdate = true;

    // 2. Update wireframe OHE portal gantries & lamp sprites
    const portalLoopLen = PORTAL_COUNT * PORTAL_SPACING;
    const portalOffset = travelMeters % PORTAL_SPACING;
    const pAttr = portalGeo.getAttribute('position') as import('three').BufferAttribute;
    const pArr = pAttr.array as Float32Array;
    let spIdx = 0;
    let ptr = 0;

    const writeSeg = (
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number,
    ): void => {
      pArr[ptr++] = x1;
      pArr[ptr++] = y1;
      pArr[ptr++] = z1;
      pArr[ptr++] = x2;
      pArr[ptr++] = y2;
      pArr[ptr++] = z2;
    };

    for (let i = 0; i < PORTAL_COUNT; i++) {
      let z = 6 - i * PORTAL_SPACING + portalOffset;
      if (z > 10) z -= portalLoopLen;

      // Left mast, right mast, top cross boom, messenger truss diagonals, lamp bracket
      writeSeg(-2.75, 0, z, -2.75, 6.25, z);
      writeSeg(2.75, 0, z, 2.75, 6.25, z);
      writeSeg(-2.75, 6.25, z, 2.75, 6.25, z);
      writeSeg(-2.75, 5.2, z, 2.75, 5.2, z);
      writeSeg(-2.75, 6.25, z, -1.2, 5.2, z);
      writeSeg(2.75, 6.25, z, 1.2, 5.2, z);
      writeSeg(2.75, 5.6, z, 2.15, 5.45, z);
      writeSeg(-2.75, 5.6, z, -2.15, 5.45, z);

      if (i % 2 === 0 && lampSprites[spIdx]) {
        lampSprites[spIdx]!.position.set(2.15, 5.45, z);
        spIdx++;
      }
    }
    pAttr.needsUpdate = true;

    // 3. Update receding wireframe viaduct arches on left valley
    const archLoopLen = ARCH_COUNT * ARCH_SPAN;
    const archOffset = (travelMeters * 0.55) % ARCH_SPAN;
    const aAttr = archGeo.getAttribute('position') as import('three').BufferAttribute;
    const aArr = aAttr.array as Float32Array;
    let aPtr = 0;
    const radius = 5.4;
    const archX = -13.5;

    for (let i = 0; i < ARCH_COUNT; i++) {
      let zCenter = 12 - i * ARCH_SPAN + archOffset;
      if (zCenter > 20) zCenter -= archLoopLen;

      // Two pier verticals + curved wireframe arch
      aArr[aPtr++] = archX;
      aArr[aPtr++] = 0;
      aArr[aPtr++] = zCenter - radius;
      aArr[aPtr++] = archX;
      aArr[aPtr++] = 1.6;
      aArr[aPtr++] = zCenter - radius;

      aArr[aPtr++] = archX;
      aArr[aPtr++] = 0;
      aArr[aPtr++] = zCenter + radius;
      aArr[aPtr++] = archX;
      aArr[aPtr++] = 1.6;
      aArr[aPtr++] = zCenter + radius;

      for (let s = 0; s < ARCH_SEGMENTS; s++) {
        const th1 = (s / ARCH_SEGMENTS) * Math.PI;
        const th2 = ((s + 1) / ARCH_SEGMENTS) * Math.PI;
        aArr[aPtr++] = archX;
        aArr[aPtr++] = 1.6 + Math.sin(th1) * 3.8;
        aArr[aPtr++] = zCenter - Math.cos(th1) * radius;
        aArr[aPtr++] = archX;
        aArr[aPtr++] = 1.6 + Math.sin(th2) * 3.8;
        aArr[aPtr++] = zCenter - Math.cos(th2) * radius;
      }
    }
    aAttr.needsUpdate = true;

    // 4. Update fast night streaks
    const stAttr = streakGeo.getAttribute('position') as import('three').BufferAttribute;
    const stArr = stAttr.array as Float32Array;
    const speedZ = dt * (16 + velocity * 42);
    const lenZ = 1.4 + velocity * 3.2;
    for (let i = 0; i < STREAK_COUNT; i++) {
      const idx = i * 6;
      let z = stArr[idx + 2]! + speedZ;
      if (z > 6) z -= 160;
      stArr[idx + 2] = z;
      stArr[idx + 5] = z - lenZ;
    }
    stAttr.needsUpdate = true;

    // 5. Smooth camera coach sway & pointer window look
    const swayX = Math.sin(currentProgress * Math.PI * 16) * (0.035 + velocity * 0.075);
    const swayY = Math.cos(currentProgress * Math.PI * 24) * (0.018 + velocity * 0.03);
    camera.position.x = -0.34 + swayX + pointerX * 0.24;
    camera.position.y = 2.25 + swayY - pointerY * 0.14;
    camera.lookAt(0.16 + pointerX * 1.5, 1.48 - pointerY * 1.0, -56);
    camera.rotation.z = -swayX * 0.1;
  };

  let lastFrameTime = performance.now();
  const animate = (now: number): void => {
    if (destroyed) return;
    rafId = window.requestAnimationFrame(animate);
    if (!inView) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    updateWorld(dt);
    renderer.render(scene, camera);
  };

  const handleResize = (): void => {
    if (destroyed) return;
    const w = wrapper.clientWidth || window.innerWidth || 1280;
    const h = wrapper.clientHeight || window.innerHeight || 720;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  const handlePointerMove = (e: PointerEvent): void => {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    pointerX = (e.clientX / w) * 2 - 1;
    pointerY = (e.clientY / h) * 2 - 1;
  };

  let resizeObs: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(wrapper);
  }

  let ioObs: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    ioObs = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first) inView = first.isIntersecting;
      },
      { threshold: 0.01 },
    );
    ioObs.observe(wrapper);
  }

  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  wrapper.prepend(canvas);
  updateWorld(0.016);
  renderer.render(scene, camera);
  rafId = window.requestAnimationFrame(animate);

  return {
    canvas,
    setProgress(progress: number) {
      targetProgress = Math.max(0, Math.min(1, progress));
    },
    setStationPulse(accentHex: number, strength: number) {
      pulseAccent = new THREE.Color(accentHex);
      pulseStrength = strength;
    },
    destroy() {
      destroyed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObs?.disconnect();
      ioObs?.disconnect();
      starGeo.dispose();
      starMat.dispose();
      leftRail.geo.dispose();
      rightRail.geo.dispose();
      leftGuide.geo.dispose();
      rightGuide.geo.dispose();
      topWireA.geo.dispose();
      topWireB.geo.dispose();
      edgeWireL.geo.dispose();
      edgeWireR.geo.dispose();
      railLineMat.dispose();
      guideLineMat.dispose();
      sleeperGeo.dispose();
      sleeperMat.dispose();
      portalGeo.dispose();
      portalMat.dispose();
      archGeo.dispose();
      archMat.dispose();
      ridgeLeft.geo.dispose();
      ridgeRight.geo.dispose();
      streakGeo.dispose();
      streakMat.dispose();
      horizonSpriteMat.dispose();
      moonSpriteMat.dispose();
      lampSpriteMat.dispose();
      glowTex.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
