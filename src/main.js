/* ===================================================================================
 * BOOT — mounts on <div id="epm-app">. window.EPM_CONFIG = { endpoint, mode: 'staff' | 'learner' }
 * =================================================================================== */
var ASSETS = 'https://cdn.jsdelivr.net/gh/Adizes/exec-program-manager@v' + VERSION + '/assets/';

function injectStyles() {
  if (document.getElementById('epm-styles')) return;
  var st = document.createElement('style'); st.id = 'epm-styles'; st.textContent = fontFaces() + __CSS__;
  document.head.appendChild(st);
}
// Self-hosted Fraunces + Inter Tight (SIL OFL), served with the rest of the assets
function fontFaces() {
  var f = (CFG.assets || ASSETS) + 'fonts/';
  var LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
  var EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
  var face = function (fam, file, range) { return "@font-face{font-family:'" + fam + "';font-style:normal;font-display:swap;font-weight:100 900;src:url('" + f + file + "') format('woff2-variations'),url('" + f + file + "') format('woff2');unicode-range:" + range + '}\n'; };
  return face('Fraunces Variable', 'fraunces-latin-ext-opsz-normal.woff2', EXT) + face('Fraunces Variable', 'fraunces-latin-opsz-normal.woff2', LATIN) +
    face('Inter Tight Variable', 'inter-tight-latin-ext-wght-normal.woff2', EXT) + face('Inter Tight Variable', 'inter-tight-latin-wght-normal.woff2', LATIN);
}

function boot() {
  var root = document.getElementById(ROOT_ID);
  if (!root) return;
  injectStyles();
  root.classList.add('epm-root');
  applyTheme();
  if (!CFG.endpoint) { root.appendChild(h('p', 'EPM_CONFIG.endpoint is missing.')); return; }
  if (CFG.mode === 'learner') { root.classList.add('epm-learner'); learnerApp(root); return; }
  var saved = lsGet(LS_KEY);
  if (saved && saved.token) S.token = saved.token;
  window.addEventListener('hashchange', function () { if (S.token && S.boot) render(); });
  render();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
