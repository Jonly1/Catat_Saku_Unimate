'use strict';
/* Pengingat harian dan pergantian hari. */

setInterval(() => {
  const d = iso(new Date());
  if (U.today !== d){ U.today = d; if (uid) refresh(); }
  if (!uid) return;
  const M = S.money;
  let last = ''; try { last = localStorage.getItem('catatsaku.notified') || ''; } catch(e){}
  if (M.budget > 0 && !M.tx.some(t => t.d === d) && nowHM() >= M.remind && last !== d && 'Notification' in window && Notification.permission === 'granted'){
    try { new Notification('CatatSaku', { body: 'Sudah catat pengeluaran hari ini?' }); } catch(e){}
    try { localStorage.setItem('catatsaku.notified', d); } catch(e){}
  }
}, 30000);
