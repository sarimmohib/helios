import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ARENA_MAX_RADIUS,
  ARENA_OBSTACLES,
  CHAMPIONS,
  CHAMPION_ORDER,
  ChampionId,
  GameMode,
  STORM_DPS,
  STORM_INITIAL_RADIUS,
  computeStormRadius,
  evaluateBattleRoyaleState,
  groundHeightAt,
  pushOutOfObstacles,
  resolveMeleeHit,
} from '../game/rules';
import { audioEngine } from '../game/audio';
import { ArenaMaterials, createArenaMaterials } from './materials';
import {
  CharacterRig,
  ModernPyramidHandle,
  createChampionshipCrown,
  createChampionModel,
  createColonnadePillar,
  createModernPyramid,
  createObelisk,
  createPickupMesh,
} from './models';

export interface KillFeedEntry {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  time: number;
}

export interface HudSnapshot {
  mode: GameMode;
  selectedChampion: ChampionId;
  playerHp: number;
  playerMaxHp: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  specialCooldown: number;
  specialMaxCooldown: number;
  isGuarding: boolean;
  aliveCount: number;
  totalCount: number;
  stormRadius: number;
  inStorm: boolean;
  matchTime: number;
  eliminations: number;
  damageDealt: number;
  playerPlacement: number;
  winnerName: string;
  cutsceneTitle: string;
  cutsceneSubtitle: string;
  killFeed: KillFeedEntry[];
}

type AiPolicy = 'duelist' | 'skirmisher' | 'opportunist';

interface Combatant {
  id: string;
  archetype: ChampionId;
  name: string;
  isPlayer: boolean;
  policy: AiPolicy;
  rig: CharacterRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  koTimer: number;
  eliminations: number;
  walkPhase: number;
  attackState: 'idle' | 'windup' | 'active' | 'recovery';
  attackTimer: number;
  attackKind: 'basic' | 'special';
  attackHitIds: Set<string>;
  dashTimer: number;
  dashCooldown: number;
  specialCooldown: number;
  isGuarding: boolean;
  guardElapsed: number;
  hitFlashTimer: number;
  speedBoostTimer: number;
  aiDecisionTimer: number;
  aiTargetId: string | null;
  aiStrafeDir: number;
}

interface PickupEntity {
  id: string;
  kind: 'heal' | 'surge';
  x: number;
  z: number;
  active: boolean;
  respawnTimer: number;
  mesh: THREE.Group;
}

interface Projectile {
  active: boolean;
  ownerId: string;
  color: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  damage: number;
  mesh: THREE.Mesh;
}

interface SlashVfx {
  active: boolean;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

interface SparkParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

// Pre-allocated scratch math helpers (zero GC inside tick)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _white = new THREE.Color(0xffffff);
const _black = new THREE.Color(0x000000);

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ArenaEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private materials: ArenaMaterials;
  private isSoftwareGl: boolean;

  private terrainGeo: THREE.PlaneGeometry;
  private terrainMesh: THREE.Mesh;
  private pyramids: ModernPyramidHandle[] = [];
  private stormWall: THREE.Mesh;
  private crownGroup: THREE.Group;
  private dustPoints: THREE.Points;
  private dustPositions: Float32Array;
  private sparkInstanced: THREE.InstancedMesh;
  private sparks: SparkParticle[] = [];
  private projectiles: Projectile[] = [];
  private slashes: SlashVfx[] = [];

  private showcaseRigs: Map<ChampionId, CharacterRig> = new Map();
  private combatants: Combatant[] = [];
  private pickups: PickupEntity[] = [];

  private mode: GameMode = 'title';
  private selectedChampion: ChampionId = 'ottoman';
  private matchTime = 0;
  private shiftPhase = 0;
  private stormRadius = STORM_INITIAL_RADIUS;
  private hitstopTimer = 0;
  private cameraTrauma = 0;
  private cameraYaw = 0;
  private cameraPitch = 0.34;
  private cutsceneTimer = 0;
  private duelCutsceneShown = false;
  private playerEliminationOrder = 0;
  private damageDealt = 0;
  private winnerName = '';
  private killFeed: KillFeedEntry[] = [];
  private killSeq = 1;

  // Input state
  private keysHeld = new Set<string>();
  private justPressed = new Set<string>();
  private leftMouseHeld = false;
  private rightMouseHeld = false;
  private parryFlashTimer = 0;
  private attackComboStep = 0;
  private cursorNormX = 0;
  private cursorNormY = 0;
  private hasCursorPos = false;
  private lastHoverClientX: number | null = null;
  private lastHoverClientY: number | null = null;
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchLookId: number | null = null;
  private touchLookStartX = 0;
  private touchLookStartY = 0;
  private touchLookLastX = 0;
  private touchLookLastY = 0;
  private touchLookStartTime = 0;
  private touchLookMoved = false;

  // Loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private lastNow = performance.now();
  private lastHudPush = 0;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    autostart = false,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareGl();

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.setAttribute('data-testid', 'arena-canvas');
    this.container.appendChild(this.renderer.domElement);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height, false);

    // Scene & atmospheric golden desert horizon
    this.scene = new THREE.Scene();
    const horizonColor = new THREE.Color(0xdc9d58);
    this.scene.background = horizonColor;
    this.scene.fog = new THREE.FogExp2(0xdc9d58, 0.0068);

    this.camera = new THREE.PerspectiveCamera(54, width / height, 0.25, 340);
    this.camera.position.set(0, 3.6, 12.6);

    // Mandatory Studio Environment Map (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.materials = createArenaMaterials(this.renderer, this.isSoftwareGl);

    // Build Sky, Lighting, Terrain, Modern Pyramids, Pickups, Showcase, and VFX pools
    this.buildLightingAndSky();
    const { terrainGeo, terrainMesh } = this.buildEnvironment();
    this.terrainGeo = terrainGeo;
    this.terrainMesh = terrainMesh;
    this.stormWall = this.buildStormWall();
    this.crownGroup = this.buildCrownPedestal();
    this.buildPickups();
    this.buildTitleShowcase();

    const { points, positions } = this.buildDustParticles();
    this.dustPoints = points;
    this.dustPositions = positions;

    this.sparkInstanced = this.buildSparkPool();
    this.buildProjectileAndSlashPools();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    if (autostart) {
      this.startMatchDirect();
    } else {
      this.enterTitleMode();
    }

    this.lastNow = performance.now();
    this.frameId = requestAnimationFrame(() => this.tick());
  }

  private buildLightingAndSky() {
    // Warm golden desert key sun + cool azure hemisphere fill
    const hemi = new THREE.HemisphereLight(0x88c0f5, 0xc28546, 0.78);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe0a3, 2.25);
    sun.position.set(38, 56, 34);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    const d = 54;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 160;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    // Subtle cool rim directional light from behind the pyramids
    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rim.position.set(-34, 22, -48);
    this.scene.add(rim);

    // Procedural warm golden-hour desert sky dome
    const skyGeo = new THREE.SphereGeometry(260, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x16395c) },
        midColor: { value: new THREE.Color(0xc58148) },
        bottomColor: { value: new THREE.Color(0xdc9d58) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(bottomColor, midColor, smoothstep(-0.05, 0.2, h));
          col = mix(col, topColor, smoothstep(0.18, 0.72, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
  }

  private buildEnvironment() {
    // 1. Sculpted shifting desert sand terrain reaching seamlessly to horizon
    const terrainGeo = new THREE.PlaneGeometry(260, 260, 72, 72);
    terrainGeo.rotateX(-Math.PI / 2);
    this.updateTerrainHeights(terrainGeo, 0);

    const terrainMesh = new THREE.Mesh(terrainGeo, this.materials.sandMaterial);
    terrainMesh.receiveShadow = true;
    this.scene.add(terrainMesh);

    // 2. Central Archaeological Sandstone Plaza (offset +0.025 on Y to prevent Z-fighting)
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(17.6, 18.4, 0.25, 48),
      this.materials.plazaMaterial,
    );
    plaza.position.y = -0.09;
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Outer stepped gold-trimmed ring around central plaza
    const plazaRim = new THREE.Mesh(
      new THREE.TorusGeometry(17.8, 0.22, 8, 64),
      this.materials.brushedGoldMaterial,
    );
    plazaRim.rotation.x = Math.PI / 2;
    plazaRim.position.y = 0.05;
    this.scene.add(plazaRim);

    // 3. Modern Sandstone Causeway leading north toward the Grand Neo-Pyramid
    const causeway = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.16, 20),
      this.materials.limestoneMaterial,
    );
    causeway.position.set(0, -0.02, -21);
    causeway.receiveShadow = true;
    this.scene.add(causeway);

    // 4. Three Monumental Modern Archaeological Pyramids
    const grandPyr = createModernPyramid(
      this.materials,
      13.5,
      26,
      this.materials.solarAmberEmissive,
    );
    grandPyr.group.position.set(0, groundHeightAt(0, -38, 0), -38);
    this.scene.add(grandPyr.group);
    this.pyramids.push(grandPyr);

    const westPyr = createModernPyramid(
      this.materials,
      10.2,
      19,
      this.materials.solarCyanEmissive,
    );
    westPyr.group.position.set(-39, groundHeightAt(-39, 24, 0), 24);
    westPyr.group.rotation.y = 0.45;
    this.scene.add(westPyr.group);
    this.pyramids.push(westPyr);

    const eastPyr = createModernPyramid(
      this.materials,
      10.2,
      19,
      this.materials.solarCyanEmissive,
    );
    eastPyr.group.position.set(39, groundHeightAt(39, 24, 0), 24);
    eastPyr.group.rotation.y = -0.45;
    this.scene.add(eastPyr.group);
    this.pyramids.push(eastPyr);

    // 5. Obelisks and Colonnade Pillars from ARENA_OBSTACLES
    for (const obs of ARENA_OBSTACLES) {
      if (obs.kind === 'obelisk') {
        const ob = createObelisk(this.materials, 9.5);
        ob.position.set(obs.x, groundHeightAt(obs.x, obs.z, 0), obs.z);
        this.scene.add(ob);
      } else if (obs.kind === 'pillar') {
        const pil = createColonnadePillar(this.materials);
        pil.position.set(obs.x, groundHeightAt(obs.x, obs.z, 0), obs.z);
        this.scene.add(pil);
      }
    }

    // 6. Instanced desert rocks & excavation survey markers scattered around outer dunes
    const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xb28756,
      roughness: 0.9,
      metalness: 0.05,
    });
    const rockCount = 44;
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const tint = new THREE.Color();
    for (let i = 0; i < rockCount; i++) {
      const angle = (i / rockCount) * Math.PI * 2 + (i % 3) * 0.21;
      const dist = 34 + (i % 5) * 7.5;
      const rx = Math.cos(angle) * dist;
      const rz = Math.sin(angle) * dist;
      const ry = groundHeightAt(rx, rz, 0);
      const s = 0.75 + (i % 4) * 0.35;
      _dummy.position.set(rx, ry + s * 0.3, rz);
      _dummy.rotation.set(i * 0.4, i * 1.1, i * 0.2);
      _dummy.scale.set(s * 1.3, s * 0.7, s);
      _dummy.updateMatrix();
      rocks.setMatrixAt(i, _dummy.matrix);
      tint.setHSL(0.09, 0.32, 0.48 + (i % 4) * 0.05);
      rocks.setColorAt(i, tint);
    }
    rocks.computeBoundingSphere();
    this.scene.add(rocks);

    return { terrainGeo, terrainMesh };
  }

  private updateTerrainHeights(geo: THREE.PlaneGeometry, phase: number) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = groundHeightAt(x, z, phase);
      pos.setY(i, h);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  private buildStormWall(): THREE.Mesh {
    const geo = new THREE.CylinderGeometry(1, 1, 24, 48, 1, true);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        time: { value: 0 },
        colorA: { value: new THREE.Color(0xf59e0b) },
        colorB: { value: new THREE.Color(0x9a3412) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec3 colorA;
        uniform vec3 colorB;
        varying vec2 vUv;
        void main() {
          float wave = sin(vUv.x * 36.0 + time * 3.0) * 0.5 + 0.5;
          float band = sin(vUv.y * 14.0 - time * 2.4) * 0.5 + 0.5;
          float fade = (1.0 - smoothstep(0.15, 1.0, vUv.y));
          vec3 col = mix(colorB, colorA, wave * 0.65 + band * 0.35);
          float alpha = (0.14 + 0.22 * wave * band) * fade;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const wall = new THREE.Mesh(geo, mat);
    wall.position.y = 10;
    wall.scale.set(STORM_INITIAL_RADIUS, 1, STORM_INITIAL_RADIUS);
    this.scene.add(wall);
    return wall;
  }

  private buildCrownPedestal(): THREE.Group {
    const crown = createChampionshipCrown(this.materials);
    crown.position.set(0, 4.4, -3.5);
    this.scene.add(crown);
    return crown;
  }

  private buildPickups() {
    const spots: Array<{ x: number; z: number; kind: 'heal' | 'surge' }> = [
      { x: -12, z: -12, kind: 'heal' },
      { x: 12, z: -12, kind: 'surge' },
      { x: -12, z: 12, kind: 'surge' },
      { x: 12, z: 12, kind: 'heal' },
      { x: 0, z: -21, kind: 'heal' },
      { x: 0, z: 24, kind: 'surge' },
    ];
    spots.forEach((s, idx) => {
      const mesh = createPickupMesh(s.kind, this.materials);
      mesh.position.set(s.x, groundHeightAt(s.x, s.z, 0), s.z);
      this.scene.add(mesh);
      this.pickups.push({
        id: `pickup-${idx}`,
        kind: s.kind,
        x: s.x,
        z: s.z,
        active: true,
        respawnTimer: 0,
        mesh,
      });
    });
  }

  private buildTitleShowcase() {
    // Place all 4 iconic champions side-by-side in ONE dramatic frame on the central dais
    const xOffsets = [-4.2, -1.4, 1.4, 4.2];
    CHAMPION_ORDER.forEach((id, idx) => {
      const rig = createChampionModel(id, this.materials, false);
      rig.root.position.set(xOffsets[idx], 0, 1.8);
      rig.root.rotation.y = 0;
      rig.root.scale.setScalar(1.0);
      this.scene.add(rig.root);
      this.showcaseRigs.set(id, rig);
    });
  }

  private buildDustParticles() {
    const count = 200;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 110;
      positions[i * 3 + 1] = 0.4 + Math.random() * 7.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 110;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfde68a,
      size: 0.24,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    return { points, positions };
  }

  private buildSparkPool(): THREE.InstancedMesh {
    const capacity = 96;
    const geo = new THREE.OctahedronGeometry(0.14, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const inst = new THREE.InstancedMesh(geo, mat, capacity);
    inst.frustumCulled = false;
    for (let i = 0; i < capacity; i++) {
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
      inst.setColorAt(i, _white);
      this.sparks.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.4,
        color: new THREE.Color(0xfbbf24),
      });
    }
    this.scene.add(inst);
    return inst;
  }

  private buildProjectileAndSlashPools() {
    const projGeo = new THREE.SphereGeometry(0.32, 10, 8);
    for (let i = 0; i < 16; i++) {
      const mesh = new THREE.Mesh(
        projGeo,
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        ownerId: '',
        color: 0x38bdf8,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vz: 0,
        life: 0,
        damage: 18,
        mesh,
      });
    }

    const slashGeo = new THREE.RingGeometry(1.1, 2.7, 24, 1, -Math.PI * 0.45, Math.PI * 0.9);
    slashGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(
        slashGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.slashes.push({
        active: false,
        life: 0,
        maxLife: 0.22,
        mesh,
      });
    }
  }

  private spawnSparks(x: number, y: number, z: number, colorHex: number, count: number) {
    let spawned = 0;
    for (let i = 0; i < this.sparks.length && spawned < count; i++) {
      const sp = this.sparks[i];
      if (!sp.active) {
        sp.active = true;
        sp.x = x;
        sp.y = y;
        sp.z = z;
        const a = Math.random() * Math.PI * 2;
        const spd = 3.5 + Math.random() * 6.5;
        sp.vx = Math.cos(a) * spd;
        sp.vy = 2.5 + Math.random() * 5.0;
        sp.vz = Math.sin(a) * spd;
        sp.life = 0.28 + Math.random() * 0.24;
        sp.maxLife = sp.life;
        sp.color.setHex(colorHex);
        spawned++;
      }
    }
  }

  private spawnSlash(x: number, y: number, z: number, yaw: number, colorHex: number, scale = 1) {
    for (const s of this.slashes) {
      if (!s.active) {
        s.active = true;
        s.life = 0.22;
        s.maxLife = 0.22;
        s.mesh.visible = true;
        s.mesh.position.set(x, y + 1.1, z);
        s.mesh.rotation.set(0, yaw - Math.PI / 2, 0);
        s.mesh.scale.set(scale, 1, scale);
        (s.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
        return;
      }
    }
  }

  private spawnProjectile(
    ownerId: string,
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    damage: number,
    colorHex: number,
  ) {
    for (const p of this.projectiles) {
      if (!p.active) {
        p.active = true;
        p.ownerId = ownerId;
        p.x = x;
        p.y = y + 1.2;
        p.z = z;
        p.vx = vx;
        p.vz = vz;
        p.life = 1.6;
        p.damage = damage;
        p.color = colorHex;
        p.mesh.visible = true;
        p.mesh.position.set(p.x, p.y, p.z);
        (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
        return;
      }
    }
  }

  private clearCombatants() {
    for (const c of this.combatants) {
      this.scene.remove(c.rig.root);
    }
    this.combatants = [];
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const s of this.slashes) {
      s.active = false;
      s.mesh.visible = false;
    }
  }

  private spawnBattleRoyaleRoster() {
    this.clearCombatants();

    // 8 Combatants total: Player + remaining 3 iconic champions + 4 arena contenders
    const allIds: ChampionId[] = [
      this.selectedChampion,
      ...CHAMPION_ORDER.filter((id) => id !== this.selectedChampion),
      'ottoman',
      'marvel',
      'viking',
      'pharaoh',
    ];

    const contenderNames: Record<ChampionId, string[]> = {
      ottoman: ['Bayezid Pasha', 'Suleiman Sipahi'],
      marvel: ['Aegis Prime', 'Hyperion Nova'],
      viking: ['Ragnar Stormaxe', 'Freya Frostblade'],
      pharaoh: ['Ramses Aurelius', 'Anubis Sentinel'],
    };
    const usedCounts: Record<ChampionId, number> = {
      ottoman: 0,
      marvel: 0,
      viking: 0,
      pharaoh: 0,
    };

    const spawnPoints: Array<[number, number]> = [
      [0, 11], // Player: open central causeway facing Grand Neo-Pyramid!
      [-14, -10],
      [14, -10],
      [-26, 6],
      [26, 6],
      [-17, 25],
      [17, 25],
      [0, -18],
    ];

    const policies: AiPolicy[] = ['duelist', 'skirmisher', 'opportunist'];

    allIds.forEach((archetype, idx) => {
      const isPlayer = idx === 0;
      const spec = CHAMPIONS[archetype];
      const countIdx = usedCounts[archetype]++;
      const name = contenderNames[archetype][countIdx] || spec.name;
      const rig = createChampionModel(archetype, this.materials, !isPlayer && countIdx > 0);
      const [sx, sz] = spawnPoints[idx];
      const sy = groundHeightAt(sx, sz, this.shiftPhase);
      rig.root.position.set(sx, sy, sz);

      // Player faces straight toward Grand Neo-Pyramid (-Z, yaw = Math.PI)
      const yaw = isPlayer ? Math.PI : Math.atan2(-sx, -sz);
      rig.root.rotation.y = yaw;

      this.scene.add(rig.root);

      this.combatants.push({
        id: isPlayer ? 'player' : `ai-${idx}`,
        archetype,
        name,
        isPlayer,
        policy: policies[idx % policies.length],
        rig,
        x: sx,
        z: sz,
        vx: 0,
        vz: 0,
        yaw,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        alive: true,
        koTimer: 0,
        eliminations: 0,
        walkPhase: 0,
        attackState: 'idle',
        attackTimer: 0,
        attackKind: 'basic',
        attackHitIds: new Set(),
        dashTimer: 0,
        dashCooldown: 0,
        specialCooldown: 0,
        isGuarding: false,
        guardElapsed: 0,
        hitFlashTimer: 0,
        speedBoostTimer: 0,
        aiDecisionTimer: 0.2 + idx * 0.08,
        aiTargetId: null,
        aiStrafeDir: idx % 2 === 0 ? 1 : -1,
      });
    });

    // Reset pickups
    this.pickups.forEach((p) => {
      p.active = true;
      p.respawnTimer = 0;
      p.mesh.visible = true;
    });

    this.matchTime = 0;
    this.stormRadius = STORM_INITIAL_RADIUS;
    this.duelCutsceneShown = false;
    this.playerEliminationOrder = 0;
    this.damageDealt = 0;
    this.winnerName = '';
    this.killFeed = [];
    this.cameraYaw = 0; // behind player looking toward -Z Grand Pyramid
    this.cameraPitch = 0.34;
    this.parryFlashTimer = 0;
    this.attackComboStep = 0;
    this.stormWall.scale.set(this.stormRadius, 1, this.stormRadius);
    this.crownGroup.position.set(0, 9.5, 0);
  }

  private resetTransientInputs() {
    this.keysHeld.clear();
    this.justPressed.clear();
    this.leftMouseHeld = false;
    this.rightMouseHeld = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchLookId = null;
    this.lastHoverClientX = null;
    this.lastHoverClientY = null;
  }

  public selectChampion(id: ChampionId) {
    this.selectedChampion = id;
    audioEngine.playPickup();
    this.pushHud(true);
  }

  public enterTitleMode() {
    this.clearCombatants();
    this.mode = 'title';
    document.body.dataset.state = 'title';
    this.showcaseRigs.forEach((rig) => {
      rig.root.visible = true;
    });
    this.crownGroup.position.set(0, 4.4, -3.5);
    this.crownGroup.scale.set(1, 1, 1);
    this.stormWall.scale.set(STORM_INITIAL_RADIUS, 1, STORM_INITIAL_RADIUS);
    this.resetTransientInputs();
    this.pushHud(true);
  }

  public startMatchWithCutscene() {
    audioEngine.startAmbientWind();
    audioEngine.playCutsceneChord();
    this.showcaseRigs.forEach((rig) => {
      rig.root.visible = false;
    });
    this.spawnBattleRoyaleRoster();
    this.mode = 'cutscene_intro';
    this.cutsceneTimer = 3.4;
    document.body.dataset.state = 'playing';
    this.resetTransientInputs();
    this.pushHud(true);
  }

  public startMatchDirect() {
    this.showcaseRigs.forEach((rig) => {
      rig.root.visible = false;
    });
    this.spawnBattleRoyaleRoster();
    this.mode = 'playing';
    this.cutsceneTimer = 0;
    document.body.dataset.state = 'playing';
    this.resetTransientInputs();
    this.pushHud(true);
  }

  public skipCutscene() {
    if (this.mode === 'cutscene_intro' || this.mode === 'cutscene_duel') {
      this.mode = 'playing';
      this.cutsceneTimer = 0;
      document.body.dataset.state = 'playing';
      this.pushHud(true);
    } else if (this.mode === 'cutscene_victory') {
      this.mode = 'gameover';
      document.body.dataset.state = 'gameover';
      this.pushHud(true);
    }
  }

  public setPaused(paused: boolean) {
    if (paused && this.mode === 'playing') {
      this.mode = 'paused';
      document.body.dataset.state = 'paused';
      this.resetTransientInputs();
      this.pushHud(true);
    } else if (!paused && this.mode === 'paused') {
      this.mode = 'playing';
      document.body.dataset.state = 'playing';
      this.resetTransientInputs();
      this.pushHud(true);
    }
  }

  public triggerPlayerAction(action: 'attack' | 'special' | 'dash' | 'guard-start' | 'guard-end') {
    if (this.mode !== 'playing') return;
    if (action === 'attack') this.justPressed.add('KeyJ');
    if (action === 'special') this.justPressed.add('KeyE');
    if (action === 'dash') this.justPressed.add('Space');
    if (action === 'guard-start') {
      this.keysHeld.add('KeyQ');
      this.justPressed.add('KeyQ');
    }
    if (action === 'guard-end') this.keysHeld.delete('KeyQ');
  }

  public setTouchMove(x: number, z: number) {
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveZ = THREE.MathUtils.clamp(z, -1, 1);
  }

  public applyTouchLookDelta(dx: number, dy: number) {
    if (this.mode !== 'playing') return;
    this.cameraYaw -= dx * 0.0068;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.0042, 0.14, 0.85);
  }

  public renderMinimap(ctx: CanvasRenderingContext2D, size: number) {
    ctx.clearRect(0, 0, size, size);
    const half = size / 2;
    const scale = half / ARENA_MAX_RADIUS;

    // Desert sand disc
    ctx.fillStyle = '#1b150e';
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.fill();

    // Central sandstone plaza
    ctx.fillStyle = '#3c3022';
    ctx.beginPath();
    ctx.arc(half, half, 18 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Pyramids & Obelisks
    for (const obs of ARENA_OBSTACLES) {
      const mx = half + obs.x * scale;
      const mz = half + obs.z * scale;
      if (obs.kind === 'pyramid') {
        ctx.fillStyle = '#d97706';
        const r = obs.radius * scale * 0.9;
        ctx.fillRect(mx - r, mz - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(mx - 2, mz - 2, 4, 4);
      }
    }

    // Shrinking Sandstorm circle
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(half, half, this.stormRadius * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Pickups
    for (const p of this.pickups) {
      if (!p.active) continue;
      ctx.fillStyle = p.kind === 'heal' ? '#fbbf24' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(half + p.x * scale, half + p.z * scale, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Combatants
    for (const c of this.combatants) {
      if (!c.alive) continue;
      const cx = half + c.x * scale;
      const cz = half + c.z * scale;
      if (c.isPlayer) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cz, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(cx, cz, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.addEventListener('mouseleave', this.onMouseLeave);
    this.renderer.domElement.addEventListener('touchstart', this.onTouchStart, { passive: false });
    this.renderer.domElement.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.renderer.domElement.addEventListener('touchend', this.onTouchEnd, { passive: false });
    this.renderer.domElement.addEventListener('touchcancel', this.onTouchEnd, { passive: false });
  }

  private unbindEvents() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('mouseleave', this.onMouseLeave);
    this.renderer.domElement.removeEventListener('touchstart', this.onTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.onTouchMove);
    this.renderer.domElement.removeEventListener('touchend', this.onTouchEnd);
    this.renderer.domElement.removeEventListener('touchcancel', this.onTouchEnd);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    const code = e.code;
    this.keysHeld.add(code);
    this.justPressed.add(code);

    if (code === 'Escape' || code === 'KeyP') {
      if (this.mode === 'playing') {
        this.setPaused(true);
      } else if (this.mode === 'paused') {
        this.setPaused(false);
      } else if (this.mode === 'cutscene_intro' || this.mode === 'cutscene_duel') {
        this.skipCutscene();
      }
    } else if (code === 'Space' && (this.mode === 'cutscene_intro' || this.mode === 'cutscene_duel')) {
      this.skipCutscene();
    } else if (code === 'KeyM') {
      audioEngine.setMuted(!audioEngine.isMuted());
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private onBlur = () => {
    this.resetTransientInputs();
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.resetTransientInputs();
    }
  };

  private onMouseLeave = () => {
    this.hasCursorPos = false;
    this.lastHoverClientX = null;
    this.lastHoverClientY = null;
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.mode !== 'playing') return;
    if (e.button === 0) {
      this.leftMouseHeld = true;
      this.justPressed.add('MouseLeft');
    } else if (e.button === 2) {
      e.preventDefault();
      this.rightMouseHeld = true;
      this.justPressed.add('MouseRight');
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.cursorNormX = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      this.cursorNormY = THREE.MathUtils.clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      this.hasCursorPos = true;
    }

    if (this.mode !== 'playing') {
      this.lastHoverClientX = e.clientX;
      this.lastHoverClientY = e.clientY;
      return;
    }

    if (document.pointerLockElement === this.renderer.domElement) {
      this.cameraYaw -= e.movementX * 0.0048;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + e.movementY * 0.0034, 0.14, 0.85);
      return;
    }

    if (this.lastHoverClientX !== null && this.lastHoverClientY !== null) {
      const dx = e.clientX - this.lastHoverClientX;
      const dy = e.clientY - this.lastHoverClientY;
      if (Math.abs(dx) < 260 && Math.abs(dy) < 260) {
        this.cameraYaw -= dx * 0.0055;
        this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.0036, 0.14, 0.85);
      }
    }
    this.lastHoverClientX = e.clientX;
    this.lastHoverClientY = e.clientY;
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.leftMouseHeld = false;
    } else if (e.button === 2) {
      this.rightMouseHeld = false;
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onTouchStart = (e: TouchEvent) => {
    if (this.mode !== 'playing') return;
    e.preventDefault();
    if (this.touchLookId === null && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      this.touchLookId = t.identifier;
      this.touchLookStartX = t.clientX;
      this.touchLookStartY = t.clientY;
      this.touchLookLastX = t.clientX;
      this.touchLookLastY = t.clientY;
      this.touchLookStartTime = performance.now();
      this.touchLookMoved = false;
    }
  };

  private onTouchMove = (e: TouchEvent) => {
    if (this.mode !== 'playing' || this.touchLookId === null) return;
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.touchLookId) {
        const dx = t.clientX - this.touchLookLastX;
        const dy = t.clientY - this.touchLookLastY;
        this.touchLookLastX = t.clientX;
        this.touchLookLastY = t.clientY;
        if (Math.hypot(t.clientX - this.touchLookStartX, t.clientY - this.touchLookStartY) > 10) {
          this.touchLookMoved = true;
        }
        this.cameraYaw -= dx * 0.0068;
        this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.0042, 0.14, 0.85);
        break;
      }
    }
  };

  private onTouchEnd = (e: TouchEvent) => {
    if (this.touchLookId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.touchLookId) {
        const elapsed = performance.now() - this.touchLookStartTime;
        if (this.mode === 'playing' && !this.touchLookMoved && elapsed < 260) {
          this.justPressed.add('MouseLeft');
        }
        this.touchLookId = null;
        break;
      }
    }
  };

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) {
          this.frameId = requestAnimationFrame(() => this.tick());
        }
      });
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    let polls = 0;
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      polls++;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED && polls < 24) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick() {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastNow) / 1000;
    this.lastNow = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.updateScene(dt, now);
    this.renderer.render(this.scene, this.camera);

    if (now - this.lastHudPush >= 100) {
      this.pushHud(false);
    }
    this.scheduleNextFrame();
  }

  private updateScene(dt: number, now: number) {
    // Animate shifting desert sands & rotating modern pyramid capstones
    this.shiftPhase += dt * 0.9;
    if (this.materials.sandMaterial.map) {
      this.materials.sandMaterial.map.offset.x += dt * 0.018;
      this.materials.sandMaterial.map.offset.y += dt * 0.008;
    }
    if (this.materials.sandMaterial.bumpMap) {
      this.materials.sandMaterial.bumpMap.offset.copy(
        this.materials.sandMaterial.map!.offset,
      );
    }

    // Subtle undulating dune vertices outside plaza
    this.updateTerrainHeights(this.terrainGeo, this.shiftPhase);

    this.pyramids.forEach((p, idx) => {
      p.capstone.rotation.y += dt * (idx === 0 ? 0.5 : -0.65);
      p.capstone.position.y = (idx === 0 ? 28.6 : 21.6) + Math.sin(this.shiftPhase * 1.4 + idx) * 0.45;
    });

    (this.stormWall.material as THREE.ShaderMaterial).uniforms.time.value += dt;

    // Wind-blown sand dust
    for (let i = 0; i < this.dustPositions.length; i += 3) {
      this.dustPositions[i] += dt * 7.5;
      this.dustPositions[i + 2] += dt * 2.2;
      if (this.dustPositions[i] > 55) this.dustPositions[i] = -55;
      if (this.dustPositions[i + 2] > 55) this.dustPositions[i + 2] = -55;
    }
    (this.dustPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // Update particles & slashes
    this.updateVfx(dt);

    if (this.mode === 'title') {
      this.updateTitleShowcase(dt, now);
    } else if (this.mode === 'cutscene_intro') {
      this.updateIntroCutscene(dt);
    } else if (this.mode === 'cutscene_duel') {
      this.updateDuelCutscene(dt);
    } else if (this.mode === 'cutscene_victory') {
      this.updateVictoryCutscene(dt);
    } else if (this.mode === 'playing') {
      this.updatePlaying(dt);
    } else if (this.mode === 'gameover') {
      // Gentle triumphant or atmospheric orbit behind the outcome
      this.crownGroup.rotation.y += dt * 1.1;
    }

    this.justPressed.clear();
  }

  private updateTitleShowcase(dt: number, now: number) {
    const t = now * 0.001;
    this.crownGroup.rotation.y += dt * 0.85;
    this.crownGroup.position.y = 4.4 + Math.sin(t * 1.8) * 0.25;

    const xOffsets = [-4.2, -1.4, 1.4, 4.2];
    CHAMPION_ORDER.forEach((id, idx) => {
      const rig = this.showcaseRigs.get(id);
      if (!rig) return;
      const isSelected = id === this.selectedChampion;
      const targetZ = isSelected ? 2.65 : 1.75;
      rig.root.position.x = xOffsets[idx];
      rig.root.position.z = THREE.MathUtils.damp(rig.root.position.z, targetZ, 7, dt);
      rig.root.position.y = 0;
      rig.root.scale.setScalar(1.0);

      // Subtle heroic idle breathing
      rig.torso.position.y = 0.9 + Math.sin(t * 2.2 + idx) * 0.025;
      rig.rightArm.rotation.x = isSelected ? -0.35 + Math.sin(t * 2.5) * 0.08 : -0.1;
      rig.leftArm.rotation.x = 0.06;
      (rig.auraRing.material as THREE.MeshBasicMaterial).opacity = isSelected ? 0.92 : 0.28;
    });

    // Camera frames all 4 champions in one frame with the Grand Neo-Pyramid rising behind them
    const aspect = this.camera.aspect || 1;
    const camZ = aspect < 1 ? Math.min(25.0, 11.4 / Math.max(0.45, aspect)) : 11.4;
    const camYBase = aspect < 1 ? 5.6 : 3.25;
    const parallaxX = this.hasCursorPos ? this.cursorNormX * 1.15 : 0;
    const parallaxY = this.hasCursorPos ? -this.cursorNormY * 0.35 : 0;
    _camPos.set(
      Math.sin(t * 0.28) * 1.45 + parallaxX,
      camYBase + Math.sin(t * 0.4) * 0.14 + parallaxY,
      camZ,
    );
    _camTarget.set(parallaxX * 0.25, aspect < 1 ? -0.35 : 1.95, -6.5);
    this.camera.position.lerp(_camPos, 1 - Math.exp(-5 * dt));
    this.camera.lookAt(_camTarget);
  }

  private updateIntroCutscene(dt: number) {
    this.cutsceneTimer -= dt;
    const progress = 1 - Math.max(0, this.cutsceneTimer) / 3.4;
    const eased = progress * progress * (3 - 2 * progress);

    this.crownGroup.rotation.y += dt * 1.2;

    const player = this.combatants.find((c) => c.isPlayer);
    const px = player ? player.x : 0;
    const pz = player ? player.z : 11;

    // Sweep from high beside Grand Neo-Pyramid capstone down behind the chosen champion
    const startPos = _v1.set(18, 22, -22);
    const endPos = _v2.set(px, 4.6, pz + 8.6);
    _camPos.lerpVectors(startPos, endPos, eased);

    const startLook = new THREE.Vector3(0, 8, -32);
    const endLook = new THREE.Vector3(px, 1.6, pz - 6);
    _camTarget.lerpVectors(startLook, endLook, eased);

    this.camera.position.copy(_camPos);
    this.camera.lookAt(_camTarget);

    if (this.cutsceneTimer <= 0) {
      this.mode = 'playing';
      document.body.dataset.state = 'playing';
      this.pushHud(true);
    }
  }

  private updateDuelCutscene(dt: number) {
    this.cutsceneTimer -= dt;
    this.crownGroup.rotation.y += dt * 2.0;
    this.crownGroup.position.y = THREE.MathUtils.damp(this.crownGroup.position.y, 2.8, 4, dt);

    const rival = this.combatants.find((c) => !c.isPlayer && c.alive);
    const rx = rival ? rival.x : 0;
    const rz = rival ? rival.z : 0;

    const t = 1 - Math.max(0, this.cutsceneTimer) / 2.2;
    _camPos.set(
      rx * 0.5 + Math.sin(t * Math.PI) * 8,
      5.2,
      rz * 0.5 + Math.cos(t * Math.PI) * 8,
    );
    _camTarget.set(rx * 0.4, 2.0, rz * 0.4);
    this.camera.position.lerp(_camPos, 1 - Math.exp(-6 * dt));
    this.camera.lookAt(_camTarget);

    if (this.cutsceneTimer <= 0) {
      this.mode = 'playing';
      document.body.dataset.state = 'playing';
      this.pushHud(true);
    }
  }

  private updateVictoryCutscene(dt: number) {
    this.cutsceneTimer -= dt;
    const winner = this.combatants.find((c) => c.alive) || this.combatants[0];
    if (winner) {
      // Descend Championship Crown smoothly onto the champion's head!
      const crownTargetY = groundHeightAt(winner.x, winner.z, this.shiftPhase) + 2.52;
      this.crownGroup.position.x = THREE.MathUtils.damp(this.crownGroup.position.x, winner.x, 5, dt);
      this.crownGroup.position.z = THREE.MathUtils.damp(this.crownGroup.position.z, winner.z, 5, dt);
      this.crownGroup.position.y = THREE.MathUtils.damp(this.crownGroup.position.y, crownTargetY, 3.8, dt);
      this.crownGroup.rotation.y += dt * 1.4;
      this.crownGroup.scale.setScalar(0.55);

      // Periodic celebratory gold sparks
      if (Math.random() < 0.35) {
        this.spawnSparks(winner.x, crownTargetY, winner.z, 0xfbbf24, 3);
      }

      const angle = (2.8 - this.cutsceneTimer) * 1.15;
      _camPos.set(
        winner.x + Math.sin(angle) * 6.2,
        groundHeightAt(winner.x, winner.z, this.shiftPhase) + 2.7,
        winner.z + Math.cos(angle) * 6.2,
      );
      _camTarget.set(winner.x, groundHeightAt(winner.x, winner.z, this.shiftPhase) + 1.5, winner.z);
      this.camera.position.lerp(_camPos, 1 - Math.exp(-5 * dt));
      this.camera.lookAt(_camTarget);
    }

    if (this.cutsceneTimer <= 0) {
      this.mode = 'gameover';
      document.body.dataset.state = 'gameover';
      this.pushHud(true);
    }
  }

  private updatePlaying(dt: number) {
    // Hitstop freeze for heavy combat feel (camera shake & VFX continue ticking!)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateGameplayCamera(dt);
      return;
    }

    this.matchTime += dt;
    this.stormRadius = computeStormRadius(this.matchTime);
    this.stormWall.scale.set(this.stormRadius, 1, this.stormRadius);
    this.crownGroup.rotation.y += dt * 1.1;
    this.crownGroup.position.set(0, 8.6 + Math.sin(this.matchTime * 2) * 0.35, -3.5);

    // Update Pickups
    for (const p of this.pickups) {
      if (!p.active) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.active = true;
          p.mesh.visible = true;
        }
      } else {
        p.mesh.rotation.y += dt * 1.8;
        p.mesh.position.y = groundHeightAt(p.x, p.z, this.shiftPhase);
      }
    }

    // AI attack token budget (max 2 concurrent AI attackers targeting player)
    let playerTargetedAttacks = 0;
    for (const c of this.combatants) {
      if (!c.isPlayer && c.alive && c.attackState !== 'idle' && c.aiTargetId === 'player') {
        playerTargetedAttacks++;
      }
    }

    // Update every combatant
    for (const c of this.combatants) {
      if (!c.alive) {
        if (c.koTimer > 0) {
          c.koTimer = Math.max(0, c.koTimer - dt);
          const t = 1 - c.koTimer / 0.45;
          c.rig.bodyPivot.rotation.x = t * (Math.PI / 2);
          c.rig.root.position.y = groundHeightAt(c.x, c.z, this.shiftPhase) - t * 0.35;
          if (c.koTimer <= 0) {
            c.rig.root.visible = false;
          }
        }
        continue;
      }

      c.dashCooldown = Math.max(0, c.dashCooldown - dt);
      c.specialCooldown = Math.max(0, c.specialCooldown - dt);
      c.speedBoostTimer = Math.max(0, c.speedBoostTimer - dt);
      if (c.hitFlashTimer > 0) {
        c.hitFlashTimer = Math.max(0, c.hitFlashTimer - dt);
        const flashOn = c.hitFlashTimer > 0;
        for (const m of c.rig.hitMaterials) {
          if (flashOn) m.emissive.setHex(0xffffff);
          else m.emissive.copy(_black);
        }
      }

      // Sandstorm DPS check
      const distCenter = Math.hypot(c.x, c.z);
      if (distCenter > this.stormRadius) {
        c.hp -= STORM_DPS * dt;
        if (c.hp <= 0) {
          this.eliminateCombatant(c, null, 'Shifting Sandstorm');
          continue;
        }
      }

      if (c.isPlayer) {
        this.updatePlayerCombatant(c, dt);
      } else {
        playerTargetedAttacks = this.updateAiCombatant(c, dt, playerTargetedAttacks);
      }

      this.updateCombatantPhysicsAndAnim(c, dt);
      this.checkPickupCollision(c);
    }

    this.updateProjectiles(dt);

    // Check Battle Royale completion or Final Duel Cutscene
    const status = evaluateBattleRoyaleState(
      this.combatants.map((c) => ({
        id: c.id,
        name: c.name,
        isPlayer: c.isPlayer,
        alive: c.alive,
        hp: c.hp,
        eliminations: c.eliminations,
      })),
      this.playerEliminationOrder || undefined,
    );

    if (status.isFinalDuel && !this.duelCutsceneShown) {
      this.duelCutsceneShown = true;
      this.mode = 'cutscene_duel';
      this.cutsceneTimer = 2.2;
      audioEngine.playCutsceneChord();
      this.pushHud(true);
      return;
    }

    if (status.winnerId) {
      const winner = this.combatants.find((c) => c.id === status.winnerId);
      this.winnerName = winner ? winner.name : 'Champion';
      if (winner?.isPlayer) {
        this.mode = 'cutscene_victory';
        this.cutsceneTimer = 2.8;
        audioEngine.playVictoryFanfare();
        this.pushHud(true);
        return;
      } else {
        this.mode = 'gameover';
        document.body.dataset.state = 'gameover';
        this.pushHud(true);
        return;
      }
    }

    if (!status.playerAlive) {
      this.mode = 'gameover';
      document.body.dataset.state = 'gameover';
      this.pushHud(true);
      return;
    }

    this.updateGameplayCamera(dt);
  }

  private updatePlayerCombatant(c: Combatant, dt: number) {
    const spec = CHAMPIONS[c.archetype];

    // Camera yaw keys fallback (Z/C) and smooth screen-edge cursor turn for 360° look without pointer lock
    if (this.keysHeld.has('KeyZ')) this.cameraYaw += dt * 2.1;
    if (this.keysHeld.has('KeyC')) this.cameraYaw -= dt * 2.1;
    if (
      document.pointerLockElement !== this.renderer.domElement &&
      this.hasCursorPos &&
      Math.abs(this.cursorNormX) > 0.78
    ) {
      const edgeStrength = (Math.abs(this.cursorNormX) - 0.78) / 0.22;
      this.cameraYaw -= Math.sign(this.cursorNormX) * edgeStrength * 1.75 * dt;
    }

    // Movement input relative to camera yaw (keyboard + mobile virtual joystick)
    let moveX = this.touchMoveX;
    let moveZ = this.touchMoveZ;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveZ -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveZ += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) moveX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) moveX += 1;

    const moveMag = Math.hypot(moveX, moveZ);
    const hasMove = moveMag > 0.1;
    let worldDirX = 0;
    let worldDirZ = 0;
    const throttle = hasMove ? Math.min(1, moveMag) : 0;
    if (hasMove) {
      const nx = moveX / moveMag;
      const nz = moveZ / moveMag;
      const cos = Math.cos(this.cameraYaw);
      const sin = Math.sin(this.cameraYaw);
      worldDirX = nx * cos + nz * sin;
      worldDirZ = -nx * sin + nz * cos;
    }

    if (this.parryFlashTimer > 0) {
      this.parryFlashTimer = Math.max(0, this.parryFlashTimer - dt);
    }

    // Right-click / Q: Instant Parry Pulse + Sustained Guard
    const guardPressedNow = this.justPressed.has('MouseRight') || this.justPressed.has('KeyQ');
    if (guardPressedNow && c.dashTimer <= 0) {
      c.yaw = this.cameraYaw + Math.PI;
      if (c.attackState === 'windup' && c.attackKind === 'basic') {
        c.attackState = 'idle';
        c.attackTimer = 0;
      }
      this.parryFlashTimer = 0.28;
      this.cameraTrauma = Math.max(this.cameraTrauma, 0.14);
      const gy = groundHeightAt(c.x, c.z, this.shiftPhase);
      this.spawnSparks(c.x, gy + 1.15, c.z, 0x38bdf8, 10);
      this.spawnSlash(c.x, gy + 0.15, c.z, c.yaw, 0x38bdf8, 1.15);
      audioEngine.playHit(false, true);
    }

    const wantGuard = this.keysHeld.has('KeyQ') || this.rightMouseHeld || this.parryFlashTimer > 0;
    c.isGuarding = wantGuard && c.attackState === 'idle' && c.dashTimer <= 0;
    c.guardElapsed = c.isGuarding ? c.guardElapsed + dt : 0;

    // Sand Dash (`Space` or `Shift`)
    if (
      (this.justPressed.has('Space') || this.justPressed.has('ShiftLeft')) &&
      c.dashCooldown <= 0 &&
      c.dashTimer <= 0
    ) {
      c.dashTimer = 0.22;
      c.dashCooldown = 1.65;
      c.isGuarding = false;
      this.parryFlashTimer = 0;
      const dx = hasMove ? worldDirX : -Math.sin(this.cameraYaw);
      const dz = hasMove ? worldDirZ : -Math.cos(this.cameraYaw);
      c.yaw = Math.atan2(dx, dz);
      c.vx = dx * 24;
      c.vz = dz * 24;
      this.spawnSparks(c.x, groundHeightAt(c.x, c.z, this.shiftPhase) + 0.4, c.z, 0xfde68a, 8);
      audioEngine.playDash();
    }

    // Primary Strike (`MouseLeft`, `KeyJ`, `KeyF`) — aimed in camera look direction
    if (
      (this.justPressed.has('MouseLeft') ||
        this.justPressed.has('KeyJ') ||
        this.justPressed.has('KeyF')) &&
      c.attackState === 'idle' &&
      c.dashTimer <= 0
    ) {
      c.yaw = this.cameraYaw + Math.PI;
      this.parryFlashTimer = 0;
      this.beginAttack(c, 'basic');
    }

    // Special Ability (`KeyE`) — aimed in camera look direction
    if (
      this.justPressed.has('KeyE') &&
      c.specialCooldown <= 0 &&
      c.attackState === 'idle' &&
      c.dashTimer <= 0
    ) {
      c.yaw = this.cameraYaw + Math.PI;
      this.parryFlashTimer = 0;
      this.beginAttack(c, 'special');
      c.specialCooldown = spec.specialCooldown;
    }

    if (c.dashTimer <= 0) {
      const speedMult =
        (c.isGuarding ? 0.5 : 1) *
        (c.attackState !== 'idle' ? 0.42 : 1) *
        (c.speedBoostTimer > 0 ? 1.32 : 1);
      const targetVx = worldDirX * spec.speed * throttle * speedMult;
      const targetVz = worldDirZ * spec.speed * throttle * speedMult;
      const damp = 1 - Math.exp(-14 * dt);
      c.vx = THREE.MathUtils.lerp(c.vx, targetVx, damp);
      c.vz = THREE.MathUtils.lerp(c.vz, targetVz, damp);

      if (hasMove && c.attackState === 'idle') {
        const targetYaw = Math.atan2(worldDirX, worldDirZ);
        let diff = targetYaw - c.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        c.yaw += diff * (1 - Math.exp(-14 * dt));
      }
    }
  }

  private updateAiCombatant(
    c: Combatant,
    dt: number,
    playerTargetedAttacks: number,
  ): number {
    const spec = CHAMPIONS[c.archetype];
    c.aiDecisionTimer -= dt;

    // Pick target: nearest alive rival or pickup when low HP
    let nearestTarget: Combatant | null = null;
    let nearestDist = Infinity;
    for (const other of this.combatants) {
      if (other.id === c.id || !other.alive) continue;
      const d = Math.hypot(other.x - c.x, other.z - c.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearestTarget = other;
      }
    }
    c.aiTargetId = nearestTarget ? nearestTarget.id : null;

    let goalX = 0;
    let goalZ = 0;
    const distFromCenter = Math.hypot(c.x, c.z);

    // Priority 1: Stay inside shrinking Sandstorm Ring!
    if (distFromCenter > this.stormRadius - 4) {
      goalX = -c.x / Math.max(1, distFromCenter);
      goalZ = -c.z / Math.max(1, distFromCenter);
    } else if (c.policy === 'opportunist' && c.hp < c.maxHp * 0.48) {
      // Priority 2: Opportunist seeks nearest active heal pickup
      let bestP: PickupEntity | null = null;
      let bestPDist = Infinity;
      for (const p of this.pickups) {
        if (!p.active || p.kind !== 'heal') continue;
        const d = Math.hypot(p.x - c.x, p.z - c.z);
        if (d < bestPDist) {
          bestPDist = d;
          bestP = p;
        }
      }
      if (bestP) {
        const dx = bestP.x - c.x;
        const dz = bestP.z - c.z;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        goalX = dx / len;
        goalZ = dz / len;
      }
    }

    if (goalX === 0 && goalZ === 0 && nearestTarget) {
      const dx = nearestTarget.x - c.x;
      const dz = nearestTarget.z - c.z;
      const len = Math.max(0.01, nearestDist);
      const nx = dx / len;
      const nz = dz / len;

      // Face target
      const targetYaw = Math.atan2(nx, nz);
      let diff = targetYaw - c.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      c.yaw += diff * (1 - Math.exp(-9 * dt));

      if (c.policy === 'skirmisher') {
        // Kites at mid-range (6-10m) and fires energy projectiles
        if (nearestDist < 5.5) {
          goalX = -nx + -nz * 0.5 * c.aiStrafeDir;
          goalZ = -nz + nx * 0.5 * c.aiStrafeDir;
        } else if (nearestDist > 10.5) {
          goalX = nx;
          goalZ = nz;
        } else {
          goalX = -nz * c.aiStrafeDir;
          goalZ = nx * c.aiStrafeDir;
        }
      } else {
        // Duelist / Opportunist closes distance with slight flank angle
        if (nearestDist > spec.attackRange * 0.85) {
          goalX = nx - nz * 0.25 * c.aiStrafeDir;
          goalZ = nz + nx * 0.25 * c.aiStrafeDir;
        } else {
          goalX = -nz * 0.6 * c.aiStrafeDir;
          goalZ = nx * 0.6 * c.aiStrafeDir;
        }
      }

      // Attack decision
      if (c.aiDecisionTimer <= 0 && c.attackState === 'idle') {
        c.aiDecisionTimer = 0.45 + Math.random() * 0.5;
        if (Math.random() < 0.28) c.aiStrafeDir *= -1;

        const canHitPlayer = !nearestTarget.isPlayer || playerTargetedAttacks < 2;
        if (canHitPlayer) {
          if (c.policy === 'skirmisher' && nearestDist < 13 && nearestDist > 3.5) {
            const color = parseInt(spec.accentColor.replace('#', ''), 16);
            this.spawnProjectile(
              c.id,
              c.x + nx * 0.9,
              groundHeightAt(c.x, c.z, this.shiftPhase),
              c.z + nz * 0.9,
              nx * 16,
              nz * 16,
              Math.round(spec.attackDamage * 0.72),
              color,
            );
            audioEngine.playStrike(1.25);
          } else if (nearestDist <= spec.attackRange + 0.4) {
            if (c.specialCooldown <= 0 && Math.random() < 0.32) {
              this.beginAttack(c, 'special');
              c.specialCooldown = spec.specialCooldown + 2.0;
            } else {
              this.beginAttack(c, 'basic');
            }
            if (nearestTarget.isPlayer) playerTargetedAttacks++;
          }
        }
      }
    }

    const gLen = Math.hypot(goalX, goalZ);
    if (gLen > 0.01) {
      goalX /= gLen;
      goalZ /= gLen;
    }

    const spd = spec.speed * 0.84 * (c.attackState !== 'idle' ? 0.35 : 1);
    const damp = 1 - Math.exp(-8 * dt);
    c.vx = THREE.MathUtils.lerp(c.vx, goalX * spd, damp);
    c.vz = THREE.MathUtils.lerp(c.vz, goalZ * spd, damp);

    return playerTargetedAttacks;
  }

  private beginAttack(c: Combatant, kind: 'basic' | 'special') {
    c.attackKind = kind;
    c.attackState = 'windup';
    c.attackTimer = kind === 'special' ? 0.36 : c.isPlayer ? 0.09 : 0.36;
    c.attackHitIds.clear();
    c.isGuarding = false;

    if (c.isPlayer && kind === 'basic') {
      this.attackComboStep = (this.attackComboStep + 1) % 3;
      this.cameraTrauma = Math.max(this.cameraTrauma, 0.12);
      const gy = groundHeightAt(c.x, c.z, this.shiftPhase);
      const accentHex = parseInt(CHAMPIONS[c.archetype].accentColor.replace('#', ''), 16);
      this.spawnSparks(
        c.x + Math.sin(c.yaw) * 0.9,
        gy + 1.15,
        c.z + Math.cos(c.yaw) * 0.9,
        accentHex,
        6,
      );
    }

    if (kind === 'special') {
      audioEngine.playSpecial();
    } else {
      audioEngine.playStrike(c.isPlayer ? 1.0 + this.attackComboStep * 0.08 : 0.88);
    }
  }

  private updateCombatantPhysicsAndAnim(c: Combatant, dt: number) {
    const spec = CHAMPIONS[c.archetype];

    // Attack State Machine: windup -> active -> recovery -> idle
    if (c.attackState !== 'idle') {
      c.attackTimer -= dt;
      if (c.attackState === 'windup') {
        // Show glowing ground telegraph ring for windup
        const mat = c.rig.telegraphRing.material as THREE.MeshBasicMaterial;
        mat.opacity = c.isPlayer ? 0.25 : 0.6;
        mat.color.setHex(c.attackKind === 'special' ? 0xf59e0b : 0xef4444);

        if (c.attackTimer <= 0) {
          c.attackState = 'active';
          c.attackTimer = 0.18;
          mat.opacity = 0;

          // Forward lunge impulse & VFX
          const lx = Math.sin(c.yaw);
          const lz = Math.cos(c.yaw);
          c.vx += lx * (c.attackKind === 'special' ? 10 : 5.5);
          c.vz += lz * (c.attackKind === 'special' ? 10 : 5.5);

          const accentHex = parseInt(spec.accentColor.replace('#', ''), 16);
          const yPos = groundHeightAt(c.x, c.z, this.shiftPhase);
          if (c.attackKind === 'special') {
            this.spawnSlash(c.x, yPos, c.z, c.yaw, accentHex, 1.85);
            this.spawnSparks(c.x, yPos + 1.1, c.z, accentHex, 14);
            if (c.archetype === 'pharaoh') {
              c.hp = Math.min(c.maxHp, c.hp + 15);
            }
            if (c.archetype === 'marvel') {
              this.spawnProjectile(
                c.id,
                c.x + lx * 1.1,
                yPos,
                c.z + lz * 1.1,
                lx * 22,
                lz * 22,
                26,
                0x38bdf8,
              );
            }
          } else {
            this.spawnSlash(c.x + lx * 0.9, yPos, c.z + lz * 0.9, c.yaw, accentHex, 1.0);
          }
        }
      } else if (c.attackState === 'active') {
        this.resolveActiveAttackHits(c);
        if (c.attackTimer <= 0) {
          c.attackState = 'recovery';
          c.attackTimer = c.attackKind === 'special' ? 0.26 : 0.14;
        }
      } else if (c.attackState === 'recovery') {
        if (c.attackTimer <= 0) {
          c.attackState = 'idle';
        }
      }
    } else {
      (c.rig.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    if (c.dashTimer > 0) {
      c.dashTimer = Math.max(0, c.dashTimer - dt);
    }

    // Integrate position and resolve pyramid/obelisk/bounds collisions
    c.x += c.vx * dt;
    c.z += c.vz * dt;
    const pushed = pushOutOfObstacles(c.x, c.z, 0.88);
    c.x = pushed.x;
    c.z = pushed.z;

    const gy = groundHeightAt(c.x, c.z, this.shiftPhase);
    c.rig.root.position.set(c.x, gy, c.z);
    c.rig.root.rotation.y = c.yaw;

    // Distance-synced gait animation & squash-stretch
    const speed = Math.hypot(c.vx, c.vz);
    c.walkPhase += speed * dt * 1.15;
    const stride = Math.min(1, speed / 7) * Math.sin(c.walkPhase);

    c.rig.leftLeg.rotation.x = stride * 0.65;
    c.rig.rightLeg.rotation.x = -stride * 0.65;
    c.rig.torso.position.y = 0.9 + Math.abs(stride) * 0.08;

    if (c.attackState === 'windup') {
      c.rig.rightArm.rotation.x = -1.9;
      c.rig.rightArm.rotation.z = c.isPlayer && this.attackComboStep === 1 ? -0.45 : 0;
      c.rig.torso.rotation.y = c.isPlayer && this.attackComboStep === 1 ? 0.35 : -0.35;
    } else if (c.attackState === 'active') {
      c.rig.rightArm.rotation.x = 0.45;
      c.rig.rightArm.rotation.z = c.isPlayer && this.attackComboStep === 1 ? 0.4 : 0;
      c.rig.torso.rotation.y = c.isPlayer && this.attackComboStep === 1 ? -0.55 : 0.55;
    } else if (c.isGuarding) {
      c.rig.leftArm.rotation.x = -1.25;
      c.rig.leftArm.rotation.y = 0.55;
      c.rig.rightArm.rotation.x = -0.75;
      c.rig.rightArm.rotation.z = 0;
      c.rig.torso.rotation.y = 0;
    } else {
      c.rig.leftArm.rotation.x = -stride * 0.5;
      c.rig.leftArm.rotation.y = 0;
      c.rig.rightArm.rotation.x = stride * 0.5 - 0.18;
      c.rig.rightArm.rotation.z = 0;
      c.rig.torso.rotation.y = 0;
    }

    const guardOpacity = c.isGuarding
      ? c.isPlayer && this.parryFlashTimer > 0
        ? 0.62
        : 0.38
      : 0;
    (c.rig.guardDome.material as THREE.MeshBasicMaterial).opacity = guardOpacity;
  }

  private resolveActiveAttackHits(attacker: Combatant) {
    const spec = CHAMPIONS[attacker.archetype];
    const isSpecial = attacker.attackKind === 'special';
    const range = isSpecial ? spec.specialRadius : spec.attackRange;
    const baseDamage = isSpecial ? spec.specialDamage : spec.attackDamage;

    const fwdX = Math.sin(attacker.yaw);
    const fwdZ = Math.cos(attacker.yaw);

    for (const target of this.combatants) {
      if (target.id === attacker.id || !target.alive) continue;
      if (attacker.attackHitIds.has(target.id)) continue;

      const dx = target.x - attacker.x;
      const dz = target.z - attacker.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range) continue;

      // Basic attacks use a generous front 150-deg arc; specials hit 360 deg
      if (!isSpecial && dist > 0.2) {
        const dot = (dx / dist) * fwdX + (dz / dist) * fwdZ;
        if (dot < -0.15) continue;
      }

      attacker.attackHitIds.add(target.id);
      this.applyHit(attacker, target, baseDamage, isSpecial, dx, dz, dist);
    }
  }

  private applyHit(
    attacker: Combatant | null,
    target: Combatant,
    baseDamage: number,
    isSpecial: boolean,
    dx: number,
    dz: number,
    dist: number,
  ) {
    if (target.dashTimer > 0) return; // Dash i-frames

    const targetSpec = CHAMPIONS[target.archetype];
    const result = resolveMeleeHit({
      baseDamage,
      defenderDefense: targetSpec.defense,
      isGuarding: target.isGuarding,
      guardElapsedSec: target.guardElapsed,
      isSpecial,
    });

    target.hp -= result.damage;
    target.hitFlashTimer = 0.09;

    const safeDist = Math.max(0.01, dist);
    const kx = dx / safeDist;
    const kz = dz / safeDist;
    target.vx += kx * result.knockbackForce;
    target.vz += kz * result.knockbackForce;

    if (attacker?.isPlayer) {
      this.damageDealt += result.damage;
    }

    if (attacker?.isPlayer || target.isPlayer) {
      this.hitstopTimer = Math.max(this.hitstopTimer, result.hitstopSec);
      this.cameraTrauma = Math.min(1, this.cameraTrauma + (isSpecial ? 0.55 : 0.28));
      audioEngine.playHit(isSpecial, result.parried);
    }

    const ty = groundHeightAt(target.x, target.z, this.shiftPhase) + 1.1;
    this.spawnSparks(
      target.x,
      ty,
      target.z,
      result.parried ? 0x38bdf8 : 0xfbbf24,
      isSpecial ? 16 : 9,
    );

    if (target.hp <= 0) {
      const weaponName = attacker
        ? isSpecial
          ? CHAMPIONS[attacker.archetype].specialName
          : CHAMPIONS[attacker.archetype].weaponName
        : 'Arena Hazard';
      this.eliminateCombatant(target, attacker, weaponName);
    }
  }

  private eliminateCombatant(
    victim: Combatant,
    killer: Combatant | null,
    weapon: string,
  ) {
    victim.alive = false;
    victim.hp = 0;
    victim.koTimer = 0.45;
    (victim.rig.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
    (victim.rig.auraRing.material as THREE.MeshBasicMaterial).opacity = 0;

    if (victim.isPlayer) {
      const remaining = this.combatants.filter((c) => c.alive).length;
      this.playerEliminationOrder = remaining + 1;
    }

    if (killer) {
      killer.eliminations += 1;
    }

    this.killFeed.unshift({
      id: this.killSeq++,
      killer: killer ? killer.name : 'Sandstorm',
      victim: victim.name,
      weapon,
      time: this.matchTime,
    });
    if (this.killFeed.length > 3) this.killFeed.pop();

    this.spawnSparks(
      victim.x,
      groundHeightAt(victim.x, victim.z, this.shiftPhase) + 1,
      victim.z,
      0xef4444,
      20,
    );
    audioEngine.playHit(true, false);
    this.pushHud(true);
  }

  private checkPickupCollision(c: Combatant) {
    for (const p of this.pickups) {
      if (!p.active) continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < 1.65) {
        p.active = false;
        p.respawnTimer = 18;
        p.mesh.visible = false;
        if (p.kind === 'heal') {
          c.hp = Math.min(c.maxHp, c.hp + 35);
        } else {
          c.specialCooldown = 0;
          c.dashCooldown = 0;
          c.speedBoostTimer = 6.0;
        }
        if (c.isPlayer) {
          audioEngine.playPickup();
          this.spawnSparks(p.x, groundHeightAt(p.x, p.z, this.shiftPhase) + 1, p.z, 0xfbbf24, 10);
        }
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      const owner = this.combatants.find((c) => c.id === p.ownerId) || null;
      for (const target of this.combatants) {
        if (!target.alive || target.id === p.ownerId) continue;
        const dx = target.x - p.x;
        const dz = target.z - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.15) {
          this.applyHit(owner, target, p.damage, false, p.vx, p.vz, Math.hypot(p.vx, p.vz));
          p.active = false;
          p.mesh.visible = false;
          break;
        }
      }
    }
  }

  private updateVfx(dt: number) {
    let anySpark = false;
    for (let i = 0; i < this.sparks.length; i++) {
      const sp = this.sparks[i];
      if (!sp.active) continue;
      anySpark = true;
      sp.life -= dt;
      if (sp.life <= 0) {
        sp.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.sparkInstanced.setMatrixAt(i, _dummy.matrix);
      } else {
        sp.vy -= 14 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        const ratio = sp.life / sp.maxLife;
        _dummy.position.set(sp.x, sp.y, sp.z);
        _dummy.scale.setScalar(ratio * 1.2);
        _dummy.rotation.y += 0.2;
        _dummy.updateMatrix();
        this.sparkInstanced.setMatrixAt(i, _dummy.matrix);
        this.sparkInstanced.setColorAt(i, sp.color);
      }
    }
    if (anySpark) {
      this.sparkInstanced.instanceMatrix.needsUpdate = true;
      if (this.sparkInstanced.instanceColor) {
        this.sparkInstanced.instanceColor.needsUpdate = true;
      }
    }

    for (const s of this.slashes) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        s.mesh.visible = false;
      } else {
        const mat = s.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = (s.life / s.maxLife) * 0.85;
        s.mesh.rotation.y += dt * 7;
      }
    }
  }

  private updateGameplayCamera(dt: number) {
    const player = this.combatants.find((c) => c.isPlayer) || this.combatants[0];
    if (!player) return;

    const py = groundHeightAt(player.x, player.z, this.shiftPhase);
    const aspect = this.camera.aspect || 1;
    const camDist = aspect < 1 ? 11.2 : 9.6;
    const horizDist = camDist * Math.cos(this.cameraPitch);
    const vertOffset = camDist * Math.sin(this.cameraPitch) + 1.05;

    const desiredX = player.x + Math.sin(this.cameraYaw) * horizDist;
    const desiredZ = player.z + Math.cos(this.cameraYaw) * horizDist;
    const groundAtCam = groundHeightAt(desiredX, desiredZ, this.shiftPhase);
    const desiredY = Math.max(py + vertOffset, groundAtCam + 1.6);

    const damp = 1 - Math.exp(-12 * dt);
    _camPos.set(desiredX, desiredY, desiredZ);
    this.camera.position.lerp(_camPos, damp);

    const lookElevation = 1.65 + (0.34 - this.cameraPitch) * 2.1;
    _camTarget.set(player.x, py + lookElevation, player.z);
    this.camera.lookAt(_camTarget);

    // Trauma shake & dash FOV kick
    if (this.cameraTrauma > 0) {
      const shake = this.cameraTrauma * this.cameraTrauma * 0.35;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 2.2);
    }

    const targetFov = player.dashTimer > 0 ? 63 : 54;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private pushHud(force: boolean) {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 95) return;
    this.lastHudPush = now;

    const player = this.combatants.find((c) => c.isPlayer);
    const spec = CHAMPIONS[this.selectedChampion];
    const status = evaluateBattleRoyaleState(
      this.combatants.map((c) => ({
        id: c.id,
        name: c.name,
        isPlayer: c.isPlayer,
        alive: c.alive,
        hp: c.hp,
        eliminations: c.eliminations,
      })),
      this.playerEliminationOrder || undefined,
    );

    let cutsceneTitle = '';
    let cutsceneSubtitle = '';
    if (this.mode === 'cutscene_intro') {
      cutsceneTitle = 'THE SUNDIAL AWAKENS';
      cutsceneSubtitle = `${spec.name} enters the Modern Pyramid Arena — survive the shifting sands.`;
    } else if (this.mode === 'cutscene_duel') {
      cutsceneTitle = 'FINAL DUEL';
      cutsceneSubtitle = 'Two warriors remain. The Championship Crown descends.';
    } else if (this.mode === 'cutscene_victory') {
      cutsceneTitle = 'SOVEREIGN OF THE SANDS';
      cutsceneSubtitle = `${spec.name} claims the Eternal Championship Crown.`;
    }

    const distCenter = player ? Math.hypot(player.x, player.z) : 0;

    this.onHudUpdate({
      mode: this.mode,
      selectedChampion: this.selectedChampion,
      playerHp: player ? Math.max(0, Math.round(player.hp)) : spec.maxHp,
      playerMaxHp: player ? player.maxHp : spec.maxHp,
      dashCooldown: player ? Number(player.dashCooldown.toFixed(1)) : 0,
      dashMaxCooldown: 1.65,
      specialCooldown: player ? Number(player.specialCooldown.toFixed(1)) : 0,
      specialMaxCooldown: spec.specialCooldown,
      isGuarding: Boolean(player?.isGuarding),
      aliveCount: status.aliveCount || 8,
      totalCount: status.totalCount || 8,
      stormRadius: Math.round(this.stormRadius),
      inStorm: Boolean(player && player.alive && distCenter > this.stormRadius),
      matchTime: Math.round(this.matchTime),
      eliminations: player ? player.eliminations : 0,
      damageDealt: Math.round(this.damageDealt),
      playerPlacement: status.playerPlacement || 1,
      winnerName: this.winnerName,
      cutsceneTitle,
      cutsceneSubtitle,
      killFeed: [...this.killFeed],
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.unbindEvents();
    this.materials.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
