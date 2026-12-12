// Booking, in place. Every "Book Khayyam" link (and anything with data-book) opens a panel
// over the page instead of jumping away. The booker chooses a talk or a consulting briefing,
// says what it's for, then picks a time on Khayyam's Cal.com calendar, shown inside the panel
// in the site's colours with their details already filled in.
//   data-book="talk" or "briefing" skips the choice; data-talk="..." also picks the talk.
// Without JavaScript the links still go to the booking section.
(() => {
  // Both paths book the same event. Each booking carries a "subject" ("Speaking · Talk",
  // "Consulting · Audit", ...) so the invite title can say which it is: in Cal.com, add a hidden
  // booking question with the identifier "subject" and set the event name to "{subject} · {Scheduler}".
  const CAL = { talk:'theusual/45min', briefing:'theusual/45min' };
  const PATHS = {
    talk: { title:'Book a talk', blurb:'A keynote, a moderated session or a stage of your own.' },
    briefing: { title:'Book a consulting briefing', blurb:'Time with Khayyam on your question, with your team.' },
  };
  const TALKS = ['Systems of intelligence', 'World’s firsts', 'Serious play', 'Not sure yet'];
  const KINDS = ['Talk', 'Moderate'];
  const ROOMS = ['Under 100', '100–500', '500–2,000', '2,000+'];
  const TOPICS = ['AI and feedback systems', 'Edge AI and hardware', 'Incentives and market design', 'Research into product', 'Something else'];
  const SHAPES = ['Audit', 'Strategy'];
  const root = document.documentElement;

  // The calendar in the site's palette: ink ground, white type, the fade's mid-tone for the chosen day and button.
  const CAL_COLOURS = {
    'cal-brand':'#aaa6fa', 'cal-brand-emphasis':'#c3c0fc', 'cal-brand-text':'#05021a',
    'cal-bg':'transparent', 'cal-bg-muted':'rgba(255,255,255,.04)', 'cal-bg-subtle':'rgba(255,255,255,.07)', 'cal-bg-emphasis':'rgba(255,255,255,.12)', 'cal-bg-inverted':'#ffffff',
    'cal-text':'#ffffff', 'cal-text-emphasis':'#ffffff', 'cal-text-subtle':'#b4b3ba', 'cal-text-muted':'#8e8d98', 'cal-text-inverted':'#05021a',
    'cal-border':'#504e5f', 'cal-border-subtle':'#2d2b3f', 'cal-border-emphasis':'#8e8d98', 'cal-border-booker':'#2d2b3f',
  };

  document.head.append(Object.assign(document.createElement('style'), { textContent: `
    .bk-scrim { position:fixed; inset:0; z-index:40; background:rgba(5,2,26,.28); opacity:0; pointer-events:none; transition:opacity .35s ease; }
    .bk { position:fixed; top:0; right:0; bottom:0; z-index:41; width:min(520px, 100vw); display:flex; flex-direction:column;
      background:rgba(5,2,26,.42); -webkit-backdrop-filter:blur(8px) saturate(1.2); backdrop-filter:blur(8px) saturate(1.2); color:#fff; border-left:1px solid rgba(255,255,255,.22); box-shadow:-30px 0 80px rgba(0,0,0,.35); font-family:var(--body); font-weight:300;
      transform:translateX(102%); transition:transform .5s cubic-bezier(.2,.7,.1,1); visibility:hidden; }
    .bk-open .bk-scrim { opacity:1; pointer-events:auto; }
    .bk-open .bk { transform:none; visibility:visible; }
    .bk-open { overflow:hidden; }
    .bk-head { display:flex; align-items:center; gap:14px; padding:20px 28px 16px; border-bottom:1px solid rgba(255,255,255,.16); }
    .bk-back { background:none; border:0; color:#fff; font-size:20px; line-height:1; cursor:pointer; padding:4px; opacity:.75; }
    .bk-back[hidden] { display:none; }
    .bk-head h2 { margin-right:auto; font:450 24px/1.1 var(--display); letter-spacing:-.02em; }
    .bk-steps { font-size:13px; opacity:.6; white-space:nowrap; }
    .bk-x { background:none; border:0; color:#fff; font-size:26px; line-height:1; cursor:pointer; padding:4px; opacity:.75; }
    .bk-x:hover, .bk-back:hover { opacity:1; }
    .bk-body { flex:1; overflow:auto; padding:24px 28px 32px; overscroll-behavior:contain; }
    .bk-body[hidden], .bk [data-for][hidden] { display:none; }
    .bk-paths { display:grid; gap:12px; }
    .bk-path { display:block; width:100%; text-align:left; padding:22px 22px 20px; background:rgba(5,2,26,.4); color:#fff; cursor:pointer;
      border:1px solid rgba(255,255,255,.3); border-radius:14px; transition:border-color .2s, background-color .2s; }
    .bk-path:hover, .bk-path:focus-visible { border-color:var(--coral, #aaa6fa); background:rgba(170,166,250,.10); }
    .bk-path b { display:block; font:450 24px/1.15 var(--display); letter-spacing:-.02em; }
    .bk-path span { display:block; margin-top:8px; font-size:15px; opacity:.7; }
    .bk-path i { font-style:normal; color:var(--coral, #aaa6fa); }
    .bk fieldset { border:0; margin:0 0 22px; padding:0; }
    .bk legend { display:block; margin-bottom:9px; font-size:14px; opacity:.75; }
    .bk-chips { display:flex; flex-wrap:wrap; gap:8px; }
    .bk-chips label { position:relative; }
    .bk-chips input { position:absolute; opacity:0; inset:0; margin:0; cursor:pointer; }
    .bk-chips span { display:block; padding:9px 15px; border:1px solid rgba(255,255,255,.3); border-radius:100px; font-size:15px; transition:background-color .2s, border-color .2s, color .2s; }
    .bk-chips input:checked + span { background:var(--coral, #aaa6fa); border-color:var(--coral, #aaa6fa); color:var(--ink, #05021a); font-weight:500; }
    .bk-chips input:focus-visible + span { outline:2px solid var(--cyan, #aaa6fa); outline-offset:2px; }
    .bk-row { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
    .bk-field { display:block; margin-bottom:16px; }
    .bk-field input, .bk-field textarea { width:100%; margin-top:7px; padding:12px 14px; font:300 16px/1.3 var(--body); color:#fff;
      background:rgba(5,2,26,.45); border:1px solid rgba(255,255,255,.3); border-radius:10px; color-scheme:dark; }
    .bk-field textarea { min-height:84px; resize:vertical; }
    .bk-field input:focus, .bk-field textarea:focus { outline:none; border-color:var(--cyan, #aaa6fa); }
    .bk-field small { opacity:.55; }
    .bk-go { width:100%; margin-top:8px; padding:17px 22px; border:0; border-radius:100px; cursor:pointer; background:var(--fade, #aaa6fa) 0% 50% / 200% 100%; animation:fade-flow 8s ease-in-out infinite; color:var(--ink, #05021a); font:500 17px/1 var(--body); }
    .bk-go:hover { background:#fff; animation:none; }
    .bk-note { margin-top:12px; font-size:13px; opacity:.55; text-align:center; }
    .bk-summary { display:flex; align-items:flex-start; gap:12px; margin-bottom:18px; padding:14px 16px; border:1px solid rgba(255,255,255,.18); border-radius:12px; font-size:15px; line-height:1.45; }
    .bk-summary p { margin-right:auto; }
    .bk-link { background:none; border:0; padding:0; color:var(--cyan, #aaa6fa); font:inherit; text-decoration:underline; text-underline-offset:3px; cursor:pointer; white-space:nowrap; }
    .bk-cal { min-height:520px; }
    .bk-wait { padding:40px 0; text-align:center; opacity:.6; }
    .bk-done { padding-top:30px; }
    .bk-done h3 { font:450 32px/1.1 var(--display); letter-spacing:-.02em; margin-bottom:14px; }
    .bk :focus-visible { outline:2px solid var(--cyan, #aaa6fa); outline-offset:2px; }
    @media (max-width:520px) { .bk-head, .bk-body { padding-left:20px; padding-right:20px; } .bk-row { grid-template-columns:1fr; gap:0; } }
    @media (prefers-reduced-motion:reduce) { .bk, .bk-scrim { transition:none; } }
    @supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))) { .bk { background:rgba(5,2,26,.94); } }
    @media (prefers-reduced-transparency:reduce) { .bk { background:var(--ink, #05021a); backdrop-filter:none; } }
  ` }));

  const chips = (name, list, first = false) => `<div class="bk-chips">${list.map((v, i) =>
    `<label><input type="radio" name="${name}" value="${v}"${first && i === 0 ? ' checked' : ''}><span>${v}</span></label>`).join('')}</div>`;

  const scrim = Object.assign(document.createElement('div'), { className:'bk-scrim' });
  const panel = document.createElement('aside');
  panel.className = 'bk';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'bk-title');
  panel.innerHTML = `
    <div class="bk-head"><button class="bk-back" type="button" aria-label="Back" hidden>←</button>
      <h2 id="bk-title">Book Khayyam</h2><span class="bk-steps" aria-live="polite"></span>
      <button class="bk-x" type="button" aria-label="Close booking">×</button></div>

    <div class="bk-body" data-step="choose">
      <div class="bk-paths">
        ${Object.entries(PATHS).map(([k, p]) => `<button class="bk-path" type="button" data-path="${k}"><b>${p.title} <i>→</i></b><span>${p.blurb}</span></button>`).join('')}
      </div>
    </div>

    <form class="bk-body" data-step="details" novalidate hidden>
      <div data-for="talk">
        <fieldset><legend>Talk or moderate?</legend>${chips('kind', KINDS, true)}</fieldset>
        <fieldset><legend>Which talk?</legend>${chips('talk', TALKS)}</fieldset>
        <div class="bk-row">
          <label class="bk-field">When <small>(if you know)</small><input type="date" name="date"></label>
          <label class="bk-field">Where<input type="text" name="place" placeholder="City, or online" autocomplete="address-level2"></label>
        </div>
        <fieldset><legend>Who’s in the room?</legend>${chips('room', ROOMS)}</fieldset>
      </div>
      <div data-for="briefing">
        <fieldset><legend>What’s it about?</legend>${chips('topic', TOPICS)}</fieldset>
        <fieldset><legend>Audit or strategy?</legend>${chips('shape', SHAPES, true)}</fieldset>
        <label class="bk-field">The question you want answered <small>(optional)</small><textarea name="question" placeholder="What you’re deciding, and by when"></textarea></label>
      </div>
      <div class="bk-row">
        <label class="bk-field">Your name<input type="text" name="name" required autocomplete="name"></label>
        <label class="bk-field">Email<input type="email" name="email" required autocomplete="email"></label>
      </div>
      <label class="bk-field" data-for="talk">Organisation or event<input type="text" name="org" autocomplete="organization"></label>
      <div class="bk-row" data-for="briefing">
        <label class="bk-field">Organisation<input type="text" name="company" autocomplete="organization"></label>
        <label class="bk-field">Your role<input type="text" name="role" autocomplete="organization-title"></label>
      </div>
      <label class="bk-field" data-for="talk">Anything else <small>(optional)</small><textarea name="more" placeholder="The theme, the audience, what you want them to leave with"></textarea></label>
      <button class="bk-go" type="submit">Next: pick a time</button>
      <p class="bk-note">Nothing is booked until you choose a time.</p>
    </form>

    <div class="bk-body" data-step="time" hidden>
      <div class="bk-summary"><p></p><button class="bk-link" type="button" data-edit>Edit</button></div>
      <div class="bk-cal" id="bk-cal"><p class="bk-wait">Loading Khayyam’s calendar…</p></div>
      <p class="bk-note">Your details are filled in. Calendar not loading? <a class="bk-link" data-newtab target="_blank" rel="noopener">Open it in a new tab</a></p>
    </div>

    <div class="bk-body bk-done" data-step="done" hidden tabindex="-1">
      <h3>It’s in the diary.</h3>
      <p>A calendar invite is on its way to <b data-email></b>.</p>
      <button class="bk-go" type="button" data-close>Back to the page</button>
    </div>`;
  document.body.append(scrim, panel);

  const $ = s => panel.querySelector(s);
  const form = $('[data-step="details"]');
  const steps = { choose:$('[data-step="choose"]'), details:form, time:$('[data-step="time"]'), done:$('[data-step="done"]') };
  const title = $('#bk-title'), label = $('.bk-steps'), back = $('.bk-back');
  let mode = 'talk', current = 'choose', skippedChoice = false, opener = null;

  const smoother = () => window.ScrollSmoother && ScrollSmoother.get();
  const show = name => {
    current = name;
    Object.entries(steps).forEach(([k, el]) => el.hidden = k !== name);
    const order = skippedChoice ? ['details', 'time'] : ['choose', 'details', 'time'];
    const n = order.indexOf(name);
    label.textContent = name === 'done' ? 'Booked' : `Step ${n + 1} of ${order.length}`;
    title.textContent = name === 'choose' ? 'Book Khayyam' : PATHS[mode].title;
    back.hidden = !(name === 'time' || (name === 'details' && !skippedChoice));
  };
  const setMode = m => {
    mode = m;
    panel.querySelectorAll('[data-for]').forEach(el => {
      const on = el.dataset.for === m;
      el.hidden = !on;
      el.querySelectorAll('input, textarea').forEach(i => i.disabled = !on);
    });
  };
  const focusFirst = el => setTimeout(() => (el.querySelector('input:checked:not(:disabled)') || el.querySelector('button, input:not(:disabled)'))?.focus(), 60);

  const open = (path, talk, from) => {
    opener = from || document.activeElement;
    skippedChoice = path === 'talk' || path === 'briefing';
    if (skippedChoice) {
      setMode(path);
      if (talk) {
        const match = [...form.querySelectorAll('[name="talk"]')].find(r => r.value.replace('’', "'").toLowerCase() === talk.replace('’', "'").toLowerCase());
        if (match) match.checked = true;
      }
      show('details'); focusFirst(form);
    } else { show('choose'); focusFirst(steps.choose); }
    root.classList.add('bk-open');
    smoother()?.paused(true);
  };
  const close = () => {
    root.classList.remove('bk-open');
    smoother()?.paused(false);
    if (location.hash === '#book') history.replaceState(null, '', location.pathname + location.search);
    opener?.focus?.();
  };

  const details = () => {
    const d = Object.fromEntries(new FormData(form));
    let line, notes;
    const subject = mode === 'talk' ? `Speaking · ${d.kind}` : `Consulting · ${d.shape}`;
    if (mode === 'talk') {
      const date = d.date ? new Date(d.date + 'T12:00').toLocaleDateString(undefined, { day:'numeric', month:'short', year:'numeric' }) : 'date to be set';
      line = [subject, d.talk, date, d.place || 'place to be set', d.room && `${d.room} people`].filter(Boolean).join(' · ');
      notes = [line, d.org && `Organisation: ${d.org}`, d.more].filter(Boolean).join('\n');
    } else {
      line = [subject, d.topic].filter(Boolean).join(' · ');
      notes = [line, (d.company || d.role) && `${[d.role, d.company].filter(Boolean).join(', ')}`, d.question && `Question: ${d.question}`].filter(Boolean).join('\n');
    }
    return { ...d, subject, line, notes };
  };

  // The calendar is loaded the first time it's needed, and re-filled after an edit.
  const loadCal = () => {
    if (window.Cal?.ns?.book) return;
    (function (C, A, L) { let p = function (a, ar) { a.q.push(ar); }; let d = C.document; C.Cal = C.Cal || function () { let cal = C.Cal; let ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; } if (ar[0] === L) { const api = function () { p(api, arguments); }; const namespace = ar[1]; api.q = api.q || []; if (typeof namespace === "string") { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ["initNamespace", namespace]); } else p(cal, ar); return; } p(cal, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
    Cal('init', 'book', { origin:'https://app.cal.com' });
    Cal.ns.book('ui', { theme:'dark', hideEventTypeDetails:true, layout:'month_view', cssVarsPerTheme:{ dark:CAL_COLOURS, light:CAL_COLOURS } });
    Cal.ns.book('on', { action:'linkReady', callback:() => $('#bk-cal .bk-wait')?.remove() });
    Cal.ns.book('on', { action:'bookingSuccessful', callback:() => {
      $('[data-email]').textContent = form.email.value;
      show('done'); steps.done.focus();
    } });
  };
  const toTime = () => {
    const d = details();
    $('.bk-summary p').textContent = `${d.line}. ${d.name}, ${d.email}`;
    const q = new URLSearchParams({ name:d.name, email:d.email, notes:d.notes, subject:d.subject, theme:'dark' });
    $('[data-newtab]').href = `https://cal.com/${CAL[mode]}?${q}`;
    loadCal();
    $('#bk-cal').innerHTML = '<p class="bk-wait">Loading Khayyam’s calendar…</p>';
    Cal.ns.book('inline', { elementOrSelector:'#bk-cal', calLink:CAL[mode], layout:'month_view',
      config:{ name:d.name, email:d.email, notes:d.notes, subject:d.subject, theme:'dark', layout:'month_view' } });
    show('time');
    $('[data-edit]').focus();
  };

  panel.querySelectorAll('[data-path]').forEach(b => b.onclick = () => { setMode(b.dataset.path); show('details'); focusFirst(form); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [...form.querySelectorAll('[required]')].find(i => !i.checkValidity());
    if (bad) { bad.reportValidity(); bad.focus(); return; }
    toTime();
  });
  back.onclick = () => { if (current === 'time') { show('details'); focusFirst(form); } else { show('choose'); focusFirst(steps.choose); } };
  $('[data-edit]').onclick = () => { show('details'); form.name.focus(); };
  $('[data-close]').onclick = close;
  $('.bk-x').onclick = close;
  scrim.onclick = close;

  // Keep the keyboard inside the panel while it's open.
  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;
    const f = [...panel.querySelectorAll('a[href], button, input, textarea, [tabindex="0"]')].filter(el => el.offsetParent && !el.disabled);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  });

  // Every booking link opens the panel in place; modified clicks still navigate.
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#book"], a[href$="stage.html#book"], [data-book]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    open(a.dataset.book || (a.dataset.talk ? 'talk' : ''), a.dataset.talk, a);
  });
  setMode('talk');
  if (location.hash === '#book') addEventListener('load', () => open());
})();
