// A feed that rolls over a drum. The page scrolls as usual and nothing is held or pinned. Where the
// feed reaches the top of the screen (just under the header) it curls backward over a drum and
// disappears; where it comes in at the bottom it unrolls the same way. The middle of the feed is the
// real thing, so links and hover work. Mark a feed with data-reel.
//
// How it stays smooth:
//  - The real feed is lifted into a fixed band the height of the flat middle, with a blank of the same
//    height left in the page. Everything that moves is a transform tied to the page's own scroll
//    position (CSS scroll-driven animation), so it runs with the scroll, not a frame behind it.
//  - The curls are thin slices, each a window onto a copy of the feed, tilted and pushed back along a
//    half circle so text foreshortens as it turns. Past the top, the back of the ribbon shows through,
//    upside down and faint.
//  - A slice only ever shows a few rows, so each copy holds only the rows near its window. A row is
//    added a little before it is needed and dropped after it has gone, so the layers stay small. The
//    only script that runs while scrolling is a handful of comparisons; the copies are built once.
// Browsers without scroll-driven animation and people who ask for reduced motion get the plain list.
// Phones and tablets get the roll too: the geometry is taken from the largest the screen gets, so a
// toolbar sliding away doesn't move it, and the scroll animations are tied to pixels of scroll, not to
// a fraction of a range that changes with the toolbar.
(() => {
  const feeds = [...document.querySelectorAll('[data-reel]')];
  if (!feeds.length || !(window.CSS && CSS.supports('animation-timeline: scroll()'))) return;
  const wide = matchMedia('(prefers-reduced-motion: no-preference)');
  const coarse = matchMedia('(pointer: coarse)');
  const nav = document.querySelector('.nav');
  const root = document.documentElement;
  let K = 22;                                          // slices in each curl (a half turn round the drum); fewer on a phone
  const E = 2;                                         // the flat middle runs this far over the curls, on top of them, so an edge never shows a seam
  let M = 320;                                       // rows are added this far before they reach a slice's window
  let H = 320;                                       // ...and kept this much longer, so a row at the edge isn't added and dropped over and over
  let LOOK = 260;                                    // ms of scrolling to be ready for: the page scrolls on its own thread, this script a frame or two behind
  const clamp = (t, a, b) => Math.min(b, Math.max(a, t));
  let stop = null;

  const start = () => {
    let HT = 0, R = 0, vh = 0, timer = 0, raf = 0;
    const items = feeds.map(feed => ({ feed, host:feed.parentElement, hold:null, band:null, top:null, bot:null, geo:[], W:0, left:0, docTop:0, BT:0, BB:0 }));
    // The largest height the screen gets (toolbars away), so the join doesn't wander as a phone's toolbar comes and goes.
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100lvh;visibility:hidden;pointer-events:none';
    document.body.append(probe);
    let vw = 0;
    const measure = () => {
      vw = innerWidth; vh = probe.offsetHeight || innerHeight; HT = nav ? nav.offsetHeight : 0;
      const small = vw < 700;
      R = Math.round(clamp(vh * (small ? .14 : .2), small ? 84 : 110, 170));
      K = small ? 16 : 22;
      // Spare rows cost graphics memory, which a phone has little of: fewer there, the look-ahead covers the way it is scrolling.
      M = coarse.matches ? 200 : 320; H = M; LOOK = coarse.matches ? 360 : 260;
    };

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

    // One entry per row of the feed: where it sits and a lifeless copy of it to show in the curls.
    const scan = it => {
      it.geo = [...it.feed.children].map(c => {
        const copy = c.cloneNode(true);
        for (const n of [copy, ...copy.querySelectorAll('[id]')]) n.removeAttribute('id');
        copy.querySelectorAll('a').forEach(a => {      // the copies are only for looking at: no links in them
          const d = document.createElement('div');
          d.className = a.className;
          d.append(...a.childNodes);
          a.replaceWith(d);
        });
        copy.querySelectorAll('img').forEach(i => { i.loading = 'eager'; i.decoding = 'sync'; });
        Object.assign(copy.style, { position:'absolute', left:c.offsetLeft + 'px', top:c.offsetTop + 'px', width:c.offsetWidth + 'px', height:c.offsetHeight + 'px', margin:'0' });
        // A row's borders can depend on its neighbours (last row, odd column). The copies hold only some rows, so pin each border as the real row shows it.
        const cs = getComputedStyle(c);
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
          copy.style['border' + side] = parseFloat(cs['border' + side + 'Width']) ? cs['border' + side + 'Width'] + ' ' + cs['border' + side + 'Style'] + ' ' + cs['border' + side + 'Color'] : '0';
        }
        return { copy, top:c.offsetTop, bottom:c.offsetTop + c.offsetHeight };
      });
    };

    // Where everything sits, from the page's position now. The scroll animations do the rest.
    const place = it => {
      const r = it.hold.getBoundingClientRect();
      it.W = Math.round(r.width); it.left = r.left; it.docTop = r.top + scrollY;
      const dpr = window.devicePixelRatio || 1, snap = v => Math.round(v * dpr) / dpr;   // edges on whole device pixels, so a join never lands between two
      const BT = it.BT = snap(HT + R), BB = it.BB = snap(vh - R);
      Object.assign(it.band.style, { left:it.left + 'px', width:it.W + 'px', top:(BT - E) + 'px', height:(BB - BT + 2 * E) + 'px' });
      it.feed.style.setProperty('--top', it.docTop + 'px');
      it.feed.style.setProperty('--bt', (BT - E) + 'px');
      it.tall = it.feed.offsetHeight;
      it.hold.style.height = it.tall + 'px';
      for (const side of ['top', 'bot']) {
        const cap = it[side];
        if (!cap) continue;
        Object.assign(cap.box.style, { left:it.left + 'px', width:it.W + 'px', top:(side === 'top' ? BT - R : BB) + 'px' });
        for (const s of cap.slices) {
          s.inner.style.width = it.W + 'px';
          s.inner.style.setProperty('--c', (side === 'top' ? s.along + s.h - BT + it.docTop : it.docTop - BB - s.along) + 'px');
        }
      }
    };

    const caps = (it, side) => {
      const box = document.createElement('div');
      box.className = 'reel-cap';
      box.setAttribute('aria-hidden', 'true');
      box.inert = true;
      box.style.height = R + 'px';
      const da = Math.PI * R / K, h = da + 2.4, slices = [];
      for (let j = K - 1; j >= 0; j--) {                 // far side first, so the near side paints over it
        const el = document.createElement('div');
        el.className = 'reel-slice';
        el.style.height = h + 'px';
        const inner = document.createElement('div');
        inner.className = it.feed.className;
        inner.append(document.createElement('span'));    // keeps every row from being the last child
        el.append(inner);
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
        slices.push({ inner, along:j * da, h, on:new Map() });
      }
      it.host.append(box);
      return { box, slices, span:Math.PI * R };         // span: how much of the feed one curl holds
    };

    const rebuild = () => {
      items.forEach(place);                              // give each band its width first, so rows are measured at their real size
      for (const it of items) {
        if (it.top) { it.top.box.remove(); it.bot.box.remove(); }
        scan(it);
        it.top = caps(it, 'top');
        it.bot = caps(it, 'bot');
      }
      rowWatch.disconnect();
      items.forEach(it => { for (const c of it.feed.children) rowWatch.observe(c); });
      layout();
    };

    // Rows each slice needs right now (the stretch of the feed in its window, plus a margin).
    // Has the page moved under us (a section above grew, fonts or images arrived)? Cheap enough to ask on every scroll.
    let lastSH = 0;
    const stale = () => {
      const sh = root.scrollHeight;
      if (sh !== lastSH) return true;
      return items.some(it => it.hold && Math.abs(it.hold.getBoundingClientRect().top + scrollY - it.docTop) > .5);
    };
    const apply = () => {
      lastSH = root.scrollHeight;
      root.style.setProperty('--reel-max', Math.max(1, lastSH) + 'px');   // as far as the page could ever be scrolled; the animations map scroll pixels to this
      items.forEach(place);
    };
    let lastY = scrollY, lastT = performance.now(), vel = 0;
    const sync = () => {
      raf = 0;
      if (stale()) apply();
      const now = performance.now(), dt = now - lastT;
      if (dt > 0) { vel = vel * .6 + (scrollY - lastY) / dt * .4; lastY = scrollY; lastT = now; }   // px per ms, smoothed
      const lead = Math.max(-900, Math.min(900, vel * LOOK));
      for (const it of items) {
        if (!it.top) continue;
        const s0 = scrollY + it.BT - it.docTop, s1 = scrollY + it.BB - it.docTop;   // feed positions at the two joins
        for (const side of ['top', 'bot']) {
          // A curl with none of its feed over the drum is switched off. Every slice is a layer of its own, and with all the feeds'
          // curls left on, a phone ran short of graphics memory and dropped pieces of the roll.
          const cap = it[side], from = side === 'top' ? s0 - cap.span : s1, spare = M + Math.abs(lead);
          const live = from + cap.span > -spare && from < it.tall + spare;
          if (live !== cap.live) {
            cap.live = live;
            cap.box.style.display = live ? '' : 'none';
            if (!live) for (const s of cap.slices) { s.on.forEach(node => node.remove()); s.on.clear(); }
          }
          if (!live) continue;
          for (const s of cap.slices) {
            const base = (side === 'top' ? s0 - s.along - s.h : s1 + s.along) - M;
            const lo = base - (lead < 0 ? -lead : 0), hi = base + s.h + 2 * M + (lead > 0 ? lead : 0);   // extra room the way the page is heading
            for (let i = 0; i < it.geo.length; i++) {
              const g = it.geo[i], node = s.on.get(i);
              if (!node) {
                if (g.bottom > lo && g.top < hi) { const c = g.copy.cloneNode(true); s.inner.insertBefore(c, s.inner.lastChild); s.on.set(i, c); }
              } else if (g.bottom < lo - H || g.top > hi + H) { node.remove(); s.on.delete(i); }
            }
          }
        }
      }
    };
    const soon = () => { if (!raf) raf = requestAnimationFrame(sync); };
    const layout = () => { apply(); sync(); };
    const refresh = (full = false) => {
      clearTimeout(timer);
      timer = setTimeout(() => { measure(); if (full) rebuild(); else layout(); }, 120);
    };

    // Tabbing to a row under a curl: nudge the page so it lands in the flat middle.
    const show = event => {
      const el = event.target;
      if (!el.matches || !el.matches(':focus-visible')) return;
      const r = el.getBoundingClientRect(), top = HT + R + 16, bottom = vh - R - 16;
      if (r.top < top) window.scrollBy({ top:r.top - top, behavior:'instant' });
      else if (r.bottom > bottom) window.scrollBy({ top:r.bottom - bottom, behavior:'instant' });
    };
    // A row that changes size (a logo arriving, a badge added, a font) leaves its copy the wrong size and every row below it the wrong place.
    const geoOff = it => it.geo.length !== it.feed.children.length || it.geo.some((g, i) => { const c = it.feed.children[i]; return c.offsetTop !== g.top || c.offsetTop + c.offsetHeight !== g.bottom; });
    const check = () => { if (items.some(it => it.hold && it.top && geoOff(it))) refresh(true); };
    const rowWatch = new ResizeObserver(check);
    // Rows added after load (press badges) mean the copies are stale; the page growing means the offsets are.
    const watch = new MutationObserver(() => refresh(true));
    const resizes = new ResizeObserver(() => refresh(false));
    const onResize = () => { if (innerWidth !== vw || (probe.offsetHeight || innerHeight) !== vh) refresh(true); };   // a toolbar coming and going is not a resize

    measure();
    items.forEach(lift);
    items.forEach(it => { watch.observe(it.feed, { childList:true, subtree:true, characterData:true }); it.feed.addEventListener('focusin', show); resizes.observe(it.feed); });
    resizes.observe(document.body);
    addEventListener('scroll', soon, { passive:true });
    addEventListener('resize', onResize);
    document.fonts.ready.then(() => { if (stop) refresh(true); });
    rebuild();
    // Things above the feeds settle after load; keep checking for the first few seconds, then rely on scrolling.
    let ticks = 0; const settle = setInterval(() => { soon(); check(); if (++ticks > 20) clearInterval(settle); }, 400);
    const onLoad = () => { soon(); check(); };
    addEventListener('load', onLoad);

    return () => {
      clearInterval(settle); removeEventListener('load', onLoad); rowWatch.disconnect();
      watch.disconnect(); resizes.disconnect(); clearTimeout(timer); cancelAnimationFrame(raf);
      removeEventListener('scroll', soon); removeEventListener('resize', onResize);
      items.forEach(it => { it.feed.removeEventListener('focusin', show); drop(it); });
      root.style.removeProperty('--reel-max'); probe.remove();
    };
  };

  const apply = () => {
    if (wide.matches && !stop) stop = start();
    else if (!wide.matches && stop) { stop(); stop = null; }
  };
  wide.addEventListener('change', apply);
  apply();
})();
