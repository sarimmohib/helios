import * as THREE from 'three';

export interface ArenaMaterials {
  sandMaterial: THREE.MeshStandardMaterial;
  plazaMaterial: THREE.MeshStandardMaterial;
  limestoneMaterial: THREE.MeshStandardMaterial;
  obsidianGlassMaterial: THREE.MeshPhysicalMaterial;
  brushedGoldMaterial: THREE.MeshPhysicalMaterial;
  brushedSteelMaterial: THREE.MeshStandardMaterial;
  solarAmberEmissive: THREE.MeshStandardMaterial;
  solarCyanEmissive: THREE.MeshStandardMaterial;
  contactShadowMaterial: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createSandTextures(maxAniso: number) {
  const [colorCanvas, cCtx] = makeCanvas(512);
  const [bumpCanvas, bCtx] = makeCanvas(512);

  cCtx.fillStyle = '#c99658';
  cCtx.fillRect(0, 0, 512, 512);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Organic diagonal S-curved wind-carved sand ripples
  const imgC = cCtx.getImageData(0, 0, 512, 512);
  const imgB = bCtx.getImageData(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const idx = (y * 512 + x) * 4;
      const u = (x / 512) * Math.PI * 2;
      const v = (y / 512) * Math.PI * 2;
      const ripple =
        Math.sin(u * 4 + v * 4 + Math.sin(u * 2 - v * 2) * 0.9) * 0.5 +
        Math.sin(u * 10 + v * 6) * 0.2;
      const grain = (((x * 73856093) ^ (y * 19349663)) & 15) - 7;

      const rCol = Math.max(80, Math.min(242, Math.round(204 + ripple * 18 + grain)));
      const gCol = Math.max(60, Math.min(205, Math.round(154 + ripple * 15 + grain * 0.8)));
      const bCol = Math.max(40, Math.min(145, Math.round(92 + ripple * 10 + grain * 0.5)));

      imgC.data[idx] = rCol;
      imgC.data[idx + 1] = gCol;
      imgC.data[idx + 2] = bCol;
      imgC.data[idx + 3] = 255;

      const bVal = Math.max(20, Math.min(235, Math.round(128 + ripple * 36 + grain * 1.4)));
      imgB.data[idx] = bVal;
      imgB.data[idx + 1] = bVal;
      imgB.data[idx + 2] = bVal;
      imgB.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(imgC, 0, 0);
  bCtx.putImageData(imgB, 0, 0);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(22, 22);
  colorMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(22, 22);
  bumpMap.anisotropy = maxAniso;

  return { colorMap, bumpMap };
}

function createLimestoneTextures(maxAniso: number) {
  const [colorCanvas, cCtx] = makeCanvas(512);
  const [bumpCanvas, bCtx] = makeCanvas(512);

  cCtx.fillStyle = '#c8aa7a';
  cCtx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const tint = ((r * 7 + c * 13) % 18) - 9;
      cCtx.fillStyle = `rgb(${198 + tint}, ${166 + tint}, ${118 + tint})`;
      cCtx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);

      // Mortar groove
      cCtx.strokeStyle = '#7a603e';
      cCtx.lineWidth = 3;
      cCtx.strokeRect(bx + 1, by + 1, colW - 2, rowH - 2);

      bCtx.fillStyle = `rgb(${155 + tint}, ${155 + tint}, ${155 + tint})`;
      bCtx.fillRect(bx + 3, by + 3, colW - 6, rowH - 6);
      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 4;
      bCtx.strokeRect(bx + 1, by + 1, colW - 2, rowH - 2);
    }
  }

  // Subtle weathered stone pores
  for (let i = 0; i < 4000; i++) {
    const x = (i * 251) % 512;
    const y = (i * 419) % 512;
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(90,70,45,0.14)' : 'rgba(245,228,195,0.14)';
    cCtx.fillRect(x, y, 2, 2);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(4, 4);
  colorMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);
  bumpMap.anisotropy = maxAniso;

  return { colorMap, bumpMap };
}

function createPlazaTexture(maxAniso: number) {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#362d24';
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;

  // Concentric sandstone & brass inlay rings
  const rings = [245, 210, 168, 120, 74, 34];
  rings.forEach((rad, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fillStyle = idx % 2 === 0 ? '#8c7252' : '#4a3d30';
    ctx.fill();
    ctx.lineWidth = idx === 0 || idx === 3 ? 5 : 2.5;
    ctx.strokeStyle = '#d4a348';
    ctx.stroke();
  });

  // Sunburst radial spokes
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
    ctx.lineTo(cx + Math.cos(a) * 245, cy + Math.sin(a) * 245);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(218, 165, 65, 0.7)' : 'rgba(40, 30, 20, 0.65)';
    ctx.lineWidth = i % 2 === 0 ? 3 : 2;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSolarGlassTexture(maxAniso: number) {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#0f1b29';
  ctx.fillRect(0, 0, 512, 512);

  // Modern architectural architectural glass mullion grid with gold solar traces
  ctx.strokeStyle = '#2b4764';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(245, 179, 66, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 32; i < 512; i += 128) {
    ctx.strokeRect(i, 16, 64, 480);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture() {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(18, 12, 6, 0.68)');
  grad.addColorStop(0.55, 'rgba(18, 12, 6, 0.32)');
  grad.addColorStop(1, 'rgba(18, 12, 6, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createArenaMaterials(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): ArenaMaterials {
  const maxAniso = isSoftwareGl
    ? 1
    : Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const sand = createSandTextures(maxAniso);
  const stone = createLimestoneTextures(maxAniso);
  const plazaMap = createPlazaTexture(maxAniso);
  const glassMap = createSolarGlassTexture(maxAniso);
  const shadowMap = createContactShadowTexture();

  const sandMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sand.colorMap,
    bumpMap: sand.bumpMap,
    bumpScale: 0.28,
    roughness: 0.92,
    metalness: 0.02,
  });

  const plazaMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plazaMap,
    roughness: 0.62,
    metalness: 0.16,
  });

  const limestoneMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stone.colorMap,
    bumpMap: stone.bumpMap,
    bumpScale: 0.22,
    roughness: 0.85,
    metalness: 0.05,
  });

  const obsidianGlassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: glassMap,
    roughness: 0.12,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    reflectivity: 0.95,
  });

  const brushedGoldMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xe6b655,
    roughness: 0.22,
    metalness: 0.92,
    clearcoat: 0.4,
    anisotropy: isSoftwareGl ? 0 : 0.75,
  });

  const brushedSteelMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b95a5,
    roughness: 0.32,
    metalness: 0.85,
  });

  const solarAmberEmissive = new THREE.MeshStandardMaterial({
    color: 0xffb733,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.2,
  });

  const solarCyanEmissive = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.2,
  });

  const contactShadowMaterial = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });

  const textures = [
    sand.colorMap,
    sand.bumpMap,
    stone.colorMap,
    stone.bumpMap,
    plazaMap,
    glassMap,
    shadowMap,
  ];
  const materials = [
    sandMaterial,
    plazaMaterial,
    limestoneMaterial,
    obsidianGlassMaterial,
    brushedGoldMaterial,
    brushedSteelMaterial,
    solarAmberEmissive,
    solarCyanEmissive,
    contactShadowMaterial,
  ];

  return {
    sandMaterial,
    plazaMaterial,
    limestoneMaterial,
    obsidianGlassMaterial,
    brushedGoldMaterial,
    brushedSteelMaterial,
    solarAmberEmissive,
    solarCyanEmissive,
    contactShadowMaterial,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
