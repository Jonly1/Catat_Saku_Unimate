'use strict';
/* Halaman Pengaturan (uang saku, batas harian, ekspor CSV, hapus data). */

/* ---------- ATUR ---------- */
const money = v => v ? (+v).toLocaleString('id-ID') : '';
const digits = v => +String(v).replace(/\D/g,'').slice(0,9);
function onMoney(el){ el.value = money(digits(el.value)); setHint(); }
function setMoney(id, v){ $('#' + id).value = money(v); setHint(); }
function setHint(){
  const b = digits($('#sB').value), own = digits($('#sM').value);
  const days = period(iso(new Date()), { ...S.money, resetDay:Math.min(31, Math.max(1, +$('#sD').value || 1)) }).days;
  $('#hint').textContent = own ? `Batas harian tetap ${rp(own)}.` : b ? `Otomatis: sisa saldo dibagi sisa hari. Kalau saldo masih ${rp(b)}, sekitar ${rp(Math.floor(b / days))} per hari (${days} hari lagi).` : 'Otomatis: sisa saldo dibagi sisa hari.';
}
function renderAtur(){
  const M = S.money;
  const picks = (id, list) => `<div class="dates" style="margin-top:8px">${list.map(([v,l]) => `<button type="button" class="pill" onclick="setMoney('${id}',${v})">${l}</button>`).join('')}</div>`;
  $('#t-atur').innerHTML = `<div class="title"><h1>Pengaturan</h1><p>Uang saku, batas harian, dan data</p></div>
    <div class="panel"><label class="chk"><span>🌙 Mode gelap<small>Langsung berubah saat digeser</small></span><input id="sDark" type="checkbox" role="switch" onchange="toggleTheme()" ${isDark() ? 'checked' : ''}></label></div>
    <form class="f" onsubmit="saveSet(event)">
    <div class="panel f"><h3 style="margin:0">💰 Uang saku</h3>
      <div><label for="sB">Uang saku bulanan (Rp)</label><input id="sB" inputmode="numeric" autocomplete="off" value="${money(M.budget)}" oninput="onMoney(this)" placeholder="0">${picks('sB', [[500000,'500rb'],[1000000,'1 jt'],[1500000,'1,5 jt'],[2000000,'2 jt']])}</div>
      <div><label for="sD">Tanggal reset tiap bulan</label><input id="sD" type="number" min="1" max="31" inputmode="numeric" value="${M.resetDay}" oninput="setHint()"></div>
    </div>
    <div class="panel f"><h3 style="margin:0">🔒 Batas harian</h3>
      <label class="chk"><span>Kunci pengeluaran<small>Tolak catatan yang melewati batas hari itu</small></span><input id="sL" type="checkbox" role="switch" ${M.lock ? 'checked' : ''}></label>
      <div><label for="sM">Batas per hari (Rp)</label><input id="sM" inputmode="numeric" autocomplete="off" value="${money(M.limit)}" oninput="onMoney(this)" placeholder="Otomatis">${picks('sM', [[0,'Otomatis'],[20000,'20rb'],[30000,'30rb'],[50000,'50rb']])}</div>
      <p class="note" id="hint"></p>
    </div>
    <div class="panel f"><h3 style="margin:0">🔔 Peringatan</h3>
      <div><label for="sT">Ingatkan saat sisa saldo tinggal <b id="tv">${M.thr}%</b></label><input id="sT" type="range" min="1" max="100" value="${M.thr}" oninput="document.getElementById('tv').textContent=this.value+'%'"></div>
      <div><label for="sR">Jam pengingat harian</label><input id="sR" type="time" value="${esc(M.remind)}"></div>
      <label class="chk"><span>🔔 Notifikasi peringatan<small id="nSub">${notifSub()}</small></span><input id="sN" type="checkbox" role="switch" onchange="toggleNotif(this)" ${notifOn() ? 'checked' : ''}></label>
      <div><label for="sV">Volume suara peringatan <b id="vv">${volLabel()}</b></label><input id="sV" type="range" min="0" max="100" step="5" value="${getVol()}" oninput="onVol(this.value)" onchange="previewVol()"></div>
      <button class="btn ghost" type="button" onclick="testWarn()">🔊 Tes peringatan dan suara</button>
      <p class="note">Saklar dan volume langsung berlaku di perangkat ini, tanpa menunggu tombol Simpan. Saat peringatan muncul, suara dan getar berbunyi terus sampai kamu menekan Mengerti. Suara baru bisa bunyi setelah kamu menyentuh halaman ini sekali.</p>
    </div>
    <button class="btn" type="submit">Simpan pengaturan</button></form>
    <button class="btn ghost" onclick="exportCsv()">📄 Ekspor CSV</button>
    <button class="btn danger" onclick="wipeMoney()">🗑️ Hapus semua data uang</button>
    <p class="note">Data tersimpan di akunmu (${esc(S.user.email)}) dan ikut muncul di perangkat lain saat kamu masuk.</p>`;
  setHint();
}
function saveSet(e){
  e.preventDefault();
  const b = digits($('#sB').value);
  if (b <= 0) return toast('Isi uang saku bulanan lebih dari 0.');
  const M = S.money;
  const resetDay = Math.min(31, Math.max(1, Math.floor(+$('#sD').value) || 1));
  const draft = { ...M, budget:b, resetDay }, today = iso(new Date());
  const after = balance(M.tx, today, draft);
  if (after < 0 && after < balance(M.tx, today)) return toast(`Tidak bisa disimpan. Pengeluaran periode ini sudah melebihi angka itu sebesar ${rp(-after)}.`);
  M.budget = b; M.resetDay = resetDay; M.lock = $('#sL').checked; M.limit = digits($('#sM').value);
  M.thr = Math.min(100, Math.max(1, +$('#sT').value || 20)); M.remind = $('#sR').value || '19:00';
  save(); show('catat'); toast('Pengaturan tersimpan.');
}
function exportCsv(){
  if (!S.money.tx.length) return toast('Belum ada transaksi untuk diekspor.');
  const csv = 'tanggal,jenis,kategori,nominal\n' + S.money.tx.slice().sort((a,b) => a.d.localeCompare(b.d)).map(t => `${t.d},${isIn(t) ? 'pemasukan' : 'pengeluaran'},"${String(t.c).replace(/^[=+\-@]/, "'$&").replace(/"/g,'""')}",${t.a}`).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type:'text/csv' }));
  a.download = 'catatsaku.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function wipeMoney(){
  if (!await ask('Hapus data uang saku?', 'Semua transaksi dan pengaturan uang saku di akunmu akan dihapus. Tidak bisa dibatalkan.')) return;
  S.money = mk().money; Object.assign(U, fresh()); save(); renderAtur(); toast('Data uang dihapus.');
}
