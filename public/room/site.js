// Chooses between the 3D room and the classic page. The room is only downloaded when it is wanted.
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), root = document.documentElement, C = $('#classic');
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, kept = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const views = [...C.querySelectorAll('[data-v]')], name = () => { const v = location.hash.replace(/^#\/?/, ''); return views.some(s => s.dataset.v === v) ? v : 'home'; };
let room = null, time = 'auto';

function sky() {
  const h = new Date().getHours(), t = kept('room-time') || time, night = t === 'night' || (t !== 'day' && (h < 7 || h >= 19));
  C.dataset.sky = night ? 'night' : 'day'; $('#sky').setAttribute('aria-label', night ? 'Switch to day' : 'Switch to night');
}
function view(focus) {
  const v = name(); views.forEach(s => s.hidden = s.dataset.v !== v);
  C.querySelectorAll('nav a').forEach(a => a.hash === '#/' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  C.scrollTo(0, 0); if (focus) views.find(s => !s.hidden).querySelector('h1').focus({ preventScroll: true });
}
function mode(m, save) {
  root.dataset.mode = m; if (save) keep('site-mode', m); const c = m === 'classic'; C.hidden = !c; if (c) { sky(); view(save); }
  if (room) dispatchEvent(new Event('sitemode'));
  else if (!c) room = import('./main.js').catch(e => { console.error(e); room = null; if (!document.createElement('canvas').getContext('webgl2')) mode('classic'); }); // no 3D on this device
}
$$('.toclassic').forEach(b => b.addEventListener('click', () => mode('classic', true)));
$$('.toroom').forEach(b => b.addEventListener('click', () => mode('room', true)));
$('#sky').addEventListener('click', () => { time = C.dataset.sky === 'night' ? 'day' : 'night'; keep('room-time', time); sky(); });
addEventListener('hashchange', () => { if (!C.hidden) view(true); }); setInterval(() => C.hidden || sky(), 60000);
mode(root.dataset.mode);
