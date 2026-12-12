'use strict';
/* Animasi: Lenis, GSAP ScrollTrigger, Motion. */

/* ---------- Animasi: Lenis, GSAP ScrollTrigger, Motion ---------- */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGsap = !calm && !!(window.gsap && window.ScrollTrigger);
const hasMotion = !calm && !!window.Motion;
let lenis = null, triggers = [], stops = [];

if (hasGsap) gsap.registerPlugin(ScrollTrigger);
if (!calm && window.Lenis){
  lenis = new Lenis({ wrapper: $('#scroll'), content: $('#content'), lerp: .1 });
  if (hasGsap){
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
}
if (hasGsap || hasMotion) document.documentElement.classList.add('has-fx');

function scrollPos(y){
  if (lenis){ lenis.resize(); lenis.scrollTo(y, { immediate:true, force:true }); }
  else $('#scroll').scrollTop = y;
}
function scrollToEl(el){
  if (lenis){ lenis.resize(); lenis.scrollTo(el, { offset:-120, force:true }); }
  else el.scrollIntoView({ block:'center' });
}
function clearFx(){
  triggers.forEach(t => { t.scrollTrigger && t.scrollTrigger.kill(); t.kill(); }); triggers = [];
  stops.forEach(stop => stop()); stops = [];
}
function splitWords(el){
  if (!el.querySelector('.w')){
    [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).forEach(node => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part.trim()) return frag.append(part);
        const w = document.createElement('span'), inner = document.createElement('span');
        w.className = 'w'; inner.textContent = part; w.append(inner); frag.append(w);
      });
      node.replaceWith(frag);
    });
  }
  return el.querySelectorAll('.w>span');
}
// judul muncul per kata saat masuk layar
function titleFx(root){
  if (!hasGsap) return;
  root.querySelectorAll('h1, h2, .panel h3').forEach(h => {
    const words = splitWords(h);
    if (!words.length) return;
    triggers.push(gsap.from(words, { yPercent:115, duration:.6, ease:'power3.out', stagger:.09,
      scrollTrigger:{ trigger:h, scroller:'#scroll', start:'top 98%', once:true } }));
  });
}
// kartu masuk dan efek hover dari Motion
function cardFx(root){
  if (!hasMotion) return;
  root.querySelectorAll('.hero, .stat, .col-form, .panel, .item, .day').forEach((el, i) => {
    el.style.opacity = 0;
    const stop = Motion.inView(el, () => {
      Motion.animate(el, { opacity:[0, 1], y:[28, 0] }, { duration:.5, delay:(i % 4) * .07, ease:'easeOut' });
      stop();
    }, { root: $('#scroll') });
    stops.push(() => { stop(); el.style.opacity = ''; });
  });
}
function hoverFx(root){
  if (!hasMotion) return;
  const spring = { type:'spring', stiffness:400, damping:22 };
  root.querySelectorAll('.stat, .item, .tile, .quick button, .col-top .hero, .btn, .pill').forEach(el => {
    const big = el.matches('.hero, .item, .btn');
    stops.push(Motion.hover(el, () => {
      if (el.disabled) return;
      Motion.animate(el, { y: big ? -3 : -4, scale: big ? 1.01 : 1.05 }, spring);
      return () => Motion.animate(el, { y:0, scale:1 }, spring);
    }));
  });
}
function enterFx(root){
  if (lenis) lenis.resize();
  titleFx(root); cardFx(root); hoverFx(root);
  if (hasGsap) ScrollTrigger.refresh();
}
