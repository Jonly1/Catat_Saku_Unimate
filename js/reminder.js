'use strict';

function reminderTick(){
  const d = iso(new Date());
  if (U.today !== d){ U.today = d; if (uid) refresh(); }
  if (!uid || !notifOn()) return;
  const M = S.money;
  let last = ''; try { last = localStorage.getItem('catatsaku.notified') || ''; } catch(e){}
  const sudah = M.tx.some(t => t.d === d) || (S.sk && S.sk.checks.includes(d));
  if (M.budget > 0 && !sudah && nowHM() >= M.remind && last !== d){
    const n = typeof streak === 'function' ? streak() : 0;
    warnNow(n ? 'Streak terancam putus!' : 'Pengingat harian', n ? `Streak ${n} harimu belum aman hari ini. Catat pengeluaran atau tandai nggak jajan sebelum tengah malam.` : 'Sudah catat pengeluaran hari ini? Catat sekarang supaya saldomu tetap akurat.');
    try { localStorage.setItem('catatsaku.notified', d); } catch(e){}
  }
}
setInterval(reminderTick, 30000);
