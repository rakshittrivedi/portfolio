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
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255, 245, 224, 1)');
    grad.addColorStop(0.22, 'rgba(240, 196, 138, 0.72)');
    grad.addColorStop(0.55, 'rgba(240, 196, 138, 0.18)');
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
 * Dynamically boots a lazy-loaded Three.js 3D night-train corridor scene inside `wrapper`.
 * Returns `null` cleanly if WebGL context creation fails or is unavailable.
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080b);
  scene.fog = new THREE.FogExp2(0x07080b, 0.0145);

  const w0 = wrapper.clientWidth || window.innerWidth || 1280;
  const h0 = wrapper.clientHeight || window.innerHeight || 720;
  renderer.setSize(w0, h0, false);

  const camera = new THREE.PerspectiveCamera(56, w0 / Math.max(1, h0), 0.25, 260);
  camera.position.set(-0.32, 2.35, 3.2);
  camera.lookAt(0.18, 1.55, -48);

  // Lighting: cool moonlight key + horizon rim + dynamic station point lights
  const ambientLight = new THREE.AmbientLight(0x1f2533, 0.85);
  const hemiLight = new THREE.HemisphereLight(0x28324a, 0x090a0e, 0.9);
  const moonLight = new THREE.DirectionalLight(0xd9e4f5, 1.15);
  moonLight.position.set(-18, 28, -45);
  scene.add(ambientLight, hemiLight, moonLight);

  // Warm ballast / horizon glow disc in far Z
  const glowTex = createGlowTexture(THREE);
  const horizonSpriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf0c48a,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const horizonSprite = new THREE.Sprite(horizonSpriteMat);
  horizonSprite.position.set(1.2, 4.5, -135);
  horizonSprite.scale.set(105, 58, 1);
  scene.add(horizonSprite);

  // Pale crescent moonlight bloom upper-left sky
  const moonSpriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xe6eefc,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const moonSprite = new THREE.Sprite(moonSpriteMat);
  moonSprite.position.set(-22, 24, -145);
  moonSprite.scale.set(28, 28, 1);
  scene.add(moonSprite);

  // Night Starfield Dome
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 73) % 360) * (Math.PI / 180);
    const phi = (((i * 29) % 58) + 8) * (Math.PI / 180);
    const r = 135;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r + 8;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r - 40;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xf4efe6,
    size: 0.55,
    transparent: true,
    opacity: 0.65,
    sizeAttenuation: true,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Ground embankment & crushed dark ballast bed
  const groundGeo = new THREE.PlaneGeometry(180, 300);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x0a0c10,
    roughness: 0.94,
    metalness: 0.08,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(0, -0.04, -120);
  scene.add(ground);

  // Gleaming Twin Broad-Gauge Steel Rails
  const railGeo = new THREE.BoxGeometry(0.085, 0.12, 260);
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd3,
    metalness: 0.92,
    roughness: 0.18,
  });
  const railLeft = new THREE.Mesh(railGeo, railMat);
  railLeft.position.set(-0.84, 0.08, -110);
  const railRight = new THREE.Mesh(railGeo, railMat);
  railRight.position.set(0.84, 0.08, -110);
  scene.add(railLeft, railRight);

  // Overhead Catenary Copper Contact Wires
  const wireGeo = new THREE.BoxGeometry(0.025, 0.025, 260);
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xf0c48a,
    transparent: true,
    opacity: 0.42,
  });
  const wireCenter = new THREE.Mesh(wireGeo, wireMat);
  wireCenter.position.set(0, 5.15, -110);
  const wireMessenger = new THREE.Mesh(wireGeo, wireMat);
  wireMessenger.position.set(0, 5.95, -110);
  scene.add(wireCenter, wireMessenger);

  // Instanced Wooden/Concrete Sleepers
  const SLEEPER_COUNT = 96;
  const SLEEPER_SPACING = 2.2;
  const sleeperGeo = new THREE.BoxGeometry(2.55, 0.11, 0.24);
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: 0x1e212a,
    roughness: 0.85,
    metalness: 0.15,
  });
  const sleeperMesh = new THREE.InstancedMesh(sleeperGeo, sleeperMat, SLEEPER_COUNT);
  scene.add(sleeperMesh);

  // Instanced Indian Broad-Gauge OHE Portal Gantries & Lamp Arms
  const PORTAL_COUNT = 20;
  const PORTAL_SPACING = 11.5;
  const mastGeo = new THREE.BoxGeometry(0.18, 6.6, 0.18);
  const mastMat = new THREE.MeshStandardMaterial({
    color: 0x262c38,
    metalness: 0.72,
    roughness: 0.36,
  });
  const leftMasts = new THREE.InstancedMesh(mastGeo, mastMat, PORTAL_COUNT);
  const rightMasts = new THREE.InstancedMesh(mastGeo, mastMat, PORTAL_COUNT);

  const boomGeo = new THREE.BoxGeometry(5.6, 0.14, 0.14);
  const booms = new THREE.InstancedMesh(boomGeo, mastMat, PORTAL_COUNT);

  const lampSprites: Array<import('three').Sprite> = [];
  const lampSpriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf0c48a,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Distant sandstone Moonlit Viaduct arches on left ridge
  const archCount = 14;
  const archSpan = 16;
  const viaductGeo = new THREE.TorusGeometry(4.8, 0.55, 8, 22, Math.PI);
  const viaductMat = new THREE.MeshStandardMaterial({
    color: 0x191d28,
    roughness: 0.78,
    metalness: 0.18,
  });
  const viaductArches = new THREE.InstancedMesh(viaductGeo, viaductMat, archCount);
  scene.add(leftMasts, rightMasts, booms, viaductArches);

  for (let i = 0; i < PORTAL_COUNT; i++) {
    if (i % 2 === 0) {
      const sprite = new THREE.Sprite(lampSpriteMat);
      sprite.scale.set(4.2, 4.2, 1);
      scene.add(sprite);
      lampSprites.push(sprite);
    }
  }

  // Moving Sodium Point Lights attached to approaching gantries so rails gleam
  const passLightA = new THREE.PointLight(0xf0c48a, 18, 34, 1.6);
  const passLightB = new THREE.PointLight(0xf0c48a, 14, 32, 1.6);
  scene.add(passLightA, passLightB);

  // Kinetic night mist embers rushing past coach window
  const EMBER_COUNT = 180;
  const emberPos = new Float32Array(EMBER_COUNT * 3);
  for (let i = 0; i < EMBER_COUNT; i++) {
    emberPos[i * 3] = ((i * 37) % 24) - 12;
    emberPos[i * 3 + 1] = ((i * 19) % 70) / 10 + 0.4;
    emberPos[i * 3 + 2] = -((i * 1.15) % 160);
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({
    color: 0xf4d2a0,
    size: 0.12,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
  });
  const embers = new THREE.Points(emberGeo, emberMat);
  scene.add(embers);

  // Reusable matrix object for tight zero-allocation transform loops
  const dummy = new THREE.Object3D();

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
    horizonSpriteMat.opacity = 0.34 + pulseStrength * 0.3;
    lampSpriteMat.color.copy(accent);
    passLightA.color.copy(accent);
    passLightB.color.copy(accent);
    emberMat.color.copy(accent);
    wireMat.color.copy(accent);

    const travelMeters = currentProgress * 320;

    // Sleepers
    const sleeperLoopLen = SLEEPER_COUNT * SLEEPER_SPACING;
    const sleeperOffset = travelMeters % SLEEPER_SPACING;
    for (let i = 0; i < SLEEPER_COUNT; i++) {
      const z = 8 - i * SLEEPER_SPACING + sleeperOffset;
      dummy.position.set(0, 0, z > 8 ? z - sleeperLoopLen : z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sleeperMesh.setMatrixAt(i, dummy.matrix);
    }
    sleeperMesh.instanceMatrix.needsUpdate = true;

    // OHE Gantry Portals + Sodium Lamp Halos
    const portalLoopLen = PORTAL_COUNT * PORTAL_SPACING;
    const portalOffset = travelMeters % PORTAL_SPACING;
    let spriteIdx = 0;
    for (let i = 0; i < PORTAL_COUNT; i++) {
      let z = 6 - i * PORTAL_SPACING + portalOffset;
      if (z > 10) {
        z -= portalLoopLen;
      }

      dummy.position.set(-2.75, 3.2, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      leftMasts.setMatrixAt(i, dummy.matrix);

      dummy.position.set(2.75, 3.2, z);
      dummy.updateMatrix();
      rightMasts.setMatrixAt(i, dummy.matrix);

      dummy.position.set(0, 6.25, z);
      dummy.updateMatrix();
      booms.setMatrixAt(i, dummy.matrix);

      if (i % 2 === 0 && lampSprites[spriteIdx]) {
        lampSprites[spriteIdx]!.position.set(2.15, 5.5, z);
        if (spriteIdx === 0) {
          passLightA.position.set(2.1, 4.9, z);
        } else if (spriteIdx === 2) {
          passLightB.position.set(2.1, 4.9, z);
        }
        spriteIdx++;
      }
    }
    leftMasts.instanceMatrix.needsUpdate = true;
    rightMasts.instanceMatrix.needsUpdate = true;
    booms.instanceMatrix.needsUpdate = true;

    // Moonlit Viaduct Horizon Arches (anchored further out on left cliff)
    const archLoopLen = archCount * archSpan;
    const archOffset = (travelMeters * 0.55) % archSpan;
    for (let i = 0; i < archCount; i++) {
      let z = 12 - i * archSpan + archOffset;
      if (z > 20) {
        z -= archLoopLen;
      }
      dummy.position.set(-14.5, 1.4, z);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.updateMatrix();
      viaductArches.setMatrixAt(i, dummy.matrix);
    }
    viaductArches.instanceMatrix.needsUpdate = true;

    // Ember streaming along track Z
    const posAttr = emberGeo.getAttribute('position') as import('three').BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < EMBER_COUNT; i++) {
      let z = arr[i * 3 + 2]! + dt * (12 + velocity * 36);
      if (z > 6) z -= 160;
      arr[i * 3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // First-person window camera subtle sway + pointer look offset
    const swayX = Math.sin(currentProgress * Math.PI * 16) * (0.04 + velocity * 0.08);
    const swayY = Math.cos(currentProgress * Math.PI * 24) * (0.02 + velocity * 0.03);
    camera.position.x = -0.32 + swayX + pointerX * 0.24;
    camera.position.y = 2.35 + swayY - pointerY * 0.14;
    camera.lookAt(0.16 + pointerX * 1.6, 1.5 - pointerY * 1.1, -55);
    camera.rotation.z = -swayX * 0.12;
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
        if (first) {
          inView = first.isIntersecting;
        }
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
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObs?.disconnect();
      ioObs?.disconnect();
      starGeo.dispose();
      starMat.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      railGeo.dispose();
      railMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      sleeperGeo.dispose();
      sleeperMat.dispose();
      mastGeo.dispose();
      mastMat.dispose();
      boomGeo.dispose();
      viaductGeo.dispose();
      viaductMat.dispose();
      emberGeo.dispose();
      emberMat.dispose();
      horizonSpriteMat.dispose();
      moonSpriteMat.dispose();
      lampSpriteMat.dispose();
      glowTex.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
