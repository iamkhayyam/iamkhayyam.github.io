// "What am I building now?": a tri-fold note in the text column. It arrives folded, opens as you
// scroll, grows to reading size, scrolls through, then folds itself back up before the next
// section. Three clipped copies of the sheet do the folding; once it is flat, the real,
// clickable sheet takes over. Narrow screens and reduced motion get the flat sheet.
(() => {
  if (window.gsap && window.ScrollTrigger && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add('(min-width:901px)', () => {
      const wrap = document.querySelector('#building .bench-wrap');
      const letter = wrap.querySelector('.letter'), real = letter.querySelector('.sheet');
      real.classList.add('real');
      const folds = document.createElement('div');
      folds.className = 'folds';
      folds.setAttribute('aria-hidden', 'true');
      folds.inert = true;
      const panels = [0, 1, 2].map(i => {
        const p = document.createElement('div');
        p.className = 'flap';
        const front = document.createElement('div');
        front.className = 'front';
        front.append(real.cloneNode(true));
        front.firstElementChild.classList.remove('real');
        const back = document.createElement('div');
        back.className = 'back';
        back.innerHTML = '<div class="sheet sheet-blank" aria-hidden="true"></div>'
          + (i === 1 ? '<div class="outside"><b>A note from the bench</b><small>Scroll to unfold</small></div>' : '');
        p.append(front, back, Object.assign(document.createElement('div'), { className:'shade' }));
        p.style.transformOrigin = '50% 0';
        return p;
      });
      const [top, mid, bot] = panels;
      folds.append(top, bot, mid);
      letter.append(folds);
      const shade = panels.map(p => p.querySelector('.shade'));
      const hint = mid.querySelector('.outside small');

      const ease = gsap.parseEase('power2.inOut'), clamp = gsap.utils.clamp(0, 1), lerp = gsap.utils.interpolate;
      // Distances are in pixels of scroll: open, zoom to reading size, read, zoom back, fold, rest.
      let H = 0, h = 0, view = 0, shut = 1, whole = 1, open = 0, zoom = 0, read = 0, close = 0, rest = 240;
      const size = () => {
        H = real.offsetHeight; h = H / 3;
        view = innerHeight - 120;                 // the window below the pinned top
        shut = Math.min(1, view / h);             // folded: the column's full width
        whole = Math.min(1, view / H);            // open: all of it on screen
        open = innerHeight; zoom = innerHeight * .35; read = Math.max(0, H - view); close = innerHeight * .8;
        panels.forEach((p, i) => {
          p.style.top = (i * h) + 'px';
          p.style.height = h + 'px';
          const copy = p.querySelector('.front > .sheet');
          copy.style.top = (-i * h) + 'px';
          copy.style.height = H + 'px';
        });
        folds.style.perspectiveOrigin = `50% ${h}px`;
        wrap.style.height = (h * shut) + 'px';   // only the folded note takes room on the page
      };
      const length = () => open + zoom + read + zoom + close + rest;

      // a: the middle third's angle at the top third's bottom edge (180 = folded over it).
      // b: the bottom third's angle at the middle third's bottom edge (-180 = tucked inside).
      const draw = (a, b) => {
        mid.style.transform = `rotateX(${a}deg)`;
        bot.style.transform = `translateY(${-h}px) rotateX(${a}deg) translateY(${h}px) rotateX(${b}deg)`;
        // Folded, the bottom third is tucked between the other two; once the middle third
        // passes upright, the bottom third lies on top of it.
        bot.style.zIndex = a > 90 ? 1 : 3; mid.style.zIndex = 2; top.style.zIndex = 0;
        shade[1].style.opacity = (1 - Math.cos(a * Math.PI / 180)) * .14;
        shade[2].style.opacity = (1 - Math.cos(b * Math.PI / 180)) * .14;
        letter.classList.toggle('folding', b < -0.5);
      };
      const fitted = (a, b) => Math.min(shut, view / (h * (1 + (1 - a / 180) + (1 + b / 180))));

      const render = px => {
        // The cover's invitation is for the way in, not for the folded note on the way out.
        hint.style.visibility = px > open ? 'hidden' : '';
        let a = 0, b = 0, scale = 1, y = 0, tilt = 0, t;
        if (px < open) {
          t = px / open;
          a = 180 * (1 - ease(clamp((t - .05) / .45)));
          b = -180 * (1 - ease(clamp((t - .5) / .45)));
          scale = t > .95 ? whole : fitted(a, b);
          tilt = -2 * (1 - clamp(t / .2));
        } else if ((px -= open) < zoom) {
          scale = lerp(whole, 1, ease(px / zoom));
        } else if ((px -= zoom) < read) {
          y = -px;
        } else if ((px -= read) < zoom) {
          t = ease(px / zoom);
          scale = lerp(1, whole, t); y = -read * (1 - t);
        } else {
          t = clamp((px - zoom) / close);
          b = -180 * ease(clamp((t - .05) / .45));
          a = 180 * ease(clamp((t - .5) / .45));
          scale = t < .05 ? whole : fitted(a, b);
          tilt = -2 * clamp((t - .8) / .2);
        }
        draw(a, b);
        gsap.set(letter, { scale, y, rotation:tilt });
      };

      let trigger = null;
      size();
      trigger = ScrollTrigger.create({
        trigger:wrap, start:'top 96px', end:() => '+=' + length(), pin:wrap, invalidateOnRefresh:true,
        onRefreshInit:size, onRefresh:self => render(self.progress * length()), onUpdate:self => render(self.progress * length()),
      });
      render(trigger.progress * length());

      // Tabbing to a row brings it on screen: the note is pinned, so the page has to move instead.
      const show = event => {
        const row = event.target.closest('.build, .ps a');
        if (!row || !row.matches(':focus-visible')) return;
        const at = Math.min(read, Math.max(0, row.offsetTop - 120));
        window.scrollTo({ top:trigger.start + open + zoom + at, behavior:'instant' });
      };
      real.addEventListener('focusin', show);

      return () => {
        real.removeEventListener('focusin', show);
        folds.remove(); letter.classList.remove('folding'); real.classList.remove('real');
        wrap.style.height = ''; gsap.set(letter, { clearProps:'transform' });
      };
    });

    // Content above the note arrives late (images, the press strip, the graph), which moves it.
    let timer, last = 0;
    const section = document.querySelector('#building');
    const refresh = () => { const y = Math.round(section.previousElementSibling.getBoundingClientRect().bottom + scrollY); if (Math.abs(y - last) > 2) { last = y; ScrollTrigger.refresh(); } };
    new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(refresh, 200); }).observe(document.body);
    addEventListener('load', () => ScrollTrigger.refresh());
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  // Each row shows that app's own screen beside the cursor.
  (() => {
    if (!matchMedia('(hover:hover) and (min-width:901px)').matches) return;
    const peek = Object.assign(document.createElement('figure'), { className:'bench-peek', innerHTML:'<img alt="">' });
    document.body.append(peek);
    const img = peek.querySelector('img');
    const move = e => { peek.style.left = (e.clientX + 200) + 'px'; peek.style.top = e.clientY + 'px'; };
    document.querySelectorAll('#building .build').forEach(row => {
      row.addEventListener('pointerenter', e => { img.src = row.dataset.peek; move(e); peek.classList.add('on'); });
      row.addEventListener('pointermove', move);
      row.addEventListener('pointerleave', () => peek.classList.remove('on'));
    });
    addEventListener('scroll', () => peek.classList.remove('on'), { passive:true });
  })();
})();
