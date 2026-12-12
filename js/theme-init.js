/* Dipasang di <head> supaya tema tidak berkedip saat halaman dibuka. */
try { document.documentElement.dataset.theme = localStorage.getItem('catatsaku.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch(e){}
