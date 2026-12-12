'use strict';
/* Komponen kecil yang dipakai banyak halaman (baris transaksi, kartu statistik). */

/* ---------- Daftar transaksi ---------- */
const row = t => `<div class="item"><span class="dot" style="--cc:${hue(t.c)}">${ico(t.c)}</span><div class="m"><b>${esc(t.c)}</b></div><span class="r ${isIn(t) ? 'in' : ''}">${isIn(t) ? '+' : ''}${rp(t.a)}</span><button class="mini" onclick="editTx(${t.id})" aria-label="Ubah ${esc(t.c)}">Ubah</button><button class="mini del" onclick="delTx(${t.id})" aria-label="Hapus ${esc(t.c)}">Hapus</button></div>`;
const stat = (bg, l, v) => `<div class="stat" style="background:${bg}"><small>${l}</small><b>${v}</b></div>`;
