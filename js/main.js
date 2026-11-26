import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SYSTEM, NEBULA_MOODS } from './config.js';

/* ── helpers ── */
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const easeInOutQuint = t => t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2;
const easeOutCubic = t => 1 - (1 - t) ** 3;
const EB = 1.35;
const easeOutBack = t => 1 + (EB + 1) * (t - 1) ** 3 + EB * (t - 1) ** 2;
const TAU = Math.PI * 2;
const WHITE = new THREE.Color(0xffffff);
const CORONAS = [[6.2, 0.55], [9.5, 0.22], [14, 0.09]];
let streakTex = null, fovTan = Math.tan(55 * Math.PI / 360);
const tmpColor = new THREE.Color();
const damp = (cur, target, k, dt) => lerp(cur, target, 1 - Math.exp(-k * dt));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (mx === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h * 360, s * 100, l * 100];
}

/* ── audio: synthesized ambience + per-star music beds ── */
const AudioEngine = {
  ctx: null, master: null, on: true, started: false,
  music: [null, null], active: 0, musicUrl: null, musicTimer: 0, musicDelay: 0,
  initMusic() {
    if (this.music[0]) return;
    for (let i = 0; i < 2; i++) {
      this.music[i] = new Audio();
      this.music[i].loop = true;
      this.music[i].preload = 'auto';
      this.music[i].volume = 0;
    }
  },
  ramp(idx, target, dur = 320) {
    clearInterval(this.musicTimer);
    const el = this.music[idx], other = this.music[1 - idx];
    if (other && other !== el) { other.pause(); other.volume = 0; }
    const from = el.volume, start = Date.now();
    this.musicTimer = setInterval(() => {
      const k = Math.max(0, Math.min(1, (Date.now() - start) / dur));
      el.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k >= 1) clearInterval(this.musicTimer);
    }, 25);
  },
  silence() {
    clearInterval(this.musicTimer);
    const els = this.music, from = els.map(el => el ? el.volume : 0), start = Date.now();
    this.musicTimer = setInterval(() => {
      const k = Math.max(0, Math.min(1, (Date.now() - start) / 360));
      els.forEach((el, i) => { if (el) el.volume = Math.max(0, from[i] * (1 - k)); });
      if (k >= 1) {
        clearInterval(this.musicTimer);
        els.forEach(el => { if (el) { el.pause(); el.volume = 0; } });
      }
    }, 25);
  },
  setMusic(url) {
    this.initMusic();
    if (!this.on || !url) { this.silence(); return; }
    if (this.musicUrl === url) {
      const el = this.music[this.active];
      el.play().catch(() => {});
      this.ramp(this.active, 0.38);
      return;
    }
    clearInterval(this.musicTimer);
    const to = this.music[0].volume <= this.music[1].volume ? 0 : 1;
    const from = 1 - to;
    const out = this.music[from], inc = this.music[to];
    inc.src = url;
    inc.currentTime = 0;
    inc.volume = 0;
    inc.play().catch(() => {});
    this.active = to;
    this.musicUrl = url;
    const outStart = out.volume, start = Date.now(), dur = 520;
    this.musicTimer = setInterval(() => {
      const k = Math.max(0, Math.min(1, (Date.now() - start) / dur));
      out.volume = Math.max(0, outStart * (1 - k));
      inc.volume = Math.min(1, 0.38 * k);
      if (k >= 1) { clearInterval(this.musicTimer); out.pause(); out.volume = 0; }
    }, 25);
  },
  queueMusic(url, delay = 2400) {
    clearTimeout(this.musicDelay);
    this.silence();
    if (!url || !this.on) return;
    this.musicDelay = setTimeout(() => {
      this.musicDelay = 0;
      if (this.on) this.setMusic(url);
    }, delay);
  },
  unlock() {
    if (this.started) { this.ctx?.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 6;
      this.master = this.ctx.createGain();
      this.master.gain.value = this.on ? 0.9 : 0;
      this.master.connect(comp); comp.connect(this.ctx.destination);
      this.startAmbient();
      this.setMusic(SYSTEM.systemMusic);
      this.started = true;
    } catch {
      /* WebAudio unavailable: the HTML music bed still works */
      this.initMusic();
      this.setMusic(SYSTEM.systemMusic);
    }
  },
  noiseBuffer() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  },
  startAmbient() {
    const c = this.ctx, t = c.currentTime;
    const amb = c.createGain(); amb.gain.value = 0; amb.connect(this.master);
    amb.gain.linearRampToValueAtTime(1, t + 4);
    [[54, 'sine', 0.045], [54.35, 'sine', 0.045], [108.2, 'triangle', 0.014], [216.5, 'sine', 0.005]].forEach(([f, type, g]) => {
      const o = c.createOscillator(), og = c.createGain();
      o.type = type; o.frequency.value = f; og.gain.value = g;
      o.connect(og); og.connect(amb); o.start();
    });
    const noise = c.createBufferSource(); noise.buffer = this.noiseBuffer(); noise.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 320; bp.Q.value = 0.7;
    const ng = c.createGain(); ng.gain.value = 0.012;
    noise.connect(bp); bp.connect(ng); ng.connect(amb); noise.start();
    const lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 0.07; lg.gain.value = 150;
    lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
  },
  env(gain, peak, dur) {
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  },
  blip(f = 660) {
    if (!this.started || !this.on) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(f * 1.4, c.currentTime + 0.08);
    this.env(g, 0.05, 0.1);
    o.connect(g); g.connect(this.master); o.start(); o.stop(c.currentTime + 0.12);
  },
  whoosh(up = true) {
    if (!this.started || !this.on) return;
    const c = this.ctx, t = c.currentTime;
    const n = c.createBufferSource(); n.buffer = this.noiseBuffer();
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(up ? 240 : 2400, t);
    bp.frequency.exponentialRampToValueAtTime(up ? 2800 : 200, t + 0.55);
    const g = c.createGain(); this.env(g, 0.2, 0.6);
    n.connect(bp); bp.connect(g); g.connect(this.master); n.start(); n.stop(t + 0.65);
    const o = c.createOscillator(), og = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(up ? 70 : 50, t);
    o.frequency.exponentialRampToValueAtTime(up ? 38 : 30, t + 0.4);
    this.env(og, 0.16, 0.45);
    o.connect(og); og.connect(this.master); o.start(); o.stop(t + 0.5);
  },
  chime(big = false) {
    if (!this.started || !this.on) return;
    const c = this.ctx, t = c.currentTime;
    const notes = big ? [261.6, 392, 523.25, 659.3] : [523.25, 784, 1046.5];
    notes.forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f; o.detune.value = rand(-4, 4);
      const peak = (big ? 0.12 : 0.09) / (i + 1);
      g.gain.setValueAtTime(0.0001, t + i * 0.05);
      g.gain.exponentialRampToValueAtTime(peak, t + i * 0.05 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.05 + 1.3);
      o.connect(g); g.connect(this.master); o.start(t + i * 0.05); o.stop(t + 1.5);
    });
  },
  toggle() {
    this.on = !this.on;
    if (this.ctx && this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(this.on ? 0.9 : 0, this.ctx.currentTime + 0.25);
    }
    if (this.music[0]) {
      if (this.on) {
        const el = this.music[this.active];
        el.play().catch(() => {});
        this.ramp(this.active, 0.38);
      } else this.silence();
    }
    return this.on;
  },
  duck(v) {
    if (this.ctx && this.master && this.on) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(v, this.ctx.currentTime + 0.6);
    }
  }
};

/* ── procedural textures ── */
function makePlanetTexture(hex, type) {
  const [h, s] = hexToHsl(hex);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = `hsl(${h} ${s * 0.7}% ${type === 'ice' ? 52 : 38}%)`;
  x.fillRect(0, 0, 512, 256);
  if (type === 'gas') {
    for (let y = 0; y < 256; y++) {
      const band = Math.sin(y * 0.11 + Math.sin(y * 0.031) * 2.4) * 10 + Math.sin(y * 0.043) * 7;
      x.fillStyle = `hsl(${h + rand(-8, 8)} ${clamp(s + rand(-12, 12), 20, 95)}% ${clamp(40 + band + rand(-4, 4), 12, 72)}%)`;
      x.fillRect(0, y, 512, 1);
    }
    for (let i = 0; i < 5; i++) {
      const sx = rand(60, 450), sy = rand(60, 196), sr = rand(12, 30);
      const grad = x.createRadialGradient(sx, sy, 1, sx, sy, sr);
      grad.addColorStop(0, `hsla(${h + 20} 90% 72% / 0.8)`);
      grad.addColorStop(1, 'transparent');
      x.fillStyle = grad;
      x.beginPath(); x.ellipse(sx, sy, sr * 1.7, sr * 0.75, 0, 0, 7); x.fill();
    }
  } else {
    for (let i = 0; i < 1100; i++) {
      x.fillStyle = `hsla(${h + rand(-16, 16)} ${clamp(s + rand(-20, 15), 15, 90)}% ${clamp((type === 'ice' ? 55 : 40) + rand(-20, 20), 8, 80)}% / ${rand(0.05, 0.16)})`;
      const r = rand(2, type === 'ice' ? 26 : 14);
      x.beginPath(); x.arc(rand(0, 512), rand(0, 256), r, 0, 7); x.fill();
    }
    if (type === 'rocky') {
      for (let i = 0; i < 42; i++) {
        const cx = rand(0, 512), cy = rand(20, 236), cr = rand(2, 8);
        x.fillStyle = 'rgba(0,0,0,0.22)';
        x.beginPath(); x.arc(cx, cy, cr, 0, 7); x.fill();
        x.strokeStyle = 'rgba(255,255,255,0.16)'; x.lineWidth = 1;
        x.beginPath(); x.arc(cx, cy, cr, Math.PI * 1.1, Math.PI * 1.8); x.stroke();
      }
    }
    if (type === 'ice') {
      const cap = x.createLinearGradient(0, 0, 0, 256);
      cap.addColorStop(0, 'rgba(255,255,255,0.75)'); cap.addColorStop(0.16, 'transparent');
      cap.addColorStop(0.84, 'transparent'); cap.addColorStop(1, 'rgba(255,255,255,0.75)');
      x.fillStyle = cap; x.fillRect(0, 0, 512, 256);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeRingTexture(hex) {
  const [h, s] = hexToHsl(hex);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const x = cv.getContext('2d');
  for (let r = 62; r < 128; r += 1) {
    const a = Math.random() * 0.5 * (Math.sin(r * 0.4) * 0.5 + 0.5) + 0.06;
    x.strokeStyle = `hsla(${h} ${s * 0.8}% ${rand(55, 80)}% / ${a})`;
    x.lineWidth = rand(0.6, 2.2);
    x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowTexture(stops) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([p, c]) => g.addColorStop(p, c));
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStreakTexture() {
  if (streakTex) return streakTex;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 16;
  const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, 'transparent'); g.addColorStop(0.75, 'rgba(255,240,220,0.55)'); g.addColorStop(1, 'rgba(255,255,255,1)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 16);
  x.globalCompositeOperation = 'destination-in';
  const v = x.createLinearGradient(0, 0, 0, 16);
  v.addColorStop(0, 'transparent'); v.addColorStop(0.5, 'rgba(0,0,0,1)'); v.addColorStop(1, 'transparent');
  x.fillStyle = v; x.fillRect(0, 0, 128, 16);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return (streakTex = tex);
}

let softDotTex = null;
function makeSoftDotTexture() {
  if (softDotTex) return softDotTex;
  softDotTex = makeGlowTexture([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.6)'], [1, 'transparent']]);
  return softDotTex;
}

function makeReticleTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  x.strokeStyle = '#fff'; x.lineWidth = 2.4;
  x.beginPath(); x.arc(64, 64, 46, 0, 7); x.stroke();
  x.lineWidth = 3.4;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    x.beginPath();
    x.moveTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52);
    x.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60);
    x.stroke();
  }
  return new THREE.CanvasTexture(cv);
}

function makeNebulaTexture(seed) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const px = 128 + rand(-70, 70), py = 128 + rand(-70, 70), r = rand(24, 90);
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(255,255,255,${rand(0.05, 0.16)})`);
    g.addColorStop(1, 'transparent');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ── state ── */
const state = {
  mode: 'system', focusBody: null, flight: null,
  timeScale: 1, dilation: 1, storm: 0, stormEnv: 1,
  bloomBase: 0.9, bloomPulse: 0, heat: 1, planetScale: 1,
  drift: 0.5, nebula: 0.55, quality: 1.25,
  showOrbits: true, showLabels: true, showBelt: true,
  hover: null, lastInteract: 0, simTime: 0,
  shake: 0, mood: 0, moodLerp: 1, returnR: 130, panelShown: false, portal: null
};

let renderer, scene, camera, composer, bloomPass, sunLight;
let sunBody, bodies = [], belt, starLayers = [], nebulaSprites = [], reticle;
const bursts = [], waves = [], meteors = [];
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2(-2, -2);
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
const cam = { theta: -2.6, phi: 1.12, r: 260, dTheta: -1.08, dPhi: 1.02, dR: 130, target: new THREE.Vector3(), dTarget: new THREE.Vector3() };
const pointers = new Map();
let pinchDist = 0, downPos = null, downTime = 0, dragged = false;
let frames = 0, fpsTimer = 0, coordTimer = 0;
const clock = new THREE.Clock();
let allBodiesCache = [], bodyMeshes = [], moodColors = [];
const elPanel = document.querySelector('#panel'), elFps = document.querySelector('#fps'), elClockEl = document.querySelector('#clock'), elPanelCoord = document.querySelector('#panelCoord');
const elPortal = document.querySelector('#portal'), elPortalRim = document.querySelector('#portalRim'), elPortalFrame = document.querySelector('#portalFrame'), elPortalExit = document.querySelector('#portalExit');
let hoverTimer = 0;

/* ── build ── */
async function init() {
  const step = (pct, txt) => { $('#loaderFill').style.width = pct + '%'; $('#loaderStep').textContent = txt; return new Promise(r => setTimeout(r, 140)); };
  await step(12, 'warming the core…');

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, state.quality));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  $('#stage').appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#040309');
  camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 2400);

  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), state.bloomBase, 0.55, 0.85);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  scene.add(new THREE.AmbientLight(0x2a2444, 1.25));
  scene.add(new THREE.HemisphereLight(0x3a3f66, 0x1a0f08, 0.8));
  sunLight = new THREE.PointLight(0xffc27a, 3200, 0, 2);
  scene.add(sunLight);

  await step(34, 'forging worlds…');
  buildSun();
  buildPlanets();
  allBodiesCache = [sunBody, ...bodies];
  bodyMeshes = allBodiesCache.map(b => b.mesh);
  moodColors = NEBULA_MOODS.map(row => row.map(hex => new THREE.Color(hex)));
  await step(58, 'scattering stars…');
  buildStars();
  buildNebula();
  buildBelt();
  buildReticle();
  await step(80, 'tuning the soundtrack…');
  buildNav();
  buildLabels();
  $('#bodyCount').textContent = allBodies().length + ' BODIES';
  bindUI();
  bindInput();
  AudioEngine.setMusic(SYSTEM.systemMusic);
  addEventListener('pointerdown', () => AudioEngine.unlock(), { once: true });
  addEventListener('keydown', () => AudioEngine.unlock(), { once: true });
  await step(100, 'aligning orbits…');

  addEventListener('resize', onResize);
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); toast('GPU CONTEXT LOST — RELOAD THE PAGE'); });

  state.flight = { type: 'entrance', t: 0, dur: reducedMotion ? 0.6 : 2.6, fromR: 260, toR: 130 };
  clock.start();
  renderer.setAnimationLoop(tick);

  setTimeout(() => {
    $('#loader').classList.add('done');
    document.body.classList.add('ready');
    prefetchPortals();
  }, 500);
}

function buildSun() {
  const cfg = SYSTEM.sun;
  const uniforms = { uTime: { value: 0 }, uHeat: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vPos; varying vec3 vNormal; varying vec3 vView;
      void main() {
        vPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vView = cameraPosition - wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime; uniform float uHeat;
      varying vec3 vPos; varying vec3 vNormal; varying vec3 vView;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z);
      }
      float fbm(vec3 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.1; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 p = normalize(vPos);
        float n = fbm(p * 3.5 + vec3(uTime * 0.06, uTime * 0.04, 0.0));
        float g = fbm(p * 9.0 - vec3(0.0, uTime * 0.08, uTime * 0.05));
        float heat = clamp(n * 0.65 + g * 0.45, 0.0, 1.0);
        vec3 col = mix(vec3(0.55, 0.08, 0.01), vec3(1.0, 0.42, 0.05), smoothstep(0.15, 0.5, heat));
        col = mix(col, vec3(1.0, 0.75, 0.25), smoothstep(0.5, 0.75, heat));
        col = mix(col, vec3(1.35, 1.15, 0.85), smoothstep(0.75, 0.98, heat));
        float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.0);
        col += vec3(1.2, 0.45, 0.1) * fres * 1.1;
        gl_FragColor = vec4(col * uHeat * 1.05, 1.0);
      }`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius, 64, 48), mat);
  scene.add(mesh);

  const coronaTex = makeGlowTexture([[0, 'rgba(255,215,150,0.5)'], [0.18, 'rgba(255,150,60,0.26)'], [0.55, 'rgba(210,70,25,0.1)'], [1, 'transparent']]);
  const coronas = [];
  CORONAS.forEach(([s, o], i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: coronaTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, color: i === 2 ? 0xff9a50 : 0xffffff }));
    sp.scale.setScalar(cfg.radius * s);
    scene.add(sp); coronas.push(sp);
  });

  sunBody = { cfg, mesh, uniforms, coronas, worldPos: new THREE.Vector3(), isSun: true, spin: 0.02 };
  mesh.userData.body = sunBody;
}

function buildPlanets() {
  const sphereGeo = new THREE.SphereGeometry(1, 48, 32);
  SYSTEM.planets.forEach((cfg, i) => {
    const plane = new THREE.Group();
    plane.rotation.x = cfg.incl;
    plane.rotation.z = cfg.incl * 0.6;
    scene.add(plane);

    const group = new THREE.Group();
    plane.add(group);

    const tex = makePlanetTexture(cfg.hue, cfg.type);
    const mesh = new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({
      map: tex, bumpMap: tex, bumpScale: 0.025,
      roughness: 0.92, metalness: 0.03,
      emissive: new THREE.Color(cfg.hue), emissiveIntensity: 0.07
    }));
    mesh.scale.setScalar(cfg.radius);
    group.add(mesh);

    const atmo = new THREE.Mesh(sphereGeo, new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(cfg.hue) } },
      vertexShader: `
        varying vec3 vN; varying vec3 vV;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = cameraPosition - wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
        void main() {
          float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.8);
          gl_FragColor = vec4(uColor * f * 1.5, f);
        }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    atmo.scale.setScalar(cfg.radius * 1.16);
    group.add(atmo);

    let rings = null;
    if (cfg.rings) {
      rings = new THREE.Mesh(
        new THREE.RingGeometry(cfg.radius * 1.45, cfg.radius * 2.35, 96),
        new THREE.MeshBasicMaterial({ map: makeRingTexture(cfg.hue), transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.9 })
      );
      rings.rotation.x = -Math.PI / 2 + 0.28;
      group.add(rings);
    }

    let moon = null;
    if (cfg.moon) {
      moon = new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({ color: 0xbfb8cc, roughness: 1 }));
      moon.scale.setScalar(cfg.radius * 0.24);
      group.add(moon);
    }

    const orbitPts = [];
    for (let i = 0; i <= 128; i++) {
      const a = i / 128 * TAU;
      orbitPts.push(new THREE.Vector3(Math.cos(a) * cfg.orbit, 0, Math.sin(a) * cfg.orbit));
    }
    const orbitLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(orbitPts),
      new THREE.LineBasicMaterial({ color: new THREE.Color(cfg.hue), transparent: true, opacity: 0.14 })
    );
    plane.add(orbitLine);

    const body = {
      cfg, plane, group, mesh, atmo, rings, moon, orbitLine, tex,
      angle: i >= 8 ? [0.7, 1.35, 1.6][i - 8] : 0.35 + i * 1.02, moonAngle: rand(0, 6),
      spin: rand(0.12, 0.4), worldPos: new THREE.Vector3(), isSun: false
    };
    mesh.userData.body = body;
    bodies.push(body);
  });
}

function buildStars() {
  const mkLayer = (count, size, spread) => {
    const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const r = rand(320, 900), th = rand(0, TAU), ph = Math.acos(rand(-1, 1));
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      c.setHSL(Math.random() < 0.6 ? rand(0.05, 0.12) : rand(0.55, 0.68), rand(0.2, 0.7), rand(0.55, 0.95));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat);
    pts.userData.max = count;
    scene.add(pts);
    return pts;
  };
  starLayers = [mkLayer(6000, 1.5, 1), mkLayer(1400, 2.8, 1)];
  starLayers[0].geometry.setDrawRange(0, 2600);
  starLayers[1].geometry.setDrawRange(0, 620);
}

function buildNebula() {
  const tex = makeNebulaTexture(1);
  const spots = [[-420, 160, -560, 620], [480, -120, -620, 700], [80, 300, -700, 560], [-200, -320, -640, 660], [300, 220, -780, 720]];
  spots.forEach(([x, y, z, s], i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending,
      depthWrite: false, color: new THREE.Color(NEBULA_MOODS[0][i % 3]), rotation: rand(0, 6)
    }));
    sp.position.set(x, y, z);
    sp.scale.setScalar(s);
    sp.userData.spin = rand(-0.008, 0.008);
    sp.userData.baseO = rand(0.1, 0.2);
    scene.add(sp);
    nebulaSprites.push(sp);
  });
}

function buildBelt() {
  const geo = new THREE.DodecahedronGeometry(0.16, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a7f72, roughness: 1 });
  belt = new THREE.InstancedMesh(geo, mat, 380);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < 380; i++) {
    const a = rand(0, TAU), r = rand(33.5, 36.5);
    v.set(Math.cos(a) * r, rand(-0.9, 0.9), Math.sin(a) * r);
    q.setFromEuler(e.set(rand(0, 6), rand(0, 6), rand(0, 6)));
    s.setScalar(rand(0.4, 1.6));
    m.compose(v, q, s);
    belt.setMatrixAt(i, m);
  }
  scene.add(belt);
}

function buildReticle() {
  reticle = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeReticleTexture(), transparent: true, opacity: 0, depthTest: false,
    blending: THREE.AdditiveBlending, color: 0xffffff
  }));
  reticle.renderOrder = 5;
  scene.add(reticle);
}

/* ── effects ── */
function spawnBurst(pos, hex, count = 140, speed = 5, size = 0.4) {
  const geo = new THREE.BufferGeometry();
  const p = new Float32Array(count * 3), v = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z;
    tmpV.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(0.3, 1) * speed);
    v[i * 3] = tmpV.x; v[i * 3 + 1] = tmpV.y; v[i * 3 + 2] = tmpV.z;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const mat = new THREE.PointsMaterial({ color: new THREE.Color(hex).lerp(WHITE, 0.35), size, map: makeSoftDotTexture(), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  bursts.push({ pts, vel: v, life: 0, dur: 1.15 });
}

function spawnWave(pos, hex, maxScale) {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1, 64),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(hex), transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  mesh.position.copy(pos);
  scene.add(mesh);
  waves.push({ mesh, life: 0, dur: 0.85, maxScale });
}

function spawnMeteor(delay = 0) {
  const tex = makeStreakTexture();
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  const th = rand(0, TAU), ph = Math.acos(rand(-0.5, 0.9));
  const radial = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
  const from = radial.clone().multiplyScalar(rand(340, 520));
  const tangent = new THREE.Vector3().crossVectors(radial, new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1))).normalize();
  const dir = tangent.addScaledVector(radial, rand(-0.12, 0.05)).normalize();
  sp.position.copy(from);
  sp.scale.set(34, 1.2, 1);
  scene.add(sp);
  meteors.push({ sp, dir, speed: rand(120, 210), life: -delay, dur: rand(1.4, 2.4), tex });
}

/* ── navigation / focus choreography ── */
function allBodies() { return allBodiesCache; }
function bodyById(id) { return allBodies().find(b => b.cfg.id === id); }

function focusBody(body) {
  if (!body) return;
  if (state.focusBody === body && state.portal) return;
  const isSun = body.isSun;
  const focusR = isSun ? body.cfg.radius * 3.6 : body.cfg.radius * state.planetScale * 5.4;
  state.returnR = state.mode === 'system' && !state.flight ? cam.dR : state.returnR;
  state.flight = {
    type: 'focus', t: 0, dur: reducedMotion ? 0.5 : (body.cfg.quickPortal ? 0.75 : 1.35),
    fromTarget: cam.target.clone(), fromR: cam.r, toR: focusR, body
  };
  state.focusBody = body;
  AudioEngine.queueMusic(body.cfg.music || null, 2400);
  state.hover = null;
  allBodies().forEach(b => b.label?.classList.remove('hot'));
  renderer.domElement.classList.remove('hovering');
  state.panelShown = false;
  if (body.cfg.portal) {
    state.portal = {
      body, phase: 'preload', p: 0,
      accentFrom: new THREE.Color(body.cfg.hue),
      accentTo: new THREE.Color(body.cfg.portalAccent || body.cfg.hue)
    };
    $('#portal').style.background = isSun ? '#141826' : '#101322';
    $('#portalFrame').src = body.cfg.portal;
  }
  state.bloomPulse = Math.max(state.bloomPulse, 0.9);
  spawnWave(body.worldPos, body.cfg.hue, body.cfg.radius * state.planetScale * 8);
  spawnBurst(body.worldPos, body.cfg.hue, 150, body.cfg.radius * 3.2, 0.42);
  AudioEngine.whoosh(true);
  document.body.classList.add('interacted');
  syncNav();
}

function returnToSystem() {
  if (state.mode === 'system' && !state.flight) return;
  if (state.portal) {
    if (state.portal.phase === 'preload') teardownPortal();
    else {
      state.portal.phase = 'contract';
      $('#portalExit').classList.remove('show');
      $('#portal').classList.remove('open');
    }
  }
  closePanel();
  state.flight = {
    type: 'return', t: 0, dur: reducedMotion ? 0.5 : 1.25,
    fromTarget: cam.target.clone(), fromR: cam.r, toR: clamp(state.returnR, 30, 220)
  };
  state.focusBody = null;
  AudioEngine.queueMusic(SYSTEM.systemMusic, 2400);
  AudioEngine.whoosh(false);
  syncNav();
}

/* ── portal: a live page blooming out of a body ── */
function beginReveal() {
  const pt = state.portal;
  pt.phase = 'reveal';
  pt.p = 0;
  $('#portal').classList.add('live');
  document.body.classList.add('portal-open');
  state.bloomPulse = Math.max(state.bloomPulse, 1.1);
  AudioEngine.chime();
  AudioEngine.duck(0.22);
}

function teardownPortal() {
  const el = $('#portal');
  el.classList.remove('live', 'open');
  el.style.clipPath = 'circle(0px at 50% 50%)';
  $('#portalRim').style.opacity = 0;
  $('#portalExit').classList.remove('show');
  document.body.classList.remove('portal-open');
  $('#portalFrame').src = 'about:blank';
  state.portal = null;
  AudioEngine.duck(0.9);
}

/* dock the airlock chip where it blocks nothing in the hosted page */
function dockExitChip() {
  const chip = $('#portalExit');
  const w = chip.offsetWidth || 180, h = chip.offsetHeight || 40;
  const cands = [
    { left: 18, bottom: 18 },
    { left: innerWidth / 2 - w / 2, top: 14 },
    { left: 18, top: 14 },
    { right: 18, bottom: 18 },
    { right: 18, top: 14 },
    { left: innerWidth / 2 - w / 2, bottom: 18 }
  ];
  let blocks = [];
  try {
    const doc = $('#portalFrame').contentDocument;
    if (doc) blocks = [...doc.querySelectorAll('button, a, input, select, textarea, canvas, [role="button"]')]
      .map(el => el.getBoundingClientRect())
      .filter(r => r.width > 0 && r.height > 0)
      .filter(r => !(r.width * r.height > innerWidth * innerHeight * 0.6));
  } catch { /* keep default anchor */ }
  const hit = (x, y) => blocks.some(r => x < r.right + 6 && x + w > r.left - 6 && y < r.bottom + 6 && y + h > r.top - 6);
  for (const c of cands) {
    const x = c.left != null ? c.left : innerWidth - w - c.right;
    const y = c.top != null ? c.top : innerHeight - h - c.bottom;
    if (x < 4 || y < 4 || x + w > innerWidth - 4 || y + h > innerHeight - 4) continue;
    if (!hit(x, y)) {
      chip.style.left = x + 'px'; chip.style.top = y + 'px';
      chip.style.right = 'auto'; chip.style.bottom = 'auto';
      return;
    }
  }
  chip.style.left = '18px'; chip.style.top = (innerHeight - h - 18) + 'px';
  chip.style.right = 'auto'; chip.style.bottom = 'auto';
}

function updatePortal(rawDt) {
  const pt = state.portal;
  if (!pt) return;
  const el = elPortal, rim = elPortalRim, frame = elPortalFrame;
  if (pt.phase === 'preload') { el.style.clipPath = 'circle(0px at 50% 50%)'; return; }
  if (pt.phase === 'reveal') {
    pt.p = Math.min(1, pt.p + rawDt / (reducedMotion ? 0.4 : (pt.body.cfg.quickPortal ? 0.45 : 0.95)));
    if (pt.p >= 1) { pt.phase = 'open'; el.classList.add('open'); elPortalExit.classList.add('show'); dockExitChip(); }
  } else if (pt.phase === 'contract') {
    pt.p = Math.max(0, pt.p - rawDt / (reducedMotion ? 0.35 : 0.7));
    if (pt.p <= 0) { teardownPortal(); return; }
  }
  const e = easeInOutQuint(pt.p);
  tmpV.copy(pt.body.worldPos).project(camera);
  const x = (tmpV.x * 0.5 + 0.5) * innerWidth, y = (-tmpV.y * 0.5 + 0.5) * innerHeight;
  const dist = camera.position.distanceTo(pt.body.worldPos);
  const r0 = (pt.body.cfg.radius * (pt.body.isSun ? 1 : state.planetScale)) / (dist * fovTan) * innerHeight * 0.25;
  const rMax = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 80;
  const R = lerp(Math.max(2, r0), rMax, e);
  el.style.clipPath = `circle(${R.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
  frame.style.transformOrigin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  frame.style.transform = `scale(${lerp(1.07, 1, easeOutCubic(pt.p)).toFixed(4)})`;
  const c = tmpColor.copy(pt.accentFrom).lerp(pt.accentTo, e);
  const a = Math.sin(clamp(pt.p, 0, 1) * Math.PI);
  rim.style.opacity = (a * 0.9).toFixed(3);
  rim.style.background = `radial-gradient(circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, transparent ${Math.max(0, R - 54).toFixed(1)}px, rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},0.85) ${Math.max(0, R - 6).toFixed(1)}px, transparent ${(R + 36).toFixed(1)}px)`;
}

function openPanel(body) {
  const cfg = body.cfg;
  const panel = $('#panel');
  panel.style.setProperty('--accent', cfg.hue);
  $('#panelAccent').style.setProperty('--accent', cfg.hue);
  $('#panelKicker').textContent = body.isSun ? cfg.kicker : `PLANET ${String(bodies.indexOf(body) + 1).padStart(2, '0')} · ${cfg.name} · ${cfg.section.toUpperCase()}`;
  $('#panelTitle').textContent = body.isSun ? cfg.title : cfg.section;
  $('#panelBlurb').textContent = body.isSun ? cfg.role : cfg.blurb;
  $('#panelScroll').innerHTML = body.isSun ? renderBio(cfg) : renderContent(body);
  $('#panelCoord').textContent = body.isSun ? 'R 0.0 · THE CENTER' : `R ${cfg.orbit.toFixed(1)} · θ 0°`;
  panel.classList.add('open');
  requestAnimationFrame(() => {
    panel.querySelectorAll('.skill-bar i').forEach(el => { el.style.width = el.dataset.level + '%'; });
  });
}

function closePanel() { $('#panel').classList.remove('open'); }

/* ── panel content renderers ── */
function renderBio(cfg) {
  return `
    ${cfg.bio.map(p => `<p class="bio-text">${p}</p>`).join('')}
    <div class="stat-grid">${cfg.stats.map(s => `<div class="stat"><b>${s.value}</b><span>${s.label}</span></div>`).join('')}</div>
    <div class="now-line"><i></i>${cfg.currently}</div>
    <div class="cta-row">${cfg.ctas.map((c, i) => `<button class="cta-btn ${i ? 'alt' : ''}" data-goto="${c.goto}">${c.label.toUpperCase()}</button>`).join('')}</div>`;
}

function renderContent(body) {
  const c = body.cfg.content;
  switch (c.type) {
    case 'projects': return c.projects.map(p => `
      <div class="card" data-expand>
        <div class="card-top"><span class="card-name">${p.name}</span><span class="card-year">${p.year}</span></div>
        <p class="card-desc">${p.desc}</p>
        <div class="tag-row">${p.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
        <div class="card-detail">
          <div class="detail-row"><b>Role</b><span>${p.detail.role}</span></div>
          <div class="detail-row"><b>Stack</b><span>${p.detail.stack}</span></div>
          <div class="detail-row"><b>Outcome</b><span>${p.detail.outcome}</span></div>
        </div>
        <div class="card-hint">Tap to open the dossier</div>
      </div>`).join('');
    case 'skills': return c.groups.map(g => `
      <div class="skill-group"><h3>${g.name}</h3>
        ${g.items.map(s => `<div class="skill"><div class="skill-top"><span>${s.name}</span><span>${s.level}</span></div><div class="skill-bar"><i data-level="${s.level}"></i></div></div>`).join('')}
      </div>`).join('');
    case 'experience': return `<div class="timeline">${c.roles.map(r => `
      <div class="tl-item">
        <div class="tl-period">${r.period}</div>
        <div class="tl-title">${r.title}</div>
        <div class="tl-org">${r.org}</div>
        <ul class="tl-points">${r.points.map(p => `<li>${p}</li>`).join('')}</ul>
      </div>`).join('')}</div>`;
    case 'writing': return c.posts.map(p => `
      <div class="card" data-expand>
        <div class="card-top"><span class="card-name">${p.title}</span></div>
        <div class="post-meta"><span>${p.date}</span><span>${p.read} read</span></div>
        <p class="card-desc">${p.excerpt}</p>
        <div class="post-body">${p.body.map(par => `<p>${par}</p>`).join('')}</div>
        <div class="card-hint">Tap to read</div>
      </div>`).join('');
    case 'lab': return c.experiments.map(x => `
      <div class="card lab-card">
        <div class="card-top"><span class="card-name">${x.name}</span></div>
        <p class="card-desc">${x.desc}</p>
        <button class="lab-btn" data-lab="${x.id}">${x.action.toUpperCase()} ⟶</button>
      </div>`).join('');
    case 'world': return `
      <p class="bio-text">${body.cfg.blurb}</p>
      <div class="cta-row"><button class="cta-btn" data-goto="${body.cfg.id}">ENTER THIS WORLD</button></div>`;
    case 'console': return `
      <p class="bio-text">The Haider Console docks at this beacon — 100 cartridges, 20 engines, infinite levels. Approach and the airlock opens straight into the machine.</p>
      <div class="cta-row"><button class="cta-btn" data-goto="beacon">OPEN THE AIRLOCK</button></div>`;
    case 'contact': return `
      <div class="contact-status"><i></i>${c.status}</div>
      <div class="email-row"><b>${c.email}</b><button class="copy-btn" data-copy="${c.email}">COPY</button></div>
      <div class="cta-row"><a class="cta-btn" href="mailto:${c.email}" style="text-decoration:none">WRITE TO ME</a></div>
      <div style="margin-top:18px">${c.handles.map(h => `
        <div class="handle-row"><span class="net">${h.network}</span><span class="han">${h.handle}</span><button class="copy-btn" data-copy="${h.handle}">COPY</button></div>`).join('')}</div>
      <p class="contact-note">${c.note}</p>
      <div class="contact-meta"><span>${c.location}</span><span>${c.response}</span></div>`;
  }
  return '';
}

/* ── lab experiments (wired into the live scene) ── */
function runLab(id) {
  switch (id) {
    case 'supernova':
      spawnBurst(sunBody.worldPos, '#ffb347', 520, 16, 0.6);
      spawnBurst(sunBody.worldPos, '#ff5a3c', 260, 9, 0.5);
      spawnWave(sunBody.worldPos, '#ffd98a', 60);
      state.bloomPulse = 2.2; state.shake = 0.5;
      AudioEngine.whoosh(true); AudioEngine.chime(true);
      toast('SUPERNOVA — THE STAR RECOVERS');
      break;
    case 'meteors':
      for (let i = 0; i < 12; i++) spawnMeteor(i * 0.22);
      AudioEngine.blip(440);
      toast('METEOR SHOWER INBOUND');
      break;
    case 'aurora':
      state.mood = (state.mood + 1) % NEBULA_MOODS.length;
      state.moodLerp = 0;
      nebulaSprites.forEach(sp => sp.userData.fromColor = sp.material.color.clone());
      AudioEngine.chime();
      toast('NEBULA REFRACTED — MOOD ' + (state.mood + 1) + '/4');
      break;
    case 'timestorm':
      state.storm = 4;
      AudioEngine.whoosh(true);
      toast('TIME STORM — 6× FOR 4 SECONDS');
      break;
  }
}

/* ── UI ── */
function buildNav() {
  const nav = $('#nav');
  allBodies().forEach(b => {
    const btn = document.createElement('button');
    btn.className = 'nav-chip';
    btn.style.setProperty('--chip', b.cfg.hue);
    btn.dataset.id = b.cfg.id;
    btn.innerHTML = `<i></i>${b.isSun ? 'SOL' : b.cfg.section.toUpperCase()}`;
    btn.addEventListener('click', () => focusBody(b));
    nav.appendChild(btn);
  });
}

function syncNav() {
  document.querySelectorAll('.nav-chip').forEach(el => {
    el.classList.toggle('active', state.focusBody?.cfg.id === el.dataset.id);
  });
}

function buildLabels() {
  const wrap = $('#labels');
  allBodies().forEach(b => {
    const el = document.createElement('div');
    el.className = 'body-label';
    el.style.setProperty('--lbl', b.cfg.hue);
    el.innerHTML = `<span class="lbl-name">${b.cfg.name}</span><span class="lbl-section">${b.isSun ? 'THE BIOGRAPHY' : b.cfg.section}</span>`;
    el.addEventListener('click', () => focusBody(b));
    wrap.appendChild(el);
    b.label = el;
  });
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function bindUI() {
  const bindRange = (id, out, fn, fmt = v => (+v).toFixed(2)) => {
    const el = $(id);
    el.addEventListener('input', () => { $(out).textContent = fmt(el.value); fn(+el.value); });
  };
  bindRange('#cTime', '#oTime', v => state.timeScale = v, v => (+v).toFixed(2) + '×');
  bindRange('#cStars', '#oStars', v => {
    starLayers[0].geometry.setDrawRange(0, v);
    starLayers[1].geometry.setDrawRange(0, Math.round(v * 0.24));
  }, v => v);
  bindRange('#cBloom', '#oBloom', v => state.bloomBase = v);
  bindRange('#cHeat', '#oHeat', v => state.heat = v);
  bindRange('#cScale', '#oScale', v => {
    state.planetScale = v;
    bodies.forEach(b => b.group.scale.setScalar(v));
  });
  bindRange('#cDrift', '#oDrift', v => state.drift = v);
  bindRange('#cNebula', '#oNebula', v => state.nebula = v);

  $('#cQuality').addEventListener('change', e => {
    state.quality = +e.target.value;
    onResize();
  });

  const bindToggle = (id, key, fn) => {
    $(id).addEventListener('click', () => {
      state[key] = !state[key];
      $(id).classList.toggle('on', state[key]);
      $(id).setAttribute('aria-pressed', state[key]);
      fn(state[key]);
      AudioEngine.blip(state[key] ? 720 : 480);
    });
  };
  bindToggle('#tOrbits', 'showOrbits', v => bodies.forEach(b => b.orbitLine.visible = v));
  bindToggle('#tLabels', 'showLabels', v => $('#labels').style.display = v ? '' : 'none');
  bindToggle('#tBelt', 'showBelt', v => belt.visible = v);

  $('#aRandom').addEventListener('click', randomizeSystem);
  $('#aSnap').addEventListener('click', snapshot);
  $('#resetBtn').addEventListener('click', returnToSystem);
  $('#brandBtn').addEventListener('click', returnToSystem);
  $('#panelClose').addEventListener('click', returnToSystem);
  $('#panelBack').addEventListener('click', returnToSystem);
  $('#portalExit').addEventListener('click', returnToSystem);
  $('#portalFrame').addEventListener('load', () => {
    try {
      const doc = $('#portalFrame').contentDocument;
      if (!doc || !doc.body) return;
      const bg = getComputedStyle(doc.body).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') $('#portal').style.background = bg;
    } catch { /* cross-origin or blank — keep fallback base */ }
  });

  $('#soundBtn').addEventListener('click', () => {
    const on = AudioEngine.toggle();
    $('#soundBtn').classList.toggle('muted', !on);
    $('#soundBtn').setAttribute('aria-pressed', on);
    $('#soundBtn').setAttribute('aria-label', on ? 'Mute sound' : 'Unmute sound');
    toast(on ? 'SOUND ON' : 'SOUND MUTED');
  });

  $('#panelScroll').addEventListener('click', e => {
    const expand = e.target.closest('[data-expand]');
    if (expand && !e.target.closest('button')) { expand.classList.toggle('open'); AudioEngine.blip(560); return; }
    const lab = e.target.closest('[data-lab]');
    if (lab) { runLab(lab.dataset.lab); return; }
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      navigator.clipboard?.writeText(copy.dataset.copy).then(() => toast('COPIED — ' + copy.dataset.copy));
      AudioEngine.blip(880);
      return;
    }
    const goto = e.target.closest('[data-goto]');
    if (goto) focusBody(bodyById(goto.dataset.goto));
  });

  addEventListener('keydown', e => {
    if (e.key === 'Escape') returnToSystem();
  });
}

function randomizeSystem() {
  const hues = ['#37e6ff', '#a6ff3f', '#ff3fa4', '#8b5cff', '#ffb020', '#2fe6c8', '#ff5a3c', '#37a6ff'];
  const shuffled = hues.sort(() => Math.random() - 0.5);
  bodies.forEach((b, i) => {
    const hue = shuffled[i % shuffled.length];
    b.cfg.hue = hue;
    b.tex.dispose();
    b.tex = makePlanetTexture(hue, b.cfg.type);
    b.mesh.material.map = b.tex;
    b.mesh.material.bumpMap = b.tex;
    b.mesh.material.emissive.set(hue);
    b.mesh.material.needsUpdate = true;
    b.atmo.material.uniforms.uColor.value.set(hue);
    b.orbitLine.material.color.set(hue);
    if (b.rings) { b.rings.material.map.dispose(); b.rings.material.map = makeRingTexture(hue); b.rings.material.needsUpdate = true; }
    b.label.style.setProperty('--lbl', hue);
    document.querySelector(`.nav-chip[data-id="${b.cfg.id}"]`)?.style.setProperty('--chip', hue);
    b.cfg.speed = b.cfg.speed * rand(0.75, 1.3);
  });
  if (state.focusBody && !state.focusBody.isSun && !state.focusBody.cfg.portal) openPanel(state.focusBody);
  state.bloomPulse = Math.max(state.bloomPulse, 0.7);
  AudioEngine.chime();
  toast('SYSTEM RE-SEEDED');
}

function snapshot() {
  composer.render();
  renderer.domElement.toBlob(blob => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'helios-system.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('SNAPSHOT SAVED');
  });
}

/* ── input ── */
function bindInput() {
  const el = renderer.domElement;

  el.addEventListener('pointerdown', e => {
    AudioEngine.unlock();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture(e.pointerId);
    downPos = { x: e.clientX, y: e.clientY };
    downTime = performance.now();
    dragged = false;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
    state.lastInteract = state.simTime;
  });

  el.addEventListener('pointermove', e => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    state.lastInteract = state.simTime;

    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0) cam.dR = clampR(cam.dR * pinchDist / d);
      pinchDist = d;
      dragged = true;
      return;
    }
    if (downPos && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) dragged = true;
    if (dragged && !state.flight) {
      cam.dTheta -= dx * 0.0052;
      cam.dPhi = clamp(cam.dPhi - dy * 0.0052, 0.14, Math.PI - 0.14);
      el.classList.add('dragging');
      document.body.classList.add('interacted');
    }
  });

  const release = e => {
    pointers.delete(e.pointerId);
    el.classList.remove('dragging');
    if (downPos && !dragged && performance.now() - downTime < 450) handleClick(e.clientX, e.clientY);
    downPos = null;
    pinchDist = 0;
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);

  el.addEventListener('wheel', e => {
    e.preventDefault();
    AudioEngine.unlock();
    if (state.flight) return;
    cam.dR = clampR(cam.dR * Math.exp(e.deltaY * 0.0011));
    state.lastInteract = state.simTime;
    document.body.classList.add('interacted');
  }, { passive: false });
}

function clampR(r) {
  if (state.focusBody) {
    const fr = state.focusBody.isSun ? state.focusBody.cfg.radius * 3.6 : state.focusBody.cfg.radius * state.planetScale * 5.4;
    return clamp(r, fr * 0.45, fr * 3.2);
  }
  return clamp(r, 16, 260);
}

function handleClick(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(bodyMeshes, false);
  if (hits.length) {
    const body = hits[0].object.userData.body;
    if (body !== state.focusBody) focusBody(body);
  } else if (state.focusBody) {
    returnToSystem();
  }
}

/* ── per-frame ── */
function tick() {
  const rawDt = Math.min(clock.getDelta(), 0.25);
  const dt = Math.min(rawDt, 0.05);
  const t = clock.elapsedTime;
  state.simTime += dt;

  /* time */
  state.storm = Math.max(0, state.storm - dt);
  state.stormEnv = damp(state.stormEnv, state.storm > 0 ? 6 : 1, 3.5, dt);
  const dilationTarget = state.focusBody ? 0.12 : 1;
  state.dilation = damp(state.dilation, dilationTarget, 3, dt);
  const simDt = dt * state.timeScale * state.dilation * state.stormEnv;

  /* bodies */
  sunBody.uniforms.uTime.value = t;
  sunBody.uniforms.uHeat.value = damp(sunBody.uniforms.uHeat.value, state.heat, 6, dt);
  sunBody.mesh.rotation.y += dt * 0.02;
  sunLight.intensity = 3200 * sunBody.uniforms.uHeat.value;
  const nearFade = clamp((camera.position.length() - 11) / 22, 0.22, 1);
  sunBody.coronas.forEach((sp, i) => {
    const [base, op] = CORONAS[i];
    sp.scale.setScalar(sunBody.cfg.radius * base * (1 + Math.sin(t * 1.3 + i * 2) * 0.035) * (0.7 + state.heat * 0.3));
    sp.material.opacity = op * nearFade;
    sp.material.rotation += dt * (i % 2 ? -0.05 : 0.04);
  });

  bodies.forEach(b => {
    b.angle += b.cfg.speed * simDt;
    b.group.position.set(Math.cos(b.angle) * b.cfg.orbit, 0, Math.sin(b.angle) * b.cfg.orbit);
    b.mesh.rotation.y += b.spin * simDt;
    if (b.moon) {
      b.moonAngle += simDt * 1.4;
      const mr = b.cfg.radius * 2.6;
      b.moon.position.set(Math.cos(b.moonAngle) * mr, Math.sin(b.moonAngle * 0.7) * mr * 0.18, Math.sin(b.moonAngle) * mr);
    }
    b.group.getWorldPosition(b.worldPos);
    const targetO = state.hover === b ? 0.55 : (state.focusBody === b ? 0.4 : 0.14);
    b.orbitLine.material.opacity = damp(b.orbitLine.material.opacity, targetO, 8, dt);
    const emTarget = state.hover === b || state.focusBody === b ? 0.22 : 0.07;
    b.mesh.material.emissiveIntensity = damp(b.mesh.material.emissiveIntensity, emTarget, 8, dt);
  });

  belt.rotation.y += simDt * 0.035;
  starLayers[0].material.opacity = 0.72 + Math.sin(t * 1.1) * 0.18;
  starLayers[1].material.opacity = 0.72 + Math.sin(t * 1.4 + 2) * 0.2;

  /* nebula mood crossfade */
  if (state.moodLerp < 1) {
    state.moodLerp = Math.min(1, state.moodLerp + dt * 0.8);
    const mood = moodColors[state.mood];
    nebulaSprites.forEach((sp, i) => {
      sp.material.color.copy(sp.userData.fromColor).lerp(mood[i % 3], easeInOutQuint(state.moodLerp));
    });
  }
  nebulaSprites.forEach(sp => {
    sp.material.rotation += sp.userData.spin * dt;
    sp.material.opacity = sp.userData.baseO * state.nebula * 2.6;
  });

  /* ambient meteors */
  if (Math.random() < dt * 0.12 && meteors.length < 6 && !(state.portal && state.portal.phase === 'open')) spawnMeteor();

  /* camera flight */
  let flightE = 0;
  if (state.flight) {
    const f = state.flight;
    f.t = Math.min(1, f.t + rawDt / f.dur);
    const e = easeInOutQuint(f.t);
    flightE = e;
    if (f.type === 'entrance') {
      cam.r = lerp(f.fromR, f.toR, easeOutCubic(f.t));
      cam.dR = cam.r;
      cam.target.set(0, 0, 0); cam.dTarget.set(0, 0, 0);
    } else {
      const dest = f.body ? f.body.worldPos : tmpV.set(0, 0, 0);
      cam.target.lerpVectors(f.fromTarget, dest, e);
      cam.dTarget.copy(cam.target);
      cam.r = lerp(f.fromR, f.toR, f.type === 'focus' ? easeOutBack(f.t) : easeInOutQuint(f.t));
      cam.dR = cam.r;
      if (f.type === 'focus' && f.body.cfg.portal && state.portal && state.portal.phase === 'preload' && f.t > (f.body.cfg.quickPortal ? 0.30 : 0.62)) beginReveal();
      if (f.type === 'focus' && !state.panelShown && f.t > 0.55) {
        state.panelShown = true;
        if (!f.body.cfg.portal) openPanel(f.body);
      }
    }
    if (f.t >= 1) {
      if (f.type === 'focus') {
        state.mode = 'focus';
        state.shake = reducedMotion ? 0 : 0.3;
        state.bloomPulse = Math.max(state.bloomPulse, 0.5);
        AudioEngine.chime();
        spawnBurst(f.body.worldPos, f.body.cfg.hue, 60, f.body.cfg.radius * 1.6, 0.3);
      } else {
        state.mode = 'system';
        if (f.type === 'return') { cam.dTarget.set(0, 0, 0); }
      }
      state.flight = null;
    }
  } else if (state.mode === 'focus' && state.focusBody) {
    cam.dTarget.copy(state.focusBody.worldPos);
    if (state.simTime - state.lastInteract > 4) cam.dTheta += dt * 0.05 * state.drift;
  } else {
    cam.dTarget.set(0, 0, 0);
    if (state.simTime - state.lastInteract > 4 && !reducedMotion) {
      cam.dTheta += dt * 0.035 * state.drift;
      cam.dPhi = clamp(cam.dPhi + Math.sin(t * 0.16) * dt * 0.012 * state.drift, 0.5, 1.5);
    }
  }

  /* damped rig */
  if (!state.flight) {
    cam.theta = damp(cam.theta, cam.dTheta, 7, dt);
    cam.phi = damp(cam.phi, cam.dPhi, 7, dt);
    cam.r = damp(cam.r, clampR(cam.dR), 7, dt);
    cam.target.x = damp(cam.target.x, cam.dTarget.x, 11, dt);
    cam.target.y = damp(cam.target.y, cam.dTarget.y, 11, dt);
    cam.target.z = damp(cam.target.z, cam.dTarget.z, 11, dt);
  } else {
    cam.theta = damp(cam.theta, cam.dTheta, 7, dt);
    cam.phi = damp(cam.phi, cam.dPhi, 7, dt);
  }

  const sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
  camera.position.set(
    cam.target.x + cam.r * sp * Math.sin(cam.theta),
    cam.target.y + cam.r * cp,
    cam.target.z + cam.r * sp * Math.cos(cam.theta)
  );
  if (state.shake > 0.001) {
    camera.position.x += rand(-1, 1) * state.shake;
    camera.position.y += rand(-1, 1) * state.shake;
    state.shake *= Math.exp(-dt * 5);
  }
  camera.lookAt(cam.target);

  /* juice */
  state.bloomPulse *= Math.exp(-dt * 2.1);
  bloomPass.strength = state.bloomBase + state.bloomPulse * 0.85;
  const fov = 55 + Math.sin(flightE * Math.PI) * (reducedMotion ? 0 : 9) + state.bloomPulse * 1.5;
  if (Math.abs(fov - camera.fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); fovTan = Math.tan(fov * Math.PI / 360); }

  /* hover raycast */
  hoverTimer += dt;
  if (!state.flight && state.mode !== 'focus' && ndc.x > -1.5 && hoverTimer >= 1 / 30) {
    hoverTimer = 0;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(bodyMeshes, false);
    const body = hits.length ? hits[0].object.userData.body : null;
    if (body !== state.hover) {
      state.hover = body;
      renderer.domElement.classList.toggle('hovering', !!body);
      bodies.forEach(b => b.label.classList.toggle('hot', b === body));
      sunBody.label.classList.toggle('hot', body === sunBody);
      if (body) AudioEngine.blip(body.isSun ? 520 : 660);
    }
  }
  if (state.hover) {
    const b = state.hover;
    reticle.position.copy(b.worldPos);
    const s = b.cfg.radius * (b.isSun ? 1 : state.planetScale) * 3.1 * (1 + Math.sin(t * 4) * 0.05);
    reticle.scale.setScalar(s);
    reticle.material.opacity = damp(reticle.material.opacity, 0.85, 10, dt);
    reticle.material.color.set(b.cfg.hue);
    reticle.material.rotation += dt * 0.8;
  } else {
    reticle.material.opacity = damp(reticle.material.opacity, 0, 10, dt);
  }

  /* effects */
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i];
    b.life += rawDt;
    const k = b.life / b.dur;
    if (k >= 1) { scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); bursts.splice(i, 1); continue; }
    const pos = b.pts.geometry.attributes.position.array;
    const drag = 1 - dt * 1.6;
    for (let j = 0; j < pos.length; j += 3) {
      pos[j] += b.vel[j] * dt; pos[j + 1] += b.vel[j + 1] * dt; pos[j + 2] += b.vel[j + 2] * dt;
      b.vel[j] *= drag; b.vel[j + 1] *= drag; b.vel[j + 2] *= drag;
    }
    b.pts.geometry.attributes.position.needsUpdate = true;
    b.pts.material.opacity = 1 - k;
  }
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i];
    w.life += rawDt;
    const k = w.life / w.dur;
    if (k >= 1) { scene.remove(w.mesh); w.mesh.geometry.dispose(); w.mesh.material.dispose(); waves.splice(i, 1); continue; }
    w.mesh.quaternion.copy(camera.quaternion);
    w.mesh.scale.setScalar(Math.max(0.01, lerp(1, w.maxScale, easeOutCubic(k))));
    w.mesh.material.opacity = (1 - k) * 0.9;
  }
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i];
    m.life += rawDt;
    if (m.life < 0) continue;
    const k = m.life / m.dur;
    if (k >= 1) { scene.remove(m.sp); m.sp.material.dispose(); meteors.splice(i, 1); continue; }
    m.sp.position.addScaledVector(m.dir, m.speed * dt);
    m.sp.material.opacity = Math.sin(k * Math.PI) * 0.9;
    tmpV.copy(m.sp.position).project(camera);
    tmpV2.copy(m.sp.position).addScaledVector(m.dir, 10).project(camera);
    m.sp.material.rotation = Math.atan2(-(tmpV2.y - tmpV.y) * innerHeight, (tmpV2.x - tmpV.x) * innerWidth);
  }

  /* labels */
  if (state.showLabels) {
    const w = innerWidth, h = innerHeight;
    allBodies().forEach(b => {
      tmpV.copy(b.worldPos).project(camera);
      const behind = tmpV.z > 1;
      const x = (tmpV.x * 0.5 + 0.5) * w, y = (-tmpV.y * 0.5 + 0.5) * h;
      const dist = camera.position.distanceTo(b.worldPos);
      const screenR = (b.cfg.radius * (b.isSun ? 1 : state.planetScale)) / (dist * fovTan) * h * 0.5;
      const tr = `translate(-50%,-100%) translate(${x.toFixed(1)}px, ${(y - screenR - 8).toFixed(1)}px)`;
      if (b._lblTr !== tr) { b.label.style.transform = tr; b._lblTr = tr; }
      const dim = state.focusBody && state.focusBody !== b;
      const hidden = behind || (dim && state.panelShown);
      if (b._lblHidden !== hidden) { b.label.classList.toggle('hidden', hidden); b._lblHidden = hidden; }
      const op = behind ? 0 : (dim ? 0.3 : clamp(1.6 - dist / 220, 0.35, 1));
      if (b._lblOp !== op) { b.label.style.opacity = op; b._lblOp = op; }
    });
  }

  /* panel live coordinates */
  coordTimer += dt;
  if (coordTimer > 0.2 && state.focusBody && !state.focusBody.isSun && elPanel.classList.contains('open')) {
    coordTimer = 0;
    const b = state.focusBody;
    const deg = Math.round((b.angle * 180 / Math.PI) % 360 + 360) % 360;
    elPanelCoord.textContent = `R ${b.cfg.orbit.toFixed(1)} · θ ${deg}° · ${(b.cfg.speed * state.timeScale * state.dilation).toFixed(2)} RAD/S`;
  }

  updatePortal(rawDt);

  /* fps */
  frames++; fpsTimer += dt;
  if (fpsTimer >= 0.5) {
    elFps.textContent = Math.round(frames / fpsTimer) + ' FPS';
    elClockEl.textContent = 'T+' + state.simTime.toFixed(1);
    frames = 0; fpsTimer = 0;
  }

  if (!(state.portal && state.portal.phase === 'open')) composer.render();
}

/* ── idle prefetch: warm portal pages a little at a time ── */
function prefetchPortals() {
  const urls = [...new Set(allBodies().map(b => b.cfg.portal).filter(Boolean))];
  const run = i => {
    if (i >= urls.length) return;
    fetch(urls[i], { priority: 'low' }).catch(() => {}).finally(() => {
      const idle = window.requestIdleCallback || (cb => setTimeout(cb, 1500));
      idle(() => run(i + 1));
    });
  };
  const start = window.requestIdleCallback || (cb => setTimeout(cb, 2500));
  start(() => run(0));
}

function onResize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const pr = Math.min(devicePixelRatio, state.quality);
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(pr);
  composer.setSize(innerWidth, innerHeight);
  if (state.portal && state.portal.phase === 'open') dockExitChip();
}

/* ── fallback & boot ── */
function showFallback() {
  $('#loader').classList.add('done');
  const fb = $('#fallback');
  fb.hidden = false;
  $('#fallbackContent').innerHTML = `
    <h2>${SYSTEM.sun.title} — ${SYSTEM.sun.role}</h2>
    ${SYSTEM.sun.bio.map(p => `<p>${p}</p>`).join('')}
    ${SYSTEM.planets.map(p => `<h2>${p.cfg?.section || p.section} · ${p.name}</h2><p>${p.blurb}</p>`).join('')}`;
}

window.__helios = {
  focus: id => focusBody(bodyById(id)),
  back: returnToSystem,
  project: id => {
    const b = bodyById(id);
    if (!b) return null;
    tmpV.copy(b.worldPos).project(camera);
    return { x: (tmpV.x * 0.5 + 0.5) * innerWidth, y: (-tmpV.y * 0.5 + 0.5) * innerHeight, z: tmpV.z };
  },
  pick: (x, y) => {
    ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(bodyMeshes, false);
    return hits.length ? hits[0].object.userData.body.cfg.id : null;
  },
  state: () => ({ mode: state.mode, focus: state.focusBody?.cfg.id || null, flight: !!state.flight, bursts: bursts.length, meteors: meteors.length, portal: state.portal?.phase || null }),
  lab: runLab,
  music: () => ({ tracks: AudioEngine.music.map(a => a ? { src: a.currentSrc, paused: a.paused, time: a.currentTime, volume: a.volume } : null), active: AudioEngine.active, wanted: AudioEngine.musicUrl, pending: !!AudioEngine.musicDelay, started: AudioEngine.started, on: AudioEngine.on })
};

try {
  init().catch(err => { console.error(err); window.__err.push(String(err)); showFallback(); });
} catch (err) {
  console.error(err);
  window.__err.push(String(err));
  showFallback();
}