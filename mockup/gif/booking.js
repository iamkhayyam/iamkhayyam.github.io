// Booking, in place. Every "Book Khayyam" link (and anything with data-book) opens a panel
// over the page instead of jumping away: the booker says what it's for, then picks a time
// for a call on Khayyam's Cal.com calendar with those details already filled in. A link with
// data-talk="..." arrives with that talk chosen. Without JavaScript the links still work.
(() => {
  const CAL_LINK = 'theusual/45min';
  const TALKS = ['Systems of intelligence', 'World’s firsts', 'Serious play', 'Not sure yet'];
  const KINDS = ['Keynote', 'Moderator', 'Something else'];
  const ROOMS = ['Under 100', '100–500', '500–2,000', '2,000+'];
  const root = document.documentElement;

  document.head.append(Object.assign(document.createElement('style'), { textContent: `
    .bk-scrim { position:fixed; inset:0; z-index:40; background:rgba(5,2,26,.6); backdrop-filter:blur(3px); opacity:0; pointer-events:none; transition:opacity .35s ease; }
    .bk { position:fixed; top:0; right:0; bottom:0; z-index:41; width:min(500px, 100vw); display:flex; flex-direction:column;
      background:var(--ink, #05021a); color:#fff; border-left:1px solid rgba(255,255,255,.3); font-family:var(--body); font-weight:300;
      transform:translateX(102%); transition:transform .5s cubic-bezier(.2,.7,.1,1); visibility:hidden; }
    .bk-open .bk-scrim { opacity:1; pointer-events:auto; }
    .bk-open .bk { transform:none; visibility:visible; }
    .bk-open { overflow:hidden; }
    .bk-head { display:flex; align-items:center; gap:14px; padding:20px 28px 16px; border-bottom:1px solid rgba(255,255,255,.3); }
    .bk-head h2 { margin-right:auto; font:450 26px/1 var(--display); letter-spacing:-.02em; }
    .bk-steps { font-size:13px; opacity:.6; white-space:nowrap; }
    .bk-x { background:none; border:0; color:#fff; font-size:26px; line-height:1; cursor:pointer; padding:4px; opacity:.75; }
    .bk-x:hover { opacity:1; }
    .bk-body { flex:1; overflow:auto; padding:24px 28px 32px; overscroll-behavior:contain; }
    .bk-body[hidden] { display:none; }
    .bk fieldset { border:0; margin:0 0 22px; padding:0; }
    .bk legend, .bk .bk-label { display:block; margin-bottom:9px; font-size:14px; opacity:.75; }
    .bk-chips { display:flex; flex-wrap:wrap; gap:8px; }
    .bk-chips label { position:relative; }
    .bk-chips input { position:absolute; opacity:0; inset:0; margin:0; cursor:pointer; }
    .bk-chips span { display:block; padding:9px 15px; border:1px solid rgba(255,255,255,.3); border-radius:100px; font-size:15px; transition:background-color .2s, border-color .2s, color .2s; }
    .bk-chips input:checked + span { background:var(--coral, #ff8674); border-color:var(--coral, #ff8674); color:var(--ink, #05021a); font-weight:500; }
    .bk-chips input:focus-visible + span { outline:2px solid var(--cyan, #a6f4f0); outline-offset:2px; }
    .bk-row { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
    .bk-field { display:block; margin-bottom:16px; }
    .bk-field input, .bk-field select, .bk-field textarea { width:100%; margin-top:7px; padding:12px 14px; font:300 16px/1.3 var(--body); color:#fff;
      background:rgba(255,255,255,.05); border:1px solid rgba(255,255,255,.3); border-radius:10px; color-scheme:dark; }
    .bk-field textarea { min-height:84px; resize:vertical; }
    .bk-field input:focus, .bk-field select:focus, .bk-field textarea:focus { outline:none; border-color:var(--cyan, #a6f4f0); }
    .bk-field small { opacity:.55; }
    .bk-go { width:100%; margin-top:8px; padding:17px 22px; border:0; border-radius:100px; cursor:pointer; background:var(--coral, #ff8674); color:var(--ink, #05021a); font:500 17px/1 var(--body); }
    .bk-go:hover { background:#fff; }
    .bk-note { margin-top:12px; font-size:13px; opacity:.55; text-align:center; }
    .bk-summary { display:flex; align-items:flex-start; gap:12px; margin-bottom:18px; padding:14px 16px; border:1px solid rgba(255,255,255,.18); border-radius:12px; font-size:15px; line-height:1.45; }
    .bk-summary p { margin-right:auto; }
    .bk-link { background:none; border:0; padding:0; color:var(--cyan, #a6f4f0); font:inherit; text-decoration:underline; text-underline-offset:3px; cursor:pointer; white-space:nowrap; }
    .bk-cal { min-height:520px; border-radius:12px; overflow:hidden; }
    .bk-wait { padding:40px 0; text-align:center; opacity:.6; }
    .bk-done { padding-top:30px; }
    .bk-done h3 { font:450 34px/1.1 var(--display); letter-spacing:-.02em; margin-bottom:14px; }
    .bk a, .bk button { -webkit-tap-highlight-color:transparent; }
    .bk :focus-visible { outline:2px solid var(--cyan, #a6f4f0); outline-offset:2px; }
    @media (max-width:520px) { .bk-head, .bk-body { padding-left:20px; padding-right:20px; } .bk-row { grid-template-columns:1fr; gap:0; } }
    @media (prefers-reduced-motion:reduce) { .bk, .bk-scrim { transition:none; } }
  ` }));

  const chips = (name, list, type = 'radio') => `<div class="bk-chips">${list.map((v, i) =>
    `<label><input type="${type}" name="${name}" value="${v}"${i === 0 && name === 'kind' ? ' checked' : ''}><span>${v}</span></label>`).join('')}</div>`;

  const scrim = Object.assign(document.createElement('div'), { className:'bk-scrim' });
  const panel = document.createElement('aside');
  panel.className = 'bk';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'bk-title');
  panel.innerHTML = `
    <div class="bk-head"><h2 id="bk-title">Book Khayyam</h2><span class="bk-steps" aria-live="polite">Step 1 of 2</span>
      <button class="bk-x" type="button" aria-label="Close booking">×</button></div>

    <form class="bk-body" data-step="1" novalidate>
      <fieldset><legend>What are you booking?</legend>${chips('kind', KINDS)}</fieldset>
      <fieldset><legend>Which talk?</legend>${chips('talk', TALKS)}</fieldset>
      <div class="bk-row">
        <label class="bk-field">When <small>(if you know)</small><input type="date" name="date"></label>
        <label class="bk-field">Where<input type="text" name="place" placeholder="City, or online" autocomplete="address-level2"></label>
      </div>
      <fieldset><legend>Who’s in the room?</legend>${chips('room', ROOMS)}</fieldset>
      <div class="bk-row">
        <label class="bk-field">Your name<input type="text" name="name" required autocomplete="name"></label>
        <label class="bk-field">Email<input type="email" name="email" required autocomplete="email"></label>
      </div>
      <label class="bk-field">Organisation or event<input type="text" name="org" autocomplete="organization"></label>
      <label class="bk-field">Anything else <small>(optional)</small><textarea name="more" placeholder="The theme, the audience, what you want them to leave with"></textarea></label>
      <button class="bk-go" type="submit">Next: pick a time to talk</button>
      <p class="bk-note">A 45-minute call to shape it together. Nothing is booked until you choose a time.</p>
    </form>

    <div class="bk-body" data-step="2" hidden>
      <div class="bk-summary"><p></p><button class="bk-link" type="button" data-edit>Edit</button></div>
      <div class="bk-cal" id="bk-cal"><p class="bk-wait">Loading Khayyam’s calendar…</p></div>
      <p class="bk-note">Your details are filled in. Calendar not loading? <a class="bk-link" data-newtab target="_blank" rel="noopener">Open it in a new tab</a></p>
    </div>

    <div class="bk-body bk-done" data-step="3" hidden tabindex="-1">
      <h3>It’s in the diary.</h3>
      <p>A calendar invite is on its way to <b data-email></b>. Bring the date, the room and the question you want answered.</p>
      <button class="bk-go" type="button" data-close>Back to the page</button>
    </div>`;
  document.body.append(scrim, panel);

  const form = panel.querySelector('[data-step="1"]');
  const step2 = panel.querySelector('[data-step="2"]'), step3 = panel.querySelector('[data-step="3"]');
  const stepsLabel = panel.querySelector('.bk-steps');
  let opener = null;

  const smoother = () => window.ScrollSmoother && ScrollSmoother.get();
  const show = n => {
    [form, step2, step3].forEach((el, i) => el.hidden = i !== n - 1);
    stepsLabel.textContent = n === 3 ? 'Booked' : `Step ${n} of 2`;
  };
  const open = (talk, from) => {
    opener = from || document.activeElement;
    if (talk) {
      const match = [...form.talk].find(r => r.value.replace('’', "'").toLowerCase() === talk.replace('’', "'").toLowerCase());
      if (match) match.checked = true;
    }
    show(1);
    root.classList.add('bk-open');
    smoother()?.paused(true);
    setTimeout(() => (form.querySelector('input:checked') || form.querySelector('input')).focus(), 60);
  };
  const close = () => {
    root.classList.remove('bk-open');
    smoother()?.paused(false);
    if (location.hash === '#book') history.replaceState(null, '', location.pathname + location.search);
    opener?.focus?.();
  };

  const details = () => {
    const d = Object.fromEntries(new FormData(form));
    const date = d.date ? new Date(d.date + 'T12:00').toLocaleDateString(undefined, { day:'numeric', month:'short', year:'numeric' }) : 'date to be set';
    const line = [d.kind, d.talk, date, d.place || 'place to be set', d.room ? `${d.room} people` : null].filter(Boolean).join(' · ');
    return { ...d, line, notes: [line, d.org && `Organisation: ${d.org}`, d.more].filter(Boolean).join('\n') };
  };

  // Step 2: the calendar, loaded the first time it's needed, re-filled after an edit.
  const loadCal = () => {
    if (window.Cal) return;
    (function (C, A, L) { let p = function (a, ar) { a.q.push(ar); }; let d = C.document; C.Cal = C.Cal || function () { let cal = C.Cal; let ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; } if (ar[0] === L) { const api = function () { p(api, arguments); }; const namespace = ar[1]; api.q = api.q || []; if (typeof namespace === "string") { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ["initNamespace", namespace]); } else p(cal, ar); return; } p(cal, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
    Cal('init', 'book', { origin:'https://app.cal.com' });
    Cal.ns.book('ui', { theme:'dark', hideEventTypeDetails:true, layout:'month_view', cssVarsPerTheme:{ dark:{ 'cal-brand':'#ff8674' } } });
    Cal.ns.book('on', { action:'linkReady', callback:() => panel.querySelector('#bk-cal .bk-wait')?.remove() });
    Cal.ns.book('on', { action:'bookingSuccessful', callback:() => {
      step3.querySelector('[data-email]').textContent = form.email.value;
      show(3); step3.focus();
    } });
  };
  const toStep2 = () => {
    const d = details();
    step2.querySelector('.bk-summary p').textContent = `${d.line}. ${d.name}, ${d.email}`;
    const q = new URLSearchParams({ name:d.name, email:d.email, notes:d.notes });
    step2.querySelector('[data-newtab]').href = `https://cal.com/${CAL_LINK}?${q}`;
    loadCal();
    const box = panel.querySelector('#bk-cal');
    box.innerHTML = '<p class="bk-wait">Loading Khayyam’s calendar…</p>';
    Cal.ns.book('inline', { elementOrSelector:'#bk-cal', calLink:CAL_LINK, layout:'month_view',
      config:{ name:d.name, email:d.email, notes:d.notes, theme:'dark', layout:'month_view' } });
    show(2);
    step2.querySelector('[data-edit]').focus();
  };

  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [...form.querySelectorAll('[required]')].find(i => !i.checkValidity());
    if (bad) { bad.reportValidity(); bad.focus(); return; }
    toStep2();
  });
  step2.querySelector('[data-edit]').onclick = () => { show(1); form.name.focus(); };
  step3.querySelector('[data-close]').onclick = close;
  panel.querySelector('.bk-x').onclick = close;
  scrim.onclick = close;

  // Keep the keyboard inside the panel while it's open.
  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;
    const f = [...panel.querySelectorAll('a[href], button, input, select, textarea, [tabindex="0"]')].filter(el => el.offsetParent && !el.disabled);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  });

  // Every booking link opens the panel in place; modified clicks still navigate.
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#book"], a[href$="stage.html#book"], [data-book]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    open(a.dataset.talk, a);
  });
  if (location.hash === '#book') addEventListener('load', () => open());
})();
