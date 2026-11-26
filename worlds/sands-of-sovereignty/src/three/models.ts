import * as THREE from 'three';
import { ChampionId } from '../game/rules';
import { ArenaMaterials } from './materials';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shieldMesh: THREE.Object3D | null;
  weaponGroup: THREE.Group;
  auraRing: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  guardDome: THREE.Mesh;
  hitMaterials: THREE.MeshStandardMaterial[];
}

function makeMat(
  color: number,
  roughness: number,
  metalness: number,
  emissive = 0x000000,
  emissiveIntensity = 0,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function createKilijWeapon(goldMat: THREE.Material, steelMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.34, 8), goldMat);
  handle.position.y = 0.14;
  g.add(handle);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.07), goldMat);
  guard.position.y = 0.31;
  g.add(guard);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.lineTo(0.09, 0.04);
  bladeShape.quadraticCurveTo(0.18, 0.55, 0.28, 1.05);
  bladeShape.lineTo(0.12, 1.12);
  bladeShape.quadraticCurveTo(0.05, 0.58, 0, 0);
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  bladeGeo.center();
  const blade = new THREE.Mesh(bladeGeo, steelMat);
  blade.position.set(0.08, 0.86, 0);
  g.add(blade);

  return g;
}

function createRunicAxeWeapon(woodMat: THREE.Material, steelMat: THREE.Material, runeMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.42, 8), woodMat);
  shaft.position.y = 0.62;
  g.add(shaft);

  const headShape = new THREE.Shape();
  headShape.moveTo(-0.34, -0.22);
  headShape.quadraticCurveTo(-0.08, -0.08, 0.08, -0.08);
  headShape.quadraticCurveTo(0.36, -0.22, 0.38, 0.24);
  headShape.quadraticCurveTo(0.08, 0.12, -0.08, 0.12);
  headShape.quadraticCurveTo(-0.36, 0.24, -0.34, -0.22);
  const headGeo = new THREE.ExtrudeGeometry(headShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  headGeo.center();
  const head = new THREE.Mesh(headGeo, steelMat);
  head.position.set(0, 1.12, 0);
  g.add(head);

  const runeCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), runeMat);
  runeCore.position.set(0, 1.12, 0);
  g.add(runeCore);

  return g;
}

function createKhopeshWeapon(goldMat: THREE.Material, obsidianMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.28, 10), goldMat);
  staff.position.y = 0.56;
  g.add(staff);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 8, 20), goldMat);
  ring.position.y = 1.28;
  g.add(ring);

  const sunCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), obsidianMat);
  sunCore.position.y = 1.28;
  g.add(sunCore);

  return g;
}

function createPhotonBlade(goldMat: THREE.Material, cyanMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const emitter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), goldMat);
  emitter.position.y = 0.12;
  g.add(emitter);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.04), cyanMat);
  blade.position.y = 0.72;
  g.add(blade);
  return g;
}

export function createChampionModel(
  id: ChampionId,
  mats: ArenaMaterials,
  isRivalTint = false,
): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const hitMaterials: THREE.MeshStandardMaterial[] = [];
  const track = <T extends THREE.MeshStandardMaterial>(m: T): T => {
    hitMaterials.push(m);
    return m;
  };

  // Contact shadow disc grounded at y = 0.015
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.88, 24),
    mats.contactShadowMaterial,
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  // Subtle ground allegiance ring
  const ringColor =
    id === 'ottoman'
      ? 0xf59e0b
      : id === 'marvel'
        ? 0x38bdf8
        : id === 'viking'
          ? 0x60a5fa
          : 0xfbbf24;
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1.08, 32),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  // Telegraph ring for telegraphed attacks
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 2.8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.035;
  root.add(telegraphRing);

  // Guard dome
  const guardDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.32, 18, 14),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0,
      wireframe: true,
      depthWrite: false,
    }),
  );
  guardDome.position.y = 1.15;
  root.add(guardDome);

  // Palette per archetype
  const skinMat = track(makeMat(id === 'pharaoh' ? 0xc28a56 : 0xd8a882, 0.65, 0.04));
  const goldMat = track(makeMat(isRivalTint ? 0xd19c3e : 0xf2bf54, 0.22, 0.9));
  const darkMetalMat = track(makeMat(0x2d3542, 0.35, 0.85));
  const brightSteelMat = track(makeMat(0xcbd5e1, 0.24, 0.92));

  let primaryColor = 0xb91c1c;
  let secondaryColor = 0x1e293b;
  if (id === 'ottoman') {
    primaryColor = isRivalTint ? 0x991b1b : 0xc81e1e;
    secondaryColor = 0x14532d;
  } else if (id === 'marvel') {
    primaryColor = isRivalTint ? 0x9f1239 : 0xdc2626;
    secondaryColor = 0x1e293b;
  } else if (id === 'viking') {
    primaryColor = isRivalTint ? 0x1e3a8a : 0x26466d;
    secondaryColor = 0x5c4033;
  } else {
    primaryColor = isRivalTint ? 0x1e40af : 0x1d4ed8;
    secondaryColor = 0xf5f0e1;
  }

  const primaryMat = track(makeMat(primaryColor, 0.68, id === 'marvel' ? 0.55 : 0.12));
  const secondaryMat = track(makeMat(secondaryColor, 0.78, 0.08));
  const accentGlowMat = track(
    makeMat(
      ringColor,
      0.2,
      0.3,
      ringColor,
      1.35,
    ),
  );

  // Legs (pivoted at hip y = 0.9)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.2, 0.9, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.2, 0.9, 0);

  const legGeo = new THREE.CylinderGeometry(0.12, 0.095, 0.56, 10);
  const bootGeo = new THREE.CylinderGeometry(0.105, 0.125, 0.34, 10);
  const footGeo = new THREE.BoxGeometry(0.19, 0.12, 0.3);

  const lThigh = new THREE.Mesh(legGeo, secondaryMat);
  lThigh.position.y = -0.26;
  const lShin = new THREE.Mesh(bootGeo, id === 'marvel' ? goldMat : darkMetalMat);
  lShin.position.y = -0.68;
  const lFoot = new THREE.Mesh(footGeo, id === 'marvel' ? goldMat : darkMetalMat);
  lFoot.position.set(0, -0.84, 0.05);
  leftLeg.add(lThigh, lShin, lFoot);

  const rThigh = new THREE.Mesh(legGeo, secondaryMat);
  rThigh.position.y = -0.26;
  const rShin = new THREE.Mesh(bootGeo, id === 'marvel' ? goldMat : darkMetalMat);
  rShin.position.y = -0.68;
  const rFoot = new THREE.Mesh(footGeo, id === 'marvel' ? goldMat : darkMetalMat);
  rFoot.position.set(0, -0.84, 0.05);
  rightLeg.add(rThigh, rShin, rFoot);

  bodyPivot.add(leftLeg, rightLeg);

  // Torso (pivoted at waist y = 0.9)
  const torso = new THREE.Group();
  torso.position.y = 0.9;
  bodyPivot.add(torso);

  const chestMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.3, 0.82, 10),
    primaryMat,
  );
  chestMesh.position.y = 0.42;
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.14, 12), goldMat);
  belt.position.y = 0.05;
  torso.add(belt);

  // Archetype-specific torso details
  if (id === 'ottoman') {
    // Flared Ottoman kaftan skirt
    const skirtPoints = [
      new THREE.Vector2(0.3, 0),
      new THREE.Vector2(0.45, -0.58),
      new THREE.Vector2(0.39, -0.58),
      new THREE.Vector2(0.27, 0),
    ];
    const kaftan = new THREE.Mesh(new THREE.LatheGeometry(skirtPoints, 12), primaryMat);
    kaftan.position.y = 0.04;
    torso.add(kaftan);

    // Gilded chest cuirass & crescent badge
    const cuirass = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.42), goldMat);
    cuirass.position.y = 0.48;
    torso.add(cuirass);

    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.06, 8, 18), secondaryMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.05;
    torso.add(sash);
  } else if (id === 'marvel') {
    // Sleek exo-armor chest plate + glowing Arc-Core reactor
    const armorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.56, 0.46), primaryMat);
    armorPlate.position.y = 0.48;
    torso.add(armorPlate);

    const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 16), goldMat);
    reactorRing.position.set(0, 0.52, 0.24);
    torso.add(reactorRing);

    const reactorCore = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16), accentGlowMat);
    reactorCore.rotation.x = Math.PI / 2;
    reactorCore.position.set(0, 0.52, 0.23);
    torso.add(reactorCore);

    // Thruster cape fins
    const finGeo = new THREE.BoxGeometry(0.16, 0.85, 0.06);
    const finL = new THREE.Mesh(finGeo, goldMat);
    finL.position.set(-0.24, 0.25, -0.26);
    finL.rotation.z = 0.14;
    const finR = new THREE.Mesh(finGeo, goldMat);
    finR.position.set(0.24, 0.25, -0.26);
    finR.rotation.z = -0.14;
    torso.add(finL, finR);
  } else if (id === 'viking') {
    // Fur pelt mantle across shoulders
    const furMat = track(makeMat(0x6b4f3a, 0.94, 0.02));
    const mantle = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.15, 8, 16), furMat);
    mantle.rotation.x = Math.PI / 2;
    mantle.position.y = 0.78;
    torso.add(mantle);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.44), secondaryMat);
    strap.position.set(0, 0.42, 0);
    strap.rotation.z = 0.35;
    torso.add(strap);
  } else {
    // Ancient Pharaoh pectoral collar & royal pleated kilt + solar halo
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.38, 0.2, 12), goldMat);
    collar.position.y = 0.72;
    torso.add(collar);

    const kilt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.52, 10), secondaryMat);
    kilt.position.y = -0.22;
    torso.add(kilt);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 8, 24), accentGlowMat);
    halo.position.set(0, 0.92, -0.22);
    torso.add(halo);
  }

  // Flowing back cloak for Ottoman, Viking, and Pharaoh
  if (id !== 'marvel') {
    const cloak = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.05, 0.06),
      id === 'ottoman' ? primaryMat : id === 'viking' ? secondaryMat : goldMat,
    );
    cloak.position.set(0, 0.25, -0.24);
    cloak.rotation.x = 0.12;
    torso.add(cloak);
  }

  // Head group (pivoted at neck y = 0.92)
  const head = new THREE.Group();
  head.position.y = 0.92;
  torso.add(head);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 14, 12),
    id === 'marvel' ? primaryMat : skinMat,
  );
  cranium.position.y = 0.22;
  head.add(cranium);

  if (id !== 'marvel') {
    const eyeMat = track(
      makeMat(
        id === 'pharaoh' ? 0xfbbf24 : 0x1e293b,
        0.25,
        0.1,
        id === 'pharaoh' ? 0xfbbf24 : 0x000000,
        id === 'pharaoh' ? 0.9 : 0,
      ),
    );
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eyeL.position.set(-0.08, 0.23, 0.2);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eyeR.position.set(0.08, 0.23, 0.2);
    head.add(eyeL, eyeR);
  }

  if (id === 'ottoman') {
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.085, 10, 18), primaryMat);
    turban.rotation.x = Math.PI / 2;
    turban.position.y = 0.27;
    head.add(turban);

    const spikeHelm = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.34, 12), brightSteelMat);
    spikeHelm.position.y = 0.45;
    head.add(spikeHelm);

    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 8), track(makeMat(0xf8fafc, 0.8, 0.05)));
    plume.position.set(0, 0.48, 0.15);
    plume.rotation.x = -0.22;
    head.add(plume);
  } else if (id === 'marvel') {
    const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.2), goldMat);
    faceplate.position.set(0, 0.2, 0.13);
    head.add(faceplate);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.065, 0.06), accentGlowMat);
    visor.position.set(0, 0.24, 0.22);
    head.add(visor);
  } else if (id === 'viking') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), darkMetalMat);
    helm.position.y = 0.23;
    head.add(helm);

    const hornGeo = new THREE.ConeGeometry(0.055, 0.3, 8);
    const hornL = new THREE.Mesh(hornGeo, track(makeMat(0xe5d5b5, 0.55, 0.1)));
    hornL.position.set(-0.27, 0.36, 0);
    hornL.rotation.z = 0.78;
    const hornR = new THREE.Mesh(hornGeo, track(makeMat(0xe5d5b5, 0.55, 0.1)));
    hornR.position.set(0.27, 0.36, 0);
    hornR.rotation.z = -0.78;
    head.add(hornL, hornR);

    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 8), track(makeMat(0x7c4a25, 0.9, 0.05)));
    beard.position.set(0, 0.04, 0.14);
    beard.rotation.x = Math.PI;
    head.add(beard);
  } else {
    const nemesTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.4), goldMat);
    nemesTop.position.set(0, 0.22, -0.02);
    head.add(nemesTop);

    const nemesStripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.42), primaryMat);
    nemesStripe.position.set(0, 0.26, -0.02);
    head.add(nemesStripe);

    const uraeus = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), accentGlowMat);
    uraeus.position.set(0, 0.41, 0.21);
    head.add(uraeus);
  }

  // Shoulders & Arms (sleek bevel pauldrons)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.5, 0.72, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.5, 0.72, 0);

  const pauldronGeo = new THREE.SphereGeometry(0.145, 10, 8);
  const armGeo = new THREE.CylinderGeometry(0.095, 0.085, 0.58, 8);

  const lPauldron = new THREE.Mesh(pauldronGeo, goldMat);
  lPauldron.scale.set(1.1, 0.85, 1.1);
  const lLimb = new THREE.Mesh(armGeo, primaryMat);
  lLimb.position.y = -0.28;
  leftArm.add(lPauldron, lLimb);

  const rPauldron = new THREE.Mesh(pauldronGeo, goldMat);
  rPauldron.scale.set(1.1, 0.85, 1.1);
  const rLimb = new THREE.Mesh(armGeo, primaryMat);
  rLimb.position.y = -0.28;
  rightArm.add(rPauldron, rLimb);

  // Shield / Off-hand on Left Arm
  let shieldMesh: THREE.Object3D | null = null;
  if (id === 'ottoman' || id === 'viking') {
    const shieldGroup = new THREE.Group();
    const shieldDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.06, 18),
      id === 'ottoman' ? goldMat : primaryMat,
    );
    shieldDisk.rotation.z = Math.PI / 2;
    const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), brightSteelMat);
    shieldBoss.position.x = -0.05;
    shieldGroup.add(shieldDisk, shieldBoss);
    shieldGroup.position.set(-0.14, -0.46, 0.16);
    leftArm.add(shieldGroup);
    shieldMesh = shieldGroup;
  } else if (id === 'marvel') {
    const repulsor = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), accentGlowMat);
    repulsor.position.set(0, -0.58, 0.06);
    leftArm.add(repulsor);
    shieldMesh = repulsor;
  }

  // Primary Weapon on Right Arm
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.55, 0.1);
  weaponGroup.rotation.set(Math.PI / 2.7, 0, -0.14);
  if (id === 'ottoman') {
    weaponGroup.add(createKilijWeapon(goldMat, brightSteelMat));
  } else if (id === 'viking') {
    weaponGroup.add(createRunicAxeWeapon(secondaryMat, brightSteelMat, accentGlowMat));
  } else if (id === 'pharaoh') {
    weaponGroup.add(createKhopeshWeapon(goldMat, accentGlowMat));
  } else {
    weaponGroup.add(createPhotonBlade(goldMat, accentGlowMat));
  }
  rightArm.add(weaponGroup);

  torso.add(leftArm, rightArm);

  // Enable shadow casting on main body parts
  bodyPivot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    root,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shieldMesh,
    weaponGroup,
    auraRing,
    telegraphRing,
    guardDome,
    hitMaterials,
  };
}

export interface ModernPyramidHandle {
  group: THREE.Group;
  capstone: THREE.Group;
}

/**
 * Creates a monumental Modern Archaeological Pyramid:
 * weathered limestone base + recessed dark obsidian solar-glass atrium + glowing energy ribs
 * + brushed steel survey walkways + floating rotating golden capstone!
 */
export function createModernPyramid(
  mats: ArenaMaterials,
  baseRadius: number,
  height: number,
  accentMat: THREE.Material,
): ModernPyramidHandle {
  const group = new THREE.Group();

  // 1. Stepped limestone foundation plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(baseRadius * 1.6, 1.3, baseRadius * 1.6),
    mats.limestoneMaterial,
  );
  plinth.position.y = 0.65;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // 2. Truncated weathered limestone pyramid body
  const bodyH = height * 0.78;
  const mainBody = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 0.25, baseRadius * 1.08, bodyH, 4),
    mats.limestoneMaterial,
  );
  mainBody.rotation.y = Math.PI / 4;
  mainBody.position.y = bodyH * 0.5 + 1.2;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // 3. Recessed modern obsidian solar-glass atrium core aligned cleanly along faces
  const glassCore = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 0.29, baseRadius * 0.94, bodyH * 0.96, 4),
    mats.obsidianGlassMaterial,
  );
  glassCore.rotation.y = Math.PI / 4;
  glassCore.position.y = bodyH * 0.49 + 1.3;
  group.add(glassCore);

  // 4. Sleek modern glass facade spine inset on front & back faces (flush architectural band)
  const frontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(baseRadius * 0.36, bodyH * 1.05, baseRadius * 1.18),
    mats.obsidianGlassMaterial,
  );
  frontGlass.position.y = bodyH * 0.48 + 1.2;
  frontGlass.scale.set(1, 1, 0.72);
  // Taper via sloped prism look using angled glass panel
  frontGlass.visible = false;

  const slopeAngle = Math.atan2(baseRadius * 0.76 - baseRadius * 0.18, bodyH);
  const slopeLen = Math.hypot(baseRadius * 0.58, bodyH);
  const glassPanelGeo = new THREE.BoxGeometry(baseRadius * 0.42, slopeLen, 0.45);
  for (let side = 0; side < 4; side++) {
    const panelPivot = new THREE.Group();
    panelPivot.rotation.y = (side * Math.PI) / 2;
    const panel = new THREE.Mesh(glassPanelGeo, mats.obsidianGlassMaterial);
    panel.position.set(0, bodyH * 0.5 + 1.2, baseRadius * 0.48);
    panel.rotation.x = -slopeAngle;

    // Glowing solar trim framing the modern glass atrium
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(baseRadius * 0.45, slopeLen * 0.98, 0.16),
      accentMat,
    );
    trim.position.set(0, bodyH * 0.5 + 1.2, baseRadius * 0.47);
    trim.rotation.x = -slopeAngle;

    panelPivot.add(trim, panel);
    group.add(panelPivot);
  }

  // 5. Brushed-gold truncated apex collar
  const apexCollar = new THREE.Mesh(
    new THREE.BoxGeometry(baseRadius * 0.44, 0.55, baseRadius * 0.44),
    mats.brushedGoldMaterial,
  );
  apexCollar.position.y = bodyH + 1.35;
  group.add(apexCollar);

  // 6. Modern brushed-steel archaeological observation portal at front face
  const portalGroup = new THREE.Group();
  const jambGeo = new THREE.BoxGeometry(0.85, 4.4, 1.8);
  const leftJamb = new THREE.Mesh(jambGeo, mats.brushedSteelMaterial);
  leftJamb.position.set(-2.2, 2.2, baseRadius * 0.78);
  const rightJamb = new THREE.Mesh(jambGeo, mats.brushedSteelMaterial);
  rightJamb.position.set(2.2, 2.2, baseRadius * 0.78);
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.75, 2.1),
    mats.brushedGoldMaterial,
  );
  lintel.position.set(0, 4.6, baseRadius * 0.78);
  const portalGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.8),
    accentMat,
  );
  portalGlow.position.set(0, 2.1, baseRadius * 0.73);
  portalGroup.add(leftJamb, rightJamb, lintel, portalGlow);
  group.add(portalGroup);

  // 7. Floating levitating modern golden-glass Capstone above truncated apex
  const capstone = new THREE.Group();
  capstone.position.y = height + 1.8;
  const capCone = new THREE.Mesh(
    new THREE.ConeGeometry(baseRadius * 0.24, height * 0.22, 4),
    mats.brushedGoldMaterial,
  );
  capCone.rotation.y = Math.PI / 4;
  const capRing = new THREE.Mesh(
    new THREE.TorusGeometry(baseRadius * 0.27, 0.14, 8, 24),
    accentMat,
  );
  capRing.rotation.x = Math.PI / 2;
  capRing.position.y = -0.9;

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.5, 22, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beam.position.y = 11;
  capstone.add(capCone, capRing, beam);
  group.add(capstone);

  return { group, capstone };
}

export function createObelisk(mats: ArenaMaterials, height = 10): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.1, 2.6),
    mats.limestoneMaterial,
  );
  base.position.y = 0.55;
  base.castShadow = true;
  base.receiveShadow = true;

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 1.05, height, 4),
    mats.limestoneMaterial,
  );
  shaft.rotation.y = Math.PI / 4;
  shaft.position.y = height / 2 + 1.0;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.92, 1.4, 4),
    mats.brushedGoldMaterial,
  );
  tip.rotation.y = Math.PI / 4;
  tip.position.y = height + 1.68;

  // Modern holographic laser survey collar around ancient obelisk
  const surveyCollar = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.08, 8, 24),
    mats.solarCyanEmissive,
  );
  surveyCollar.rotation.x = Math.PI / 2;
  surveyCollar.position.y = height * 0.65;

  g.add(base, shaft, tip, surveyCollar);
  return g;
}

export function createColonnadePillar(mats: ArenaMaterials): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.7, 2.3), mats.limestoneMaterial);
  plinth.position.y = 0.35;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.85, 5.4, 12), mats.limestoneMaterial);
  col.position.y = 3.4;
  col.castShadow = true;
  col.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.6, 2.1), mats.brushedGoldMaterial);
  cap.position.y = 6.35;
  g.add(plinth, col, cap);
  return g;
}

export function createChampionshipCrown(mats: ArenaMaterials): THREE.Group {
  const g = new THREE.Group();

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.11, 10, 24),
    mats.brushedGoldMaterial,
  );
  band.rotation.x = Math.PI / 2;
  g.add(band);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.55, 6),
      mats.brushedGoldMaterial,
    );
    spike.position.set(Math.cos(a) * 0.66, 0.28, Math.sin(a) * 0.66);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      i % 2 === 0 ? mats.solarAmberEmissive : mats.solarCyanEmissive,
    );
    gem.position.set(Math.cos(a) * 0.66, 0.58, Math.sin(a) * 0.66);
    g.add(spike, gem);
  }

  return g;
}

export function createPickupMesh(
  kind: 'heal' | 'surge',
  mats: ArenaMaterials,
): THREE.Group {
  const g = new THREE.Group();
  const mat = kind === 'heal' ? mats.solarAmberEmissive : mats.solarCyanEmissive;

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mat);
  core.position.y = 0.95;

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 20), mats.brushedGoldMaterial);
  halo.position.y = 0.95;

  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.65, 20),
    new THREE.MeshBasicMaterial({
      color: kind === 'heal' ? 0xf59e0b : 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.03;

  g.add(core, halo, baseRing);
  return g;
}
