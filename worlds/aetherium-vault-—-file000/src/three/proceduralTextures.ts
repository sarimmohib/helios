import * as THREE from 'three';

export interface ProceduralTextureSet {
  deckColorMap: THREE.CanvasTexture;
  deckBumpMap: THREE.CanvasTexture;
  vaultMetalMap: THREE.CanvasTexture;
  vaultBumpMap: THREE.CanvasTexture;
  radialGlowMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Tech Floor Deck Grid Texture (512x512)
  const deckCanvas = document.createElement('canvas');
  deckCanvas.width = 512;
  deckCanvas.height = 512;
  const dCtx = deckCanvas.getContext('2d')!;
  dCtx.fillStyle = '#111622';
  dCtx.fillRect(0, 0, 512, 512);

  // Subtle brushed grain
  for (let i = 0; i < 420; i++) {
    const y = (i * 17) % 512;
    dCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.08)';
    dCtx.fillRect(0, y, 512, 2);
  }

  // Geometric deck plating seams
  dCtx.strokeStyle = '#1f293b';
  dCtx.lineWidth = 4;
  for (let g = 0; g <= 512; g += 128) {
    dCtx.beginPath();
    dCtx.moveTo(g, 0);
    dCtx.lineTo(g, 512);
    dCtx.stroke();
    dCtx.beginPath();
    dCtx.moveTo(0, g);
    dCtx.lineTo(512, g);
    dCtx.stroke();
  }

  // Fine sub-grid and corner rivets
  dCtx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
  dCtx.lineWidth = 1;
  for (let g = 64; g < 512; g += 128) {
    dCtx.beginPath();
    dCtx.moveTo(g, 0);
    dCtx.lineTo(g, 512);
    dCtx.stroke();
    dCtx.beginPath();
    dCtx.moveTo(0, g);
    dCtx.lineTo(512, g);
    dCtx.stroke();
  }

  dCtx.fillStyle = '#334155';
  for (let x = 14; x < 512; x += 128) {
    for (let y = 14; y < 512; y += 128) {
      dCtx.beginPath();
      dCtx.arc(x, y, 3, 0, Math.PI * 2);
      dCtx.fill();
      dCtx.beginPath();
      dCtx.arc(x + 100, y + 100, 3, 0, Math.PI * 2);
      dCtx.fill();
    }
  }

  const deckColorMap = new THREE.CanvasTexture(deckCanvas);
  deckColorMap.colorSpace = THREE.SRGBColorSpace;
  deckColorMap.wrapS = THREE.RepeatWrapping;
  deckColorMap.wrapT = THREE.RepeatWrapping;
  deckColorMap.repeat.set(8, 36);
  deckColorMap.anisotropy = maxAnisotropy;

  // 2. Deck Bump Map (Linear grayscale)
  const deckBumpCanvas = document.createElement('canvas');
  deckBumpCanvas.width = 256;
  deckBumpCanvas.height = 256;
  const dbCtx = deckBumpCanvas.getContext('2d')!;
  dbCtx.fillStyle = '#888888';
  dbCtx.fillRect(0, 0, 256, 256);
  dbCtx.strokeStyle = '#222222';
  dbCtx.lineWidth = 4;
  for (let g = 0; g <= 256; g += 64) {
    dbCtx.beginPath();
    dbCtx.moveTo(g, 0);
    dbCtx.lineTo(g, 256);
    dbCtx.stroke();
    dbCtx.beginPath();
    dbCtx.moveTo(0, g);
    dbCtx.lineTo(256, g);
    dbCtx.stroke();
  }
  const deckBumpMap = new THREE.CanvasTexture(deckBumpCanvas);
  deckBumpMap.wrapS = THREE.RepeatWrapping;
  deckBumpMap.wrapT = THREE.RepeatWrapping;
  deckBumpMap.repeat.set(8, 36);
  deckBumpMap.anisotropy = maxAnisotropy;

  // 3. Vault Precision Brushed Titanium & Circuitry Map (512x512)
  const vmCanvas = document.createElement('canvas');
  vmCanvas.width = 512;
  vmCanvas.height = 512;
  const vmCtx = vmCanvas.getContext('2d')!;
  vmCtx.fillStyle = '#222b3a';
  vmCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 600; i++) {
    vmCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
    vmCtx.fillRect(0, (i * 11) % 512, 512, 1);
  }
  vmCtx.strokeStyle = 'rgba(125, 211, 252, 0.2)';
  vmCtx.lineWidth = 2;
  for (let r = 48; r < 240; r += 48) {
    vmCtx.beginPath();
    vmCtx.arc(256, 256, r, 0, Math.PI * 2);
    vmCtx.stroke();
  }
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    vmCtx.beginPath();
    vmCtx.moveTo(256 + Math.cos(ang) * 48, 256 + Math.sin(ang) * 48);
    vmCtx.lineTo(256 + Math.cos(ang) * 240, 256 + Math.sin(ang) * 240);
    vmCtx.stroke();
  }

  const vaultMetalMap = new THREE.CanvasTexture(vmCanvas);
  vaultMetalMap.colorSpace = THREE.SRGBColorSpace;
  vaultMetalMap.anisotropy = maxAnisotropy;

  // 4. Vault Bump Map
  const vbCanvas = document.createElement('canvas');
  vbCanvas.width = 256;
  vbCanvas.height = 256;
  const vbCtx = vbCanvas.getContext('2d')!;
  vbCtx.fillStyle = '#909090';
  vbCtx.fillRect(0, 0, 256, 256);
  vbCtx.strokeStyle = '#303030';
  vbCtx.lineWidth = 3;
  for (let r = 24; r < 120; r += 24) {
    vbCtx.beginPath();
    vbCtx.arc(128, 128, r, 0, Math.PI * 2);
    vbCtx.stroke();
  }
  const vaultBumpMap = new THREE.CanvasTexture(vbCanvas);
  vaultBumpMap.anisotropy = maxAnisotropy;

  // 5. Radial Glow Sprite
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gCtx = glowCanvas.getContext('2d')!;
  const grad = gCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.25, 'rgba(255, 255, 255, 0.7)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.15)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, 128, 128);
  const radialGlowMap = new THREE.CanvasTexture(glowCanvas);
  radialGlowMap.colorSpace = THREE.SRGBColorSpace;

  // 6. Soft Contact Shadow Disc Texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  sGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);

  return {
    deckColorMap,
    deckBumpMap,
    vaultMetalMap,
    vaultBumpMap,
    radialGlowMap,
    contactShadowMap,
    dispose: () => {
      deckColorMap.dispose();
      deckBumpMap.dispose();
      vaultMetalMap.dispose();
      vaultBumpMap.dispose();
      radialGlowMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
