'use strict';
/* Hitungan periode, saldo, batas harian, statistik. */

/* ---------- Hitungan ---------- */
function period(date, M = S.money){
  const day = parseISO(date);
  const at = (y,m) => new Date(y, m, Math.min(M.resetDay, new Date(y, m+1, 0).getDate()));
  let st = at(day.getFullYear(), day.getMonth());
  if (st > day) st = at(day.getFullYear(), day.getMonth()-1);
  const nx = at(st.getFullYear(), st.getMonth()+1);
  return { st:iso(st), nx:iso(nx), days:Math.max(1, Math.round((nx - day) / DAY)) };
}
const inPeriod = (list, p) => list.filter(t => t.d >= p.st && t.d < p.nx);
const balance = (list, date, M = S.money) => { const tx = inPeriod(list, period(date, M)); return M.budget + sumA(tx.filter(isIn)) - sumA(tx.filter(t => !isIn(t))); };
const spentOn = (list, d) => sumA(list.filter(t => t.d === d && !isIn(t)));
// batas harian: angka buatan sendiri, atau jatah otomatis dari saldo sebelum hari itu
function dayLimit(list, d){
  const M = S.money;
  if (M.limit > 0) return M.limit;
  const p = period(d), tx = inPeriod(list, p);
  const before = M.budget + sumA(tx.filter(isIn)) - sumA(tx.filter(t => !isIn(t) && t.d < d));
  return Math.floor(Math.max(0, before) / p.days);
}
// hanya menolak perubahan yang membuat keadaan lebih buruk, supaya data lama tetap bisa diperbaiki
function overBalance(before, after, dates){
  for (const d of dates){ const b = balance(after, d); if (b < 0 && b < balance(before, d)) return d; }
  return null;
}
function stats(){
  const M = S.money, today = iso(new Date()), p = period(today);
  const tx = inPeriod(M.tx, p), days = p.days;
  const out = tx.filter(t => !isIn(t)), used = sumA(out), income = sumA(tx.filter(isIn));
  const total = M.budget + income, saldo = total - used;
  const hari = sumA(out.filter(t => t.d === today));
  // jatah dihitung dari saldo SEBELUM belanja hari ini, supaya tidak menyusut saat dipakai
  const jatah = dayLimit(M.tx, today);
  const low = M.budget > 0 && (saldo <= total * M.thr / 100 || hari > jatah);
  return { st:p.st, nx:p.nx, tx, out, used, income, total, saldo, hari, jatah, sisa:Math.min(jatah - hari, Math.max(0, saldo)), days, low };
}
