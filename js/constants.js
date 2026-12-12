'use strict';
/* Ikon navigasi, daftar kategori, warna, nama hari/bulan, ilustrasi hero. */

const P = {
  catat:'<path d="M12 5v14M5 12h14"/>',
  riwayat:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  ringkas:'<path d="M5 20V11M12 20V5M19 20v-6"/>',
  atur:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
};
$$('.nav button').forEach(b => b.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[b.dataset.t]}</svg>`);

const BASE = ['Makan & minum','Transportasi','Pulsa & kuota','Keperluan kuliah','Hiburan & nongkrong','Belanja online'];
const INCOME = ['Kiriman tambahan','Kerja sampingan','Hadiah','Pemasukan lain'];
const CICON = {'Makan & minum':'🍜','Transportasi':'🚌','Pulsa & kuota':'📱','Keperluan kuliah':'📚','Hiburan & nongkrong':'🎮','Belanja online':'🛍️','Lainnya':'✨','Kiriman tambahan':'💌','Kerja sampingan':'💼','Hadiah':'🎁','Pemasukan lain':'💰'};
const CCOLOR = {'Makan & minum':'#F59E0B','Transportasi':'#0EA5E9','Pulsa & kuota':'#8B5CF6','Keperluan kuliah':'#10B981','Hiburan & nongkrong':'#EC4899','Belanja online':'#F97316','Lainnya':'#64748B','Kiriman tambahan':'#10B981','Kerja sampingan':'#0EA5E9','Hadiah':'#EC4899','Pemasukan lain':'#64748B'};
const ico = c => CICON[c] || '🏷️';
const hue = c => CCOLOR[c] || `hsl(${[...c].reduce((h,x) => (h*31 + x.charCodeAt(0)) % 360, 7)} 62% 42%)`;
const HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const HERO_SVG = `<svg class="deco" viewBox="0 0 160 150" aria-hidden="true">
  <defs>
    <linearGradient id="gO" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC15E"/><stop offset="1" stop-color="#F08A1C"/></linearGradient>
    <linearGradient id="gD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5E6C75"/><stop offset="1" stop-color="#2A353D"/></linearGradient>
    <linearGradient id="gT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E4D3D8"/><stop offset="1" stop-color="#B59FA8"/></linearGradient>
    <linearGradient id="gG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#CFC8C2"/><stop offset="1" stop-color="#8E8680"/></linearGradient>
  </defs>
  <ellipse cx="92" cy="140" rx="60" ry="8" fill="#3B2A7A" opacity=".28"/>
  <rect x="84" y="4" width="64" height="42" rx="18" fill="url(#gO)"/><ellipse cx="110" cy="25" rx="9" ry="13" fill="#B84A12"/>
  <rect x="8" y="28" width="52" height="48" rx="16" fill="url(#gD)"/><ellipse cx="24" cy="52" rx="9" ry="15" fill="#1C252B"/>
  <rect x="86" y="42" width="52" height="50" rx="18" fill="#2F3A42"/>
  <rect x="62" y="52" width="62" height="48" rx="18" fill="url(#gT)"/>
  <rect x="48" y="94" width="66" height="44" rx="18" fill="url(#gG)"/>
  <circle cx="30" cy="102" r="20" fill="none" stroke="#F7D63A" stroke-width="11"/>
</svg>`;
