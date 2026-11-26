import * as THREE from 'three';
import { INLAND_WATERS, LAND_POLYGONS, NIGHT_CITY_CLUSTERS } from './worldCoastlines';

function lngToX(lng: number, width: number): number {
  return ((lng + 180) / 360) * width;
}

function latToY(lat: number, height: number): number {
  return ((90 - lat) / 180) * height;
}

function tracePolygon(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  width: number,
  height: number
) {
  if (points.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(lngToX(points[0][0], width), latToY(points[0][1], height));
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(lngToX(points[i][0], width), latToY(points[i][1], height));
  }
  ctx.closePath();
}

function drawGraticule(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strokeStyle: string
) {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1;

  for (let lng = -150; lng <= 180; lng += 30) {
    const x = lngToX(lng, width);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let lat = -60; lat <= 60; lat += 30) {
    const y = latToY(lat, height);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Equator highlight
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1.4;
  const eqY = latToY(0, height);
  ctx.beginPath();
  ctx.moveTo(0, eqY);
  ctx.lineTo(width, eqY);
  ctx.stroke();

  ctx.restore();
}

export function createEarthTextures(mode: 'day' | 'night'): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const width = 2048;
  const height = 1024;

  // Color albedo canvas
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Bump canvas
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#121212';
  bCtx.fillRect(0, 0, bumpCanvas.width, bumpCanvas.height);

  // Roughness canvas (oceans glossier, continents matte)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 1024;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = mode === 'night' ? '#858585' : '#686868';
  rCtx.fillRect(0, 0, roughCanvas.width, roughCanvas.height);

  // Deep ocean base gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (mode === 'night') {
    oceanGrad.addColorStop(0, '#071224');
    oceanGrad.addColorStop(0.25, '#051022');
    oceanGrad.addColorStop(0.5, '#06152c');
    oceanGrad.addColorStop(0.75, '#051022');
    oceanGrad.addColorStop(1, '#081428');
  } else {
    oceanGrad.addColorStop(0, '#1c4f7a');
    oceanGrad.addColorStop(0.2, '#0d3b6b');
    oceanGrad.addColorStop(0.5, '#0a487a');
    oceanGrad.addColorStop(0.8, '#0d3b6b');
    oceanGrad.addColorStop(1, '#1c4f7a');
  }
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle bathymetric ocean current shading
  ctx.save();
  for (let i = 0; i < 72; i++) {
    const cx = (i * 197) % width;
    const cy = (i * 131) % height;
    const r = 100 + (i % 5) * 50;
    const rad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    rad.addColorStop(
      0,
      mode === 'night' ? 'rgba(14, 52, 98, 0.16)' : 'rgba(56, 189, 248, 0.12)'
    );
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();

  // Subtle graticule grid
  drawGraticule(
    ctx,
    width,
    height,
    mode === 'night' ? 'rgba(56, 189, 248, 0.06)' : 'rgba(186, 230, 253, 0.09)'
  );

  // Land polygons + natural continental shelf glow
  for (const poly of LAND_POLYGONS) {
    // Soft shallow-water continental shelf halo
    ctx.save();
    tracePolygon(ctx, poly.points, width, height);
    ctx.lineJoin = 'round';
    ctx.lineWidth = mode === 'night' ? 12 : 18;
    ctx.strokeStyle =
      mode === 'night' ? 'rgba(14, 116, 144, 0.18)' : 'rgba(14, 165, 233, 0.20)';
    ctx.stroke();

    // Land fill + clipped internal terrain texture
    tracePolygon(ctx, poly.points, width, height);
    if (mode === 'night') {
      const fillMap: Record<typeof poly.biome, string> = {
        temperate: '#152334',
        arid: '#1b2432',
        boreal: '#132030',
        tropical: '#112532',
        ice: '#263a52',
      };
      ctx.fillStyle = fillMap[poly.biome];
    } else {
      const fillMap: Record<typeof poly.biome, string> = {
        temperate: '#426f4c',
        arid: '#bfa171',
        boreal: '#355f44',
        tropical: '#2b633f',
        ice: '#e6eef7',
      };
      ctx.fillStyle = fillMap[poly.biome];
    }
    ctx.fill();

    // Clip to continent for organic topographic shading
    ctx.save();
    ctx.clip();
    for (let j = 0; j < 28; j++) {
      const px = ((j * 263 + poly.points.length * 41) % width);
      const py = ((j * 179 + poly.points.length * 29) % height);
      const radSize = 70 + (j % 4) * 45;
      const tGrad = ctx.createRadialGradient(px, py, 0, px, py, radSize);
      if (mode === 'night') {
        tGrad.addColorStop(0, j % 2 === 0 ? 'rgba(30, 48, 72, 0.35)' : 'rgba(12, 22, 36, 0.3)');
        tGrad.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        const tint =
          poly.biome === 'arid'
            ? j % 2 === 0
              ? 'rgba(176, 134, 82, 0.28)'
              : 'rgba(218, 192, 142, 0.22)'
            : poly.biome === 'ice'
            ? 'rgba(255, 255, 255, 0.25)'
            : j % 2 === 0
            ? 'rgba(34, 84, 52, 0.28)'
            : 'rgba(134, 168, 108, 0.20)';
        tGrad.addColorStop(0, tint);
        tGrad.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = tGrad;
      ctx.fillRect(px - radSize, py - radSize, radSize * 2, radSize * 2);
    }
    ctx.restore();

    // Subtle coastline rim (crisp yet natural, not harsh vector lines)
    ctx.lineWidth = mode === 'night' ? 1.4 : 1.1;
    ctx.strokeStyle =
      mode === 'night' ? 'rgba(56, 189, 248, 0.32)' : 'rgba(226, 242, 255, 0.24)';
    ctx.stroke();
    ctx.restore();

    // Bump height
    bCtx.save();
    tracePolygon(bCtx, poly.points, bumpCanvas.width, bumpCanvas.height);
    bCtx.fillStyle = poly.biome === 'ice' ? '#c8c8c8' : '#7a7a7a';
    bCtx.fill();
    bCtx.restore();

    // Matte land roughness
    rCtx.save();
    tracePolygon(rCtx, poly.points, roughCanvas.width, roughCanvas.height);
    rCtx.fillStyle = poly.biome === 'ice' ? '#b8b8b8' : '#dadada';
    rCtx.fill();
    rCtx.restore();
  }

  // Inland seas (Caspian Sea, Black Sea, Red Sea, Great Lakes)
  for (const water of INLAND_WATERS) {
    ctx.save();
    tracePolygon(ctx, water, width, height);
    ctx.fillStyle = mode === 'night' ? '#06152c' : '#0d4a7d';
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle =
      mode === 'night' ? 'rgba(56, 189, 248, 0.28)' : 'rgba(186, 230, 253, 0.30)';
    ctx.stroke();
    ctx.restore();

    bCtx.save();
    tracePolygon(bCtx, water, bumpCanvas.width, bumpCanvas.height);
    bCtx.fillStyle = '#121212';
    bCtx.fill();
    bCtx.restore();

    rCtx.save();
    tracePolygon(rCtx, water, roughCanvas.width, roughCanvas.height);
    rCtx.fillStyle = mode === 'night' ? '#858585' : '#686868';
    rCtx.fill();
    rCtx.restore();
  }

  // City lights on Night Earth or major mountain snowcaps on Day Earth
  if (mode === 'night') {
    ctx.save();
    for (const [lng, lat, intensity] of NIGHT_CITY_CLUSTERS) {
      const cx = lngToX(lng, width);
      const cy = latToY(lat, height);
      const radius = 16 * intensity;

      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      glow.addColorStop(0, `rgba(253, 224, 71, ${0.88 * intensity})`);
      glow.addColorStop(0.35, `rgba(251, 146, 60, ${0.44 * intensity})`);
      glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(254, 249, 195, 0.92)';
      ctx.fillRect(cx - 1.2, cy - 1.2, 2.4, 2.4);
      ctx.fillRect(cx + 3, cy - 2, 1.5, 1.5);
      ctx.fillRect(cx - 4, cy + 2, 1.5, 1.5);
    }
    ctx.restore();
  } else {
    // Major mountain ranges & desert dune warmth
    const features: [number, number, number, string][] = [
      [8.5, 46.5, 22, 'rgba(241, 245, 249, 0.72)'], // Alps
      [84, 30, 52, 'rgba(241, 245, 249, 0.72)'], // Himalayas
      [-70, -25, 24, 'rgba(241, 245, 249, 0.65)'], // Andes
      [-115, 48, 30, 'rgba(241, 245, 249, 0.62)'], // Rockies
      [15, 22, 120, 'rgba(217, 179, 120, 0.45)'], // Sahara desert warmth
      [45, 24, 65, 'rgba(217, 179, 120, 0.42)'], // Arabian desert warmth
      [-60, -5, 95, 'rgba(30, 92, 52, 0.40)'], // Amazon basin
    ];
    ctx.save();
    for (const [lng, lat, rad, color] of features) {
      const cx = lngToX(lng, width);
      const cy = latToY(lat, height);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.needsUpdate = true;

  return { map, bumpMap, roughnessMap };
}

export function createCloudTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  // Softwispy orbital cloud bands
  for (let i = 0; i < 120; i++) {
    const x = ((i * 173) % width);
    const y = 60 + ((i * 89) % (height - 120));
    const rx = 28 + (i % 7) * 14;
    const ry = 8 + (i % 4) * 5;

    const grad = ctx.createRadialGradient(x, y, 0, x, y, rx);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    grad.addColorStop(0.6, 'rgba(226, 232, 240, 0.10)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
