// "What am I building now?": the unfolding letter, moved from iamkhayyam.com/stage with its own code.
(() => {
  if (window.gsap && window.ScrollTrigger && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.registerPlugin(ScrollTrigger);
    const ease = 'power3.out';
    // What am I building now? A tri-fold letter, anchored at the top. Folded, only the top
    // third shows (its outside reads "A note from the bench"). Scrolling pins it under the
    // question and opens it: the middle third swings down from the top third carrying the
    // bottom third, then the bottom third swings down. The letter is scaled to fit the
    // screen while it opens, then grows to reading size and scrolls on. Three clipped copies
    // of the sheet do the folding; once it is flat, the real, clickable sheet takes over.
    gsap.matchMedia().add('(min-width:901px)', () => {
      const letter = document.querySelector('.letter'), real = letter.querySelector('.sheet');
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

      let H = 0, h = 0, fit = 1;
      const size = () => {
        H = real.offsetHeight; h = H / 3;
        fit = Math.min(1, (innerHeight - 170) / H);
        panels.forEach((p, i) => {
          p.style.top = (i * h) + 'px';
          p.style.height = h + 'px';
          const copy = p.querySelector('.front > .sheet');
          copy.style.top = (-i * h) + 'px';
          copy.style.height = H + 'px';
        });
        folds.style.perspectiveOrigin = `50% ${h}px`;
      };
      size();

      // a: the middle third's angle at the top third's bottom edge (180 = folded over it).
      // b: the bottom third's angle at the middle third's bottom edge (-180 = tucked inside).
      const st = { a:180, b:-180, s:1, r:-2 };
      const render = () => {
        mid.style.transform = `rotateX(${st.a}deg)`;
        bot.style.transform = `translateY(${-h}px) rotateX(${st.a}deg) translateY(${h}px) rotateX(${st.b}deg)`;
        // Folded, the bottom third is tucked between the top and middle thirds; once the
        // middle third passes upright, the bottom third lies on top of it.
        bot.style.zIndex = st.a > 90 ? 1 : 3; mid.style.zIndex = 2; top.style.zIndex = 0;
        shade[1].style.opacity = (1 - Math.cos(st.a * Math.PI / 180)) * .14;
        shade[2].style.opacity = (1 - Math.cos(st.b * Math.PI / 180)) * .14;
        gsap.set(letter, { scale:fit * st.s, rotation:st.r });
        letter.classList.toggle('folding', st.b < -0.5);
      };
      const tl = gsap.timeline({ defaults:{ ease:'power2.inOut' }, onUpdate:render, scrollTrigger:{
          trigger:letter, start:'top 96px', end:() => '+=' + innerHeight * 1.7, pin:true, scrub:true,
          invalidateOnRefresh:true, onRefreshInit:size, onRefresh:render } });
      tl.to(st, { r:0, duration:.2, ease:'power1.out' }, 0)
        .to(st, { a:0, duration:.45 }, .1)
        .to(st, { b:0, duration:.45 }, .55)
        .to(st, { s:() => 1 / fit, duration:.35, ease:'power1.inOut' }, 1.05);
      render();
      return () => { folds.remove(); letter.classList.remove('folding'); real.classList.remove('real'); gsap.set(letter, { clearProps:'transform' }); };
    });

    // Each question's rule paints across as it comes into view, with its label stepping in.
    gsap.utils.toArray('#building .q').forEach(q => {
      gsap.timeline({ scrollTrigger:{ trigger:q, start:'top 90%', toggleActions:'play none none none' } })
        .fromTo(q, { '--line':0 }, { '--line':1, duration:1.4, ease:'power3.inOut' }, 0)
        .fromTo(q.children, { autoAlpha:0, x:-18 }, { autoAlpha:1, x:0, duration:.9, ease, stagger:.1 }, .3);
    });

    // Content above the letter arrives late (images, the press strip, the graph), which moves it.
    let timer, last = 0;
    const above = [...document.querySelectorAll('#building')][0];
    const refresh = () => { const y = Math.round(above.previousElementSibling.getBoundingClientRect().bottom + scrollY); if (Math.abs(y - last) > 2) { last = y; ScrollTrigger.refresh(); } };
    new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(refresh, 200); }).observe(document.body);
    addEventListener('load', () => ScrollTrigger.refresh());
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  // What am I building now? Each row shows that app's own screen beside the cursor.
  (() => {
    if (!matchMedia('(hover:hover) and (min-width:901px)').matches) return;
    const peek = Object.assign(document.createElement('figure'), { className:'bench-peek', innerHTML:'<img alt="">' });
    document.body.append(peek);
    const img = peek.querySelector('img');
    const move = e => { peek.style.left = (e.clientX + 200) + 'px'; peek.style.top = e.clientY + 'px'; };
    document.querySelectorAll('.build').forEach(row => {
      row.addEventListener('pointerenter', e => { img.src = row.dataset.peek; move(e); peek.classList.add('on'); });
      row.addEventListener('pointermove', move);
      row.addEventListener('pointerleave', () => peek.classList.remove('on'));
    });
    addEventListener('scroll', () => peek.classList.remove('on'), { passive:true });
  })();

})();
