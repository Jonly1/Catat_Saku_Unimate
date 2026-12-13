'use strict';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const LEGACY = 'catatsaku.v1', DAY = 864e5; 
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
