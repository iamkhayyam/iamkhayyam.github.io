// Press coverage, read from the lists on /featured and /writing, so there is one place to keep it.
//   [data-press-feed]          the scrolling "As Featured In" strip: one logo per outlet
//   [data-coverage="key key"]  the stories tagged data-about="key" on /writing, as small linked logos
(function () {
  const pages = ['featured/', 'writing/'].map((p) => new URL(p, document.currentScript.src).href);
  const feeds = document.querySelectorAll('[data-press-feed]');
  const slots = document.querySelectorAll('[data-coverage]');
  if (!feeds.length && !slots.length) return;

  const logoLink = (story, img, scale) => {
    const a = document.createElement('a');
    a.href = story.href;
    a.title = story.outlet + ': ' + story.title;
    a.setAttribute('aria-label', a.title);
    if (img) {
      const logo = img.cloneNode();
      logo.loading = 'eager';
      logo.alt = story.outlet;
      logo.width = Math.round(img.getAttribute('width') * scale);
      logo.height = Math.round(img.getAttribute('height') * scale);
      a.append(logo);
    } else a.append(story.outlet);
    return a;
  };

  Promise.all(pages.map((u) => fetch(u).then((r) => (r.ok ? r.text() : ''), () => ''))).then((htmls) => {
    const docs = htmls.filter(Boolean).map((html) => new DOMParser().parseFromString(html, 'text/html'));
    if (!docs.length) return Promise.reject();
    const stories = [];
    const logos = new Map();
    docs.flatMap((d) => [...d.querySelectorAll('#features .row, #press .row')]).forEach((row) => {
      const link = row.querySelector('.row-title a');
      if (!link) return;
      const mark = row.querySelector('.row-logo');
      const img = mark && mark.querySelector('img');
      const outlet = row.dataset.outlet || (img ? img.getAttribute('alt') : mark ? mark.textContent.trim() : '');
      if (!outlet) return;
      if (img) logos.set(outlet, img);
      stories.push({ outlet, marked: !!mark, about: (row.dataset.about || '').split(' '), href: link.getAttribute('href'), title: link.textContent.trim() });
    });

    feeds.forEach((feed) => {
      const outlets = new Map();
      stories.filter((s) => s.marked).forEach((s) => { if (!outlets.has(s.outlet)) outlets.set(s.outlet, s); });
      // two copies, so the loop has no seam
      [false, true].forEach((copy) => outlets.forEach((s, name) => {
        const a = logoLink(s, logos.get(name), 1);
        if (copy) { a.className = 'copy'; a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); }
        feed.append(a);
      }));
      if (!outlets.size) feed.closest('section').hidden = true;
    });

    slots.forEach((slot) => {
      const keys = slot.dataset.coverage.split(' ');
      const seen = new Set();
      stories.forEach((s) => {
        if (seen.has(s.outlet) || !s.about.some((k) => keys.includes(k))) return;
        seen.add(s.outlet);
        slot.append(logoLink(s, logos.get(s.outlet), 0.8));
      });
    });
  }).catch(() => feeds.forEach((feed) => { feed.closest('section').hidden = true; }));
})();
