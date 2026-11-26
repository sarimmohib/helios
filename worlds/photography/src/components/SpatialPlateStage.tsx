import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Expand, SlidersHorizontal, X } from 'lucide-react';
import { type DisciplineId, type PhotoPlate } from '../utils/skillsData';
import { getAdjacentPlateIndex, getDisciplineName } from '../utils/showcaseLogic';
import { lowQualitySrc } from '../utils/imageQuality';

interface SpatialPlateStageProps {
  plates: PhotoPlate[];
  activeDiscipline: DisciplineId;
  disciplineCounts: Record<DisciplineId, number>;
  onSelectDiscipline: (discipline: DisciplineId) => void;
  onInspectPlate: (plate: PhotoPlate) => void;
}

const FILTER_OPTIONS: Array<{ id: DisciplineId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'storm-sky', label: 'Storm' },
  { id: 'lunar-eclipse', label: 'Lunar' },
  { id: 'twilight-geometry', label: 'Twilight' },
  { id: 'nocturnal-light', label: 'Nocturnal' },
];

const _vec3 = new THREE.Vector3();

const STAGE_VERT = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STAGE_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uActive;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    // Zero glare/reflection on the front plate; gently dim distant flanking plates for depth
    float brightness = mix(0.55, 1.0, uActive);
    gl_FragColor = vec4(tex.rgb * brightness, 1.0);
  }
`;

const STAR_VERT = `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform vec2 uPointer;
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    vec3 pos = position;
    pos.x += uPointer.x * 0.65;
    pos.y += uPointer.y * 0.45;
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * (48.0 / max(1.0, -mvPosition.z));
    vAlpha = 0.65 + 0.35 * (0.5 + 0.5 * sin(uTime * 1.15 + aPhase));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAG = `
  precision mediump float;
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.02, d);
    gl_FragColor = vec4(vColor, core * vAlpha);
  }
`;

const GROUND_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const GROUND_FRAG = `
  precision highp float;
  varying vec3 vWorldPos;

  void main() {
    float dist = length(vWorldPos.xz);
    // Subtle dark obsidian horizon disc that dissolves seamlessly into pure black sky
    float fade = 1.0 - smoothstep(4.5, 19.5, dist);
    float ringA = smoothstep(0.06, 0.0, abs(fract(dist * 0.22) - 0.5)) * 0.045;
    vec3 base = vec3(0.016, 0.019, 0.028) * fade;
    vec3 col = base + vec3(0.05, 0.06, 0.09) * ringA * fade;
    gl_FragColor = vec4(col, fade);
  }
`;

export function SpatialPlateStage({
  plates,
  activeDiscipline,
  disciplineCounts,
  onSelectDiscipline,
  onInspectPlate,
}: SpatialPlateStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  // Controls hidden by default per user preference
  const [controlsCollapsed, setControlsCollapsed] = useState(true);

  const safeIndex = plates.length > 0 ? Math.min(activeIndex, plates.length - 1) : 0;
  const activePlate = plates[safeIndex] ?? plates[0];

  const stateRef = useRef({
    plates,
    activeIndex: safeIndex,
    onInspectPlate,
    setActiveIndex,
  });
  stateRef.current.plates = plates;
  stateRef.current.activeIndex = safeIndex;
  stateRef.current.onInspectPlate = onInspectPlate;
  stateRef.current.setActiveIndex = setActiveIndex;

  useEffect(() => {
    setActiveIndex(0);
  }, [plates.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[data-testid="plate-lightbox"]')) return;
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          getAdjacentPlateIndex(prev, stateRef.current.plates.length, 'next'),
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          getAdjacentPlateIndex(prev, stateRef.current.plates.length, 'prev'),
        );
      } else if (e.key === 'h' || e.key === 'H') {
        setControlsCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || stateRef.current.plates.length === 0) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);
    document.body.setAttribute('data-webgl-ready', 'true');

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.032);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const getCameraZ = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      return aspect < 0.9 ? 8.2 / Math.max(0.58, Math.pow(aspect, 0.55)) : 8.2;
    };

    let targetCameraZ = getCameraZ(width, height);
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    camera.position.set(0, 0.22, targetCameraZ);

    // Subtle cool-sky / dark-ground studio illumination for metallic frame rails only
    const hemi = new THREE.HemisphereLight(0x8aa8ff, 0x090a10, 0.55);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffdfb8, 0.9);
    keyLight.position.set(4, 7, 6);
    scene.add(keyLight);

    // 3D Starfield Dome (pure black night sky filled with multi-magnitude stars)
    const starCount = 950;
    const starPos = new Float32Array(starCount * 3);
    const starSize = new Float32Array(starCount);
    const starPhase = new Float32Array(starCount);
    const starCol = new Float32Array(starCount * 3);

    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#dbeafe'),
      new THREE.Color('#fde68a'),
      new THREE.Color('#e0e7ff'),
    ];

    for (let i = 0; i < starCount; i++) {
      // Distribute across upper sky dome & deep horizon background above the ground plane
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(1 - v * 0.88);
      const dist = 28 + Math.random() * 44;

      starPos[i * 3] = dist * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = Math.max(-1.8, dist * Math.cos(phi) - 2.0);
      starPos[i * 3 + 2] = dist * Math.sin(phi) * Math.sin(theta) - 8;

      starSize[i] = 0.9 + Math.pow(Math.random(), 1.9) * 3.2;
      starPhase[i] = Math.random() * Math.PI * 2;

      const c = palette[i % palette.length];
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starCol, 3));

    const starUniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };

    const starMat = new THREE.ShaderMaterial({
      uniforms: starUniforms,
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Seamless dark obsidian ground fading cleanly into the black horizon
    const groundGeo = new THREE.CircleGeometry(22, 64);
    const groundMat = new THREE.ShaderMaterial({
      vertexShader: GROUND_VERT,
      fragmentShader: GROUND_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2.25;
    scene.add(ground);

    const textureLoader = new THREE.TextureLoader();
    const loadedTextures: THREE.Texture[] = [];
    const disposableGeos: THREE.BufferGeometry[] = [starGeo, groundGeo];
    const disposableMats: THREE.Material[] = [starMat, groundMat];

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const plateEntries: Array<{
      index: number;
      group: THREE.Group;
      hitMesh: THREE.Mesh;
      shaderMat: THREE.ShaderMaterial;
    }> = [];

    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x101218,
      metalness: 0.7,
      roughness: 0.35,
      envMapIntensity: 0.25,
    });
    disposableMats.push(frameMaterial);

    const activeItems = stateRef.current.plates;
    const radius = Math.max(6.8, activeItems.length * 0.56);

    activeItems.forEach((plate, index) => {
      const planeW = plate.aspect === 'portrait' ? 2.1 : plate.aspect === 'wide' ? 3.15 : 2.7;
      const planeH = plate.aspect === 'portrait' ? 2.8 : plate.aspect === 'wide' ? 1.84 : 2.08;

      const group = new THREE.Group();
      // Preview first: tiny WebP, so the stage is visible immediately.
      const tex = textureLoader.load(lowQualitySrc(plate.src));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      loadedTextures.push(tex);

      const photoGeo = new THREE.PlaneGeometry(planeW, planeH, 1, 1);
      disposableGeos.push(photoGeo);

      const shaderMat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: tex },
          uActive: { value: index === 0 ? 1 : 0 },
        },
        vertexShader: STAGE_VERT,
        fragmentShader: STAGE_FRAG,
      });
      disposableMats.push(shaderMat);

      const photoMesh = new THREE.Mesh(photoGeo, shaderMat);
      photoMesh.position.z = 0.04;
      photoMesh.userData.plateIndex = index;
      group.add(photoMesh);

      // 3-part dark anodized frame (backing + top rail + bottom rail)
      const backingGeo = new THREE.BoxGeometry(planeW + 0.1, planeH + 0.1, 0.04);
      const railGeo = new THREE.BoxGeometry(planeW + 0.14, 0.03, 0.065);
      disposableGeos.push(backingGeo, railGeo);

      const backing = new THREE.Mesh(backingGeo, frameMaterial);
      const topRail = new THREE.Mesh(railGeo, frameMaterial);
      topRail.position.y = (planeH + 0.1) / 2;
      const bottomRail = new THREE.Mesh(railGeo, frameMaterial);
      bottomRail.position.y = -(planeH + 0.1) / 2;

      group.add(backing, topRail, bottomRail);

      // Subtle grounded shadow disc underneath each frame
      const shadowGeo = new THREE.CircleGeometry(planeW * 0.4, 24);
      const shadowMat = new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      disposableGeos.push(shadowGeo);
      disposableMats.push(shadowMat);
      const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = -2.23;
      group.add(shadowDisc);

      stageGroup.add(group);
      plateEntries.push({
        index,
        group,
        hitMesh: photoMesh,
        shaderMat,
      });
    });

    // Progressive quality: previews are already on screen; full JPEGs arrive
    // gradually over time, and instantly for the plate the user clicks.
    const upgraded = new Set<number>();
    const upgradeTimers: number[] = [];
    const upgradePlate = (index: number) => {
      if (disposed || upgraded.has(index)) return;
      const entry = plateEntries[index];
      const plate = activeItems[index];
      if (!entry || !plate) return;
      upgraded.add(index);
      const fullTex = textureLoader.load(plate.src, () => {
        if (disposed) return;
        entry.shaderMat.uniforms.uMap.value = fullTex;
        container.dataset.hdCount = String(upgraded.size);
      });
      fullTex.colorSpace = THREE.SRGBColorSpace;
      fullTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      loadedTextures.push(fullTex);
    };

    const upgradeOrder: number[] = [];
    for (let k = 0; k < activeItems.length; k++) {
      const idx = k % 2 === 0 ? k / 2 : activeItems.length - 1 - Math.floor(k / 2);
      if (idx < activeItems.length && !upgradeOrder.includes(idx)) upgradeOrder.push(idx);
    }
    upgradeOrder.forEach((idx, k) => {
      upgradeTimers.push(window.setTimeout(() => upgradePlate(idx), 900 + k * 400));
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(0, 0);
    const dampedPointer = new THREE.Vector2(0, 0);
    let hoveredIndex = -1;
    let isDragging = false;
    let dragStartX = 0;
    let dragOffset = 0;
    let dragDistance = 0;
    let currentOrbit = 0;
    let wheelCooldown = 0;
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragDistance = 0;
      updatePointer(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      if (isDragging) {
        const dx = e.clientX - dragStartX;
        dragStartX = e.clientX;
        dragDistance += Math.abs(dx);
        dragOffset -= dx * 0.0045;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;

      if (dragDistance > 16) {
        const step = Math.round(dragOffset * 1.4);
        if (step !== 0) {
          const total = stateRef.current.plates.length;
          const nextIdx = ((stateRef.current.activeIndex + step) % total + total) % total;
          stateRef.current.setActiveIndex(nextIdx);
        }
        dragOffset = 0;
        return;
      }

      dragOffset = 0;
      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(
        plateEntries.map((entry) => entry.hitMesh),
        false,
      );
      if (hits.length > 0) {
        const idx = hits[0].object.userData.plateIndex as number;
        if (idx === stateRef.current.activeIndex) {
          upgradePlate(idx);
          const clickedPlate = stateRef.current.plates[idx];
          if (clickedPlate) stateRef.current.onInspectPlate(clickedPlate);
        } else {
          stateRef.current.setActiveIndex(idx);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (document.querySelector('[data-testid="plate-lightbox"]')) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelCooldown < 180) return;
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) > 8) {
        wheelCooldown = now;
        const dir = delta > 0 ? 'next' : 'prev';
        stateRef.current.setActiveIndex((prev) =>
          getAdjacentPlateIndex(prev, stateRef.current.plates.length, dir),
        );
      }
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      targetCameraZ = getCameraZ(w, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    let raycastTimer = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      dampedPointer.x = THREE.MathUtils.damp(dampedPointer.x, pointerNdc.x, 6.5, dt);
      dampedPointer.y = THREE.MathUtils.damp(dampedPointer.y, pointerNdc.y, 6.5, dt);

      starUniforms.uTime.value += dt;
      starUniforms.uPointer.value.copy(dampedPointer);

      const total = plateEntries.length;
      const targetOrbit = stateRef.current.activeIndex + dragOffset;
      currentOrbit = THREE.MathUtils.damp(currentOrbit, targetOrbit, 7.5, dt);

      if (now - raycastTimer > 60) {
        raycastTimer = now;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(
          plateEntries.map((entry) => entry.hitMesh),
          false,
        );
        hoveredIndex = hits.length > 0 ? (hits[0].object.userData.plateIndex as number) : -1;
        canvasEl.style.cursor = hoveredIndex >= 0 ? 'pointer' : isDragging ? 'grabbing' : 'grab';
      }

      const angleStep = (Math.PI * 2) / Math.max(1, total);

      for (let i = 0; i < total; i++) {
        const entry = plateEntries[i];
        let relIndex = i - currentOrbit;
        while (relIndex > total / 2) relIndex -= total;
        while (relIndex < -total / 2) relIndex += total;

        const theta = relIndex * angleStep;
        const x = Math.sin(theta) * radius;
        const z = (Math.cos(theta) - 1) * radius + 2.35;
        const isFront = Math.abs(relIndex) < 0.35;
        const focusWeight = Math.max(0, 1 - Math.abs(relIndex) * 0.48);

        // Keep the directly viewed front plate perfectly level and rock-steady
        entry.group.position.set(x, isFront ? 0 : Math.sin(now * 0.001 + i) * 0.04, z);
        entry.group.rotation.y = isFront
          ? -theta * 0.65
          : -theta * 0.65 + dampedPointer.x * 0.1 * focusWeight;
        entry.group.rotation.x = isFront ? 0 : -dampedPointer.y * 0.08 * focusWeight;

        const targetScale = 0.74 + focusWeight * 0.32 + (hoveredIndex === i && !isFront ? 0.03 : 0);
        entry.group.scale.setScalar(
          THREE.MathUtils.damp(entry.group.scale.x, targetScale, 8, dt),
        );

        entry.shaderMat.uniforms.uActive.value = focusWeight;
      }

      // Gently drift starfield & camera with pointer/orbit
      starField.rotation.y = -currentOrbit * 0.035;
      _vec3.set(dampedPointer.x * 0.32, 0.22 + dampedPointer.y * 0.18, targetCameraZ);
      camera.position.lerp(_vec3, 1 - Math.exp(-5 * dt));
      camera.lookAt(0, 0, 1.4);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      upgradeTimers.forEach(clearTimeout);
      document.body.removeAttribute('data-webgl-ready');
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      loadedTextures.forEach((t) => t.dispose());
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      if (scene.environment) scene.environment.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [plates]);

  if (!activePlate) return null;

  return (
    <div
      data-testid="spatial-3d-stage"
      data-active-plate={activePlate.id}
      data-controls-open={String(!controlsCollapsed)}
      className="relative h-dvh w-screen overflow-hidden bg-black"
    >
      {/* Dedicated Full-Viewport WebGL Mount Container */}
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Minimal Top Brand + Plate Title (Unobstructed Viewport, Clean Mobile Stack) */}
      <header className="pointer-events-none absolute top-4 right-0 left-0 z-10 flex flex-col items-center gap-1.5 px-4 md:top-5 md:block md:px-8">
        <div className="md:absolute md:top-0 md:left-8">
          <span className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-[#F5F3EE] md:text-2xl">
            Nocturne
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activePlate.id}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="text-center"
          >
            <p className="font-mono text-xs tracking-wider text-[#9DA3B0] tabular-nums whitespace-nowrap">
              Plate {activePlate.plateNumber} / {String(plates.length).padStart(2, '0')} ·{' '}
              {getDisciplineName(activePlate.discipline)}
            </p>
            <h1 className="mt-0.5 font-[family-name:var(--font-display)] text-xl font-medium text-[#F5F3EE] md:mt-1 md:text-3xl whitespace-nowrap">
              {activePlate.title}
            </h1>
          </motion.div>
        </AnimatePresence>
      </header>

      {/* Collapsible Unified Bottom Control Dock — Hidden by Default */}
      <div className="pointer-events-none absolute right-0 bottom-5 left-0 z-20 flex flex-col items-center px-4">
        <AnimatePresence>
          {!controlsCollapsed && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto mb-2.5 flex max-w-[94vw] flex-col items-center gap-2.5 rounded-xl border border-white/12 bg-[#090B10]/95 px-4 py-3 shadow-2xl"
            >
            {/* Discipline Filter Strip */}
            <div
              role="group"
              aria-label="Filter plates by photography discipline"
              className="flex flex-wrap items-center justify-center gap-1 border-b border-white/[0.08] pb-2.5"
            >
              {FILTER_OPTIONS.map((opt) => {
                const active = activeDiscipline === opt.id;
                const count = disciplineCounts[opt.id];
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectDiscipline(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#E89A3C] whitespace-nowrap shrink-0 tabular-nums ${
                      active
                        ? 'bg-[#E89A3C] text-[#090B10] font-semibold'
                        : 'text-[#A3A8B5] hover:bg-white/[0.06] hover:text-[#F5F3EE]'
                    }`}
                  >
                    {opt.label} ({count})
                  </button>
                );
              })}
            </div>

            {/* Orbit Navigation & Inspect Strip */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => getAdjacentPlateIndex(prev, plates.length, 'prev'))
                }
                aria-label="Previous plate in 3D orbit"
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#E8E6E1] transition-colors hover:bg-white/[0.1] focus-visible:outline-2 focus-visible:outline-[#E89A3C] whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Prev</span>
              </button>

              <span className="px-2 font-mono text-xs text-[#A3A8B5] tabular-nums whitespace-nowrap">
                {activePlate.specs.focalLength} · {activePlate.specs.aperture} ·{' '}
                {activePlate.specs.shutter} · ISO {activePlate.specs.iso}
              </span>

              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => getAdjacentPlateIndex(prev, plates.length, 'next'))
                }
                aria-label="Next plate in 3D orbit"
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#E8E6E1] transition-colors hover:bg-white/[0.1] focus-visible:outline-2 focus-visible:outline-[#E89A3C] whitespace-nowrap shrink-0"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onInspectPlate(activePlate)}
                aria-label={`Inspect active plate ${activePlate.title}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#E89A3C] px-4 py-2 text-xs font-semibold text-[#0B0D12] transition-colors hover:bg-[#F3AA50] focus-visible:outline-2 focus-visible:outline-[#E89A3C] whitespace-nowrap shrink-0"
              >
                <Expand className="h-3.5 w-3.5" />
                <span>Inspect Plate</span>
              </button>
            </div>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setControlsCollapsed((prev) => !prev)}
          aria-expanded={!controlsCollapsed}
          aria-label={controlsCollapsed ? 'Show Controls' : 'Hide Controls'}
          className="pointer-events-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#090B10]/90 px-3.5 py-2 text-xs font-medium text-[#D6D3CD] transition-colors hover:border-[#E89A3C]/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E89A3C] whitespace-nowrap"
        >
          {controlsCollapsed ? (
            <>
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
