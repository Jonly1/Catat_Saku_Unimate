'use strict';
/* Pengingat harian dan pergantian hari. */

function reminderTick(){
  const d = iso(new Date());
  if (U.today !== d){ U.today = d; if (uid) refresh(); }
  if (!uid || !notifOn()) return;
  const M = S.money;
  let last = ''; try { last = localStorage.getItem('catatsaku.notified') || ''; } catch(e){}
  if (M.budget > 0 && !M.tx.some(t => t.d === d) && nowHM() >= M.remind && last !== d){
    warnNow('Pengingat harian', 'Sudah catat pengeluaran hari ini? Catat sekarang supaya saldomu tetap akurat.', 2);
    try { localStorage.setItem('catatsaku.notified', d); } catch(e){}
  }
}
setInterval(reminderTick, 30000);
