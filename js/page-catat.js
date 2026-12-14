'use strict';

const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return iso(d); };
function renderCatat(){
  const M = S.money, k = stats(), has = M.budget > 0, today = iso(new Date()), d = U.date || today;
  const list = U.type === 'in' ? INCOME : cats();
  const todayTx = M.tx.filter(t => t.d === today).reverse();
  const over = has && k.hari > k.jatah, locked = has && M.lock && k.sisa <= 0;
  const pct = has && k.jatah ? Math.min(100, Math.round(k.hari / k.jatah * 100)) : (k.hari ? 100 : 0);
  $('#t-catat').innerHTML = `<div class="cols">
  <div class="col-top">
    <div class="head"><button class="avatar" onclick="openProfile()" aria-label="Buka profil">${esc(initials(S.user.name))}</button>
      <div class="hello"><b>Halo, ${esc(S.user.name.split(' ')[0])}</b><span>${fmtDate(today)}</span></div><button type="button" class="round theme-btn" onclick="toggleTheme()">${themeIcon()}</button></div>
    <div class="hero ${k.low ? 'low' : ''}"><div class="txt">
      <h2>${locked ? '🔒 Terkunci hari ini' : over ? 'Lewat jatah hari ini' : 'Sisa jatah hari ini'}</h2>
      <span class="amt" id="heroAmt"></span>
      <p>${has ? `Terpakai ${rp(k.hari)} dari ${rp(k.jatah)}` : 'Atur uang saku untuk mulai'}</p>
      ${has ? '' : '<button class="chip-btn" onclick="go(\'atur\')">Atur uang saku</button>'}</div>
      <div class="ring" style="--p:${has ? pct : 0};--c:${over || locked ? 'var(--warn)' : 'var(--dark)'}"><div><b>${has ? pct : 0}%</b><small>terpakai</small></div></div></div>
    <div class="stats">${stat('var(--pur)', 'Sisa saldo', rp(has ? Math.max(0, k.saldo) : 0))}${stat('var(--ora)', 'Terpakai', rp(k.used))}${stat('var(--blu)', 'Hari ke reset', k.days + ' hari')}</div>
    ${typeof insightStrip === 'function' ? insightStrip() : ''}
    ${has && k.saldo < 0 ? `<div class="alert warn" role="alert">Ada catatan lama yang melebihi uang saku sebesar ${rp(-k.saldo)}. Ubah atau hapus di Riwayat.</div>` : has && k.saldo <= k.total * M.thr / 100 ? `<div class="alert warn" role="alert">${k.saldo ? 'Saldo menipis: sisa ' + rp(k.saldo) : 'Uang saku periode ini sudah habis'}.</div>` : ''}
  </div>
  <div class="col-form f">
    <div class="seg" role="tablist">${[['out','💸 Pengeluaran'],['in','💰 Pemasukan']].map(([id,l]) => `<button role="tab" aria-selected="${U.type === id}" class="${U.type === id ? 'on' : ''}" onclick="setType('${id}')">${l}</button>`).join('')}</div>
    <div><label for="amt">${U.editId ? 'Ubah nominal (Rp)' : 'Nominal (Rp)'}</label><input id="amt" inputmode="numeric" autocomplete="off" placeholder="0" value="${U.amt ? (+U.amt).toLocaleString('id-ID') : ''}" oninput="onAmt(this)" onkeydown="if(event.key==='Enter')saveTx()"></div>
    <div class="quick">${[2000,5000,10000,20000].map(v => `<button type="button" onclick="quick(${v})">+${v/1000}rb</button>`).join('')}<button type="button" onclick="quick(0)" aria-label="Kosongkan nominal">⌫</button></div>
    <div><label>Kategori</label><div class="tiles" role="radiogroup" aria-label="Kategori">${list.map(c => `<button class="tile ${c === U.sel ? 'on' : ''}" role="radio" aria-checked="${c === U.sel}" style="--cc:${hue(c)}" data-c="${esc(c)}" onclick="pickCat(this.dataset.c)"><span>${ico(c)}</span>${c === 'Lainnya' ? '＋ Lainnya' : esc(c)}</button>`).join('')}</div></div>
    ${U.sel === 'Lainnya' ? `<div class="newcat"><input id="catName" maxlength="20" placeholder="Buat kategori baru" onkeydown="if(event.key==='Enter'){event.preventDefault();addCat()}" aria-label="Nama kategori baru"><button type="button" onclick="addCat()">Tambah</button></div>` : ''}
    <div><label for="tgl">Tanggal</label><div class="dates">
      <button type="button" class="pill ${d === today ? 'on' : ''}" onclick="setDate('')">Hari ini</button>
      <button type="button" class="pill ${d === yesterday() ? 'on' : ''}" onclick="setDate(yesterday())">Kemarin</button>
      <input id="tgl" type="date" max="${today}" value="${d}" onchange="setDate(this.value)"></div></div>
    <div id="preview" class="preview" aria-live="polite"></div>
    <button class="btn" id="saveBtn" onclick="saveTx()"></button>
    ${U.editId ? '<button class="btn ghost" onclick="cancelEdit()">Batal ubah</button>' : ''}
  </div>
  <div class="col-list">
    <div class="sec-row"><h2 class="sec">Transaksi hari ini</h2>${M.tx.length ? '<button class="link" onclick="go(\'riwayat\')">Lihat semua →</button>' : ''}</div>
    <div class="list">${todayTx.length ? todayTx.map(row).join('') : '<p class="emptyline">Belum ada transaksi. Ketuk +5rb, pilih kategori, lalu Simpan.</p>'}</div>
  </div></div>`;
  countUp($('#heroAmt'), has ? (over && !locked ? k.hari - k.jatah : Math.max(0, k.sisa)) : 0);
  updatePreview();
}
function countUp(el, to){
  const from = U.shown; U.shown = to;
  el.textContent = rp(to);
  if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t0 = performance.now();
  const step = now => { const u = Math.min(1, (now - t0) / 500); el.textContent = rp(from + (to - from) * (1 - Math.pow(1 - u, 3))); if (u < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function draft(){
  const M = S.money, n = +U.amt, today = iso(new Date()), d = U.date || today;
  if (!M.budget) return { error:'Atur uang saku bulanan dulu di Pengaturan.' };
  if (!n) return { empty:true };
  if (d > today) return { error:'Tanggal tidak boleh di masa depan.' };
  const data = { a:n, c:U.sel, d, type:U.type };
  const old = U.editId && M.tx.find(x => x.id === U.editId);
  const next = old ? M.tx.map(x => x === old ? { ...x, ...data } : x) : [...M.tx, { id: Date.now(), ...data }];
  const bad = overBalance(M.tx, next, old ? [d, old.d] : [d]);
  if (bad) return { error: data.type === 'out' ? `Tidak cukup. Sisa uang saku hanya ${rp(Math.max(0, balance(M.tx.filter(x => x !== old), bad)))}.` : 'Tidak bisa diubah. Saldo akan jadi minus.' };
  if (M.lock && data.type === 'out'){
    const limit = dayLimit(next, d), now = spentOn(next, d);
    if (now > limit && now > spentOn(M.tx, d))
      return { error:`🔒 Melewati batas harian ${rp(limit)}. Sisa untuk ${d === today ? 'hari ini' : 'tanggal itu'} ${rp(Math.max(0, limit - spentOn(M.tx.filter(x => x !== old), d)))}.` };
  }
  return { data, old, next };
}
function updatePreview(){
  const box = $('#preview'), btn = $('#saveBtn'); if (!box) return;
  const r = draft(), verb = U.editId ? 'Simpan perubahan' : 'Simpan';
  btn.disabled = !r.data; btn.textContent = r.data ? `${verb} ${rp(r.data.a)}` : verb;
  if (r.empty){ box.className = 'preview'; box.textContent = 'Isi nominal untuk melihat sisa uangmu setelah disimpan.'; return; }
  if (r.error){ box.className = 'preview bad'; box.textContent = r.error; return; }
  box.className = 'preview ok';
  const today = iso(new Date()), p = period(today);
  box.textContent = r.data.d < p.st ? 'Masuk periode lalu, saldo sekarang tidak berubah.'
    : `Setelah disimpan, sisa saldo ${rp(balance(r.next, today))}` + (r.data.type === 'out' && r.data.d === today ? ` dan sisa jatah hari ini ${rp(Math.max(0, dayLimit(r.next, today) - spentOn(r.next, today)))}.` : '.');
}
function onAmt(el){
  U.amt = el.value.replace(/\D/g,'').replace(/^0+/,'').slice(0,9);
  el.value = U.amt ? (+U.amt).toLocaleString('id-ID') : '';
  updatePreview();
}
function quick(v){
  U.amt = v ? String(Math.min(999999999, (+U.amt || 0) + v)) : '';
  $('#amt').value = U.amt ? (+U.amt).toLocaleString('id-ID') : '';
  updatePreview();
}
function keepScroll(fn){ const y = $('#scroll').scrollTop; clearFx(); fn(); scrollPos(y); hoverFx($('#t-' + U.tab)); }
function setType(t){ U.type = t; U.sel = t === 'in' ? INCOME[0] : fresh().sel; keepScroll(renderCatat); }
function setDate(d){ U.date = d; keepScroll(renderCatat); }
function pickCat(c){ U.sel = c; keepScroll(renderCatat); if (c === 'Lainnya') $('#catName').focus(); }
function addCat(){
  const n = $('#catName').value.trim().replace(/\s+/g,' ').slice(0,20);
  if (!n) return toast('Tulis nama kategori dulu.');
  const dup = [...cats(), ...INCOME].find(c => c.toLowerCase() === n.toLowerCase());
  if (dup && !cats().includes(dup)) return toast('Nama itu sudah dipakai untuk pemasukan.');
  if (dup){ U.sel = dup; toast(`Kategori "${dup}" sudah ada, langsung dipilih.`); }
  else { S.money.custom.push(n); U.sel = n; save(); toast(`Kategori "${n}" ditambahkan.`); }
  keepScroll(renderCatat);
}
function saveTx(){
  const M = S.money, r = draft();
  if (!M.budget){ toast('Atur uang saku bulanan dulu.'); return go('atur'); }
  if (r.empty) return toast('Masukkan nominal lebih dari 0.');
  if (r.error) return toast(r.error);
  const before = M.tx, k0 = stats();
  M.tx = r.next;
  if (U.type === 'out') M.last = U.sel;
  save();
  const back = U.from, k = stats();
  if (U.type === 'out') warnCheck(k0, k);
  Object.assign(U, fresh());
  if (back === 'riwayat') show('riwayat'); else keepScroll(renderCatat);
  toast(r.data.d < k.st ? 'Tersimpan di periode lalu.' : 'Tersimpan. Sisa ' + rp(k.saldo), before);
  if (typeof skCelebrate === 'function') setTimeout(skCelebrate, 450);
}
function editTx(id){
  const t = S.money.tx.find(x => x.id === id); if (!t) return;
  Object.assign(U, { editId:id, type:isIn(t) ? 'in' : 'out', sel:t.c, amt:String(t.a), date:t.d, from:U.tab });
  show('catat'); scrollToEl($('#amt')); $('#amt').focus({ preventScroll:true });
}
function cancelEdit(){ const back = U.from; Object.assign(U, fresh()); show(back); }
function delTx(id){
  const before = S.money.tx, t = before.find(x => x.id === id); if (!t) return;
  const next = before.filter(x => x.id !== id);
  if (overBalance(before, next, [t.d])) return toast('Tidak bisa dihapus. Pemasukan ini sudah terpakai, saldo akan minus.');
  S.money.tx = next;
  if (U.editId === id) Object.assign(U, fresh());
  save(); keepScroll(refresh); toast(`${t.c} ${rp(t.a)} dihapus.`, before);
}
