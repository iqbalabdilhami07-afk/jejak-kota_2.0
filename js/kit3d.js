/* Jejak Kota — perkakas 3D bersama (tekstur prosedural, helper mesh, rambu, lampu) */
import * as THREE from 'three';

// ---------- util ----------
export function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hex = (c) => '#' + c.toString(16).padStart(6, '0');
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function winPath(g, x, y, w, h, arch) {
  g.beginPath();
  if (arch) { g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); } else g.rect(x, y, w, h);
  g.closePath();
}
const texCache = new Map();
export function wallTex(color, cols, rows, lit, arch, size = 256, seed = 1) {
  const key = [color, cols, rows, lit, arch, size, seed].join('|');
  if (texCache.has(key)) return texCache.get(key);
  const S = size, r = rngOf(seed * 7919 + cols * 31 + rows), cw = S / cols, ch = S / rows;
  const ww = cw * (arch ? 0.4 : 0.5), wh = ch * 0.56, wins = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) wins.push({ x: (i + 0.5) * cw - ww / 2, y: (j + 0.5) * ch - wh / 2, on: r() < lit });
  const map = canvasTex(S, S, (g) => {
    g.fillStyle = hex(color); g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(0,0,0,.07)'; for (let j = 1; j < rows; j++) g.fillRect(0, j * ch - 2, S, 3);
    wins.forEach((w) => { winPath(g, w.x - 3, w.y - 3, ww + 6, wh + 6, arch); g.fillStyle = 'rgba(70,55,45,.9)'; g.fill(); winPath(g, w.x, w.y, ww, wh, arch); g.fillStyle = '#2a3350'; g.fill(); });
  });
  const emap = canvasTex(S, S, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    wins.forEach((w) => { if (!w.on) return; winPath(g, w.x, w.y, ww, wh, arch); const gr = g.createLinearGradient(0, w.y, 0, w.y + wh); gr.addColorStop(0, '#ffe3a0'); gr.addColorStop(1, '#ffb24a'); g.fillStyle = gr; g.fill(); });
  });
  const v = { map, emap }; texCache.set(key, v); return v;
}
export function portalTex() {
  const W = 256, H = 384;
  const draw = (emit) => canvasTex(W, H, (g) => {
    g.fillStyle = emit ? '#000' : '#e9dcc0'; g.fillRect(0, 0, W, H);
    const arch = () => { g.beginPath(); g.moveTo(30, H - 10); g.lineTo(30, 130); g.quadraticCurveTo(30, 28, W / 2, 14); g.quadraticCurveTo(W - 30, 28, W - 30, 130); g.lineTo(W - 30, H - 10); g.closePath(); };
    arch(); g.fillStyle = emit ? '#ffc86e' : '#2a2f4a'; g.fill();
    g.save(); arch(); g.clip(); g.strokeStyle = emit ? '#2a1a05' : '#d9a441'; g.lineWidth = 4;
    for (let i = -H; i < W + H; i += 28) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke(); g.beginPath(); g.moveTo(i + H, 0); g.lineTo(i, H); g.stroke(); }
    g.restore(); arch(); g.lineWidth = 10; g.strokeStyle = emit ? '#7a5a1c' : '#c79a3e'; g.stroke();
  });
  return { map: draw(false), emap: draw(true) };
}
export function labelTex(text, bg = '#17503c') {
  return canvasTex(512, 160, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#e8b94a'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 150);
    g.fillStyle = '#fff'; g.font = '800 ' + (text.length > 12 ? 52 : 70) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 84);
  });
}
export const glowTex = (() => canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,225,150,1)'); gr.addColorStop(.35, 'rgba(255,190,90,.45)'); gr.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }))();
export const crackTex = (() => canvasTex(256, 256, (g, w, h) => {
  const r = rngOf(42); g.lineCap = 'round';
  for (let k = 0; k < 6; k++) { let x = r() * w, y = r() * h * .5; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (r() - .5) * 46; y += r() * 30 + 8; g.lineTo(x, y); } g.strokeStyle = 'rgba(14,12,20,.9)'; g.lineWidth = 3.2; g.stroke(); }
}))();
export const tarpTex = (() => canvasTex(64, 64, (g) => { g.fillStyle = '#6a7d8c'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#4c5d6b'; g.lineWidth = 7; for (let i = -64; i < 128; i += 18) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); } }))();

export function lotTex(kind) {
  return canvasTex(256, 256, (g) => {
    if (kind === 'plaza' || kind === 'paved' || kind === 'pesantren') {
      g.fillStyle = '#a9aab2'; g.fillRect(0, 0, 256, 256);
      if (kind === 'plaza') {
        g.fillStyle = '#6aa352'; g.fillRect(14, 14, 228, 228); g.fillStyle = '#a29fab'; g.fillRect(104, 14, 48, 228); g.fillRect(14, 104, 228, 48);
        g.beginPath(); g.arc(128, 128, 98, 0, 7); g.fill(); g.fillStyle = '#6aa352'; g.beginPath(); g.arc(128, 128, 64, 0, 7); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.05)'; g.lineWidth = 2; for (let i = 20; i < 240; i += 16) { g.beginPath(); g.moveTo(104, i); g.lineTo(152, i); g.stroke(); g.beginPath(); g.moveTo(i, 104); g.lineTo(i, 152); g.stroke(); }
      } else if (kind === 'paved') {
        g.fillStyle = '#a9aab2'; g.fillRect(14, 14, 228, 228); g.strokeStyle = 'rgba(0,0,0,.04)'; g.lineWidth = 2;
        for (let i = 14; i < 244; i += 19) { g.beginPath(); g.moveTo(i, 14); g.lineTo(i, 242); g.stroke(); g.beginPath(); g.moveTo(14, i); g.lineTo(242, i); g.stroke(); }
        g.fillStyle = '#6aa352'; g.fillRect(14, 14, 228, 20); g.fillRect(14, 14, 20, 228);
      } else {
        g.fillStyle = '#6aa352'; g.fillRect(14, 14, 228, 228); g.fillStyle = '#cdb88c'; g.fillRect(50, 40, 190, 190);
        g.fillStyle = 'rgba(0,0,0,0)'; for (let i = 0; i < 50; i++) g.fillRect(54 + (i * 53) % 180, 44 + (i * 71) % 180, 12, 6);
      }
      return;
    }
    g.fillStyle = '#a9aab2'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = kind === 'empty' ? '#6aa352' : '#6aa352'; g.fillRect(14, 14, 228, 228);
    if (kind === 'empty') { g.fillStyle = 'rgba(0,0,0,0)'; for (let i = 0; i < 40; i++) g.fillRect(20 + (i * 53) % 210, 20 + (i * 97) % 210, 14, 8); }
    else { g.fillStyle = '#c9bfa4'; g.fillRect(108, 130, 40, 126); g.fillRect(14, 218, 228, 24); g.fillStyle = 'rgba(0,0,0,0)'; for (let i = 0; i < 30; i++) g.fillRect(20 + (i * 71) % 200, 20 + (i * 43) % 100, 10, 6); }
  });
}
export function groundTex() {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = '#272b3b'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#8a8fa2'; g.fillRect(28, 28, 200, 200);
    g.fillStyle = '#5b6176'; g.fillRect(40, 40, 176, 176);
    g.fillStyle = '#d6cfa8';
    for (let i = 0; i < 256; i += 36) { g.fillRect(i + 6, 0, 18, 4); g.fillRect(i + 6, 252, 18, 4); g.fillRect(0, i + 6, 4, 18); g.fillRect(252, i + 6, 4, 18); }
    g.fillStyle = 'rgba(255,255,255,.55)'; // zebra cross
    for (let i = 0; i < 6; i++) { g.fillRect(34 + i * 6, 6, 3, 18); g.fillRect(6, 34 + i * 6, 18, 3); g.fillRect(34 + i * 6, 232, 3, 18); g.fillRect(232, 34 + i * 6, 18, 3); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); t.offset.set(0.5, 0.5); return t;
}

// ---------- materi & mesh helpers ----------
export const sm = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0 }, o));
export const lm = (color, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color }, o));
export function mesh(geo, mat, x, y, z, parent, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx;
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; parent.add(m); return m;
}
export const B = (w, h, d, mat, x, y, z, p, o) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, p, o);
export const C = (r1, r2, h, seg, mat, x, y, z, p, o) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y + h / 2, z, p, o);
export function gable(w, h, d, mat, x, y, z, p, o) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2);
  return mesh(geo, mat, x, y, z, p, o);
}

// ---------- registri efek hero (kondisi) ----------
export function makeCtx(g) {
  const reg = { glow: [], tint: [], lights: [], bulbs: [], sprites: [] };
  const T = (m) => { reg.tint.push({ m, base: m.color.clone() }); return m; };
  const W = (m, base = 1, kind = 'win') => { reg.glow.push({ m, base, kind }); return m; };
  return { g, reg, T, W };
}
export function wallBox(ctx, w, h, d, x, y, z, color, cols, rows, o = {}) {
  const { map, emap } = wallTex(color, cols, rows, o.lit ?? 0.85, o.arch ?? true, 256, o.seed || 1);
  const side = ctx.T(ctx.W(lm(0xffffff, { map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 0 }), o.glow ?? 1.15));
  const roof = ctx.T(lm(o.roof ?? 0xcfc8b8));
  const m = mesh(new THREE.BoxGeometry(w, h, d), [side, side, roof, roof, side, side], x, y + h / 2, z, ctx.g);
  return m;
}
export function tree(p, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  C(0.16 * s, 0.22 * s, 1.3 * s, 6, lm(0x6a4a30), 0, 0, 0, g);
  const f = new THREE.MeshLambertMaterial({ color: 0x3f8a4a, flatShading: true });
  mesh(new THREE.IcosahedronGeometry(1.1 * s, 0), f, 0, 2.0 * s, 0, g);
  mesh(new THREE.IcosahedronGeometry(0.8 * s, 0), lm(0x4da259, { flatShading: true }), 0.15 * s, 2.9 * s, 0.1 * s, g);
}
export function lamp(ctx, x, z, h = 2.8) {
  const pm = lm(0x2c3040);
  C(0.07, 0.09, h, 6, pm, x, 0, z, ctx.g);
  const bm = new THREE.MeshBasicMaterial({ color: 0x70758a }); ctx.reg.bulbs.push(bm);
  mesh(new THREE.SphereGeometry(0.2, 10, 8), bm, x, h + 0.1, z, ctx.g, { cast: false });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  sp.scale.set(3.2, 3.2, 1); sp.position.set(x, h + 0.1, z); ctx.g.add(sp); ctx.reg.sprites.push(sp);
}
export function signBoard(ctx, text, x, z, ry, w = 2.9) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; ctx.g.add(g);
  const tx = labelTex(text), mat = ctx.W(new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6 }), 0.35, 'lamp');
  const h = w * 0.31;
  B(0.12, 1.2, 0.12, lm(0x4a3a2c), -w / 2 + 0.2, 0, 0, g); B(0.12, 1.2, 0.12, lm(0x4a3a2c), w / 2 - 0.2, 0, 0, g);
  mesh(new THREE.PlaneGeometry(w, h), mat, 0, 1.2 + h / 2 - 0.1, 0.08, g);
  mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.1), lm(0x3b2f26), 0, 1.2 + h / 2 - 0.1, 0.01, g);
}
export function lotGround(g, kind) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshLambertMaterial({ map: lotTex(kind) }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.065; m.receiveShadow = true; g.add(m); return m;
}
export function addDecay(ctx, spec) {
  const g = ctx.g, fx = { cracks: new THREE.Group(), weeds: new THREE.Group(), moss: new THREE.Group(), tarp: new THREE.Group() };
  const cm = new THREE.MeshLambertMaterial({ map: crackTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  spec.walls.forEach((w) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), cm); p.position.set(w.x, w.y, w.z); p.rotation.y = w.ry; fx.cracks.add(p); });
  const r = rngOf(7), mm = new THREE.MeshLambertMaterial({ color: 0x4a7a38, flatShading: true }), wm = new THREE.MeshLambertMaterial({ color: 0x6fae4b });
  spec.base.forEach(([x, z, n]) => {
    for (let i = 0; i < n; i++) {
      const bx = x + (r() - .5) * 1.6, bz = z + (r() - .5) * 1.6;
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), mm); b.scale.set(0.5 + r() * 0.6, 0.18, 0.5 + r() * 0.6); b.position.set(bx, 0.12, bz); fx.moss.add(b);
      const w = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5 + r() * 0.3, 4), wm); w.position.set(bx + .3, 0.3, bz + .2); fx.weeds.add(w);
    }
  });
  spec.roof.forEach(([x, y, z]) => { for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), mm); b.scale.set(0.7 + r() * .5, 0.15, 0.7 + r() * .5); b.position.set(x + (r() - .5) * 2, y, z + (r() - .5) * 2); fx.moss.add(b); } });
  if (spec.tarp) { const [x, y, z, tw, td] = spec.tarp; const t = new THREE.Mesh(new THREE.PlaneGeometry(tw, td), new THREE.MeshLambertMaterial({ map: tarpTex, side: THREE.DoubleSide })); t.position.set(x, y, z); t.rotation.set(-Math.PI / 2 + 0.28, 0.5, 0); t.castShadow = true; fx.tarp.add(t); }
  Object.values(fx).forEach((o) => { o.visible = false; g.add(o); }); g.userData.fx = fx;
}
export function hullLight(ctx, x, y, z, base = 70) {
  const l = new THREE.PointLight(0xffc878, 0, 20, 2); l.position.set(x, y, z); ctx.g.add(l); ctx.reg.lights.push({ l, base });
}

