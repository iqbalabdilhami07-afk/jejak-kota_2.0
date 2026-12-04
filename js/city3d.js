/* Jejak Kota — engine kota isometrik 3D (Three.js, prosedural, tanpa aset eksternal).
   API: City3D.init(el,{onTap,onFrame}) · sync(list) · setPhase · setRain · fit(n) · zoomBy(f) · project(id) · pulse(id) · snapshot(id) */
import * as THREE from 'three';

const P = 16;                                   // jarak antar blok (blok 12 + jalan 4)
const RING = 4;                                 // radius kota latar (dalam sel)
const LOT_MIN = -1, LOT_MAX = 2;  // blok 4x4 di pusat kota = lahan/landmark
const inLot = (cx, cz) => cx >= LOT_MIN && cx <= LOT_MAX && cz >= LOT_MIN && cz <= LOT_MAX;  // lahan untuk 3 kebiasaan: tersusun vertikal agar pas di layar portrait
const VIEW = 44;                                // tinggi pandang dunia pada zoom 1
const EL = 36 * Math.PI / 180;                  // elevasi kamera
const SINEL = Math.sin(EL), COSEL = Math.cos(EL);
const R = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);   // kanan layar di tanah
const U = new THREE.Vector3(-Math.SQRT1_2, 0, -Math.SQRT1_2);  // atas layar (menjauh) di tanah

const PH = {
  malam:  { bg: 0x0e1230, hemi: [0x7a8ae0, 0x1a1e3c, 0.95], sun: [0x9fb2ff, 0.5, [-34, 60, -22]], win: 1.0,  lamp: 1.0 },
  subuh:  { bg: 0x4a4474, hemi: [0xffbfa6, 0x2b2a55, 1.05], sun: [0xffa57a, 0.85, [-48, 26, -12]], win: 0.65, lamp: 0.75 },
  siang:  { bg: 0x8ec5ee, hemi: [0xffffff, 0x70809a, 1.3],  sun: [0xfff1d2, 1.5, [-30, 70, -14]],  win: 0.08, lamp: 0.0 },
  petang: { bg: 0xd98a5c, hemi: [0xffd4a4, 0x4a3550, 1.1],  sun: [0xff9852, 1.15, [46, 28, -30]],  win: 0.55, lamp: 0.6 },
};

import * as K from './kit3d.js';
import { buildLandmark, buildGym as buildGymHero, buildMakan as buildMakanHero, buildHotel, buildBank, buildCharity, buildPool } from './landmarks3d.js';
const { rngOf, canvasTex, wallTex, portalTex, labelTex, glowTex, crackTex, tarpTex, lotTex, groundTex, sm, lm, mesh, B, C, gable, makeCtx, wallBox, tree, lamp, signBoard, lotGround, addDecay, hullLight } = K;

// ---------- MASJID (ibadah) L1-3 ----------
function minaret(ctx, x, z, H) {
  const cream = ctx.T(sm(0xe6d6b8)), g = ctx.g;
  B(1.4, H * 0.3, 1.4, cream, x, 0, z, g);
  C(0.5, 0.58, H * 0.42, 14, cream, x, H * 0.3, z, g);
  C(0.85, 0.85, 0.16, 14, ctx.T(sm(0xbfa57e)), x, H * 0.72, z, g);
  C(0.42, 0.42, 0.95, 14, ctx.W(sm(0xffe2a8, { emissive: 0xffc070, emissiveIntensity: 0 }), 1.5), x, H * 0.72 + 0.16, z, g);
  const d = mesh(new THREE.SphereGeometry(0.55, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), ctx.T(sm(0x2f8f5b, { roughness: 0.45 })), x, H * 0.72 + 1.11, z, g); d.scale.y = 1.25;
  C(0.04, 0.04, 0.8, 6, sm(0xe8b94a, { metalness: 0.8, roughness: 0.3 }), x, H * 0.72 + 1.7, z, g);
  return H * 0.72 + 2.5;
}
function dome(ctx, x, y, z, R0, drumH, withRing = true) {
  const g = ctx.g, { map, emap } = wallTex(0xe6d6b8, 8, 1, 0.9, true, 256, 3);
  const side = ctx.T(ctx.W(lm(0xffffff, { map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 0 }), 1.2));
  const top = ctx.T(lm(0xbfa57e));
  mesh(new THREE.CylinderGeometry(R0, R0, drumH, 16), [side, top, top], x, y + drumH / 2, z, g);
  const d = mesh(new THREE.SphereGeometry(R0 * 1.02, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), ctx.T(sm(0x2f8f5b, { roughness: 0.42, metalness: 0.12 })), x, y + drumH, z, g); d.scale.y = 1.15;
  const top2 = y + drumH + R0 * 1.15;
  C(0.07, 0.07, 0.9, 8, sm(0xe8b94a, { metalness: 0.8, roughness: 0.3 }), x, top2 - 0.1, z, g);
  mesh(new THREE.SphereGeometry(0.17, 10, 8), sm(0xe8b94a, { metalness: 0.8, roughness: 0.3 }), x, top2 + 0.2, z, g);
  const cr = mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 24, Math.PI * 1.5), sm(0xe8b94a, { metalness: 0.8, roughness: 0.3 }), x, top2 + 0.95, z, g, { cast: false }); cr.rotation.set(0, Math.PI / 4, Math.PI * 0.62);
  return top2 + 1.3;
}
function fence(ctx, half, gap, h = 0.55) {
  const wall = ctx.T(lm(0xd9c9a8)), g = ctx.g, len = half * 2;
  B(len, h, 0.22, wall, 0, 0, -half, g); B(0.22, h, len, wall, -half, 0, 0, g); B(0.22, h, len, wall, half, 0, 0, g);
  const seg = (len - gap) / 2; B(seg, h, 0.22, wall, -(gap / 2 + seg / 2), 0, half, g); B(seg, h, 0.22, wall, gap / 2 + seg / 2, 0, half, g);
  const lm2 = ctx.W(sm(0xffe0a0, { emissive: 0xffc070, emissiveIntensity: 0 }), 1.6, 'lamp');
  [[-half, -half], [half, -half], [-half, half], [half, half], [-gap / 2, half], [gap / 2, half], [0, -half], [-half, 0], [half, 0]].forEach(([x, z]) => { B(0.36, h + 0.3, 0.36, wall, x, 0, z, g); B(0.26, 0.26, 0.26, lm2, x, h + 0.3, z, g, { cast: false }); });
}
function buildMosque(g, L) {
  const ctx = makeCtx(g), { reg, T, W } = ctx;
  lotGround(g, 'built');
  const D = [null, { w: 6.4, h: 3.4, d: 6.4, c: 3, r: 1 }, { w: 8, h: 5.2, d: 8, c: 4, r: 2 }, { w: 8.4, h: 6.4, d: 8, c: 5, r: 2 }][L];
  const z0 = L === 3 ? -1.5 : L === 2 ? -0.3 : 0, fz = z0 + D.d / 2;
  wallBox(ctx, D.w, D.h, D.d, 0, 0, z0, 0xe6d6b8, D.c, D.r, { lit: 0.9 });
  B(D.w + 0.5, 0.3, D.d + 0.5, T(lm(0xbfa57e)), 0, D.h, z0, g);
  if (L >= 2) { B(D.w + 0.2, 0.18, D.d + 0.2, T(lm(0xbfa57e)), 0, D.h * 0.5, z0, g); }
  // portal depan
  const pw = [0, 2, 2.6, 3.6][L], ph = [0, 2.3, 3.4, 4.8][L];
  if (L === 3) {
    const pt = portalTex(), pm = T(W(lm(0xffffff, { map: pt.map, emissiveMap: pt.emap, emissive: 0xffffff, emissiveIntensity: 0 }), 1.3));
    B(pw + 1.4, ph + 1.2, 1.1, T(lm(0xe9dcc0)), 0, 0, fz + 0.5, g);
    mesh(new THREE.PlaneGeometry(pw + 1.0, (pw + 1.0) * 1.5), pm, 0, (pw + 1.0) * 0.75 + 0.1, fz + 1.07, g);
  } else {
    B(pw + 0.9, ph + 0.7, 0.7, T(lm(0xbfa57e)), 0, 0, fz + 0.3, g);
    B(pw * 0.62, ph * 0.84, 0.12, T(W(lm(0x6b4a32, { emissive: 0xffc070, emissiveIntensity: 0 }), 0.9)), 0, 0, fz + 0.69, g);
    const aw = B(pw + 0.6, 0.14, 1.3, T(lm(0x7a1f2a)), 0, ph * 0.9, fz + 1.05, g); aw.rotation.x = 0.28;
  }
  B(pw + 1.4, 0.2, 1.0, T(lm(0xcfc3a6)), 0, 0, fz + 1.1, g); B(pw + 1.9, 0.12, 1.5, T(lm(0xcfc3a6)), 0, 0, fz + 1.3, g);
  // kubah
  const drumR = [0, 1.5, 2.1, 2.9][L], drumH = [0, 0.8, 1.0, 1.5][L];
  let top = dome(ctx, 0, D.h + 0.3, z0, drumR, drumH);
  if (L === 3) [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(([dx, dz]) => dome(ctx, dx, D.h + 0.3, z0 + dz, 1.0, 0.6));
  if (L >= 2) top = Math.max(top, minaret(ctx, D.w / 2 + 0.2, z0 - D.d / 2 + 0.2, L === 2 ? 9.5 : 12.5));
  if (L === 3) top = Math.max(top, minaret(ctx, -D.w / 2 - 0.2, z0 + D.d / 2 - 0.4, 12.5));
  // taman
  if (L >= 2) fence(ctx, 5.8, L === 2 ? 3.2 : 4);
  if (L === 3) {
    C(1.25, 1.35, 0.45, 28, T(lm(0xd9c9a8)), 0, 0, 4.6, g);
    C(1.05, 1.05, 0.06, 28, W(sm(0x4aa3c8, { emissive: 0x3aa0d0, emissiveIntensity: 0, roughness: 0.2 }), 0.5, 'lamp'), 0, 0.42, 4.6, g, { cast: false });
    const jet = mesh(new THREE.ConeGeometry(0.12, 1.3, 8), new THREE.MeshLambertMaterial({ color: 0xbfe6f5, transparent: true, opacity: 0.75 }), 0, 1.05, 4.6, g, { cast: false });
    jet.userData.jet = true;
  }
  [[-1.2, 5.2], [1.2, 5.2]].forEach(([x, z]) => L === 1 && lamp(ctx, x * 1.6, z, 2.6));
  if (L === 1) { tree(g, 4.6, -4.2, 1.1); tree(g, -4.6, 4.6, 0.9); }
  else if (L === 2) { tree(g, -4.8, -4.8, 1); tree(g, 4.9, 4.6, 0.9); lamp(ctx, 3.6, 5.1); lamp(ctx, -3.6, 5.1); }
  else { tree(g, -5.0, -5.0, 1.1); tree(g, 5.0, -5.4, 1.2); lamp(ctx, 2.4, 5.2); lamp(ctx, -2.4, 5.2); lamp(ctx, 5.2, 2.0); lamp(ctx, -5.2, 0.5); }
  signBoard(ctx, L === 3 ? 'MASJID RAYA' : 'MASJID', L === 1 ? 3.6 : -3.9, L === 1 ? 4.6 : 6.4, 0.55);
  hullLight(ctx, 0, 3, fz + 2.2, L === 3 ? 110 : 70);
  addDecay(ctx, {
    walls: [{ x: 0, y: D.h / 2, z: fz + 0.03, ry: 0, w: D.w * 0.9, h: D.h * 0.9 }, { x: D.w / 2 + 0.03, y: D.h / 2, z: z0, ry: Math.PI / 2, w: D.d * 0.9, h: D.h * 0.9 }],
    base: [[-D.w / 2, fz], [D.w / 2, fz, 3], [D.w / 2, z0 - D.d / 4, 3], [-D.w / 3, fz + 0.6, 2]].map((a) => [a[0], a[1], a[2] || 2]),
    roof: [[D.w / 2 - 0.8, D.h + 0.35, z0 + 1], [-D.w / 2 + 1, D.h + 0.35, z0 - 1]],
    tarp: [D.w / 2 - 1.5, D.h + 0.55, fz - 1.5, 2.8, 2.4],
  });
  g.userData.topY = top; g.userData.reg = reg; g.userData.hx = D.w / 2 + 2;
}

// ---------- PERPUSTAKAAN (belajar) L1-3 ----------
function portico(ctx, w, colH, depth, nCols, z, pedH) {
  const g = ctx.g, T = ctx.T, white = T(lm(0xf1ece0)), step = T(lm(0xcfc9bb));
  B(w + 1.2, 0.2, depth + 1.2, step, 0, 0, z, g); B(w + 0.6, 0.18, depth + 0.6, step, 0, 0.2, z, g);
  for (let i = 0; i < nCols; i++) C(0.26, 0.3, colH, 12, white, -w / 2 + 0.3 + (w - 0.6) * i / (nCols - 1), 0.38, z + depth / 2 - 0.5, g);
  B(w + 0.3, 0.4, depth, white, 0, colH + 0.38, z, g);
  gable(w + 0.5, pedH, depth, T(lm(0xe7e0d0)), 0, colH + 0.78, z, g);
}
function clockFace(ctx, x, y, z, ry, r = 0.7) {
  const tx = canvasTex(128, 128, (g) => { g.fillStyle = '#f6efd8'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#3a2f26'; g.lineWidth = 8; g.stroke(); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 26); g.moveTo(64, 64); g.lineTo(92, 74); g.stroke(); });
  mesh(new THREE.CircleGeometry(r, 24), ctx.W(new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0 }), 0.5, 'lamp'), x, y, z, ctx.g, { ry, cast: false });
}
function buildLibrary(g, L) {
  const ctx = makeCtx(g), { T, W } = ctx;
  lotGround(g, 'built');
  const roofC = [0, 0x9c4a3c, 0x7a4638, 0x3f5f78][L], wall = [0, 0xdcd0bb, 0xcdb99c, 0xe3dac8][L];
  const D = [null, { w: 5.6, h: 3.1, d: 5, c: 2, r: 1 }, { w: 7.2, h: 5, d: 6, c: 4, r: 2 }, { w: 8, h: 5.8, d: 6.8, c: 5, r: 2 }][L];
  const z0 = L === 3 ? -0.8 : -0.2, fz = z0 + D.d / 2; let top;
  wallBox(ctx, D.w, D.h, D.d, 0, 0, z0, wall, D.c, D.r, { arch: false, lit: 0.85, roof: 0xb9b2a2, seed: 5 });
  if (L === 1) {
    const rf = mesh(new THREE.ConeGeometry(1, 2.3, 4), T(lm(roofC)), 0, D.h + 1.15, z0, g); rf.rotation.y = Math.PI / 4; rf.scale.set(D.w * 0.76, 1, D.d * 0.8);
    B(0.6, 1.6, 0.6, T(lm(0x8a4a3a)), 1.4, D.h + 0.3, z0 - 0.8, g);
    B(1.2, 2.1, 0.16, T(W(lm(0x6b4a32, { emissive: 0xffc070, emissiveIntensity: 0 }), 0.9)), 0, 0, fz + 0.07, g);
    B(1.9, 0.14, 1.1, T(lm(0x7a4638)), 0, 2.4, fz + 0.5, g).rotation.x = 0.2;
    B(2.2, 0.18, 1.0, T(lm(0xcfc9bb)), 0, 0, fz + 0.6, g);
    [0x4a7ac0, 0xc04a4a, 0xe0b040].forEach((c, i) => B(0.7 - i * 0.08, 0.16, 0.5, lm(c), 2.4 + i * 0.05, i * 0.16, fz + 0.9, g));
    for (let i = -4; i <= 4; i++) B(0.14, 0.7, 0.1, T(lm(0xf1ece0)), i * 0.6, 0, fz + 2.3, g);
    tree(g, -3.9, -3.2, 1); tree(g, 4.1, 3.6, 0.8); lamp(ctx, -2.4, fz + 1.5, 2.4);
    signBoard(ctx, 'BELAJAR', 3.7, fz + 1.7, 0.55, 2.4); top = D.h + 3.4;
  } else if (L === 2) {
    gable(D.w + 0.6, 2.4, D.d + 0.4, T(lm(roofC)), 0, D.h, z0, g);
    portico(ctx, 4.6, 3.4, 1.8, 4, fz + 0.4, 1.1);
    clockFace(ctx, 0, D.h + 1.0, fz + 0.26, 0, 0.6);
    B(1.3, 2.2, 0.14, T(W(lm(0x6b4a32, { emissive: 0xffc070, emissiveIntensity: 0 }), 0.9)), 0, 0.38, fz + 0.1, g);
    tree(g, -4.6, -3.8, 1.1); tree(g, 4.7, -3.6, 1); tree(g, -4.4, 4.8, 0.9); lamp(ctx, 3.4, 5.0); lamp(ctx, -3.4, 5.0);
    signBoard(ctx, 'PERPUSTAKAAN', -3.9, 6.3, 0.55, 3.1); top = D.h + 3.6;
  } else {
    B(D.w + 0.4, 0.3, D.d + 0.4, T(lm(0xcfc9bb)), 0, D.h, z0, g);
    portico(ctx, 6, 4.2, 2.2, 6, fz + 0.5, 1.5);
    const gd = mesh(new THREE.SphereGeometry(2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), W(sm(0x8fd0e0, { transparent: true, opacity: 0.8, emissive: 0x6fc0d8, emissiveIntensity: 0, roughness: 0.15, metalness: 0.3 }), 0.8, 'win'), 0, D.h + 0.3, z0, g); gd.scale.y = 0.9;
    C(2.1, 2.1, 0.35, 28, T(lm(0xf1ece0)), 0, D.h + 0.3, z0, g);
    const tx = 3.0, tz = z0 - 2.4;
    wallBox(ctx, 2.2, 9.6, 2.2, tx, 0, tz, 0xb9684f, 2, 5, { arch: false, lit: 0.8, roof: 0x8a4a3a, seed: 9 });
    const tr = mesh(new THREE.ConeGeometry(1, 2.4, 4), T(lm(roofC)), tx, 9.6 + 1.2, tz, g); tr.rotation.y = Math.PI / 4; tr.scale.set(1.75, 1, 1.75);
    clockFace(ctx, tx, 8.6, tz + 1.12, 0, 0.7); clockFace(ctx, tx + 1.12, 8.6, tz, Math.PI / 2, 0.7);
    tree(g, -5.0, -4.8, 1.2); tree(g, 5.2, 4.8, 1); tree(g, -5.2, 4.5, 0.9); lamp(ctx, 3.4, 5.2); lamp(ctx, -3.4, 5.2); lamp(ctx, 5.2, 0.5); lamp(ctx, -5.2, -1);
    signBoard(ctx, 'PERPUSTAKAAN RAYA', -3.9, 6.4, 0.55, 3.4); top = 12.2;
  }
  hullLight(ctx, 0, 3, fz + 2.2, L === 3 ? 100 : 60);
  addDecay(ctx, {
    walls: [{ x: 0, y: D.h / 2, z: fz + 0.03, ry: 0, w: D.w * 0.9, h: D.h * 0.9 }, { x: D.w / 2 + 0.03, y: D.h / 2, z: z0, ry: Math.PI / 2, w: D.d * 0.9, h: D.h * 0.9 }],
    base: [[-D.w / 2, fz, 2], [D.w / 2, fz, 3], [D.w / 2, z0 - D.d / 4, 3], [-D.w / 3, fz + 0.6, 2]],
    roof: [[D.w / 2 - 0.8, D.h + 0.4, z0 + 1], [-D.w / 2 + 1, D.h + 0.4, z0 - 1]],
    tarp: [D.w / 2 - 1.4, D.h + (L === 1 ? 1.2 : 0.7), fz - 1.4, 2.6, 2.2],
  });
  g.userData.topY = top; g.userData.reg = reg_(ctx); g.userData.hx = D.w / 2 + 2;
}
const reg_ = (c) => c.reg;

const BUILDERS = { ibadah: buildMosque, belajar: buildLibrary, olahraga: buildGymHero, makansehat: buildMakanHero, tidur: buildHotel, tabung: buildBank, sedekah: buildCharity, renang: buildPool };

// ---------- kondisi & fase ----------
let curPhase = 'malam';
const GREY = new THREE.Color(0x6e6a64);
function applyCondition(g) {
  const u = g.userData, st = u.stage || 0, pk = PH[curPhase], K = [1, 0.55, 0.22, 0][st], boost = 1 + (u.boost || 0) * 1.4;
  u.reg.glow.forEach(({ m, base, kind }) => { m.emissiveIntensity = base * K * boost * (kind === 'win' ? pk.win : kind === 'lamp' ? pk.lamp : 1); });
  u.reg.tint.forEach(({ m, base }) => { m.color.copy(base).lerp(GREY, [0, 0.1, 0.28, 0.45][st]).multiplyScalar([1, 0.95, 0.8, 0.64][st]); });
  u.reg.bulbs.forEach((m) => m.color.setHex(0x70758a).lerp(new THREE.Color(0xffd890), Math.min(1, pk.lamp * K * boost)));
  u.reg.sprites.forEach((s) => { s.material.opacity = Math.min(1, pk.lamp * K * boost * 0.9); s.visible = s.material.opacity > 0.02; });
  u.reg.lights.forEach(({ l, base }) => { l.intensity = base * (pk.lamp * 0.9 + pk.win * 0.4) * K * boost; });
  const fx = u.fx; if (fx) { fx.cracks.visible = fx.weeds.visible = st >= 2; fx.moss.visible = fx.tarp.visible = st >= 3; }
}

// ---------- scene ----------
let renderer, scene, camera, hemi, sun, container, rain, groundMesh;
let tapAt = 0, tx = 8, tz = 8, zoom = 1, W = 1, H = 1, onTap = null, onFrame = null, inited = false, rainOn = false;
const heroes = new Map(), lots = new Map(), lms = new Map(), pickables = [], bgWin = [], bgBulbMats = [], cars = [], pulses = [];
let lampPoints = null, lampOn = 0;

function init(el, cb = {}) {
  container = el; onTap = cb.onTap; onFrame = cb.onFrame;
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  setQuality(localStorage.getItem('jk.quality') || 'hd', true); if (0) { const dpr = window.devicePixelRatio || 1, coarse = matchMedia('(pointer:coarse)').matches; renderer.setPixelRatio(CITY_CFG.pixelRatio || Math.min(coarse ? 2 : 3, Math.max(dpr, 2))); }  // HD: supersampling (bisa diubah di CITY_CFG.pixelRatio)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  el.appendChild(renderer.domElement); renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0e1230, 215, 340);
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 700);
  hemi = new THREE.HemisphereLight(0xffffff, 0x333355, 1); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 260 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  sun.target.position.set(8, 0, 8); scene.add(sun, sun.target);
  groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(640, 640), new THREE.MeshLambertMaterial({ map: groundTex() }));
  groundMesh.rotation.x = -Math.PI / 2; groundMesh.receiveShadow = true; scene.add(groundMesh);
  groundMesh.visible = false; lampPoints = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex, size: 46, sizeAttenuation: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); buildCars(); setGrowth(0, cSeed); buildRain(); setPhase('malam');
  gestures(); resize(); new ResizeObserver(resize).observe(el); loop(0);
}
function emptyDeco(g, text) {
  const ctx = makeCtx(g), fm = lm(0xb89a6a);
  [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(([x, z]) => B(0.3, 1.2, 0.3, fm, x, 0, z, g));
  B(10, 0.14, 0.14, fm, 0, 0.9, -5, g); B(10, 0.14, 0.14, fm, 0, 0.9, 5, g); B(0.14, 0.14, 10, fm, -5, 0.9, 0, g); B(0.14, 0.14, 10, fm, 5, 0.9, 0, g);
  tree(g, -2.5, -2, 1); tree(g, 2.6, 1.5, 0.8);
  signBoard(ctx, text, 0, 4.2, 0.4, 2.8);
}

// ================= KOTA YANG TUMBUH DARI KONSISTENSI =================
// Semua angka yang bisa kamu atur ada di CITY_CFG (juga lewat window.City3D.CFG sebelum init).
const CITY_CFG = {
  // ---- pertumbuhan: R = 1 + jumlah ambang tercapai → 3x3 (hari 1-6), 5x5 (7), 7x7 (14), 9x9 (30), 11x11 (60+) ----
  lotsDay: 7, ringDays: [7, 14, 30, 60, 100, 150, 220, 300], riverFrom: 4, diagFrom: 2, diagonal: false,   // jalan diagonal dimatikan (ubah ke true untuk menyalakan)   // sungai muncul di radius ke-4 (hari 30), diagonal di radius ke-2
  // ---- tata letak (satuan dunia; blok inti landmark tetap 12 + jalan 4) ----
  blockW: [10.4, 15.2], roadW: [2.7, 3.7], edgeRoadW: 2.6, avenueW: 5.8,
  mergeX: 0.28, mergeZ: 0.22,                                         // peluang blok digabung 2x1 / 1x2 (jalan penyekat dihapus → jalan buntu)
  weights: { park: 0.2, house: 0.42, field: 0.1, market: 0.1, comp: 0.18 },   // isi blok biasa
  bizWeights: { tower: 0.55, mid: 0.25, park: 0.2 },                  // isi blok di distrik bisnis
  civWeights: { park: 0.55, house: 0.45 },                            // blok di sekitar pusat: taman & rumah rendah
  bizRadius: 26, maxBuildingHeight: 17, scale: 1.5, density: 0.92,
  pixelRatio: 0,                                                       // 0 = otomatis HD (min(3, max(dpr,2)); layar sentuh maks 2)
  fillerLit: 0.2, winDim: 0.9,                                        // kecerahan jendela malam
  cars: [0, 3, 5, 7, 9, 12, 14, 16, 18, 20], people: [0, 3, 5, 7, 9, 12, 14, 16, 18, 20],
  palette: [0xd9c7a8, 0xc9d3dc, 0xe2b7a0, 0xb8c4a8, 0xe8dcc6, 0xa9b7cf, 0xd6a9a0], roofs: [0x9c4a3f, 0x6e4b3a, 0x4f5f7a, 0x8a3b3b, 0x3f6b5f],
};
const ringOf = (cx, cz) => Math.max(Math.abs(cx - 0.5), Math.abs(cz - 0.5)) - 0.5;
const ringFor = (days) => 1 + CITY_CFG.ringDays.filter((d) => days >= d).length;
const isLotCell = (cx, cz, lotsOn) => inLot(cx, cz) && (ringOf(cx, cz) < 1 || lotsOn);
let cDays30 = false, cDays100 = false, cSeed = 2026, cR = -1, cLots = null, ringG = [], preG = null, baseG = null, lockG = null, cityExt = [-8, 24];
const grow = [], people = [], wmats = new Map(), cityRoot = new THREE.Group();
let roadT = null, waterT = null;
const fmat = (c) => { const k = 'm' + c; if (!wmats.has(k)) wmats.set(k, new THREE.MeshLambertMaterial({ color: c })); return wmats.get(k); };

// ---------- batching: semua kotak/atap per cincin digabung jadi 2 mesh (dinding berjendela + polos) ----------
const NB = 20, CI0 = NB / 2 - 2, MAXR = NB / 2 - 1, LO = (R) => NB / 2 - 1 - R, HI = (R) => NB / 2 + 1 + R, ASPH = 0x383b45, UBOX = new THREE.BoxGeometry(1, 1, 1), UCONE = new THREE.ConeGeometry(1, 1, 4), UCYL = new THREE.CylinderGeometry(1, 1, 1, 20);
const TREE_T = new THREE.CylinderGeometry(0.16, 0.22, 1.3, 6), TREE_C = new THREE.IcosahedronGeometry(1.1, 1), TREE_M = new THREE.MeshLambertMaterial({ flatShading: true });
[UBOX, UCONE, UCYL, TREE_T, TREE_C].forEach((g) => { g.userData.keep = true; });
let WALLM = null, PLAINM = null;
const plainMat = () => PLAINM || (PLAINM = new THREE.MeshLambertMaterial({ vertexColors: true }));
const wallMat = () => WALLM || (WALLM = (() => { // 1 material jendela bertekstur + emissive map (menyala malam, redup subuh, mati siang)
  const win = [[6, 9], [38, 9], [6, 38], [38, 38]];
  const map = canvasTex(64, 64, (g) => { g.fillStyle = '#e9e5dc'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5d6b82'; win.forEach(([x, y]) => g.fillRect(x, y, 20, 17)); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 31, 64, 2); });
  const em = canvasTex(64, 64, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffd98a'; [win[0], win[1], win[3]].forEach(([x, y]) => g.fillRect(x, y, 20, 17)); });
  [map, em].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; });
  const m = new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true }); bgWin.push(m); return m; })());
class Bat {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.o = 0; }
  add(geo, m, col, uvf) {
    const pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv, ix = geo.index, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), c = new THREE.Color(col);
    for (let k = 0; k < pa.count; k++) { v.fromBufferAttribute(pa, k).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(na, k).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); const uv = uvf ? uvf(k, ua.getX(k), ua.getY(k)) : [0.03, 0.03]; this.u.push(uv[0], uv[1]); this.c.push(c.r, c.g, c.b); }
    for (let k = 0; k < ix.count; k++) this.i.push(ix.getX(k) + this.o); this.o += pa.count;
  }
  mesh(mat) {
    if (!this.o) return null; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; return m;
  }
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0);
const mtx = (x, y, z, sx, sy, sz, ry = 0) => _m4.compose(_v.set(x, y, z), _q.setFromAxisAngle(_Y, ry), _s.set(sx, sy, sz));
function newCtx() {
  const c = { W: new Bat(), Pl: new Bat(), trees: [], lamps: [], picks: [], signs: [] };
  c.plain = (x, y, z, w, h, d, col, ry = 0) => c.Pl.add(UBOX, mtx(x, y + h / 2, z, w, h, d, ry), col);      // y = alas kotak
  c.cyl = (x, y, z, r, h, col) => c.Pl.add(UCYL, mtx(x, y + h / 2, z, r, h, r), col);
  c.roof = (x, y, z, r, h, col, ry = Math.PI / 4) => c.Pl.add(UCONE, mtx(x, y + h / 2, z, r, h, r, ry), col);
  c.wall = (x, z, w, d, h, col, y0 = 0, ry = 0) => { const cw = Math.max(1, Math.round(w / 3)), cd = Math.max(1, Math.round(d / 3)), rw = Math.max(1, Math.round(h / 2.6)); c.W.add(UBOX, mtx(x, y0 + h / 2, z, w, h, d, ry), col, (k, u, v) => { const f = (k / 4) | 0; return f < 2 ? [u * cd, v * rw] : f < 4 ? [0.03, 0.03] : [u * cw, v * rw]; }); };
  c.tree = (x, z, s) => c.trees.push([x, z, s]); c.lamp = (x, z) => c.lamps.push([x, z]);
  return c;
}
function flush(c, g) { c.signs.forEach(([x, z, t]) => { const sp = signSprite(t); sp.position.set(x, 2.6, z); sp.scale.set(6, 1.5, 1); g.add(sp); }); c.picks.forEach((p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), PICK_M); m.position.set(p.x, p.h / 2, p.z); m.userData.hid = 'blk:' + p.key; g.add(m); pickables.push(m); (g.userData.picks = g.userData.picks || []).push(m); }); const a = c.W.mesh(wallMat()), b = c.Pl.mesh(plainMat()); if (a) g.add(a); if (b) g.add(b); addTrees(g, c.trees, c.lamps); }
function disposeG(g) { g.traverse((o) => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); }

// ---------- tata letak deterministik (seed + hari saja; tidak ada yang disimpan) ----------
// Inti landmark = kolom/baris 4..7 (sel -1..2, jarak 16 tetap). Sisanya: lebar blok acak, avenue utama, blok digabung, sungai, diagonal.
const ringB = (i, j) => Math.max(Math.abs(i - (NB - 1) / 2), Math.abs(j - (NB - 1) / 2)) - 0.5;
let LAY = null;
function layout() {
  if (LAY && LAY.seed === cSeed) return LAY;
  const r = rngOf((cSeed * 9973 + 1) | 0), rr = (a, b) => a + (b - a) * r(), pick = (a) => a[(r() * a.length) | 0], [w0, w1] = CITY_CFG.blockW, cf = CITY_CFG;
  const axis = () => { const a = new Array(NB + 1); a[CI0] = -24; for (let j = CI0 + 1; j <= CI0 + 4; j++) a[j] = a[j - 1] + P; for (let j = CI0 - 1; j >= 0; j--) a[j] = a[j + 1] - rr(w0, w1); for (let j = CI0 + 5; j <= NB; j++) a[j] = a[j - 1] + rr(w0, w1); return a; };
  const xs = axis(), zs = axis(), MV = CI0 - 1, MH = CI0 + 5, rw = (i, M) => (i >= CI0 && i <= CI0 + 4) ? 4 : i === M ? cf.avenueW : (i === 0 || i === NB) ? cf.edgeRoadW : rr(cf.roadW[0], cf.roadW[1]);
  const wv = [], wh = []; for (let i = 0; i <= NB; i++) { wv.push(rw(i, MV)); wh.push(rw(i, MH)); }
  const civ = (i, j) => i >= CI0 && i <= CI0 + 3 && j >= CI0 && j <= CI0 + 3;
  const used = Array.from({ length: NB }, () => Array(NB).fill(0)), mR = Array.from({ length: NB }, () => Array(NB).fill(0)), mD = Array.from({ length: NB }, () => Array(NB).fill(0)), blocks = [];
  for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) {
    if (used[i][j]) continue; used[i][j] = 1; let i2 = i, j2 = j; const q = r(), rg = ringB(i, j);
    if (!civ(i, j)) {
      if (q < cf.mergeX && i + 1 < NB && !used[i + 1][j] && !civ(i + 1, j) && i + 1 !== MV && ringB(i + 1, j) === rg) { mR[i][j] = 1; used[i + 1][j] = 1; i2 = i + 1; }
      else if (q < cf.mergeX + cf.mergeZ && j + 1 < NB && !used[i][j + 1] && !civ(i, j + 1) && j + 1 !== MH && ringB(i, j + 1) === rg) { mD[i][j] = 1; used[i][j + 1] = 1; j2 = j + 1; }
    }
    blocks.push([i, j, i2, j2]);
  }
  const rx = (z) => xs[CI0 + 6] + 3 * Math.sin(z * 0.08), hw = (z) => 5.2 + 0.9 * Math.sin(z * 0.17), inW = (x, z, m) => Math.abs(x - rx(z)) < hw(z) + m;
  // boulevard diagonal: dari sudut inti ke tepi kota (menjauhi sungai)
  const sz = cSeed & 1 ? 1 : -1, dx = -Math.SQRT1_2, dz = sz * Math.SQRT1_2, ox = -24, oz = sz > 0 ? 40 : -24;
  const dBlock = (x, z, rd) => CITY_CFG.diagonal && (x - ox) * dx + (z - oz) * dz > -3 && Math.abs((x - ox) * dz - (z - oz) * dx) < 3.4 + rd;
  const ok = (x, z, rd) => ![[rd, rd], [-rd, rd], [rd, -rd], [-rd, -rd]].some(([a, b]) => inW(x + a, z + b, 1.8)) && !dBlock(x, z, rd);
  const bi = pick([CI0 - 1, CI0 - 2]), bj = pick([CI0 - 2, CI0 - 1, CI0 + 4, CI0 + 5]), biz = [(xs[bi] + xs[bi + 1]) / 2, (zs[bj] + zs[bj + 1]) / 2];
  return (LAY = { seed: cSeed, xs, zs, wv, wh, MV, MH, blocks, civ, rx, hw, inW, ok, dBlock, biz, mR, mD, diag: { ox, oz, dx, dz } });
}
const visB = (i, j, R) => i >= 0 && j >= 0 && i < NB && j < NB && ringB(i, j) <= R;
const wpick = (w, r) => { const ks = Object.keys(w); let x = r() * ks.reduce((a, k) => a + w[k], 0); return ks.find((k) => (x -= w[k]) < 0) || ks[0]; };
const blkAt = (a, x) => { for (let i = 0; i < NB; i++) if (x < a[i + 1]) return i; return NB - 1; };

// ---------- isi blok (zonasi: bisnis / permukiman / taman / lapangan / pasar / kompleks) ----------
let OV = {}, OVJ = '{}', selMark = null;
const PICK_M = new THREE.MeshBasicMaterial({ visible: false });
function setOverrides(o) { const j = JSON.stringify(o || {}); if (j === OVJ) return; OVJ = j; OV = o || {}; cR = -1; cLots = null; }
function dropPicks(g) { (g.userData.picks || []).forEach((m) => { const k = pickables.indexOf(m); if (k >= 0) pickables.splice(k, 1); }); }
function blockFill(c, i, j, i2, j2, dry) {
  const L = layout(), { xs, zs, wv, wh, ok } = L, cf = CITY_CFG, S = cf.scale, cv = L.civ(i, j), r = rngOf((cSeed * 7919 + i * 131 + j * 17 + 5) | 0);
  const rr = (a, b) => a + (b - a) * r(), pick = (a) => a[(r() * a.length) | 0], wc = () => pick(cf.palette);
  const x0 = xs[i] + wv[i] / 2, x1 = xs[i2 + 1] - wv[i2 + 1] / 2, z0 = zs[j] + wh[j] / 2, z1 = zs[j2 + 1] - wh[j2 + 1] / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  if (L.inW(cx, cz, -1.4)) return;
  const ax0 = x0 + 0.6, ax1 = x1 - 0.6, az0 = z0 + 0.6, az1 = z1 - 0.6, aw = ax1 - ax0, ad = az1 - az0, db = Math.hypot(cx - L.biz[0], cz - L.biz[1]);
  const lawn = (col) => c.plain(cx, 0.06, cz, aw, 0.04, ad, col);
  const t0 = cv ? wpick(cf.civWeights, r) : db < cf.bizRadius ? wpick(cf.bizWeights, r) : wpick(cf.weights, r), t = OV[i + ',' + j] || t0;
  if (dry) return t;
  c.plain(cx, 0, cz, w, 0.06, d, 0xa9aab2); c.lamp(x1 - 0.7, z1 - 0.7);   // trotoar (sedikit lebih tinggi dari jalan)
  if (ringB(i, j) >= 2) c.picks.push({ key: i + ',' + j, x: cx, z: cz, w, d, h: t === 'tower' ? 16 : t === 'mid' ? 8 : 4 });
  const bld = (x, z, bw, bd, h) => { c.wall(x, z, bw, bd, h, wc(), 0.06); c.plain(x, 0.06 + h, z, bw + 0.25, 0.25, bd + 0.25, 0x555a66); };
  if (t === 'empty' || t === 'used') lawn(0x6aa352);
  else if (t === 'lot') { lawn(0x6aa352); c.plain(cx, 0.1, cz, aw * 0.8, 0.03, ad * 0.8, 0xcdb88c); c.signs.push([cx, cz, 'LAHAN KEBIASAAN']); }
  else if (t === 'park') {
    lawn(0x5f9a49); const n = Math.round(aw * ad / 20); for (let k = 0; k < n; k++) { const x = rr(ax0 + 0.8, ax1 - 0.8), z = rr(az0 + 0.8, az1 - 0.8); ok(x, z, 0.9) && c.tree(x, z, rr(0.8, 1.3)); }
    if (r() < 0.5) c.plain(cx, 0.1, cz, aw, 0.03, 1.3, 0xd9d2c0); else if (ok(cx, cz, 2.2)) c.plain(cx, 0.1, cz, Math.min(aw * 0.5, 4.4), 0.05, Math.min(ad * 0.4, 3.4), 0x3d7fb8);
  } else if (t === 'house') {
    lawn(0x6aa352); const s = rr(2.2, 2.7) * S, st = s + 1.1 * S, nx = Math.max(1, Math.floor(aw / st)), nz = Math.max(1, Math.floor(ad / st));
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const x = ax0 + aw / nx * (a + 0.5) + rr(-0.3, 0.3), z = az0 + ad / nz * (b + 0.5) + rr(-0.3, 0.3); if (ok(x, z, s / 2 + 0.3) && r() < cf.density) { const h = rr(1.3, 2) * S, ch = rr(0.9, 1.4) * S; c.wall(x, z, s, s, h, wc(), 0.1); c.roof(x, 0.1 + h, z, 0.72 * s, ch, pick(cf.roofs)); r() < 0.4 && c.tree(x + s * 0.7, z + s * 0.7, 0.8); } }
  } else if (t === 'tower') {
    lawn(0x8e9097); const hMax = cf.maxBuildingHeight, h = Math.min(hMax, Math.max(6, hMax + 4 - db * 0.45) * rr(0.8, 1.1)), bw = Math.min(aw, ad) * rr(0.5, 0.62);
    if (ok(cx, cz, bw / 2 + 0.8)) { c.plain(cx, 0.1, cz, bw + 1.6, 1.2, bw + 1.6, 0x7d818c); bld(cx, cz, bw, bw, h); if (h > 12) c.plain(cx, 0.31 + h, cz, 0.2, 2.6, 0.2, 0xaaaaaa); }
  } else if (t === 'mid') {
    lawn(0x8e9097); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { if (r() < 0.75) { const x = cx + a * aw * 0.25, z = cz + b * ad * 0.25, w2 = Math.min(aw, ad) * 0.38; ok(x, z, w2 / 2) && bld(x, z, w2, w2, rr(3, 6.5) * 1.4); } });
  } else if (t === 'field') {
    c.plain(cx, 0.06, cz, aw, 0.06, ad, 0x4c9a54); c.plain(cx, 0.12, cz, aw * 0.85, 0.03, ad * 0.85, 0xf4f4f4); c.plain(cx, 0.15, cz, aw * 0.85 - 0.3, 0.03, ad * 0.85 - 0.3, 0x4c9a54); c.plain(cx, 0.18, cz, 0.18, 0.03, ad * 0.85, 0xf4f4f4);
    [-1, 1].forEach((s) => c.plain(cx + s * aw * 0.46, 0.12, cz, 0.15, 1.6, 2.2, 0xdddddd));
  } else if (t === 'market') {
    lawn(0x8e9097); const bw = aw * 0.85, bd = Math.min(3.8, ad * 0.35), zz = cz - ad * 0.2;
    if (ok(cx, zz, bd)) { c.wall(cx, zz, bw, bd, 3.4, 0xe8d8b8, 0.1); c.plain(cx, 3.5, zz, bw + 0.3, 0.3, bd + 0.3, 0x6b5a4a); for (let k = 0; k < Math.floor(bw / 1.8); k++) c.plain(cx - bw / 2 + 1.8 * k + 1, 2.5, zz + bd / 2 + 0.8, 1.6, 0.18, 1.5, k % 2 ? 0xd94b4b : 0xf4f0e6); }
    for (let k = 0; k < 4; k++) c.plain(ax0 + 1.8 + k * 2.8, 0.1, cz + ad * 0.28, 1.9, 0.8, 1.1, pick([0xd94b4b, 0x3b6fd0, 0xf2c14e, 0xeeeeee]));
  } else {
    lawn(0x6aa352); const w2 = Math.min(aw, ad) * 0.3; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const x = cx + a * aw * 0.3, z = cz + b * ad * 0.3; ok(x, z, w2 / 2) && bld(x, z, w2, w2, rr(2.5, 4.5) * 1.4); }); ok(cx, cz, 1.2) && c.tree(cx, cz, 1.3);
  }
}
function buildRing(k, lotsOnNow, animate) {
  const g = new THREE.Group(); g.userData.k = k;
  if (k >= 2) { const c = newCtx(); layout().blocks.forEach(([i, j, i2, j2]) => { if (ringB(i, j) === k) blockFill(c, i, j, i2, j2); }); flush(c, g); }
  cityRoot.add(g); if (animate) { g.scale.y = 0.001; grow.push({ g, t: 0 }); } return g;
}
function buildPre() { // sebelum hari 7: blok pinggir inti (taman/rumah) — nanti diganti lahan landmark
  const g = new THREE.Group(), c = newCtx(); layout().blocks.forEach(([i, j, i2, j2]) => { if (ringB(i, j) === 1) blockFill(c, i, j, i2, j2); }); flush(c, g); cityRoot.add(g); return g;
}
function addTrees(g, trees, lamps) {
  if (trees.length) {
    const tm = new THREE.InstancedMesh(TREE_T, fmat(0x6a4a30), trees.length), fm = new THREE.InstancedMesh(TREE_C, TREE_M, trees.length), M4 = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion();
    trees.forEach(([x, z, s], i) => { M4.compose(new THREE.Vector3(x, 0.65 * s, z), q, new THREE.Vector3(s, s, s)); tm.setMatrixAt(i, M4); M4.compose(new THREE.Vector3(x, 2.0 * s, z), q, new THREE.Vector3(s, s, s)); fm.setMatrixAt(i, M4); fm.setColorAt(i, col.setHSL(0.27 + ((i * 37) % 10) / 160, 0.45, 0.3 + ((i * 13) % 10) / 100)); });
    tm.castShadow = fm.castShadow = true; g.add(tm, fm);
  }
  if (lamps.length) { const pos = new Float32Array(lamps.length * 3); lamps.forEach(([x, z], i) => pos.set([x, 3, z], i * 3)); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pt = new THREE.Points(lg, lampPoints.material); pt.frustumCulled = false; g.add(pt); }
}

// ---------- dasar: alas, jalan berhirarki, bundaran, diagonal, sungai + jembatan ----------
function buildBase(R, days) {
  if (baseG) { cityRoot.remove(baseG); disposeG(baseG); }
  const L = layout(), { xs, zs, wv, wh, MV, MH, rx, hw, inW, ok } = L, cf = CITY_CFG, g = baseG = new THREE.Group(), c = newCtx(), vis = (i, j) => visB(i, j, R);
  const xl = xs[0] - 4, xh = xs[NB] + 4, zl = zs[0] - 4, zh = zs[NB] + 4;
  const side = fmat(0x2e2a30), top = fmat(0x5b8a52), slab = new THREE.Mesh(new THREE.BoxGeometry(xh - xl, 3, zh - zl), [side, side, top, side, side, side]); slab.position.set((xl + xh) / 2, -1.55, (zl + zh) / 2); slab.receiveShadow = true; g.add(slab);
  const za = zs[Math.max(0, LO(R))], zb = zs[Math.min(NB, HI(R))], bridgeJ = new Set();
  if (R >= cf.riverFrom) for (let j = 0; j <= NB; j++) if (zs[j] > za + 1 && zs[j] < zb - 1 && !(j > 0 && (L.mD[CI0 + 5][j - 1] || L.mD[CI0 + 6][j - 1])) && (vis(CI0 + 5, j) || vis(CI0 + 5, j - 1))) bridgeJ.add(j);
  { const rs = rngOf((cSeed * 17 + 5) | 0), pts = []; for (let n = 0; n < 6000 && pts.length < 1500; n++) { const x = xl - 80 + rs() * (xh - xl + 160), z = zl - 80 + rs() * (zh - zl + 160); if (x > xl - 3 && x < xh + 3 && z > zl - 3 && z < zh + 3) continue; pts.push([x, -3 + rs() * 3, z, 5 + rs() * 6]); }
    const cm = new THREE.InstancedMesh(CLOUD_G, cloudMat(), pts.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(); pts.forEach(([x, y, z, r], i) => { M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(r, r * 0.62, r)); cm.setMatrixAt(i, M); }); cm.frustumCulled = false; g.add(cm); }
  const road = (x, z, w, d) => c.plain(x, 0, z, w + (w > d ? 0.06 : 0), 0.05, d + (d > w ? 0.06 : 0), ASPH), line = (x, z, w, d, col = 0xe3b341) => c.plain(x, 0.05, z, w, 0.02, d, col);
  for (let i = 0; i <= NB; i++) for (let j = 0; j < NB; j++) { // jalan vertikal (sumbu x tetap)
    if (i > 0 && L.mR[i - 1][j]) continue; if (!(vis(i - 1, j) || vis(i, j))) continue;
    const zc = (zs[j] + zs[j + 1]) / 2, len = zs[j + 1] - zs[j]; if (inW(xs[i], zc, 0)) continue; road(xs[i], zc, wv[i], len);
    if (i === MV) { line(xs[i], zc, 0.22, len * 0.92); for (let t = -len / 2 + 3; t < len / 2; t += 6) [-1, 1].forEach((s) => { const x = xs[i] + s * (wv[i] / 2 + 0.9), z = zc + t; ok(x, z, 0.6) && c.tree(x, z, 1.1); }); }
    else if (wv[i] > 3.2) for (let t = -len / 2 + 1.6; t < len / 2 - 1; t += 3.4) line(xs[i], zc + t, 0.12, 1.6, 0xd8d2b0);
  }
  for (let j = 0; j <= NB; j++) for (let i = 0; i < NB; i++) { // jalan horizontal
    if (j > 0 && L.mD[i][j - 1]) continue; if (!(vis(i, j - 1) || vis(i, j))) continue;
    const xc = (xs[i] + xs[i + 1]) / 2, len = xs[i + 1] - xs[i]; if (inW(xc, zs[j], 0) && !bridgeJ.has(j)) continue; road(xc, zs[j], len, wh[j]);
    if (j === MH) { line(xc, zs[j], len * 0.92, 0.22); for (let t = -len / 2 + 3; t < len / 2; t += 6) [-1, 1].forEach((s) => { const x = xc + t, z = zs[j] + s * (wh[j] / 2 + 0.9); ok(x, z, 0.6) && c.tree(x, z, 1.1); }); }
    else if (wh[j] > 3.2) for (let t = -len / 2 + 1.6; t < len / 2 - 1; t += 3.4) line(xc + t, zs[j], 1.6, 0.12, 0xd8d2b0);
  }
  // bundaran pusat + zebra cross hanya di 4 lengan bundaran (bukan di semua persimpangan)
  const Lv = days >= 100 ? 3 : days >= 30 ? 2 : 1, ccx = 8, ccz = 8;
  c.cyl(ccx, 0.05, ccz, 2.55, 0.03, 0x4a4d58); c.cyl(ccx, 0.06, ccz, 1.65, 0.1, 0xe9c46a); c.cyl(ccx, 0.1, ccz, 1.45, 0.1, 0x6aa352);
  if (Lv >= 2) c.plain(ccx, 0.2, ccz, 0.5, 2.4, 0.5, 0xe6d9bd); if (Lv >= 3) { c.cyl(ccx, 0.2, ccz, 1.0, 0.3, 0x3d7fb8); c.cyl(ccx, 0.5, ccz, 0.25, 1.2, 0xdde8f2); }
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { for (let k = -2; k <= 2; k++) c.plain(ccx + a * 3.7 + (b ? k * 0.7 : 0), 0.06, ccz + b * 3.7 + (a ? k * 0.7 : 0), b ? 0.45 : 0.45 * 1.0, 0.02, a ? 0.45 : 0.45, 0xe6e2d0); });
  // diagonal boulevard (R>=diagFrom): jalan miring berpohon di kedua sisi
  if (cf.diagonal && R >= cf.diagFrom) { // pita lurus: tepi trotoar + aspal + marka tengah, di atas semua blok (tanpa gerigi)
    const { ox, oz, dx, dz } = L.diag, px = -dz, pz = dx, P3 = [], C3 = [], I3 = [], cl = new THREE.Color();
    const okT = (t) => { const x = ox + dx * t, z = oz + dz * t; return x >= xs[0] + 7 && x <= xs[NB] - 7 && z >= zs[0] + 7 && z <= zs[NB] - 7 && vis(blkAt(xs, x), blkAt(zs, z)) && !inW(x, z, 1.5); };
    const quad = (t0, t1, hw2, y, col) => { const o = P3.length / 3; cl.setHex(col); [[t0, -hw2], [t0, hw2], [t1, -hw2], [t1, hw2]].forEach(([t, w]) => { P3.push(ox + dx * t + px * w, y, oz + dz * t + pz * w); C3.push(cl.r, cl.g, cl.b); }); I3.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); };
    for (let t = 2; t < 140; t += 2) { if (!okT(t) || !okT(t + 2)) continue; quad(t, t + 2.05, 3.5, 0.115, 0xa9aab2); quad(t, t + 2.05, 2.6, 0.12, ASPH); if ((t / 2) % 3 === 0) quad(t, t + 1.6, 0.12, 0.125, 0xe3b341); }
    for (let t = 5, n = 0; t < 140; t += 6, n++) { if (!okT(t)) continue; [-1, 1].forEach((sd) => { const x = ox + dx * t + px * sd * 4.6, z = oz + dz * t + pz * sd * 4.6; !inW(x, z, 0) && c.tree(x, z, 1.1); }); }
    if (P3.length) { const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); dg.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3)); dg.setIndex(I3); dg.computeVertexNormals(); const dm = new THREE.Mesh(dg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); g.add(dm); }
  }
  // sungai berkelok: pita BufferGeometry halus (tepi batu, pasir, busa, air, tengah gelap) + jembatan di avenue horizontal
  if (R >= cf.riverFrom) {
    const rp = [], rc = [], ri = [], n = Math.ceil((zb - za) / 1.1), cl = new THREE.Color();
    [[1.75, 0.2, 0x8f939c], [1.35, 0.21, 0xd8c9a0], [0, 0.22, 0x9fd3f0], [-0.5, 0.23, 0x3f8fd0], [-2.5, 0.24, 0x2f78b8]].forEach(([k, y, col]) => {
      const o = rp.length / 3; cl.setHex(col);
      for (let s = 0; s <= n; s++) { const z = za + (zb - za) * s / n, h = hw(z) + k, x = rx(z); rp.push(x - h, y, z, x + h, y, z); rc.push(cl.r, cl.g, cl.b, cl.r, cl.g, cl.b); if (s) { const a = o + 2 * s - 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    });
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rg.setIndex(ri); rg.computeVertexNormals();
    const rm = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x0b2a44, emissiveIntensity: 0.2 })); rm.receiveShadow = true; RIVER_M = rm.material; g.add(rm);
    const rr = rngOf((cSeed * 31 + 7) | 0); for (let z = za + 3; z < zb - 3; z += 3.4 + rr() * 2.2) [-1, 1].forEach((s) => { if (rr() < 0.8) { const x = rx(z) + s * (hw(z) + 2.6 + rr() * 1.6); ok(x, z, 0.8) && c.tree(x, z, 0.9 + rr() * 0.5); } });
    for (let b = 0; b < 2; b++) { const bz = za + 8 + rr() * (zb - za - 16); if ([...bridgeJ].some((j) => Math.abs(bz - zs[j]) < 6)) continue; const bx = rx(bz) + (rr() - 0.5) * 0.6 * hw(bz); c.plain(bx, 0.17, bz, 1.3, 0.5, 3.4, 0x7a4b2f); c.plain(bx, 0.67, bz + 0.4, 1.0, 0.55, 1.3, 0xf0e6d2); }
    bridgeJ.forEach((j) => { const z = zs[j], h = hw(z) + 2.4, w = wh[j]; c.plain(rx(z), 0.04, z, h * 2 + 3, 0.34, w, ASPH); [-1, 1].forEach((sd) => { const zz = z + sd * (w / 2 + 0.05); c.plain(rx(z), 0.38, zz, h * 2 + 3, 0.2, 0.28, 0xcfcfcf); for (let t = -h; t <= h; t += 2.2) c.plain(rx(z) + t, 0.38, zz, 0.22, 0.75, 0.22, 0xcfcfcf); }); });
  }
  flush(c, g); cityRoot.add(g);
}
function signSprite(text) { const t = canvasTex(256, 64, (g) => { g.fillStyle = 'rgba(14,18,48,.82)'; g.fillRect(0, 0, 256, 64); g.strokeStyle = '#f2c36b'; g.lineWidth = 3; g.strokeRect(2, 2, 252, 60); g.fillStyle = '#f2c36b'; g.font = '700 26px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 33); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(8, 2, 1); s.renderOrder = 5; return s; }
const BOOT_T = performance.now(), fadeC = [], CLOUD_G = new THREE.IcosahedronGeometry(1, 1); CLOUD_G.userData.keep = true;
const cloudMat = () => new THREE.MeshLambertMaterial({ color: 0xf2f5ff, emissive: 0x39425f, flatShading: false, transparent: true, opacity: 1 });
function cloudGroup(r0, r1) { // awan menutup blok dengan cincin r0 < ring <= r1
  const L = layout(), { xs, zs } = L, pts = [];
  for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) { const k = ringB(i, j); if (k <= r0 || k > r1) continue; const rg = rngOf((cSeed * 13 + i * 31 + j * 7) | 0), cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2, w = xs[i + 1] - xs[i], d = zs[j + 1] - zs[j]; for (let n = 0; n < 9; n++) pts.push([cx + (rg() - .5) * w * 1.05, 1.8 + rg() * 2.6, cz + (rg() - .5) * d * 1.05, 3 + rg() * 3.2]); }
  const g = new THREE.Group(); if (!pts.length) return g; const m = new THREE.InstancedMesh(CLOUD_G, cloudMat(), pts.length), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  pts.forEach(([x, y, z, r], i) => { M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(r, r * 0.62, r)); m.setMatrixAt(i, M); }); m.frustumCulled = false; m.material.transparent = false; g.userData.pts = pts; g.userData.mesh = m; g.add(m); return g;
}
function fadeStep(f, q) { // awan menyusut (tetap pekat, tanpa kabut transparan) lalu hilang
  const m = f.userData.mesh, pts = f.userData.pts; if (!m) return; const M = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = 1 - q;
  pts.forEach(([x, y, z, r], i) => { M.compose(new THREE.Vector3(x, y + q * 3, z), qq, new THREE.Vector3(r * e + 0.001, r * 0.62 * e + 0.001, r * e + 0.001)); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true;
}
function buildLocks(R, lotsOn, days) { // wilayah belum terbuka tertutup awan; saat terbuka, awan menyingkap
  if (lockG) { cityRoot.remove(lockG); disposeG(lockG); } const g = lockG = new THREE.Group(); cityRoot.add(g);
  if (cR >= 0 && R > cR && performance.now() - BOOT_T > 3500) { const f = cloudGroup(cR, R); f.userData.t = 0; cityRoot.add(f); fadeC.push(f); }
  const nextDay = R < MAXR ? CITY_CFG.ringDays[R - 1] : 0; if (!nextDay) return;
  g.add(cloudGroup(R, MAXR));
  const L = layout(), { xs, zs } = L, s = signSprite(`Terbuka di hari ${nextDay}`), k = HI(R); s.position.set((xs[k] + xs[k + 1]) / 2, 7, (zs[k] + zs[k + 1]) / 2); g.add(s);
}
function buildCars() {
  const cc = [0xc84a4a, 0xe8c040, 0x4a78c8, 0xe8e8e8, 0x3a9a6a];
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group(); B(1.7, 0.5, 0.85, lm(cc[i % 5]), 0, 0.15, 0, g); B(0.9, 0.42, 0.75, lm(0x26304a), -0.1, 0.62, 0, g);
    const hl = new THREE.MeshBasicMaterial({ color: 0xffe9a8 }); B(0.08, 0.14, 0.2, hl, 0.86, 0.3, 0.22, g, { cast: false }); B(0.08, 0.14, 0.2, hl, 0.86, 0.3, -0.22, g, { cast: false });
    g.userData = { i }; scene.add(g); cars.push(g);
    const p = new THREE.Group(); C(0.12, 0.15, 0.55, 6, lm([0xc84a6a, 0x3a5a9a, 0xd6a35a, 0x3a9a6a][i % 4]), 0, 0.3, 0, p); mesh(new THREE.SphereGeometry(0.13, 8, 6), lm(0xd9a77c), 0, 1.0, 0, p); p.userData = { i }; scene.add(p); people.push(p);
  }
}
function roadRuns(R) { // rentang jalan yang benar-benar tersambung (tanpa jalan buntu/sungai)
  const L = layout(), { xs, zs, inW } = L, vis = (i, j) => visB(i, j, R), runs = [];
  for (let i = 0; i <= NB; i++) { let run = null; for (let j = 0; j < NB; j++) { const zc = (zs[j] + zs[j + 1]) / 2, okS = !(i > 0 && L.mR[i - 1][j]) && (vis(i - 1, j) || vis(i, j)) && !inW(xs[i], zc, 0); if (okS) { run = run || [zs[j], zs[j + 1]]; run[1] = zs[j + 1]; } else { if (run && run[1] - run[0] > 14) runs.push({ horiz: false, line: xs[i], a: run[0], b: run[1] }); run = null; } } if (run && run[1] - run[0] > 14) runs.push({ horiz: false, line: xs[i], a: run[0], b: run[1] }); }
  for (let j = 0; j <= NB; j++) { let run = null; for (let i = 0; i < NB; i++) { const xc = (xs[i] + xs[i + 1]) / 2, okS = !(j > 0 && L.mD[i][j - 1]) && (vis(i, j - 1) || vis(i, j)) && !inW(xc, zs[j], 0); if (okS) { run = run || [xs[i], xs[i + 1]]; run[1] = xs[i + 1]; } else { if (run && run[1] - run[0] > 14) runs.push({ horiz: true, line: zs[j], a: run[0], b: run[1] }); run = null; } } if (run && run[1] - run[0] > 14) runs.push({ horiz: true, line: zs[j], a: run[0], b: run[1] }); }
  return runs;
}
function placeTraffic(R) { // deterministik per seed; bolak-balik di dalam rentang jalan yang tersambung
  const r = rngOf(cSeed + 99), nC = CITY_CFG.cars[R] || 0, nP = CITY_CFG.people[R] || 0, runs = roadRuns(R);
  [...cars, ...people].forEach((o, idx) => { const isCar = idx < cars.length, i = isCar ? idx : idx - cars.length, run = runs[(r() * runs.length) | 0] || { horiz: true, line: 8, a: 0, b: 16 }, dir = r() < 0.5 ? 1 : -1;
    o.userData = { i, horiz: run.horiz, dir, a: run.a + 1.5, b: run.b - 1.5, off: isCar ? 1.0 : 1.75, road: run.line, t: run.a + 1.5 + r() * (run.b - run.a - 3), speed: isCar ? 3 + r() * 2.5 : 0.9 + r() * 0.6, car: isCar };
    o.visible = isCar ? i < nC : i < nP; });
}
function setGrowth(days, seed) {
  if (seed != null && seed !== cSeed) { cSeed = seed; LAY = null; cR = -1; cLots = null; }
  const R = ringFor(days), lotsOn = days >= CITY_CFG.lotsDay, anim = inited && cR >= 0;
  if (cR < 0) { scene.add(cityRoot); }
  if (R !== cR || lotsOn !== cLots) {
    if (cR < 0 || seed != null && !ringG.length) { ringG.forEach((g) => { dropPicks(g); cityRoot.remove(g); disposeG(g); }); ringG = []; if (preG) { dropPicks(preG); cityRoot.remove(preG); disposeG(preG); preG = null; } }
    for (let k = 1; k <= R; k++) if (!ringG[k]) ringG[k] = buildRing(k, lotsOn, anim && k > cR);
    if (!lotsOn && !preG) preG = buildPre(); if (preG) preG.visible = !lotsOn;
    if (R !== cR || days >= 30 !== cDays30 || days >= 100 !== cDays100) { buildBase(R, days); cDays30 = days >= 30; cDays100 = days >= 100; } if (R !== cR) { placeTraffic(R); const Ly = layout(), lo = LO(R), hi = HI(R); cityExt = [Math.min(Ly.xs[lo], Ly.zs[lo]) - 4, Math.max(Ly.xs[hi], Ly.zs[hi]) + 4]; }
    buildLocks(R, lotsOn, days); cR = R; cLots = lotsOn; applyPh && phCur && applyPh(phCur);
  }
}
const blkRec = (key) => { const [i, j] = key.split(',').map(Number); return layout().blocks.find((b) => b[0] === i && b[1] === j); };
function blockType(key) { const b = blkRec(key); return b && visB(b[0], b[1], Math.max(1, cR)) && ringB(b[0], b[1]) >= 2 ? blockFill(null, b[0], b[1], b[2], b[3], true) || null : null; }
function blockCell(key) { // pusat blok → sel pecahan (x/P, z/P) + skala bangunan agar muat
  const b = blkRec(key); if (!b) return null; const { xs, zs, wv, wh } = layout(), x0 = xs[b[0]] + wv[b[0]] / 2, x1 = xs[b[2] + 1] - wv[b[2] + 1] / 2, z0 = zs[b[1]] + wh[b[1]] / 2, z1 = zs[b[3] + 1] - wh[b[3] + 1] / 2;
  return { cell: [+((x0 + x1) / 2 / P).toFixed(4), +((z0 + z1) / 2 / P).toFixed(4)], scale: +Math.max(0.55, Math.min(1, Math.min(x1 - x0, z1 - z0) / 11.6)).toFixed(3) };
}
function markBlock(key) {
  if (!selMark) { selMark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.45, depthWrite: false })); selMark.rotation.x = -Math.PI / 2; selMark.renderOrder = 3; cityRoot.add(selMark); }
  const b = key && blkRec(key); if (!b) { selMark.visible = false; return; }
  const { xs, zs, wv, wh } = layout(), x0 = xs[b[0]] + wv[b[0]] / 2, x1 = xs[b[2] + 1] - wv[b[2] + 1] / 2, z0 = zs[b[1]] + wh[b[1]] / 2, z1 = zs[b[3] + 1] - wh[b[3] + 1] / 2;
  selMark.scale.set(x1 - x0, z1 - z0, 1); selMark.position.set((x0 + x1) / 2, 0.4, (z0 + z1) / 2); selMark.visible = true;
}
const fitAll = () => { const L = layout(), R_ = Math.max(1, cR), a = LO(R_), b = HI(R_), pts = [[L.xs[a], L.zs[a]], [L.xs[b], L.zs[a]], [L.xs[a], L.zs[b]], [L.xs[b], L.zs[b]]].map(([x, z]) => [(x + Math.sign(8 - x) * 6) / P, (z + Math.sign(8 - z) * 6) / P]); fit(pts, 100, 170, 2); };
function buildRain() {
  const n = 500, a = new Float32Array(n * 6); rain = { n, a, geo: new THREE.BufferGeometry() };
  for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 140, y = Math.random() * 50, z = (Math.random() - .5) * 140; a.set([x, y, z, x + 0.25, y - 1.6, z + 0.1], i * 6); }
  rain.geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
  rain.mesh = new THREE.LineSegments(rain.geo, new THREE.LineBasicMaterial({ color: 0xbcd0ff, transparent: true, opacity: 0.35 })); rain.mesh.frustumCulled = false; rain.mesh.visible = false; scene.add(rain.mesh);
}
function setRain(on) { rainOn = !!on; if (rain) rain.mesh.visible = rainOn; }

let phCur = null, phA = null, phB = null, phT = 1;
const mixc = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
function phMix(a, b, t) { const L = (x, y) => x + (y - x) * t; return { bg: mixc(a.bg, b.bg, t), hemi: [mixc(a.hemi[0], b.hemi[0], t), mixc(a.hemi[1], b.hemi[1], t), L(a.hemi[2], b.hemi[2])], sun: [mixc(a.sun[0], b.sun[0], t), L(a.sun[1], b.sun[1]), [0, 1, 2].map((i) => L(a.sun[2][i], b.sun[2][i]))], win: L(a.win, b.win), lamp: L(a.lamp, b.lamp) }; }
function applyPh(p) {
  scene.background = new THREE.Color(p.bg); scene.fog.color.setHex(p.bg);
  hemi.color.setHex(p.hemi[0]); hemi.groundColor.setHex(p.hemi[1]); hemi.intensity = p.hemi[2];
  sun.color.setHex(p.sun[0]); sun.intensity = p.sun[1]; sunOff = p.sun[2]; sun.position.set((typeof tx === 'number' ? tx : 8) + sunOff[0], sunOff[1], (typeof tz === 'number' ? tz : 8) + sunOff[2]);
  bgWin.forEach((m) => { m.emissiveIntensity = p.win * CITY_CFG.winDim; });
  if (lampPoints) { lampPoints.material.opacity = p.lamp * 0.9; lampPoints.visible = p.lamp > 0.02; }
}
// Transisi halus antar fase (subuh, siang, petang, malam) selama ~2 detik
function setPhase(name) {
  if (!PH[name] || (name === curPhase && phCur)) return; curPhase = name;
  if (!phCur) { phCur = PH[name]; phT = 1; applyPh(phCur); } else { phA = phCur; phB = PH[name]; phT = 0; }
  heroes.forEach((h) => applyCondition(h.g)); lms.forEach((l) => applyCondition(l.g));
}

// ---------- hero ----------
function createHero(it, cell, animate) {
  const g = new THREE.Group(), [cx, cz] = cell;
  g.position.set(cx * P, 0, cz * P); g.userData.stage = it.stage; g.userData.hid = it.id; g.userData.base = it.scale || 1; g.scale.setScalar(g.userData.base);
  BUILDERS[it.family](g, it.level);
  { const ac = { ibadah: 0x2fb3a0, belajar: 0xe8b04a, olahraga: 0xd9553a, makansehat: 0x5aa85a, tidur: 0x6a7fd8, tabung: 0xd4a94a, sedekah: 0xd96a8f, renang: 0x39a9d9 }[it.family] || 0xffffff, ap = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 11.4), new THREE.MeshBasicMaterial({ color: ac, transparent: true, opacity: 0.28, depthWrite: false })); ap.rotation.x = -Math.PI / 2; ap.position.y = 0.045; ap.renderOrder = 1; g.add(ap); }
  const pb = new THREE.Mesh(new THREE.BoxGeometry(10, g.userData.topY, 10), new THREE.MeshBasicMaterial({ visible: false })); pb.position.y = g.userData.topY / 2; pb.userData.hid = it.id; g.add(pb); pickables.push(pb);
  scene.add(g); applyCondition(g);
  if (animate) { g.userData.spawn = 0; g.scale.setScalar(0.85); g.position.y = -2; }
  heroes.set(it.id, { g, cell: cell.join(), family: it.family, level: it.level, stage: it.stage, pb });
  return heroes.get(it.id);
}
function removeHero(id) {
  const h = heroes.get(id); if (!h) return; scene.remove(h.g);
  const i = pickables.indexOf(h.pb); if (i >= 0) pickables.splice(i, 1); heroes.delete(id);
}
function sync(list) {
  const ids = new Set(list.map((x) => x.id));
  [...heroes.keys()].forEach((id) => { if (!ids.has(id)) removeHero(id); });
  list.forEach((it) => {
    let h = heroes.get(it.id), anim = inited;
    if (h && (h.family !== it.family || h.level !== it.level || h.cell !== it.cell.join() || h.scale !== (it.scale || 1))) { anim = inited && h.level !== it.level; removeHero(it.id); h = null; }
    if (!h) createHero(it, it.cell, anim);
    else if (h.stage !== it.stage) { h.stage = it.stage; h.g.userData.stage = it.stage; applyCondition(h.g); }
  });
  inited = true;
}
function pickBox(g, id, h) { const pb = new THREE.Mesh(new THREE.BoxGeometry(11, h, 11), new THREE.MeshBasicMaterial({ visible: false })); pb.position.y = h / 2; pb.userData.hid = id; g.add(pb); pickables.push(pb); return pb; }
const kcell = (c) => c.join();
function setLots(list) { // [{cell:[cx,cz], kind:'habit'|'free'}]
  const want = new Map(list.map((l) => [kcell(l.cell), l]));
  [...lots.keys()].forEach((k) => { const o = lots.get(k), w = want.get(k); if (!w || w.kind !== o.kind) { scene.remove(o.g); pickables.splice(pickables.indexOf(o.pb), 1); lots.delete(k); } });
  want.forEach((l, k) => { if (lots.has(k)) return; const g = new THREE.Group(); g.position.set(l.cell[0] * P, 0, l.cell[1] * P); lotGround(g, 'empty'); emptyDeco(g, l.kind === 'habit' ? 'LAHAN KEBIASAAN' : 'LAHAN KOSONG'); scene.add(g); lots.set(k, { g, kind: l.kind, pb: pickBox(g, 'lot:' + k, 1.5) }); });
}
function syncLandmarks(list) { // [{cell, type, level}]
  const want = new Map(list.map((l) => [kcell(l.cell), l]));
  [...lms.keys()].forEach((k) => { const o = lms.get(k), w = want.get(k); if (!w || w.type !== o.type || w.level !== o.level) { scene.remove(o.g); pickables.splice(pickables.indexOf(o.pb), 1); lms.delete(k); } });
  want.forEach((l, k) => { if (lms.has(k)) return; const g = buildLandmark(l.type, l.level || 1); g.position.set(l.cell[0] * P, 0, l.cell[1] * P); scene.add(g); applyCondition(g); lms.set(k, { g, type: l.type, level: l.level, pb: pickBox(g, 'lm:' + k, g.userData.topY * 0.6) }); });
}
function pulse(id) {
  const h = heroes.get(id); if (!h) return; h.g.userData.boost = 1;
  const ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.8, 48), new THREE.MeshBasicMaterial({ color: 0xffd68a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(h.g.position.x, 0.2, h.g.position.z); scene.add(ring); pulses.push({ ring, t: 0 });
}

// ---------- kamera ----------
let sunOff = null, RIVER_M = null;
function setQuality(q, boot) { // 'hd' = supersampling + bayangan; 'hemat' = hemat baterai/GPU
  const dpr = window.devicePixelRatio || 1, coarse = matchMedia('(pointer:coarse)').matches; try { localStorage.setItem('jk.quality', q); } catch (e) {}
  renderer.setPixelRatio(q === 'hemat' ? Math.min(dpr, 1.25) : (CITY_CFG.pixelRatio || Math.min(coarse ? 2 : 3, Math.max(dpr, 2)))); if (sun) sun.castShadow = q !== 'hemat'; if (!boot) window.dispatchEvent(new Event('resize'));
}
function updateCam() {
  if (sun && sunOff) { sun.target.position.set(tx, 0, tz); sun.position.set(tx + sunOff[0], sunOff[1], tz + sunOff[2]); sun.target.updateMatrixWorld(); }  // bayangan mengikuti kamera
  const D = 220, o = new THREE.Vector3(Math.cos(EL) * Math.SQRT1_2, Math.sin(EL), Math.cos(EL) * Math.SQRT1_2).multiplyScalar(D);
  camera.position.set(tx + o.x, o.y, tz + o.z); camera.lookAt(tx, 0, tz);
  const a = W / H; camera.left = -VIEW * a / 2; camera.right = VIEW * a / 2; camera.top = VIEW / 2; camera.bottom = -VIEW / 2; camera.zoom = zoom; camera.updateProjectionMatrix();
}
function resize() {
  const r = container.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
  renderer.setSize(W, H, false); updateCam();
}
function clampPan() { tx = Math.max(cityExt[0], Math.min(cityExt[1], tx)); tz = Math.max(cityExt[0], Math.min(cityExt[1], tz)); }
function fit(cells, top = 100, bot = 170, maxZ = 2.4) {
  if (!cells || !cells.length) cells = [[0, 0]];
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  cells.forEach(([cx, cz]) => { const sx = (cx * P - cz * P) * Math.SQRT1_2, sy = (-cx * P - cz * P) * Math.SQRT1_2; minX = Math.min(minX, sx - 8.5); maxX = Math.max(maxX, sx + 8.5); minY = Math.min(minY, sy - 7); maxY = Math.max(maxY, sy + 7); });
  const cxs = (minX + maxX) / 2, cys = (minY + maxY) / 2, a = W / H, freeH = (H - top - bot) / H;
  const zw = (VIEW * a) / (maxX - minX + 4), zh = (VIEW * freeH) / ((maxY - minY) * SINEL + 15 * COSEL + 3);
  zoom = Math.max(0.3, Math.min(maxZ, Math.min(zw, zh)));
  const wpp = (VIEW / zoom) / H;
  tx = R.x * cxs + U.x * cys; tz = R.z * cxs + U.z * cys;
  const shift = ((bot - top) / 2) * wpp / SINEL; tx -= U.x * shift; tz -= U.z * shift;
  clampPan(); updateCam();
}
const objOf = (id) => id.startsWith('lm:') ? lms.get(id.slice(3)) : id.startsWith('lot:') ? lots.get(id.slice(4)) : heroes.get(id);
function focus(id, z = 1.8) { const h = objOf(id); if (!h) return; tx = h.g.position.x; tz = h.g.position.z; zoom = z; clampPan(); updateCam(); }
function zoomBy(f) { zoom = Math.max(0.15, Math.min(4, zoom * f)); updateCam(); }
function panBy(dx, dy) { const wpp = (VIEW / zoom) / H; tx += -R.x * dx * wpp + U.x * dy * wpp / SINEL; tz += -R.z * dx * wpp + U.z * dy * wpp / SINEL; clampPan(); updateCam(); }
const zoomLevel = () => zoom;
function project(id) {
  const h = objOf(id); if (!h) return null;
  const v = new THREE.Vector3(h.g.position.x, (h.g.userData.topY || 3) + 0.8, h.g.position.z).project(camera);
  return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, visible: v.z < 1 };
}
function gestures() {
  const el = renderer.domElement, ptrs = new Map(); let moved = 0, t0 = 0, pinch = 0, lastEv = 0;
  const reset = () => { ptrs.clear(); pinch = 0; }; // sentuhan yang tak pernah dilepas = penyebab ketukan 'mati' setelah lama
  window.addEventListener('blur', reset); document.addEventListener('visibilitychange', reset); el.addEventListener('lostpointercapture', (e) => ptrs.delete(e.pointerId));
  window.addEventListener('touchend', (e) => { if (!e.touches.length) reset(); }, { passive: true }); window.addEventListener('touchcancel', reset, { passive: true });
  el.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }); el.addEventListener('webglcontextrestored', () => { try { location.reload(); } catch (x) {} });
  document.addEventListener('click', (e) => { if (Date.now() - tapAt < 500 && e.target !== el) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);  // klik hantu setelah ketukan sentuh tidak boleh menutup/menekan lembar yang baru terbuka
  const rel = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  el.addEventListener('pointerdown', (e) => { if (ptrs.size && Date.now() - lastEv > 700) reset(); lastEv = Date.now(); try { el.setPointerCapture(e.pointerId); } catch (x) {} ptrs.set(e.pointerId, rel(e)); if (ptrs.size === 1) { moved = 0; t0 = Date.now(); } if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); moved = 99; } });
  el.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return; lastEv = Date.now(); const p = rel(e), q = ptrs.get(e.pointerId);
    if (ptrs.size === 1) { const dx = p.x - q.x, dy = p.y - q.y, wpp = (VIEW / zoom) / H; tx += -R.x * dx * wpp + U.x * dy * wpp / SINEL; tz += -R.z * dx * wpp + U.z * dy * wpp / SINEL; moved += Math.abs(dx) + Math.abs(dy); clampPan(); updateCam(); }
    ptrs.set(e.pointerId, p);
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomBy(d / pinch); pinch = d; }
  });
  el.addEventListener('pointerup', (e) => { const one = ptrs.size <= 1; ptrs.delete(e.pointerId); lastEv = Date.now(); pinch = 0; if (one && moved < 8 && Date.now() - t0 < 600) pick(rel(e)); });
  el.addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId));
  let hv = 0; el.addEventListener('pointermove', (e) => { if (ptrs.size || e.pointerType === 'touch' || Date.now() - hv < 60) return; hv = Date.now(); const p = rel(e); ray.setFromCamera(new THREE.Vector2((p.x / W) * 2 - 1, -(p.y / H) * 2 + 1), camera); el.style.cursor = ray.intersectObjects(pickables, false).length ? 'pointer' : 'grab'; });
  el.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
}
const ray = new THREE.Raycaster();
function pick(p) {
  ray.setFromCamera(new THREE.Vector2((p.x / W) * 2 - 1, -(p.y / H) * 2 + 1), camera);
  const hit = ray.intersectObjects(pickables, false)[0]; if (hit && onTap) tapAt = Date.now(); if (hit && onTap) onTap(hit.object.userData.hid);
}

// ---------- snapshot untuk layar detail ----------
function snapshot(id, w = 480, h = 360) {
  const he = heroes.get(id); if (!he) return null;
  const top = he.g.userData.topY, vs = Math.max(top * 0.85 + 10, 18), a = w / h;
  const cam = new THREE.OrthographicCamera(-vs * a / 2, vs * a / 2, vs / 2, -vs / 2, 1, 700), o = new THREE.Vector3(Math.cos(EL) * Math.SQRT1_2, Math.sin(EL), Math.cos(EL) * Math.SQRT1_2).multiplyScalar(220);
  const cx = he.g.position.x, cz = he.g.position.z; cam.position.set(cx + o.x, o.y + top * 0.3, cz + o.z); cam.lookAt(cx, top * 0.3, cz);
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const rv = rain.mesh.visible; rain.mesh.visible = false;
  renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); rain.mesh.visible = rv;
  const buf = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf); rt.dispose();
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  g.putImageData(img, 0, 0); return c.toDataURL('image/jpeg', 0.85);
}

function snapshotCity(cells, w = 1000, h = 1000) {
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  cells.forEach(([cx, cz]) => { const sx = (cx * P - cz * P) * Math.SQRT1_2, sy = (-cx * P - cz * P) * Math.SQRT1_2; minX = Math.min(minX, sx - 9); maxX = Math.max(maxX, sx + 9); minY = Math.min(minY, sy - 8); maxY = Math.max(maxY, sy + 8); });
  const a = w / h, vs = Math.max(((maxY - minY) * SINEL + 16 * COSEL + 4), (maxX - minX + 2) / a), cxs = (minX + maxX) / 2, cys = (minY + maxY) / 2;
  const cx = R.x * cxs + U.x * cys, cz = R.z * cxs + U.z * cys, cam = new THREE.OrthographicCamera(-vs * a / 2, vs * a / 2, vs / 2, -vs / 2, 1, 700), o = new THREE.Vector3(Math.cos(EL) * Math.SQRT1_2, Math.sin(EL), Math.cos(EL) * Math.SQRT1_2).multiplyScalar(220);
  cam.position.set(cx + o.x, o.y + 3, cz + o.z); cam.lookAt(cx, 3, cz);
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const rv = rain.mesh.visible; rain.mesh.visible = false; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); rain.mesh.visible = rv;
  const buf = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  g.putImageData(img, 0, 0); return cv.toDataURL('image/jpeg', 0.9);
}

// ---------- loop ----------
let last = 0;
function loop(t) {
  requestAnimationFrame(loop);
  if (document.hidden || t - last < 32) return; const dt = Math.min(0.1, (t - last) / 1000); last = t;
  [...cars, ...people].forEach((c) => { const u = c.userData; if (!c.visible || u.a == null) return; u.t += u.dir * u.speed * dt; if (u.t > u.b) { u.t = u.b; u.dir = -1; } if (u.t < u.a) { u.t = u.a; u.dir = 1; } const side = u.dir * u.off, y = u.car ? 0.12 : 0.05; if (u.horiz) { c.position.set(u.t, y, u.road + side); c.rotation.y = u.dir > 0 ? 0 : Math.PI; } else { c.position.set(u.road + side, y, u.t); c.rotation.y = u.dir > 0 ? -Math.PI / 2 : Math.PI / 2; } if (!u.car) c.position.y += Math.abs(Math.sin(t / 140 + u.i)) * 0.05; });
  if (RIVER_M) RIVER_M.emissiveIntensity = 0.22 + 0.16 * Math.sin(t / 700);  // kilau air
  for (let i = fadeC.length - 1; i >= 0; i--) { const f = fadeC[i], now = performance.now(); f.userData.t0 = f.userData.t0 || now; const q = Math.min(1, (now - f.userData.t0) / 1400); fadeStep(f, q); if (q >= 1) { cityRoot.remove(f); disposeG(f); f.traverse((o) => { if (o.material) o.material.dispose(); }); fadeC.splice(i, 1); } }
  if (phT < 1) { phT = Math.min(1, phT + dt / 2); phCur = phMix(phA, phB, phT); applyPh(phCur); }
  for (let i = grow.length - 1; i >= 0; i--) { const e = grow[i]; e.t = Math.min(1, e.t + dt / 1.1); const q = 1 - Math.pow(1 - e.t, 3); e.g.scale.y = Math.max(0.001, q); if (e.t >= 1) { e.g.scale.y = 1; grow.splice(i, 1); } }
  if (waterT) waterT.offset.x = (t / 9000) % 1;
  if (rainOn) { const a = rain.a; for (let i = 0; i < rain.n; i++) { const k = i * 6; a[k + 1] -= 45 * dt; a[k + 4] -= 45 * dt; if (a[k + 4] < 0) { const x = (Math.random() - .5) * 140, z = (Math.random() - .5) * 140; a.set([x, 50, z, x + 0.25, 48.4, z + 0.1], k); } } rain.geo.attributes.position.needsUpdate = true; }
  lms.forEach(({ g }) => g.userData.anim.forEach((f) => f(t, dt)));
  heroes.forEach(({ g }) => {
    const u = g.userData;
    if (u.boost > 0) { u.boost = Math.max(0, u.boost - dt / 1.6); applyCondition(g); }
    if (u.spawn != null) { u.spawn = Math.min(1, u.spawn + dt / 0.7); const e = 1 - Math.pow(1 - u.spawn, 3); g.scale.setScalar((u.base || 1) * (0.85 + 0.15 * e)); g.position.y = -2 * (1 - e); if (u.spawn >= 1) { g.scale.setScalar(u.base || 1); g.position.y = 0; u.spawn = null; } }
    g.traverse((o) => { if (o.userData.jet) o.scale.y = 1 + Math.sin(t / 180) * 0.15; });
  });
  for (let i = pulses.length - 1; i >= 0; i--) { const p = pulses[i]; p.t += dt / 1.6; p.ring.scale.setScalar(1 + p.t * 1.6); p.ring.material.opacity = 0.9 * (1 - p.t); if (p.t >= 1) { scene.remove(p.ring); pulses.splice(i, 1); } }
  renderer.render(scene, camera); if (onFrame) onFrame();
}

window.City3D = { setQuality, blockCell, setOverrides, blockType, markBlock, CFG: CITY_CFG, setGrowth, fitAll, init, sync, setLots, syncLandmarks, setPhase, setRain, fit, focus, zoomBy, panBy, zoomLevel, project, pulse, snapshot, snapshotCity, THREE };
window.dispatchEvent(new Event('city3d-ready'));
