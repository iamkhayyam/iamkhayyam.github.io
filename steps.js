// Number cards. Each list plays its arrival once, when it comes into view (the motion is all in
// steps.css). Reduced motion just shows the cards. Pointer position feeds the soft light on hover.
(() => {
  const lists = [...document.querySelectorAll('[data-steps]')];
  if (!lists.length) return;
  window.__stepsReady = true;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);
  if (calm) { document.documentElement.classList.remove('steps-js'); }
  const watcher = calm ? null : new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); watcher.unobserve(e.target); }
  }), { threshold:.2, rootMargin:'0px 0px -8% 0px' });
  lists.forEach(box => {
    [...box.children].forEach((card, i) => {
      card.style.setProperty('--i', i);
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--gx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--gy', (e.clientY - r.top) + 'px');
      });
    });
    if (watcher) document.fonts.ready.then(() => watcher.observe(box));
  });
})();
