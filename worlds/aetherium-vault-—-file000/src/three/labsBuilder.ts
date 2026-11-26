import * as THREE from 'three';
import { LAB_DEFINITIONS } from '../game/labs';
import type { ProceduralTextureSet } from './proceduralTextures';

export interface SectorDoor {
  z: number;
  leftLeaf: THREE.Group;
  rightLeaf: THREE.Group;
  ringGlow: THREE.Mesh;
  openProgress: number;
}

export interface LabsEnvironment {
  root: THREE.Group;
  interactables: THREE.Object3D[];
  sectorDoors: Record<string, SectorDoor>;
  jackpotLights: THREE.PointLight[];
  update: (
    elapsed: number,
    dt: number,
    solvedStages: Set<string>,
    jackpotActive: boolean,
    jackpotIntensity: number,
    hoveredSpecimenId: string | null,
  ) => void;
}

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

function makeRadialShadow(textures: ProceduralTextureSet, radius: number, opacity = 0.45): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 24),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.015;
  return m;
}

function tagInteractable(obj: THREE.Object3D, stageId: string, specimenId: string) {
  obj.traverse((child) => {
    child.userData.stageId = stageId;
    child.userData.specimenId = specimenId;
  });
}

function buildHexPrismGeometry(radius: number, height: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function buildLabsEnvironment(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): LabsEnvironment {
  const root = new THREE.Group();
  const interactables: THREE.Object3D[] = [];

  // Shared Architectural Materials
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.deckColorMap,
    bumpMap: textures.deckBumpMap,
    bumpScale: 0.02,
    metalness: 0.45,
    roughness: 0.55,
  });

  const darkAlloyMat = new THREE.MeshStandardMaterial({
    color: 0x151b26,
    metalness: 0.7,
    roughness: 0.42,
  });

  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x8a9bb2,
    metalness: 0.9,
    roughness: 0.2,
  });

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x0b0d14,
    metalness: 0.25,
    roughness: 0.14,
  });

  // 1. Continuous Subterranean Floor Deck (from z = 18 to z = -190)
  const floorDeck = new THREE.Mesh(new THREE.PlaneGeometry(36, 212), deckMat);
  floorDeck.rotation.x = -Math.PI / 2;
  floorDeck.position.set(0, 0, -86);
  floorDeck.receiveShadow = true;
  root.add(floorDeck);

  // Subtle raised central walkway guide rails along corridor
  const railGeo = new THREE.BoxGeometry(0.18, 0.08, 206);
  [-3.8, 3.8].forEach((rx) => {
    const rail = new THREE.Mesh(railGeo, darkAlloyMat);
    rail.position.set(rx, 0.04, -86);
    root.add(rail);
  });

  // Ribbed Arches along connecting tunnels (InstancedMesh for low draw calls)
  const archGeo = new THREE.TorusGeometry(4.8, 0.22, 8, 20, Math.PI);
  const archPositions: number[] = [];
  for (let z = -8; z >= -162; z -= 6.5) {
    // Skip right inside chamber centers so labs stay open and monumental
    const distToChamber = [0, -34, -68, -102, -136, -170].some((cz) => Math.abs(z - cz) < 8.5);
    if (!distToChamber) archPositions.push(z);
  }
  const archInst = new THREE.InstancedMesh(archGeo, darkAlloyMat, archPositions.length);
  archPositions.forEach((z, idx) => {
    _pos.set(0, 0, z);
    _quat.identity();
    _scale.set(1, 1.15, 1);
    _mat4.compose(_pos, _quat, _scale);
    archInst.setMatrixAt(idx, _mat4);
  });
  archInst.computeBoundingSphere();
  root.add(archInst);

  // 2. Sector Blast Doors between Labs (at z = -51, -85, -119, -153)
  const sectorDoorConfig = [
    { key: 'lab1', z: -51, color: 0xff6b2b },
    { key: 'lab2', z: -85, color: 0x38bdf8 },
    { key: 'lab3', z: -119, color: 0x10b981 },
    { key: 'lab4', z: -153, color: 0xa78bfa },
  ];

  const sectorDoors: Record<string, SectorDoor> = {};

  for (const cfg of sectorDoorConfig) {
    const doorGroup = new THREE.Group();
    doorGroup.position.set(0, 0, cfg.z);

    // Outer frame jambs anchored firmly on floor
    const jambGeo = new THREE.BoxGeometry(1.4, 7.2, 1.4);
    const leftJamb = new THREE.Mesh(jambGeo, darkAlloyMat);
    leftJamb.position.set(-4.2, 3.6, 0);
    doorGroup.add(leftJamb);
    const rightJamb = new THREE.Mesh(jambGeo, darkAlloyMat);
    rightJamb.position.set(4.2, 3.6, 0);
    doorGroup.add(rightJamb);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.4, 1.5), darkAlloyMat);
    lintel.position.set(0, 7.2, 0);
    doorGroup.add(lintel);

    const ringGlow = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.08, 8, 28),
      new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      }),
    );
    ringGlow.position.set(0, 3.2, 0.78);
    doorGroup.add(ringGlow);

    // Sliding Door Leaves
    const leafGeo = new THREE.BoxGeometry(3.6, 6.4, 0.55);
    const trimGeo = new THREE.BoxGeometry(0.14, 5.4, 0.62);
    const accentMat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: cfg.color,
      emissiveIntensity: 1.5,
    });

    const leftLeaf = new THREE.Group();
    leftLeaf.position.set(-1.82, 3.2, 0);
    leftLeaf.add(new THREE.Mesh(leafGeo, brushedSteelMat));
    const lTrim = new THREE.Mesh(trimGeo, accentMat);
    lTrim.position.x = 1.65;
    leftLeaf.add(lTrim);
    doorGroup.add(leftLeaf);

    const rightLeaf = new THREE.Group();
    rightLeaf.position.set(1.82, 3.2, 0);
    rightLeaf.add(new THREE.Mesh(leafGeo, brushedSteelMat));
    const rTrim = new THREE.Mesh(trimGeo, accentMat);
    rTrim.position.x = -1.65;
    rightLeaf.add(rTrim);
    doorGroup.add(rightLeaf);

    root.add(doorGroup);
    sectorDoors[cfg.key] = {
      z: cfg.z,
      leftLeaf,
      rightLeaf,
      ringGlow,
      openProgress: 0,
    };
  }

  // ============================================================================
  // LAB 01 — IGNIS FERRUM FORGE (z = -34)
  // ============================================================================
  const lab1Z = LAB_DEFINITIONS.lab1.zCenter;
  const lab1Group = new THREE.Group();
  lab1Group.position.set(0, 0, lab1Z);
  root.add(lab1Group);

  const lab1Light = new THREE.PointLight(0xff6b2b, 38, 24, 1.5);
  lab1Light.position.set(0, 5.2, 1.5);
  lab1Group.add(lab1Light);

  // Crucible Pedestal (3-part composite)
  const crucibleGroup = new THREE.Group();
  crucibleGroup.position.set(0, 0, 0);
  const crucibleBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.1, 0.55, 8), darkAlloyMat);
  crucibleBase.position.y = 0.275;
  crucibleGroup.add(crucibleBase);

  const crucibleRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.22, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.85, roughness: 0.25 }),
  );
  crucibleRim.rotation.x = Math.PI / 2;
  crucibleRim.position.y = 0.58;
  crucibleGroup.add(crucibleRim);

  const magmaPool = new THREE.Mesh(
    new THREE.CylinderGeometry(2.05, 2.05, 0.12, 24),
    new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff5a1f,
      emissiveIntensity: 2.6,
      roughness: 0.35,
    }),
  );
  magmaPool.position.y = 0.56;
  crucibleGroup.add(magmaPool);
  crucibleGroup.add(makeRadialShadow(textures, 3.6, 0.55));
  tagInteractable(crucibleGroup, 'lab1', 'lab1-crucible');
  interactables.push(crucibleGroup);
  lab1Group.add(crucibleGroup);

  // Levitating Pyrite-Ferrum Ore Cluster + 3 Induction Coils
  const ferrumCoreGroup = new THREE.Group();
  ferrumCoreGroup.position.set(0, 2.6, 0);
  const ferrumMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.94,
    roughness: 0.18,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.65,
  });
  const ferrumMain = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), ferrumMat);
  ferrumCoreGroup.add(ferrumMain);
  for (let i = 0; i < 4; i++) {
    const sub = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), ferrumMat);
    const a = (i / 4) * Math.PI * 2;
    sub.position.set(Math.cos(a) * 0.9, (i % 2 === 0 ? 1 : -1) * 0.45, Math.sin(a) * 0.9);
    sub.rotation.set(a, a * 0.7, 0);
    ferrumCoreGroup.add(sub);
  }
  const inductionRings: THREE.Mesh[] = [];
  const coilMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 1.4,
    metalness: 0.8,
    roughness: 0.22,
  });
  [1.65, 2.15, 2.65].forEach((rad, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.055, 8, 36), coilMat);
    ring.rotation.x = i * 0.65;
    ring.rotation.y = i * 0.4;
    inductionRings.push(ring);
    ferrumCoreGroup.add(ring);
  });
  tagInteractable(ferrumCoreGroup, 'lab1', 'lab1-coils');
  interactables.push(ferrumCoreGroup);
  lab1Group.add(ferrumCoreGroup);

  // 4 Furnace Pylons + Oxide Seal Plate Specimen
  [
    [-5.8, -3.5],
    [5.8, -3.5],
    [-5.8, 3.5],
    [5.8, 3.5],
  ].forEach(([px, pz], idx) => {
    const pylon = new THREE.Group();
    pylon.position.set(px, 0, pz);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 1.5), darkAlloyMat);
    base.position.y = 0.4;
    pylon.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.6, 5.4, 8), darkAlloyMat);
    body.position.y = 3.1;
    pylon.add(body);
    const vent = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 3.2, 0.7),
      new THREE.MeshStandardMaterial({
        color: 0xff6b2b,
        emissive: 0xff4500,
        emissiveIntensity: 2.0,
      }),
    );
    vent.position.set(px < 0 ? 0.45 : -0.45, 3.0, 0);
    pylon.add(vent);
    if (idx === 1) {
      // Tag the front-right oxide specimen pylon
      tagInteractable(pylon, 'lab1', 'lab1-seal');
      interactables.push(pylon);
    }
    lab1Group.add(pylon);
  });

  // Rising Ember Particles (InstancedMesh)
  const emberCount = 48;
  const emberInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.065, 0),
    new THREE.MeshBasicMaterial({ color: 0xff9e3d }),
    emberCount,
  );
  emberInst.frustumCulled = false;
  lab1Group.add(emberInst);

  // ============================================================================
  // LAB 02 — CRYO-QUARTZ RESONANCE BAY (z = -68)
  // ============================================================================
  const lab2Z = LAB_DEFINITIONS.lab2.zCenter;
  const lab2Group = new THREE.Group();
  lab2Group.position.set(0, 0, lab2Z);
  root.add(lab2Group);

  const lab2Light = new THREE.PointLight(0x38bdf8, 38, 25, 1.5);
  lab2Light.position.set(0, 5.4, 1.2);
  lab2Group.add(lab2Light);

  const quartzCrystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 0.75,
    metalness: 0.12,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.72 : 0.86,
  });

  // 6 Towering Hexagonal Quartz Spires around bay
  const spireGeo = buildHexPrismGeometry(0.55, 4.4);
  const spireClusterGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const rad = 5.4;
    const spireWrap = new THREE.Group();
    spireWrap.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.6, 6), brushedSteelMat);
    plinth.position.y = 0.3;
    spireWrap.add(plinth);

    const crystal = new THREE.Mesh(spireGeo, quartzCrystalMat);
    crystal.position.y = 0.55;
    crystal.scale.setScalar(0.85 + (i % 3) * 0.18);
    crystal.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.09;
    spireWrap.add(crystal);

    spireWrap.add(makeRadialShadow(textures, 1.4, 0.4));
    spireClusterGroup.add(spireWrap);
  }
  tagInteractable(spireClusterGroup, 'lab2', 'lab2-spire');
  interactables.push(spireClusterGroup);
  lab2Group.add(spireClusterGroup);

  // Central Harmonic Quartz Resonator + Tuning Rings
  const resonatorPedestal = new THREE.Group();
  const resBase = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.3, 0.45, 6), darkAlloyMat);
  resBase.position.y = 0.225;
  resonatorPedestal.add(resBase);
  const resGlowPad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.5, 0.08, 6),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 2.0 }),
  );
  resGlowPad.position.y = 0.48;
  resonatorPedestal.add(resGlowPad);
  resonatorPedestal.add(makeRadialShadow(textures, 2.8, 0.5));
  tagInteractable(resonatorPedestal, 'lab2', 'lab2-prism');
  interactables.push(resonatorPedestal);
  lab2Group.add(resonatorPedestal);

  const quartzCoreGroup = new THREE.Group();
  quartzCoreGroup.position.set(0, 2.75, 0);
  const quartzPrism = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), quartzCrystalMat);
  quartzPrism.scale.set(0.75, 1.55, 0.75);
  quartzCoreGroup.add(quartzPrism);

  const tuningRings: THREE.Mesh[] = [];
  const silverRingMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.95,
    roughness: 0.14,
  });
  [1.55, 2.05, 2.55].forEach((r, idx) => {
    const tr = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 36), silverRingMat);
    tr.rotation.x = Math.PI / 3 + idx * 0.45;
    tuningRings.push(tr);
    quartzCoreGroup.add(tr);
  });
  tagInteractable(quartzCoreGroup, 'lab2', 'lab2-rings');
  interactables.push(quartzCoreGroup);
  lab2Group.add(quartzCoreGroup);

  // Floating Frost Motes
  const frostCount = 44;
  const frostInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.055, 0),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
    frostCount,
  );
  frostInst.frustumCulled = false;
  lab2Group.add(frostInst);

  // ============================================================================
  // LAB 03 — BIO-LUMEN MYCELIA VAULT (z = -102)
  // ============================================================================
  const lab3Z = LAB_DEFINITIONS.lab3.zCenter;
  const lab3Group = new THREE.Group();
  lab3Group.position.set(0, 0, lab3Z);
  root.add(lab3Group);

  const lab3Light = new THREE.PointLight(0x10b981, 38, 25, 1.5);
  lab3Light.position.set(0, 5.2, 1.2);
  lab3Group.add(lab3Light);

  const phosphorMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 2.1,
    roughness: 0.25,
    metalness: 0.15,
  });

  const containmentGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xa7f3d0,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });

  // Central Bioluminescent Phosphor-Uranite Containment Tank (composite 5-part)
  const bioTankGroup = new THREE.Group();
  const bioBase = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 0.55, 16), darkAlloyMat);
  bioBase.position.y = 0.275;
  bioTankGroup.add(bioBase);

  const bioCrystal = new THREE.Mesh(buildHexPrismGeometry(0.58, 2.8), phosphorMat);
  bioCrystal.position.y = 0.55;
  bioTankGroup.add(bioCrystal);

  const glassTube = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 3.8, 20, 1, true), containmentGlassMat);
  glassTube.position.y = 2.45;
  glassTube.renderOrder = 2;
  bioTankGroup.add(glassTube);

  const bioCap = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.4, 16), brushedSteelMat);
  bioCap.position.y = 4.45;
  bioTankGroup.add(bioCap);
  bioTankGroup.add(makeRadialShadow(textures, 2.7, 0.5));
  tagInteractable(bioTankGroup, 'lab3', 'lab3-column');
  interactables.push(bioTankGroup);
  lab3Group.add(bioTankGroup);

  // Flanking Spore Pods (left & right)
  const sporePodCluster = new THREE.Group();
  [-4.6, 4.6].forEach((sx, idx) => {
    const pod = new THREE.Group();
    pod.position.set(sx, 0, idx === 0 ? -1.4 : 1.4);

    const podBase = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 0.45, 12), darkAlloyMat);
    podBase.position.y = 0.225;
    pod.add(podBase);

    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 1), phosphorMat);
    orb.position.y = 1.65;
    pod.add(orb);

    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 2.2, 16, 1, true), containmentGlassMat);
    dome.position.y = 1.55;
    dome.renderOrder = 2;
    pod.add(dome);

    const podCap = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.25, 12), brushedSteelMat);
    podCap.position.y = 2.75;
    pod.add(podCap);

    pod.add(makeRadialShadow(textures, 1.5, 0.4));
    sporePodCluster.add(pod);
  });
  tagInteractable(sporePodCluster, 'lab3', 'lab3-pod');
  interactables.push(sporePodCluster);
  lab3Group.add(sporePodCluster);

  // Curved Articulated Spectral Scanner Arms
  const scannerGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 5.2, 0.1, Math.sin(a) * 5.2),
      new THREE.Vector3(Math.cos(a) * 4.4, 3.6, Math.sin(a) * 4.4),
      new THREE.Vector3(Math.cos(a) * 2.2, 4.5, Math.sin(a) * 2.2),
    ]);
    const armMesh = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.14, 8, false), brushedSteelMat);
    scannerGroup.add(armMesh);
  }
  tagInteractable(scannerGroup, 'lab3', 'lab3-scanner');
  interactables.push(scannerGroup);
  lab3Group.add(scannerGroup);

  // Floating Bioluminescent Spores
  const sporeCount = 52;
  const sporeInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.06, 0),
    new THREE.MeshBasicMaterial({ color: 0xa3e635 }),
    sporeCount,
  );
  sporeInst.frustumCulled = false;
  lab3Group.add(sporeInst);

  // ============================================================================
  // LAB 04 — SINGULARITY OBSIDIAN OBSERVATORY (z = -136)
  // ============================================================================
  const lab4Z = LAB_DEFINITIONS.lab4.zCenter;
  const lab4Group = new THREE.Group();
  lab4Group.position.set(0, 0, lab4Z);
  root.add(lab4Group);

  const lab4Light = new THREE.PointLight(0xa78bfa, 42, 26, 1.5);
  lab4Light.position.set(0, 5.5, 1.4);
  lab4Group.add(lab4Light);

  // Central Gravity Well Pedestal & Singularity Core
  const singularityWell = new THREE.Group();
  const wellBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.7, 0.45, 16), obsidianMat);
  wellBase.position.y = 0.225;
  singularityWell.add(wellBase);
  const wellHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.08, 8, 36),
    new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x7c3aed, emissiveIntensity: 2.2 }),
  );
  wellHalo.rotation.x = Math.PI / 2;
  wellHalo.position.y = 0.46;
  singularityWell.add(wellHalo);
  singularityWell.add(makeRadialShadow(textures, 3.2, 0.6));
  tagInteractable(singularityWell, 'lab4', 'lab4-singularity');
  interactables.push(singularityWell);
  lab4Group.add(singularityWell);

  const singularityCore = new THREE.Group();
  singularityCore.position.set(0, 2.95, 0);
  const eventHorizon = new THREE.Mesh(
    new THREE.SphereGeometry(0.88, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0x050508, metalness: 0.95, roughness: 0.05 }),
  );
  singularityCore.add(eventHorizon);

  const accretionDisk = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.08, 8, 48),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 2.5,
      roughness: 0.15,
    }),
  );
  accretionDisk.rotation.x = Math.PI / 2.2;
  singularityCore.add(accretionDisk);

  // Gyroscopic Gimbals
  const gimbals: THREE.Mesh[] = [];
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.95,
    roughness: 0.16,
  });
  [2.1, 2.55, 3.0].forEach((r, idx) => {
    const g = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.055, 8, 40),
      idx === 1 ? goldTrimMat : brushedSteelMat,
    );
    g.rotation.set(idx * 0.7, idx * 0.5, 0);
    gimbals.push(g);
    singularityCore.add(g);
  });
  tagInteractable(singularityCore, 'lab4', 'lab4-gimbal');
  interactables.push(singularityCore);
  lab4Group.add(singularityCore);

  // Orbiting Obsidian Shards (InstancedMesh)
  const shardCount = 36;
  const obsidianShardInst = new THREE.InstancedMesh(
    new THREE.TetrahedronGeometry(0.24, 0),
    obsidianMat,
    shardCount,
  );
  obsidianShardInst.frustumCulled = false;
  tagInteractable(obsidianShardInst, 'lab4', 'lab4-shards');
  interactables.push(obsidianShardInst);
  lab4Group.add(obsidianShardInst);

  // ============================================================================
  // FILE000 — APEX ARCHIVE CORE & JACKPOT ENGINE (z = -170)
  // ============================================================================
  const f000Z = LAB_DEFINITIONS.file000.zCenter;
  const f000Group = new THREE.Group();
  f000Group.position.set(0, 0, f000Z);
  root.add(f000Group);

  const f000MainLight = new THREE.PointLight(0xf59e0b, 48, 32, 1.3);
  f000MainLight.position.set(0, 5.8, 2.0);
  f000Group.add(f000MainLight);

  // High-intensity sweeping jackpot lights (activated on jackpot)
  const jackpotLightA = new THREE.PointLight(0xfbbf24, 0, 35, 1.2);
  jackpotLightA.position.set(-6, 6, 4);
  f000Group.add(jackpotLightA);

  const jackpotLightB = new THREE.PointLight(0x38bdf8, 0, 35, 1.2);
  jackpotLightB.position.set(6, 6, 4);
  f000Group.add(jackpotLightB);

  const jackpotLights = [jackpotLightA, jackpotLightB];

  // Four-Lab Energy Conduits converging onto FILE000 dais
  const conduitColors = [0xff6b2b, 0x38bdf8, 0x10b981, 0xa78bfa];
  const conduitGroup = new THREE.Group();
  conduitColors.forEach((col, idx) => {
    const xOffset = (idx - 1.5) * 2.1;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOffset * 1.4, 0.14, 9.5),
      new THREE.Vector3(xOffset, 0.14, 4.5),
      new THREE.Vector3(xOffset * 0.45, 0.65, 1.2),
    ]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 14, 0.08, 8, false),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      }),
    );
    conduitGroup.add(tube);
  });
  tagInteractable(conduitGroup, 'file000', 'file000-conduit');
  interactables.push(conduitGroup);
  f000Group.add(conduitGroup);

  // Monumental Stepped Dais
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 0.6, 8), obsidianMat);
  dais.position.y = 0.3;
  f000Group.add(dais);
  const daisGoldRing = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.08, 8, 32), goldTrimMat);
  daisGoldRing.rotation.x = Math.PI / 2;
  daisGoldRing.position.y = 0.62;
  f000Group.add(daisGoldRing);
  f000Group.add(makeRadialShadow(textures, 4.0, 0.6));

  // Monolithic FILE000 Tesseract Cryptex
  const tesseractGroup = new THREE.Group();
  tesseractGroup.position.set(0, 3.1, 0);

  const cryptexOuterFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.2, 2.2),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.95,
      roughness: 0.15,
      wireframe: true,
    }),
  );
  tesseractGroup.add(cryptexOuterFrame);

  // 8 Unfolding Cryptex Corner Plates (part outward on Jackpot!)
  const cornerPlates: THREE.Mesh[] = [];
  const plateGeo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
  for (let x = -1; x <= 1; x += 2) {
    for (let y = -1; y <= 1; y += 2) {
      for (let z = -1; z <= 1; z += 2) {
        const plate = new THREE.Mesh(plateGeo, obsidianMat);
        plate.userData.dir = new THREE.Vector3(x, y, z);
        plate.position.set(x * 0.48, y * 0.48, z * 0.48);
        cornerPlates.push(plate);
        tesseractGroup.add(plate);
      }
    }
  }

  // Radiant Inner Jackpot Sun (revealed when Cryptex unfolds)
  const jackpotSunMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 3.5,
    roughness: 0.1,
    metalness: 0.2,
  });
  const jackpotSun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 2), jackpotSunMat);
  jackpotSun.scale.setScalar(0.35);
  tesseractGroup.add(jackpotSun);

  const jackpotRings: THREE.Mesh[] = [];
  [1.9, 2.6, 3.3].forEach((r, idx) => {
    const jr = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.06, 8, 42),
      new THREE.MeshStandardMaterial({
        color: idx === 1 ? 0x38bdf8 : 0xfbbf24,
        emissive: idx === 1 ? 0x0ea5e9 : 0xf59e0b,
        emissiveIntensity: 2.0,
      }),
    );
    jr.rotation.set(idx * 0.8, idx * 0.5, 0);
    jackpotRings.push(jr);
    tesseractGroup.add(jr);
  });

  tagInteractable(tesseractGroup, 'file000', 'file000-tesseract');
  interactables.push(tesseractGroup);
  f000Group.add(tesseractGroup);

  // Expanding Jackpot Shockwave Rings (ground level)
  const shockwaves: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const sw = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.05, 48),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfbbf24 : 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sw.rotation.x = -Math.PI / 2;
    sw.position.y = 0.68;
    shockwaves.push(sw);
    f000Group.add(sw);
  }

  // High-Intensity Jackpot Shard Fountain (InstancedMesh, 200 golden/prismatic shards)
  const jackpotShardCount = 200;
  const jackpotShards = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    jackpotShardCount,
  );
  jackpotShards.frustumCulled = false;
  jackpotShards.visible = false;
  const jackpotPalette = [
    new THREE.Color(0xfbbf24),
    new THREE.Color(0xfef08a),
    new THREE.Color(0x38bdf8),
    new THREE.Color(0x34d399),
    new THREE.Color(0xc084fc),
  ];
  for (let i = 0; i < jackpotShardCount; i++) {
    jackpotShards.setColorAt(i, jackpotPalette[i % jackpotPalette.length]);
  }
  if (jackpotShards.instanceColor) jackpotShards.instanceColor.needsUpdate = true;
  f000Group.add(jackpotShards);

  // High-Intensity Volumetric-Style Starburst Beams (20 radial rays)
  const rayCount = 20;
  const jackpotRays = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.18, 9.5, 6),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    rayCount,
  );
  jackpotRays.position.set(0, 3.1, 0);
  jackpotRays.frustumCulled = false;
  jackpotRays.visible = false;
  f000Group.add(jackpotRays);

  // Towering Archive Pillars around FILE000 (angled cleanly to frame center without blocking camera)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * 6.8;
    const pz = Math.sin(a) * 6.8;
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 7.5, 0.85), obsidianMat);
    col.position.y = 3.75;
    pGroup.add(col);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 6.2, 0.92), goldTrimMat);
    strip.position.y = 3.75;
    pGroup.add(strip);
    f000Group.add(pGroup);
  }

  // ============================================================================
  // PER-FRAME ANIMATION UPDATE (Zero GC Allocations)
  // ============================================================================
  const update = (
    elapsed: number,
    dt: number,
    solvedStages: Set<string>,
    jackpotActive: boolean,
    jackpotIntensity: number,
    hoveredSpecimenId: string | null,
  ) => {
    // 1. Update Sector Blast Doors
    for (const key of Object.keys(sectorDoors)) {
      const door = sectorDoors[key];
      const target = solvedStages.has(key) ? 1 : 0;
      door.openProgress = THREE.MathUtils.damp(door.openProgress, target, 4.2, dt);
      const slide = door.openProgress * 3.1;
      door.leftLeaf.position.x = -1.82 - slide;
      door.rightLeaf.position.x = 1.82 + slide;
      const mat = door.ringGlow.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.4 + door.openProgress * 1.4;
    }

    // 2. Lab 1 Kinematics & Embers
    ferrumCoreGroup.position.y = 2.6 + Math.sin(elapsed * 1.5) * 0.18;
    ferrumMain.rotation.y = elapsed * 0.55;
    inductionRings.forEach((ring, idx) => {
      ring.rotation.z = elapsed * (0.45 + idx * 0.25) * (idx % 2 === 0 ? 1 : -1);
      ring.rotation.x += dt * 0.35;
    });
    for (let i = 0; i < emberCount; i++) {
      const phase = ((elapsed * 0.45 + i * 0.19) % 1);
      const angle = i * 1.37 + elapsed * 0.8;
      const rad = 0.6 + (i % 5) * 0.42;
      _pos.set(Math.cos(angle) * rad, 0.7 + phase * 4.5, Math.sin(angle) * rad);
      _euler.set(elapsed + i, elapsed * 0.7, 0);
      _quat.setFromEuler(_euler);
      const s = Math.sin(phase * Math.PI) * 1.1;
      _scale.setScalar(Math.max(0.01, s));
      _mat4.compose(_pos, _quat, _scale);
      emberInst.setMatrixAt(i, _mat4);
    }
    emberInst.instanceMatrix.needsUpdate = true;

    // 3. Lab 2 Kinematics & Frost
    quartzCoreGroup.position.y = 2.75 + Math.sin(elapsed * 1.2 + 1) * 0.16;
    quartzPrism.rotation.y = -elapsed * 0.45;
    tuningRings.forEach((tr, idx) => {
      tr.rotation.y = elapsed * (0.5 + idx * 0.3);
      tr.rotation.z = Math.sin(elapsed * 0.8 + idx) * 0.4;
    });
    for (let i = 0; i < frostCount; i++) {
      const angle = i * 0.9 + elapsed * 0.25;
      const rad = 2.2 + (i % 6) * 0.75;
      const y = 0.8 + ((elapsed * 0.25 + i * 0.23) % 4.6);
      _pos.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
      _euler.set(elapsed * 0.6 + i, elapsed * 0.4, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(0.8 + Math.sin(elapsed * 2 + i) * 0.25);
      _mat4.compose(_pos, _quat, _scale);
      frostInst.setMatrixAt(i, _mat4);
    }
    frostInst.instanceMatrix.needsUpdate = true;

    // 4. Lab 3 Kinematics & Spores
    bioCrystal.rotation.y = elapsed * 0.35;
    phosphorMat.emissiveIntensity = 1.7 + Math.sin(elapsed * 2.2) * 0.45;
    for (let i = 0; i < sporeCount; i++) {
      const angle = i * 1.1 + elapsed * 0.32;
      const rad = 1.8 + (i % 7) * 0.65;
      const y = 0.6 + Math.sin(elapsed * 0.7 + i) * 1.4 + 2.0;
      _pos.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
      _quat.identity();
      _scale.setScalar(0.75 + Math.sin(elapsed * 3 + i) * 0.35);
      _mat4.compose(_pos, _quat, _scale);
      sporeInst.setMatrixAt(i, _mat4);
    }
    sporeInst.instanceMatrix.needsUpdate = true;

    // 5. Lab 4 Singularity & Obsidian Shards
    accretionDisk.rotation.z = elapsed * 1.2;
    gimbals.forEach((g, idx) => {
      g.rotation.x += dt * (0.45 + idx * 0.2);
      g.rotation.y += dt * (0.3 + idx * 0.15) * (idx % 2 === 0 ? 1 : -1);
    });
    for (let i = 0; i < shardCount; i++) {
      const orbitSpeed = 0.55 + (i % 4) * 0.18;
      const angle = i * ((Math.PI * 2) / shardCount) + elapsed * orbitSpeed;
      const rad = 2.6 + (i % 5) * 0.55;
      const y = 2.95 + Math.sin(angle * 2 + i) * 0.9;
      _pos.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
      _euler.set(elapsed + i, elapsed * 1.3, i);
      _quat.setFromEuler(_euler);
      _scale.setScalar(0.85 + (i % 3) * 0.25);
      _mat4.compose(_pos, _quat, _scale);
      obsidianShardInst.setMatrixAt(i, _mat4);
    }
    obsidianShardInst.instanceMatrix.needsUpdate = true;

    // 6. FILE000 & High-Intensity Jackpot Core
    const spinMult = 1 + jackpotIntensity * 3.8;
    tesseractGroup.rotation.y = elapsed * 0.35 * spinMult;
    cryptexOuterFrame.rotation.x = elapsed * 0.25 * spinMult;

    for (const plate of cornerPlates) {
      const dir = plate.userData.dir as THREE.Vector3;
      const dist = 0.48 + jackpotIntensity * 1.45;
      plate.position.set(dir.x * dist, dir.y * dist, dir.z * dist);
      plate.rotation.x = jackpotIntensity * elapsed * 1.2;
      plate.rotation.y = jackpotIntensity * elapsed * 0.9;
    }

    jackpotSun.scale.setScalar(0.35 + jackpotIntensity * 1.25 + (jackpotActive ? Math.sin(elapsed * 8) * 0.08 : 0));
    jackpotSun.rotation.y = -elapsed * 1.6;
    jackpotSunMat.emissiveIntensity = 2.5 + jackpotIntensity * 4.5;

    jackpotRings.forEach((jr, idx) => {
      jr.rotation.x += dt * (0.4 + idx * 0.3) * spinMult;
      jr.rotation.y += dt * (0.6 + idx * 0.2) * spinMult;
      jr.scale.setScalar(1 + jackpotIntensity * 0.38);
    });

    if (jackpotActive && jackpotIntensity > 0.05) {
      f000MainLight.intensity = 52 + Math.sin(elapsed * 10) * 18;
      _color.setHSL((elapsed * 0.35) % 1, 0.95, 0.6);
      jackpotLightA.color.copy(_color);
      jackpotLightA.intensity = 55 * jackpotIntensity;

      _color.setHSL(((elapsed * 0.35) + 0.45) % 1, 0.95, 0.6);
      jackpotLightB.color.copy(_color);
      jackpotLightB.intensity = 55 * jackpotIntensity;

      // Shockwaves
      shockwaves.forEach((sw, idx) => {
        const wavePhase = (elapsed * 0.9 + idx * 0.33) % 1;
        const s = 1 + wavePhase * 8.5;
        sw.scale.setScalar(s);
        (sw.material as THREE.MeshBasicMaterial).opacity = (1 - wavePhase) * 0.75 * jackpotIntensity;
      });

      // High-intensity shard fountain
      jackpotShards.visible = true;
      for (let i = 0; i < jackpotShardCount; i++) {
        const p = (elapsed * 0.65 + i * 0.037) % 1;
        const angle = i * 2.39996 + elapsed * 1.8;
        const radius = 0.6 + p * 7.2;
        const y = 0.7 + Math.sin(p * Math.PI) * 7.4;
        _pos.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        _euler.set(elapsed * 3 + i, elapsed * 2.2, i);
        _quat.setFromEuler(_euler);
        const s = Math.sin(p * Math.PI) * 1.65 * jackpotIntensity;
        _scale.setScalar(Math.max(0.01, s));
        _mat4.compose(_pos, _quat, _scale);
        jackpotShards.setMatrixAt(i, _mat4);
      }
      jackpotShards.instanceMatrix.needsUpdate = true;

      // Radial starburst rays pulsing & sweeping
      jackpotRays.visible = true;
      for (let i = 0; i < rayCount; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / rayCount);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + elapsed * 0.7;
        _pos.set(0, 0, 0);
        _euler.set(phi, theta, elapsed * 0.4);
        _quat.setFromEuler(_euler);
        const pulse = (0.75 + Math.sin(elapsed * 7 + i) * 0.35) * jackpotIntensity;
        _scale.set(pulse, 0.8 + jackpotIntensity * 0.7, pulse);
        _mat4.compose(_pos, _quat, _scale);
        jackpotRays.setMatrixAt(i, _mat4);
      }
      jackpotRays.instanceMatrix.needsUpdate = true;
    } else {
      jackpotLightA.intensity = 0;
      jackpotLightB.intensity = 0;
      jackpotShards.visible = false;
      jackpotRays.visible = false;
      shockwaves.forEach((sw) => {
        (sw.material as THREE.MeshBasicMaterial).opacity = 0;
      });
    }

    // Subtle pulse feedback on hovered specimen
    if (hoveredSpecimenId) {
      for (const obj of interactables) {
        if (obj.userData.specimenId === hoveredSpecimenId && obj !== obsidianShardInst) {
          obj.scale.setScalar(1.035 + Math.sin(elapsed * 8) * 0.015);
        } else if (obj !== obsidianShardInst) {
          obj.scale.setScalar(1.0);
        }
      }
    } else {
      for (const obj of interactables) {
        if (obj !== obsidianShardInst) obj.scale.setScalar(1.0);
      }
    }
  };

  return {
    root,
    interactables,
    sectorDoors,
    jackpotLights,
    update,
  };
}
