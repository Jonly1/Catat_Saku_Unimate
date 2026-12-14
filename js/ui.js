'use strict';

let tt;
function toast(m, undo){
  const e = $('#toast'); e.textContent = m; e.classList.toggle('act', !!undo);
  if (undo){
    const b = document.createElement('button'); b.textContent = 'Batalkan';
    b.onclick = () => { S.money.tx = undo; Object.assign(U, fresh()); save(); keepScroll(refresh); toast('Dibatalkan.'); };
    e.appendChild(b);
  }
  e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show', 'act'), undo ? 6000 : 3600);
}
function ask(title, msg, yes = 'Hapus', icon = '🗑️', tone = ''){
  const d = $('#ask');
  d.classList.toggle('good', tone === 'good');
  $('#askTitle').textContent = title; $('#askMsg').textContent = msg; $('#askYes').textContent = yes; $('#askIcon').textContent = icon;
  d.returnValue = ''; d.showModal();
  return new Promise(ok => d.addEventListener('close', () => ok(d.returnValue === 'ya'), { once: true }));
}
function closeModal(id){ $('#' + id).classList.add('hidden'); }
function openProfile(){ $('#pfEmail').value = S.user.email; $('#pfName').value = S.user.name; $('#pfNim').value = S.user.nim; $('#m-profile').classList.remove('hidden'); }
function show(t){
  U.tab = t;
  $$('.tab').forEach(e => e.classList.toggle('hidden', e.id !== 't-' + t));
  $$('.nav button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  clearFx(); scrollPos(0);
  refresh();
  enterFx($('#t-' + t));
}
function go(t){ if (U.editId) Object.assign(U, fresh()); show(t); }
function refresh(){
  try { ({catat:renderCatat, riwayat:renderRiwayat, ringkas:renderRingkas, atur:renderAtur})[U.tab](); }
  catch(e){
    console.error(e);
    $('#t-' + U.tab).innerHTML = '<div class="panel"><h3>Halaman gagal dimuat</h3><p class="note">Muat ulang halaman. Kalau masih gagal, pastikan semua file sudah ter-upload.</p><button class="btn" type="button" onclick="location.reload()">Muat ulang</button></div>';
  }
}
