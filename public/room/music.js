// The music. Quiet lofi, made for this room, plays by default. The songs, all by Lana Del Rey and Ghostly Kisses,
// play on the Mac in YouTube's official player, because nobody else may host those recordings.
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export const link = (href, text, c) => { const a = el('a', c, text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
const L = 'Lana Del Rey', G = 'Ghostly Kisses';
export const real = [
  { id: 'cE6wxDqdOV0', name: 'Video Games', by: L, sp: '0lCOXkpHLxwUDgV0xkZlIf', tint: '#e3cfc4' },
  { id: 'AZCzfLMHUQs', name: 'Empty Note', by: G, sp: '4esfrI0StCzgqNXHz2Fksy', tint: '#cfd6da' },
  { id: 'o_1aF54DO60', name: 'Young and Beautiful', by: L, sp: '2gRJFZjUMyl8LVpCX8k98E', tint: '#e8d8b4' },
  { id: 'D39o_KZ-JZg', name: 'Heartbeat', by: G, sp: '7BjZD4TVbmqNAJpEbvS6By', tint: '#c9d2c0' },
  { id: '1uFv9Ts7Sdw', name: 'Mariners Apartment Complex', by: L, sp: '6OG05bPAwUuV3OMvy2Vy1P', tint: '#dcd3c6' },
  { id: 'wY6Njy4brZo', name: 'Don’t Know Why', by: G, sp: '0UJNHaZIuRHVlc5fKtav0z', tint: '#d9c9b8' },
  { id: 'TdrL3QxjyVw', name: 'Summertime Sadness', by: L, sp: '64v8oO6RE2MQ3i83lAhudS', tint: '#dfc3ad' },
  { id: 'vkALczlMoSM', name: 'Golden Eyes', by: G, tint: '#e6d2a6' },
  { id: 'Bag1gUxuU0g', name: 'Born to Die', by: L, tint: '#e0c8bd' },
  { id: 'Tj149G4DKD8', name: 'The City Holds My Heart', by: G, tint: '#ccd4d0' },
  { id: 'MiAoetOXKcY', name: 'Say Yes to Heaven', by: L, tint: '#e7dcc2' },
  { id: '2HEYHWPYoZ0', name: 'Touch', by: G, tint: '#d8cbd0' },
  { id: 'vBHild0PiTE', name: 'Chemtrails Over the Country Club', by: L, tint: '#d3d8bf' },
  { id: 'LM0uWS5AIwk', name: 'Where Do Lovers Go?', by: G, tint: '#dbcdb8' }
];
const HOST = 'https://www.youtube-nocookie.com', yt = s => 'https://www.youtube.com/watch?v=' + s.id, spot = s => s.sp && 'https://open.spotify.com/track/' + s.sp;
const marks = new Set(), tell = () => marks.forEach(f => f());
export const onChange = f => { marks.add(f); f(); return () => marks.delete(f); };

// ---------- lofi ----------
const ours = [['/room/lofi-1.mp3', 'Rain on glass'], ['/room/lofi-2.mp3', 'Second coffee'], ['/room/lofi-3.mp3', 'Page after page'], ['/room/lofi-4.mp3', 'City lights']], player = new Audio(); let li = 0; player.preload = 'none'; player.volume = .55;
['play', 'pause'].forEach(e => player.addEventListener(e, tell)); player.addEventListener('ended', () => lofi(li + 1));
export function lofi(i = li) { const k = (i + ours.length) % ours.length; if (k !== li || !player.src) { li = k; player.src = ours[k][0]; } tell(); return player.play().catch(() => {}); }

// ---------- one song on the Mac ----------
let now = null, on = false, refused = false, host = null, frame = null, back = true, misses = 0;
const say = func => frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), HOST);
export const video = () => now && frame, current = () => now, playing = () => now && !refused ? on : !player.paused, song = () => now && !refused ? now : { name: 'Lofi: ' + ours[li][1] };
// some pages do not allow outside players: then the song gets links, and the lofi carries on
document.addEventListener('securitypolicyviolation', e => { if (/frame|child/.test(e.effectiveDirective || e.violatedDirective) && /youtube/.test(e.blockedURI || '')) { refused = true; on = false; if (now) draw(); if (back) lofi(); tell(); } });
// the player tells us when it plays, pauses or ends
addEventListener('message', e => { if (e.origin !== HOST || !frame || e.source !== frame.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } if (d.event === 'onError') { if (misses++ < 3) next(); return; } const s = d.event === 'onStateChange' ? d.info : d.info?.playerState; if (typeof s !== 'number') return; if (s === 0) { if (on) next(); return; } const p = s === 1 || s === 3; if (s === 1) misses = 0; if (p !== on) { on = p; if (on) player.pause(); tell(); } });
function draw() {
  const s = now, top = el('div', 'seen'), n = el('div'), r = el('div', 'tvgo'), y = [link(yt(s), 'YouTube')]; if (spot(s)) y.push(link(spot(s), 'Spotify')); n.append(el('b', '', s.name), el('span', '', s.by)); const x = el('button', 'mbtn sm', 'Back to lofi'); x.type = 'button'; x.onclick = () => stop(); r.append(el('span', '', 'Not playing?'), ...y, x); top.append(n, r);
  if (refused) { frame = null; const p = el('div', 'tvno'); p.style.background = s.tint; p.append(el('p', '', 'This page cannot play outside songs. Use the links below.')); host.replaceChildren(p, top); return; }
  const src = `${HOST}/embed/${s.id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  if (frame) { frame.src = src; frame.title = `${s.name}, ${s.by}`; host.lastChild.replaceWith(top); return; }
  const f = frame = el('iframe'); f.src = src; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = `${s.name}, ${s.by}`; f.onload = () => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), HOST); host.replaceChildren(f, top);
}
// box: the place in the Mac's YouTube window where the video sits
export function watch(s, box) { if (!now) back = !player.paused || back && !player.src; if (box !== host) { host = box; frame = null; } now = s; host.hidden = false; if (!refused) { player.pause(); on = true; } draw(); tell(); }
export function stop(resume = true) { const was = now; now = null; on = false; frame = null; if (host) { host.replaceChildren(); host.hidden = true; } if (was && resume && back && player.paused) lofi(); tell(); }
export function hush() { stop(false); player.pause(); }
export const next = () => now && !refused ? watch(real[(real.indexOf(now) + 1) % real.length], host) : lofi(li + 1);
export function toggle() { if (now && !refused) { on = !on; say(on ? 'playVideo' : 'pauseVideo'); return tell(); } player.paused ? lofi() : player.pause(); }

// the list in the Mac's Music app. pick(song) opens it in YouTube
export function list(pick) {
  const w = el('div', 'songs'), rows = [], row = (tint, name, by, go, is) => { const b = el('button', 'songrow'), c = el('i'), t = el('span'); c.style.background = tint; t.append(el('b', '', name), el('small', '', by)); b.append(c, t); b.onclick = go; rows.push([b, is]); w.append(b); };
  w.append(el('h3', '', 'Songs')); real.forEach(s => row(s.tint, s.name, s.by, () => now === s ? toggle() : pick(s), () => now === s && playing()));
  w.append(el('h3', '', 'Quiet in the background')); row('#d8cdb9', 'Lofi', 'Plays by default', () => now ? (stop(false), lofi()) : toggle(), () => (!now || refused) && !player.paused);
  w.off = onChange(() => rows.forEach(([b, is]) => { const o = !!is(); b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); })); return w;
}
