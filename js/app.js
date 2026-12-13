'use strict';

const hashParams = new URLSearchParams(AUTH_HASH.replace(/^#/, ''));
const isRecovery = hashParams.get('type') === 'recovery';
const hashError = !hashParams.get('error') ? '' :
  hashParams.get('error_code') === 'otp_expired'
    ? 'Tautan sudah kedaluwarsa atau sudah pernah dipakai. Minta tautan baru lewat "Lupa kata sandi?", lalu klik sekali saja.'
    : 'Tautan tidak valid: ' + (hashParams.get('error_description') || hashParams.get('error'));
if (hashError) history.replaceState(null, '', location.pathname + location.search);

recovering = isRecovery && !hashError; 

setMode('masuk');
paintTheme();
enterFx($('#login'));
if (!sb){ authMsg(NO_CFG); }
else {
  setAuthBusy(true); authMsg('Memeriksa sesi…', true);
  sb.auth.onAuthStateChange((ev, session) => {
    
    setTimeout(() => {
      if (ev === 'PASSWORD_RECOVERY') recovering = true;
      if (session && session.user){
       
        if (recovering){ if (view !== 'newpass') showView('newpass'); setAuthBusy(false); return; }
        startSession(session.user);
      } else {
        if (uid) endSession();
        if (!starting){ setAuthBusy(false); if (ev === 'INITIAL_SESSION') authMsg(hashError); }
      }
    }, 0);
  });
  setTimeout(() => { if (!uid && !starting) setAuthBusy(false); }, 5000);
}
