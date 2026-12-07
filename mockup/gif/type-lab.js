// Type lab: a review tool for trying font treatments on the mock-up pages.
// The faces are the trial set from the cc-design-fonts lab (Allo, Katagami, Helix Mono,
// Obel Mono, Paper Mono; all SIL OFL, licences in fonts/licenses), plus the two faces the
// mock-up uses today. Headings and body text can be set separately, and the heading weight
// and spacing can be overridden. The choice is remembered across both pages.
(() => {
  const DIR = 'fonts/';
  const face = (family, file, weight, style = 'normal') =>
    `@font-face { font-family:"${family}"; src:url("${DIR}${file}") format("woff2"); font-weight:${weight}; font-style:${style}; font-display:swap; }`;

  // Each face is served under a "Lab" name so a copy installed on this computer never stands in for it.
  document.head.append(Object.assign(document.createElement('style'), { textContent: [
    face('Lab Allo', 'allo-variable.woff2', '100 900'),
    ...['sans', 'text', 'serif', 'round', 'mono'].flatMap(k => [
      face(`Lab Katagami ${k}`, `katagami-${k}-VF.woff2`, k === 'mono' ? '100 700' : '100 900'),
      face(`Lab Katagami ${k}`, `katagami-${k}-italic-VF.woff2`, k === 'mono' ? '100 700' : '100 900', 'italic'),
    ]),
    ...[['Light', 300], ['Regular', 400], ['Medium', 500], ['SemiBold', 600], ['Bold', 700]]
      .map(([n, w]) => face('Lab Helix Mono', `helix-mono-${n}.woff2`, w)),
    face('Lab Helix Mono', 'helix-mono-Italic.woff2', 400, 'italic'),
    face('Lab Helix Mono', 'helix-mono-BoldItalic.woff2', 700, 'italic'),
    face('Lab Obel Mono', 'ObelMono-VF.woff2', '100 900'),
    face('Lab Obel Mono', 'ObelMono-Italic-VF.woff2', '100 900', 'italic'),
    face('Lab Paper Mono', 'paper-mono-VF.woff2', '100 800'),
  ].join('\n') }));

  const FACES = [
    { id:'josefin', name:'Josefin Sans', family:'"Josefin Sans"', note:'in use now' },
    { id:'albert', name:'Albert Sans', family:'"Albert Sans"', note:'in use now', google:'Albert+Sans:ital,wght@0,100..900;1,100..900' },
    { id:'allo', name:'Allo', family:'"Lab Allo"' },
    { id:'k-sans', name:'Katagami Sans', family:'"Lab Katagami sans"' },
    { id:'k-text', name:'Katagami Text', family:'"Lab Katagami text"' },
    { id:'k-serif', name:'Katagami Serif', family:'"Lab Katagami serif"' },
    { id:'k-round', name:'Katagami Round', family:'"Lab Katagami round"' },
    { id:'k-mono', name:'Katagami Mono', family:'"Lab Katagami mono"' },
    { id:'helix', name:'Helix Mono', family:'"Lab Helix Mono"', note:'no thin weights' },
    { id:'obel', name:'Obel Mono', family:'"Lab Obel Mono"' },
    { id:'paper', name:'Paper Mono', family:'"Lab Paper Mono"', note:'no italic' },
  ];
  const PRESETS = [
    { name:'Current', display:'josefin', body:'albert' },
    { name:'Allo', display:'allo', body:'allo' },
    { name:'Katagami', display:'k-sans', body:'k-text' },
    { name:'Katagami Serif', display:'k-serif', body:'k-text' },
    { name:'Round', display:'k-round', body:'allo' },
    { name:'Paper Mono', display:'paper', body:'k-text' },
    { name:'Helix', display:'helix', body:'allo' },
    { name:'Obel', display:'obel', body:'k-sans' },
  ];
  const DEFAULT = { display:'josefin', body:'albert', weight:null, tracking:null };
  const KEY = 'typeLab2', fallback = 'system-ui, sans-serif';
  const root = document.documentElement;
  const byId = id => FACES.find(f => f.id === id) || FACES[0];
  let state = Object.assign({}, DEFAULT, JSON.parse(localStorage.getItem(KEY) || '{}'));

  const google = new Set();
  const load = f => {
    if (!f.google || google.has(f.google)) return;
    google.add(f.google);
    document.head.append(Object.assign(document.createElement('link'), { rel:'stylesheet', href:`https://fonts.googleapis.com/css2?family=${f.google}&display=swap` }));
  };
  const refresh = () => window.ScrollTrigger && ScrollTrigger.refresh();

  // Weight and spacing apply to display type only; the emphasised word and the bold
  // "BELIEVE" keep their own weights.
  const override = document.createElement('style');
  document.head.append(override);

  const apply = () => {
    const d = byId(state.display), b = byId(state.body);
    [d, b].forEach(load);
    root.style.setProperty('--display', `${d.family}, ${fallback}`);
    root.style.setProperty('--body', `${b.family}, ${fallback}`);
    const display = 'h1, h1 b, h2, h3, .door b, .proof b, .creds b, .count b, .press, .cover b, footer a';
    override.textContent = [
      state.weight != null && `${display} { font-weight:${state.weight} !important; }`,
      state.tracking != null && `${display} { letter-spacing:${state.tracking}em !important; }`,
    ].filter(Boolean).join('\n');
    localStorage.setItem(KEY, JSON.stringify(state));
    render();
    document.fonts.ready.then(refresh);
  };

  // ---- panel
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
    .tl-toggle, .tl-panel { position:fixed; left:14px; bottom:14px; z-index:20; font:400 13px/1.3 system-ui, sans-serif; color:#fff; }
    .tl-toggle { border:1px solid rgba(255,255,255,.55); background:#05021a; border-radius:100px; padding:9px 14px; cursor:pointer; }
    .tl-panel { width:300px; max-height:calc(100vh - 28px); overflow:auto; padding:16px; background:#0d0a26; border:1px solid rgba(255,255,255,.3); border-radius:14px; box-shadow:0 18px 50px rgba(0,0,0,.5); }
    .tl-panel[hidden] { display:none; }
    .tl-panel header { all:unset; display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; font-weight:600; }
    .tl-panel button, .tl-panel select { font:inherit; color:inherit; cursor:pointer; }
    .tl-x { background:none; border:0; font-size:18px !important; line-height:1; padding:0 4px; opacity:.7; }
    .tl-presets { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:14px; }
    .tl-presets button { text-align:left; background:rgba(255,255,255,.05); border:1px solid transparent; border-radius:9px; padding:8px 10px; }
    .tl-presets button[aria-pressed="true"] { border-color:#a6f4f0; background:rgba(166,244,240,.1); }
    .tl-presets b { display:block; font-size:17px; font-weight:300; line-height:1.15; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .tl-presets small { opacity:.55; font-size:11px; }
    .tl-panel label { display:grid; grid-template-columns:1fr auto; gap:4px 8px; margin-top:10px; }
    .tl-panel label output { opacity:.7; }
    .tl-panel select { grid-column:1 / -1; width:100%; background:#05021a; border:1px solid rgba(255,255,255,.3); border-radius:8px; padding:7px 8px; }
    .tl-panel input[type=range] { grid-column:1 / -1; width:100%; accent-color:#a6f4f0; }
    .tl-reset { margin-top:14px; width:100%; background:none; border:1px solid rgba(255,255,255,.4); border-radius:100px; padding:8px; }
    .tl-panel p { margin-top:10px; opacity:.55; font-size:12px; }
    .tl-toggle:focus-visible, .tl-panel button:focus-visible, .tl-panel input:focus-visible, .tl-panel select:focus-visible { outline:2px solid #a6f4f0; outline-offset:2px; }
  ` }));

  const options = FACES.map(f => `<option value="${f.id}">${f.name}${f.note ? ` (${f.note})` : ''}</option>`).join('');
  const toggle = Object.assign(document.createElement('button'), { className:'tl-toggle', type:'button', textContent:'Try fonts' });
  const panel = document.createElement('div');
  panel.className = 'tl-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Try fonts');
  panel.innerHTML = `
    <header>Try fonts <button class="tl-x" type="button" aria-label="Close">×</button></header>
    <div class="tl-presets">${PRESETS.map((p, i) => `<button type="button" data-preset="${i}">
      <b style="font-family:${byId(p.display).family}, ${fallback}">${p.name}</b>
      <small>${p.display === p.body ? byId(p.display).name : `${byId(p.display).name} + ${byId(p.body).name}`}</small></button>`).join('')}</div>
    <label>Headings <select data-face="display">${options}</select></label>
    <label>Body text <select data-face="body">${options}</select></label>
    <label>Heading weight <output data-out="weight"></output>
      <input type="range" min="100" max="900" step="50" data-in="weight"></label>
    <label>Heading spacing <output data-out="tracking"></output>
      <input type="range" min="-0.08" max="0.12" step="0.005" data-in="tracking"></label>
    <button class="tl-reset" type="button">Back to current</button>
    <p>Faces from the cc-design-fonts lab. Applies to both pages and is remembered in this browser.</p>`;
  document.body.append(toggle, panel);

  const open = show => { panel.hidden = !show; toggle.hidden = show; if (show) panel.querySelector('[aria-pressed="true"], [data-face]').focus(); };
  toggle.onclick = () => { FACES.forEach(load); open(true); };
  panel.querySelector('.tl-x').onclick = () => { open(false); toggle.focus(); };
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); toggle.focus(); } });
  panel.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => {
    const p = PRESETS[b.dataset.preset];
    Object.assign(state, { display:p.display, body:p.body });
    apply();
  });
  panel.querySelectorAll('[data-face]').forEach(s => s.onchange = () => { state[s.dataset.face] = s.value; apply(); });
  panel.querySelectorAll('[data-in]').forEach(input => input.oninput = () => { state[input.dataset.in] = +input.value; apply(); });
  panel.querySelector('.tl-reset').onclick = () => { state = { ...DEFAULT }; apply(); };

  function render() {
    panel.querySelectorAll('[data-preset]').forEach(b => {
      const p = PRESETS[b.dataset.preset];
      b.setAttribute('aria-pressed', p.display === state.display && p.body === state.body);
    });
    panel.querySelector('[data-face="display"]').value = state.display;
    panel.querySelector('[data-face="body"]').value = state.body;
    const w = panel.querySelector('[data-in="weight"]'), t = panel.querySelector('[data-in="tracking"]');
    w.value = state.weight ?? 200; t.value = state.tracking ?? 0;
    panel.querySelector('[data-out="weight"]').textContent = state.weight ?? 'as designed';
    panel.querySelector('[data-out="tracking"]').textContent = state.tracking != null ? `${state.tracking.toFixed(3)} em` : 'as designed';
    const changed = Object.keys(DEFAULT).some(k => state[k] !== DEFAULT[k]);
    toggle.textContent = changed ? 'Try fonts · changed' : 'Try fonts';
  }

  apply();
})();
