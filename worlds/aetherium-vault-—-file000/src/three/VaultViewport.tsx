import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LAB_DEFINITIONS, type StageId } from '../game/labs';
import { createProceduralTextures } from './proceduralTextures';
import { buildOuterVault } from './vaultBuilder';
import { buildLabsEnvironment } from './labsBuilder';

export interface VaultViewportProps {
  currentStage: StageId;
  vaultDoorOpen: boolean;
  solvedStages: StageId[];
  onSelectSpecimen: (specimenId: string) => void;
  onHoverSpecimen: (specimenId: string | null) => void;
}

const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _targetFogColor = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _nudgeForward = new THREE.Vector3();
const _nudgeRight = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function VaultViewport({
  currentStage,
  vaultDoorOpen,
  solvedStages,
  onSelectSpecimen,
  onHoverSpecimen,
}: VaultViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  // Store latest React props in refs so the Three.js scene never tears down on state changes
  const stageRef = useRef<StageId>(currentStage);
  const vaultOpenRef = useRef<boolean>(vaultDoorOpen);
  const solvedSetRef = useRef<Set<string>>(new Set(solvedStages));
  const onSelectRef = useRef(onSelectSpecimen);
  const onHoverRef = useRef(onHoverSpecimen);
  const transitionTriggerRef = useRef<boolean>(false);
  const transitionStartRef = useRef<number>(0);
  const traumaRef = useRef<number>(0);

  useEffect(() => {
    const prevStage = stageRef.current;
    stageRef.current = currentStage;
    if (prevStage !== currentStage) {
      transitionTriggerRef.current = true;
      transitionStartRef.current = performance.now();
      if (currentStage === 'jackpot') {
        traumaRef.current = 0.72;
      } else if (prevStage === 'vault' && currentStage === 'lab1') {
        traumaRef.current = 0.25;
      }
    }
  }, [currentStage]);

  useEffect(() => {
    vaultOpenRef.current = vaultDoorOpen;
  }, [vaultDoorOpen]);

  useEffect(() => {
    solvedSetRef.current = new Set(solvedStages);
  }, [solvedStages]);

  useEffect(() => {
    onSelectRef.current = onSelectSpecimen;
    onHoverRef.current = onHoverSpecimen;
  }, [onSelectSpecimen, onHoverSpecimen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialDef = LAB_DEFINITIONS[stageRef.current];
    scene.background = new THREE.Color(initialDef.fogHex);
    scene.fog = new THREE.FogExp2(initialDef.fogHex, 0.022);

    // Studio Environment Reflection (mandatory on all devices)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 220);
    camera.position.set(
      initialDef.cameraOffset[0],
      initialDef.cameraOffset[1],
      initialDef.zCenter + initialDef.cameraOffset[2],
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(
      initialDef.lookOffset[0],
      initialDef.lookOffset[1],
      initialDef.zCenter + initialDef.lookOffset[2],
    );
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = Math.PI * 0.15;
    controls.minDistance = 4.5;
    controls.maxDistance = 19.5;
    controls.enablePan = false;
    controls.update();

    // Warm/Cool 3-Point Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e1b2e, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.35);
    keyLight.position.set(10, 18, 12);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 65;
      keyLight.shadow.camera.left = -16;
      keyLight.shadow.camera.right = 16;
      keyLight.shadow.camera.top = 16;
      keyLight.shadow.camera.bottom = -16;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const vaultRimLight = new THREE.PointLight(0x38bdf8, 34, 24, 1.4);
    vaultRimLight.position.set(0, 4.8, 2.5);
    scene.add(vaultRimLight);

    // Procedural Textures & Assemblies
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAniso);
    const outerVault = buildOuterVault(textures);
    scene.add(outerVault.group);

    const labsEnv = buildLabsEnvironment(textures, isSoftwareGl);
    scene.add(labsEnv.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Interactive State & Input Tracking
    let vaultOpenProgress = vaultOpenRef.current ? 1 : 0;
    let jackpotIntensity = stageRef.current === 'jackpot' ? 1 : 0;
    let cameraTransitionActive = false;
    let transitionStartMs = 0;
    const transitionDurationMs = 850;
    const transitionFromCam = new THREE.Vector3().copy(camera.position);
    const transitionFromTarget = new THREE.Vector3().copy(controls.target);
    let hoveredSpecimenId: string | null = null;
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheckMs = 0;
    const pointerParallax = { x: 0, y: 0 };
    const keysPressed = new Set<string>();

    const onControlsStart = () => {
      cameraTransitionActive = false;
    };
    controls.addEventListener('start', onControlsStart);

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      pointerParallax.x = _pointer.x;
      pointerParallax.y = _pointer.y;
    };

    const pickSpecimen = (): string | null => {
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(labsEnv.interactables, true);
      if (hits.length === 0) return null;
      const hitObj = hits[0].object;
      const specStage = hitObj.userData.stageId as string | undefined;
      const specId = hitObj.userData.specimenId as string | undefined;
      if (specStage === stageRef.current && specId) {
        return specId;
      }
      return null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePointerNdc(e.clientX, e.clientY);
      const now = performance.now();
      if (now - lastHoverCheckMs < 55) return;
      lastHoverCheckMs = now;

      const hitId = pickSpecimen();
      if (hitId !== hoveredSpecimenId) {
        hoveredSpecimenId = hitId;
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
        onHoverRef.current(hitId);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return; // Dragged to orbit, ignore click
      updatePointerNdc(e.clientX, e.clientY);
      const hitId = pickSpecimen();
      if (hitId) {
        onSelectRef.current(hitId);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      keysPressed.add(e.code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.delete(e.code);
    };

    const handleBlurOrVisibility = () => {
      keysPressed.clear();
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };

    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlurOrVisibility);
    document.addEventListener('visibilitychange', handleBlurOrVisibility);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    const startTimeMs = performance.now();
    let prevTimeMs = startTimeMs;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const nowMs = performance.now();
      const rawDt = Math.max(0.001, (nowMs - prevTimeMs) / 1000);
      prevTimeMs = nowMs;
      const dt = Math.min(rawDt, 0.16);
      const elapsed = (nowMs - startTimeMs) / 1000;

      const stage = stageRef.current;
      const def = LAB_DEFINITIONS[stage];

      if (transitionTriggerRef.current) {
        transitionTriggerRef.current = false;
        cameraTransitionActive = true;
        transitionStartMs = transitionStartRef.current || nowMs;
        transitionFromCam.copy(camera.position);
        transitionFromTarget.copy(controls.target);
      }

      // 1. Vault Door & Jackpot State Interpolation
      const targetVaultOpen = vaultOpenRef.current ? 1 : 0;
      vaultOpenProgress = THREE.MathUtils.damp(vaultOpenProgress, targetVaultOpen, 3.8, dt);
      outerVault.update(elapsed, vaultOpenProgress);

      const isJackpot = stage === 'jackpot';
      jackpotIntensity = THREE.MathUtils.damp(jackpotIntensity, isJackpot ? 1 : 0, 3.6, dt);

      // 2. Smooth Fog & Background Atmosphere Transition
      _targetFogColor.set(def.fogHex);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_targetFogColor, 1 - Math.exp(-4.5 * dt));
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(_targetFogColor, 1 - Math.exp(-4.5 * dt));
      }

      // 3. Camera Choreography (Timed Arcing Glide / Title Parallax / Jackpot Orbit / WASD Nudge)
      _desiredCamPos.set(
        def.cameraOffset[0],
        def.cameraOffset[1],
        def.zCenter + def.cameraOffset[2],
      );
      _desiredTarget.set(
        def.lookOffset[0],
        def.lookOffset[1],
        def.zCenter + def.lookOffset[2],
      );

      if (stage === 'vault') {
        _desiredCamPos.x += pointerParallax.x * 0.9;
        _desiredCamPos.y += pointerParallax.y * 0.45;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 4.0, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 4.0, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 4.0, dt);
        controls.target.lerp(_desiredTarget, 1 - Math.exp(-4.5 * dt));
      } else if (cameraTransitionActive) {
        const rawT = THREE.MathUtils.clamp((nowMs - transitionStartMs) / transitionDurationMs, 0, 1);
        const easeT = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

        camera.position.lerpVectors(transitionFromCam, _desiredCamPos, easeT);
        controls.target.lerpVectors(transitionFromTarget, _desiredTarget, easeT);

        // Smooth vertical arc when traveling between chambers so camera clears central apparatus cleanly
        const travelDist = Math.abs(_desiredTarget.z - transitionFromTarget.z);
        if (travelDist > 4) {
          camera.position.y += Math.sin(rawT * Math.PI) * 3.1;
          controls.target.y += Math.sin(rawT * Math.PI) * 1.4;
        }

        if (rawT >= 1) {
          cameraTransitionActive = false;
        }
      } else if (isJackpot) {
        const orbitAng = elapsed * 0.3;
        const targetX = Math.sin(orbitAng) * 7.8;
        const targetZ = def.zCenter + Math.cos(orbitAng) * 11.4;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 2.0, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 2.0, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 4.5 + Math.sin(elapsed * 0.7) * 0.55, 2.0, dt);
        controls.target.lerp(_desiredTarget, 1 - Math.exp(-4.0 * dt));
      }

      // WASD / Arrow smooth inspection nudge inside active lab
      if (stage !== 'vault' && keysPressed.size > 0) {
        const moveSpeed = 6.5 * dt;
        camera.getWorldDirection(_nudgeForward);
        _nudgeForward.y = 0;
        _nudgeForward.normalize();
        _nudgeRight.crossVectors(_nudgeForward, camera.up).normalize();

        if (keysPressed.has('KeyW') || keysPressed.has('ArrowUp')) {
          camera.position.addScaledVector(_nudgeForward, moveSpeed);
        }
        if (keysPressed.has('KeyS') || keysPressed.has('ArrowDown')) {
          camera.position.addScaledVector(_nudgeForward, -moveSpeed);
        }
        if (keysPressed.has('KeyA') || keysPressed.has('ArrowLeft')) {
          camera.position.addScaledVector(_nudgeRight, -moveSpeed);
        }
        if (keysPressed.has('KeyD') || keysPressed.has('ArrowRight')) {
          camera.position.addScaledVector(_nudgeRight, moveSpeed);
        }
      }

      controls.update();

      // Decaying Trauma Shake & FOV Kick
      if (traumaRef.current > 0.001) {
        const shake = traumaRef.current * traumaRef.current;
        camera.rotation.z += Math.sin(elapsed * 42) * shake * 0.035;
        camera.rotation.x += Math.cos(elapsed * 37) * shake * 0.02;
        const targetFov = 50 + shake * 9;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }
        traumaRef.current = Math.max(0, traumaRef.current - dt * 0.9);
      } else if (Math.abs(camera.fov - 50) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, 50, 6, dt);
        camera.updateProjectionMatrix();
      }

      // 4. Update 4 Ore Labs, Sector Doors & Jackpot Particles
      labsEnv.update(
        elapsed,
        dt,
        solvedSetRef.current,
        isJackpot,
        jackpotIntensity,
        hoveredSpecimenId,
      );

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    // Render initial frame immediately so first paint is never blank
    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlurOrVisibility);
      document.removeEventListener('visibilitychange', handleBlurOrVisibility);
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="vault-canvas-container"
      data-stage={currentStage}
      className="fixed inset-0 w-full h-full bg-[#07090e]"
    >
      {webglUnavailable && (
        <div className="fixed inset-0 flex items-center justify-center bg-[#07090e] text-[#eef2f7] p-8 text-center">
          <div className="max-w-md space-y-2">
            <h2 className="font-display text-2xl font-semibold">WebGL Viewport Unavailable</h2>
            <p className="text-sm text-slate-400">
              Hardware or software 3D rendering could not be initialized in this browser context.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
