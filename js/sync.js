'use strict';
/* Sinkronisasi data ke/dari database Supabase. */

/* ---------- Sinkronisasi ke Supabase ---------- */
const sync = { tx:new Map(), set:'', busy:false, again:false, fail:false, retry:null };
const snapTx = t => JSON.stringify([t.a, t.c, t.d, t.type]);
const setRow = () => { const M = S.money; return { budget:M.budget, reset_day:M.resetDay, thr:M.thr, remind:M.remind, daily_lock:M.lock, daily_limit:M.limit, custom:M.custom, last_cat:M.last }; };
const txRow = (t, u) => ({ user_id:u, id:t.id, type:t.type, category:t.c, amount:t.a, tx_date:t.d });
const chunk = (a, n) => { const r = []; for (let i = 0; i < a.length; i += n) r.push(a.slice(i, i + n)); return r; };
const wait = ms => new Promise(r => setTimeout(r, ms));

// Dipanggil di semua tempat yang dulu menyimpan ke localStorage. Hanya mengirim yang berubah.
function save(){ if (uid) flush(); }

async function flush(){
  if (!sb || !uid) return;
  if (sync.busy){ sync.again = true; return; }
  sync.busy = true; clearTimeout(sync.retry);
  const me = uid;
  try {
    do {
      sync.again = false;
      const sj = JSON.stringify(setRow());
      if (sj !== sync.set){
        const { error } = await sb.from('settings').upsert({ user_id:me, ...JSON.parse(sj) });
        if (error) throw error;
        sync.set = sj;
      }
      const cur = new Set(S.money.tx.map(t => t.id));
      const del = [...sync.tx.keys()].filter(id => !cur.has(id));
      const up = S.money.tx.filter(t => sync.tx.get(t.id) !== snapTx(t));
      for (const part of chunk(del, 200)){
        const { error } = await sb.from('transactions').delete().eq('user_id', me).in('id', part);
        if (error) throw error;
        part.forEach(id => sync.tx.delete(id));
      }
      for (const part of chunk(up, 200)){
        const { error } = await sb.from('transactions').upsert(part.map(t => txRow(t, me)), { onConflict:'user_id,id' });
        if (error) throw error;
        part.forEach(t => sync.tx.set(t.id, snapTx(t)));
      }
      if (me !== uid) break;
    } while (sync.again);
    sync.fail = false;
  } catch(e){
    console.error('Sinkronisasi gagal', e);
    sync.fail = true;
    toast('Gagal menyimpan ke server. Akan dicoba lagi.');
    sync.retry = setTimeout(flush, 8000);
  } finally { sync.busy = false; }
}
async function settle(){ await flush(); for (let i = 0; sync.busy && i < 100; i++) await wait(100); }
addEventListener('online', () => flush());
addEventListener('beforeunload', e => { if (uid && (sync.busy || sync.fail)){ e.preventDefault(); e.returnValue = ''; } });

async function loadAll(user){
  const [pf, st] = await Promise.all([
    sb.from('profiles').select('name,nim').eq('id', user.id).maybeSingle(),
    sb.from('settings').select('*').eq('user_id', user.id).maybeSingle()
  ]);
  if (pf.error) throw pf.error;
  if (st.error) throw st.error;
  const rows = [];
  for (let from = 0; ; from += 1000){
    const { data, error } = await sb.from('transactions').select('id,type,category,amount,tx_date').eq('user_id', user.id).order('id').range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  const meta = user.user_metadata || {}, next = mk(), s = st.data;
  const email = user.email || '';
  const realName = (pf.data?.name || meta.name || meta.full_name || '').trim();
  const nim = (pf.data?.nim || meta.nim || '').trim();
  // "lengkap" = nama asli dan NIM sudah terisi. Akun Google baru belum punya NIM, jadi wajib melengkapi dulu.
  next.user = { email, name:realName || email.split('@')[0] || 'Mahasiswa', nim, complete:!!(realName && nim), prefName:realName };
  if (s) Object.assign(next.money, { budget:+s.budget, resetDay:+s.reset_day, thr:+s.thr, remind:s.remind || '19:00', lock:!!s.daily_lock, limit:+s.daily_limit, custom:Array.isArray(s.custom) ? s.custom : [], last:s.last_cat || BASE[0] });
  next.money.tx = rows.map(r => ({ id:Number(r.id), type:r.type, c:r.category, a:Number(r.amount), d:r.tx_date }));
  const rowStale = !!(realName && nim) && (!pf.data || pf.data.name !== realName || pf.data.nim !== nim);
  return { next, hasSet:!!s, rowStale };
}
