'use strict';
/* State aplikasi (di memori), format tanggal/uang, state UI (U). */

// Data hidup di memori saja. Sumber kebenarannya database, bukan peramban.
const mk = () => ({ user:{name:'',nim:'',email:'',complete:false}, money:{ budget:0, resetDay:1, thr:20, remind:'19:00', lock:true, limit:0, tx:[], custom:[], last:BASE[0] } });
let S = mk();
let uid = null;

const p2 = n => String(n).padStart(2,'0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const parseISO = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const fmtDate = s => { const d = parseISO(s); return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const rp = n => (n < 0 ? '-Rp' : 'Rp') + Math.abs(Math.round(n)).toLocaleString('id-ID');
const sumA = a => a.reduce((s,t) => s + t.a, 0);
const isIn = t => t.type === 'in';
const nowHM = () => { const n = new Date(); return p2(n.getHours()) + ':' + p2(n.getMinutes()); };
const initials = n => n.trim().split(/\s+/).map(w => w[0]).slice(0,2).join('').toUpperCase() || 'M';
const cats = () => [...BASE, ...S.money.custom, 'Lainnya'];

const fresh = () => ({ type:'out', sel:cats().includes(S.money.last) ? S.money.last : BASE[0], amt:'', date:'', editId:null, from:'catat' });
const U = { tab:'catat', range:'periode', fc:'', day:'', shown:0, today:iso(new Date()), ...fresh() };
