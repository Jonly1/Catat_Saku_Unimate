'use strict';

/* Streak hemat: api yang berubah warna, pelindung streak, koin, lencana.
   Semua angka (streak, rekor, koin, pelindung) DIHITUNG ULANG dari catatan transaksi,
   jadi tidak ada angka palsu yang tersimpan. Yang disimpan di akun (user_metadata.sk) hanya:
   buys (tanggal beli pelindung), checks (tanggal "nggak jajan"), cel (milestone yang sudah dirayakan). */

const SK_TIER = [
  { min:0,   name:'Padam',    c:['#A09EB4','#BCBACD','#DAD8E8'] },
  { min:1,   name:'Percikan', c:['#FFC531','#FFE171','#FFF7D1'] },
  { min:3,   name:'Menyala',  c:['#FF8A1F','#FFB43E','#FFE59A'] },
  { min:10,  name:'Membara',  c:['#EF3B3B','#FF7B3F','#FFD680'] },
  { min:20,  name:'Api Biru', c:['#2C74F5','#58B2FF','#DDF2FF'] },
  { min:50,  name:'Api Ungu', c:['#8A3CF0','#BF7CFA','#F4E4FF'] },
  { min:100, name:'Legenda',  c:['#FF3D8B','#FFB020','#FFF4B8'] }
];
const SK_MS = [3, 7, 10, 14, 20, 30, 50, 100, 200, 365];  // lencana
const SK_GIFT = [7, 30, 100, 200, 365];                   // milestone yang memberi 1 pelindung gratis
const SK_COIN = 10, SK_PRICE = 50, SK_MAXF = 2, SK_WINDOW = 800;

const skTierIdx = n => SK_TIER.reduce((k, t, i) => n >= t.min ? i : k, 0);
const skTier = n => SK_TIER[skTierIdx(n)];
const skVars = t => `--f1:${t.c[0]};--f2:${t.c[1]};--f3:${t.c[2]}`;
const skFlame = (cls = '') => `<svg class="flame ${cls}" viewBox="0 0 64 80" aria-hidden="true"><path class="fa" d="M32 3C33 15 47 22 51 38C55 54 46 76 32 76C18 76 9 56 14 40C16 33 20 28 23 24C24 31 27 35 30 36C28 24 29 12 32 3Z"/><path class="fb" d="M32 34C33 42 42 47 43 58C44 67 38 74 32 74C26 74 20 67 21 58C22 52 25 49 27 46C28 50 30 52 32 52C31 46 31 40 32 34Z"/><path class="fc" d="M32 56C33 60 38 63 38 68C38 72 35 74 32 74C29 74 26 72 26 68C26 65 28 64 29 62C30 63 31 64 32 64C32 61 32 58 32 56Z"/></svg>`;

const skIsDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
function cleanSk(r){
  r = r && typeof r === 'object' ? r : {};
  const arr = a => (Array.isArray(a) ? a : []).filter(skIsDate).sort();
  const c = r.cel && typeof r.cel === 'object' ? r.cel : {};
  return { buys:arr(r.buys).slice(-60), checks:[...new Set(arr(r.checks))].slice(-400), cel:{ run:skIsDate(c.run) ? c.run : '', m:Math.max(0, Math.floor(+c.m) || 0) } };
}

/* ---------- hitungan ---------- */
let skMemo = null;
function skCalc(){
  const M = S.money, today = iso(new Date()), sk = S.sk;
  const sig = [M.budget, M.limit, M.resetDay, today, sk.buys.join(), sk.checks.join()].join('|');
  if (skMemo && skMemo.tx === M.tx && skMemo.sig === sig) return skMemo.val;
  const val = skRun(M, today, sk);
  skMemo = { tx:M.tx, sig, val };
  return val;
}
function skRun(M, today, sk){
  const out = { n:0, best:0, coins:0, inv:1, start:'', today:'', days:new Map(), has:false };
  if (!M.budget) return out;
  // hari yang dihitung "aktif": ada pengeluaran yang dicatat paling lambat besoknya, atau ditandai nggak jajan
  const act = new Set(sk.checks.filter(c => c <= today));
  for (const t of M.tx){
    if (isIn(t) || t.d > today) continue;
    const made = t.id > 1e11 ? iso(new Date(t.id)) : '';
    if (!made || made <= addDays(t.d, 1)) act.add(t.d);
  }
  if (!act.size){ out.today = 'wait'; return out; }
  out.has = true;
  const first = [...act].sort()[0], floor = addDays(today, -SK_WINDOW), from = first < floor ? floor : first;
  const buys = new Map();
  sk.buys.forEach(d => buys.set(d, (buys.get(d) || 0) + 1));
  let inv = 1, run = 0, coins = 0, start = '';
  for (let d = from; d <= today; d = addDays(d, 1)){
    const did = act.has(d), within = dalamJatah(d);
    let st;
    if (did && within){
      st = 'ok'; run++; if (run === 1) start = d; coins += SK_COIN;
      if (SK_MS.includes(run)){ coins += run * 5; if (SK_GIFT.includes(run)) inv = Math.min(SK_MAXF, inv + 1); }
      if (run > out.best) out.best = run;
    } else if (d === today && !did && within) st = 'wait';
    else if (run > 0 && inv > 0){ inv--; st = 'freeze'; }
    else { run = 0; start = ''; st = 'miss'; }
    out.days.set(d, st);
    inv = Math.min(SK_MAXF, inv + (buys.get(d) || 0));   // pelindung yang dibeli hari ini baru berlaku mulai besok
  }
  Object.assign(out, { n:run, start, inv, coins:Math.max(0, coins - SK_PRICE * sk.buys.length), today:out.days.get(today) || '' });
  return out;
}
const streak = () => skCalc().n;

/* ---------- tampilan ---------- */
function skMessage(I){
  const y = I.days.get(addDays(iso(new Date()), -1));
  if (!S.money.budget) return 'Atur uang saku dulu di Pengaturan untuk menyalakan api pertamamu.';
  if (!I.has) return 'Catat pengeluaran hari ini, atau tekan "Nggak jajan hari ini", lalu jaga jatah harianmu. Satu hari saja sudah cukup untuk menyalakan api.';
  if (I.today === 'ok') return y === 'freeze' ? 'Streak hari ini aman. Kemarin pelindung terpakai, jadi streakmu selamat. Beli lagi kalau perlu.' : 'Streak hari ini aman. Kembali besok untuk menambah satu hari lagi.';
  if (I.today === 'wait') return I.n ? `Apimu belum menyala hari ini. Catat pengeluaran atau tandai nggak jajan sebelum tengah malam supaya ${I.n} harimu tidak hilang.` : 'Apimu padam. Catat pengeluaran atau tandai nggak jajan hari ini untuk menyalakannya lagi.';
  if (I.today === 'freeze') return 'Hari ini melewati jatah, tapi pelindung menyelamatkan streakmu. Besok jaga jatahmu ya.';
  return I.best ? `Streak putus. Rekormu ${I.best} hari, ayo pecahkan. Mulai lagi hari ini, jangan lewati jatah.` : 'Streak putus karena melewati jatah. Mulai lagi hari ini.';
}
function skNext(n){
  const i = skTierIdx(n), nx = SK_TIER[i + 1];
  if (!nx) return { pct:100, text:'Kamu sudah di tingkat api tertinggi. Pertahankan!' };
  const lo = SK_TIER[i].min, left = nx.min - n;
  return { pct:Math.max(4, Math.round((n - lo) / (nx.min - lo) * 100)), text:n ? `${left} hari lagi naik ke tingkat ${nx.name}` : 'Nyalakan api pertamamu hari ini', nx };
}
function streakCard(){
  const I = skCalc(), n = I.n, t = skTier(n), ti = skTierIdx(n), nx = skNext(n), today = iso(new Date());
  const dots = [...Array(7)].map((_, i) => {
    const d = addDays(today, i - 6), st = I.days.get(d) || '';
    const ic = { ok:skFlame('mini'), freeze:'🛡️', miss:'✕', wait:'' }[st] || '';
    return `<span class="${st}${d === today ? ' now' : ''}"><i>${ic}</i>${HARI[parseISO(d).getDay()].slice(0,3)}</span>`;
  }).join('');
  const badges = SK_MS.map(m => {
    const on = I.best >= m, bt = skTier(m);
    return `<div class="bd ${on ? 'on' : ''}" style="${skVars(bt)}" title="${on ? 'Tercapai' : 'Belum tercapai'}: ${m} hari beruntun"><b>${m}</b><small>hari</small></div>`;
  }).join('');
  const canCheck = S.money.budget > 0 && I.today === 'wait';
  const full = I.inv >= SK_MAXF, poor = I.coins < SK_PRICE;
  return `<div class="panel streak t${ti} ${n ? '' : 'off'}" style="${skVars(t)}"><h3>Streak hemat</h3>
    <div class="sk-top">
      <div class="sk-fl">${skFlame()}</div>
      <div class="sk-num"><b>${n}</b><span>hari beruntun</span></div>
      <em class="sk-tier">${t.name}</em>
    </div>
    <div class="sk-chips"><span title="Koin: dapat 10 per hari streak ditambah bonus lencana">🪙 ${I.coins} koin</span><span title="Pelindung streak, maksimal ${SK_MAXF}">🛡️ ${I.inv}/${SK_MAXF} pelindung</span><span title="Streak terpanjangmu">🏆 Rekor ${I.best}</span></div>
    <p class="note">${skMessage(I)}</p>
    <div class="sk-prog" role="progressbar" aria-valuenow="${nx.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Menuju tingkat api berikutnya"><i style="width:${nx.pct}%"></i></div>
    <p class="note sk-nx">${nx.text}</p>
    <div class="dots">${dots}</div>
    <div class="sk-acts">
      ${canCheck ? '<button class="btn sk-go" type="button" onclick="skCheckin()">✋ Nggak jajan hari ini</button>' : ''}
      <button class="btn ghost" type="button" onclick="skBuy()" ${full || poor ? 'aria-disabled="true"' : ''}>🛡️ Beli pelindung · 🪙${SK_PRICE}</button>
    </div>
    <p class="note sk-hint">${full ? 'Pelindungmu sudah penuh.' : poor ? `Kumpulkan ${SK_PRICE - I.coins} koin lagi untuk beli pelindung.` : 'Pelindung otomatis dipakai saat kamu lupa mencatat atau melewati jatah.'}</p>
    <h4 class="sk-h">Lencana pencapaian</h4>
    <div class="sk-badges">${badges}</div>
    <details class="sk-how"><summary>Cara kerja streak</summary><ul>
      <li>Satu hari dihitung kalau kamu mencatat pengeluaran (boleh dicatat paling lambat besoknya) atau menekan "Nggak jajan hari ini", <b>dan</b> tidak melewati jatah harian.</li>
      <li>Api berubah warna makin lama kamu bertahan: kuning, oranye, merah (10 hari), biru (20), ungu (50), lalu emas pelangi (100).</li>
      <li>Tiap hari streak memberi 10 koin. Lencana memberi bonus koin, dan lencana 7, 30, 100 hari memberi 1 pelindung gratis.</li>
      <li>Pelindung menyelamatkan satu hari yang terlewat. Harus sudah dimiliki sebelum harinya lewat, dan kamu bisa menyimpan maksimal ${SK_MAXF}.</li>
    </ul></details>
  </div>`;
}
function insightStrip(){
  if (!S.money.budget) return '';
  const [h] = forecastText(forecast()), n = streak(), t = skTier(n);
  return `<button type="button" class="insight" onclick="go('ringkas')"><span class="sk-mini t${skTierIdx(n)}" style="${skVars(t)}">${skFlame('tiny')}<b>${n} hari</b></span><span>🔮 ${h}</span></button>`;
}

/* ---------- aksi ---------- */
async function skCheckin(){
  const today = iso(new Date()), me = uid;
  if (!S.money.budget){ toast('Atur uang saku dulu.'); return go('atur'); }
  if (S.sk.checks.includes(today)) return;
  const sk = { ...S.sk, checks:[...S.sk.checks, today].slice(-400) };
  if (!await saveMeta({ sk })) return;
  if (me !== uid) return;
  S.sk = sk; keepScroll(refresh); toast('Tercatat nggak jajan hari ini. Apimu menyala! 🔥');
  setTimeout(skCelebrate, 400);
}
async function skBuy(){
  const I = skCalc(), me = uid;
  if (I.inv >= SK_MAXF) return toast(`Pelindungmu sudah penuh (maksimal ${SK_MAXF}).`);
  if (I.coins < SK_PRICE) return toast(`Koin belum cukup. Perlu ${SK_PRICE}, kamu punya ${I.coins}.`);
  if (!await ask('Beli pelindung streak?', `Harga ${SK_PRICE} koin. Pelindung otomatis menyelamatkan streak kalau ada hari yang terlewat atau melewati jatah, berlaku mulai besok.`, 'Beli', '🛡️', 'good')) return;
  if (me !== uid) return;
  const sk = { ...S.sk, buys:[...S.sk.buys, iso(new Date())].slice(-60) };
  if (!await saveMeta({ sk })) return;
  if (me !== uid) return;
  S.sk = sk; keepScroll(refresh); toast('Pelindung dibeli. Streakmu lebih aman! 🛡️');
}

/* ---------- perayaan milestone ---------- */
function skCelebrate(){
  if (!uid || document.querySelector('#tour')) return;
  const I = skCalc();
  if (I.today !== 'ok' || !I.n) return;
  const m = [...SK_MS].reverse().find(x => x <= I.n);
  if (!m) return;
  const seen = S.sk.cel.run === I.start ? S.sk.cel.m : 0;
  if (m <= seen) return;
  S.sk = { ...S.sk, cel:{ run:I.start, m } };
  if (sb) sb.auth.updateUser({ data:{ sk:S.sk } }).catch(() => {});
  const t = skTier(m), reward = [`+${m * 5} koin bonus`, SK_GIFT.includes(m) ? '+1 pelindung gratis' : ''].filter(Boolean).join(' dan ');
  const d = $('#skPop');
  d.style.cssText = skVars(t);
  $('#skPopFlame').innerHTML = skFlame('big');
  $('#skPopK').textContent = `Tingkat ${t.name}`;
  $('#skPopT').textContent = `${m} hari beruntun!`;
  $('#skPopP').textContent = `Lencana baru terbuka. Hadiahmu: ${reward}. Terus jaga jatahmu ya.`;
  skConfetti(t.c);
  if (!d.open) d.showModal();
  if (navigator.vibrate) try { navigator.vibrate([60, 40, 60]); } catch(e){}
  refresh();
}
function skConfetti(cols){
  const box = $('#skFx'); box.innerHTML = '';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const all = [...cols, '#FFFFFF', '#B09CF8'];
  for (let i = 0; i < 34; i++){
    const e = document.createElement('i'), a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 140;
    e.style.cssText = `--x:${Math.cos(a) * r | 0}px;--y:${Math.sin(a) * r - 60 | 0}px;--r:${Math.random() * 720 - 360 | 0}deg;--d:${(Math.random() * .25).toFixed(2)}s;background:${all[i % all.length]}`;
    box.appendChild(e);
  }
}
function closeSkPop(){ const d = $('#skPop'); if (d && d.open) d.close(); }
