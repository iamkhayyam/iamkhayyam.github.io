// "What am I building now?": a tri-fold note in the text column. It arrives folded with the next
// section right under it. Scrolling opens it downward, pushing what follows out of the way, and
// reads through it. At the end it folds back up the way it opened, run backwards: the bottom third
// folds up and tucks in, then the middle third folds over the top one, so its "A note from the bench"
// cover ends on the very top, under the heading, with the next section right below.
// Three clipped copies of the sheet do the folding; once flat, the real, clickable sheet takes over.
// The sheet holds two pages. Flat, page 1 shows a peeled corner; scrolling on peels page 1 away toward the
// top-left, which uncovers page 2, and the note then folds back up showing page 2.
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
          + (i === 1 ? '<div class="outside"><b>A note from the bench</b><small>Scroll to unfold</small></div>' : '');
        p.append(front, back, Object.assign(document.createElement('div'), { className:'shade' }));
        p.style.transformOrigin = '50% 0';
        return p;
      });
      const [top, mid, bot] = panels;
      folds.append(top, bot, mid);
      letter.append(folds);
      const pg1 = real.querySelector('.pg1'), pg2 = real.querySelector('.pg2');
      const pshade = document.createElement('div');
      pshade.className = 'pshade';
      pshade.setAttribute('aria-hidden', 'true');
      const curl = document.createElement('div');
      curl.className = 'pcurl';
      curl.setAttribute('aria-hidden', 'true');
      const pback = document.createElement('div');
      pback.className = 'pback';
      const pnum = document.createElement('span');
      pnum.className = 'pnum';
      pnum.textContent = 'p.2';
      curl.append(pback, pnum);
      const corner = document.createElement('button');
      corner.type = 'button';
      corner.className = 'pcorner';
      corner.setAttribute('aria-label', 'Turn to page 2');
      corner.title = 'Page 2';
      const prev = document.createElement('button');
      prev.type = 'button';
      prev.className = 'pprev';
      prev.textContent = '← Page 1';
      prev.tabIndex = -1;
      real.append(pshade, curl, corner, prev);
      const shade = panels.map(p => p.querySelector('.shade'));
      const hint = mid.querySelector('.outside small');
      const heading = section.querySelector('h2');
      const spacer = document.createElement('div');      // the scroll the folding takes up
      tail.append(spacer);

      const PIN = 120;                                   // where the note holds, below the header
      const T0 = 56;                                     // size of the peeled corner at rest
      const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const clamp = t => Math.min(1, Math.max(0, t));
      let H = 0, W = 0, h = 0, view = 0, hold = 0, open = 0, read = 0, peekLen = 0, turn = 0, dwell = 0, close = 0, hov = 0, hovGoal = 0;
      const size = () => {
        H = real.offsetHeight; W = real.offsetWidth; h = H / 3;
        view = innerHeight - PIN - 24;
        open = h * 1.6; read = Math.max(0, H - view); peekLen = 140; turn = 560; dwell = 120; close = h * 2.2;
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
        spacer.style.height = (open + read + peekLen + turn + dwell + close) + 'px';
        real.style.setProperty('--read', read + 'px');   // page 2 sits at the top, so its footer clears what is scrolled off the bottom
      };

      // The peel. The crease runs at 45 degrees and sweeps from the bottom-right corner to the top-left;
      // t is how far the corner has been pulled in. Page 1 keeps what is on the near side of the crease
      // and the folded-over paper is that far side mirrored across it, clipped to the sheet.
      const half = (poly, f) => {
        const out = [];
        poly.forEach((a, i) => {
          const b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
          if (fa >= 0) out.push(a);
          if ((fa >= 0) !== (fb >= 0)) { const k = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
        });
        return out;
      };
      const css = poly => poly.length < 3 ? 'polygon(0 0,0 0,0 0)' : 'polygon(' + poly.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')';
      const paint = t => {
        if (t < 0.5) {
          pg1.style.clipPath = ''; pback.style.clipPath = 'polygon(0 0,0 0,0 0)'; pshade.style.background = '';
          pnum.style.opacity = 0; corner.style.visibility = 'hidden';
          return;
        }
        const k = W + H - t, box = [[0, 0], [W, 0], [W, H], [0, H]];
        const keep = half(box, p => k - p[0] - p[1]);
        const gone = half(box, p => p[0] + p[1] - k);
        let fold = gone.map(p => { const d = p[0] + p[1] - k; return [p[0] - d, p[1] - d]; });
        fold = half(half(half(half(fold, p => p[0]), p => W - p[0]), p => p[1]), p => H - p[1]);
        pg1.style.clipPath = css(keep);
        pback.style.clipPath = css(fold);
        const L = (W + H) * Math.SQRT1_2, at = k * Math.SQRT1_2 - (W + H) * Math.SQRT1_2 / 2 ;   // crease, measured along the diagonal from the centre
        pback.style.background = `linear-gradient(315deg, rgba(5,2,26,.3) ${L / 2 - at}px, rgba(5,2,26,0) ${L / 2 - at + 80}px), #f1f1ea`;
        pshade.style.background = `linear-gradient(135deg, rgba(5,2,26,.28) ${L / 2 + at}px, rgba(5,2,26,0) ${L / 2 + at + 56}px)`;
        pnum.style.left = (W - t * 2 / 3) + 'px'; pnum.style.top = (H - t * 2 / 3) + 'px';
        pnum.style.opacity = t < 110 ? 1 : 0;
        corner.style.visibility = t < 140 ? '' : 'hidden';
      };

      const flat = () => { [top, mid, bot].forEach(p => p.style.transform = ''); shade.forEach(el => el.style.opacity = 0); };
      const shadow = angle => (1 - Math.cos(angle * Math.PI / 180)) * .14;

      // Opening. a: the middle third's angle at the top third's bottom edge (180 = folded over it).
      // b: the bottom third's angle at the middle third's bottom edge (180 = folded up onto the middle third's
      // face, which ends up tucked inside). Both folds go the same way, toward the reader and down onto the
      // paper: a lifts off the page and comes down on the top third, b lifts off and comes down on the middle.
      // Returns how far down the paper now reaches.
      const opening = (a, b) => {
        flat();
        mid.style.transform = `rotateX(${a}deg)`;
        bot.style.transform = `translateY(${-h}px) rotateX(${a}deg) translateY(${h}px) rotateX(${b}deg)`;
        // Folded, the bottom third is tucked between the other two; once the middle third
        // passes upright, the bottom third lies on top of it.
        bot.style.zIndex = a > 90 ? 1 : 3; mid.style.zIndex = 2; top.style.zIndex = 0;
        shade[1].style.opacity = shadow(a);
        shade[2].style.opacity = shadow(b);
        folds.style.perspectiveOrigin = `50% ${h}px`;
        // Show each third's front or back by its own angle. Relying on backface-visibility alone let the
        // mirrored front show through on some browsers, so the hidden face is switched off outright.
        const face = (p, deg) => { const front = Math.cos(deg * Math.PI / 180) >= -1e-9; p.children[0].style.visibility = front ? '' : 'hidden'; p.children[1].style.visibility = front ? 'hidden' : ''; };
        face(top, 0); face(mid, a); face(bot, a + b);
        letter.classList.toggle('folding', Math.abs(b) > 0.5);
        const second = Math.cos(a * Math.PI / 180), third = second + Math.cos((a + b) * Math.PI / 180);
        return h * (1 + Math.max(0, second, third));
      };

      const TEND = () => W + H + 24;
      const render = () => {
        const px = Math.min(open + read + peekLen + turn + dwell + close, Math.max(0, hold - tail.getBoundingClientRect().top));
        const aPeek = open + read, aTurn = aPeek + peekLen, aDwell = aTurn + turn, aClose = aDwell + dwell;
        let reach = H, y = 0, tilt = 0, back = 0, t = 0;
        if (px < open) {
          const u = px / open;
          tilt = -2 * (1 - clamp(u / .2));
          reach = opening(180 * (1 - ease(clamp(u / .5))), 180 * (1 - ease(clamp((u - .5) / .5))));   // the middle third unfolds, then the bottom one
        } else if (px < aClose) {
          opening(0, 0);
          if (px <= aPeek) y = open - px;                       // reading page 1
          else if (px < aTurn) { y = -read; t = (T0 + hov * 22) * ease(clamp((px - aPeek) / peekLen)); }   // the corner peeks out
          else if (px < aDwell) {                               // the turn: page 1 peels away, the note slides back up
            const u = (px - aTurn) / turn;
            y = -read * (1 - ease(clamp(u * 1.4)));
            const base = T0 + hov * 22; t = base + (TEND() - base) * ease(u);
          } else t = TEND();                                    // page 2, at rest
        } else {
          // Closing is the opening played backwards, fold for fold, showing page 2: the bottom third lifts off the
          // page and folds down onto the middle one, then the middle third lifts off and folds down onto the top
          // one, so its "A note from the bench" cover ends on the very top where the note began.
          const u = (px - aClose) / close, s = 1 - u;           // s: how far through the opening this moment would be
          tilt = -2 * (1 - clamp(s / .2));
          back = clamp((u - .5) / .4);                          // its heading returns above it
          reach = opening(180 * (1 - ease(clamp(s / .5))), 180 * (1 - ease(clamp((s - .5) / .5))));
        }
        folds.dataset.pg = px >= aDwell ? '2' : '1';
        folds.style.visibility = px >= open && px < aClose ? 'hidden' : '';   // the real sheet takes over while it is flat
        paint(t);
        prev.classList.toggle('on', px >= aDwell && px < aClose + 1);
        prev.tabIndex = prev.classList.contains('on') ? 0 : -1;
        hint.style.visibility = px > open ? 'hidden' : '';
        letter.style.transformOrigin = `50% ${h / 2}px`;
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
        const row = event.target.closest('.build, .ps a, .mp a');
        if (!row || !row.matches(':focus-visible')) return;
        const second = pg2.contains(row);
        const at = second ? read + peekLen + turn + 6 : Math.min(read, Math.max(0, row.offsetTop - 100));
        window.scrollTo({ top:tail.getBoundingClientRect().top + scrollY - hold + open + at, behavior:'instant' });
      };
      const goto = at => window.scrollTo({ top:tail.getBoundingClientRect().top + scrollY - hold + at, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      const toTwo = () => goto(open + read + peekLen + turn + 6);
      const toOne = () => goto(open + 2);
      corner.addEventListener('click', toTwo);
      prev.addEventListener('click', toOne);
      let tween = 0;
      const ease2 = () => { hov += (hovGoal - hov) * .22; if (Math.abs(hovGoal - hov) < .01) hov = hovGoal; render(); tween = hov === hovGoal ? 0 : requestAnimationFrame(ease2); };
      const nudge = g => { hovGoal = g; if (!tween) tween = requestAnimationFrame(ease2); };
      corner.addEventListener('pointerenter', () => nudge(1));
      corner.addEventListener('pointerleave', () => nudge(0));
      corner.addEventListener('focus', () => nudge(1));
      corner.addEventListener('blur', () => nudge(0));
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
        cancelAnimationFrame(tween);
        real.style.removeProperty('--read');
        spacer.remove(); folds.remove(); pshade.remove(); curl.remove(); corner.remove(); prev.remove(); pg1.style.clipPath = ''; letter.classList.remove('folding'); real.classList.remove('real');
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
