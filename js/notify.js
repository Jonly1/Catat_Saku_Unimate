'use strict';
/* Notifikasi peringatan: saklar aktif/nonaktif, layar peringatan besar, suara sirine, notifikasi sistem. */

/* ---------- Saklar (disimpan per akun, di perangkat ini) ---------- */
const NOTIF_KEY = 'catatsaku.notif';
const nKey = () => NOTIF_KEY + '.' + (uid || '');
function notifOn(){
  let v = null; try { v = localStorage.getItem(nKey()); } catch(e){}
  if (v === '1') return true;
  if (v === '0') return false;
  // belum pernah diatur: ikut perilaku lama (aktif kalau izin notifikasi sudah diberikan)
  return 'Notification' in window && Notification.permission === 'granted';
}
function setNotif(on){ try { localStorage.setItem(nKey(), on ? '1' : '0'); } catch(e){} }
function notifSub(){
  if (!notifOn()) return 'Nonaktif. Geser untuk menyalakan.';
  const sys = 'Notification' in window ? Notification.permission : 'unsupported';
  return 'Aktif: layar peringatan besar + suara' + (sys === 'granted' ? ' + notifikasi sistem' : sys === 'denied' ? ' (notifikasi sistem diblokir peramban)' : '');
}
async function toggleNotif(el){
  unlockAudio();
  if (!el.checked){ setNotif(false); stopWarning(); toast('Notifikasi dimatikan.'); }
  else {
    let msg = 'Notifikasi aktif.';
    if (!('Notification' in window)) msg = 'Notifikasi sistem tidak didukung peramban ini. Peringatan layar besar + suara tetap aktif.';
    else if (Notification.permission === 'default'){
      let p = 'default'; try { p = await Notification.requestPermission(); } catch(e){}
      if (p !== 'granted') msg = 'Izin notifikasi sistem tidak diberikan. Peringatan layar besar + suara tetap aktif.';
    } else if (Notification.permission === 'denied') msg = 'Notifikasi sistem diblokir di pengaturan peramban. Peringatan layar besar + suara tetap aktif.';
    setNotif(true); toast(msg); playBeep(); // bunyi singkat sebagai tanda aktif
  }
  const sub = $('#nSub'); if (sub) sub.textContent = notifSub();
}

/* ---------- Volume (disimpan di perangkat ini, karena volume tiap perangkat beda) ---------- */
const VOL_KEY = 'catatsaku.vol';
function getVol(){
  let v = NaN; try { v = parseInt(localStorage.getItem(VOL_KEY), 10); } catch(e){}
  return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 50;
}
const volGain = () => getVol() / 100 * 0.8;           // 0% = senyap, 100% = paling keras
const volLabel = () => getVol() ? getVol() + '%' : '0% (senyap)';
function onVol(val){
  try { localStorage.setItem(VOL_KEY, String(Math.round(+val))); } catch(e){}
  ['#vv'].forEach(s => { const e = $(s); if (e) e.textContent = volLabel(); });
  ['#sV', '#wVol'].forEach(s => { const e = $(s); if (e && e.value !== String(getVol())) e.value = getVol(); });
  if (curMaster) curMaster.gain.value = volGain();      // langsung berubah walau sirine sedang bunyi
}
function previewVol(){ unlockAudio(); playBeep(); }      // bunyi singkat saat slider dilepas

/* ---------- Suara peringatan (Web Audio, tanpa file) ---------- */
let actx = null, curMaster = null, sirenStop = null, sirenToken = 0;
function unlockAudio(){
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    actx = actx || new AC();
    if (actx.state === 'suspended') actx.resume();
  } catch(e){}
}
// Peramban baru mengizinkan suara setelah pengguna menyentuh halaman sekali, jadi siapkan sejak sentuhan pertama
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, unlockAudio, { passive:true }));

const STEP = 0.3, VIB = [300, 120, 300, 120, 300, 700];  // pola getar 1,84 detik, diulang terus
// Satu bunyi pendek (tanda aktif / contoh volume)
function playBeep(){
  if (!actx || volGain() <= 0) return;
  const go = () => {
    const t = actx.currentTime + 0.02, o = actx.createOscillator(), g = actx.createGain(), m = actx.createGain();
    o.type = 'square'; o.frequency.value = 960; o.connect(g); g.connect(m); m.connect(actx.destination);
    m.gain.value = volGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 0.02);
    g.gain.setValueAtTime(1, t + 0.2); g.gain.linearRampToValueAtTime(0.0001, t + 0.25);
    o.start(t); o.stop(t + 0.3);
  };
  if (actx.state === 'running') go(); else actx.resume().then(go).catch(() => {});
}
// Sirine tanpa henti: dijadwalkan beberapa detik ke depan, terus diperpanjang sampai stopWarning()
function startSiren(){
  const o = actx.createOscillator(), g = actx.createGain(), m = actx.createGain();
  o.type = 'square'; o.connect(g); g.connect(m); m.connect(actx.destination);
  m.gain.value = volGain(); curMaster = m;
  g.gain.setValueAtTime(0.0001, actx.currentTime);
  let next = actx.currentTime + 0.05, i = 0;
  const fill = () => {
    while (next < actx.currentTime + 3){
      o.frequency.setValueAtTime(i % 2 ? 640 : 960, next);   // nada tinggi dan rendah bergantian, seperti alarm
      g.gain.setValueAtTime(0.0001, next);
      g.gain.linearRampToValueAtTime(1, next + 0.03);
      g.gain.setValueAtTime(1, next + STEP - 0.06);
      g.gain.linearRampToValueAtTime(0.0001, next + STEP - 0.02);
      next += STEP; i++;
    }
  };
  fill(); o.start();
  const timer = setInterval(fill, 500);
  return () => { clearInterval(timer); try { o.stop(); } catch(e){} try { g.disconnect(); m.disconnect(); } catch(e){} if (curMaster === m) curMaster = null; };
}
function playWarning(){
  stopWarning();
  const token = sirenToken, stops = [];
  sirenStop = () => stops.forEach(f => { try { f(); } catch(e){} });
  if (actx){
    const run = () => { if (token === sirenToken) stops.push(startSiren()); };
    if (actx.state === 'running') run(); else actx.resume().then(run).catch(() => {});
  }
  if (navigator.vibrate){
    const vib = () => { try { navigator.vibrate(VIB); } catch(e){} };
    vib(); const t = setInterval(vib, 1850);
    stops.push(() => { clearInterval(t); try { navigator.vibrate(0); } catch(e){} });
  }
  return !!actx;
}
function stopWarning(){
  sirenToken++;
  if (sirenStop){ const f = sirenStop; sirenStop = null; f(); }
}

/* ---------- Layar peringatan besar ---------- */
let wPrev = null;
function warnNow(title, msg){
  $('#wTitle').textContent = title; $('#wMsg').textContent = msg;
  if ($('#warnBox').classList.contains('hidden')) wPrev = document.activeElement;
  $('#warnBox').classList.remove('hidden');
  $('#wVol').value = getVol();
  setTimeout(() => $('#wOk').focus(), 30);
  playWarning();   // berulang terus sampai tombol Mengerti ditekan
  if (document.hidden) sysNotify(title, msg); // tab sedang tidak dilihat: kirim juga notifikasi sistem
}
function closeWarn(){
  $('#warnBox').classList.add('hidden'); stopWarning();
  try { wPrev && wPrev.focus && wPrev.focus(); } catch(e){} wPrev = null;
}
function sysNotify(title, body){
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const n = new Notification('⚠️ ' + title, { body, tag:'catatsaku-warn', renotify:true, requireInteraction:true, vibrate:[300, 120, 300, 120, 300] });
    n.onclick = () => { window.focus(); n.close(); };
  } catch(e){} // sebagian peramban HP hanya mengizinkan lewat service worker
}
function testWarn(){
  unlockAudio();
  warnNow('Tes peringatan', 'Beginilah tampilan dan suara peringatan saat saldomu menipis. Kalau tidak ada suara, cek volume dan pastikan perangkat tidak dalam mode senyap.');
}

/* ---------- Kapan peringatan muncul ---------- */
// tingkat bahaya: 0 aman, 1 jatah harian terlewati, 2 saldo menipis, 3 saldo habis
function dangerLevel(k){
  const M = S.money;
  if (!(M.budget > 0)) return 0;
  if (k.saldo <= 0) return 3;
  if (k.saldo <= k.total * M.thr / 100) return 2;
  if (k.hari > k.jatah) return 1;
  return 0;
}
// dipanggil setelah mencatat pengeluaran: hanya bunyi saat keadaan BARU memburuk, supaya tidak berisik terus
function warnCheck(before, after){
  if (!notifOn()) return;
  const a = dangerLevel(before), b = dangerLevel(after);
  if (b <= a) return;
  const pct = after.total > 0 ? Math.max(0, Math.round(after.saldo / after.total * 100)) : 0;
  if (b === 3) warnNow('Uang saku habis!', `Sisa saldo ${rp(Math.max(0, after.saldo))}. Tahan dulu belanja sampai periode berikutnya.`);
  else if (b === 2) warnNow('Saldo menipis!', `Sisa saldo tinggal ${rp(after.saldo)} (${pct}% dari uang saku). Kurangi pengeluaran.`);
  else warnNow('Jatah hari ini terlewati!', `Hari ini kamu sudah memakai ${rp(after.hari)}, melewati jatah ${rp(after.jatah)}.`);
}
