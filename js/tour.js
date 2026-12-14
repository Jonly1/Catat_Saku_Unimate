'use strict';

const TOUR = [
  { t:'Selamat datang di CatatSaku', p:'Kenalan sebentar yuk, cuma beberapa langkah.' },
  { el:'#t-catat .hero', t:'Jatah hari ini', p:'Di sini kelihatan berapa yang masih boleh kamu pakai hari ini.' },
  { el:'#t-catat .col-form', t:'Catat pengeluaran', p:'Isi nominal, pilih kategori dan tanggal, lalu Simpan.' },
  { el:'.nav [data-t=riwayat]', t:'Riwayat', p:'Semua catatanmu. Bisa diubah atau dihapus kalau salah.' },
  { el:'.nav [data-t=ringkas]', t:'Ringkasan', p:'Ada ramalan uang habis, streak api yang berubah warna, pelindung, lencana, dan celengan sisa jatah.' },
  { el:'.nav [data-t=atur]', t:'Mulai dari sini', p:'Isi uang saku bulananmu dulu supaya semua hitungan jalan.' }
];
let tourAt = 0, tourTimer;

function startTour(){
  if ($('#tour')) return;
  go('catat');
  const d = document.createElement('dialog');
  d.id = 'tour'; d.setAttribute('aria-labelledby', 'tourT');
  d.innerHTML = `<div class="spot"></div><div class="tcard"><small id="tourN"></small><h3 id="tourT"></h3><p id="tourP" aria-live="polite"></p>
    <div class="tbtn"><button type="button" class="skip" onclick="endTour()">Lewati tur</button><button type="button" id="tourPrev" onclick="tourStep(-1)">Kembali</button><button type="button" class="next" id="tourNext" onclick="tourStep(1)"></button></div></div>`;
  d.addEventListener('cancel', e => { e.preventDefault(); endTour(); });
  document.body.appendChild(d); d.showModal();
  tourAt = 0; drawTour();
}
function tourStep(n){
  if (tourAt + n >= TOUR.length){ endTour(); return go('atur'); }
  tourAt = Math.max(0, tourAt + n); drawTour();
}
function drawTour(){
  const s = TOUR[tourAt];
  $('#tourN').textContent = `Langkah ${tourAt + 1} dari ${TOUR.length}`;
  $('#tourT').textContent = s.t; $('#tourP').textContent = s.p;
  $('#tourPrev').hidden = !tourAt;
  $('#tourNext').textContent = tourAt === TOUR.length - 1 ? 'Atur uang saku' : 'Lanjut';
  const el = s.el && $(s.el);
  if (el && !el.closest('.nav')){
    const sc = $('#scroll');
    scrollPos(Math.max(0, sc.scrollTop + el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 12));
  }
  placeTour();
  clearTimeout(tourTimer); tourTimer = setTimeout(placeTour, 600);
}
function placeTour(){
  const d = $('#tour'); if (!d) return;
  const spot = d.querySelector('.spot'), card = d.querySelector('.tcard'), s = TOUR[tourAt], el = s.el && $(s.el);
  if (!el){
    Object.assign(spot.style, { left:'50%', top:'50%', width:'0px', height:'0px' });
    card.style.top = Math.max(12, (innerHeight - card.offsetHeight) / 2) + 'px';
    return;
  }
  const r = el.getBoundingClientRect(), pad = 6, top = Math.max(4, r.top - pad);
  const h = Math.min(r.height + pad * 2, innerHeight - top - card.offsetHeight - 24 > 80 ? innerHeight - top - card.offsetHeight - 24 : r.height + pad * 2);
  Object.assign(spot.style, { left:r.left - pad + 'px', top:top + 'px', width:r.width + pad * 2 + 'px', height:h + 'px' });
  const below = top + h + 12;
  card.style.top = (below + card.offsetHeight <= innerHeight - 8 ? below : Math.max(8, top - card.offsetHeight - 12)) + 'px';
}
function closeTour(){ clearTimeout(tourTimer); const d = $('#tour'); if (d){ d.close(); d.remove(); } }
function endTour(){
  closeTour(); scrollPos(0);
  if (!S.toured && typeof saveMeta === 'function'){ S.toured = true; saveMeta({ toured:true }); }
}
addEventListener('resize', placeTour);
