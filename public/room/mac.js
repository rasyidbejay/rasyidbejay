// The Mac on the desk: a small desktop with working windows. The apps are look-alikes written for this site.
import { list, real, watch, stop, current, video, onChange, link } from './music.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, btn = (c, x, f, l) => { const b = el('button', c, x); b.type = 'button'; b.onclick = f; if (l) b.setAttribute('aria-label', l); return b; };
const S = (bg, d) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g)"/>${d}</svg>`;
const ray = Array.from({ length: 11 }, (_, i) => `<path d="M32 32L${(32 + 20 * Math.sin(i * .5712)).toFixed(1)} ${(32 - 20 * Math.cos(i * .5712)).toFixed(1)}" stroke="#fff" stroke-width="4.6" stroke-linecap="round"/>`).join('');
export const ICON = {
  finder: S(['#5fc0fb', '#2f8df0'], '<path d="M35 6c-5 9-7 19-7 28h7c0 9 1 17 3 24h11a15 15 0 0 0 15-15V21A15 15 0 0 0 49 6z" fill="#eaf5ff"/><path d="M18 22v6M46 22v6M16 42c9 8 23 8 32 0" stroke="#1c4f86" stroke-width="3.4" fill="none" stroke-linecap="round"/>'),
  safari: S(['#fff', '#e9edf2'], '<circle cx="32" cy="32" r="25" fill="#2f9bf3"/><circle cx="32" cy="32" r="21.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="1.2 4.4"/><path d="M47 17L35.5 35.5 28.500 28.500z" fill="#f2564d"/><path d="M17 47l11.500-18.500 7 7z" fill="#fff"/>'),
  claude: S(['#dd8a66', '#cf7350'], ray),
  notion: S(['#fff', '#f3f1ec'], '<path d="M15 15l28-2 7 5v31l-31 2-5-7z" fill="#fff" stroke="#4b433b" stroke-width="3" stroke-linejoin="round"/><path d="M26 41V25l12 15V24" fill="none" stroke="#4b433b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
  mail: S(['#54b6fb', '#1f7df0'], '<rect x="11" y="18" width="42" height="29" rx="5" fill="#fff"/><path d="M13 21l19 15 19-15" fill="none" stroke="#4a9df2" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'),
  youtube: S(['#fff', '#f4f2ef'], '<rect x="9" y="17" width="46" height="31" rx="9" fill="#f3352b"/><path d="M27.500 25v15l13-7.500z" fill="#fff"/>'),
  music: S(['#fd7c93', '#f4476a'], '<path d="M25 44V20l21-4v24" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><ellipse cx="20" cy="44" rx="6.500" ry="5.200" fill="#fff"/><ellipse cx="41" cy="40" rx="6.500" ry="5.200" fill="#fff"/>')
};
export const ORDER = ['finder', 'safari', 'claude', 'notion', 'mail', 'youtube', 'music'];
const NAME = { finder: 'Finder', safari: 'Safari', claude: 'Claude', notion: 'Notion', mail: 'Mail', youtube: 'YouTube', music: 'Music' }, SIZE = { finder: [620, 400], safari: [900, 560], claude: [560, 540], notion: [820, 540], mail: [820, 500], youtube: [820, 540], music: [420, 540] };
const icon = k => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(ICON[k]); i.alt = ''; i.draggable = false; return i; };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, kept = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const out = u => { const a = link(u, ''); document.body.append(a); a.click(); a.remove(); };
export const sites = [
  { img: '/room/snack-loft.webp', name: 'The Snack Loft', url: 'https://the-snack-loft.netlify.app', text: 'A website for a snack café, with stickers you can grab and throw.' },
  { img: '/room/muay-gear.webp', name: 'Muay Gear TH', url: 'https://muay-gear-th.netlify.app', text: 'A shop for Muay Thai gear, with gloves you can turn in 3D.' },
  { img: '/room/gist.webp', name: 'Gist', url: 'https://www.rasyidbejay.com/projects/gist', text: 'An AI meeting notetaker that answers questions and cites the exact second.' },
  { img: '/room/rbnetwork.webp', name: 'rbnetwork.my', url: 'https://rbnetwork.my', text: 'A bilingual news and analysis site on SEO, AI search and web development.' }
];
const CONTACT = 'https://www.rasyidbejay.com/contact', host = u => u.replace(/^https:\/\/(www\.)?/, '');

export function makeMac(api) {
  const root = document.querySelector('#mac'), desk = root.querySelector('.desk'), dock = root.querySelector('.dock'), who = root.querySelector('.who'), wins = {}; let z = 1, open = false, front = null;
  const phone = () => root.clientWidth < 720;
  function focus(k) { front = k; who.textContent = k ? NAME[k] : 'Finder'; for (const n in wins) wins[n].w.classList.toggle('front', n === k); if (k) wins[k].w.style.zIndex = ++z; dock.querySelectorAll('button').forEach(b => { const w = wins[b.dataset.k]; b.classList.toggle('run', !!w); }); }
  const top = () => Object.keys(wins).filter(n => !wins[n].w.hidden).sort((a, b) => wins[b].w.style.zIndex - wins[a].w.style.zIndex)[0] || null;
  function shut(k) { wins[k]?.stop?.(); wins[k]?.w.remove(); delete wins[k]; focus(top()); }
  function start(k, arg) {
    if (wins[k]) { wins[k].w.hidden = false; focus(k); arg !== undefined && wins[k].go?.(arg); return wins[k]; }
    const w = el('section', 'win app-' + k), bar = el('div', 'bar1'), body = el('div', 'body'), n = Object.keys(wins).length; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', NAME[k]);
    const lights = el('div', 'lights'); lights.append(btn('r', '', () => shut(k), `Close ${NAME[k]}`), btn('y', '', () => { w.hidden = true; focus(top()); }, `Hide ${NAME[k]}`), btn('g', '', () => w.classList.toggle('full'), `Make ${NAME[k]} bigger`)); bar.append(lights, el('div', 'tools1', '')); w.append(bar, body);
    const W = desk.clientWidth, H = desk.clientHeight, [a, b] = SIZE[k], ww = Math.min(a, W - 40), hh = Math.min(b, H - 24); Object.assign(w.style, { width: ww + 'px', height: hh + 'px', left: Math.max(12, Math.min(W - ww - 12, (W - ww) / 2 + (n % 4 - 1) * 44)) + 'px', top: Math.max(8, Math.min(H - hh - 8, (H - hh) / 2 + (n % 4 - 1) * 26)) + 'px' });
    desk.append(w); wins[k] = { w }; w.addEventListener('pointerdown', () => front !== k && focus(k)); drag(w, bar); Object.assign(wins[k], APPS[k](body, bar.lastChild, arg) || {}); focus(k); return wins[k];
  }
  function drag(w, bar) {
    let d = null; bar.addEventListener('pointerdown', e => { if (phone() || w.classList.contains('full') || e.target.closest('button,input,a')) return; d = [e.clientX - w.offsetLeft, e.clientY - w.offsetTop]; bar.setPointerCapture(e.pointerId); });
    bar.addEventListener('pointermove', e => { if (!d) return; w.style.left = Math.max(80 - w.offsetWidth, Math.min(desk.clientWidth - 80, e.clientX - d[0])) + 'px'; w.style.top = Math.max(0, Math.min(desk.clientHeight - 44, e.clientY - d[1])) + 'px'; }); ['pointerup', 'pointercancel'].forEach(n => bar.addEventListener(n, () => { d = null; })); bar.addEventListener('dblclick', e => { if (!e.target.closest('button,input,a')) w.classList.toggle('full'); });
  }

  const APPS = {
    finder(b, t) { t.append(el('b', '', 'Projects')); const g = el('div', 'files'); sites.forEach(s => { const f = btn('file', '', () => start('safari', s)), i = new Image(); i.src = s.img; i.alt = ''; f.append(i, el('span', '', s.name)); g.append(f); }); b.append(g); },
    safari(b, t, arg) {
      const back = btn('ic', '‹', () => go(hist[--at] ?? null, 1), 'Back'), fwd = btn('ic', '›', () => go(hist[++at] ?? null, 1), 'Forward'), f = el('form', 'addr'), q = el('input'); q.placeholder = 'Search or enter website name'; q.setAttribute('aria-label', 'Search or enter website name'); q.enterKeyHint = 'go'; f.append(q); t.append(back, fwd, f); let hist = [null], at = 0;
      f.onsubmit = e => { e.preventDefault(); const v = q.value.trim(); if (!v) return; const s = sites.find(s => host(s.url) === host(v.replace(/^(https?:\/\/)?/, 'https://')) || s.name.toLowerCase() === v.toLowerCase()); s ? go(s) : out(/^[^\s]+\.[a-z]{2,}([/?#].*)?$/i.test(v.replace(/^https?:\/\//, '')) ? 'https://' + v.replace(/^https?:\/\//, '') : 'https://www.google.com/search?q=' + encodeURIComponent(v)); };
      function go(s, moved) {
        if (!moved) { hist = hist.slice(0, at + 1); hist.push(s); at = hist.length - 1; } back.disabled = at <= 0; fwd.disabled = at >= hist.length - 1; b.replaceChildren(); b.scrollTop = 0; q.value = s ? host(s.url) : '';
        if (s) { const p = el('div', 'page'), h = el('div', 'visit'), i = new Image(), x = el('div'); i.src = s.img; i.alt = `${s.name} website`; x.append(el('b', '', s.name), el('span', '', s.text)); h.append(x, link(s.url, 'Open the real site', 'mbtn')); const a = link(s.url, '', 'shot'); a.append(i); p.append(h, a); b.append(p); return; }
        const p = el('div', 'startpage'); p.append(el('h2', '', 'Favourites')); const g = el('div', 'favs'); sites.forEach(s => { const c = btn('fav', '', () => go(s)), i = new Image(); i.src = s.img; i.alt = ''; c.append(i, el('span', '', s.name)); g.append(c); }); p.append(g, el('h2', '', 'Around the web')); const l = el('div', 'links'); [['rasyidbejay.com', 'https://www.rasyidbejay.com'], ['GitHub', 'https://github.com/rasyidbejay'], ['LinkedIn', 'https://linkedin.com/in/rasyidbejay'], ['Instagram', 'https://instagram.com/rasyidbejay']].forEach(([n, u]) => l.append(link(u, n))); p.append(l); b.append(p);
      }
      go(arg ?? null, !arg); return { go };
    },
    notion(b, t) {
      const seed = [
        { n: 'Welcome', b: [['p', 'This page is yours to play with. Click any line and type.'], ['todo', 'Light a candle', 0], ['todo', 'Play a song', 0], ['todo', 'Make a coffee', 0], ['todo', 'Open a project in Safari', 0]] },
        { n: 'Services', b: [['h', 'SEO + GEO'], ['p', 'Get found on Google, and quoted by AI assistants.'], ['h', 'WordPress'], ['p', 'A site your team can edit without calling a developer.'], ['h', 'Shopify'], ['p', 'A shop that is quick to browse and simple to buy from.'], ['h', 'Custom Build'], ['p', 'Websites and web apps written from scratch.'], ['h', 'Immersive'], ['p', 'Websites people play with, not just scroll past.']] },
        { n: 'Harry Potter', b: ['Philosopher’s Stone', 'Chamber of Secrets', 'Prisoner of Azkaban', 'Goblet of Fire', 'Order of the Phoenix', 'Half-Blood Prince', 'Deathly Hallows'].map(x => ['todo', x, 0]) },
        { n: 'My project idea', b: [['p', '']] }]; let pages = kept('mac-notes', seed), cur = 0; if (!Array.isArray(pages) || !pages.length) pages = seed;
      const side = el('nav', 'side'), main = el('div', 'note'), save = () => keep('mac-notes', pages); side.setAttribute('aria-label', 'Pages'); b.append(side, main); t.append(el('b', '', 'Notes'));
      function nav() { side.replaceChildren(...pages.map((p, i) => { const x = btn(i === cur ? 'on' : '', p.n || 'Untitled', () => { cur = i; nav(); page(); }); return x; }), btn('add', '+ New page', () => { pages.push({ n: '', b: [['p', '']] }); cur = pages.length - 1; save(); nav(); page(); main.querySelector('h1').focus(); })); }
      const edit = (e, v, ph, set) => { e.textContent = v; e.contentEditable = 'plaintext-only'; if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true'; e.dataset.ph = ph; e.spellcheck = false; e.setAttribute('role', 'textbox'); e.setAttribute('aria-label', ph); e.oninput = () => { if (!e.textContent) e.textContent = ''; set(e.textContent); save(); }; return e; };
      function page(at = -1) {
        const p = pages[cur], h = edit(el('h1'), p.n, 'Untitled', v => { p.n = v; nav(); }); h.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); p.b.unshift(['p', '']); save(); page(0); } };
        main.replaceChildren(h, ...p.b.map((q, i) => {
          const r = el('div', 'blk ' + q[0] + (q[2] ? ' done' : '')), x = edit(el('div', 'tx'), q[1], q[0] === 'todo' ? 'To do' : 'Write something', v => { q[1] = v; });
          if (q[0] === 'todo') { const c = el('input'); c.type = 'checkbox'; c.checked = !!q[2]; c.setAttribute('aria-label', 'Done: ' + q[1]); c.onchange = () => { q[2] = +c.checked; r.classList.toggle('done', c.checked); save(); }; r.append(c); } r.append(x);
          x.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); p.b.splice(i + 1, 0, [q[0] === 'h' ? 'p' : q[0], '', 0]); save(); page(i + 1); } else if (e.key === 'Backspace' && !x.textContent && p.b.length > 1) { e.preventDefault(); p.b.splice(i, 1); save(); page(Math.max(0, i - 1)); } }; return r;
        }), (() => { const r = el('div', 'kinds'); [['p', '+ Text'], ['todo', '+ To do'], ['h', '+ Heading']].forEach(([k, n]) => r.append(btn('', n, () => { p.b.push([k, '', 0]); save(); page(p.b.length - 1); }))); return r; })(), el('p', 'hint1', 'Saved only in your browser. Nobody else can read it.'));
        if (at >= 0) { const x = main.querySelectorAll('.tx')[at]; x?.focus(); if (x?.textContent) { const s = getSelection(); s.selectAllChildren(x); s.collapseToEnd(); } }
      }
      nav(); page();
    },
    mail(b, t) {
      const side = el('nav', 'side mails'), main = el('div', 'letter'); side.setAttribute('aria-label', 'Inbox'); b.append(side, main); t.append(el('b', '', 'Inbox'), btn('mbtn sm', 'New message', () => write()));
      const M = [['Welcome in', 'Thanks for stopping by. Look around, sit down, put a song on.\n\nWhen you are ready to talk about a project, press New message.'], ['What I can help with', 'SEO + GEO, WordPress, Shopify, custom builds and immersive websites.\n\nOpen to freelance projects, collaborations and full-time work.']];
      function read(i) { side.replaceChildren(...M.map(([s, x], k) => { const r = btn('mrow' + (k === i ? ' on' : ''), '', () => read(k)); r.append(el('b', '', 'Rashid Abdullah'), el('span', '', s), el('small', '', x.split('\n')[0])); return r; })); if (i < 0) return; main.replaceChildren(el('h1', '', M[i][0]), el('p', 'from', 'From Rashid Abdullah'), el('p', 'mtext', M[i][1]), btn('mbtn', 'Reply', () => write('Re: ' + M[i][0]))); }
      function write(sub = '') {
        read(-1); const f = el('form', 'compose'), d = kept('mac-draft', {}), fld = (n, tag, v, ph) => { const l = el('label'), i = el(tag); l.append(el('span', '', n), i); i.value = v; i.placeholder = ph; i.oninput = () => keep('mac-draft', { s: s.value, m: m.value }); f.append(l); return i; }; f.append(el('p', 'to', 'To: Rashid Abdullah')); const s = fld('Subject', 'input', sub || d.s || '', 'New website'), m = fld('Message', 'textarea', d.m || '', 'Hi Rashid, I need help with…'), go = el('button', 'mbtn', 'Send'); go.type = 'submit'; const note = el('p', 'hint1', 'Send copies your message and opens the contact page, where you paste it and add your details.'); f.append(go, note);
        f.onsubmit = async e => { e.preventDefault(); if (!m.value.trim()) { m.focus(); note.textContent = 'Write a message first.'; return; } const x = (s.value.trim() ? s.value.trim() + '\n\n' : '') + m.value.trim(); let ok = true; try { await navigator.clipboard.writeText(x); } catch (e) { m.focus(); m.select(); try { ok = document.execCommand('copy'); } catch (e) { ok = false; } } note.replaceChildren(ok ? 'Copied. Now paste it on the ' : 'Copy your message, then paste it on the ', link(CONTACT, 'contact page'), '.'); if (ok) out(CONTACT); }; main.replaceChildren(f); m.focus({ preventScroll: true });
      }
      read(0); return { go: write };
    },
    youtube(b, t, arg) {
      const f = el('form', 'addr'), q = el('input'); q.placeholder = 'Search YouTube'; q.setAttribute('aria-label', 'Search YouTube'); q.enterKeyHint = 'search'; f.append(q); t.append(f); f.onsubmit = e => { e.preventDefault(); if (q.value.trim()) out('https://www.youtube.com/results?search_query=' + encodeURIComponent(q.value.trim())); };
      const w = el('div', 'watch'), g = el('div', 'vids'), rows = []; w.hidden = true; const go = s => { watch(s, w); b.scrollTop = 0; };
      real.forEach(s => { const c = btn('vid', '', () => go(s)), p = el('i'); p.style.background = s.tint; p.append(el('em', '', s.name)); c.append(p, el('b', '', s.name), el('span', '', s.by)); g.append(c); rows.push([c, s]); });
      const off = onChange(() => rows.forEach(([c, s]) => { c.classList.toggle('on', current() === s); c.setAttribute('aria-pressed', current() === s); }));
      b.append(w, el('h2', '', 'Lana Del Rey and Ghostly Kisses'), g, el('p', 'hint1', 'Songs keep playing on this Mac when you go back to the room. Close this window to hear the lofi again.')); if (arg) go(arg); return { go, stop() { off(); stop(); } };
    },
    music(b, t) { t.append(el('b', '', 'Music')); const l = list(s => start('youtube', s)); b.append(l); return { stop: l.off }; },
    claude(b, t) {
      t.append(el('b', '', 'Claude')); const log = el('div', 'chat'), f = el('form', 'ask'), q = el('input'), go = el('button', 'mbtn', 'Ask'); go.type = 'submit'; q.placeholder = 'Ask about Rashid'; q.setAttribute('aria-label', 'Ask about Rashid'); f.append(q, go); const chips = el('div', 'chips'), mode = el('p', 'hint1', ''); b.append(log, chips, f, mode); log.setAttribute('aria-live', 'polite');
      const say = (r, x) => { const m = el('div', 'msg ' + r, x); log.append(m); log.scrollTop = 1e6; return m; }, hist = []; let ai = null, busy = null; say('a', 'Hi. Ask me about Rashid’s work, services or how to get in touch.');
      const ready = [[/seo|geo|google|rank|search/i, 'Rashid does SEO and GEO: site audits, page titles and structure, structured data, and pages that answer real questions, so a site is found on Google and quoted by AI assistants.'], [/shop|store/i, 'Yes. Rashid sets up and changes Shopify themes, with custom sections and product pages made for phones first. Muay Gear TH in Safari is a shop design to try.'], [/wordpress|elementor|cms/i, 'Yes. Rashid builds WordPress sites your team can edit without a developer.'], [/price|cost|rate|budget|how much/i, 'I do not have prices here. Send Rashid a message from Mail and ask.'], [/contact|hire|email|reach|talk|touch|available/i, 'Rashid is open to freelance projects, collaborations and full-time work. Open Mail on this Mac, or the phone on the desk.'], [/project|work|made|portfolio/i, 'Four to open in Safari: The Snack Loft, Muay Gear TH, Gist and rbnetwork.my.'], [/service|help|offer|build|can .* do/i, 'SEO + GEO, WordPress, Shopify, custom builds and immersive websites.'], [/who|about|rashid|like|hobb/i, 'Rashid Abdullah is a web developer in Kuala Lumpur who reads a lot, runs on coffee, and likes Apple products, Harry Potter, plants and flowers.']];
      const FACTS = `You are Claude, in a small chat window on the portfolio website of Rashid Abdullah (use "they"). Visitors ask about Rashid. Facts you may use, and nothing else: web developer in Kuala Lumpur. Services: SEO + GEO (audits, structured data, pages AI assistants quote), WordPress, Shopify, Custom Build (React, Next.js, Vue, Astro), Immersive 3D websites. Projects: ${sites.map(s => `${s.name}: ${s.text}`).join(' ')} Likes reading, coffee, Apple products, Harry Potter, plants and flowers. Open to freelance projects, collaborations and full-time work. Contact: the Mail app on this desktop or ${CONTACT}. If you do not know (prices, dates, clients, results), say so and point to Mail. Reply in British English, plain words, at most three short sentences, no markdown, no em dashes.`;
      const label = () => { mode.textContent = ai ? 'Live answers from Claude. They can be wrong, so check what matters.' : 'Ready-made answers, written for this site.'; }; label();
      (async () => { try { ai = await window.claude?.use?.('sample') || null; } catch (e) {} label(); })();
      async function ask(x) {
        if (!x || busy) return; say('u', x); chips.hidden = true; hist.push({ role: 'user', content: x }); const m = say('a', '…'), plain = () => (ready.find(r => r[0].test(x)) || [0, 'I do not know that one. Send Rashid a message from Mail.'])[1]; let a;
        if (ai) { busy = new AbortController(); go.disabled = true; try { const last = hist.slice(-8), i = last.findIndex(h => h.role === 'user'); const r = await ai([{ role: 'user', content: FACTS }, { role: 'assistant', content: 'Understood.' }, ...last.slice(i)], { signal: busy.signal, cache: false, onText: ({ text }) => { m.textContent = text; log.scrollTop = 1e6; } }); a = r.text; } catch (e) { if (e?.code === 'not_granted') { ai = null; label(); } a = e?.text || plain(); } busy = null; go.disabled = false; } else a = plain();
        m.textContent = a; hist.push({ role: 'assistant', content: a }); log.scrollTop = 1e6;
      }
      f.onsubmit = e => { e.preventDefault(); const v = q.value.trim(); if (busy) return; q.value = ''; ask(v); }; ['What can Rashid build?', 'Show me the projects', 'How do I get in touch?'].forEach(c => chips.append(btn('', c, () => ask(c)))); return { stop: () => busy?.abort() };
    }
  };

  ORDER.forEach(k => { const b = btn('', '', () => start(k), NAME[k]); b.dataset.k = k; b.append(icon(k), el('span', 'tip', NAME[k])); dock.append(b); });
  const tick = () => { root.querySelector('.clock').textContent = new Date().toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }; let timer;
  const close = () => { if (!open) return; open = false; root.classList.remove('in'); clearInterval(timer); setTimeout(() => { if (!open) park(); }, 320); api.closed(); };
  // a song that is still playing stays on the Mac's own screen in the room (main.js lines it up)
  const park = () => { if (video()) { wins.youtube.w.hidden = false; root.classList.add('parked'); } else { root.classList.remove('parked'); root.hidden = true; } }; onChange(() => { if (!open && !root.hidden && !video()) park(); });
  root.querySelector('.leave').onclick = close; root.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
  return { get open() { return open; }, close, start, wins, show(k, arg) { if (!open) { open = true; root.classList.remove('parked'); const v = video(); if (v) { v.style.transform = ''; v.style.opacity = ''; } root.hidden = false; root.offsetWidth; root.classList.add('in'); tick(); timer = setInterval(tick, 10000); root.querySelector('.leave').focus({ preventScroll: true }); } if (k) start(k, arg); else if (!Object.keys(wins).length) start('safari'); } };
}
