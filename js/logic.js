/* Jejak Kota — logika inti (murni, tanpa DOM) agar mudah diuji dan nanti dipindah ke Flutter/Capacitor */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JK = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const DAY = 86400000;
  const pad = (n) => String(n).padStart(2, '0');

  // ---------- tanggal ----------
  // "Hari" mengikuti zona waktu perangkat; batas pergantian hari bisa digeser (dayStartHour).
  function todayKey(now, simOffsetDays, dayStartHour) {
    const d = new Date(now.getTime() + (simOffsetDays || 0) * DAY - (dayStartHour || 0) * 3600000);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d, 12); }
  function addDays(k, n) {
    const d = new Date(parseKey(k) + n * DAY);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function diffDays(a, b) { return Math.round((parseKey(b) - parseKey(a)) / DAY); }

  // ---------- Mode Jeda ----------
  // jedaList: [{start, end|null, reason}] — end null = masih berjalan
  function isPaused(key, jedaList) {
    return (jedaList || []).some((r) => key >= r.start && (r.end == null || key <= r.end));
  }
  function startJeda(state, today, endKey, reason) {
    state.jeda = state.jeda || [];
    state.jeda.push({ start: today, end: endKey || null, reason: reason || '' });
  }
  function stopJeda(state, today) {
    const y = addDays(today, -1);
    state.jeda = (state.jeda || []).filter((r) => {
      const active = today >= r.start && (r.end == null || today <= r.end);
      if (!active) return true;
      r.end = y;
      return r.end >= r.start; // jeda yang baru mulai hari ini dibuang
    });
  }

  // ---------- Level (permanen) ----------
  const LEVEL_AT = [0, 1, 30, 100, 365]; // index = level; level 4 opsional
  function levelFor(total) {
    if (total >= 365) return 4;
    if (total >= 100) return 3;
    if (total >= 30) return 2;
    return 1;
  }
  function nextLevel(total) {
    const lv = levelFor(total);
    if (lv >= 4) return null;
    const at = LEVEL_AT[lv + 1];
    return { level: lv + 1, at, remaining: at - total };
  }
  // detail kecil (lampu jalan, pohon, bangku) muncul tiap 7 hari agar kemajuan terasa mingguan
  const detailCount = (total) => Math.floor(total / 7);
  const totalDays = (h) => Object.keys(h.checkins || {}).length;
  const lastCheckin = (h) => Object.keys(h.checkins || {}).sort().pop() || null;

  // ---------- Kondisi (sementara) ----------
  const STAGES = ['Menyala', 'Redup', 'Retak', 'Rusak'];
  function stageFromDays(d) {
    if (d <= 0) return 0;
    if (d < 3) return 1;
    if (d < 7) return 2;
    return 3;
  }
  // hari tanpa check-in sejak check-in terakhir, hari Jeda tidak dihitung
  function daysSince(h, today, jedaList) {
    const last = lastCheckin(h);
    if (!last) return 0;
    let n = 0;
    for (let k = addDays(last, 1); k <= today; k = addDays(k, 1)) {
      if (!isPaused(k, jedaList)) n++;
    }
    return n;
  }
  function conditionStage(h, today, jedaList) {
    if (!lastCheckin(h)) return 1; // bangunan baru: belum menyala, tidak membusuk
    const checkedToday = !!(h.checkins && h.checkins[today]);
    if (checkedToday) return h.cond || 0;
    return Math.max(h.cond || 0, stageFromDays(daysSince(h, today, jedaList)));
  }
  function status(h, today, jedaList) {
    const checkedToday = !!(h.checkins && h.checkins[today]);
    const paused = isPaused(today, jedaList);
    const stage = conditionStage(h, today, jedaList);
    let tone, label;
    if (checkedToday) {
      if (stage > 0) { tone = 'reno'; label = 'Renovasi'; }
      else { tone = 'ok'; label = 'Sudah check-in'; }
    } else if (paused) { tone = 'jeda'; label = 'Jeda'; }
    else if (stage >= 3) { tone = 'bad'; label = 'Rusak — foto hari ini memulai renovasi'; }
    else if (stage === 2) { tone = 'warn'; label = 'Retak — ayo renovasi'; }
    else { tone = 'todo'; label = lastCheckin(h) ? 'Belum check-in' : 'Belum menyala'; }
    return { checkedToday, paused, stage, stageName: STAGES[stage], tone, label };
  }

  // ---------- Streak ----------
  function streak(h, today, jedaList) {
    let k = h.checkins && h.checkins[today] ? today : addDays(today, -1);
    let n = 0;
    for (let i = 0; i < 4000; i++) {
      if (h.checkins && h.checkins[k]) n++;
      else if (!isPaused(k, jedaList)) break;
      k = addDays(k, -1);
    }
    return n;
  }

  // ---------- Check-in ----------
  // payload: {photoId?, note?}. Mengembalikan info untuk animasi/perayaan.
  function applyCheckin(h, today, jedaList, payload) {
    h.checkins = h.checkins || {};
    const entry = Object.assign({ ts: Date.now() }, payload);
    if (h.checkins[today]) { // sudah check-in: ganti bukti, tidak menambah hitungan
      h.checkins[today] = entry;
      return { duplicate: true };
    }
    const prevTotal = totalDays(h);
    const prevLevel = levelFor(prevTotal);
    const d = daysSince(h, today, jedaList);
    const hadAny = prevTotal > 0;
    const consecutive = !hadAny || d <= 1;
    const prevCond = h.cond || 0;
    let cond;
    if (prevCond > 0 && consecutive) cond = 0;                  // dua check-in berturut-turut: pulih penuh
    else cond = hadAny ? Math.max(0, stageFromDays(d) - 1) : 0; // satu check-in: naik satu tingkat
    h.cond = cond;
    h.checkins[today] = entry;
    const total = prevTotal + 1;
    const level = levelFor(total);
    const st = streak(h, today, jedaList);
    return {
      duplicate: false, total, level, prevLevel,
      leveledUp: level > prevLevel,
      streak: st,
      festival: st > 0 && st % 7 === 0,
      renovating: cond > 0,
      recoveredFully: prevCond > 0 && cond === 0,
    };
  }

  // ---------- Misi & siklus waktu ----------
  function missionLeft(habits, today, jedaList) {
    return habits.filter((h) => !(h.checkins && h.checkins[today]) && !isPaused(today, jedaList)).length;
  }
  function phaseOfDay(hourFloat) {
    if (hourFloat >= 4 && hourFloat < 6) return 'subuh';
    if (hourFloat >= 6 && hourFloat < 15.5) return 'siang';
    if (hourFloat >= 15.5 && hourFloat < 18.5) return 'petang';
    return 'malam';
  }

  // ---------- Alat uji (Pengaturan > Mode Uji) ----------
  function backfill(h, n, today) {
    h.checkins = h.checkins || {};
    let k = addDays(today, -1), added = 0;
    for (let i = 0; i < 4000 && added < n; i++) {
      if (!h.checkins[k]) { h.checkins[k] = { ts: Date.now(), note: '(riwayat uji)' }; added++; }
      k = addDays(k, -1);
    }
    h.cond = 0;
    return added;
  }

  return {
    todayKey, addDays, diffDays, isPaused, startJeda, stopJeda,
    levelFor, nextLevel, detailCount, totalDays, lastCheckin, LEVEL_AT,
    STAGES, stageFromDays, daysSince, conditionStage, status, streak,
    applyCheckin, missionLeft, phaseOfDay, backfill,
  };
});
