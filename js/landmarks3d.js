/* Jejak Kota — landmark kota (patung, walikota, kampus, pesantren, pasar). Semua prosedural, statis, ringan. */
import * as THREE from 'three';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import * as K from './kit3d.js';
const { canvasTex, lotGround, makeCtx, wallBox, lamp, signBoard, mesh, B, C, gable, lm, sm } = K;

// ---------- gabung geometri: ratusan mesh kecil -> segelintir draw call ----------
export function freeze(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), buckets = new Map(), rm = [];
  g.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || !o.geometry.attributes.position) return;
    for (let p = o; p && p !== g; p = p.parent) if (p.userData.keep) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    geo.clearGroups(); geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, c: o.castShadow, r: o.receiveShadow, list: [] });
    buckets.get(key).list.push(geo); rm.push(o);
  });
  rm.forEach((o) => { o.parent.remove(o); o.geometry.dispose(); });
  buckets.forEach(({ mat, c, r, list }) => { const m = new THREE.Mesh(mergeGeometries(list, false), mat); m.castShadow = c; m.receiveShadow = r; g.add(m); });
}

// ---------- bahan & pembantu ----------
const SKIN = lm(0xd9a77c), DARK = lm(0x2c2f3c), WOOD = lm(0x8a5a36), STEEL = lm(0x8794a0, { flatShading: true });
const TRUNK = lm(0x6a4a30), LEAF1 = lm(0x3f8a4a, { flatShading: true }), LEAF2 = lm(0x4da259, { flatShading: true });
const shirts = new Map(), shirt = (c) => { if (!shirts.has(c)) shirts.set(c, lm(c)); return shirts.get(c); };
const flagTex = canvasTex(64, 42, (g) => { g.fillStyle = '#d62828'; g.fillRect(0, 0, 64, 21); g.fillStyle = '#f5f5f5'; g.fillRect(0, 21, 64, 21); });

function tr(g, x, z, s = 1) {
  C(0.16 * s, 0.22 * s, 1.3 * s, 6, TRUNK, x, 0, z, g);
  mesh(new THREE.IcosahedronGeometry(1.1 * s, 0), LEAF1, x, 2.0 * s, z, g);
  mesh(new THREE.IcosahedronGeometry(0.8 * s, 0), LEAF2, x + 0.15 * s, 2.9 * s, z + 0.1 * s, g);
}
function plate(ctx, text, w, x, y, z, ry = 0, bg = '#17503c', fs = 54) {
  const h = w * 0.28;
  const tx = canvasTex(512, 144, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 144); g.strokeStyle = '#e8b94a'; g.lineWidth = 8; g.strokeRect(4, 4, 504, 136);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + fs + 'px system-ui,sans-serif';
    while (g.measureText(text).width > 468 && fs > 16) { fs -= 2; g.font = '800 ' + fs + 'px system-ui,sans-serif'; }
    g.fillText(text, 256, 76);
  });
  const m = ctx.W(new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6 }), 0.35, 'lamp');
  return mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, ctx.g, { ry, cast: false });
}
function star(ctx, x, y, z, r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, rr = i % 2 ? r * 0.58 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  s.closePath();
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }), ctx.W(lm(0xe4b83c, { emissive: 0xffd070, emissiveIntensity: 0 }), 0.5, 'lamp'), x, y, z, ctx.g);
}
function cols(g, mat, xs, z, h, r = 0.26, y = 0) { xs.forEach((x) => { C(r, r, h, 10, mat, x, y, z, g); B(r * 2.6, 0.18, r * 2.6, mat, x, y + h, z, g); B(r * 2.4, 0.16, r * 2.4, mat, x, y, z, g); }); }
function dome(g, mat, r, x, y, z) { mesh(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat, x, y, z, g); }
function bench(g, x, z, ry) { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); B(1.8, 0.12, 0.5, WOOD, 0, 0.5, 0, b); B(1.8, 0.4, 0.1, WOOD, 0, 0.62, -0.24, b); B(0.1, 0.5, 0.4, DARK, -0.8, 0, 0, b); B(0.1, 0.5, 0.4, DARK, 0.8, 0, 0, b); }
function bike(g, x, z, ry, c = 0xc84a4a) {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
  [-0.45, 0.45].forEach((px) => { const w = mesh(new THREE.TorusGeometry(0.28, 0.04, 5, 12), DARK, px, 0.3, 0, b); w.rotation.y = Math.PI / 2; w.rotation.y = 0; w.rotation.x = 0; w.rotation.z = 0; });
  B(0.9, 0.06, 0.06, shirt(c), 0, 0.5, 0, b); B(0.06, 0.34, 0.06, shirt(c), 0.35, 0.5, 0, b); B(0.28, 0.06, 0.2, DARK, -0.3, 0.76, 0, b);
}
function car(g, c, x, z, ry, big = false) {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
  const L = big ? 3.4 : 1.8, H = big ? 1.5 : 0.5;
  B(L, H, big ? 1.4 : 0.9, shirt(c), 0, 0.2, 0, b); B(big ? 1.2 : 0.9, 0.42, big ? 1.3 : 0.8, lm(0x26304a), big ? L / 2 - 0.7 : -0.1, 0.2 + H, 0, b);
  [-1, 1].forEach((s) => [-1, 1].forEach((t) => C(0.22, 0.22, 0.12, 8, DARK, s * L * 0.32, 0.04, t * 0.46, b, { rx: Math.PI / 2 })));
}
function walker(g, anim, colr, ax, a, b, off, speed, phase = 0) {
  const w = new THREE.Group(); w.userData.keep = true; g.add(w);
  C(0.17, 0.2, 0.75, 6, shirt(colr), 0, 0.45, 0, w); C(0.09, 0.09, 0.45, 5, DARK, -0.07, 0, 0, w); C(0.09, 0.09, 0.45, 5, DARK, 0.07, 0, 0, w);
  mesh(new THREE.SphereGeometry(0.16, 8, 6), SKIN, 0, 1.38, 0, w); mesh(new THREE.SphereGeometry(0.17, 8, 4, 0, 6.3, 0, 1.3), DARK, 0, 1.4, 0, w);
  const st = { u: phase };
  anim.push((t, dt) => { st.u = (st.u + dt * speed / Math.abs(b - a)) % 2; const f = st.u, k = f < 1 ? f : 2 - f, p = a + (b - a) * k, fw = f < 1;
    if (ax === 'x') { w.position.set(p, Math.abs(Math.sin(t / 130)) * 0.05, off); w.rotation.y = fw === (b > a) ? Math.PI / 2 : -Math.PI / 2; } else { w.position.set(off, Math.abs(Math.sin(t / 130)) * 0.05, p); w.rotation.y = fw === (b > a) ? 0 : Math.PI; } });
}
function flag(g, anim, x, z, h) {
  C(0.05, 0.07, h, 6, lm(0xdddddd), x, 0, z, g); mesh(new THREE.SphereGeometry(0.1, 8, 6), lm(0xe4b83c), x, h + 0.05, z, g);
  const p = new THREE.Group(); p.position.set(x, h - 0.45, z); p.userData.keep = true; g.add(p);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.78), new THREE.MeshLambertMaterial({ map: flagTex, side: THREE.DoubleSide })); m.position.x = 0.62; m.castShadow = true; p.add(m);
  anim.push((t) => { p.rotation.y = Math.sin(t / 420 + x) * 0.28; });
}
function setup(type) { const g = new THREE.Group(), anim = [], ctx = makeCtx(g); g.userData = { reg: ctx.reg, anim, lm: type, stage: 0 }; return { g, anim, ctx }; }
function done(g, topY) { freeze(g); g.userData.topY = topY; return g; }
function lamps(ctx, pts, h) { pts.forEach(([x, z]) => lamp(ctx, x, z, h)); }

// ---------- PATUNG PENGEMBANG (di tengah kota) ----------
function buildStatue() {
  const { g, anim, ctx } = setup('statue'), stone = lm(0xc9c4b8), stone2 = lm(0xaaa59a), bronze = sm(0xa88a58, { metalness: 0.35, roughness: 0.6 });
  lotGround(g, 'plaza');
  B(5.4, 0.22, 5.4, stone2, 0, 0, 0, g); B(4.4, 0.22, 4.4, stone, 0, 0.22, 0, g); B(3.4, 0.22, 3.4, stone2, 0, 0.44, 0, g);
  B(2.2, 1.7, 2.2, stone, 0, 0.66, 0, g); B(2.5, 0.2, 2.5, stone2, 0, 2.36, 0, g);
  const pt = canvasTex(512, 256, (c) => {
    c.fillStyle = '#26262c'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#d4a84a'; c.lineWidth = 8; c.strokeRect(8, 8, 496, 240);
    c.fillStyle = '#f0d48a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 46px system-ui,sans-serif'; c.fillText('IQBAL ABDURRAHMAN', 256, 84); c.fillText('ILHAMI', 256, 140);
    c.fillStyle = '#c9c4b8'; c.font = '500 30px system-ui,sans-serif'; c.fillText('Pengembang Jejak Kota', 256, 205);
  });
  mesh(new THREE.PlaneGeometry(1.75, 0.88), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.5, metalness: 0.2 }), 0, 1.5, 1.012, g, { cast: false });
  const y0 = 2.55;
  B(0.3, 1.2, 0.32, bronze, -0.2, y0, 0, g); B(0.3, 1.2, 0.32, bronze, 0.2, y0, 0, g);
  B(0.9, 1.15, 0.46, bronze, 0, y0 + 1.2, 0, g); B(0.22, 0.85, 0.26, bronze, -0.58, y0 + 1.3, 0.05, g); B(0.22, 0.85, 0.26, bronze, 0.58, y0 + 1.3, 0.05, g); B(0.3, 0.3, 0.3, bronze, -0.44, y0 + 1.0, 0.16, g); B(0.3, 0.3, 0.3, bronze, 0.44, y0 + 1.0, 0.16, g);
  mesh(new THREE.SphereGeometry(0.31, 14, 10), bronze, 0, y0 + 2.6, 0, g); mesh(new THREE.SphereGeometry(0.34, 14, 8, 0, 6.3, 0, 1.7), sm(0x7a5a2a, { metalness: 0.3, roughness: 0.6 }), 0, y0 + 2.66, -0.04, g);
  const wm = lm(0x5aa8d8, { emissive: 0x2a5a88, emissiveIntensity: 0.3 });
  [[-4.4, -4.4], [4.4, -4.4], [-4.4, 4.4], [4.4, 4.4]].forEach(([x, z]) => { C(1.0, 1.1, 0.3, 14, stone2, x, 0, z, g); C(0.8, 0.8, 0.1, 14, wm, x, 0.3, z, g, { cast: false }); mesh(new THREE.SphereGeometry(0.18, 8, 6), lm(0xcfe8f5), x, 0.9, z, g); });
  [[-3.9, 0.5], [3.9, 0.5]].forEach(([x, z]) => bench(g, x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2));
  fence(g, -5.8, -5.8, -1.8, -5.8); fence(g, 1.8, -5.8, 5.8, -5.8); fence(g, -5.8, -5.8, -5.8, -1.8); fence(g, -5.8, 1.8, -5.8, 5.8); fence(g, 5.8, -5.8, 5.8, -1.8); fence(g, 5.8, 1.8, 5.8, 5.8); fence(g, -5.8, 5.8, -1.8, 5.8); fence(g, 1.8, 5.8, 5.8, 5.8);
  lamps(ctx, [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6], [-5.0, 0], [5.0, 0], [0, -5.0], [0, 5.0]], 2.8);
  tr(g, -4.6, -4.2, 0.8); tr(g, 4.6, -4.2, 0.8); tr(g, -4.6, 4.2, 0.8); tr(g, 4.6, 4.2, 0.8);
  signBoard(ctx, 'TAMAN IQBAL', 2.9, 6.1, 0, 2.4);
  walker(g, anim, 0x4a78c8, 'x', -4.8, 4.8, 3.6, 0.8); walker(g, anim, 0xd6a35a, 'z', -4.8, 4.8, -3.6, 0.7, 0.7); walker(g, anim, 0xc84a6a, 'x', 4.8, -4.8, -2.2, 0.9, 0.3);
  return done(g, 6.6);
}

// ---------- atap limas/perisai & pagar (dipakai bersama) ----------
const BRICK = lm(0x8a5a48), IRON = lm(0x23262f), roofMat = (c) => lm(c, { side: THREE.DoubleSide });
function hip(g, mat, w, d, h, x, y, z) {
  const a = w / 2, b = d / 2, xr = w >= d, r = Math.abs(w - d) / 2, c = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], p0 = xr ? [-r, h, 0] : [0, h, -r], p1 = xr ? [r, h, 0] : [0, h, r], T = [];
  const quad = (q0, q1, q2, q3) => T.push(...q0, ...q1, ...q2, ...q0, ...q2, ...q3), tri = (q0, q1, q2) => T.push(...q0, ...q1, ...q2);
  if (xr) { quad(c[3], c[2], p1, p0); quad(c[1], c[0], p0, p1); tri(c[0], c[3], p0); tri(c[2], c[1], p1); }
  else { quad(c[1], c[2], p1, p0); quad(c[3], c[0], p0, p1); tri(c[2], c[3], p1); tri(c[0], c[1], p0); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(T.length / 3 * 2), 2)); geo.computeVertexNormals();
  return mesh(geo, mat, x, y, z, g);
}
function fence(g, x0, z0, x1, z1) {
  const ax = Math.abs(x1 - x0) >= Math.abs(z1 - z0), len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.8)), st = len / n, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  for (let i = 0; i <= n; i++) { const t = i * st, x = ax ? x0 + Math.sign(x1 - x0) * t : x0, z = ax ? z0 : z0 + Math.sign(z1 - z0) * t; B(0.28, 1.0, 0.28, BRICK, x, 0, z, g); B(0.36, 0.1, 0.36, BRICK, x, 1.0, z, g); }
  if (ax) { B(len, 0.07, 0.07, IRON, mx, 0.3, z0, g); B(len, 0.07, 0.07, IRON, mx, 0.8, z0, g); for (let t = 0.3; t < len; t += 0.45) B(0.05, 0.8, 0.05, IRON, Math.min(x0, x1) + t, 0, z0, g); }
  else { B(0.07, 0.07, len, IRON, x0, 0.3, mz, g); B(0.07, 0.07, len, IRON, x0, 0.8, mz, g); for (let t = 0.3; t < len; t += 0.45) B(0.05, 0.8, 0.05, IRON, x0, 0, Math.min(z0, z1) + t, g); }
}
function parking(g, anim, x, z, cs, n, ry = 0) { for (let i = 0; i < n; i++) car(g, cs[i % cs.length], x + Math.cos(ry) * i * 1.25, z - Math.sin(ry) * i * 1.25, ry + Math.PI / 2); }
function clock(g, x, y, z, ry = 0, r = 0.55) { const c = mesh(new THREE.CylinderGeometry(r, r, 0.08, 20), lm(0xf5f0e0), x, y, z, g, { ry }); c.rotation.x = Math.PI / 2; c.rotation.z = ry; B(0.06, r * 1.4, 0.05, DARK, x, y - 0.05, z + 0.06, g); }

// ---------- GEDUNG WALIKOTA L1-3 (atap cokelat, menara jam, pagar, mobil polisi) ----------
function buildWalikota(L) {
  const { g, anim, ctx } = setup('walikota'), cream = 0xe3d5ba, roof = roofMat(0x6b3f2e), trim = lm(0xf0e8d4), gold = lm(0xd9a93a), grass = lm(0x4f8f48), flat = lm(0x8e949c);
  lotGround(g, 'paved');
  const police = [0xf4f4f4, 0xf4f4f4, 0x1b1d26, 0xf4f4f4];
  if (L === 1) {
    wallBox(ctx, 6.6, 3.2, 4.6, -0.6, 0, -1.4, cream, 4, 1, { lit: 0.9, arch: true, roof: 0x8e949c, seed: 3 });
    B(7.0, 0.22, 5.0, trim, -0.6, 3.2, -1.4, g); B(1.1, 0.5, 1.1, STEEL, -2, 3.42, -1.4, g); B(1.1, 0.5, 1.1, STEEL, -0.6, 3.42, -1.4, g);
    B(2.2, 0.16, 1.7, flat, 1.6, 2.5, 1.3, g); cols(g, trim, [0.8, 2.4], 1.9, 2.4, 0.12); B(2.6, 0.2, 2.6, lm(0xc4bfb2), 1.6, 0, 0.6, g);
    B(5.6, 0.1, 4.2, grass, -0.8, 0.05, 3.6, g, { cast: false }); flag(g, anim, 3.4, 3.2, 4.0); car(g, 0xf4f4f4, 3.6, 0.2, 0);
    signBoard(ctx, 'KANTOR WALIKOTA', -1.0, 5.0, 0, 3.0); tr(g, -5.0, 2.4, 0.7); tr(g, -5.2, -4.4, 0.8);
    lamps(ctx, [[-5.4, 5.2], [5.4, 5.2], [5.4, -5.0]], 2.6); walker(g, anim, 0x2a3a5a, 'x', -4.0, 4.0, 5.3, 0.7); walker(g, anim, 0xc84a6a, 'z', 4.6, 0.5, 4.6, 0.5);
    return done(g, 5.2);
  }
  const D = L === 2 ? { w: 8.2, h: 4.6, d: 4.8, c: 5, r: 2 } : { w: 6.2, h: 5.4, d: 5.0, c: 4, r: 2 }, z0 = -2.0, fz = z0 + D.d / 2;
  wallBox(ctx, D.w, D.h, D.d, 0, 0, z0, cream, D.c, D.r, { lit: 0.9, arch: true, roof: 0x6b3f2e, seed: 4 });
  B(D.w + 0.3, 0.22, D.d + 0.3, trim, 0, D.h, z0, g); hip(g, roof, D.w + 0.6, D.d + 0.6, L === 2 ? 1.9 : 2.1, 0, D.h + 0.2, z0);
  const nC = 4, sp = 1.25, xs = Array.from({ length: nC }, (_, i) => (i - (nC - 1) / 2) * sp), ch = D.h - 0.5, pw = (nC - 1) * sp + 1.6;
  B(pw + 0.8, 0.3, 1.8, trim, 0, 0, fz + 0.5, g); cols(g, trim, xs, fz + 1.1, ch, 0.2, 0.3); B(pw + 0.6, 0.4, 1.9, trim, 0, ch + 0.3, fz + 0.5, g); gable(pw + 0.8, 0.9, 1.9, trim, 0, ch + 0.7, fz + 0.5, g);
  for (let i = 0; i < 3; i++) B(pw + 1.2 - i * 0.3, 0.16, 0.5, trim, 0, i * 0.16, fz + 1.7 + i * 0.4, g);
  if (L === 3) [-1, 1].forEach((sd) => { const wx = sd * 4.5; wallBox(ctx, 3.4, 4.4, 4.6, wx, 0, z0 + 0.2, cream, 2, 2, { lit: 0.9, arch: true, roof: 0x6b3f2e, seed: 14 + sd }); B(3.7, 0.2, 4.9, trim, wx, 4.4, z0 + 0.2, g); hip(g, roof, 4.2, 5.4, 1.5, wx, 4.6, z0 + 0.2); B(0.5, 4.4, 0.3, trim, wx - sd * 1.55, 0, z0 + 2.65, g); });
  const tw = L === 2 ? 2.0 : 2.8, th = L === 2 ? 2.6 : 3.4, ty = D.h + 0.2;
  B(tw, th, tw, trim, 0, ty, z0, g); clock(g, 0, ty + th * 0.55, z0 + tw / 2 + 0.05, 0, tw * 0.28); clock(g, tw / 2 + 0.05, ty + th * 0.55, z0, Math.PI / 2, tw * 0.28);
  B(tw + 0.4, 0.2, tw + 0.4, trim, 0, ty + th, z0, g);
  if (L === 2) hip(g, roof, tw + 0.5, tw + 0.5, 1.8, 0, ty + th + 0.2, z0); else { dome(g, lm(0x9a6a44), tw * 0.62, 0, ty + th + 0.2, z0); C(0.05, 0.05, 1.2, 5, gold, 0, ty + th + 0.2 + tw * 0.62, z0, g); }
  const pz = fz + 2.8;
  fence(g, -5.8, pz, -1.0, pz); fence(g, 1.0, pz, 5.8, pz); fence(g, -5.8, pz, -5.8, z0 - 2.4); fence(g, 5.8, pz, 5.8, z0 - 2.4);
  B(11, 0.08, 3.8, lm(0x9a97a3), 0, 0.05, pz - 2.2, g, { cast: false });
  if (L === 3) { C(1.5, 1.6, 0.25, 16, trim, -3.8, 0, pz - 1.6, g); C(1.2, 1.2, 0.1, 16, lm(0x5aa8d8), -3.8, 0.25, pz - 1.6, g, { cast: false }); C(0.2, 0.3, 1.1, 8, trim, -3.8, 0.25, pz - 1.6, g); }
  parking(g, anim, L === 2 ? 2.2 : 2.4, pz - 0.9, police, 4); if (L === 3) parking(g, anim, 1.8, pz - 2.4, police, 4);
  [-1.6, 1.6].forEach((x) => flag(g, anim, x * 1.3, pz - 0.4, 3.4));
  plate(ctx, L === 2 ? 'GEDUNG WALIKOTA' : 'GEDUNG WALIKOTA', 3.4, 0, 0.9, pz + 0.18, 0, '#1d4f3a', 50);
  tr(g, -5.0, -4.6, 0.8); tr(g, 5.0, -4.6, 0.8); lamps(ctx, [[-5.4, pz + 0.4], [5.4, pz + 0.4], [-5.4, -5.0], [5.4, -5.0]], 2.6);
  walker(g, anim, 0x2a3a5a, 'x', -4.5, 4.5, pz + 0.7, 0.7); walker(g, anim, 0xc84a6a, 'x', 4.0, -4.0, pz - 3.0, 0.5, 0.6);
  return done(g, D.h + th + (L === 2 ? 2.2 : 3.4) + 0.6);
}

// ---------- KAMPUS UIN SUNAN KALIJAGA L1-3 (atap marun, aksen oranye, tugu emblem) ----------
function monument(ctx, g, x, z, s = 1) {
  B(2.6 * s, 0.35, 0.9 * s, lm(0x8a2a2a), x, 0, z, g); B(2.2 * s, 0.9 * s, 0.7 * s, lm(0x1f7d78), x, 0.35, z, g);
  const st = new THREE.Group(); st.position.set(x, 1.4 * s, z); st.scale.setScalar(s); g.add(st); const c2 = { ...ctx, g: st }; star(c2, 0, 0, 0, 0.9);
  plate(ctx, 'UIN SUNAN KALIJAGA', 2.1 * s, x, 0.8 * s, z + 0.37 * s, 0, '#8a2a2a', 44).scale.setScalar(1);
}
function buildKampus(L) {
  const { g, anim, ctx } = setup('kampus'), wall = 0xe9e3d3, maroon = roofMat(0x7a2a2e), orange = lm(0xd98b3a), white = lm(0xf4f1ea);
  lotGround(g, 'paved');
  const bld = (w, h, d, x, z, rows, cols_, seed) => { wallBox(ctx, w, h, d, x, 0, z, wall, cols_, rows, { lit: 0.85, arch: false, roof: 0x7a2a2e, seed }); B(w + 0.2, 0.2, d + 0.2, white, x, h, z, g); hip(g, maroon, w + 0.7, d + 0.7, 1.6, x, h + 0.2, z); [-1, 1].forEach((s) => B(0.4, h, 0.2, orange, x + s * (w / 2 - 0.2), 0, z + d / 2 + 0.02, g)); };
  if (L === 1) { bld(8.6, 4.6, 4.2, -0.4, -2.4, 2, 6, 5); B(2.0, 0.18, 1.3, lm(0x8a2a2a), -0.4, 2.3, 0.4, g); cols(g, white, [-1.2, 0.4], 0.8, 2.2, 0.1); flag(g, anim, 3.6, 1.8, 4.0); parking(g, anim, 1.6, 3.8, [0xc84a4a, 0x4a78c8, 0xe8e8e8], 3); bike(g, 4.2, 3.6, 0.3); bike(g, 4.8, 3.4, 0.2, 0x3a9a6a); bike(g, 5.2, 4.0, 0.2, 0xe8c040); monument(ctx, g, -3.8, 4.6, 0.8); }
  if (L === 2) { bld(3.4, 5.4, 3.6, 0, -3.0, 3, 3, 6); gable(4.2, 1.0, 1.0, white, 0, 4.6, -1.1, g); cols(g, white, [-1.2, -0.4, 0.4, 1.2], -0.9, 3.6, 0.16); bld(6.2, 4.6, 3.2, -4.0, -0.4, 2, 4, 7); bld(5.6, 4.6, 3.0, 4.0, 0.0, 2, 4, 8); B(10, 0.06, 1.4, lm(0xbab5a8), 0, 0.04, 2.6, g, { cast: false }); monument(ctx, g, -0.4, 4.6, 0.9); parking(g, anim, -4.6, 4.2, [0xe8e8e8, 0x4a78c8], 3); bike(g, 3.8, 4.2, 0.3); tr(g, 5.0, 4.8, 0.8); }
  if (L === 3) { bld(8.2, 6.2, 4.0, -0.4, -3.6, 3, 6, 9); const roofLabel = plate(ctx, 'UIN', 2.4, -0.4, 7.4, -1.15, 0, '#7a2a2e', 90); roofLabel.rotation.x = -0.7; roofLabel.position.set(-0.4, 7.3, -0.5); bld(3.6, 5.0, 3.6, -5.0, -0.6, 2, 3, 10); bld(4.0, 4.4, 3.0, 4.6, -3.0, 2, 3, 11);
    B(5.4, 0.06, 3.8, lm(0x4f9a4c), 3.6, 0.04, 2.4, g, { cast: false }); [[3.6, 0.5], [3.6, 4.2]].forEach(([x, z]) => B(5.4, 0.02, 0.06, white, x, 0.07, z, g, { cast: false })); B(0.06, 0.02, 3.8, white, 3.6, 0.07, 2.4, g, { cast: false });
    C(1.5, 1.6, 0.25, 16, white, -1.6, 0, 2.6, g); C(1.2, 1.2, 0.1, 16, lm(0x5aa8d8), -1.6, 0.25, 2.6, g, { cast: false }); monument(ctx, g, -1.6, 4.8, 0.9); parking(g, anim, -5.2, 2.4, [0xe8c040, 0xc84a4a, 0x4a78c8], 3, Math.PI / 2); }
  flag(g, anim, -5.4, 4.0, 3.8); tr(g, 5.2, 5.0, 0.7); tr(g, -5.4, -5.2, 0.8);
  lamps(ctx, [[-5.4, 5.2], [5.4, 5.2], [5.4, -5.2]], 2.6);
  walker(g, anim, 0x3a5aa0, 'x', -4.6, 4.6, 5.4, 0.7); walker(g, anim, 0xe8e0d0, 'x', 4.4, -4.4, 3.6, 0.9, 0.5); walker(g, anim, 0xd6a35a, 'z', 0.5, 4.5, 1.6, 0.6);
  return done(g, [0, 7.2, 8.2, 10.4][L]);
}

// ---------- PONDOK PESANTREN (lapangan tengah, asrama atap cokelat, gerbang hijau-emas, parkir motor/bus) ----------
function buildPesantren() {
  const { g, anim, ctx } = setup('pesantren'), cream = 0xefe4cc, brown = roofMat(0x7a4430), green = lm(0x2f7a58), gold = lm(0xd9a93a), white = lm(0xf2ead6);
  lotGround(g, 'pesantren');
  const dorm = (x, z, w, d) => { wallBox(ctx, w, 5.0, d, x, 0, z, cream, Math.max(3, Math.round(w / 1.2)), 2, { lit: 0.85, arch: false, roof: 0x7a4430, seed: 20 + Math.round(x) }); B(w + 0.2, 0.15, d + 0.2, white, x, 5.0, z, g); hip(g, brown, w + 0.8, d + 0.8, 1.7, x, 5.1, z); B(w - 0.4, 0.1, 0.5, lm(0xa8794e), x, 2.5, z + d / 2 + 0.25, g); };
  dorm(-3.6, -3.4, 5.0, 3.0); dorm(3.6, -3.4, 5.0, 3.0);
  [[-2.0, 0.9, 5.6], [3.0, 0.9, 4.2]].forEach(([x, z, w]) => { hip(g, brown, w, 1.5, 0.7, x, 2.4, z); cols(g, white, [x - w / 2 + 0.4, x - w / 4, x, x + w / 4, x + w / 2 - 0.4].filter((_, i) => i % 1 === 0), z + 0.6, 2.4, 0.1); });
  B(2.0, 0.04, 2.0, lm(0xb9b2a8), 0, 0.04, 2.2, g, { cast: false }); flag(g, anim, 0, 2.2, 5.2);
  B(4.0, 0.05, 3.0, lm(0x3f8a6a), -3.9, 0.04, 3.2, g, { cast: false }); B(3.6, 0.02, 0.05, white, -3.9, 0.07, 3.2, g, { cast: false }); C(0.05, 0.05, 2.4, 5, DARK, -5.4, 0, 3.2, g); B(0.5, 0.4, 0.05, white, -5.3, 2.0, 3.2, g);
  fence(g, -5.8, -5.6, 5.8, -5.6); fence(g, -5.8, -5.6, -5.8, 5.6); fence(g, 5.8, -5.6, 5.8, 5.6); fence(g, 1.6, 5.6, 5.8, 5.6);
  cols(g, lm(0xc8a24a), [-4.6, -2.4], 5.2, 3.2, 0.32); B(3.4, 0.7, 0.8, green, -3.5, 3.2, 5.2, g); dome(g, gold, 0.55, -3.5, 3.9, 5.2); B(2.6, 0.12, 0.9, gold, -3.5, 3.1, 5.2, g);
  plate(ctx, 'PONDOK PESANTREN', 3.0, -3.5, 3.55, 5.64, 0, '#17503c', 50);
  for (let i = 0; i < 7; i++) bike(g, 2.0 + (i % 4) * 0.8, 3.4 + Math.floor(i / 4) * 0.9, 1.4, [0xc84a4a, 0x2a6ab8, 0x222222, 0xe8e8e8][i % 4]);
  car(g, 0xe8c040, 4.2, 1.5, Math.PI / 2, true); car(g, 0xe8c040, 3.2, 5.0, 0, true);
  tr(g, -5.2, -5.0, 0.8); tr(g, 5.4, 5.0, 0.8); tr(g, -5.2, 1.0, 0.7);
  lamps(ctx, [[-2.0, 4.8], [5.4, 5.2], [-5.4, -5.2], [5.4, -5.2]], 2.5);
  [[0xf0f0f0, 'x', -4.4, 4.4, 2.0, 0.7, 0], [0x3a5a9a, 'x', 3.6, -3.6, 2.6, 0.8, 0.4], [0xf0f0f0, 'z', -3.0, 3.0, 0, 0.5, 0], [0x3a9a6a, 'z', 4.5, -1.0, -0.6, 0.6, 0.8], [0xf0f0f0, 'x', -3, 3, 1.1, 0.5, 0.2], [0xc8d8f0, 'z', 2.5, -2.5, -1.6, 0.5, 0.3], [0xf0f0f0, 'x', 1, 5, 4.2, 0.4, 0.5], [0x3a5a9a, 'z', -2, 3, 1.4, 0.6, 0.9]].forEach(([c, ax, a, b, off, sp, ph]) => walker(g, anim, c, ax, a, b, off, sp, ph));
  return done(g, 6.8);
}

// ---------- PASAR TRADISIONAL ----------
function buildPasar() {
  const { g, anim, ctx } = setup('pasar'), rc = [0x7f93a8, 0x8a4a34, 0x7f93a8, 0x8a4a34], crate = [0xc83a2a, 0xe89a30, 0x4aa04a, 0xe8c840];
  lotGround(g, 'paved');
  wallBox(ctx, 9.2, 3.8, 3.6, 0, 0, -3.6, 0xd7b98a, 5, 1, { lit: 0.8, arch: false, roof: 0xb89868, seed: 31 });
  hip(g, roofMat(0x7a3f30), 10.4, 4.6, 2.2, 0, 3.8, -3.6); B(3.2, 0.2, 1.2, shirt(0xc84a3a), 0, 2.7, -1.5, g);
  plate(ctx, 'PASAR', 3.0, 0, 3.0, -1.78, 0, '#8a3a1e', 70).position.y = 3.2;
  const bm = new THREE.MeshBasicMaterial({ color: 0x70758a }); ctx.reg.bulbs.push(bm);
  [[-3.5, 0.6], [-1.1, 0.6], [1.1, 0.6], [3.5, 0.6], [-3.5, 3.2], [-1.1, 3.2], [1.1, 3.2], [3.5, 3.2]].forEach(([x, z], i) => {
    const s = new THREE.Group(); s.position.set(x, 0, z); g.add(s);
    B(1.9, 0.75, 1.1, WOOD, 0, 0, 0, s); [-0.9, 0.9].forEach((px) => B(0.07, 2.3, 0.07, DARK, px, 0, -0.5, s)); [-0.9, 0.9].forEach((px) => B(0.07, 2.0, 0.07, DARK, px, 0, 0.5, s));
    mesh(new THREE.BoxGeometry(2.3, 0.07, 1.5), shirt(rc[i % 4]), 0, 2.3, 0, s, { rx: -0.14 });
    for (let k = 0; k < 3; k++) B(0.42, 0.28, 0.42, shirt(crate[(i + k) % 4]), -0.6 + k * 0.6, 0.75, 0, s);
  });
  for (let i = 0; i < 14; i++) { const x = -5 + i * 0.77, y = 2.95 - Math.sin(i / 13 * Math.PI) * 0.35; mesh(new THREE.SphereGeometry(0.1, 6, 5), bm, x, y, 1.9, g, { cast: false }); }
  cols(g, lm(0x6a4a30), [-3.4, 3.4], 5.2, 2.8, 0.14); B(8.4, 0.2, 0.3, lm(0x6a4a30), 0, 2.8, 5.2, g);
  plate(ctx, 'PASAR TRADISIONAL', 3.8, 0, 3.15, 5.35, 0, '#8a3a1e', 54);
  car(g, 0x4a78c8, 5.1, -0.4, 0, true); bike(g, -5.0, 4.4, 0.4, 0xe8c040); bike(g, -4.4, 4.5, 0.3);
  lamps(ctx, [[-5.4, 5.4], [5.4, 5.4], [-5.4, -5.4], [5.4, -5.4]], 2.5);
  walker(g, anim, 0xd6a35a, 'x', -4.8, 4.8, 1.9, 0.6); walker(g, anim, 0xc84a6a, 'x', 4.4, -4.4, 4.4, 0.7, 0.4); walker(g, anim, 0x3a9a6a, 'z', 4.8, 0.4, -0.2, 0.6); walker(g, anim, 0x4a78c8, 'x', -2, 3, 2.5, 0.5, 0.9);
  return done(g, 5.6);
}

export const LM_TYPES = {
  statue: { build: () => buildStatue(), label: 'Patung Iqbal', leveled: false },
  walikota: { build: buildWalikota, label: 'Gedung Walikota', leveled: true },
  kampus: { build: buildKampus, label: 'Kampus UIN Suka', leveled: true },
  pesantren: { build: () => buildPesantren(), label: 'Pondok Pesantren', leveled: false },
  pasar: { build: () => buildPasar(), label: 'Pasar Tradisional', leveled: false },
};
export function buildLandmark(type, L = 1) { return LM_TYPES[type].build(L); }

// ---------- BANGUNAN KEBIASAAN: GYM & MAKAN SEHAT (model 3D, kena efek kondisi) ----------
function heroCtx(g) { const ctx = makeCtx(g); g.userData.reg = ctx.reg; lotGround(g, 'built'); return ctx; }
function fenceLot(g) { fence(g, -5.6, 5.4, -1.3, 5.4); fence(g, 1.3, 5.4, 5.6, 5.4); fence(g, -5.6, 5.4, -5.6, -1.0); fence(g, 5.6, 5.4, 5.6, -1.0); }
function terrace(ctx, w, d, y, z) { const T = ctx.T, g = ctx.g, m = T(lm(0x6b6e7a)); B(w + 0.4, 0.25, d + 0.4, m, 0, y, z, g); [[0, -d / 2], [0, d / 2]].forEach(([x, dz]) => B(w + 0.3, 0.55, 0.08, m, x, y + 0.25, z + dz, g)); [-w / 2, w / 2].forEach((x) => B(0.08, 0.55, d, m, x, y + 0.25, z, g)); }
function bodyL(ctx, L, color, accent, seed) { // badan modern 2 lantai (L2) / tinggi (L3)
  const T = ctx.T, g = ctx.g, D = L === 2 ? { w: 6.2, h: 6.2, d: 5, r: 2 } : { w: 6.6, h: 10.2, d: 5.4, r: 4 };
  wallBox(ctx, D.w, D.h, D.d, 0, 0, -1.0, color, 3, D.r, { lit: 1, arch: false, roof: 0x5a5d68, seed });
  B(D.w + 0.2, 0.22, D.d + 0.2, T(lm(0x5a5d68)), 0, D.h, -1.0, g);
  B(0.5, D.h, 0.3, T(lm(accent)), -D.w / 2 + 0.25, 0, D.d / 2 - 1.0 + 0.1, g); B(D.w + 0.3, 0.3, 0.2, T(lm(accent)), 0, D.h * 0.48, D.d / 2 - 1.0 + 0.1, g);
  B(2.8, 0.28, 1.5, T(lm(accent)), 0, 2.7, D.d / 2 - 1.0 + 0.7, g); [-1.2, 1.2].forEach((x) => C(0.1, 0.1, 2.7, 6, T(lm(0x3a3d48)), x, 0, D.d / 2 - 1.0 + 1.35, g));
  fenceLot(g); lamp(ctx, -5.4, 5.2, 2.2); lamp(ctx, 5.4, 5.2, 2.2); lamp(ctx, 0, 5.2, 2.2); tr(g, -4.6, 3.6, 0.7); tr(g, 4.6, 3.6, 0.7);
  return D;
}
export function buildGym(g, L) {
  const ctx = heroCtx(g), T = ctx.T;
  if (L === 1) {
    wallBox(ctx, 5.4, 3.4, 4.4, 0, 0, -0.6, 0xa5604a, 3, 1, { lit: 0.9, arch: false, roof: 0x8a7a68, seed: 41 }); B(5.8, 0.2, 4.8, T(lm(0x8a7a68)), 0, 3.4, -0.6, g); B(1.1, 0.5, 1.1, STEEL, -1, 3.6, -0.6, g);
    plate(ctx, 'GYM', 1.9, 0, 2.5, 1.65, 0, '#3a3f4a', 80); B(1.6, 0.25, 1.2, T(lm(0xb9b2a8)), 0, 0, 2.2, g); bench(g, -3.4, 3.2, 0); tr(g, 4.4, 2.6, 0.9); flag(g, [], -5.2, 3.8, 3.2); lamp(ctx, 5.0, 5.0, 2.2);
    g.userData.topY = 5.2; return;
  }
  const D = bodyL(ctx, L, L === 2 ? 0x6b6e7a : 0xcdbb98, 0xd9822a, 42 + L);
  plate(ctx, L === 2 ? 'FITNESS' : 'MEGA GYM', L === 2 ? 2.6 : 2.8, 0, L === 2 ? 3.2 : 4.6, 1.72, 0, L === 2 ? '#8a4a1e' : '#7a2a2e', 60);
  if (L === 3) { terrace(ctx, 6.6, 5.4, 10.2, -1.0); plate(ctx, 'MEGA GYM', 2.6, 3.32, 6.8, -0.4, Math.PI / 2, '#7a2a2e', 56); plate(ctx, 'ATHLETIC COMPLEX', 3.4, 3.33, 8.6, -0.4, Math.PI / 2, '#7a2a2e', 44); C(1.0, 1.1, 0.25, 14, T(lm(0xc9c4b8)), -3.6, 0, 4.0, g); }
  g.userData.topY = L === 2 ? 7.4 : 12.0;
}
export function buildMakan(g, L) {
  const ctx = heroCtx(g), T = ctx.T, wood = T(lm(0x8a5a36)), brown = roofMat(0x7a4430);
  if (L === 1) {
    [[-2.2, -1.8], [2.2, -1.8], [-2.2, 1.4], [2.2, 1.4]].forEach(([x, z]) => B(0.25, 2.6, 0.25, wood, x, 0, z, g)); B(4.8, 0.12, 3.8, T(lm(0xb9a98a)), 0, 0, -0.2, g); B(4.6, 2.4, 0.15, wood, 0, 0.2, -1.8, g);
    hip(g, brown, 5.6, 4.6, 1.5, 0, 2.6, -0.2); hip(g, roofMat(0x8f9aa6), 5.6, 2.4, 0.9, 0, 2.7, 1.0);
    plate(ctx, 'WARUNG MAKAN', 3.4, 0, 2.0, 1.55, 0, '#6a4a2a', 52); B(3.0, 0.9, 0.8, wood, -0.4, 0.12, -0.9, g); B(1.3, 0.6, 0.7, T(lm(0xcfe8f5)), 1.4, 0.12, -1.0, g);
    [[-1.4, 0.8], [1.4, 0.9]].forEach(([x, z]) => { B(1.5, 0.1, 0.7, wood, x, 0.8, z, g); B(0.1, 0.8, 0.1, wood, x - 0.6, 0, z, g); B(0.1, 0.8, 0.1, wood, x + 0.6, 0, z, g); });
    C(0.3, 0.3, 0.8, 8, T(lm(0x3a5a4a)), 3.6, 0, 3.4, g); tr(g, 4.6, 1.0, 0.9); flag(g, [], -5.2, 3.8, 3.2); lamp(ctx, 5.0, 5.0, 2.2);
    g.userData.topY = 4.2; return;
  }
  const D = bodyL(ctx, L, L === 2 ? 0x6b6e7a : 0xcdbb98, 0xd9822a, 52 + L);
  B(1.3, D.h * 0.98, 0.3, T(lm(0xa5604a)), D.w / 2 - 0.9, 0, D.d / 2 - 1.0 + 0.12, g);
  plate(ctx, L === 2 ? 'RUMAH MAKAN' : 'RESTORAN', L === 2 ? 3.0 : 2.8, 0, L === 2 ? 3.2 : 4.6, 1.72, 0, L === 2 ? '#8a4a1e' : '#7a2a2e', 54);
  if (L === 3) {
    terrace(ctx, 6.6, 5.4, 10.2, -1.0); hip(g, brown, 5.0, 3.6, 1.9, -0.4, 10.6, -1.4); hip(g, brown, 3.0, 2.4, 1.5, 1.4, 10.6, -0.2);
    [[-2.9, -3.2], [1.8, -3.2], [2.6, 0.9], [-2.9, 0.4]].forEach(([x, z]) => mesh(new THREE.ConeGeometry(0.28, 1.7, 4), brown, x, 12.3, z, g, { ry: Math.PI / 4 }));
    hip(g, brown, 2.4, 1.9, 1.1, 0, 2.95, 2.0); plate(ctx, 'RESTORAN', 2.6, 3.32, 6.8, -0.4, Math.PI / 2, '#7a2a2e', 54); plate(ctx, 'RESTORAN', 2.6, 3.33, 8.8, -0.4, Math.PI / 2, '#7a2a2e', 54);
    hip(g, brown, 1.8, 1.8, 1.2, 4.4, 2.2, 3.4); [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(([x, z]) => B(0.1, 2.2, 0.1, wood, 4.4 + x, 0, 3.4 + z, g));
  }
  g.userData.topY = L === 2 ? 7.4 : 13.4;
}

// ---------- empat kebiasaan baru: Hotel (tidur), Bank (menabung), Rumah Amal (sedekah), Kolam Renang (berenang) ----------
const CARS = [0x6a7f8a, 0x8a5a36, 0xb8bcc4, 0x3a4a6a];
function frontLot(ctx, L, n = 2) { const g = ctx.g; lamp(ctx, -5.4, 5.2, 2.2); lamp(ctx, 5.4, 5.2, 2.2); tr(g, -4.6, 3.6, 0.7); tr(g, 4.6, 3.6, 0.7); if (L >= 2) { fenceLot(g); parking(g, [], -4.6, 4.6, CARS, n, 0); } }
export function buildHotel(g, L) {
  const ctx = heroCtx(g), T = ctx.T;
  if (L === 1) {
    B(4.8, 2.7, 3.8, T(lm(0x8a5a44)), 0, 0, -0.4, g); B(5.2, 0.25, 4.2, T(lm(0x55585f)), 0, 2.7, -0.4, g); B(1.0, 0.5, 1.0, T(lm(0xcfd3d8)), 1.2, 2.95, -1.0, g);
    B(1.0, 1.6, 0.12, T(lm(0x6a8fb0)), 0, 0, 1.55, g); [-1.5, 1.5].forEach((x) => B(0.8, 0.8, 0.1, T(lm(0xffd98a)), x, 1.0, 1.55, g)); plate(ctx, 'HOTEL', 1.6, 0, 2.2, 1.6, 0, '#e8e4dc', 48); flag(g, [], -5.0, 3.6, 3.0); tr(g, 4.4, 2.8, 0.9); lamp(ctx, 4.6, 4.8, 2.2);
    g.userData.topY = 4.2; return;
  }
  const D = bodyL(ctx, L, L === 2 ? 0x5d606b : 0xd9c7a8, 0xc9763a, 60 + L);
  plate(ctx, L === 2 ? 'HOTEL' : 'GRAND HOTEL', L === 2 ? 2.4 : 3.2, 0, L === 2 ? 3.3 : 5.0, 1.72, 0, '#7a4a22', 54);
  if (L === 3) { terrace(ctx, 6.6, 5.4, 10.2, -1.0); C(1.0, 1.1, 0.35, 16, T(lm(0x8aa8c0)), 0, 0, 4.4, g); C(0.12, 0.12, 0.9, 6, T(lm(0xdde8f2)), 0, 0.35, 4.4, g); plate(ctx, 'HOTEL MEWAH', 2.6, 3.34, 3.6, -1.0, Math.PI / 2, '#7a2a2e', 48); }
  parking(g, [], -4.6, 4.6, CARS, 2, 0); g.userData.topY = L === 2 ? 7.2 : 11.6;
}
export function buildBank(g, L) {
  const ctx = heroCtx(g), T = ctx.T, stone = T(lm(0xd6c9a8)), roof = roofMat(0x6a5a48);
  if (L === 1) {
    B(5.0, 2.6, 3.8, T(lm(0x8a6a50)), 0, 0, -0.4, g); [-1.8, -0.6, 0.6, 1.8].forEach((x) => C(0.22, 0.22, 2.6, 10, stone, x, 0, 1.7, g)); hip(g, roof, 5.8, 4.8, 1.6, 0, 2.6, 0.0);
    plate(ctx, 'BANK', 1.8, 0, 2.2, 1.95, 0, '#5a4a2a', 52); B(0.8, 1.3, 0.5, T(lm(0x6a7f8a)), 3.0, 0, 1.2, g); flag(g, [], -5.0, 3.6, 3.0); tr(g, 4.4, 3.0, 0.9); lamp(ctx, 4.8, 4.8, 2.2);
    g.userData.topY = 4.6; return;
  }
  const D = bodyL(ctx, L, L === 2 ? 0xb0a58a : 0xd6c9a8, 0xd4a94a, 70 + L);
  plate(ctx, L === 2 ? 'BANK' : 'MEGA BANK', L === 2 ? 2.0 : 3.0, 0, L === 2 ? 3.3 : 5.0, 1.72, 0, '#5a4a2a', 54);
  dome(g, T(lm(L === 2 ? 0x7a6048 : 0xa88a58)), L === 2 ? 1.3 : 1.9, 0, D.h + 0.2, -1.0); if (L === 3) { C(0.05, 0.05, 1.0, 6, T(lm(0xd4a94a)), 0, D.h + 1.9, -1.0, g); [-1.8, 0, 1.8].forEach((x) => C(0.22, 0.22, 6.5, 10, stone, x, 0, 3.6, g)); C(1.0, 1.1, 0.35, 16, T(lm(0x8aa8c0)), 0, 0, 4.6, g); }
  parking(g, [], -4.6, 4.6, CARS, 2, 0); g.userData.topY = L === 2 ? 8.4 : 13.4;
}
export function buildCharity(g, L) {
  const ctx = heroCtx(g), T = ctx.T, wood = T(lm(0x8a5a36)), roof = roofMat(0x6a5a48);
  if (L === 1) {
    B(4.4, 2.4, 3.6, T(lm(0x9a5a44)), 0, 0, -0.6, g); hip(g, roof, 5.2, 4.4, 1.8, 0, 2.4, -0.6); B(4.4, 0.15, 1.8, wood, 0, 0.1, 1.5, g); [-2.0, 2.0].forEach((x) => B(0.18, 2.0, 0.18, wood, x, 0, 2.3, g)); hip(g, roofMat(0x7a6048), 4.8, 2.2, 0.8, 0, 2.1, 1.7);
    plate(ctx, 'RUMAH AMAL', 2.6, 0, 2.7, 1.3, 0, '#6a4a2a', 50); B(0.9, 0.9, 0.8, T(lm(0xd9b38a)), 3.4, 0, 2.4, g); tr(g, -4.4, 3.0, 0.9); lamp(ctx, 4.8, 4.8, 2.2); flag(g, [], -5.0, 4.0, 3.0);
    g.userData.topY = 4.6; return;
  }
  const D = bodyL(ctx, L, L === 2 ? 0x9a6a46 : 0xcdbb98, 0x8a5a36, 80 + L);
  hip(g, roof, D.w + 1.0, D.d + 0.8, L === 2 ? 1.8 : 2.2, 0, D.h + 0.2, -1.0); plate(ctx, L === 2 ? 'RUMAH AMAL' : 'RUMAH AMAL RAYA', L === 2 ? 2.8 : 3.6, 0, L === 2 ? 3.3 : 5.0, 1.72, 0, '#6a4a2a', 50);
  if (L === 3) { hip(g, roof, 2.6, 2.2, 1.4, 3.6, D.h * 0.55, -0.4); [[3.6, 3.6], [4.6, 3.0]].forEach(([x, z]) => tr(g, x, z, 0.9)); }
  parking(g, [], -4.6, 4.6, [0xc9c3b0, 0x8a5a36], 2, 0); g.userData.topY = L === 2 ? 9.2 : 13.6;
}
export function buildPool(g, L) {
  const ctx = heroCtx(g), T = ctx.T, tile = T(lm(0xcfe8f5)), water = T(lm(0x3da5d9));
  const pool = (w, d, x, z) => { B(w + 0.8, 0.3, d + 0.8, tile, x, 0, z, g); B(w, 0.12, d, water, x, 0.3, z, g); for (let i = 1; i < 4; i++) B(w, 0.06, 0.06, T(lm(i % 2 ? 0xe8553a : 0xffffff)), x, 0.45, z - d / 2 + (d / 4) * i, g); };
  if (L === 1) {
    pool(5.4, 3.4, 0.4, 1.4); B(3.6, 2.4, 2.4, T(lm(0x6a9fb8)), -1.2, 0, -2.6, g); hip(g, roofMat(0x4a6a80), 4.2, 3.0, 1.1, -1.2, 2.4, -2.6); plate(ctx, 'KOLAM RENANG', 3.0, 0, 1.9, -1.2, 0, '#1c5a7a', 46);
    [[3.4, 3.8]].forEach(([x, z]) => { B(0.9, 0.12, 2.0, T(lm(0xf2f2f2)), x, 0.3, z - 0.5, g); }); tr(g, 4.6, -2.2, 0.9); flag(g, [], -5.0, 3.8, 3.0); lamp(ctx, 4.8, 4.8, 2.2);
    g.userData.topY = 3.8; return;
  }
  if (L === 2) {
    B(6.4, 3.6, 3.0, T(lm(0x6a9fb8)), -0.0, 0, -3.2, g); B(6.8, 0.25, 3.4, T(lm(0x4a6a80)), 0, 3.6, -3.2, g); plate(ctx, 'KOLAM RENANG', 3.4, 0, 2.6, -1.6, 0, '#1c5a7a', 46);
    pool(7.2, 3.8, 0, 2.2); [[-3.6, 1.4], [3.6, 1.4]].forEach(([x, z]) => B(0.7, 0.14, 1.6, T(lm(0xf2f2f2)), x, 0.3, z, g)); fenceLot(g); lamp(ctx, -5.4, 5.2, 2.2); lamp(ctx, 5.4, 5.2, 2.2); tr(g, -4.8, -0.6, 0.8); tr(g, 4.8, -0.6, 0.8);
    g.userData.topY = 5.4; return;
  }
  B(7.4, 4.6, 3.2, T(lm(0xd8e4ec)), 0, 0, -3.4, g); B(7.8, 0.3, 3.6, T(lm(0x4a6a80)), 0, 4.6, -3.4, g); plate(ctx, 'AQUATIC CENTER', 4.0, 0, 3.4, -1.7, 0, '#1c5a7a', 44);
  pool(8.0, 4.4, 0, 2.2); mesh(new THREE.CylinderGeometry(4.6, 4.6, 2.6, 24, 1, true, 0, Math.PI), T(new THREE.MeshLambertMaterial({ color: 0xbfe4f5, transparent: true, opacity: 0.4, side: THREE.DoubleSide })), 0, 0.3, 2.2, g, { ry: Math.PI / 2 });
  C(0.2, 0.2, 5.2, 8, T(lm(0xe8553a)), 4.6, 0, -0.2, g); B(1.0, 0.3, 1.0, T(lm(0xf2f2f2)), 4.6, 5.2, -0.2, g); B(0.5, 0.2, 3.0, T(lm(0xe8553a)), 4.6, 4.0, 1.4, g, { rx: -0.6 });
  fenceLot(g); lamp(ctx, -5.4, 5.2, 2.2); lamp(ctx, 5.4, 5.2, 2.2); tr(g, -5.0, -0.2, 0.8); g.userData.topY = 7.4;
}
