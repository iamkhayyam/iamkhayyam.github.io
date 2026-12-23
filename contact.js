// "Schedule a call" in the footer of the inner pages: a drop-down with the Cal.com calendar inline, loaded on first open.
// Same calendar and colours as the home page (theusual/imakebelieve).
(function () {
  const toggle = document.getElementById('calFootToggle');
  const tray = document.getElementById('calFootTray');
  if (!toggle || !tray) return;
  (function (C, A, L) { let p = function (a, ar) { a.q.push(ar); }; let d = C.document; C.Cal = C.Cal || function () { let cal = C.Cal; let ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; } if (ar[0] === L) { const api = function () { p(api, arguments); }; const namespace = ar[1]; api.q = api.q || []; if(typeof namespace === "string"){cal.ns[namespace] = cal.ns[namespace] || api;p(cal.ns[namespace], ar);p(cal, ["initNamespace", namespace]);} else p(cal, ar); return;} p(cal, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
  Cal.config = Cal.config || {};
  Cal.config.forwardQueryParams = true;
  const vars = (bg, raised, line, text, soft, faint) => ({
    'cal-bg': bg, 'cal-bg-muted': bg, 'cal-bg-subtle': raised, 'cal-bg-emphasis': line,
    'cal-border': line, 'cal-border-subtle': line, 'cal-border-booker': line, 'cal-border-muted': line, 'cal-border-emphasis': soft,
    'cal-text-emphasis': text, 'cal-text': text, 'cal-text-subtle': soft, 'cal-text-muted': faint,
    'cal-brand': text, 'cal-brand-emphasis': soft, 'cal-brand-text': bg
  });
  const cssVarsPerTheme = {
    dark:  vars('#05021a', '#19162c', '#28253a', '#fafafa', '#9f9fa9', '#6f6c84'),
    light: vars('#ffffff', '#f4f4f5', '#e4e4e7', '#09090b', '#71717a', '#a1a1aa')
  };
  const skin = theme => ({ theme, cssVarsPerTheme, styles: { body: { background: 'transparent' } }, hideEventTypeDetails: false, layout: 'month_view' });
  const theme = () => document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  const themeBtn = document.getElementById('themeToggle');
  let cal = null;
  toggle.setAttribute('role', 'button');
  toggle.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    const open = !tray.classList.contains('open');
    tray.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open) return;
    if (!cal) {
      if (!Cal.ns || !Cal.ns.footer) Cal('init', 'footer', { origin: 'https://app.cal.com' });
      cal = Cal.ns.footer;
      cal('inline', { elementOrSelector: '#calFoot', calLink: 'theusual/imakebelieve', config: { layout: 'month_view', useSlotsViewOnSmallScreen: 'true' } });
      cal('ui', skin(theme()));
      cal('on', { action: 'linkReady', callback: () => { document.getElementById('calFootLoading').hidden = true; } });
    }
    // the footer is at the bottom of the page: bring what just opened into view
    setTimeout(() => toggle.scrollIntoView({ behavior: 'smooth', block: 'start' }), 320);
  });
  if (themeBtn) themeBtn.addEventListener('click', () => { if (cal) setTimeout(() => cal('ui', skin(theme())), 0); });
})();
