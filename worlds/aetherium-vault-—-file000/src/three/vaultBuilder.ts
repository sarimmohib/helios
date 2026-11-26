import * as THREE from 'three';
import type { ProceduralTextureSet } from './proceduralTextures';

export interface VaultAssembly {
  group: THREE.Group;
  outerRing: THREE.Group;
  innerRing: THREE.Group;
  bolts: THREE.Mesh[];
  irisBlades: THREE.Group[];
  coreCrystal: THREE.Mesh;
  coreHalo: THREE.Mesh;
  update: (elapsed: number, openProgress: number) => void;
}

export function buildOuterVault(textures: ProceduralTextureSet): VaultAssembly {
  const group = new THREE.Group();
  group.position.set(0, 0, -4.0);

  // Materials with clear roughness & metalness contrast
  const bulkheadMat = new THREE.MeshStandardMaterial({
    color: 0x1a2230,
    metalness: 0.72,
    roughness: 0.42,
    map: textures.vaultMetalMap,
    bumpMap: textures.vaultBumpMap,
    bumpScale: 0.03,
  });

  const titaniumTrimMat = new THREE.MeshStandardMaterial({
    color: 0x8ea0b8,
    metalness: 0.92,
    roughness: 0.16,
  });

  const darkCarbonMat = new THREE.MeshStandardMaterial({
    color: 0x0d1118,
    metalness: 0.25,
    roughness: 0.78,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0.1,
  });

  const amberAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.4,
  });

  // 1. Massive Outer Bulkhead Wall Frame (Octagonal Aperture)
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-11, -1);
  frameShape.lineTo(11, -1);
  frameShape.lineTo(11, 10);
  frameShape.lineTo(-11, 10);
  frameShape.closePath();

  const apertureHole = new THREE.Path();
  const holeRadius = 3.25;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x = Math.cos(a) * holeRadius;
    const y = 3.0 + Math.sin(a) * holeRadius;
    if (i === 0) apertureHole.moveTo(x, y);
    else apertureHole.lineTo(x, y);
  }
  apertureHole.closePath();
  frameShape.holes.push(apertureHole);

  const bulkheadGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 1.4,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  bulkheadGeo.center();
  const bulkheadMesh = new THREE.Mesh(bulkheadGeo, bulkheadMat);
  bulkheadMesh.position.set(0, 3.0, 0);
  bulkheadMesh.receiveShadow = true;
  bulkheadMesh.castShadow = true;
  group.add(bulkheadMesh);

  // Architectural Bulkhead Wall Ribs for depth
  const ribGeo = new THREE.BoxGeometry(0.45, 9.6, 0.28);
  [-8.5, -6.9, 6.9, 8.5].forEach((rx) => {
    const rib = new THREE.Mesh(ribGeo, darkCarbonMat);
    rib.position.set(rx, 4.8, 0.72);
    group.add(rib);
  });

  // 2. Heavy Structural Collar & Threshold Step (grounded at y=0)
  const collarGeo = new THREE.TorusGeometry(3.55, 0.28, 14, 32);
  const collarMesh = new THREE.Mesh(collarGeo, titaniumTrimMat);
  collarMesh.position.set(0, 3.0, 0.72);
  collarMesh.castShadow = true;
  group.add(collarMesh);

  const thresholdRamp = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.22, 2.2),
    darkCarbonMat,
  );
  thresholdRamp.position.set(0, 0.11, 0.4);
  thresholdRamp.receiveShadow = true;
  group.add(thresholdRamp);

  // 3. Flank Hydraulic Pillars & Pressurized Conduits (left & right)
  [-5.2, 5.2].forEach((xPos) => {
    const pillarGroup = new THREE.Group();
    pillarGroup.position.set(xPos, 0, 0.85);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.6, 1.3), darkCarbonMat);
    base.position.y = 0.3;
    pillarGroup.add(base);

    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 5.8, 12), bulkheadMat);
    column.position.y = 3.2;
    column.castShadow = true;
    pillarGroup.add(column);

    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.4, 0.14), cyanGlowMat);
    glowStrip.position.set(xPos < 0 ? 0.44 : -0.44, 3.1, 0.25);
    pillarGroup.add(glowStrip);

    // Curved hydraulic conduit pipe anchored cleanly into the vault collar
    const dir = xPos < 0 ? 1 : -1;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 4.9, 0),
      new THREE.Vector3(dir * 0.9, 4.6, -0.05),
      new THREE.Vector3(dir * 1.9, 3.7, -0.15),
    ]);
    const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.12, 8, false), titaniumTrimMat);
    pillarGroup.add(pipe);

    const anchorSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 10), titaniumTrimMat);
    anchorSocket.rotation.z = Math.PI / 2;
    anchorSocket.position.set(dir * 1.95, 3.65, -0.15);
    pillarGroup.add(anchorSocket);

    group.add(pillarGroup);
  });

  // 4. Counter-Rotating Gear Rings
  const outerRing = new THREE.Group();
  outerRing.position.set(0, 3.0, 0.82);
  const outerRingMain = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.16, 10, 32), titaniumTrimMat);
  outerRing.add(outerRingMain);

  const notchGeo = new THREE.BoxGeometry(0.24, 0.46, 0.24);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const notch = new THREE.Mesh(notchGeo, i % 2 === 0 ? bulkheadMat : amberAccentMat);
    notch.position.set(Math.cos(a) * 2.95, Math.sin(a) * 2.95, 0.05);
    notch.rotation.z = a + Math.PI / 2;
    outerRing.add(notch);
  }
  group.add(outerRing);

  const innerRing = new THREE.Group();
  innerRing.position.set(0, 3.0, 0.92);
  const innerRingMain = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.11, 10, 32), darkCarbonMat);
  innerRing.add(innerRingMain);
  const innerGlowRing = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.035, 8, 32), cyanGlowMat);
  innerRing.add(innerGlowRing);
  group.add(innerRing);

  // 5. Eight Radial Hydraulic Locking Bolts
  const bolts: THREE.Mesh[] = [];
  const boltGeo = new THREE.CylinderGeometry(0.14, 0.16, 1.1, 8);
  boltGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bolt = new THREE.Mesh(boltGeo, titaniumTrimMat);
    bolt.userData.angle = a;
    bolt.userData.closedR = 2.35;
    bolt.userData.openR = 3.65;
    bolt.position.set(Math.cos(a) * 2.35, 3.0 + Math.sin(a) * 2.35, 0.86);
    bolt.rotation.z = a;
    bolts.push(bolt);
    group.add(bolt);
  }

  // 6. Six Iris Aperture Blades (tightly overlapping when closed, part radially on unlock)
  const irisBlades: THREE.Group[] = [];
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.35, -0.25);
  bladeShape.lineTo(3.35, -1.05);
  bladeShape.lineTo(3.45, 1.55);
  bladeShape.lineTo(-0.25, 1.85);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1,
  });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bladeWrap = new THREE.Group();
    bladeWrap.position.set(0, 3.0, 0.45 + (i % 2) * 0.08);
    bladeWrap.rotation.z = a;

    const bladeMesh = new THREE.Mesh(bladeGeo, i % 2 === 0 ? bulkheadMat : darkCarbonMat);
    bladeMesh.position.set(-0.15, -0.45, 0);
    bladeWrap.add(bladeMesh);

    const bladeTrim = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.26), cyanGlowMat);
    bladeTrim.position.set(1.3, -0.12, 0.05);
    bladeWrap.add(bladeTrim);

    irisBlades.push(bladeWrap);
    group.add(bladeWrap);
  }

  // 7. Central Biometric Crystalline Core
  const coreCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 1.4,
      metalness: 0.2,
      roughness: 0.1,
      clearcoat: 1.0,
    }),
  );
  coreCrystal.position.set(0, 3.0, 1.05);
  group.add(coreCrystal);

  const coreHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.03, 8, 32),
    cyanGlowMat,
  );
  coreHalo.position.set(0, 3.0, 1.05);
  group.add(coreHalo);

  // Subtle floor contact shadow beneath threshold
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 3.2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.02, 0.5);
  group.add(contactShadow);

  const update = (elapsed: number, openProgress: number) => {
    const p = THREE.MathUtils.clamp(openProgress, 0, 1);
    // Smooth S-curve
    const smoothP = p * p * (3 - 2 * p);

    // Idle rotation + unlock spin burst
    outerRing.rotation.z = elapsed * 0.12 + smoothP * Math.PI * 0.75;
    innerRing.rotation.z = -elapsed * 0.24 - smoothP * Math.PI * 1.25;

    // Retract hydraulic bolts
    for (const bolt of bolts) {
      const a = bolt.userData.angle as number;
      const r = THREE.MathUtils.lerp(bolt.userData.closedR, bolt.userData.openR, smoothP);
      bolt.position.x = Math.cos(a) * r;
      bolt.position.y = 3.0 + Math.sin(a) * r;
    }

    // Part iris blades outward & rotate slightly
    for (let i = 0; i < irisBlades.length; i++) {
      const bladeWrap = irisBlades[i];
      const baseAngle = (i / 6) * Math.PI * 2;
      bladeWrap.rotation.z = baseAngle + smoothP * 0.42;
      const radialPush = smoothP * 3.1;
      bladeWrap.position.x = Math.cos(baseAngle) * radialPush;
      bladeWrap.position.y = 3.0 + Math.sin(baseAngle) * radialPush;
    }

    // Core crystal lifts & fades out of center doorway as vault opens
    coreCrystal.rotation.y = elapsed * 0.85;
    coreCrystal.rotation.x = Math.sin(elapsed * 0.6) * 0.2;
    const coreScale = Math.max(0.001, 1 - smoothP * 0.99);
    coreCrystal.scale.setScalar(coreScale);
    coreCrystal.visible = smoothP < 0.98;
    coreHalo.scale.setScalar(1 + smoothP * 1.6);
    coreHalo.visible = smoothP < 0.96;
  };

  return {
    group,
    outerRing,
    innerRing,
    bolts,
    irisBlades,
    coreCrystal,
    coreHalo,
    update,
  };
}
