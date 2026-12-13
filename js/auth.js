'use strict';
/* Login, daftar, Google, lupa kata sandi, sesi, profil, impor data lama. */

/* ---------- Sesi & login ---------- */
let starting = false, mode = 'masuk', view = 'login', recovering = false, pending = null;
const back = () => location.protocol === 'file:' ? undefined : location.origin + location.pathname;
const NO_CFG = 'Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_ANON_KEY di bagian KONFIGURASI SUPABASE pada file ini.';

function authMsg(t, ok){ $$('.authmsg').forEach(e => { e.textContent = t || ''; e.className = 'note authmsg' + (t ? (ok ? ' ok' : ' bad') : ''); }); }
function setAuthBusy(b){ $$('.login form button').forEach(x => x.disabled = b); }

// Layar login punya empat halaman: 'login', 'reset' (lupa kata sandi), 'newpass' (kata sandi baru dari tautan email),
// 'lengkapi' (wajib isi nama + NIM sebelum akun bisa dipakai)
function showView(v){
  view = v;
  $('#loginForm').hidden = v !== 'login';
  $('#resetForm').hidden = v !== 'reset';
  $('#newPassForm').hidden = v !== 'newpass';
  $('#completeForm').hidden = v !== 'lengkapi';
  authMsg('');
  if (v === 'reset'){ $('#rEmail').value = $('#lEmail').value.trim(); setTimeout(() => $('#rEmail').focus(), 50); }
  if (v === 'newpass') setTimeout(() => $('#npPass').focus(), 50);
  if (v === 'lengkapi') setTimeout(() => ($('#cName').value ? $('#cNim') : $('#cName')).focus(), 50);
}

// Aturan data pendaftaran (dipakai saat daftar, melengkapi akun, dan ubah profil)
const cleanName = s => s.trim().replace(/\s+/g, ' ');
function validProfile(name, nim){
  if (name.length < 3) return 'Nama lengkap minimal 3 huruf.';
  if (!/^[A-Za-z0-9.\-]{5,30}$/.test(nim)) return 'NIM tidak valid. Isi 5 sampai 30 karakter (huruf atau angka), tanpa spasi.';
  return '';
}
function setMode(m){
  mode = m;
  $$('#authTabs button').forEach(b => { b.classList.toggle('on', b.dataset.m === m); b.setAttribute('aria-selected', b.dataset.m === m); });
  $('#signupOnly').hidden = m !== 'daftar';
  $('#lPass').autocomplete = m === 'daftar' ? 'new-password' : 'current-password';
  $('#authBtn').textContent = m === 'daftar' ? 'Daftar' : 'Masuk';
  $('#forgotBtn').hidden = m === 'daftar';
  $('#gTxt').textContent = m === 'daftar' ? 'Daftar dengan Google' : 'Masuk dengan Google';
  $('#swHint').innerHTML = m === 'daftar'
    ? 'Sudah punya akun? <button type="button" class="link" onclick="setMode(\'masuk\')">Masuk</button>'
    : 'Belum punya akun? <button type="button" class="link" onclick="setMode(\'daftar\')">Daftar dulu</button>';
  authMsg('');
}
function authErr(e){
  console.error('Auth error:', e); // detail asli untuk debugging (F12 > Console)
  const m = String(e && e.message || '').toLowerCase();
  if (m.includes('error sending') || m.includes('smtp') || (e && e.code === 'unexpected_failure')) return 'Server gagal mengirim email. Cek pengaturan SMTP di Supabase (username, SMTP key, dan alamat pengirim).';
  if (m.includes('invalid login')) return 'Email atau kata sandi salah. Belum punya akun? Pilih tab "Daftar" dulu.';
  if (m.includes('not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masuk emailmu.';
  if (m.includes('different from the old')) return 'Kata sandi baru harus berbeda dari yang lama.';
  if (m.includes('already registered')) return 'Email ini sudah terdaftar. Silakan masuk.';
  if (m.includes('rate limit') || (e && e.status === 429)) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  if (m.includes('password')) return 'Kata sandi kurang kuat. Pakai minimal 8 karakter.';
  if (m.includes('not authorized')) return 'Email ini belum diizinkan oleh Supabase. Biasanya SMTP sendiri belum aktif atau belum tersimpan (Authentication > Emails > SMTP Settings).';
  // pesan asli ditampilkan supaya penyebabnya bisa dilacak
  const detail = (e && (e.message || e.msg)) ? String(e.message || e.msg).slice(0, 140) : 'tidak diketahui';
  return 'Terjadi kesalahan: ' + detail + (e && (e.code || e.status) ? ' [' + (e.code || e.status) + ']' : '');
}

async function doAuth(e){
  e.preventDefault();
  if (!sb) return authMsg(NO_CFG);
  const email = $('#lEmail').value.trim(), pass = $('#lPass').value;
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return authMsg('Isi email yang valid.');
  if (!pass) return authMsg('Isi kata sandi.');
  if (mode === 'daftar'){
    const name = cleanName($('#lName').value), nim = $('#lNim').value.trim();
    const bad = validProfile(name, nim);
    if (bad) return authMsg(bad);
    if (pass.length < 8) return authMsg('Kata sandi minimal 8 karakter.');
    setAuthBusy(true); authMsg('Mendaftarkan akun…', true);
    const { data, error } = await sb.auth.signUp({ email, password:pass, options:{ data:{ name, nim }, emailRedirectTo:back() } });
    if (error){ setAuthBusy(false); return authMsg(authErr(error)); }
    if (data.user && data.user.identities && !data.user.identities.length){ setAuthBusy(false); return authMsg('Email ini sudah terdaftar. Silakan masuk.'); }
    if (!data.session){ setAuthBusy(false); setMode('masuk'); authMsg('Pendaftaran berhasil. Klik tautan konfirmasi di emailmu, lalu masuk.', true); }
    return; // kalau langsung dapat sesi, onAuthStateChange yang melanjutkan
  }
  setAuthBusy(true); authMsg('');
  const { error } = await sb.auth.signInWithPassword({ email, password:pass });
  if (error){ setAuthBusy(false); authMsg(authErr(error)); }
}
async function googleLogin(){
  if (!sb) return authMsg(NO_CFG);
  if (location.protocol === 'file:') return authMsg('Login Google butuh aplikasi yang dibuka lewat alamat http/https (sudah di-hosting), bukan langsung dari file.');
  setAuthBusy(true); authMsg('');
  const { error } = await sb.auth.signInWithOAuth({ provider:'google', options:{ redirectTo:back() } });
  if (error){ setAuthBusy(false); authMsg(authErr(error)); }
}
async function sendReset(e){
  e.preventDefault();
  if (!sb) return authMsg(NO_CFG);
  const email = $('#rEmail').value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return authMsg('Isi email yang valid.');
  setAuthBusy(true); authMsg('');
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo:back() });
  setAuthBusy(false);
  if (error) authMsg(authErr(error));
  else authMsg('Jika email itu terdaftar, tautan reset sudah dikirim (berlaku sekitar 1 jam). Cek juga folder spam, lalu klik tautannya sekali saja.', true);
}
async function saveNewPass(e){
  e.preventDefault();
  const p = $('#npPass').value, p2 = $('#npPass2').value;
  if (p.length < 8) return authMsg('Kata sandi minimal 8 karakter.');
  if (p !== p2) return authMsg('Kata sandi dan pengulangannya tidak sama.');
  setAuthBusy(true); authMsg('');
  const { data, error } = await sb.auth.updateUser({ password:p });
  if (error){ setAuthBusy(false); return authMsg(authErr(error)); }
  recovering = false; $('#newPassForm').reset(); setAuthBusy(false); showView('login');
  if (data && data.user) await startSession(data.user);
  toast('Kata sandi berhasil diperbarui.');
}
async function cancelRecovery(){
  recovering = false; $('#newPassForm').reset(); showView('login');
  try { await sb.auth.signOut(); } catch(e){}
}

async function startSession(user){
  if (starting || uid === user.id) return;
  if (pending && pending.user.id === user.id) return; // sedang di halaman "Lengkapi akun"
  starting = true; setAuthBusy(true); authMsg('Memuat data…', true);
  try {
    const { next, hasSet, rowStale } = await loadAll(user);
    if (!next.user.complete){
      // Akun belum terdaftar lengkap (mis. baru pertama kali login Google): tahan di layar login sampai nama + NIM diisi
      pending = { user, next, hasSet };
      showView('lengkapi');
      $('#cName').value = next.user.prefName || '';
      authMsg('Akun ini belum terdaftar lengkap. Isi nama dan NIM untuk membuat akunmu.', true);
      return;
    }
    if (rowStale){ const { error } = await sb.from('profiles').upsert({ id:user.id, name:next.user.name, nim:next.user.nim }); if (error) throw error; }
    await finishSession(user, next, hasSet);
  } catch(err){
    console.error(err);
    authMsg('Gagal memuat data dari server. Periksa koneksi lalu coba masuk lagi.');
    try { await sb.auth.signOut(); } catch(e){}
  } finally { starting = false; setAuthBusy(false); }
}
async function finishSession(user, next, hasSet){
  S = next;
  sync.tx = new Map(S.money.tx.map(t => [t.id, snapTx(t)]));
  sync.set = hasSet ? JSON.stringify(setRow()) : '';
  uid = user.id;
  Object.assign(U, fresh(), { tab:'catat', range:'periode', fc:'', day:'', shown:0 });
  enter();
  if (!hasSet) save();
  await offerImport();
  toast(`Selamat datang, ${S.user.name.split(' ')[0]}!`);
}
async function saveComplete(e){
  e.preventDefault();
  if (!pending) return showView('login');
  const name = cleanName($('#cName').value), nim = $('#cNim').value.trim();
  const bad = validProfile(name, nim);
  if (bad) return authMsg(bad);
  setAuthBusy(true); authMsg('');
  const { error } = await sb.from('profiles').upsert({ id:pending.user.id, name, nim });
  if (error){ console.error(error); setAuthBusy(false); return authMsg('Gagal menyimpan data. Coba lagi.'); }
  const p = pending; pending = null;
  p.next.user = { ...p.next.user, name, nim, complete:true };
  $('#completeForm').reset(); showView('login');
  starting = true;
  try { await finishSession(p.user, p.next, p.hasSet); }
  catch(err){ console.error(err); authMsg('Gagal memuat data dari server. Coba masuk lagi.'); try { await sb.auth.signOut(); } catch(e){} }
  finally { starting = false; setAuthBusy(false); }
}
async function cancelComplete(){
  pending = null; $('#completeForm').reset(); showView('login');
  try { await sb.auth.signOut(); } catch(e){}
}

function endSession(){
  uid = null; clearTimeout(sync.retry);
  sync.tx = new Map(); sync.set = ''; sync.fail = false;
  S = mk(); Object.assign(U, fresh(), { tab:'catat', range:'periode', fc:'', day:'', shown:0 });
  clearFx(); $$('.tab').forEach(e => e.innerHTML = '');
  closeModal('m-profile'); closeWarn();
  $('#loginForm').reset(); $('#resetForm').reset(); $('#newPassForm').reset(); $('#completeForm').reset();
  recovering = false; pending = null; setMode('masuk'); showView('login'); setAuthBusy(false);
  $('#login').classList.remove('hidden');
}
function enter(){ $('#login').classList.add('hidden'); go('catat'); }

async function logout(){
  if (!await ask('Keluar dari akun?', 'Data uangmu tersimpan di akun dan muncul lagi saat kamu masuk.', 'Keluar', '👋')) return;
  await settle();
  if (sync.fail && !await ask('Ada data belum tersimpan', 'Koneksi bermasalah, sebagian perubahan belum terkirim ke server. Tetap keluar?', 'Keluar', '⚠️')) return;
  await sb.auth.signOut();
}
async function saveProfile(e){
  e.preventDefault();
  const name = cleanName($('#pfName').value), nim = $('#pfNim').value.trim();
  const bad = validProfile(name, nim);
  if (bad) return toast(bad);
  const { error } = await sb.from('profiles').upsert({ id:uid, name, nim });
  if (error){ console.error(error); return toast('Profil gagal disimpan. Coba lagi.'); }
  S.user = { ...S.user, name, nim, complete:true }; closeModal('m-profile'); refresh(); toast('Profil diperbarui.');
}

// Data dari versi lama (disimpan di peramban) bisa dipindah ke akun, sekali saja
async function offerImport(){
  let old; try { old = JSON.parse(localStorage.getItem(LEGACY)); } catch(e){ return; }
  const m = old && old.money;
  if (!m || !(m.budget > 0 || (m.tx && m.tx.length))) return;
  if (S.money.budget > 0 || S.money.tx.length) return;
  const flag = 'catatsaku.imp.' + uid;
  try { if (localStorage.getItem(flag)) return; } catch(e){}
  const yes = await ask('Impor data lama?', `Ada ${(m.tx || []).length} transaksi dari versi lama di peramban ini. Pindahkan ke akunmu?`, 'Impor', '📥');
  try { localStorage.setItem(flag, '1'); } catch(e){}
  if (!yes) return;
  const seen = new Set(), clamp = (v, lo, hi, d) => Math.min(hi, Math.max(lo, Math.floor(+v) || d));
  const tx = (Array.isArray(m.tx) ? m.tx : []).filter(t => t && Number.isFinite(+t.id) && +t.a > 0 && +t.a <= 999999999 && /^\d{4}-\d{2}-\d{2}$/.test(t.d) && typeof t.c === 'string' && t.c.length && t.c.length <= 40 && !seen.has(Math.floor(+t.id)) && seen.add(Math.floor(+t.id)))
    .map(t => ({ id:Math.floor(+t.id), type:t.type === 'in' ? 'in' : 'out', c:t.c, a:Math.floor(+t.a), d:t.d }));
  S.money = { ...S.money,
    budget:clamp(m.budget, 0, 999999999, 0), resetDay:clamp(m.resetDay, 1, 31, 1), thr:clamp(m.thr, 1, 100, 20),
    limit:clamp(m.limit, 0, 999999999, 0), lock:m.lock !== false, remind:/^\d\d:\d\d$/.test(m.remind) ? m.remind : '19:00',
    custom:(Array.isArray(m.custom) ? m.custom : []).filter(c => typeof c === 'string' && c.length && c.length <= 20).slice(0, 30),
    last:typeof m.last === 'string' ? m.last : BASE[0], tx };
  await settle();
  if (!sync.fail){ try { localStorage.removeItem(LEGACY); } catch(e){} toast('Data lama berhasil dipindah ke akunmu.'); }
  refresh();
}
