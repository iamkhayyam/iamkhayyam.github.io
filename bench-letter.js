// "What am I building now?": a tri-fold note in the text column. It arrives folded with the next
// section right under it. Scrolling opens it downward, pushing what follows out of the way, and
// reads through it. At the end it is folded up like a letter: the top third comes down, then the
// bottom third folds back up over it with the cover on its back, and the closed note settles where
// it started, under its heading, with the next section right below.
// Three clipped copies of the sheet do the folding; once flat, the real, clickable sheet takes over.
// The note and everything after it are held still together with position:sticky, so nothing
// jitters. Narrow screens and reduced motion get the flat sheet.
(() => {
  const tail = document.querySelector('.bench-tail');
  const wide = matchMedia('(min-width:901px) and (prefers-reduced-motion: no-preference)');
  let stop = null;
  const start = () => {
    const stick = tail.querySelector('.bench-stick'), section = stick.querySelector('#building'), rest = stick.querySelector('.bench-rest');
    const wrap = section.querySelector('.bench-wrap'), letter = wrap.querySelector('.letter'), real = letter.querySelector('.sheet');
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
          + (i ? '<div class="outside"><b>A note from the bench</b><small>Scroll to unfold</small></div>' : '');
        p.append(front, back, Object.assign(document.createElement('div'), { className:'shade' }));
        p.style.transformOrigin = '50% 0';
        return p;
      });
      const [top, mid, bot] = panels;
      folds.append(top, bot, mid);
      letter.append(folds);
      const shade = panels.map(p => p.querySelector('.shade'));
      const hint = mid.querySelector('.outside small');
      const lastCover = bot.querySelector('.outside'), heading = section.querySelector('h2');
      lastCover.querySelector('small').style.visibility = 'hidden';
      const spacer = document.createElement('div');      // the scroll the folding takes up
      tail.append(spacer);

      const PIN = 120;                                   // where the note holds, below the header
      const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const clamp = t => Math.min(1, Math.max(0, t));
      let H = 0, h = 0, view = 0, hold = 0, open = 0, read = 0, close = 0, from = 0;
      const size = () => {
        H = real.offsetHeight; h = H / 3;
        view = innerHeight - PIN - 24;
        open = h * 1.6; read = Math.max(0, H - view); close = h * 1.6;
        // By the end of the reading the top third can be above the screen. Start its fold at the
        // angle where its free edge comes into view (2400 is the perspective), so none of it is unseen.
        for (from = 0; read && from < 180; from += 2) {
          const r = from * Math.PI / 180, edge = 1.5 * h + (-h / 2 - h * Math.cos(r)) * 2400 / (2400 - h * Math.sin(r));
          if (edge > read - 90) break;
        }
        panels.forEach((p, i) => {
          p.style.top = (i * h) + 'px';
          p.style.height = h + 'px';
          const copy = p.querySelector('.front > .sheet');
          copy.style.top = (-i * h) + 'px';
          copy.style.height = H + 'px';
        });
        wrap.style.height = h + 'px';                    // folded, the next section sits right under it
        hold = PIN - (wrap.getBoundingClientRect().top - section.getBoundingClientRect().top);
        stick.style.top = hold + 'px';
        spacer.style.height = (open + read + close) + 'px';
      };

      const flat = () => { [top, mid, bot].forEach(p => p.style.transform = ''); shade.forEach(el => el.style.opacity = 0); };
      const shadow = angle => (1 - Math.cos(angle * Math.PI / 180)) * .14;

      // Opening. a: the middle third's angle at the top third's bottom edge (180 = folded over it).
      // b: the bottom third's angle at the middle third's bottom edge (-180 = tucked inside).
      // Returns how far down the paper now reaches.
      const opening = (a, b) => {
        flat();
        lastCover.style.display = 'none';
        mid.style.transform = `rotateX(${a}deg)`;
        bot.style.transform = `translateY(${-h}px) rotateX(${a}deg) translateY(${h}px) rotateX(${b}deg)`;
        // Folded, the bottom third is tucked between the other two; once the middle third
        // passes upright, the bottom third lies on top of it.
        bot.style.zIndex = a > 90 ? 1 : 3; mid.style.zIndex = 2; top.style.zIndex = 0;
        shade[1].style.opacity = shadow(a);
        shade[2].style.opacity = shadow(b);
        folds.style.perspectiveOrigin = `50% ${h}px`;
        letter.classList.toggle('folding', b < -0.5);
        const second = Math.cos(a * Math.PI / 180), third = second + Math.cos((a + b) * Math.PI / 180);
        return h * (1 + Math.max(0, second, third));
      };

      // Closing, like folding a letter. c: the top third folding down onto the middle one.
      // d: the bottom third folding back up over both. Returns how far down the paper now reaches.
      const closing = (c, d) => {
        flat();
        lastCover.style.display = '';
        top.style.transform = `translateY(${h}px) rotateX(${-c}deg) translateY(${-h}px)`;
        bot.style.transform = `rotateX(${d}deg)`;
        mid.style.zIndex = 1; top.style.zIndex = 2; bot.style.zIndex = 3;
        shade[0].style.opacity = shadow(c);
        shade[2].style.opacity = shadow(d);
        folds.style.perspectiveOrigin = `50% ${1.5 * h}px`;
        letter.classList.toggle('folding', c > .5 || d > .5);
        return h * (2 + Math.max(0, Math.cos(d * Math.PI / 180)));
      };

      const render = () => {
        const px = Math.min(open + read + close, Math.max(0, hold - tail.getBoundingClientRect().top));
        let reach = H, y = 0, tilt = 0, pivot = h / 2, back = 0;
        if (px < open) {
          const t = px / open;
          tilt = -2 * (1 - clamp(t / .2));
          reach = opening(180 * (1 - ease(clamp(t / .65))), -180 * (1 - ease(clamp((t - .45) / .55))));
        } else if (px <= open + read) {
          y = open - px;
          opening(0, 0);
        } else {
          const t = (px - open - read) / close;
          y = -read + (read - h) * ease(clamp((t - .2) / .7));   // ends where it began
          tilt = -2 * clamp((t - .8) / .2);
          pivot = 1.5 * h;
          back = clamp((t - .85) / .15);                       // its heading returns above it
          reach = closing(t > 0 ? from + (180 - from) * ease(clamp(t / .55)) : 0, 180 * ease(clamp((t - .35) / .65)));
        }
        hint.style.visibility = px > open ? 'hidden' : '';
        letter.style.transformOrigin = `50% ${pivot}px`;
        letter.style.transform = `rotate(${tilt}deg)`;
        section.style.transform = y ? `translateY(${y}px)` : '';
        heading.style.transform = back ? `translateY(${-y}px)` : '';
        heading.style.opacity = back ? back : '';
        const push = y + reach - h;                        // what follows stays right under the paper
        rest.style.transform = push ? `translateY(${push}px)` : '';
      };

      let frame = 0;
      const later = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; render(); }); };
      const resize = () => { size(); render(); };
      // Tabbing to a row brings it on screen: the note is held still, so the page has to move instead.
      const show = event => {
        const row = event.target.closest('.build, .ps a');
        if (!row || !row.matches(':focus-visible')) return;
        const at = Math.min(read, Math.max(0, row.offsetTop - 100));
        window.scrollTo({ top:tail.getBoundingClientRect().top + scrollY - hold + open + at, behavior:'instant' });
      };
      resize();
      addEventListener('scroll', later, { passive:true });
      addEventListener('resize', resize);
      real.addEventListener('focusin', show);
      document.fonts.ready.then(() => { if (stop) resize(); });

      return () => {
        removeEventListener('scroll', later);
        removeEventListener('resize', resize);
        real.removeEventListener('focusin', show);
        cancelAnimationFrame(frame);
        spacer.remove(); folds.remove(); letter.classList.remove('folding'); real.classList.remove('real');
        [wrap, stick, section, heading, rest, letter].forEach(el => { el.style.height = el.style.top = el.style.transform = el.style.opacity = el.style.transformOrigin = ''; });
      };
  };
  const apply = () => {
    tail.classList.toggle('holds', wide.matches);
    if (wide.matches && !stop) stop = start();
    else if (!wide.matches && stop) { stop(); stop = null; }
  };
  wide.addEventListener('change', apply);
  apply();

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
