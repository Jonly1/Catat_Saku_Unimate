'use strict';
/* Titik mulai aplikasi: tema, cek sesi, pasang listener auth. */

paintTheme();
enterFx($('#login'));
if (!sb){ authMsg(NO_CFG); }
else {
  setAuthBusy(true); authMsg('Memeriksa sesi…', true);
  sb.auth.onAuthStateChange((ev, session) => {
    // jangan panggil API Supabase langsung di dalam callback ini, tunda dulu
    setTimeout(() => {
      if (ev === 'PASSWORD_RECOVERY') $('#m-newpass').classList.remove('hidden');
      if (session && session.user) startSession(session.user);
      else {
        if (uid) endSession();
        if (!starting){ setAuthBusy(false); if (ev === 'INITIAL_SESSION') authMsg(''); }
      }
    }, 0);
  });
  setTimeout(() => { if (!uid && !starting) setAuthBusy(false); }, 5000);
}
