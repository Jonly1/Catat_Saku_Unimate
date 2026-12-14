'use strict';

function renderRingkas(){
  const k = stats(), g = {};
  k.out.forEach(t => g[t.c] = (g[t.c] || 0) + t.a);
  const rows = Object.entries(g).sort((a,b) => b[1] - a[1]);
  const week = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { d:iso(d), h:HARI[d.getDay()].slice(0,3), v:spentOn(S.money.tx, iso(d)) }; });
  const max = Math.max(1, ...week.map(w => w.v)), pick = week.find(w => w.d === U.day) || week[6];
  $('#t-ringkas').innerHTML = `<div class="title"><h1>Ringkasan</h1><p>${fmtDate(k.st)} sampai sebelum ${fmtDate(k.nx)}</p></div>
    <div class="stats">${stat('var(--grn)', 'Uang saku + tambahan', rp(k.total))}${stat('var(--ora)', 'Terpakai', rp(k.used))}${stat('var(--pur)', 'Sisa saldo', rp(S.money.budget ? Math.max(0, k.saldo) : 0))}</div>
    ${typeof goalCard === 'function' ? forecastCard() + streakCard() + goalCard() : ''}
    <div class="panel"><h3>7 hari terakhir</h3><div class="week7">${week.map(w => `<button class="${w.v ? 'has' : ''} ${w === pick ? 'on' : ''}" onclick="U.day='${w.d}';keepScroll(renderRingkas)" aria-label="${fmtDate(w.d)}: ${rp(w.v)}"><i style="height:${w.v / max * 100}px"></i>${w.h}</button>`).join('')}</div>
      <p class="note" style="margin-top:10px"><b>${fmtDate(pick.d)}</b>: ${pick.v ? 'keluar ' + rp(pick.v) : 'tidak ada pengeluaran'}</p></div>
    <div class="panel"><h3>Pengeluaran per kategori</h3>${rows.length ? '<p class="note" style="margin:-6px 0 14px">Ketuk kategori untuk melihat transaksinya.</p>' + rows.map(([c,v]) => `<button class="sumrow" data-c="${esc(c)}" onclick="U.fc=this.dataset.c;U.range='periode';go('riwayat')"><div class="t"><span>${ico(c)} ${esc(c)}</span><span>${rp(v)} · ${Math.round(v / k.used * 100)}%</span></div><div class="b"><i style="width:${v / rows[0][1] * 100}%;background:${hue(c)};display:block;height:100%"></i></div></button>`).join('') + `<div class="total"><span>Total</span><span>${rp(k.used)}</span></div>` : '<p class="note">Belum ada pengeluaran periode ini.</p>'}</div>`;
}
