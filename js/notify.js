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
    setNotif(true); toast(msg); playWarning(1); // bunyi singkat sebagai tanda aktif
  }
  const sub = $('#nSub'); if (sub) sub.textContent = notifSub();
}

/* ---------- Suara peringatan (Web Audio, tanpa file) ---------- */
let actx = null, sirenStop = null;
function unlockAudio(){
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    actx = actx || new AC();
    if (actx.state === 'suspended') actx.resume();
  } catch(e){}
}
// Peramban baru mengizinkan suara setelah pengguna menyentuh halaman sekali, jadi siapkan sejak sentuhan pertama
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, unlockAudio, { passive:true }));

function stopWarning(){
  if (sirenStop) sirenStop();
  try { navigator.vibrate && navigator.vibrate(0); } catch(e){}
}
function playWarning(cycles = 4){
  stopWarning();
  if (!actx) return false;
  const run = () => {
    const t0 = actx.currentTime + 0.05, step = 0.3, n = cycles * 2;
    const g = actx.createGain(), o = actx.createOscillator();
    o.type = 'square'; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(0.0001, t0);
    for (let i = 0; i < n; i++){            // nada tinggi dan rendah bergantian, seperti alarm
      const t = t0 + i * step;
      o.frequency.setValueAtTime(i % 2 ? 640 : 960, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.03);
      g.gain.setValueAtTime(0.28, t + step - 0.06);
      g.gain.linearRampToValueAtTime(0.0001, t + step - 0.02);
    }
    o.start(t0); o.stop(t0 + n * step + 0.05);
    sirenStop = () => { try { o.stop(); } catch(e){} try { g.disconnect(); } catch(e){} sirenStop = null; };
  };
  if (actx.state === 'running') run(); else actx.resume().then(run).catch(() => {});
  try { navigator.vibrate && navigator.vibrate([300, 120, 300, 120, 300]); } catch(e){}
  return true;
}

/* ---------- Layar peringatan besar ---------- */
let wPrev = null;
function warnNow(title, msg, cycles = 4){
  $('#wTitle').textContent = title; $('#wMsg').textContent = msg;
  if ($('#warnBox').classList.contains('hidden')) wPrev = document.activeElement;
  $('#warnBox').classList.remove('hidden');
  setTimeout(() => $('#wOk').focus(), 30);
  playWarning(cycles);
  if (document.hidden) sysNotify(title, msg); // tab sedang tidak dilihat: kirim juga notifikasi sistem
}
function closeWarn(){
  $('#warnBox').classList.add('hidden'); stopWarning();
  try { wPrev && wPrev.focus && wPrev.focus(); } catch(e){} wPrev = null;
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#warnBox').classList.contains('hidden')) closeWarn(); });
function sysNotify(title, body){
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const n = new Notification('⚠️ ' + title, { body, tag:'catatsaku-warn', renotify:true, requireInteraction:true, vibrate:[300, 120, 300, 120, 300] });
    n.onclick = () => { window.focus(); n.close(); };
  } catch(e){} // sebagian peramban HP hanya mengizinkan lewat service worker
}
function testWarn(){
  unlockAudio();
  warnNow('Tes peringatan', 'Beginilah tampilan dan suara peringatan saat saldomu menipis. Kalau tidak ada suara, cek volume dan pastikan perangkat tidak dalam mode senyap.', 3);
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
