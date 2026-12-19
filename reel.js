// A feed that rolls over a drum. The page scrolls as usual and nothing is held or pinned. Where the
// feed reaches the top of the screen (just under the header) it curls backward over a drum and
// disappears; where it comes in at the bottom it unrolls the same way. The middle of the feed is the
// real thing, so links and hover work. Mark a feed with data-reel.
//
// How it stays smooth: the real feed is lifted into a fixed band the height of the flat middle, with a
// blank of the same height left in the page. Everything that moves is a transform driven by the page's
// own scroll position (CSS scroll-driven animation), so it runs with the scroll instead of a frame
// behind it, and no script runs while scrolling. The curls are thin slices, each a window onto a copy
// of the feed, tilted and pushed back along a half circle, so text foreshortens as it turns. Past the
// top, the back of the ribbon shows through, upside down and faint. Browsers without scroll-driven
// animation, narrow screens and reduced motion get the plain list.
(() => {
  const feeds = [...document.querySelectorAll('[data-reel]')];
  if (!feeds.length || !(window.CSS && CSS.supports('animation-timeline: scroll()'))) return;
  const wide = matchMedia('(min-width:901px) and (prefers-reduced-motion: no-preference)');
  const nav = document.querySelector('.nav');
  const root = document.documentElement;
  const K = 22;                                        // slices in each curl (a half turn round the drum)
  const E = 2;                                         // the real feed overlaps the curls by this much so no seam shows
  const clamp = (t, a, b) => Math.min(b, Math.max(a, t));
  let stop = null;

  const start = () => {
    let HT = 0, R = 0, vh = 0, timer = 0, idle = 0;
    const items = feeds.map(feed => ({ feed, host:feed.parentElement, hold:null, band:null, top:null, bot:null, W:0, left:0, docTop:0, dirty:true, near:false }));
    const measure = () => { vh = innerHeight; HT = nav ? nav.offsetHeight : 0; R = Math.round(clamp(vh * .2, 110, 170)); };

    const lift = it => {
      const r = it.feed.getBoundingClientRect();
      it.W = Math.round(r.width); it.left = r.left; it.docTop = r.top + scrollY;
      it.hold = document.createElement('div');
      it.hold.className = 'reel-hold';
      it.hold.style.height = r.height + 'px';
      it.feed.before(it.hold);
      it.band = document.createElement('div');
      it.band.className = 'reel-band';
      it.hold.after(it.band);
      it.band.append(it.feed);
    };
    const drop = it => {
      if (it.top) it.top.box.remove();
      if (it.bot) it.bot.box.remove();
      it.top = it.bot = null;
      if (it.hold) { it.hold.replaceWith(it.feed); it.band.remove(); it.hold = it.band = null; }
      it.feed.style.removeProperty('--top'); it.feed.style.removeProperty('--bt');
    };

    // Where everything sits, from the page's position now. The scroll animations do the rest.
    const place = it => {
      const r = it.hold.getBoundingClientRect();
      it.W = Math.round(r.width); it.left = r.left; it.docTop = r.top + scrollY;
      const BT = HT + R, BB = vh - R;
      Object.assign(it.band.style, { left:it.left + 'px', width:it.W + 'px', top:(BT - E) + 'px', height:(BB - BT + 2 * E) + 'px' });
      it.feed.style.setProperty('--top', it.docTop + 'px');
      it.feed.style.setProperty('--bt', (BT - E) + 'px');
      it.hold.style.height = it.feed.offsetHeight + 'px';
      for (const side of ['top', 'bot']) {
        const cap = it[side];
        if (!cap) continue;
        Object.assign(cap.box.style, { left:it.left + 'px', width:it.W + 'px', top:(side === 'top' ? HT : BB) + 'px' });
        for (const s of cap.slices) s.clone.style.setProperty('--c', (side === 'top' ? s.along + s.h - BT + it.docTop : it.docTop - BB - s.along) + 'px');
      }
    };

    const caps = (it, side) => {
      const box = document.createElement('div');
      box.className = 'reel-cap';
      box.setAttribute('aria-hidden', 'true');
      box.inert = true;
      box.style.height = R + 'px';
      // What each row of the real feed measures.
      const heights = [...it.feed.children].map(c => c.getBoundingClientRect().height);
      const da = Math.PI * R / K, h = da + 1.2, slices = [];
      for (let j = K - 1; j >= 0; j--) {                 // far side first, so the near side paints over it
        const el = document.createElement('div');
        el.className = 'reel-slice';
        el.style.height = h + 'px';
        const clone = it.feed.cloneNode(true);
        for (const a of ['data-reel', 'id', 'style']) clone.removeAttribute(a);
        clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        clone.querySelectorAll('a').forEach(a => {       // the copies are only for looking at: no links in them
          const d = document.createElement('div');
          d.className = a.className;
          d.append(...a.childNodes);
          a.replaceWith(d);
        });
        clone.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
        // Each row in a copy is given the height its original has, so a copy can never drift from the feed
        // (a logo still loading would otherwise make a row shorter), and rows out of sight are skipped.
        [...clone.children].forEach((c, n) => { c.style.height = (heights[n] || 0) + 'px'; c.style.contentVisibility = 'auto'; c.style.containIntrinsicBlockSize = (heights[n] || 0) + 'px'; });
        clone.style.width = it.W + 'px';
        el.append(clone);
        const th = j * da / R, mid = (j + .5) * da / R, z = -R * (1 - Math.cos(th));
        // Over the drum it fades as it turns edge-on; past that the back of the ribbon is only a faint ghost.
        el.style.opacity = mid < Math.PI / 2 ? Math.cos(mid) ** .85 * .96 + .04 : .02 + .13 * Math.sin(mid - Math.PI / 2) ** .8;
        if (side === 'top') {
          el.style.transformOrigin = '50% 100%';          // lower edge on the drum; it leans back from there
          el.style.transform = `translate3d(0, ${R - R * Math.sin(th) - h}px, ${z}px) rotateX(${mid}rad)`;
        } else {
          el.style.transformOrigin = '50% 0';
          el.style.transform = `translate3d(0, ${R * Math.sin(th)}px, ${z}px) rotateX(${-mid}rad)`;
        }
        box.append(el);
        slices.push({ clone, along:j * da, h });
      }
      it.host.append(box);
      return { box, slices };
    };

    // The copies only exist while the feed is within a screen or so of the viewport.
    const rebuild = () => {
      idle = 0;
      for (const it of items) {
        if (!it.near) { if (it.top) { it.top.box.remove(); it.bot.box.remove(); it.top = it.bot = null; } it.dirty = true; continue; }
        if (!it.dirty && it.top) continue;
        it.dirty = false;
        if (it.top) { it.top.box.remove(); it.bot.box.remove(); }
        it.top = caps(it, 'top');
        it.bot = caps(it, 'bot');
      }
      layout();
    };
    const soon = () => { if (!idle) idle = ('requestIdleCallback' in window) ? requestIdleCallback(rebuild, { timeout:600 }) : setTimeout(rebuild, 30); };
    const layout = () => {
      root.style.setProperty('--reel-max', Math.max(1, root.scrollHeight - innerHeight) + 'px');
      items.forEach(place);
    };
    const refresh = (full = false) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        measure();
        if (full) items.forEach(it => { it.dirty = true; });
        soon();
        layout();
      }, 120);
    };
    const nearby = new IntersectionObserver(entries => {
      for (const e of entries) { const it = items.find(i => i.hold === e.target); if (it) it.near = e.isIntersecting; }
      soon();
    }, { rootMargin:'120% 0px 120% 0px' });

    // Tabbing to a row under a curl: nudge the page so it lands in the flat middle.
    const show = event => {
      const el = event.target;
      if (!el.matches || !el.matches(':focus-visible')) return;
      const r = el.getBoundingClientRect(), top = HT + R + 16, bottom = vh - R - 16;
      if (r.top < top) window.scrollBy({ top:r.top - top, behavior:'instant' });
      else if (r.bottom > bottom) window.scrollBy({ top:r.bottom - bottom, behavior:'instant' });
    };
    // Rows added after load (press badges) mean the copies are stale; the page growing means the offsets are.
    const watch = new MutationObserver(() => refresh(true));
    const resizes = new ResizeObserver(() => refresh(false));

    measure();
    items.forEach(lift);
    items.forEach(it => { watch.observe(it.feed, { childList:true, subtree:true, characterData:true }); it.feed.addEventListener('focusin', show); });
    items.forEach(it => nearby.observe(it.hold));
    resizes.observe(document.body);
    items.forEach(it => resizes.observe(it.feed));
    addEventListener('resize', () => refresh(true));
    document.fonts.ready.then(() => { if (stop) refresh(true); });
    layout();

    return () => {
      nearby.disconnect(); watch.disconnect(); resizes.disconnect(); clearTimeout(timer);
      items.forEach(it => { it.feed.removeEventListener('focusin', show); drop(it); });
      root.style.removeProperty('--reel-max');
    };
  };

  const apply = () => {
    if (wide.matches && !stop) stop = start();
    else if (!wide.matches && stop) { stop(); stop = null; }
  };
  wide.addEventListener('change', apply);
  apply();
})();
