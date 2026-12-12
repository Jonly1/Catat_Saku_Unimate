'use strict';
/* Halaman Riwayat. */

/* ---------- RIWAYAT ---------- */
function renderRiwayat(){
  const k = stats(), base = U.range === 'periode' ? k.tx : S.money.tx;
  const used = [...new Set(base.map(t => t.c))];
  if (U.fc && !used.includes(U.fc)) U.fc = '';
  const src = base.filter(t => !U.fc || t.c === U.fc);
  const days = {}; src.forEach(t => (days[t.d] ||= []).push(t));
  const keys = Object.keys(days).sort().reverse();
  $('#t-riwayat').innerHTML = `<div class="title"><h1>Riwayat</h1><p>${src.length} transaksi · keluar ${rp(sumA(src.filter(t => !isIn(t))))}</p></div>
    <div class="seg">${[['periode','Periode ini'],['semua','Semua']].map(([id,l]) => `<button class="${U.range === id ? 'on' : ''}" onclick="U.range='${id}';keepScroll(renderRiwayat)">${l}</button>`).join('')}</div>
    ${used.length > 1 ? `<div class="pills" data-lenis-prevent-touch data-lenis-prevent-horizontal>${['', ...used].map(c => `<button class="pill ${U.fc === c ? 'on' : ''}" data-c="${esc(c)}" onclick="U.fc=this.dataset.c;keepScroll(renderRiwayat)">${c ? ico(c) + ' ' + esc(c) : 'Semua kategori'}</button>`).join('')}</div>` : ''}
    ${keys.length ? keys.map(d => { const out = sumA(days[d].filter(t => !isIn(t))); return `<div class="day"><span>${fmtDate(d)}</span><span>${out ? 'Keluar ' + rp(out) : ''}</span></div><div class="list">${days[d].slice().reverse().map(row).join('')}</div>`; }).join('') : '<p class="emptyline">Belum ada transaksi.</p><button class="btn" onclick="go(\'catat\')">Catat sekarang</button>'}`;
}
