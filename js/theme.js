'use strict';
/* Mode terang/gelap. */

/* ---------- Tema ---------- */
const isDark = () => document.documentElement.dataset.theme === 'dark';
const themeIcon = () => isDark() ? '☀️' : '🌙';
function paintTheme(){
  $$('.theme-btn').forEach(b => { b.textContent = themeIcon(); b.setAttribute('aria-label', isDark() ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'); });
  const sw = $('#sDark'); if (sw) sw.checked = isDark();
  $('meta[name=theme-color]').content = isDark() ? '#14131B' : '#E7DFFF';
}
function toggleTheme(){
  const t = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('catatsaku.theme', t); } catch(e){}
  paintTheme();
}
