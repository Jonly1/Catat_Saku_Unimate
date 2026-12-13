'use strict';
/* Ekspor Excel (.xlsx) berwarna. CSV tidak bisa menyimpan warna atau lebar kolom, jadi dipakai ExcelJS. */

const XLSX_LIB = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
let xlsxBusy = false;

// pustaka baru diunduh saat tombol ditekan, supaya aplikasi tetap ringan
function loadExcelJS(){
  if (window.ExcelJS) return Promise.resolve();
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = XLSX_LIB; s.onload = () => ok(); s.onerror = () => { s.remove(); fail(new Error('gagal memuat')); };
    document.head.appendChild(s);
  });
}

const WARNA = { utama:'FF9F1239', putih:'FFFFFFFF', belang:'FFFFF1F4', garis:'FFE5B8C2', masuk:'FF047857', keluar:'FFBE123C', total:'FFFFD9E0' };
const RUPIAH = '"Rp"#,##0;-"Rp"#,##0;"Rp"0';
const isi = c => ({ type:'pattern', pattern:'solid', fgColor:{ argb:c } });
const tepi = () => { const g = { style:'thin', color:{ argb:WARNA.garis } }; return { top:g, left:g, bottom:g, right:g }; };

function gaya(cell, o = {}){
  cell.font = { name:'Arial', size:o.size || 11, bold:!!o.bold, color:{ argb:o.color || 'FF1F1F1F' } };
  cell.alignment = { vertical:'middle', horizontal:o.align || 'left', indent:o.align === 'center' ? 0 : 1 };
  if (o.fill) cell.fill = isi(o.fill);
  if (o.border !== false) cell.border = tepi();
  if (o.fmt) cell.numFmt = o.fmt;
}
function judul(ws, teks, sub, kolom){
  ws.mergeCells(1, 1, 1, kolom); ws.mergeCells(2, 1, 2, kolom);
  ws.getCell('A1').value = teks; ws.getCell('A2').value = sub;
  gaya(ws.getCell('A1'), { size:18, bold:true, color:WARNA.putih, fill:WARNA.utama, align:'center', border:false });
  gaya(ws.getCell('A2'), { size:10, color:WARNA.putih, fill:WARNA.utama, align:'center', border:false });
  ws.getRow(1).height = 34; ws.getRow(2).height = 20;
}
function kepala(ws, baris, nama){
  nama.forEach((n, i) => { const c = ws.getCell(baris, i + 1); c.value = n; gaya(c, { bold:true, color:WARNA.putih, fill:WARNA.utama, align:'center' }); });
  ws.getRow(baris).height = 24;
}
const cetak = { paperSize:9, fitToPage:true, fitToWidth:1, fitToHeight:0 };

function buatExcel(ExcelJS, money, user){
  const tx = money.tx, data = tx.slice().sort((a,b) => a.d.localeCompare(b.d));
  const wb = new ExcelJS.Workbook();
  const sub = [user.name, user.nim, 'Diekspor ' + fmtDate(iso(new Date()))].filter(Boolean).join('  •  ');

  /* Lembar 1: semua transaksi. Baris 4-7 ringkasan, baris 9 kepala tabel. */
  const H = 9, awal = H + 1, akhir = H + data.length;
  const ws = wb.addWorksheet('Transaksi', { views:[{ state:'frozen', ySplit:H, showGridLines:false }], pageSetup:{ ...cetak, printTitlesRow:`${H}:${H}` } });
  [7, 26, 16, 28, 20, 20].forEach((w, i) => ws.getColumn(i + 1).width = w);
  judul(ws, 'Laporan Keuangan CatatSaku', sub, 6);

  const masuk = sumA(data.filter(isIn)), keluar = sumA(data.filter(t => !isIn(t)));
  // uang saku berlaku per periode, jadi selisihnya hanya memakai pengeluaran periode yang sedang berjalan
  const p = period(iso(new Date()), money), ini = inPeriod(data, p);
  const sisa = money.budget + sumA(ini.filter(isIn)) - sumA(ini.filter(t => !isIn(t)));
  const tgl = x => `DATE(${x.split('-').map(Number).join(',')})`, kolB = `B${awal}:B${akhir}`;
  const periodeIni = k => `SUMIFS(${k}${awal}:${k}${akhir},${kolB},">="&${tgl(p.st)},${kolB},"<"&${tgl(p.nx)})`;
  [['Uang saku per periode', null, money.budget, WARNA.utama],
   ['Total pemasukan', `SUM(E${awal}:E${akhir})`, masuk, WARNA.masuk],
   ['Total pengeluaran', `SUM(F${awal}:F${akhir})`, keluar, WARNA.keluar],
   ['Sisa uang saku', `C4+${periodeIni('E')}-${periodeIni('F')}`, sisa, sisa < 0 ? WARNA.keluar : WARNA.masuk]].forEach(([label, formula, result, color], i) => {
    const r = 4 + i;
    ws.mergeCells(r, 1, r, 2); ws.mergeCells(r, 3, r, 4);
    ws.getCell(r, 1).value = label; ws.getCell(r, 3).value = formula ? { formula, result } : result;
    gaya(ws.getCell(r, 1), { bold:true, fill:WARNA.belang });
    gaya(ws.getCell(r, 3), { bold:true, size:13, color, fmt:RUPIAH, align:'right' });
    ws.getRow(r).height = 22;
  });

  ws.getCell('E7').value = `Uang saku + pemasukan − pengeluaran, periode ${fmtDate(p.st)} s.d. sebelum ${fmtDate(p.nx)}`;
  ws.mergeCells('E7:F7');
  gaya(ws.getCell('E7'), { size:9, color:'FF6B6B6B', border:false });
  ws.getCell('E7').alignment = { vertical:'middle', wrapText:true, indent:1 };
  ws.getRow(7).height = 30;

  kepala(ws, H, ['No', 'Tanggal', 'Jenis', 'Kategori', 'Pemasukan', 'Pengeluaran']);
  data.forEach((t, i) => {
    const d = parseISO(t.d), m = isIn(t);
    const row = ws.addRow([i + 1, new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), m ? 'Pemasukan' : 'Pengeluaran', String(t.c), m ? t.a : null, m ? null : t.a]);
    const fill = i % 2 ? WARNA.belang : WARNA.putih;
    row.height = 20;
    for (let k = 1; k <= 6; k++) gaya(row.getCell(k), {
      fill, align:k <= 3 ? 'center' : k >= 5 ? 'right' : 'left',
      color:k === 3 || k >= 5 ? (m ? WARNA.masuk : WARNA.keluar) : undefined, bold:k === 3,
      fmt:k === 2 ? '[$-421]dddd, d mmm yyyy' : k >= 5 ? RUPIAH : undefined
    });
  });
  ws.autoFilter = { from:{ row:H, column:1 }, to:{ row:akhir, column:6 } };

  /* Lembar 2: jumlah per kategori */
  const rk = wb.addWorksheet('Per Kategori', { views:[{ state:'frozen', ySplit:4, showGridLines:false }], pageSetup:cetak });
  [30, 22, 20, 20].forEach((w, i) => rk.getColumn(i + 1).width = w);
  judul(rk, 'Ringkasan per Kategori', sub, 4);
  kepala(rk, 4, ['Kategori', 'Jumlah transaksi', 'Pemasukan', 'Pengeluaran']);
  const kol = x => `Transaksi!$${x}$${awal}:$${x}$${akhir}`;
  const cats = [...new Set(data.map(t => String(t.c)))]
    .map(c => { const l = data.filter(t => String(t.c) === c); return { c, n:l.length, i:sumA(l.filter(isIn)), o:sumA(l.filter(t => !isIn(t))) }; })
    .sort((a,b) => b.o - a.o || b.i - a.i);
  cats.forEach((k, i) => {
    const r = 5 + i, cocok = `--(${kol('D')}=A${r})`;
    const row = rk.addRow([k.c, { formula:`SUMPRODUCT(${cocok})`, result:k.n }, { formula:`SUMPRODUCT(${cocok},${kol('E')})`, result:k.i }, { formula:`SUMPRODUCT(${cocok},${kol('F')})`, result:k.o }]);
    row.height = 20;
    for (let x = 1; x <= 4; x++) gaya(row.getCell(x), { fill:i % 2 ? WARNA.belang : WARNA.putih, align:x === 1 ? 'left' : x === 2 ? 'center' : 'right', fmt:x >= 3 ? RUPIAH : undefined });
  });
  const z = 4 + cats.length, t = rk.addRow(['Total',
    { formula:`SUM(B5:B${z})`, result:data.length }, { formula:`SUM(C5:C${z})`, result:masuk }, { formula:`SUM(D5:D${z})`, result:keluar }]);
  t.height = 24;
  for (let x = 1; x <= 4; x++) gaya(t.getCell(x), { bold:true, fill:WARNA.total, align:x === 1 ? 'left' : x === 2 ? 'center' : 'right', fmt:x >= 3 ? RUPIAH : undefined });
  return wb;
}

async function exportExcel(){
  if (!S.money.tx.length) return toast('Belum ada transaksi untuk diekspor.');
  if (xlsxBusy) return;
  xlsxBusy = true; toast('Menyiapkan file Excel…');
  try {
    await loadExcelJS();
    const buf = await buatExcel(window.ExcelJS, S.money, S.user).xlsx.writeBuffer();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = 'catatsaku.xlsx'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('File Excel diunduh.');
  } catch(e){ console.error(e); toast('Gagal membuat file Excel. Cek koneksi internet lalu coba lagi.'); }
  finally { xlsxBusy = false; }
}
