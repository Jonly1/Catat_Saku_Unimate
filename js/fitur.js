'use strict';

const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
const gapDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / DAY);
const tglPendek = s => { const d = parseISO(s); return `${d.getDate()} ${BULAN[d.getMonth()]}`; };

function forecast(k = stats()){
  const today = iso(new Date());
  if (!S.money.budget) return { state:'nobudget' };
  if (k.saldo <= 0) return { state:'empty' };
  const out = k.out.filter(t => t.d <= today);
  if (!out.length) return { state:'wait', need:3 };
  const n = gapDays(out.reduce((a,t) => t.d < a ? t.d : a, today), today) + 1;
  if (n < 3) return { state:'wait', need:3 - n };
  const avg = sumA(out) / n, perlu = avg * (k.days - 1);
  if (k.saldo >= perlu) return { state:'safe', avg, sisa:k.saldo - perlu };
  return { state:'short', avg, date:addDays(today, Math.floor(k.saldo / avg) + 1), aman:Math.floor(k.saldo / Math.max(1, k.days - 1)) };
}
function forecastText(f){
  if (f.state === 'nobudget') return ['Belum bisa diramal', 'Isi uang saku dulu di Pengaturan.'];
  if (f.state === 'empty') return ['Uang periode ini sudah habis', 'Ramalan muncul lagi setelah uang saku direset atau ada pemasukan.'];
  if (f.state === 'wait') return ['Lagi mengumpulkan data', `Catat terus, ramalan muncul sekitar ${f.need} hari lagi.`];
  if (f.state === 'safe') return ['Aman sampai tanggal reset', `Rata-rata ${rp(f.avg)} per hari. Perkiraan masih sisa ${rp(f.sisa)}.`];
  return [`Uang habis sekitar ${tglPendek(f.date)}`, `Kalau tetap ${rp(f.avg)} per hari. Tahan di ${rp(f.aman)} per hari supaya cukup sampai reset.`];
}

const dalamJatah = d => spentOn(S.money.tx, d) <= dayLimit(S.money.tx, d);
function streak(){
  const tx = S.money.tx, today = iso(new Date());
  if (!S.money.budget || !tx.length) return 0;
  const first = tx.reduce((a,t) => t.d < a ? t.d : a, today);
  if (!dalamJatah(today)) return 0;
  let n = tx.some(t => t.d === today) ? 1 : 0;
  for (let d = addDays(today, -1); d >= first && n < 366 && dalamJatah(d); d = addDays(d, -1)) n++;
  return n;
}

const jatahTetap = d => S.money.limit > 0 ? S.money.limit : Math.floor(S.money.budget / period(period(d).st).days);
function tabungan(goal){
  let total = 0;
  const today = iso(new Date());
  if (!S.money.budget) return 0;
  for (let d = goal.since, i = 0; d < today && i < 1100; d = addDays(d, 1), i++) total += jatahTetap(d) - spentOn(S.money.tx, d);
  return Math.max(0, total);
}
async function saveMeta(data){
  const { error } = await sb.auth.updateUser({ data });
  if (error){ console.error(error); toast('Gagal menyimpan. Cek koneksi lalu coba lagi.'); return false; }
  return true;
}
let goalEdit = false;
async function saveGoal(e){
  e.preventDefault();
  const name = $('#gName').value.trim().slice(0,30), amount = digits($('#gAmt').value);
  if (!name) return toast('Tulis nama target dulu.');
  if (!amount) return toast('Isi harga target lebih dari 0.');
  const old = S.goal, goal = { name, amount, since:old && old.name === name ? old.since : iso(new Date()) };
  if (!await saveMeta({ goal })) return;
  S.goal = goal; goalEdit = false; keepScroll(refresh); toast('Target celengan disimpan.');
}
async function removeGoal(){
  if (!await ask('Hapus target celengan?', 'Catatan uangmu tidak ikut terhapus.')) return;
  if (!await saveMeta({ goal:null })) return;
  S.goal = null; goalEdit = false; keepScroll(refresh); toast('Target dihapus.');
}

function forecastCard(){
  const f = forecast(), [h, p] = forecastText(f);
  return `<div class="panel ramal ${f.state === 'short' || f.state === 'empty' ? 'bahaya' : f.state === 'safe' ? 'aman' : ''}"><h3>🔮 Ramalan uang</h3><b>${h}</b><p class="note">${p}</p></div>`;
}
function streakCard(){
  const n = streak(), today = iso(new Date()), first = S.money.tx.reduce((a,t) => t.d < a ? t.d : a, today);
  const dots = [...Array(7)].map((_, i) => {
    const d = addDays(today, i - 6), ada = S.money.budget && S.money.tx.length && d >= first && (d < today || S.money.tx.some(t => t.d === d));
    const st = !ada ? '' : dalamJatah(d) ? 'ok' : 'no';
    return `<span class="${st}"><i>${st === 'ok' ? '✓' : st === 'no' ? '✕' : ''}</i>${HARI[parseISO(d).getDay()].slice(0,3)}</span>`;
  }).join('');
  return `<div class="panel streak"><h3>🔥 Streak hemat</h3><b>${n} hari</b><p class="note">${n ? 'Berturut-turut tidak melewati jatah. Jangan sampai putus.' : 'Catat hari ini dan jangan lewati jatah untuk memulai.'}</p><div class="dots">${dots}</div></div>`;
}
function goalCard(){
  const g = S.goal;
  if (!g || goalEdit) return `<form class="panel f celeng" onsubmit="saveGoal(event)"><h3 style="margin:0">🐷 Celengan sisa jatah</h3>
    <p class="note">Jatah harian yang tidak terpakai dikumpulkan untuk barang incaranmu, mulai dari hari target dibuat.</p>
    <div><label for="gName">Mau beli apa?</label><input id="gName" maxlength="30" autocomplete="off" placeholder="Headset" value="${g ? esc(g.name) : ''}"></div>
    <div><label for="gAmt">Harganya (Rp)</label><input id="gAmt" inputmode="numeric" autocomplete="off" placeholder="0" value="${g ? money(g.amount) : ''}" oninput="this.value=money(digits(this.value))"></div>
    <button class="btn" type="submit">Simpan target</button>
    ${g ? '<button class="btn ghost" type="button" onclick="goalEdit=false;keepScroll(refresh)">Batal</button>' : ''}</form>`;
  const ada = tabungan(g), pct = Math.min(100, Math.floor(ada / g.amount * 100)), hari = gapDays(g.since, iso(new Date()));
  const info = ada >= g.amount ? 'Target tercapai! 🎉' : !hari ? 'Mulai terkumpul besok, dari sisa jatah hari ini.'
    : ada ? `Dengan kecepatan ini, sekitar ${Math.ceil((g.amount - ada) / (ada / hari))} hari lagi.` : 'Belum ada sisa jatah yang terkumpul.';
  return `<div class="panel celeng"><h3>🐷 Celengan: ${esc(g.name)}</h3><b>${rp(ada)}</b><p class="note">dari ${rp(g.amount)} (${pct}%)</p>
    <div class="prog" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres celengan"><i style="width:${pct}%"></i></div><p class="note">${info}</p>
    <button class="mini" type="button" onclick="goalEdit=true;keepScroll(refresh)">Ubah target</button> <button class="mini del" type="button" onclick="removeGoal()">Hapus</button></div>`;
}
function insightStrip(){
  if (!S.money.budget) return '';
  const [h] = forecastText(forecast());
  return `<button type="button" class="insight" onclick="go('ringkas')"><span>🔥 ${streak()} hari</span><span>🔮 ${h}</span></button>`;
}
