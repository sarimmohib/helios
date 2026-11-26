import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { BucketListDestination } from '../data/destinations';
import { createCloudTexture, createEarthTextures } from '../utils/earthTexture';
import {
  computeHemisphereDot,
  getCameraPositionForLatLng,
  getResponsiveCameraDistance,
  latLngToVector3,
} from '../utils/geo';

interface EarthGlobeProps {
  destinations: BucketListDestination[];
  selectedId: string | null;
  visitedIds: string[];
  theme: 'dark' | 'light';
  onSelectDestination: (id: string) => void;
  resetSignal: number;
}

const GLOBE_RADIUS = 1.65;
const DEFAULT_CAMERA_DIST = 5.15;
const FOCUSED_CAMERA_DIST = 4.05;
const UP_VEC = new THREE.Vector3(0, 1, 0);

// Module-scope scratch math objects (zero GC inside render loop)
const _scratchPos = new THREE.Vector3();
const _scratchTargetCam = new THREE.Vector3();
const _scratchNormal = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const EarthGlobe: React.FC<EarthGlobeProps> = ({
  destinations,
  selectedId,
  visitedIds,
  theme,
  onSelectDestination,
  resetSignal,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pinElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const [webglError, setWebglError] = useState(false);
  const [globeReady, setGlobeReady] = useState(false);

  // Refs to keep latest React props accessible inside stable WebGL lifecycle
  const onSelectRef = useRef(onSelectDestination);
  onSelectRef.current = onSelectDestination;

  const destinationsRef = useRef(destinations);
  destinationsRef.current = destinations;

  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  const visitedIdsRef = useRef(visitedIds);
  visitedIdsRef.current = visitedIds;

  const themeRef = useRef(theme);
  themeRef.current = theme;

  const prevSelectedIdRef = useRef<string | null>(null);

  // Imperative scene hooks exposed for prop-driven updates without remounting
  const sceneCtrlRef = useRef<{
    applyTheme: (t: 'dark' | 'light') => void;
    flyToDestination: (dest: BucketListDestination) => void;
    unzoomToOverview: () => void;
    resetView: () => void;
    syncPins: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = false;

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 800;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(themeRef.current === 'dark' ? '#04070E' : '#0B162B');

    const initialAspect = width / height;
    const camera = new THREE.PerspectiveCamera(
      initialAspect < 1 ? 52 : 42,
      initialAspect,
      0.1,
      100
    );
    // Initial camera positioned to frame Europe, Middle East, and Africa nicely
    const initialDist = getResponsiveCameraDistance(
      DEFAULT_CAMERA_DIST,
      initialAspect,
      Boolean(selectedIdRef.current)
    );
    const initialCam = getCameraPositionForLatLng(28, 30, initialDist);
    camera.position.set(initialCam.x, initialCam.y, initialCam.z);

    // Studio environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Lighting rig: warm sunlight key + cool space fill + rim highlight
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.7);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    sunLight.position.set(5, 2.5, 6);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rimLight.position.set(-5, -2, -5);
    scene.add(rimLight);

    // Starfield
    const starCount = 900;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      // Deterministic pseudo-random distribution on sphere shell
      const u = ((i * 73) % 1000) / 1000;
      const v = ((i * 199) % 1000) / 1000;
      const theta = u * 2 * Math.PI;
      const phi = Math.acos(2 * v - 1);
      const r = 18 + (i % 9) * 1.4;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      // Subtle star temperature tint
      const tint = i % 5 === 0 ? [0.73, 0.9, 1] : i % 7 === 0 ? [1, 0.93, 0.76] : [0.95, 0.97, 1];
      starColors[i * 3] = tint[0];
      starColors[i * 3 + 1] = tint[1];
      starColors[i * 3 + 2] = tint[2];
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Earth Textures (day + night cached cleanly)
    const nightTex = createEarthTextures('night');
    const dayTex = createEarthTextures('day');
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    nightTex.map.anisotropy = maxAniso;
    dayTex.map.anisotropy = maxAniso;
    const cloudTex = createCloudTexture();

    const earthGroup = new THREE.Group();
    scene.add(earthGroup);

    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
    const activeTex = themeRef.current === 'dark' ? nightTex : dayTex;
    const earthMat = new THREE.MeshStandardMaterial({
      map: activeTex.map,
      bumpMap: activeTex.bumpMap,
      bumpScale: 0.028,
      roughnessMap: activeTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.06,
      envMapIntensity: 0.35,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earthMesh);

    // Cloud shell
    const cloudGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.013, 48, 36);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudTex,
      transparent: true,
      opacity: themeRef.current === 'dark' ? 0.32 : 0.48,
      depthWrite: false,
      roughness: 0.95,
      envMapIntensity: 0.2,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    earthGroup.add(cloudMesh);

    // Atmospheric rim shell
    const atmosGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.065, 48, 36);
    const atmosMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: {
          value: new THREE.Color(themeRef.current === 'dark' ? 0x38bdf8 : 0x60a5fa),
        },
        uIntensity: { value: themeRef.current === 'dark' ? 0.7 : 0.85 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewPosition = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vec3 viewDir = normalize(vViewPosition);
          float rim = pow(0.65 - dot(vNormal, -viewDir), 3.0);
          gl_FragColor = vec4(uColor, clamp(rim * uIntensity, 0.0, 0.65));
        }
      `,
    });
    const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
    earthGroup.add(atmosMesh);

    // Subtle orbital ring
    const ringGeo = new THREE.TorusGeometry(GLOBE_RADIUS * 1.24, 0.004, 8, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
    });
    const orbitalRing = new THREE.Mesh(ringGeo, ringMat);
    orbitalRing.rotation.x = Math.PI / 2.25;
    orbitalRing.rotation.y = 0.18;
    scene.add(orbitalRing);

    // Build composite 3D destination pins (base disc + mast + luminous beacon)
    const pinGroup = new THREE.Group();
    earthGroup.add(pinGroup);

    const discGeo = new THREE.RingGeometry(0.018, 0.032, 24);
    const mastGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.09, 8);
    const headGeo = new THREE.SphereGeometry(0.025, 16, 12);
    const hitGeo = new THREE.SphereGeometry(0.11, 10, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    const pinEntries = new Map<
      string,
      {
        group: THREE.Group;
        headMat: THREE.MeshStandardMaterial;
        discMat: THREE.MeshBasicMaterial;
        hitMesh: THREE.Mesh;
        surfaceNormal: THREE.Vector3;
        dest: BucketListDestination;
      }
    >();

    for (const dest of destinationsRef.current) {
      const unitPos = latLngToVector3(dest.lat, dest.lng, 1);
      const normal = new THREE.Vector3(unitPos.x, unitPos.y, unitPos.z).normalize();

      const itemGroup = new THREE.Group();
      itemGroup.position.copy(normal).multiplyScalar(GLOBE_RADIUS + 0.003);
      itemGroup.quaternion.setFromUnitVectors(UP_VEC, normal);

      const discMat = new THREE.MeshBasicMaterial({
        color: dest.accentHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.rotation.x = -Math.PI / 2;
      itemGroup.add(disc);

      const mastMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.7,
        roughness: 0.3,
      });
      const mast = new THREE.Mesh(mastGeo, mastMat);
      mast.position.y = 0.045;
      itemGroup.add(mast);

      const headMat = new THREE.MeshStandardMaterial({
        color: dest.accentHex,
        emissive: new THREE.Color(dest.accentHex),
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.2,
      });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 0.095;
      itemGroup.add(head);

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.07;
      hitMesh.userData.destinationId = dest.id;
      itemGroup.add(hitMesh);

      pinGroup.add(itemGroup);
      pinEntries.set(dest.id, {
        group: itemGroup,
        headMat,
        discMat,
        hitMesh,
        surfaceNormal: normal,
        dest,
      });
    }

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.45;
    controls.maxDistance = 10.0;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.8;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 0.35;

    // Camera fly-to transition state
    let flyTarget: THREE.Vector3 | null = null;
    controls.addEventListener('start', () => {
      flyTarget = null;
      controls.autoRotate = false;
    });

    // Project 3D pins to 2D HTML button overlay positions (zero React setState!)
    const safeContainer = container;
    function updateProjectedPins() {
      const w = safeContainer.clientWidth || 1200;
      const h = safeContainer.clientHeight || 800;
      const visibleIds = new Set(destinationsRef.current.map((d) => d.id));

      for (const [id, entry] of pinEntries.entries()) {
        const el = pinElsRef.current[id];
        if (!el) continue;

        if (!visibleIds.has(id)) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          el.setAttribute('aria-hidden', 'true');
          continue;
        }

        const dot = computeHemisphereDot(entry.surfaceNormal, camera.position);
        if (dot <= 0.27) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          el.setAttribute('aria-hidden', 'true');
          continue;
        }

        // Project slightly above pin head for crisp label clearance
        _scratchPos
          .copy(entry.surfaceNormal)
          .multiplyScalar(GLOBE_RADIUS + 0.13)
          .project(camera);

        const screenX = (_scratchPos.x * 0.5 + 0.5) * w;
        const screenY = (-_scratchPos.y * 0.5 + 0.5) * h;

        let fade = Math.min(1, (dot - 0.27) * 4.8);
        const isSelected = id === selectedIdRef.current;
        const hudVisible = w >= 1024 || !selectedIdRef.current;
        // Soften non-selected pins if they graze the top-left HUD title corner
        if (hudVisible && !isSelected && screenX < 255 && screenY < 96) {
          fade = Math.min(fade, 0.22);
        }
        el.style.opacity = fade.toFixed(3);
        el.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.pointerEvents = fade > 0.35 ? 'auto' : 'none';
        el.setAttribute('aria-hidden', fade > 0.35 ? 'false' : 'true');
      }
    }

    function syncPinAppearance() {
      const activeIds = new Set(destinationsRef.current.map((d) => d.id));
      const visitedSet = new Set(visitedIdsRef.current);
      const selId = selectedIdRef.current;

      for (const [id, entry] of pinEntries.entries()) {
        entry.group.visible = activeIds.has(id);
        const isSelected = id === selId;
        const isVisited = visitedSet.has(id);
        const colorHex = isSelected
          ? '#F59E0B'
          : isVisited
          ? '#10B981'
          : entry.dest.accentHex;

        entry.headMat.color.set(colorHex);
        entry.headMat.emissive.set(colorHex);
        entry.headMat.emissiveIntensity = isSelected ? 1.15 : 0.55;
        entry.discMat.color.set(colorHex);
        entry.group.scale.setScalar(isSelected ? 1.38 : 1.0);
      }
    }

    // Raycasting for clicking 3D pin beacons directly on the canvas
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const clickableMeshes = Array.from(pinEntries.values()).map((e) => e.hitMesh);
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(
        ev.clientX - pointerDownPos.x,
        ev.clientY - pointerDownPos.y
      );
      if (dist > 10) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const destId = hits[0].object.userData.destinationId as string | undefined;
        if (destId) {
          onSelectRef.current(destId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // Frame / render orchestration (Software-WebGL paced vs GPU rAF)
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepScene(dt: number): boolean {
      let needsAnotherFrame = false;

      if (flyTarget) {
        if (isSoftwareGl) {
          camera.position.copy(flyTarget);
          flyTarget = null;
        } else {
          const factor = 1 - Math.exp(-5.5 * dt);
          camera.position.lerp(flyTarget, factor);
          // Keep camera on orbital radius smoothly
          const desiredLen = flyTarget.length();
          camera.position.normalize().multiplyScalar(
            THREE.MathUtils.lerp(camera.position.length(), desiredLen, factor)
          );
          if (camera.position.distanceTo(flyTarget) < 0.018) {
            camera.position.copy(flyTarget);
            flyTarget = null;
          } else {
            needsAnotherFrame = true;
          }
        }
        camera.lookAt(0, 0, 0);
      }

      if (!isSoftwareGl) {
        cloudMesh.rotation.y += dt * 0.012;
        if (controls.autoRotate && !selectedIdRef.current) {
          needsAnotherFrame = true;
        }
      }

      controls.update();
      updateProjectedPins();
      return needsAnotherFrame;
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;
        renderDirty = false;
        const keepGoing = stepScene(dt);
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || keepGoing) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    // GPU continuous gentle loop vs software on-demand
    let gpuLoopId = 0;
    function startGpuLoop() {
      const tick = (now: number) => {
        if (disposed) return;
        const dt = Math.min((now - lastTime) / 1000, 0.08);
        lastTime = now;
        stepScene(dt);
        renderer.render(scene, camera);
        gpuLoopId = requestAnimationFrame(tick);
      };
      gpuLoopId = requestAnimationFrame(tick);
    }

    let lastWidth = width;
    let lastHeight = height;

    if (isSoftwareGl) {
      controls.addEventListener('change', requestRender);
      syncPinAppearance();
      stepScene(0);
      renderer.render(scene, camera);
      setGlobeReady(true);
    } else {
      renderer.compile(scene, camera);
      syncPinAppearance();
      stepScene(0);
      renderer.render(scene, camera);
      setGlobeReady(true);
      startGpuLoop();
    }

    const handleResize = () => {
      if (!safeContainer || disposed) return;
      const w = safeContainer.clientWidth || 1200;
      const h = safeContainer.clientHeight || 800;
      if (w === lastWidth && h === lastHeight) return;
      lastWidth = w;
      lastHeight = h;

      const aspect = w / h;
      camera.aspect = aspect;
      // Keep Earth cleanly framed even in narrower split-drawer or mobile viewports
      camera.fov = aspect < 1 ? 52 : 42;
      camera.updateProjectionMatrix();

      // Re-fit orbital radius for portrait vs landscape containers
      const isFocused = Boolean(selectedIdRef.current);
      const baseDist = isFocused ? FOCUSED_CAMERA_DIST : DEFAULT_CAMERA_DIST;
      const adaptedDist = getResponsiveCameraDistance(baseDist, aspect, isFocused);
      if (flyTarget) {
        flyTarget.normalize().multiplyScalar(adaptedDist);
      } else {
        camera.position.normalize().multiplyScalar(adaptedDist);
      }

      renderer.setSize(w, h);
      updateProjectedPins();
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        requestRender();
      }
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(safeContainer);

    // Expose imperative handlers for React prop updates
    sceneCtrlRef.current = {
      applyTheme: (t: 'dark' | 'light') => {
        const tex = t === 'dark' ? nightTex : dayTex;
        earthMat.map = tex.map;
        earthMat.bumpMap = tex.bumpMap;
        earthMat.roughnessMap = tex.roughnessMap;
        earthMat.needsUpdate = true;
        scene.background = new THREE.Color(t === 'dark' ? '#04070E' : '#0B162B');
        cloudMat.opacity = t === 'dark' ? 0.32 : 0.48;
        atmosMat.uniforms.uColor.value.set(t === 'dark' ? 0x38bdf8 : 0x60a5fa);
        atmosMat.uniforms.uIntensity.value = t === 'dark' ? 0.7 : 0.85;
        if (isSoftwareGl) requestRender();
      },
      flyToDestination: (dest: BucketListDestination) => {
        controls.autoRotate = false;
        const w = safeContainer.clientWidth || 1200;
        const h = safeContainer.clientHeight || 800;
        const dist = getResponsiveCameraDistance(FOCUSED_CAMERA_DIST, w / h, true);
        const target = getCameraPositionForLatLng(dest.lat, dest.lng, dist);
        _scratchTargetCam.set(target.x, target.y, target.z);
        flyTarget = _scratchTargetCam.clone();
        if (isSoftwareGl) {
          camera.position.copy(flyTarget);
          camera.lookAt(0, 0, 0);
          flyTarget = null;
          controls.update();
          updateProjectedPins();
          requestRender();
        }
      },
      unzoomToOverview: () => {
        const w = safeContainer.clientWidth || 1200;
        const h = safeContainer.clientHeight || 800;
        const dist = getResponsiveCameraDistance(DEFAULT_CAMERA_DIST, w / h, false);
        const dir = camera.position.clone();
        if (dir.lengthSq() < 0.0001) {
          const def = getCameraPositionForLatLng(28, 30, dist);
          flyTarget = new THREE.Vector3(def.x, def.y, def.z);
        } else {
          flyTarget = dir.normalize().multiplyScalar(dist);
        }
        controls.autoRotate = !isSoftwareGl;
        if (isSoftwareGl) {
          camera.position.copy(flyTarget);
          camera.lookAt(0, 0, 0);
          flyTarget = null;
          controls.update();
          updateProjectedPins();
          requestRender();
        }
      },
      resetView: () => {
        const w = safeContainer.clientWidth || 1200;
        const h = safeContainer.clientHeight || 800;
        const dist = getResponsiveCameraDistance(DEFAULT_CAMERA_DIST, w / h, false);
        const def = getCameraPositionForLatLng(28, 30, dist);
        flyTarget = new THREE.Vector3(def.x, def.y, def.z);
        controls.autoRotate = !isSoftwareGl;
        if (isSoftwareGl) {
          camera.position.copy(flyTarget);
          camera.lookAt(0, 0, 0);
          flyTarget = null;
          controls.update();
          updateProjectedPins();
          requestRender();
        }
      },
      syncPins: () => {
        syncPinAppearance();
        updateProjectedPins();
        if (isSoftwareGl) requestRender();
      },
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(gpuLoopId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      discGeo.dispose();
      mastGeo.dispose();
      headGeo.dispose();
      hitGeo.dispose();
      hitMat.dispose();
      nightTex.map.dispose();
      nightTex.bumpMap.dispose();
      nightTex.roughnessMap.dispose();
      dayTex.map.dispose();
      dayTex.bumpMap.dispose();
      dayTex.roughnessMap.dispose();
      cloudTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneCtrlRef.current = null;
    };
  }, []);

  // React to theme prop changes cleanly without tearing down WebGL
  useEffect(() => {
    sceneCtrlRef.current?.applyTheme(theme);
  }, [theme]);

  // React to filtered destinations or visited state changes
  useEffect(() => {
    sceneCtrlRef.current?.syncPins();
  }, [destinations, visitedIds, selectedId]);

  // Fly camera to selected destination, or auto-unzoom back out when deselected
  useEffect(() => {
    const prevId = prevSelectedIdRef.current;
    prevSelectedIdRef.current = selectedId;

    if (!selectedId) {
      if (prevId) {
        sceneCtrlRef.current?.unzoomToOverview();
      }
      return;
    }
    const dest = destinations.find((d) => d.id === selectedId);
    if (dest) {
      sceneCtrlRef.current?.flyToDestination(dest);
    }
  }, [selectedId, destinations]);

  // Reset orbital camera when resetSignal increments
  useEffect(() => {
    if (resetSignal > 0) {
      sceneCtrlRef.current?.resetView();
    }
  }, [resetSignal]);

  const visitedSet = new Set(visitedIds);

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none bg-[#04070E]"
      data-testid="earth-globe-stage"
      data-selected-id={selectedId ?? ''}
      data-theme={theme}
      data-globe-ready={globeReady ? 'true' : 'false'}
    >
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        data-testid="earth-webgl-mount"
      />

      {/* Graceful fallback if WebGL context is unavailable */}
      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070B14] text-slate-200 p-8 text-center">
          <div className="w-48 h-48 rounded-full border border-sky-400/30 bg-gradient-to-br from-sky-900/50 via-slate-900 to-indigo-950 flex items-center justify-center mb-6">
            <span className="font-display text-lg font-semibold text-sky-300">
              Orbital View
            </span>
          </div>
          <p className="text-sm text-slate-300 max-w-md">
            3D WebGL viewport is paused in this browser environment. Select any destination from the dock below to inspect its interactive map, photography, and travel conditions.
          </p>
        </div>
      )}

      {/* Accessible 3D-Projected Interactive Destination Pins */}
      {!webglError && (
        <div
          className="absolute inset-0 pointer-events-none overflow-hidden z-10"
          aria-label="Interactive Earth destination pins"
        >
          {destinations.map((dest) => {
            const isSelected = dest.id === selectedId;
            const isVisited = visitedSet.has(dest.id);

            return (
              <button
                key={dest.id}
                ref={(el) => {
                  pinElsRef.current[dest.id] = el;
                }}
                type="button"
                onClick={() => onSelectDestination(dest.id)}
                aria-label={
                  isSelected
                    ? `Zoom out from ${dest.name}`
                    : `Explore ${dest.name}`
                }
                title={
                  isSelected
                    ? 'Tap again to zoom out'
                    : `Explore ${dest.name}`
                }
                aria-pressed={isSelected}
                data-pin-id={dest.id}
                style={{ opacity: 0, left: 0, top: 0 }}
                className={`absolute pointer-events-none touch-manipulation flex items-center gap-1.5 px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-0 rounded-md text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 shadow-md border border-amber-300 z-20'
                    : theme === 'dark'
                    ? 'bg-[#0D131F]/92 text-slate-100 border border-slate-700/80 hover:border-sky-400 hover:text-sky-300'
                    : 'bg-white/95 text-slate-900 border border-slate-300 hover:border-sky-600 hover:text-sky-700 shadow-sm'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isSelected
                      ? '#0F172A'
                      : isVisited
                      ? '#10B981'
                      : dest.accentHex,
                  }}
                />
                <span>{dest.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
