/* Jejak Kota — prototipe Tahap 1 (UI). Logika ada di logic.js */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'jejakkota.v1';
// confirm() diblokir di iframe/artifact: pakai ketuk-dua-kali untuk aksi tak bisa dibatalkan
const ask = (b) => { if (b.dataset.armed) return true; b.dataset.armed = 1; const t = b.textContent; b.textContent = 'Ketuk lagi untuk yakin'; setTimeout(() => { delete b.dataset.armed; b.textContent = t; }, 3500); return false; };
const MAX_HABITS = 6;
// Hari aktif = jumlah hari berbeda yang punya check-in. Menentukan wilayah kota yang terbuka.
const activeDays = () => { const set = new Set(); S.habits.forEach((h) => Object.keys(h.checkins).forEach((k) => set.add(k))); return set.size; };
const lotsOpen = () => activeDays() >= window.City3D.CFG.lotsDay;
const maxH = () => (lotsOpen() ? MAX_HABITS : 3);

// Keluarga bangunan. Model 3D-nya ada di city3d.js (BUILDERS). Tambah keluarga baru = tambah builder + satu baris di sini.
const FAM = {
  ibadah:  { label: 'Ibadah',  bld: 'Masjid',        remind: 'Warga masjid menunggumu' },
  belajar: { label: 'Belajar', bld: 'Perpustakaan', remind: 'Warga perpustakaan menunggumu' },
  olahraga: { label: 'Olahraga', bld: 'Gym', remind: 'Warga gym menunggumu' },
  makansehat: { label: 'Makan sehat', bld: 'Rumah Makan', remind: 'Warga rumah makan menunggumu' },
  tidur: { label: 'Tidur cukup', bld: 'Hotel', remind: 'Tamu hotel menunggumu' },
  tabung: { label: 'Menabung', bld: 'Bank', remind: 'Nasabah bank menunggumu' },
  sedekah: { label: 'Sedekah', bld: 'Rumah Amal', remind: 'Warga rumah amal menunggumu' },
  renang: { label: 'Berenang', bld: 'Kolam Renang', remind: 'Perenang menunggumu' },
};
// Tata kota: 4x4 lahan di pusat. HABIT_CELLS khusus kebiasaan; sisanya landmark/lahan kosong.
const HABIT_CELLS = [[1, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2]];
const DEFAULT_LM = { '0,0': 'statue', '-1,0': 'walikota', '-1,-1': 'kampus', '2,0': 'pesantren', '-1,1': 'pasar' };
const LM_INFO = {
  statue: ['🗿', 'Patung Iqbal', 'Patung pengembang Jejak Kota di tengah taman kota.'],
  walikota: ['🏛️', 'Gedung Walikota', 'Tumbuh dari Lv 1 ke 3 seiring total hari check-in seluruh kebiasaanmu.'],
  kampus: ['🎓', 'Kampus UIN Suka', 'Tumbuh dari Lv 1 ke 3 seiring total hari check-in seluruh kebiasaanmu.'],
  pesantren: ['🕌', 'Pondok Pesantren', 'Kompleks asrama di samping masjid.'],
  pasar: ['🧺', 'Pasar Tradisional', 'Pasar ramai dengan lapak, lampu gantung, dan truk.'],
};
const ALL_CELLS = []; for (let x = -1; x <= 2; x++) for (let z = -1; z <= 2; z++) ALL_CELLS.push([x, z]);
const ck = (c) => c.join(), pc = (k) => k.split(',').map(Number);
const isHabitCell = (k) => HABIT_CELLS.some((c) => ck(c) === k);
const PRESETS = [
  { name: 'Salat Subuh berjamaah', family: 'ibadah', reminder: '04:45' },
  { name: 'Mengaji 10 menit', family: 'ibadah', reminder: '19:30' },
  { name: 'Membaca 20 menit', family: 'belajar', reminder: '20:00' },
  { name: 'Menulis 50 kata', family: 'belajar', reminder: '21:00' },
  { name: 'Belajar 1 jam', family: 'belajar', reminder: '16:00' },
  { name: 'Olahraga 30 menit', family: 'olahraga', reminder: '17:00' },
  { name: 'Push-up 20 kali', family: 'olahraga', reminder: '06:00' },
  { name: 'Sarapan ada protein dan sayur', family: 'makansehat', reminder: '07:00' },
  { name: 'Makan sayur atau buah', family: 'makansehat', reminder: '12:30' },
  { name: 'Bawa bekal dari rumah', family: 'makansehat', reminder: '06:30' },
  { name: 'Minum air putih cukup', family: 'makansehat', reminder: '10:00' },
  { name: 'Tidur sebelum jam 22.00', family: 'tidur', reminder: '21:30' },
  { name: 'Tidur 7 jam', family: 'tidur', reminder: '22:00' },
  { name: 'Menabung Rp5.000 hari ini', family: 'tabung', reminder: '20:00' },
  { name: 'Catat pengeluaran hari ini', family: 'tabung', reminder: '21:00' },
  { name: 'Sedekah hari ini', family: 'sedekah', reminder: '07:00' },
  { name: 'Sedekah Jumat', family: 'sedekah', reminder: '10:00' },
  { name: 'Berenang 20 menit', family: 'renang', reminder: '16:00' },
  { name: 'Berenang 2 kali seminggu', family: 'renang', reminder: '07:00' },
  { name: 'Jalan kaki 5.000 langkah', family: 'olahraga', reminder: '16:30' },
];
const ICON = {
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  share: '<circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="6" r="2.6"/><circle cx="18" cy="18" r="2.6"/><path d="M8.3 10.8l7.4-3.6M8.3 13.2l7.4 3.6"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  city: '<path d="M3 21V9l6-4v16M9 21V3l7 4v14M16 21v-9l5 3v6M3 21h18"/>',
  gallery: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
  jeda: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  add: '<path d="M12 5v14M5 12h14"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  toggle: '<path d="M6 15l6-6 6 6"/>',
  zin: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M11 8v6M8 11h6"/>',
  zout: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M8 11h6"/>',
};
const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;

// ---------- state (localStorage) + foto (IndexedDB) ----------
const defState = () => ({ v: 1, seed: (Math.random() * 1e9) | 0, lm: { ...DEFAULT_LM }, trash: [], onboarded: false, name: '', dayStartHour: 0, sim: 0, habits: [], jeda: [], notified: {} });
let S = defState();
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(defState(), JSON.parse(raw)); } catch (e) {}
(function migrate() { // kebiasaan lama belum punya sel
  S.habits.forEach((h) => { if (!h.cell) { const used = S.habits.map((x) => x.cell && ck(x.cell)), pref = h.family === 'ibadah' ? [HABIT_CELLS[0], ...HABIT_CELLS] : HABIT_CELLS; h.cell = (pref.find((c) => !used.includes(ck(c))) || HABIT_CELLS[0]).slice(); } });
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

const DB = (() => {
  let db = null; const mem = new Map();
  const ready = new Promise((res) => {
    try {
      const r = indexedDB.open('jejakkota', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos');
      r.onsuccess = () => { db = r.result; res(); };
      r.onerror = () => res();
    } catch (e) { res(); }
  });
  const tx = (mode, fn) => new Promise((res) => {
    try { const t = db.transaction('photos', mode); const q = fn(t.objectStore('photos')); t.oncomplete = () => res(q && q.result); t.onerror = () => res(null); } catch (e) { res(null); }
  });
  return {
    async put(id, blob) { await ready; if (!db) { mem.set(id, blob); return; } await tx('readwrite', (s) => s.put(blob, id)); },
    async get(id) { await ready; if (!db) return mem.get(id) || null; return (await tx('readonly', (s) => s.get(id))) || null; },
    async del(id) { await ready; mem.delete(id); if (db) await tx('readwrite', (s) => s.delete(id)); },
    async url(id) { const b = await this.get(id); return b ? URL.createObjectURL(b) : null; },
  };
})();

const today = () => JK.todayKey(new Date(), S.sim, S.dayStartHour);
const habit = (id) => S.habits.find((h) => h.id === id);
const uid = () => 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fmtDay = (k) => new Date(k + 'T12:00:00').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const spriteLevel = (h) => Math.min(3, JK.levelFor(JK.totalDays(h)));

// ---------- toast / sheet ----------
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }
let sheetClose = null;
function sheet(html, opts = {}) {
  const s = $('#sheet');
  s.innerHTML = '<div class="grab"></div>' + html;
  s.className = 'sheet open' + (opts.full ? ' full' : '');
  s.scrollTop = 0;
  $('#backdrop').classList.add('open');
  sheetClose = opts.onClose || null;
}
function closeSheet() {
  $('#sheet').classList.remove('open'); $('#backdrop').classList.remove('open');
  stopCam(); if (sheetClose) { sheetClose(); sheetClose = null; }
  setNav('city');
}
function setNav(n) { document.querySelectorAll('#dock button').forEach((b) => b.classList.toggle('on', b.dataset.nav === n)); }

// ---------- kota 3D ----------
const city = window.City3D;
const cityLevel = () => { const d = S.habits.reduce((a, h) => a + JK.totalDays(h), 0) + Object.values(S.trash.map((t) => t.days || 0)).reduce((a, b) => a + b, 0); return d >= 120 ? 3 : d >= 40 ? 2 : 1; };
const lmKeys = () => Object.keys(S.lm).filter((k) => S.lm[k] && !isHabitCell(k));
const freeKeys = () => ALL_CELLS.map(ck).filter((k) => !isHabitCell(k) && !S.lm[k]);
const fit = () => { const wide = window.innerWidth >= 700 && window.innerWidth > window.innerHeight * 1.1, cells = S.habits.length ? S.habits.map((h) => h.cell) : [[1, 0], [0, 1]]; city.fit([...cells, [0, 0]], wide ? 70 : 110, wide ? 130 : 180, 2.4); };
const fitAll = () => city.fitAll();
function syncCity() {
  const t = today(), box = $('#labels');
  S.blocks = S.blocks || {}; city.setOverrides(S.blocks); city.setGrowth(activeDays(), S.seed);
  city.sync(S.habits.map((h) => ({ id: h.id, cell: h.cell, family: h.family, level: spriteLevel(h), scale: h.cs || 1, stage: JK.status(h, t, S.jeda).stage })));
  const used = S.habits.map((h) => ck(h.cell));
  const open = lotsOpen(), r0 = (c) => Math.max(Math.abs(c[0] - 0.5), Math.abs(c[1] - 0.5)) < 1;
  city.setLots([...HABIT_CELLS.filter((c) => !used.includes(ck(c)) && (open || r0(c))).map((c) => ({ cell: c, kind: 'habit' })), ...(open ? freeKeys().map((k) => ({ cell: pc(k), kind: 'free' })) : [])]);
  const cl = cityLevel();
  city.syncLandmarks(lmKeys().filter((k) => open || k === '0,0').map((k) => ({ cell: pc(k), type: S.lm[k], level: LM_INFO[S.lm[k]] && ['walikota', 'kampus'].includes(S.lm[k]) ? cl : 1 })));
  box.querySelectorAll('.lml').forEach((el) => { const k = el.dataset.hid.slice(3); if (!S.lm[k] || (!open && k !== '0,0')) el.remove(); });
  lmKeys().filter((k) => open || k === '0,0').forEach((k) => { let el = box.querySelector(`.lml[data-hid="lm:${k}"]`); if (!el) { el = document.createElement('div'); el.className = 'lml'; el.dataset.hid = 'lm:' + k; box.appendChild(el); } el.innerHTML = `${LM_INFO[S.lm[k]][1]}<button class="x" data-lmx="${k}" aria-label="Hapus">✕</button>`; });
  box.querySelectorAll('.lbl').forEach((el) => { if (!habit(el.dataset.hid)) el.remove(); });
  S.habits.forEach((h) => {
    const st = JK.status(h, t, S.jeda), lv = JK.levelFor(JK.totalDays(h));
    let el = box.querySelector(`.lbl[data-hid="${h.id}"]`);
    if (!el) { el = document.createElement('div'); el.dataset.hid = h.id; box.appendChild(el); }
    el.className = `lbl tone-${st.tone}`;
    el.innerHTML = `<div class="lbl-in"><div class="sn-top"><b>${esc(h.name)}</b><span class="lv">Lv ${lv}</span></div>
      <div class="sn-bot"><span>🔥 ${JK.streak(h, t, S.jeda)}</span><span class="chip">${esc(st.label.split(' — ')[0])}</span></div>
      <button class="info" data-info="${h.id}" aria-label="Detail ${esc(h.name)}">i</button><button class="x" data-del="${h.id}" aria-label="Hapus">✕</button></div>`;
  });
}
function placeLabels() {
  document.querySelectorAll('#labels .lbl, #labels .lml').forEach((el) => {
    const p = city.project(el.dataset.hid), far = el.classList.contains('lml') && city.zoomLevel() < 0.75 && !document.body.classList.contains('editing');
    if (!p || !p.visible || far) { el.style.display = 'none'; return; }
    el.style.display = ''; el.style.transformOrigin = '50% 100%'; el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%) scale(${Math.max(0.55, Math.min(1, city.zoomLevel() * 1.15)).toFixed(2)})`;
  });
}
const BLK = { lot: ['🏗️', 'Lahan kebiasaan'], house: ['🏠', 'Permukiman'], tower: ['🏢', 'Gedung tinggi'], mid: ['🏬', 'Gedung menengah'], comp: ['🏘️', 'Kompleks'], park: ['🌳', 'Taman'], field: ['⚽', 'Lapangan'], market: ['🛒', 'Pasar'], empty: ['🟩', 'Lahan kosong'] };
let blkSrc = null, pendingBlock = null;
function openBlock(k) {
  const t = city.blockType(k); if (!t) return; const [ic, nm] = BLK[t]; S.blocks = S.blocks || {};
  sheet(`<h3>${ic} ${nm}</h3><p class="sub">Blok kota di luar pusat. Ganti isinya atau pindahkan.</p>
    ${Object.entries(BLK).map(([id, [i2, n2]]) => `<div class="card"><b>${i2} ${n2}</b> <button class="btn sm" data-act="blkset" data-key="${k}" data-type="${id}">${t === id ? 'Sedang dipakai' : 'Pakai'}</button></div>`).join('')}
    <div class="row"><button class="btn ghost" data-act="blkmove" data-key="${k}">↔ Pindahkan blok ini</button>${S.blocks[k] ? `<button class="btn ghost" data-act="blkdef" data-key="${k}">↺ Kembalikan ke semula</button>` : ''}</div>`);
}
let moveSrc = null;
const cellOfId = (id) => id.startsWith('lm:') ? id.slice(3) : id.startsWith('lot:') ? id.slice(4) : (habit(id) ? ck(habit(id).cell) : null);
function onMoveTap(id) { // mode pindah: ketuk bangunan, lalu ketuk lahan tujuan (tukar kalau terisi)
  if (id.startsWith('blk:')) {
    const k = id.slice(4); S.blocks = S.blocks || {};
    if (moveSrc) { moveSrc = null; return toast('Bangunan pusat hanya bisa dipindah ke lahan pusat'); }
    if (!blkSrc) { blkSrc = k; city.markBlock(k); return toast('Sekarang ketuk blok tujuan (ketuk blok itu lagi untuk batal)'); }
    const a = blkSrc; blkSrc = null; city.markBlock(null); if (a === k) return toast('Batal pindah');
    const ta = city.blockType(a), tb = city.blockType(k); S.blocks[a] = tb; S.blocks[k] = ta; save(); refresh(); return toast('Dua blok ditukar');
  }
  if (blkSrc) { blkSrc = null; city.markBlock(null); return toast('Blok kota hanya bisa dipindah ke blok kota lain'); }
  const k = cellOfId(id); if (!k) return;
  const hab = (c) => S.habits.find((h) => ck(h.cell) === c);
  if (!moveSrc) { if (!hab(k) && !S.lm[k]) return toast('Ketuk bangunan yang mau dipindah dulu'); moveSrc = k; city.pulse(hab(k) ? hab(k).id : 'lm:' + k); return toast('Sekarang ketuk lahan tujuan (ketuk bangunan itu lagi untuk batal)'); }
  const a = moveSrc; moveSrc = null; if (k === a) return toast('Batal pindah');
  if (isHabitCell(a) !== isHabitCell(k)) return toast('Kebiasaan hanya bisa pindah antar lahan kebiasaan, bangunan kota antar lahan kota');
  if (!lotsOpen() && !pc(k).every((v) => v === 0 || v === 1)) return toast('Lahan itu belum terbuka');
  if (isHabitCell(a)) { const ha = hab(a), hb = hab(k); if (ha) ha.cell = pc(k); if (hb) hb.cell = pc(a); } else { const t = S.lm[a]; S.lm[a] = S.lm[k] || null; S.lm[k] = t; }
  save(); refresh(); toast('Bangunan dipindah');
}
function onCityTap(id) {
  if (!id.startsWith('blk:')) pendingBlock = null;
  if (document.body.classList.contains('moving')) return onMoveTap(id);
  if (id.startsWith('blk:')) { const k = id.slice(4); S.blocks = S.blocks || {}; if (S.blocks[k] === 'lot') { if (S.habits.length >= maxH()) return toast(`Maksimal ${maxH()} kebiasaan`); pendingBlock = k; return openAdd(); } if (S.blocks[k] === 'used') return; return openBlock(k); }
  if (id.startsWith('lm:')) return openLm(id.slice(3));
  if (id.startsWith('lot:')) { const k = id.slice(4); return isHabitCell(k) ? (S.habits.length < maxH() ? openAdd() : toast(`Maksimal ${maxH()} kebiasaan`)) : openBuild(k); }
  const h = habit(id); if (!h) return;
  const st = JK.status(h, today(), S.jeda);
  if (!st.checkedToday && !st.paused) openCheckin(id); else openDetail(id);
}
function openLm(k) {
  const t = S.lm[k], [ic, nm, ds] = LM_INFO[t], def = DEFAULT_LM[k];
  sheet(`<h3>${ic} ${nm}</h3><p class="sub">${ds}${['walikota', 'kampus'].includes(t) ? ` Level kota sekarang: <b>${cityLevel()}</b>.` : ''}</p>
    <div class="row"><button class="btn ghost" data-act="lmbuild" data-key="${k}">Ganti dengan bangunan lain</button></div>
    <div class="row"><button class="btn danger" data-act="lmdel" data-key="${k}">Hapus bangunan</button></div>
    ${def && def !== t ? `<div class="row"><button class="btn ghost" data-act="lmset" data-key="${k}" data-type="${def}">Kembalikan ke semula (${LM_INFO[def][1]})</button></div>` : ''}`);
}
function openBuild(k) {
  const def = DEFAULT_LM[k];
  sheet(`<h3>Bangun di lahan ini</h3><p class="sub">${S.lm[k] ? 'Bangunan lama akan diganti.' : 'Lahan kosong. Pilih bangunan.'}</p>
    ${Object.entries(LM_INFO).map(([id, [ic, nm, ds]]) => `<div class="card"><b>${ic} ${nm}</b><p class="sub">${ds}</p><button class="btn sm" data-act="lmset" data-key="${k}" data-type="${id}">${S.lm[k] === id ? 'Sudah dipakai' : 'Bangun'}</button></div>`).join('')}
    ${def && S.lm[k] !== def ? `<div class="row"><button class="btn ghost" data-act="lmset" data-key="${k}" data-type="${def}">↺ Kembalikan ke semula</button></div>` : ''}
    ${S.lm[k] ? `<div class="row"><button class="btn danger" data-act="lmdel" data-key="${k}">Kosongkan lahan</button></div>` : ''}`);
}
function trashHtml() {
  const hs = (S.trash || []).map((t, i) => `<div class="card"><b>${esc(t.habit.name)}</b><p class="sub">${FAM[t.habit.family].bld} · ${JK.totalDays(t.habit)} hari tercatat</p><div class="two"><button class="btn sm" data-act="restorehabit" data-i="${i}">Pulihkan</button><button class="btn danger sm" data-act="purgehabit" data-i="${i}">Hapus permanen</button></div></div>`).join('');
  return hs || '<p class="sub">Tempat sampah kosong. Kebiasaan yang dihapus bisa dipulihkan dari sini.</p>';
}
// ---------- banner streak (Story / Status) ----------
let shareSel = 'all', shareUrl = null, shareBlob = null;
async function makeBanner() {
  const t = today(), hs = shareSel === 'all' ? S.habits : S.habits.filter((h) => h.id === shareSel), W = 1080, Hh = 1920;
  const best = hs.reduce((a, h) => Math.max(a, JK.streak(h, t, S.jeda)), 0), days = hs.reduce((a, h) => a + JK.totalDays(h), 0);
  const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, Hh); bg.addColorStop(0, '#141a3d'); bg.addColorStop(.55, '#1d2a5c'); bg.addColorStop(1, '#0b0f26'); g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,240,200,${0.15 + (i * 37 % 10) / 30})`; g.beginPath(); g.arc((i * 211) % W, (i * 97) % 520, 1 + (i % 3), 0, 7); g.fill(); }
  g.textAlign = 'center'; g.fillStyle = '#f2c36b'; g.font = '800 44px system-ui,sans-serif'; g.fillText('JEJAK KOTA', W / 2, 120);
  g.fillStyle = '#a9b2d6'; g.font = '500 34px system-ui,sans-serif'; g.fillText(S.name ? 'Kota milik ' + S.name : 'Kota kebiasaanku', W / 2, 172);
  let img = null; try { const u = city.snapshotCity([...HABIT_CELLS, [0, 0], [-1, 0], [2, 0], [-1, 1], [-1, -1]], 1000, 1000); img = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = u; }); } catch (e) {}
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  if (img) { g.save(); rr(40, 230, 1000, 1000, 48); g.clip(); g.drawImage(img, 40, 230, 1000, 1000); g.restore(); g.strokeStyle = 'rgba(242,195,107,.55)'; g.lineWidth = 4; rr(40, 230, 1000, 1000, 48); g.stroke(); }
  g.fillStyle = '#fff'; g.font = '900 230px system-ui,sans-serif'; g.fillText('🔥' + best, W / 2, 1440);
  g.fillStyle = '#f2c36b'; g.font = '700 54px system-ui,sans-serif'; g.fillText('hari beruntun', W / 2, 1565);
  g.fillStyle = '#c4cbe6'; g.font = '500 38px system-ui,sans-serif';
  g.fillText(shareSel === 'all' ? `${S.habits.length} kebiasaan · ${days} hari tercatat · kota Lv ${cityLevel()}` : `${esc(hs[0].name)} · Lv ${JK.levelFor(JK.totalDays(hs[0]))} · ${days} hari`, W / 2, 1630);
  const row = hs.slice(0, 3); const cw = 300, gap = 24, x0 = (W - (row.length * cw + (row.length - 1) * gap)) / 2;
  row.forEach((h, i) => { const x = x0 + i * (cw + gap); g.fillStyle = 'rgba(255,255,255,.08)'; rr(x, 1675, cw, 120, 24); g.fill(); g.fillStyle = '#fff'; g.font = '700 30px system-ui,sans-serif'; let n = h.name; while (g.measureText(n).width > cw - 30 && n.length > 3) n = n.slice(0, -1); g.fillText(n === h.name ? n : n + '…', x + cw / 2, 1725); g.fillStyle = '#f2c36b'; g.font = '800 34px system-ui,sans-serif'; g.fillText('🔥 ' + JK.streak(h, t, S.jeda), x + cw / 2, 1771); });
  g.fillStyle = '#7f89b4'; g.font = '500 30px system-ui,sans-serif'; g.fillText('Satu foto sehari, satu kota yang tumbuh.', W / 2, 1865);
  return new Promise((r) => c.toBlob(r, 'image/png'));
}
async function openShare() {
  if (!S.habits.length) return toast('Tambahkan kebiasaan dulu');
  sheet(`<h3>Bagikan streak</h3><p class="sub">Banner 9:16 siap untuk Story atau Status.</p>
    <label class="f">Tampilkan</label><select id="shsel"><option value="all">Semua kebiasaan</option>${S.habits.map((h) => `<option value="${h.id}" ${shareSel === h.id ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}</select>
    <div class="prev" id="shprev" style="margin-top:10px;min-height:120px"><p class="sub" style="padding:40px 0;text-align:center">Membuat banner…</p></div>
    <div class="two"><button class="btn" data-act="shsend">Bagikan</button><button class="btn ghost" data-act="shsave">Simpan gambar</button></div>`, { full: true });
  await renderShare();
}
async function renderShare() {
  shareBlob = await makeBanner(); if (shareUrl) URL.revokeObjectURL(shareUrl); shareUrl = URL.createObjectURL(shareBlob);
  const p = $('#shprev'); if (p) p.innerHTML = `<img src="${shareUrl}" alt="Banner streak" style="max-height:52vh;width:auto;margin:0 auto;display:block;border-radius:14px">`;
}
function weatherOf(k) {
  let n = 0; for (const c of k) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return [['☀️', 'Cerah'], ['🌤️', 'Berawan'], ['🌧️', 'Hujan']][n % 3];
}
function updateHud() {
  const now = new Date(), hf = now.getHours() + now.getMinutes() / 60, ph = window.__phase || JK.phaseOfDay(hf), t = today();
  $('#app').className = 'ph-' + ph; city.setPhase(ph);
  $('#clock').textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  $('#phase').textContent = ph;
  const w = weatherOf(t); $('#wx').textContent = w[0]; $('#wx').title = w[1]; city.setRain(w[1] === 'Hujan');
  const left = JK.missionLeft(S.habits, t, S.jeda), m = $('#mission'), paused = JK.isPaused(t, S.jeda);
  m.classList.toggle('done', left === 0);
  m.innerHTML = paused ? '⏸ <span>Mode Jeda aktif</span>' : left === 0 ? '<span class="n">✓</span><span>Misi hari ini selesai</span>' : `<span class="n">${left}</span><span>Misi hari ini</span>`;
  const days = S.habits.reduce((a, h) => a + JK.totalDays(h), 0);
  $('#summary').innerHTML = `<b>${S.habits.length}</b> bangunan · <b>${days}</b> hari tercatat`;
}
function refresh() { syncCity(); updateHud(); placeLabels(); }
function openQuick() {
  const t = today(), pend = S.habits.filter((h) => { const st = JK.status(h, t, S.jeda); return !st.checkedToday && !st.paused; });
  if (!S.habits.length) return toast('Tambahkan kebiasaan dulu');
  if (!pend.length) return toast('Semua check-in hari ini sudah selesai 🎉');
  if (pend.length === 1) return openCheckin(pend[0].id);
  sheet(`<h3>Check-in hari ini</h3><p class="sub">Pilih bangunan yang mau dinyalakan.</p>` + pend.map((h) => `<button class="btn ghost" style="width:100%;margin-bottom:8px;text-align:left" data-act="checkin" data-id="${h.id}">${esc(h.name)}</button>`).join(''));
}

// ---------- kamera & check-in ----------
let cam = null, ci = null;
async function startCam(video) {
  try {
    cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    video.srcObject = cam; await video.play(); return true;
  } catch (e) { return false; }
}
function stopCam() { if (cam) cam.getTracks().forEach((t) => t.stop()); cam = null; }
function toBlob(src, w, h) {
  const r = Math.min(1, 960 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * r); c.height = Math.round(h * r); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.72));
}
function openCheckin(id) {
  const h = habit(id), st = JK.status(h, today(), S.jeda);
  ci = { id, tab: 'foto', blob: null, url: null, again: st.checkedToday };
  renderCheckin();
}
async function renderCheckin() {
  stopCam();
  const h = habit(ci.id), st = JK.status(h, today(), S.jeda);
  let msg = ci.again ? 'Sudah check-in hari ini. Bukti baru akan menggantikan yang lama.' : st.stage >= 2 ? 'Kota masih di sini. Satu foto hari ini memulai renovasi.' : 'Satu foto, selesai. Tidak perlu sempurna.';
  let body;
  if (ci.tab === 'note') {
    body = `<textarea id="note" maxlength="140" placeholder="Tulis satu kalimat sebagai bukti…"></textarea>
      <div class="row"><button class="btn" data-act="savenote">Simpan check-in</button></div>`;
  } else if (ci.blob) {
    body = `<div class="shot"><img src="${ci.url}" alt="Pratinjau foto"></div>
      <div class="row"><button class="btn ghost" data-act="retake">Ulangi</button><button class="btn" data-act="savephoto">Simpan check-in</button></div>`;
  } else {
    body = `<div class="cam"><video playsinline muted></video><div class="camerr" hidden>Kamera belum bisa dibuka di sini.<br>Izinkan akses kamera, atau pakai tombol di bawah.</div></div>
      <div class="row"><button class="btn big" data-act="shoot">Ambil foto</button></div>
      <label class="link">Kamera tidak muncul? Buka kamera HP<input id="fileCam" type="file" accept="image/*" capture="environment" hidden></label>`;
  }
  sheet(`<h3>${esc(h.name)}</h3><p class="sub">${msg}</p>
    <div class="tabs"><button data-tab="foto" class="${ci.tab === 'foto' ? 'on' : ''}">📷 Foto</button><button data-tab="note" class="${ci.tab === 'note' ? 'on' : ''}">✍️ Catatan</button></div>${body}
    <p class="sub" style="margin-top:14px"><a class="link" data-info="${h.id}">Lihat detail bangunan</a></p>`, { onClose: () => { if (ci && ci.url) URL.revokeObjectURL(ci.url); ci = null; } });
  if (ci.tab === 'foto' && !ci.blob) {
    const v = $('#sheet video'); const ok = await startCam(v);
    if (!ok) { const e = $('#sheet .camerr'); if (e) e.hidden = false; }
  }
}
async function shoot() {
  const v = $('#sheet video'); if (!v || !v.videoWidth) return toast('Kamera belum siap');
  setPhoto(await toBlob(v, v.videoWidth, v.videoHeight));
}
async function setPhoto(blob) { ci.blob = blob; ci.url = URL.createObjectURL(blob); renderCheckin(); }
async function commitCheckin(payload) {
  const h = habit(ci.id), t = today();
  const res = JK.applyCheckin(h, t, S.jeda, payload); save();
  ci = null; closeSheet(); refresh(); city.pulse(h.id);
  if (res.duplicate) return toast('Bukti hari ini diperbarui');
  if (res.leveledUp) celebrate('⬆️', `Naik ke Level ${res.level}!`, `${FAM[h.family].bld} “${h.name}” tumbuh. Level ini permanen.`);
  else if (res.festival) celebrate('🎉', `Festival ${res.streak} hari!`, `Warga kota berpesta merayakan konsistensimu pada “${h.name}”.`);
  else if (res.recoveredFully) toast('Renovasi selesai — bangunan pulih penuh 🔧');
  else if (res.renovating) toast('Renovasi dimulai. Satu check-in lagi besok memulihkan penuh.');
  else toast('Bangunan menyala ✨');
  maybeInstallNudge();
}
async function savePhoto() {
  const pid = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  await DB.put(pid, ci.blob); await commitCheckin({ photoId: pid });
}
function celebrate(emoji, title, sub) {
  const c = $('#celebrate'), cols = ['#f3b94d', '#5fcf8a', '#8fd8e8', '#f08a4b', '#e9ecff'];
  let conf = ''; for (let i = 0; i < 40; i++) conf += `<i class="conf" style="left:${Math.random() * 100}%;background:${cols[i % 5]};animation-duration:${2 + Math.random() * 2.5}s;animation-delay:${Math.random() * .8}s"></i>`;
  c.innerHTML = `${conf}<div class="box"><div class="big">${emoji}</div><h2>${esc(title)}</h2><p>${esc(sub)}</p><button class="btn" data-act="closecel" style="max-width:220px">Lanjut</button></div>`;
  c.hidden = false;
}

// ---------- detail bangunan ----------
function openDetail(id) {
  const h = habit(id), t = today(), st = JK.status(h, t, S.jeda), total = JK.totalDays(h), lv = JK.levelFor(total), nx = JK.nextLevel(total), fam = FAM[h.family];
  const photos = Object.keys(h.checkins).sort().reverse().filter((k) => h.checkins[k].photoId).slice(0, 6);
  let snap = null; try { snap = city.snapshot(id); } catch (e) {}
  const pct = nx ? Math.round(((total - JK.LEVEL_AT[lv]) / (nx.at - JK.LEVEL_AT[lv])) * 100) : 100;
  sheet(`<h3>${esc(h.name)}</h3><p class="sub">${fam.bld} · pengingat ${esc(h.reminder)}</p>
    ${snap ? `<div class="prev"><img src="${snap}" alt="Tampilan ${fam.bld}"></div>` : ''}
    <div class="kv"><div><b>Lv ${lv}</b><small>permanen</small></div><div><b>${JK.STAGES[st.stage]}</b><small>kondisi sementara</small></div><div><b>🔥 ${JK.streak(h, t, S.jeda)}</b><small>streak</small></div></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <p class="sub" style="margin-top:8px">${total} hari check-in · ${nx ? `${nx.remaining} hari lagi ke Level ${nx.level}` : 'Level tertinggi'} · ${JK.detailCount(total)} detail kecil terbuka</p>
    ${st.stage >= 2 ? '<p class="sub">Kota masih di sini. Satu foto hari ini memulai renovasi.</p>' : ''}
    <div class="row">${st.checkedToday ? `<button class="btn ghost" data-act="redo" data-id="${h.id}">Ganti bukti hari ini</button>` : `<button class="btn" data-act="checkin" data-id="${h.id}">${st.paused ? 'Check-in tetap boleh' : 'Check-in sekarang'}</button>`}</div>
    <div class="row"><button class="btn danger sm" data-del="${h.id}">Hapus bangunan ini</button></div>
    ${photos.length ? `<h4>Foto terbaru</h4><div class="grid">${photos.map((k) => `<button data-pid="${h.checkins[k].photoId}" data-k="${k}" data-hid="${h.id}"><img alt=""><span>${fmtDay(k)}</span></button>`).join('')}</div>` : ''}`);
  loadThumbs();
}
async function loadThumbs() {
  for (const b of document.querySelectorAll('#sheet [data-pid]')) { const u = await DB.url(b.dataset.pid); if (u) b.querySelector('img').src = u; }
}

// ---------- galeri ----------
let galTab = null;
function openGallery(hid) {
  setNav('gallery'); if (!S.habits.length) return;
  galTab = hid || galTab || S.habits[0].id; if (!habit(galTab)) galTab = S.habits[0].id;
  const h = habit(galTab), keys = Object.keys(h.checkins).sort().reverse().filter((k) => h.checkins[k].photoId || (h.checkins[k].note && h.checkins[k].note !== '(riwayat uji)'));
  sheet(`<h3>Galeri bukti</h3><p class="sub">Foto tersimpan di perangkat ini, tidak diunggah.</p>
    <div class="chips">${S.habits.map((x) => `<button data-gtab="${x.id}" class="${x.id === galTab ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>
    <h4>${keys.length} bukti</h4>
    ${keys.length ? `<div class="grid">${keys.map((k) => { const c = h.checkins[k]; return c.photoId ? `<button data-pid="${c.photoId}" data-k="${k}" data-hid="${h.id}"><img alt=""><span>${fmtDay(k)}</span></button>` : `<button class="nt" data-k="${k}" data-hid="${h.id}">${esc(c.note)}<span>${fmtDay(k)}</span></button>`; }).join('')}</div>` : '<p class="sub">Belum ada bukti. Check-in pertama akan muncul di sini.</p>'}`, { full: true });
  loadThumbs();
}
async function openLightbox(hid, k) {
  const c = habit(hid).checkins[k], lb = $('#lightbox'); let img = '';
  if (c.photoId) { const u = await DB.url(c.photoId); if (u) img = `<img src="${u}" alt="">`; }
  lb.innerHTML = `${img}<div style="text-align:center"><b>${fmtDay(k)}</b>${c.note ? `<p class="sub">${esc(c.note)}</p>` : ''}</div><button class="btn ghost" data-act="closelb" style="max-width:200px">Tutup</button>`;
  lb.hidden = false;
}

// ---------- Mode Jeda ----------
let jReason = 'Sakit';
function openJeda() {
  setNav('jeda'); const t = today(), act = (S.jeda || []).find((r) => t >= r.start && (r.end == null || t <= r.end));
  if (act) {
    sheet(`<h3>Mode Jeda aktif</h3><p class="sub">${esc(act.reason || 'Jeda')} · sejak ${fmtDay(act.start)}${act.end ? ' · berakhir otomatis ' + fmtDay(act.end) : ' · tanpa tanggal akhir'}.<br>Bangunan tidak memburuk dan streak tidak putus selama jeda.</p>
      <div class="row"><button class="btn" data-act="stopjeda">Akhiri jeda sekarang</button></div>`);
  } else {
    sheet(`<h3>Mode Jeda</h3><p class="sub">Sakit, safar, atau libur (termasuk haid): kota tidak dihukum. Alasan bersifat opsional dan hanya disimpan di perangkat.</p>
      <div class="chips" id="jr">${['Sakit', 'Safar', 'Libur', 'Haid'].map((r) => `<button data-jr="${r}" class="${r === jReason ? 'on' : ''}">${r}</button>`).join('')}</div>
      <label class="f">Berakhir otomatis pada (opsional)</label><input type="date" id="jend" min="${t}">
      <div class="row"><button class="btn" data-act="startjeda">Mulai jeda</button></div>`);
  }
}

// ---------- kebiasaan: form tambah & onboarding ----------
let draft = [];
const newDraft = (p) => Object.assign({ name: '', family: 'ibadah', reminder: '05:00' }, p || {});
function draftHtml() {
  return draft.map((d, i) => `<div class="drow" data-i="${i}">
    <input type="text" data-f="name" value="${esc(d.name)}" placeholder="Contoh: Salat Subuh berjamaah" maxlength="40">
    <div class="seg" style="margin-top:8px">${Object.entries(FAM).map(([k, f]) => `<button data-fam="${k}" class="${d.family === k ? 'on' : ''}">${f.label} · ${f.bld}</button>`).join('')}</div>
    <div class="two" style="margin-top:8px;align-items:center"><div><label class="f" style="margin:0 0 4px">Pengingat</label><input type="time" data-f="reminder" value="${esc(d.reminder)}"></div>
    ${draft.length > 1 ? `<button class="btn danger sm" data-rm="${i}" style="align-self:end;height:46px">Hapus</button>` : '<span></span>'}</div></div>`).join('');
}
function presetsHtml() { return `<div class="chips">${PRESETS.map((p, i) => `<button data-preset="${i}">${esc(p.name)}</button>`).join('')}</div>`; }
function hourSel() { return `<select id="dsh">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${S.dayStartHour === n ? 'selected' : ''}>${String(n).padStart(2, '0')}:00</option>`).join('')}</select>`; }
function onboarding(step) {
  const o = $('#onb'); o.hidden = false; o.scrollTop = 0;
  if (step === 1) {
    o.innerHTML = `<div class="tag">Jejak Kota</div><h1>Bangun kotamu, satu hari satu foto.</h1>
      <p class="sub" style="font-size:15px">Setiap kebiasaan menjadi bangunan. Check-in dengan foto membuatnya menyala dan bertumbuh.</p>
      <ul><li><i>🏙️</i><span><b>Level permanen.</b> Kemajuanmu tidak pernah turun hanya karena satu hari gagal.</span></li>
      <li><i>🔧</i><span><b>Kondisi sementara.</b> Kalau bolos, bangunan meredup lalu retak. Satu foto memulai renovasi.</span></li>
      <li><i>🌱</i><span><b>Mulai kecil.</b> Pilih kebiasaan yang bisa selesai dalam 2 menit. Konsisten mengalahkan sempurna.</span></li></ul>
      <label class="f">Nama panggilan</label><input type="text" id="uname" value="${esc(S.name)}" placeholder="Iqbal" maxlength="24">
      <div class="row"><button class="btn" data-act="onb2">Lanjut</button></div>`;
  } else {
    if (!draft.length) draft = [newDraft()];
    o.innerHTML = `<div class="tag">Langkah 2 dari 2</div><h1>Pilih 1–3 kebiasaan</h1><p class="sub">Mulai dari satu juga cukup. Bisa ditambah nanti.</p>
      <div id="drafts">${draftHtml()}</div>
      ${draft.length < maxH() ? '<div class="row"><button class="btn ghost" data-act="adddraft">+ Tambah kebiasaan</button></div>' : ''}
      <h4>Ide cepat</h4>${presetsHtml()}
      <label class="f">Hari baru dimulai pukul</label>${hourSel()}
      <p class="sub" style="margin-top:6px">Untuk yang bangun Subuh: set 03:00 atau 04:00 supaya check-in dini hari masuk hari yang benar.</p>
      <div class="row" style="margin-top:22px"><button class="btn" data-act="onbdone">Bangun kotaku</button></div>`;
  }
}
function openAdd() {
  if (S.habits.length >= maxH()) return toast(`Maksimal ${maxH()} kebiasaan saat ini (lahan baru terbuka di hari ${window.City3D.CFG.lotsDay}). Kebiasaan aktif — ini menjaga kota tetap tenang.`);
  draft = [newDraft()];
  sheet(`<h3>Tambah kebiasaan</h3><p class="sub">Mulai kecil. Satu bangunan baru untuk satu kebiasaan.</p><div id="drafts">${draftHtml()}</div><h4>Ide cepat</h4>${presetsHtml()}<div class="row"><button class="btn" data-act="adddone">Tambahkan ke kota</button></div>`);
}
function commitDrafts() {
  const list = draft.filter((d) => d.name.trim());
  if (!list.length) { toast('Isi nama kebiasaan dulu'); return 0; }
  const room = maxH() - S.habits.length;
  const n = new Date(), hm = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0');
  list.slice(0, room).forEach((d) => {
    const usedC = S.habits.map((x) => ck(x.cell)), pref = d.family === 'ibadah' ? [HABIT_CELLS[0], ...HABIT_CELLS] : HABIT_CELLS;
    const pbk = pendingBlock, pb = pbk && city.blockCell(pbk); pendingBlock = null; if (pb) { S.blocks = S.blocks || {}; S.blocks[pbk] = 'used'; }
    const h = { id: uid(), cell: pb ? pb.cell : (pref.find((c) => !usedC.includes(ck(c))) || HABIT_CELLS[0]).slice(), cs: pb ? pb.scale : 1, blk: pb ? pbk : null, name: d.name.trim(), family: d.family, reminder: d.reminder || '05:00', created: today(), checkins: {}, cond: 0 };
    if (h.reminder <= hm) S.notified[h.id] = today(); // jam pengingat hari ini sudah lewat
    S.habits.push(h);
  });
  save(); return 1;
}

// ---------- pengaturan ----------
function openSettings() {
  setNav('settings'); const t = today();
  const notif = 'Notification' in window ? ({ granted: 'diizinkan', denied: 'ditolak', default: 'belum diminta' }[Notification.permission]) : 'tidak didukung';
  sheet(`<h3>Pengaturan</h3>
    <h4>Kebiasaan</h4>
    ${S.habits.map((h) => `<div class="card"><input type="text" data-hname="${h.id}" value="${esc(h.name)}" maxlength="40">
      <div class="two" style="margin-top:8px"><input type="time" data-hrem="${h.id}" value="${esc(h.reminder)}"><button class="btn danger sm" data-del="${h.id}" style="height:46px">Hapus</button></div></div>`).join('') || '<p class="sub">Belum ada kebiasaan.</p>'}
    ${S.habits.length < maxH() ? '<div class="row"><button class="btn ghost" data-act="add">+ Tambah kebiasaan</button></div>' : ''}
    <h4>Kualitas grafis</h4>
    <div class="two"><button class="btn ${(localStorage.getItem('jk.quality') || 'hd') === 'hd' ? '' : 'ghost'}" data-act="qhd">HD (tajam + bayangan)</button><button class="btn ${localStorage.getItem('jk.quality') === 'hemat' ? '' : 'ghost'}" data-act="qhemat">Hemat (ringan)</button></div>
    <h4>Tata kota</h4>
    <div class="row"><button class="btn ghost" data-act="citydef">↺ Kembalikan tata kota ke bawaan</button></div>
    <h4>Tempat sampah</h4>${trashHtml()}
    <h4>Hari &amp; pengingat</h4>
    <label class="f">Hari baru dimulai pukul</label>${hourSel()}
    <div class="row"><button class="btn ghost" data-act="notif">Izin notifikasi: ${esc(notif)}</button></div>
    <p class="sub" style="margin-top:8px">Di versi web, pengingat hanya muncul saat aplikasi terbuka. Notifikasi terjadwal penuh datang di build Android (Capacitor).</p>
    <div class="kbd"><h4>Pintasan keyboard</h4><b>←↑↓→</b>/<b>WASD</b> geser · <b>+</b> <b>−</b> zoom · <b>Spasi</b> check-in · <b>F</b> pusat · <b>X</b> seluruh kota<br><b>G</b> galeri · <b>J</b> jeda · <b>Z</b> bagikan · <b>Esc</b> tutup</div>
    <h4>Aplikasi</h4>
    <div class="row"><button class="btn ghost" data-act="install" ${isStandalone() ? 'disabled' : ''}>${isStandalone() ? 'Sudah terpasang ✓' : '📲 Tambahkan ke Layar Utama'}</button></div>
    <h4>Data</h4>
    <div class="row"><button class="btn ghost" data-act="export">Ekspor cadangan (JSON)</button></div>
    <p class="sub" style="margin-top:8px">Foto dan data tersimpan lokal di perangkat. Cadangan ini berisi data check-in, tanpa foto.</p>
    <details><summary>Mode uji (untuk menguji level &amp; kondisi)</summary>
      <p class="sub">Tanggal simulasi: <b>${t}</b> (${S.sim >= 0 ? '+' : ''}${S.sim} hari)</p>
      <div class="row"><button class="btn ghost sm" data-sim="-1">−1 hari</button><button class="btn ghost sm" data-sim="1">+1 hari</button><button class="btn ghost sm" data-sim="3">+3</button><button class="btn ghost sm" data-sim="7">+7</button><button class="btn ghost sm" data-sim="0">Reset</button></div>
      ${S.habits.length ? `<label class="f">Isi riwayat uji</label><select id="bfh">${S.habits.map((h) => `<option value="${h.id}">${esc(h.name)}</option>`).join('')}</select>
      <div class="row"><button class="btn ghost sm" data-bf="6">+6 hari</button><button class="btn ghost sm" data-bf="29">+29 hari</button><button class="btn ghost sm" data-bf="99">+99 hari</button></div>
      <p class="sub" style="margin-top:6px">Isi 6 lalu check-in = festival 7 hari. 29 lalu check-in = Level 2. 99 = Level 3.</p>` : ''}
      <div class="row" style="margin-bottom:10px"><button class="btn danger" data-act="reset">Hapus semua data</button></div></details>
    <p class="sub" style="margin-top:16px;text-align:center">Jejak Kota · prototipe Tahap 1</p>`);
}

// ---------- pengingat lembut ----------
function checkReminders() {
  const now = new Date(), hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'), t = today();
  S.habits.forEach((h) => {
    if (h.reminder > hm || S.notified[h.id] === t) return;
    const st = JK.status(h, t, S.jeda); if (st.checkedToday || st.paused) return;
    S.notified[h.id] = t; save();
    const msg = `${FAM[h.family].remind} — ${h.name}`;
    toast('🔔 ' + msg);
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification('Jejak Kota', { body: msg }); } catch (e) {}
  });
}

// ---------- event delegasi ----------
document.addEventListener('click', async (e) => {
  const q = (s) => e.target.closest(s);
  let b;
  if ((b = q('[data-nav]'))) { const n = b.dataset.nav; if (n === 'city') return closeSheet(); if (n === 'gallery') return openGallery(); if (n === 'jeda') return openJeda(); if (n === 'settings') return openSettings(); }
  if (q('#backdrop')) return closeSheet();
  if ((b = q('[data-info]'))) return openDetail(b.dataset.info);
  if ((b = q('[data-tab]'))) { ci.tab = b.dataset.tab; if (ci.blob) { URL.revokeObjectURL(ci.url); ci.blob = null; } return renderCheckin(); }
  if ((b = q('[data-gtab]'))) return openGallery(b.dataset.gtab);
  if ((b = q('[data-pid],[data-k]')) && b.dataset.hid) return openLightbox(b.dataset.hid, b.dataset.k);
  if ((b = q('[data-jr]'))) { jReason = b.dataset.jr; document.querySelectorAll('#jr button').forEach((x) => x.classList.toggle('on', x === b)); return; }
  if ((b = q('[data-fam]'))) { const i = +b.closest('.drow').dataset.i; draft[i].family = b.dataset.fam; return $('#drafts').innerHTML = draftHtml(); }
  if ((b = q('[data-rm]'))) { draft.splice(+b.dataset.rm, 1); return $('#drafts').innerHTML = draftHtml(); }
  if ((b = q('[data-preset]'))) {
    const p = PRESETS[+b.dataset.preset], empty = draft.findIndex((d) => !d.name.trim());
    const cap = ($('#onb').hidden ? S.habits.length : 0) + draft.length;
    if (empty >= 0) draft[empty] = newDraft(p); else if (cap < maxH()) draft.push(newDraft(p)); else return toast(`Maksimal ${maxH()} kebiasaan`);
    return $('#drafts').innerHTML = draftHtml();
  }
  if ((b = q('[data-lmx]'))) { const k = b.dataset.lmx; if (!true) return; S.lm[k] = null; save(); return refresh(); }
  if ((b = q('[data-del]'))) {
    const h = habit(b.dataset.del); if (!true) return;
    if (h.blk) { S.blocks = S.blocks || {}; S.blocks[h.blk] = 'lot'; } S.trash.push({ habit: h, at: today(), days: 0 }); S.habits = S.habits.filter((x) => x !== h); save(); refresh(); return $('#sheet').classList.contains('open') ? openSettings() : toast('Dipindahkan ke tempat sampah. Pulihkan di Pengaturan');
  }
  if ((b = q('[data-sim]'))) { const v = +b.dataset.sim; S.sim = v === 0 ? 0 : S.sim + v; save(); refresh(); return openSettings(); }
  if ((b = q('[data-bf]'))) { const h = habit($('#bfh').value); JK.backfill(h, +b.dataset.bf, today()); save(); refresh(); return toast(`Riwayat uji ditambahkan ke “${h.name}”`); }
  if (!(b = q('[data-act]'))) return;
  const a = b.dataset.act;
  if (a === 'qhd' || a === 'qhemat') { city.setQuality(a === 'qhd' ? 'hd' : 'hemat'); openSettings(); return toast(a === 'qhd' ? 'Kualitas HD aktif' : 'Mode hemat aktif'); }
  if (a === 'add') { pendingBlock = null; return openAdd(); }
  if (a === 'blkset') { S.blocks = S.blocks || {}; S.blocks[b.dataset.key] = b.dataset.type; save(); closeSheet(); refresh(); return toast(BLK[b.dataset.type][1] + ' dibangun'); }
  if (a === 'blkdef') { delete S.blocks[b.dataset.key]; save(); closeSheet(); refresh(); return toast('Blok dikembalikan'); }
  if (a === 'blkmove') { closeSheet(); document.body.classList.add('moving'); document.body.classList.remove('editing'); moveSrc = null; blkSrc = b.dataset.key; city.markBlock(blkSrc); return toast('Ketuk blok tujuan untuk menukar'); }
  if (a === 'move') { const on = document.body.classList.toggle('moving'); moveSrc = null; blkSrc = null; city.markBlock(null); document.body.classList.remove('editing'); return toast(on ? 'Mode pindah aktif: ketuk bangunan, lalu ketuk lahan tujuan. Ketuk tombol ini lagi untuk selesai' : 'Mode pindah selesai'); }
  if (a === 'edit') { document.body.classList.remove('moving'); const on = document.body.classList.toggle('editing'); return toast(on ? 'Mode hapus aktif: ketuk ✕ pada bangunan. Ketuk tombol ini lagi untuk selesai' : 'Mode hapus selesai'); }
  if (a === 'share') return openShare();
  if (a === 'fitall') return fitAll();
  if (a === 'lmbuild') return openBuild(b.dataset.key);
  if (a === 'lmdel') { if (!true) return; S.lm[b.dataset.key] = null; save(); closeSheet(); refresh(); return toast('Bangunan dihapus. Lahan kosong'); }
  if (a === 'lmset') { S.lm[b.dataset.key] = b.dataset.type; save(); closeSheet(); refresh(); return toast(LM_INFO[b.dataset.type][1] + ' dibangun'); }
  if (a === 'citydef') { if (!true) return; S.lm = { ...DEFAULT_LM }; save(); closeSheet(); refresh(); return toast('Tata kota dikembalikan'); }
  if (a === 'restorehabit') { const t = S.trash[+b.dataset.i]; if (S.habits.length >= maxH()) return toast(`Maksimal ${maxH()} kebiasaan. Hapus satu dulu`); const used = S.habits.map((x) => ck(x.cell)); t.habit.cell = (HABIT_CELLS.find((c) => !used.includes(ck(c))) || HABIT_CELLS[0]).slice(); S.habits.push(t.habit); S.trash.splice(+b.dataset.i, 1); save(); refresh(); return openSettings(); }
  if (a === 'purgehabit') { const t = S.trash[+b.dataset.i]; if (!ask(b)) return; for (const k of Object.keys(t.habit.checkins)) if (t.habit.checkins[k].photoId) DB.del(t.habit.checkins[k].photoId); S.trash.splice(+b.dataset.i, 1); save(); return openSettings(); }
  if (a === 'shsend' || a === 'shsave') {
    if (!shareBlob) return; const f = new File([shareBlob], 'jejak-kota-streak.png', { type: 'image/png' });
    if (a === 'shsend' && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Jejak Kota', text: 'Streak-ku di Jejak Kota 🔥' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const l = document.createElement('a'); l.href = shareUrl; l.download = 'jejak-kota-streak.png'; document.body.appendChild(l); l.click(); l.remove(); return toast(a === 'shsend' ? 'Perangkat tak mendukung share langsung. Gambar disimpan, unggah ke Story' : 'Gambar disimpan');
  }
  if (a === 'zin' || a === 'zout') return city.zoomBy(a === 'zin' ? 1.25 : 0.8);
  if (a === 'quick') return openQuick();
  if (a === 'install') return installApp();
  if (a === 'closesheet') return closeSheet();
  if (a === 'toggle') return void $('#side').classList.toggle('collapsed');
  if (a === 'fit') return fit();
  if (a === 'shoot') return shoot();
  if (a === 'retake') { URL.revokeObjectURL(ci.url); ci.blob = null; return renderCheckin(); }
  if (a === 'savephoto') return savePhoto();
  if (a === 'savenote') { const n = ($('#note').value || '').trim(); if (n.length < 3) return toast('Tulis minimal satu kalimat singkat'); return commitCheckin({ note: n }); }
  if (a === 'checkin') return openCheckin(b.dataset.id);
  if (a === 'redo') return openCheckin(b.dataset.id);
  if (a === 'closecel') return void ($('#celebrate').hidden = true);
  if (a === 'closelb') return void ($('#lightbox').hidden = true);
  if (a === 'startjeda') { JK.startJeda(S, today(), $('#jend').value || null, jReason); save(); closeSheet(); refresh(); return toast('Mode Jeda dimulai. Istirahat yang cukup 🌙'); }
  if (a === 'stopjeda') { JK.stopJeda(S, today()); save(); closeSheet(); refresh(); return toast('Jeda selesai. Selamat datang kembali!'); }
  if (a === 'notif') { try { await Notification.requestPermission(); } catch (e) {} return openSettings(); }
  if (a === 'export') { const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }), u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = `jejak-kota-${today()}.json`; l.click(); return; }
  if (a === 'reset') { if (!ask(b)) return; localStorage.removeItem(KEY); try { indexedDB.deleteDatabase('jejakkota'); } catch (e) {} return location.reload(); }
  if (a === 'onb2') { S.name = ($('#uname').value || '').trim(); save(); return onboarding(2); }
  if (a === 'adddraft') { draft.push(newDraft()); return onboarding(2); }
  if (a === 'onbdone') { S.dayStartHour = +$('#dsh').value; if (!commitDrafts()) return; S.onboarded = true; save(); $('#onb').hidden = true; refresh(); fit(); return toast(S.name ? `Selamat datang, ${S.name}. Kotamu siap.` : 'Kotamu siap.'); }
  if (a === 'adddone') { if (!commitDrafts()) return; closeSheet(); refresh(); fit(); return toast('Bangunan baru berdiri di kota'); }
});
document.addEventListener('keydown', (e) => {
  if (!S.onboarded || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target.tagName || ''))) return;
  const k = e.key.toLowerCase(), open = $('#sheet').classList.contains('open'), step = 70;
  if (k === 'escape') return closeSheet();
  if (open) return;
  const mv = { arrowleft: [step, 0], a: [step, 0], arrowright: [-step, 0], d: [-step, 0], arrowup: [0, step], w: [0, step], arrowdown: [0, -step], s: [0, -step] }[k];
  if (mv && !(k === 'a' || k === 's' || k === 'd' || k === 'w') ) { e.preventDefault(); return city.panBy(...mv); }
  if (mv) return city.panBy(...mv);
  if (k === '+' || k === '=') return city.zoomBy(1.2); if (k === '-' || k === '_') return city.zoomBy(1 / 1.2);
  if (k === ' ' || k === 'enter') { e.preventDefault(); return openQuick(); }
  if (k === 'f') return fit(); if (k === 'g') return openGallery(); if (k === 'j') return openJeda(); if (k === 'z') return openShare(); if (k === 'x') return fitAll();
});
document.addEventListener('input', (e) => {
  const t = e.target, row = t.closest('.drow');
  if (row && t.dataset.f) draft[+row.dataset.i][t.dataset.f] = t.value;
  if (t.dataset.hname) { const h = habit(t.dataset.hname); h.name = t.value.slice(0, 40) || h.name; save(); syncCity(); }
  if (t.dataset.hrem) { const h = habit(t.dataset.hrem); h.reminder = t.value || h.reminder; delete S.notified[h.id]; save(); }
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.id === 'shsel') { shareSel = t.value; return renderShare(); }
  if (t.id === 'dsh') { S.dayStartHour = +t.value; save(); if (S.onboarded) refresh(); }
  if (t.id === 'fileCam' && t.files && t.files[0]) {
    try { const bmp = await createImageBitmap(t.files[0]); setPhoto(await toBlob(bmp, bmp.width, bmp.height)); } catch (err) { toast('Foto tidak bisa dibaca'); }
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#lightbox').hidden = true; closeSheet(); } });

// ---------- PWA: pasang ke layar utama ----------
let deferredPrompt = null;
const isStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });
window.addEventListener('appinstalled', () => { deferredPrompt = null; toast('Jejak Kota terpasang di layar utama 🎉'); });
async function installApp() {
  if (isStandalone()) return toast('Sudah terpasang di layar utama');
  if (deferredPrompt) { const p = deferredPrompt; deferredPrompt = null; closeSheet(); p.prompt(); try { await p.userChoice; } catch (e) {} return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const embedded = window.top !== window.self;
  sheet(`<h3>Tambahkan ke Layar Utama</h3><p class="sub">Buka Jejak Kota layar penuh dari ikon di HP, dan tetap jalan tanpa internet.</p>
    ${embedded ? '<div class="card"><b>Kamu membuka lewat pratinjau.</b><p class="sub" style="margin:6px 0 0">Buka alamat aplikasi langsung di browser (Chrome/Safari) dulu, baru langkah di bawah bisa dipakai.</p></div>' : ''}
    <h4>${ios ? 'iPhone / iPad (Safari)' : 'Android (Chrome)'}</h4>
    <div class="card">${ios ? '1. Ketuk ikon <b>Bagikan</b> (kotak dengan panah ke atas).<br>2. Pilih <b>Tambah ke Layar Utama</b>.<br>3. Ketuk <b>Tambah</b>.' : '1. Ketuk menu <b>⋮</b> di pojok kanan atas Chrome.<br>2. Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.<br>3. Konfirmasi dengan <b>Instal</b>.'}</div>
    <p class="sub">Pemasangan butuh alamat HTTPS (mis. Cloudflare Pages). Dari berkas lokal atau pratinjau, ikon tidak bisa dipasang.</p>
    <div class="row"><button class="btn" data-act="closesheet">Mengerti</button></div>`);
}
function maybeInstallNudge() {
  if (S.installAsked || isStandalone() || !deferredPrompt) return;
  S.installAsked = true; save();
  setTimeout(() => {
    if (!deferredPrompt || !$('#celebrate').hidden || $('#sheet').classList.contains('open')) return;
    sheet(`<h3>Pasang di layar utama?</h3><p class="sub">Buka Jejak Kota langsung dari ikon di HP: layar penuh, cepat, dan tetap jalan tanpa internet. Check-in jadi satu ketukan.</p>
      <div class="row"><button class="btn ghost" data-act="closesheet">Nanti</button><button class="btn" data-act="install">Pasang</button></div>`);
  }, 2600);
}

// ---------- start ----------
document.querySelectorAll('.ico[data-act]').forEach((b) => (b.innerHTML = svg(b.dataset.ico || b.dataset.act)));
$('#side .tog').innerHTML = svg('toggle');
$('#quick').innerHTML = svg('cam') + '<span>Check-in</span>';
document.querySelectorAll('#dock button[data-nav]').forEach((b) => (b.querySelector('i').innerHTML = svg(b.dataset.nav)));
city.init($('#gl'), { onTap: onCityTap, onFrame: placeLabels });
refresh();
if (S.onboarded && S.habits.length) requestAnimationFrame(() => requestAnimationFrame(fit)); else onboarding(1);
setInterval(() => { updateHud(); syncCity(); checkReminders(); }, 20000);
setTimeout(checkReminders, 1500);
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); // diblokir di pratinjau tertanam: aman diabaikan
if (S.onboarded && /aksi=checkin/.test(location.search)) setTimeout(openQuick, 900);
window.__JK = { tap: onCityTap, S: () => S, refresh, fit, city };
})();
