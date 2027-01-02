import * as T from 'three';
import { GLTFLoader } from './GLTFLoader.js';
import { U, lit, mirror, sunMap, dust, Lens, Live } from './look.js';
import { makeMac, ICON, ORDER, sites } from './mac.js';
import { onChange, song, playing, next, toggle, hush, lofi, video, current } from './music.js';
const $ = s => document.querySelector(s), app = $('#stage'), V = (x, y, z) => new T.Vector3(x, z, -y); // the model uses z as up
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, ease = (dt, k) => 1 - Math.exp(-dt * k);

// ---------- words ----------
const info = {
  work: ['On the Mac', 'Work', 'Sit down and use it. Every project opens in Safari, and the other apps work too.', 'work'],
  about: ['On the long bench', 'About', 'Web developer in Kuala Lumpur. Reads a lot, runs on coffee, and likes Apple products, plants and flowers.', ['Books', 'Coffee', 'Apple', 'Harry Potter', 'Plants', 'Flowers']],
  services: ['In the low chest', 'Services', 'One folder for each thing I do.', ['SEO + GEO', 'WordPress', 'Shopify', 'Custom Build', 'Immersive']],
  contact: ['On the phone', 'Contact', 'Pick it up to send a message. Open to freelance projects, collaborations and full-time work.', null],
  potter: ['On the long bench', 'Harry Potter', 'The whole series, in order.', ['Philosopher’s Stone', 'Chamber of Secrets', 'Prisoner of Azkaban', 'Goblet of Fire', 'Order of the Phoenix', 'Half-Blood Prince', 'Deathly Hallows']]
};
const work = sites.map(x => [x.img, x.name]);

// ---------- renderer ----------
let gl; try { gl = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('#say p').textContent = 'This browser cannot show 3D. Try another one.'; throw e; }
let dpr = Math.min(devicePixelRatio, small ? 1.5 : 1.6); gl.info.autoReset = false;
const cv = gl.domElement; app.prepend(cv);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .05, 120), lens = new Lens(gl, small ? { msaa: 2, steps: 9 } : { msaa: 4, steps: 20 }), reflect = mirror(small ? 512 : 1024);

// ---------- loading, with real progress ----------
const got = {}, wait = $('#wait'), bar = () => __draw.set(Math.min(1, Object.values(got).reduce((a, b) => a + b, 0) / SIZE)); // the drawing itself is in index.html, so it starts before this file arrives
let shown = false;
function open() {
  if (!classic()) lofi(); // most browsers wait for the first tap, see `first`
  __draw.finish().then(() => { shown = true; wait.classList.add('open'); setTimeout(() => { wait.remove(); if (phone) $('#joy').classList.add('nudge'); else guide(true); }, calm ? 400 : 1900); });
}
const SIZE = +document.body.dataset.bytes || 2e7;
let stop = new AbortController(); const classic = () => document.documentElement.dataset.mode === 'classic';
async function bytes(u) { const r = await fetch(u, { signal: stop.signal }); if (!r.ok) throw new Error(u); const rd = r.body.getReader(), p = []; for (;;) { const { done, value } = await rd.read(); if (done) break; p.push(value); got[u] = (got[u] || 0) + value.length; bar(); } return new Blob(p); }
const pic = async u => createImageBitmap(await bytes(u), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
function tex(img, o = {}) { const t = new T.Texture(img); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; Object.assign(t, o); t.needsUpdate = true; return t; }

const SUN = new T.Vector3(.44, -.60, .56).normalize(), mode = { pick: 'auto', day: 1, lamp: 0, h: 12 }; let hot = [], stuff = {}, ready = false;
// time of day, in Kuala Lumpur-like daylight hours, from the visitor's own clock
const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
function aim() { const h = mode.pick === 'day' ? 11 : mode.pick === 'night' ? 21.5 : hourNow(); const d = sm(6.8, 8.2, h) * (1 - sm(18.3, 19.6, h)); return { d, gold: Math.max(sm(16.2, 18.8, h), 1 - sm(7.4, 9.5, h)) * (d > 0 ? 1 : 0), lamp: 1 - sm(.1, .7, d) }; }

// ---------- outside ----------
function city(day, night) {
  const g = new T.PlaneGeometry(1, 1, 100, 24), lon = [-215, 85], lat = [-24, 40], p = g.attributes.position, uv = g.attributes.uv, r = Math.PI / 180;
  for (let i = 0; i < p.count; i++) { const a = mix(...lon, uv.getX(i)) * r, b = (uv.getY(i) < .001 ? -80 : mix(...lat, uv.getY(i))) * r; p.setXYZ(i, Math.sin(a) * Math.cos(b) * 60, Math.sin(b) * 60 + 1.3, -Math.cos(a) * Math.cos(b) * 60); uv.setY(i, 1 - uv.getY(i)); let u = (mix(...lon, uv.getX(i)) + 120) / 190; if (u < 0) u = -u; if (u > 1) u = 2 - u; uv.setX(i, u); }
  const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { a: { value: day }, b: { value: night }, uDay: U.uDay, uNite: { value: 0 }, uTime: U.uTime, gold: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 u; uniform sampler2D a, b; uniform vec3 uDay; uniform float uNite, uTime, gold; void main() { vec3 d = pow(texture2D(a, u).rgb, vec3(2.2)), n = pow(texture2D(b, u).rgb, vec3(2.2)); d = mix(d, d * mix(vec3(1.5, .75, .42), vec3(.75, .62, .85), smoothstep(.62, .1, u.y)), gold * .8); float tw = 1. + .22 * smoothstep(.12, .5, n.r) * sin(uTime * 1.7 + fract(sin(dot(floor(u * vec2(260., 90.)), vec2(12.99, 78.23))) * 437.5) * 40.); gl_FragColor = vec4(mix(vec3(dot(d, vec3(.33))), d, 1.45) * vec3(.9, .99, 1.1) * uDay * 1.9 + n * uNite * .55 * tw, 1.); }' });
  const o = new T.Mesh(g, m); o.frustumCulled = false; stuff.city = m; return o;
}

// ---------- reflections of the room itself ----------
const pm = new T.PMREMGenerator(gl); let envA, envB, envT, envK = '';
function envPix(img) { const c = new OffscreenCanvas(256, 128), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 256, 128); const d = g.getImageData(0, 0, 256, 128).data, f = new Float32Array(256 * 128 * 3); for (let i = 0; i < 256 * 128; i++) for (let k = 0; k < 3; k++) { const v = d[i * 4 + k] / 255; f[i * 3 + k] = v * v * v * 24; } return f; }
function env() {
  const L0 = (U.uLA.value.x * 1.4 + U.uLA.value.y * .6 + U.uLA.value.z + U.uLB.value.x * .8 + U.uLB.value.y * .6 + U.uLB.value.z * .6) / 5, sh = 1 - U.uShut.value * .8, k = [U.uDay.value.x * sh * 20, U.uDay.value.z * sh * 20, L0 * 20].map(Math.round).join(); if (k === envK) return; envK = k;
  const w = 256, h = 128; envT ||= Object.assign(new T.DataTexture(new Float32Array(w * h * 4), w, h, T.RGBAFormat, T.FloatType), { mapping: T.EquirectangularReflectionMapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const o = envT.image.data, D = U.uDay.value.toArray().map(v => v * sh), L = L0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 3, j = (y * w + x) * 4; for (let c = 0; c < 3; c++) o[j + c] = envA[i + c] * D[c] + envB[i + c] * L; o[j + 3] = 1; }
  envT.needsUpdate = true; const old = scene.environment, rt = pm.fromEquirectangular(envT); scene.environment = rt.texture; stuff.envRT?.dispose(); stuff.envRT = rt;
}

// ---------- live screens ----------
const shots = [], icons = ORDER.map(k => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(ICON[k].replace('<svg ', '<svg width="128" height="128" ')); return i; });
function hills(g, w, h) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f4eadb'); gr.addColorStop(1, '#ecd9c0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#e9c39b'; g.beginPath(); g.arc(w * .76, h * .3, h * .13, 0, 7); g.fill(); [['#dccfb6', .56, .07, 1.1, .4], ['#c6c8ab', .68, .08, 1.5, 2.1], ['#aeb799', .8, .06, 1.2, 4]].forEach(([c, y, a, f, q]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 10) g.lineTo(x, h * (y + a * Math.sin(x / w * 6.283 * f + q))); g.lineTo(w, h); g.fill(); }); }
function macDraw(g, n) {
  const w = 1280, h = 720, F = '-apple-system, sans-serif', d = new Date(), q = current(); if (q) { g.fillStyle = q.tint; g.fillRect(0, 0, w, h); g.fillStyle = '#3b332b'; g.textAlign = 'center'; g.font = `600 84px ${F}`; g.fillText(q.name, w / 2, h / 2, w - 120); g.font = `400 42px ${F}`; g.fillText(q.by, w / 2, h / 2 + 70); g.textAlign = 'left'; return; } hills(g, w, h);
  g.fillStyle = 'rgba(255,251,244,.72)'; g.fillRect(0, 0, w, 30); g.fillStyle = '#3b332b'; g.font = `600 16px ${F}`; g.fillText('Safari', 22, 21); g.textAlign = 'right'; g.fillText(d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), w - 22, 21); g.textAlign = 'left';
  const x = 190, y = 56, W = w - 380, H = h - 160; g.shadowColor = 'rgba(90,66,40,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 16; g.fillStyle = '#f6efe3'; g.beginPath(); g.roundRect(x, y, W, H, 12); g.fill(); g.shadowColor = 'transparent';
  ['#f2766b', '#f0bd57', '#7cc27a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x + 20 + i * 20, y + 18, 6, 0, 7); g.fill(); }); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(w / 2 - 190, y + 6, 380, 25, 7); g.fill(); g.fillStyle = '#5d4e3d'; g.font = `500 15px ${F}`; g.textAlign = 'center'; g.fillText(work[n % 4][1], w / 2, y + 24); g.textAlign = 'left';
  const im = shots[n % 4], a = W / (H - 37), b = im.width / im.height, sw = b > a ? im.height * a : im.width, sh = b > a ? im.height : im.width / a; g.save(); g.beginPath(); g.roundRect(x, y + 37, W, H - 37, [0, 0, 12, 12]); g.clip(); g.drawImage(im, (im.width - sw) / 2, 0, sw, sh, x, y + 37, W, H - 37); g.restore();
  const D = 62, L = ORDER.length * D + 16; g.fillStyle = 'rgba(255,251,244,.66)'; g.beginPath(); g.roundRect((w - L) / 2, h - 80, L, 68, 19); g.fill(); icons.forEach((m, i) => m.complete && m.naturalWidth && g.drawImage(m, (w - L) / 2 + 11 + i * D, h - 73, 54, 54));
}
function phoneDraw(g) { const w = 400, h = 852; hills(g, w, h); g.fillStyle = '#4a3c2e'; g.textAlign = 'center'; g.font = '300 104px -apple-system, sans-serif'; g.fillText(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), w / 2, 190); g.fillStyle = 'rgba(255,253,249,.92)'; g.beginPath(); g.roundRect(24, 560, w - 48, 110, 26); g.fill(); g.fillStyle = '#4a3c2e'; g.textAlign = 'left'; g.font = '600 27px -apple-system, sans-serif'; g.fillText('Message Rashid', 52, 606); g.font = '400 24px -apple-system, sans-serif'; g.fillText('Say hello, start a project', 52, 642); }
function screen(mesh, w, h, draw, k) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; draw(g, 0); mesh.material = new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k, roughness: .16, envMapIntensity: .5 }); return n => { draw(g, n); t.needsUpdate = true; }; }


// ---------- lamps, curtains and music: what visitors can switch ----------
const lamps = Object.fromEntries(['floor', 'shelf', 'picture', 'fairy'].map(k => [k, { on: null, v: 0 }])), cosy = () => mode.lamp, isOn = k => lamps[k].on ?? cosy(k) > .5, flip = k => { lamps[k].on = !isOn(k); };
const wicks = ['Hinoki', 'Sandalwood', 'White tea'].map(n => ({ n: n + ' candle', on: null, v: 0, mats: [] })), litC = c => c.on ?? isOn('fairy'), allC = v => { lamps.fairy.on = v; wicks.forEach(c => { c.on = null; }); };
let shut = 0, shutTo = 0, sunAt = -1, drawSun = () => {};
let wanted = true, macNow = -1; onChange(() => { $('#music').classList.toggle('on', playing()); $('#play').setAttribute('aria-label', playing() ? 'Pause music' : 'Play music'); $('#song').textContent = song().name; macNow = -1; });
const mac = makeMac({ closed() { roam.sit || go(1); cv.focus?.(); } });
$('#list').onclick = () => useMac('youtube');
const first = e => { if (!ready || classic() || e.target?.closest?.('.toclassic')) return; if (e.target?.closest?.('#music') || e.key === ' ') wanted = false; if (wanted && !playing()) lofi(); ['pointerup', 'keydown'].forEach(k => removeEventListener(k, first, true)); }; ['pointerup', 'keydown'].forEach(k => addEventListener(k, first, true)); // browsers only allow sound after the first tap or key
$('#play').onclick = toggle; $('#next').onclick = next;

// ---------- load the room ----------
let liveMug, liveBar, steam = [], toys = [], fx = {};
async function load() {
  const names = ['shell', 'big', 'small'], kinds = ['day', 'dayshut', 'A', 'B'], json = async u => JSON.parse(await (await bytes(u)).text());
  const [glb, probes, ea, eb, ca, cb, ...rest] = await Promise.all([bytes('/room/room.glb').then(b => b.arrayBuffer()), json('/room/probes.json'), pic('/room/env_day.webp'), pic('/room/env_lamps.webp'), pic('/room/city_day.webp'), pic('/room/city_night.webp'), ...names.flatMap(n => kinds.map(k => pic(`/room/lm_${k}_${n}.webp`))), ...work.map(w => pic(w[0]))]), sh = rest.slice(12);
  const grey = { format: T.RedFormat, generateMipmaps: false, minFilter: T.LinearFilter, anisotropy: 1 }, maps = Object.fromEntries(names.map((n, i) => [n, { day: tex(rest[i * 4]), shut: tex(rest[i * 4 + 1]), A: tex(rest[i * 4 + 2], grey), B: tex(rest[i * 4 + 3], grey) }])); shots.push(...sh); envA = envPix(ea); envB = envPix(eb);
  const gltf = () => new GLTFLoader().register(p => { p.textureLoader = new T.TextureLoader(); return { name: 'img' }; }), g = await gltf().parseAsync(glb, ''), cache = new Map(), P = {}; liveMug = new Live(probes); liveBar = new Live(probes);
  scene.add(g.scene, stuff.cityMesh = city(tex(ca, { anisotropy: 8 }), tex(cb, { anisotropy: 8 }))); g.scene.updateMatrixWorld(true); const warm = [], glow = (top, n) => /floor/.test(top) ? ['floor', 14] : /led/.test(top) ? ['shelf', 5] : /picture/.test(top) ? ['picture', 6] : ['c' + top.match(/\d+/)[0], 9];
  g.scene.traverse(o => {
    P[o.name] ||= o; if (!o.isMesh) return; const top = (() => { let q = o; while (q && !q.userData.atlas && q.parent && q.parent !== g.scene) q = q.parent; return q; })(), at = o.userData.atlas || top.userData.atlas, n = o.material.name;
    if (!at) { if (/bulb|led|strip|fairy|flame/.test(top.name)) { const [k, v] = glow(top.name); o.material = new T.MeshBasicMaterial({ color: 0 }); if (/^c\d/.test(k)) wicks[k.slice(1) - 1].mats.push([o.material, top]); else warm.push([o.material, k, v]); } else if (!/screen/.test(top.name)) { o.material.transparent = false; (stuff.raw ||= new Map()).set(o.name, o.material); o.material = liveMug.mat(o.material); } return; }
    const kind = /leaves|base|wings/.test(n) && top.name === 'plant' || /^(leaf|petal)/.test(n) ? 'leaf' : n === 'floor' ? 'floor' : '', own = /^(lantern|lamp_head|table_shade)$/.test(top.name) ? top.name : '', key = n + at + own; if (!cache.has(key)) {
      const s = own ? o.material.clone() : o.material; s.transmission = 0; if (/^alu/.test(n)) { s.normalScale.set(.1, .1); s.roughnessMap = null; s.roughness = .34; } s.thickness = 0; if (s.map) s.map.anisotropy = 8; if (s.normalMap) s.normalMap.anisotropy = 4; s.transparent = false; if (/^petal/.test(n)) s.color.multiplyScalar(1.7);
      if (/curtain|shade|leaf|petal/.test(n)) s.side = T.DoubleSide; else if (at === 'shell') s.side = T.FrontSide; cache.set(key, lit(s, maps[at], kind)); if (own) (stuff.shades ||= []).push([cache.get(key), own, s.color.clone()]);
    } o.material = cache.get(key);
  });
  stuff.warm = warm; stuff.P = P; const M = n => { let r; P[n].traverse(o => { if (o.isMesh) r ||= o; }); return r; }, all = (re, f) => g.scene.traverse(o => o.isMesh && re.test(o.name + '|' + o.parent.name) && f(o));
  stuff.mac = screen(M('screen'), 1280, 720, macDraw, 1); stuff.phone = screen(M('phone_screen'), 400, 852, phoneDraw, .9); stuff.macMat = M('screen').material; stuff.phMat = M('phone_screen').material;
  // a second mug waits under the coffee machine
  const mug2 = stuff.mug2 = P.mug_his.clone(true); mug2.traverse(o => { if (o.isMesh) { const m = o.material; o.material = liveBar.mat(stuff.raw.get(o.name) || m); } }); mug2.position.set(.38, .661, 2.692); mug2.rotation.y = .6; scene.add(mug2); stuff.chairY = 1.1; P.mug_his.position.set(.9, .301, -.55); P.mug_his.rotation.y = -.9;
  const liveSoil = stuff.soil = new Live(probes), soil = new T.Mesh(new T.CircleGeometry(.163, 40), liveSoil.mat(new T.MeshStandardMaterial({ color: 0xcdbb9f, roughness: .95, name: 'soil' }))); soil.rotation.x = -Math.PI / 2; soil.position.set(-2.2, .297, -2.14); scene.add(soil);
  // candle wax, lit from above by the room and from inside by its own flame
  stuff.wax = [.0372, .0352, .0402].map((r, i) => { const live = new Live(probes), m = live.mat(new T.MeshStandardMaterial({ color: 0xf1e7d4, roughness: .5, emissive: 0xffa85c, emissiveIntensity: 0, name: 'wax' })), d = new T.Mesh(new T.CircleGeometry(r, 36), m), f = P['flame_' + (i + 1)].position; d.rotation.x = -Math.PI / 2; d.position.set(f.x, f.y - .0085, f.z); scene.add(d); return { live, m, p: d.position }; });
  stuff.dust = dust(small ? 500 : 1400); stuff.floor = M('floor'); stuff.curtains = []; all(/^curtain_\d/, o => o.morphTargetInfluences && stuff.curtains.push(o));
  // dark backing behind the joints, so the bright city never shows through a hairline gap
  const gm = new T.MeshBasicMaterial({ color: 0xa89880 }), G = (x, y, z, w, d, h) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), gm); m.position.copy(V(x, y, z)); scene.add(m); return m; };
  G(0, -.2, 2.86, 5.5, 5.9, .2); stuff.under = G(0, -.2, -.11, 5.5, 5.9, .2); [[-2.71, 2.71], [2.71, 2.71], [-2.71, -3.11], [2.71, -3.11]].forEach(([x, y]) => G(x, y, 1.37, .2, .2, 2.9));
  // steam and coffee stream
  const pad = document.createElement('canvas'); pad.width = pad.height = 64; const pg = pad.getContext('2d'), gr = pg.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); pg.fillStyle = gr; pg.fillRect(0, 0, 64, 64); const soft = new T.CanvasTexture(pad);
  fx.steam = Array.from({ length: 10 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: soft, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return m; });
  fx.pour = new T.Mesh(new T.CylinderGeometry(.0022, .0022, 1, 8), liveMug.mat(new T.MeshStandardMaterial({ color: 0x2a1408, roughness: .2, name: 'pour' }))); fx.pour.visible = false; scene.add(fx.pour);
  drawSun = sunMap(gl, scene, SUN, [stuff.cityMesh, ...fx.steam]); scene.add(stuff.dust);

  // ---------- everything you can use ----------
  const H = (id, names, at, stop) => hot.push({ id, objs: names.map(n => P[n]).filter(Boolean), at: V(...at), stop, text: () => id === 'work' ? 'Use the Mac' : `Open ${info[id][1]}`, use() { id === 'work' ? useMac() : visit(this); } });
  H('work', ['mac_body', 'mac_bezel', 'screen', 'mac_stem', 'keyboard', 'mouse'], [-2.3, .78, 1.4], 1); H('about', ['books', 'console'], [2.2, .7, .86], 2); H('services', ['cabinet_body', 'drawer_0', 'drawer_1', 'drawer_2'], [-.1, -2.5, .46], 3); H('contact', ['phone_body', 'phone_screen', 'phone_stand'], [-2.08, 1.39, .98], 4);
  const I = (id, names, text, use, o = {}) => { const objs = names.map(n => P[n]).filter(Boolean), b = new T.Box3(); objs.forEach(x => b.expandByObject(x)); hot.push({ id, objs, at: o.at || b.getCenter(new T.Vector3()), text, use, small: 1, ...o }); }, sw = (k, n) => [() => `${n}: turn ${isOn(k) ? 'off' : 'on'}`, () => flip(k)];
  I('floor', ['lantern', 'bulb_floor'], ...sw('floor', 'Paper lamp')); I('shelf', ['led', 'panel'], ...sw('shelf', 'Wall light'), { at: V(-2.52, 1.72, 1.16) }); I('picture', ['picture_bulb'], ...sw('picture', 'Bench light'), { at: V(2.15, -.75, .17) });
  wicks.forEach((c, i) => I('candle' + (i + 1), ['candle_' + (i + 1), 'flame_' + (i + 1)], () => `${c.n}: ${litC(c) ? 'blow out' : 'light'}`, () => { const on = !litC(c); c.on = on; }, { at: (b => b.getCenter(new T.Vector3()).setY(b.min.y - .02))(new T.Box3().setFromObject(P['candle_' + (i + 1)])) }));
  [[1, 2], [3, 4]].forEach(c => c.forEach(n => I('curtain' + n, ['curtain_' + n], () => shutTo ? 'Open the curtains' : 'Close the curtains', () => { shutTo = shutTo ? 0 : 1; })));
  I('record', ['record', 'tonearm', 'player_base'], () => playing() ? 'Record player: pause' : 'Record player: play', () => toggle()); I('speaker', ['speaker', 'speaker_top'], () => 'Songs: play them on the Mac', () => useMac('youtube'));
  I('espresso', ['espresso'], () => fx.brew > 0 ? 'Making coffee' : 'Make a coffee', () => { if (!(fx.brew > 0)) fx.brew = 5; }); const SIT = [() => 'Sit down here', (x, y, z, a, b = -.12) => () => sitAt(x, y, z, a, b)]; I('sofa', ['sofa'], SIT[0], SIT[1](.3, 1.9, 1.08, 3.05), { at: V(.95, 1.75, .5) }); I('chair', ['chair_top'], () => 'Sit at the desk', SIT[1](-1.45, .78, 1.17, 1.571, -.14)); I('floorc', ['floor_cushion'], SIT[0], SIT[1](-.52, .2, .86, -.75, -.04));
  I('potter', ['hp_books'], () => 'Harry Potter books', () => { fx.hp = fx.hp ? 0 : 1; fx.hp ? fill('potter') : ($('#card').hidden = true); });
  for (const [n, l] of Object.entries({ plant: 'Plant', plant_tree: 'Olive tree', plant_trail: 'Trailing plant', plant_files: 'Plant', plant_desk: 'Little plant', plant_deck: 'Little plant', plant_sill_1: 'Little plant', plant_sill_2: 'Little plant', plant_pampas: 'Pampas', flowers_table: 'Branch', flowers_bar: 'Tulips' })) { const o = P[n]; if (!o) continue; const b = new T.Box3().setFromObject(o), pv = b.getCenter(new T.Vector3()); pv.y = b.min.y; toys.push({ o, pv, p0: o.position.clone(), q0: o.quaternion.clone(), a: 0, ph: Math.random() * 6, soft: /trail/.test(n) ? .3 : 1 }); const y = toys.at(-1); if (/trail/.test(n)) y.pv.y = b.max.y - .2; I(n, [n], () => `Shake the ${l.toLowerCase()}`, () => { y.a = 1; }); }
  ['cushion_1', 'cushion_2', 'cushion_3', 'basket_throw'].forEach(n => { const o = P[n]; if (!o) return; const y = { o, puff: 0 }; toys.push(y); I(n, [n], () => 'Puff the cushion', () => { y.puff = 1; }); });
  $('#labels').replaceChildren(...hot.map(h => { const b = document.createElement('button'); if (h.small) { b.className = 'dot'; b.setAttribute('aria-label', h.text()); } else { b.innerHTML = '<i></i>'; b.append(h.sp = document.createElement('span')); h.sp.textContent = info[h.id][1]; } b.onclick = () => use(h); h.el = b; return b; }));
  const a = aim(); mode.day = a.d; mode.lamp = a.lamp; mode.gold = a.gold; for (const k in lamps) lamps[k].v = cosy(k); light(0); gl.compile(scene, cam); ready = true; window.__room = { mac, wicks, allC, useMac, N, LINKS, clear, bad, mode, lens, go, stuff, scene, cam, gl, lamps, sitAt, hot, fx, roam, get s() { return s; }, get focus() { return focus; }, snap(n) { ts = s = n; roam.on = false; pos.copy(path.getPoint(s / 4)); look.copy(at(B, s)); }, look(x, y, z, tx, ty, tz) { roam.on = true; roam.route = []; pos.set(x, y, z); roam.ry = roam.y = Math.atan2(x - tx, z - tz); roam.rx = roam.x = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); roam.h = y; }, set(m) { setMode(m); const a = aim(); mode.day = a.d; mode.lamp = a.lamp; mode.gold = a.gold; for (const k in lamps) lamps[k].v = cosy(k); }, drop(v = 1) { dpr = v; size(); }, shut(v) { shut = shutTo = v; } };
  size(); open();
}
function use(h) { if (!h) return; h.use(); h.el?.classList.add('hit'); setTimeout(() => h.el?.classList.remove('hit'), 350); }
function light(dt) {
  const g = mode.gold || 0, k = ease(dt, 7); U.uDay.value.set(mix(1, 1.15, g), mix(1, .74, g), mix(1, .46, g)).multiplyScalar(mode.day); const c = stuff.city.uniforms; c.gold.value = g; c.uNite.value = mode.lamp;
  for (const n in lamps) { const l = lamps[n]; l.v += ((l.on === null ? cosy(n) : +l.on) - l.v) * k; } const L = lamps, fl = calm ? 1 : .93 + .07 * Math.sin(t * 9.1) * Math.sin(t * 5.3); let cl = 0;
  wicks.forEach((c, i) => { c.v += (+litC(c) - c.v) * k; cl += c.v / 3; const f = calm ? 1 : 1 + .07 * Math.sin(t * 8.3 + i * 2.1) * Math.sin(t * 3.7 + i), q = Math.max(.001, c.v); c.mats.forEach(([m, o]) => { m.color.setRGB(1, .58, .23).multiplyScalar(11 * c.v); o.visible = c.v > .02; o.scale.set(q * (2 - f), q * f, q * (2 - f)); }); });
  U.uLA.value.set(L.floor.v, Math.max(L.floor.v, L.shelf.v, L.picture.v * .7), L.shelf.v); U.uLB.value.set(L.picture.v, cl * mix(1, fl, .2) * 1.3, mode.lamp); U.uLamp.value = L.floor.v;
  if (Math.abs(shutTo - shut) > .001) shut += clamp(shutTo - shut, -dt * .8, dt * .8); U.uShut.value = sm(0, 1, shut); stuff.curtains.forEach((o, i) => { o.morphTargetInfluences[0] = U.uShut.value + (calm ? 0 : Math.sin(t * .6 + i * 1.7) * .008 * (1 - U.uShut.value)); }); if (Math.abs(sunAt - U.uShut.value) > .015 || (sunAt !== U.uShut.value && shut === shutTo)) { sunAt = U.uShut.value; drawSun(); }
  lens.c.exposure.value = mix(2.25, .8, sm(0, 1, mode.day)) * (1 + U.uShut.value * mode.day * .55); lens.c.night.value = 1 - mode.day; stuff.warm.forEach(([m, k, v]) => m.color.setRGB(1, .8, .6).multiplyScalar(v * L[k].v + .1)); stuff.shades.forEach(([m, n, c]) => { m.color.copy(c).multiplyScalar(mix(1, .5, L.floor.v * (1 - mode.day))); }); app.dataset.sky = mode.day > .45 ? 'day' : 'night'; stuff.macMat.emissiveIntensity = mix(.55, 1.15, mode.day); stuff.phMat.emissiveIntensity = mix(.4, .9, mode.day); env();
}

// ---------- moving through the room ----------
const ST = ['home', 'work', 'about', 'services', 'contact'], A = [[1.95, -2.5, 1.32], [-.9, -.02, 1.3], [.35, -.7, 1.28], [.45, -.85, 1.28], [-1.35, 1.18, 1.12]].map(p => V(...p)), B = [[-.75, 1.3, .95], [-2.34, .72, 1.0], [2.35, .3, .62], [-.05, -2.9, .62], [-2.1, 1.38, .84]].map(p => V(...p));
const path = new T.CatmullRomCurve3(A, false, 'centripetal'); let s = 0, ts = 0, idle = 9, yaw = 0, pit = 0, tyaw = 0, tpit = 0, last = -1, closed = false; const pos = A[0].clone(), look = B[0].clone(), q0 = new T.Quaternion();
const at = (L, x) => { const i = Math.min(3, Math.floor(x)), f = x - i; return L[i].clone().lerp(L[i + 1], f * f * (3 - 2 * f)); };
// walking freely: own position, own view direction
const roam = { on: false, y: 0, x: 0, ry: 0, rx: 0, vx: 0, vz: 0, h: 1.5, route: [], bob: 0 }, stick = { x: 0, y: 0 }, keys = new Set();
function roamOn() { if (roam.on) return; const d = cam.getWorldDirection(new T.Vector3()); roam.on = true; roam.ry = roam.y = Math.atan2(-d.x, -d.z); roam.rx = roam.x = Math.asin(clamp(d.y, -1, 1)); roam.h = pos.y; roam.vx = roam.vz = 0; yaw = pit = tyaw = tpit = 0; $('#card').hidden = true; mark(null); last = -1; }
let phone = false, pull = false; // pull: open the sheet on arrival
function go(i) { roam.sit = null; pull = false; menu(false); if (roam.on) { roam.on = false; roam.route = []; look.copy(cam.getWorldDirection(new T.Vector3())).multiplyScalar(1.6).add(pos); ring.visible = false; } ts = clamp(i, 0, 4); idle = 9; tyaw = tpit = 0; closed = false; last = -1; }
const visit = h => { go(h.stop); pull = true; };
// furniture nobody can walk through: x0, x1, z0, z1
const solid = [[-2.7, -1.75, -1.75, .2], [-1.95, -1.1, -1.15, -.4], [-1.2, 1.85, -2.7, -1.4], [-2.7, -1.85, -2.7, -1.85], [1.75, 2.7, -2.7, -1.95], [-.3, 1.14, -1.13, -.3], [2.05, 2.7, -1.37, 1.13], [-1.1, .9, 2.35, 3]], bad = (x, z) => x < -2.25 || x > 2.3 || z < -2.25 || z > 2.75 || solid.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]), clear = (a, b) => { for (let i = 0; i <= 24; i++) if (bad(mix(a.x, b.x, i / 24), mix(a.z, b.z, i / 24))) return false; return true; };
const N = { a: [1.5, 1.9], b: [1.5, .9], c: [1.6, -.2], d: [1.6, -1.2], e: [.4, .4], f: [.2, 1.6], g: [-.7, .9], h: [-.65, -.7], i: [-.72, -1.22], j: [-1.4, -1.3], k: [-1.4, .55], l: [-.85, 1.9], m: [-1.95, .7], n: [-1.9, 1.8] }, LINKS = 'ab bc cd be ce ef bf fa eg fg gh hi ij gk km gl fl mn ln'.split(' '); for (const k in N) N[k] = new T.Vector3(N[k][0], 0, N[k][1]);
function way(a, b) { // shortest way round the furniture
  const near = p => Object.keys(N).sort((i, j) => N[i].distanceTo(p) - N[j].distanceTo(p))[0], s = near(a), e = near(b), D = { [s]: 0 }, B = {}, todo = new Set(Object.keys(N));
  while (todo.size) { const u = [...todo].sort((i, j) => (D[i] ?? 1e9) - (D[j] ?? 1e9))[0]; todo.delete(u); if (u === e) break; for (const x of LINKS) { const w = x[0] === u ? x[1] : x[1] === u ? x[0] : 0; if (w) { const d = (D[u] ?? 1e9) + N[u].distanceTo(N[w]); if (d < (D[w] ?? 1e9)) { D[w] = d; B[w] = u; } } } }
  const r = []; for (let x = e; x; x = B[x]) r.unshift(N[x].clone()); if (r.length > 1 && a.distanceTo(r[1]) < r[0].distanceTo(r[1])) r.shift(); r.push(b.clone()); return r;
}
// sit down: glide to the seat and look around from there; any step stands up again
function sitAt(x, y, z, a, b) { roamOn(); hideGuide(); roam.route = []; ring.visible = false; roam.sit = V(x, y, z); roam.ry = roam.y + Math.atan2(Math.sin(a - roam.y), Math.cos(a - roam.y)); roam.rx = b; }
// while a song plays and you are in the room, its video sits exactly on the Mac's screen
const quad = { at: null, hid: 0, n: 0, ray: new T.Raycaster() };
function onMac() {
  const f = video(), v = new T.Vector3(); if (!f || mac.open || !$('#mac').classList.contains('parked')) return;
  if (!quad.at) { let m; stuff.P.screen.traverse(o => { if (o.isMesh) m ||= o; }); m.updateWorldMatrix(true, false); const p = m.geometry.attributes.position, t = m.geometry.attributes.uv, best = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => { let k = 0, q = 1e9; for (let i = 0; i < p.count; i++) { const e = a * t.getX(i) + b * t.getY(i); if (e < q) { q = e; k = i; } } return new T.Vector3().fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld); }); quad.at = best; quad.mid = best[0].clone().add(best[2]).multiplyScalar(.5); quad.block = ['plant_tree', 'chair_top', 'flowers_table', 'lantern', 'curtain_3', 'curtain_4', 'curtain_1', 'curtain_2'].map(n => stuff.P[n]).filter(Boolean); }
  if (quad.n++ % 12 === 0) quad.hid = [...quad.at, quad.mid].some(c => { v.copy(c).lerp(quad.mid, .12).sub(pos); const d = v.length(); quad.ray.set(pos, v.divideScalar(d)); quad.ray.far = d - .03; return quad.ray.intersectObjects(quad.block, true).length; }); // something stands in front of it
  const r = app.getBoundingClientRect(), c = quad.at.map(p => { v.copy(p).applyMatrix4(cam.matrixWorldInverse); const back = v.z > -.05; v.applyMatrix4(cam.projectionMatrix); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height, back]; });
  const turn = (c[1][0] - c[0][0]) * (c[3][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[3][0] - c[0][0]); if (quad.hid || turn < 300 || c.some(p => p[2])) { f.style.opacity = 0; return; }
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = c, dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / D, h = (dx1 * sy - sx * dy1) / D, W = 960, H = 540;
  f.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / W, (y1 - y0 + g * y1) / W, 0, g / W, (x3 - x0 + h * x3) / H, (y3 - y0 + h * y3) / H, 0, h / H, 0, 0, 1, 0, x0, y0, 0, 1].map(k => +k.toFixed(9)).join()})`; f.style.opacity = 1;
}
function useMac(k) { if (mac.open) return k && mac.start(k); hideGuide(); $('#card').hidden = true; sitAt(-1.82, .78, 1.13, Math.PI / 2, -.02); const go1 = () => { if (!roam.sit) return; macArg ? mac.show('safari', macArg) : mac.show(k); macArg = null; }; calm ? go1() : setTimeout(go1, 1150); }
const standUp = () => { if (!roam.sit) return; roam.sit = null; };
function walk(p) { if (bad(p.x, p.z)) return; standUp(); if (bad(p.x, p.z)) return; roamOn(); roam.route = clear(pos, p) ? [p.clone()] : way(pos.clone().setY(0), p.clone()); ring.position.set(p.x, .03, p.z); ring.visible = true; }
const ring = new T.Mesh(new T.RingGeometry(.1, .125, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 })); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
function roamStep(dt) {
  const pad = pads(dt); let mx = stick.x * (phone ? .3 : 1) + pad.x, mz = stick.y + pad.y; const K = (...k) => k.some(c => keys.has(c)) ? 1 : 0; mx += K('KeyD') - K('KeyA'); mz += K('KeyS', 'ArrowDown') - K('KeyW', 'ArrowUp'); const tr = K('ArrowLeft') - K('ArrowRight');
  if (!roam.on) { if (Math.hypot(mx, mz) > .12 || Math.abs(stick.x) > .2 || tr || pad.look) { roamOn(); hideGuide(); } else return; }
  roam.ry += (tr * 1.7 - pad.lx * 2.2 - (phone ? Math.sign(stick.x) * Math.max(0, Math.abs(stick.x) - .18) * 1.9 : 0)) * dt; // on a phone one thumb walks and turns
  roam.rx = clamp(roam.rx - pad.ly * 1.6 * dt, -1, 1); const l = Math.hypot(mx, mz); let gx = 0, gz = 0;
  if (l > .12) { standUp(); roam.route = []; ring.visible = false; const m = Math.min(1, l) / l * 1.55, c = Math.cos(roam.y), sn = Math.sin(roam.y); gx = (mx * c + mz * sn) * m; gz = (-mx * sn + mz * c) * m; }
  else if (roam.route.length) { const r = roam.route[0], dx = r.x - pos.x, dz = r.z - pos.z, d = Math.hypot(dx, dz); if (d < (roam.route.length > 1 ? .25 : .05)) { roam.route.shift(); if (!roam.route.length) ring.visible = false; } else { const sp = roam.route.length > 1 ? 1.5 : Math.min(1.5, d * 3); gx = dx / d * sp; gz = dz / d * sp; } }
  const k = ease(dt, calm ? 30 : 9); roam.vx += (gx - roam.vx) * k; roam.vz += (gz - roam.vz) * k; const nx = pos.x + roam.vx * dt, nz = pos.z + roam.vz * dt, here = bad(pos.x, pos.z), ok = (x, z) => (here || !bad(x, z)) && Math.abs(x) < 2.35 && z > -2.35 && z < 2.8; if (ok(nx, pos.z)) pos.x = nx; if (ok(pos.x, nz)) pos.z = nz;
  const v = Math.hypot(roam.vx, roam.vz); roam.bob += v * dt * 6.4; roam.h += ((roam.sit ? roam.sit.y : 1.52) - roam.h) * ease(dt, 2.4); if (roam.sit) { roam.vx = roam.vz = 0; pos.x = mix(pos.x, roam.sit.x, ease(dt, 2.4)); pos.z = mix(pos.z, roam.sit.z, ease(dt, 2.4)); } pos.y = roam.h + (calm ? 0 : Math.sin(roam.bob) * .012 * Math.min(1, v)); roam.y += (roam.ry - roam.y) * ease(dt, calm ? 60 : 16); roam.x += (roam.rx - roam.x) * ease(dt, calm ? 60 : 16);
}

// ---------- game controller ----------
let padOld = [];
function pads() {
  const o = { x: 0, y: 0, lx: 0, ly: 0, look: 0 }, p = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected); if (!p) return o; const z = v => Math.abs(v || 0) < .16 ? 0 : v; o.x = z(p.axes[0]); o.y = z(p.axes[1]); o.lx = z(p.axes[2]); o.ly = z(p.axes[3]); o.look = o.lx || o.ly;
  const d = i => p.buttons[i]?.pressed && !padOld[i], G = !$('#guide').hidden; if (d(0)) G ? hideGuide() : use(focus); if (d(1)) esc(); if (d(2)) toggle(); if (d(5)) next(); if (d(9)) guide(); if (d(15)) go(Math.round(ts) + 1); if (d(14)) go(Math.round(ts) - 1); padOld = p.buttons.map(b => b.pressed); return o;
}
addEventListener('gamepadconnected', () => tab('pad'));

// ---------- page ----------
function fill(id) { const [k, h, p, x] = info[id]; $('#kick').textContent = k; $('#ttl').textContent = h; $('#txt').textContent = p; $('#more').className = x === 'work' ? 'pics' : 'tags'; $('#act').hidden = x !== 'work' && id !== 'contact'; $('#act').textContent = x === 'work' ? 'Use the Mac' : 'Write a message'; $('#act').onclick = () => useMac(x === 'work' ? undefined : 'mail'); closed = false; $('#more').replaceChildren(...(x === 'work' ? sites.map(z => { const f = document.createElement('button'), i = new Image(), c = document.createElement('span'); i.src = z.img; i.alt = ''; c.textContent = z.name; f.append(i, c); f.onclick = () => { useMac(); macArg = z; }; return f; }) : (x || []).map(t => { const b = document.createElement('span'); b.textContent = t; return b; }))); $('#card').hidden = false; mark(id); }
function mark(id) { document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-current', b.dataset.go === id)); }
function setMode(m) { mode.pick = m; for (const k in lamps) lamps[k].on = null; document.querySelectorAll('#time button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); try { localStorage.setItem('room-time', m); } catch (e) {} }
function tab(n) { document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === n)); document.querySelectorAll('#guide dl').forEach(d => d.hidden = d.dataset.t !== n); }
function guide(first) { $('#guide').hidden = false; $('#enter').textContent = first === true ? 'Come in' : 'Close'; if (!small) $('#enter').focus({ preventScroll: true }); }
function hideGuide() { $('#guide').hidden = true; }
let macArg; const esc = () => { if (!$('#guide').hidden) return hideGuide(); $('#card').hidden = true; closed = true; fx.hp = 0; };
$('#time').onclick = e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); }; $('#nav').onclick = e => { const i = ST.indexOf(e.target.dataset.go); if (i >= 0) { hideGuide(); go(i); } }; $('#x').onclick = esc; $('#enter').onclick = hideGuide; $('#help').onclick = () => $('#guide').hidden ? guide() : hideGuide(); $('#tabs').onclick = e => e.target.dataset.t && tab(e.target.dataset.t); tab(small ? 'touch' : 'keys');
addEventListener('click', e => { if (e.detail && document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); });
let m0 = 'auto'; try { m0 = localStorage.getItem('room-time') || 'auto'; } catch (e) {} setMode(['auto', 'day', 'night'].includes(m0) ? m0 : 'auto');

const ray = new T.Raycaster(), cast = e => { const r = cv.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam); }, hb = new T.Box3();
const boxes = h => h.box ||= h.objs.map(o => new T.Box3().setFromObject(o).expandByScalar(h.small ? .015 : 0)), hit = () => { let b = null, d = 1e9; const v = new T.Vector3(); for (const h of hot) for (const x of boxes(h)) if (ray.ray.intersectBox(x, v)) { const q = v.distanceTo(cam.position) - (h.small && !/sofa|lounge|chair|tree/.test(h.id) ? .25 : 0); if (q < d) { d = q; b = h; } } return b; };
let down = null, press = null, moved = 0, hover = null, focus = null;
cv.addEventListener('pointerdown', e => { if (down) return; down = e; moved = 0; press = { x: e.clientX, y: e.clientY, t: e.timeStamp }; menu(false); cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!ready) return; if (down) { if (e.pointerId !== down.pointerId) return; const dx = e.clientX - down.clientX, dy = e.clientY - down.clientY; moved += Math.abs(dx) + Math.abs(dy); const k = cam.fov / 50 * .0032; if (roam.on) { roam.ry += dx * k; roam.rx = clamp(roam.rx + dy * k, -1, 1); } else { tyaw += dx * k; if (!phone && e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) roll(-dy * 2.6); else tpit = clamp(tpit + dy * k, -.7, .7); } down = e; } else if (e.pointerType === 'mouse') { cast(e); hover = hit(); cv.style.cursor = hover ? 'pointer' : 'grab'; } });
const up = e => { if (down && e.pointerId !== down.pointerId) return; if (ready && down && moved < 8 && e.type === 'pointerup') { cast(e); const h = hit(); hideGuide(); if (h) use(h); else { const p = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3()); if (p) walk(p); } } else if (ready && down && phone && !roam.on && e.type === 'pointerup') { const x = e.clientX - press.x; if (e.timeStamp - press.t < 320 && Math.abs(x) > 50 && Math.abs(x) > 2 * Math.abs(e.clientY - press.y)) go(Math.round(ts) - Math.sign(x)); } down = null; }; // a quick flick goes to the next place, a drag looks around
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { hover = null; });
function roll(d) { if (!ready) return; hideGuide(); if (roam.on) { roam.route = []; roam.vx -= Math.sin(roam.y) * -d * -.004; roam.vz -= Math.cos(roam.y) * -d * -.004; return; } closed = false; ts = clamp(ts + d * .001, 0, 4); idle = 0; tyaw *= .9; tpit *= .9; }
app.addEventListener('wheel', e => { if (e.target.closest('#card,#guide,#mac')) return; e.preventDefault(); roll(e.deltaY * (e.deltaMode ? 30 : 1)); }, { passive: false });
const MOVE = /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/;
addEventListener('keydown', e => {
  if (classic() || !ready || mac.open || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') return esc(); const btn = e.target.closest?.('button'); if (MOVE.test(e.code)) { e.preventDefault(); hideGuide(); keys.add(e.code); return; } if (e.repeat) return;
  if (e.code === 'Space' && !btn) { e.preventDefault(); toggle(); } else if (e.code === 'KeyE') { hideGuide(); use(hover || focus); } else if (e.code === 'KeyN') next(); else if (e.code === 'KeyH') $('#guide').hidden ? guide() : hideGuide(); else if (/^Digit[1-5]$/.test(e.code)) { hideGuide(); go(e.code.slice(5) - 1); }
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
// touch joystick
const joy = $('#joy'), knob = $('#joy i'), jm = e => { const r = joy.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left) / R - 1, y = (e.clientY - r.top) / R - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; knob.style.transform = `translate(${x * 30}px,${y * 30}px)`; }, j0 = () => { stick.x = stick.y = 0; knob.style.transform = ''; };
joy.addEventListener('pointerdown', e => { joy.setPointerCapture(e.pointerId); hideGuide(); jm(e); }); joy.addEventListener('pointermove', e => joy.hasPointerCapture(e.pointerId) && jm(e)); ['pointerup', 'pointercancel'].forEach(k => joy.addEventListener(k, j0)); $('#focus').onclick = () => use(focus);

// ---------- phone: one menu, one card ----------
function menu(on) { const o = on ?? !$('#tools').classList.contains('on'); $('#tools').classList.toggle('on', o); $('#menu').setAttribute('aria-expanded', o); }
$('#menu').onclick = () => { if (!$('#guide').hidden) hideGuide(); menu(); }; $('#tools').addEventListener('click', e => { if (phone && e.target.closest('#help,#list,#toclassic')) menu(false); }); addEventListener('keydown', e => e.key === 'Escape' && menu(false));
const foot = $('#foot'), SAY = ['Walk, or swipe here', 'My projects', 'Who I am', 'What I can do', 'Write to me']; let swipe = null, ate = false, footKey = '';
$('#open').onclick = () => fill(ST[Math.round(ts)]); $('#do').onclick = () => use(focus); foot.querySelector('.dots').onclick = e => e.target.dataset.i && go(+e.target.dataset.i);
foot.addEventListener('pointerdown', e => { swipe = { x: e.clientX, id: e.pointerId }; ate = false; menu(false); }); foot.addEventListener('click', e => { if (ate) { e.stopPropagation(); ate = false; } }, true);
addEventListener('pointerup', e => { if (!swipe || e.pointerId !== swipe.id) return; const x = e.clientX - swipe.x; swipe = null; if (Math.abs(x) > 32) { ate = true; setTimeout(() => { ate = false; }, 60); go(Math.round(ts) - Math.sign(x)); } }); addEventListener('pointercancel', () => { swipe = null; });
function card1() { // what the phone card says: where you are, or the thing in front of you
  const st = Math.round(ts), q = roam.on && focus ? focus.text() : '', k = roam.on ? 'r' + (roam.sit ? 's' : '') + q : 's' + st; if (k === footKey) return; footKey = k;
  foot.classList.toggle('act', !!q); foot.classList.toggle('can', !roam.on && st > 0); if (q) $('#do').textContent = q; else { foot.querySelector('b').textContent = roam.on ? roam.sit ? 'Take a seat' : 'Look around' : st ? info[ST[st]][1] : 'Home'; foot.querySelector('span').textContent = roam.on ? roam.sit ? 'Use the stick to stand up' : 'Tap anything to use it' : SAY[st]; }
  foot.querySelectorAll('.dots button').forEach((b, i) => b.setAttribute('aria-current', !roam.on && i === st));
}

function size() { const w = app.clientWidth, h = app.clientHeight; if (!w || !h) return; gl.setPixelRatio(dpr); gl.setSize(w, h); lens.size(Math.round(w * dpr), Math.round(h * dpr)); phone = w <= 700 || (small && h <= 500); app.classList.toggle('phone', phone); joy.hidden = !small && !phone; cam.aspect = w / h; cam.base = cam.fov = w < h ? 66 : clamp(46 - (w / h - 1.5) * 8, 38, 52); cam.updateProjectionMatrix(); stuff.dust && (stuff.dust.material.uniforms.uPx.value = h * dpr); }
const ro = new ResizeObserver(size); ro.observe(app);

// ---------- each frame ----------
const RUG = .0145, ck = new T.Clock(), v = new T.Vector3(), f0 = new T.Vector3(), e0 = new T.Euler(); let t = 0, sw = 0, n = 0, slow = 0, vx = 0, vy = 0, tick = 0;
function frame() {
  if (!shown && (fx.warm = (fx.warm || 0) + 1) > 2) return; // two frames to warm up, then let the drawing finish smoothly
  if (mac.open && (fx.nap = (fx.nap || 0) + 1) % 12) return; // the room rests behind the open Mac
  const raw = ck.getDelta(), dt = Math.min(raw, .05); if (!ready || document.hidden) return; t += dt; tick++; U.uTime.value = t % 600;
  // light follows the clock, or the button
  const a = aim(), k = calm ? 1 : ease(dt, 1.6); mode.day += (a.d - mode.day) * k; mode.lamp += (a.lamp - mode.lamp) * k; mode.gold = mix(mode.gold ?? a.gold, a.gold, k); light(dt);
  // camera
  roamStep(dt);
  if (roam.on) { cam.position.copy(pos); cam.quaternion.setFromEuler(e0.set(roam.x, roam.y, 0, 'YXZ')); } else {
    idle += dt; if (idle > .4) ts += (Math.round(ts) - ts) * ease(dt, 3); s += (ts - s) * ease(dt, calm ? 30 : 2.4); yaw += (tyaw - yaw) * ease(dt, 7); pit += (tpit - pit) * ease(dt, 7); const wp = path.getPoint(clamp(s / 4, 0, 1)), wl = at(B, clamp(s, 0, 4)), sp = pos.distanceTo(wp) > .3 ? 2.2 : 9; pos.lerp(wp, ease(dt, calm ? 30 : sp)); look.lerp(wl, ease(dt, calm ? 30 : sp));
    cam.position.copy(pos); cam.lookAt(look); if (!calm) cam.position.y += Math.sin(t * .8) * .004; e0.setFromQuaternion(cam.quaternion, 'YXZ'); e0.y += yaw; e0.x = clamp(e0.x + pit, -1.2, 1.2); cam.quaternion.setFromEuler(e0);
  }
  if (phone && cam.aspect < 1) cam.fov += ((roam.on && !roam.sit ? 82 : cam.base) - cam.fov) * ease(dt, calm ? 30 : 2.2); // wider eyes while walking, a tall screen shows little to the sides
  const W = app.clientWidth, H = app.clientHeight, wide = !phone, card = !$('#card').hidden, open = !$('#guide').hidden; vx += ((wide && card ? .13 : 0) - vx) * ease(dt, 3); vy += ((!wide && card ? .24 : 0) - vy) * ease(dt, 3); cam.setViewOffset(W, H, vx * W, vy * H, W, H); cam.updateMatrixWorld();
  // card for each stop
  const st = Math.round(ts); if (!roam.on && st !== last) { last = st; fx.hp = 0; if (st && !closed && (!phone || pull)) fill(ST[st]); else { $('#card').hidden = true; mark(ST[st]); } } $('#hello').classList.toggle('gone', !!(st || roam.on)); app.classList.toggle('busy', card || open);
  // light on loose things, and the desk chair turns to you when you sit
  const P = stuff.P; stuff.soil.update({ x: -1.95, z: -1.85 }, .35, 1.4); stuff.wax.forEach((w, i) => { w.live.update({ x: w.p.x * .93, z: w.p.z * .93 }, .35, 1.4); w.m.emissiveIntensity = wicks[i].v * .55; }); liveMug.update(P.mug_his.position, .35, 1.4); liveBar.update(stuff.mug2.position, .35, 1.4); stuff.chairY = mix(stuff.chairY, roam.sit && roam.sit.x < -1.4 && roam.sit.z < 0 ? 1.571 : 1.1, ease(dt, 3)); P.chair_top.rotation.y = stuff.chairY;
  const d = new Date(); if ((sw += dt) > 4 || macNow < 0) { sw = macNow = 0; stuff.mac(++n); if (n % 8 === 0) stuff.phone(0); }
  // things that move
  ['drawer_0', 'drawer_1', 'drawer_2'].forEach((n, i) => { const o = P[n]; o.userData.z ??= o.position.z; o.userData.k = mix(o.userData.k || 0, Math.abs(s - 3) < .4 && !roam.on ? [0, .1, 0][i] : 0, ease(dt, 3)); o.position.z = o.userData.z - o.userData.k; });
  const pl = playing(); fx.spin = mix(fx.spin || 0, pl ? 1 : 0, ease(dt, 2.5)); P.record.rotation.y -= fx.spin * dt * 3.49; fx.arm = mix(fx.arm || 0, pl ? 1 : 0, ease(dt, 2)); P.tonearm.rotation.y = fx.arm * .5; if (pl) P.speaker.scale.setScalar(1 + .006 * Math.max(0, Math.sin(t * 7.85)));
  for (const y of toys) { if (y.puff !== undefined) { if (y.puff > 0) { y.puff = Math.max(0, y.puff - dt * 1.1); const q = Math.sin((1 - y.puff) * 16) * y.puff * .14; y.o.scale.set(1 + q, 1 - q, 1 + q); } continue; } y.a = Math.max(0, y.a - dt * .55); if (calm && !y.a) continue; const w = .006 * y.soft, r = y.a * y.a * .12 * y.soft; q0.setFromEuler(e0.set(Math.sin(t * .7 + y.ph) * w + Math.sin(t * 13) * r, Math.sin(t * .5 + y.ph) * w * 2, Math.cos(t * .6 + y.ph * 2) * w + Math.cos(t * 11.3) * r, 'XYZ')); y.o.quaternion.copy(q0).multiply(y.q0); y.o.position.copy(y.p0).sub(y.pv).applyQuaternion(q0).add(y.pv); }
  P.hp_books.userData.x ??= P.hp_books.position.x; fx.h = mix(fx.h || 0, fx.hp ? 1 : 0, ease(dt, 4)); P.hp_books.position.x = P.hp_books.userData.x - fx.h * .07;
  fx.brew = Math.max(0, (fx.brew || 0) - dt); if (fx.brew > 0 && fx.brew < .4) fx.hot = 1; fx.hot = Math.max(0, (fx.hot || 0) - dt / 60); const mq = stuff.mug2.position;
  fx.steam.forEach((m, i) => { const bar = i > 4, mp = bar ? mq : P.mug_his.position, q = (t * .28 + i / 5) % 1; m.position.set(mp.x + Math.sin(t * .9 + i * 2 + q * 4) * .012 * (1 + q), mp.y + .085 + q * .17, mp.z + Math.cos(t * .7 + i) * .01); m.scale.setScalar(.03 + q * .06); m.material.opacity = Math.sin(q * Math.PI) * .1 * (bar ? fx.hot * 1.6 : .9) * (mode.day * .6 + .4); }); fx.pour.visible = fx.brew > .5 && fx.brew < 4.6; if (fx.pour.visible) { fx.pour.position.set(mq.x, mq.y + .09, mq.z); fx.pour.scale.y = .11; }
  // picture
  const flat = [stuff.floor, stuff.under, ring, stuff.dust, ...fx.steam]; gl.info.reset(); const rv = ring.visible; cam.getWorldDirection(f0); reflect(gl, scene, cam, flat); ring.visible = rv; lens.c.blur.value = calm || raw > .2 ? 0 : .5; lens.render(scene, cam); onMac();
  // labels
  let best = null, bs = .34; const put = []; for (const h of hot) {
    v.copy(h.at).project(cam); const dd = h.at.distanceTo(cam.position), vis = v.z < 1 && Math.abs(v.x) < .95 && v.y < .86 && v.y > -.84, sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H; const ui = wide ? (sy < 125 && sx > W - 400) || (sy > H - 95 && sx < 345) : !roam.on || sy > H - 140 || sy < 76; let on = vis && !ui && (h.small || (sx > 64 && sx < W - 64)) && !card && !open && dd > .6 && (h.small ? dd < 3.1 : 1);
    if (vis && !open && dd < 3) { const q = Math.hypot(v.x * cam.aspect, v.y) * .5 + dd * .03 - (h.small ? .03 : 0); if (q < bs) { bs = q; best = h; } } if (on) { const r = h.small ? [26, 24] : [124, 38]; if (put.some(q => Math.abs(q[0] - sx) < Math.max(r[0], q[2]) * (h.small && q[2] > 30 ? .62 : 1) && Math.abs(q[1] - sy) < Math.max(r[1], q[3]))) on = false; else put.push([sx, sy, ...r]); }
    h.el.classList.toggle('off', !on); h.el.tabIndex = on ? 0 : -1; if (on) h.el.style.transform = `translate(${sx}px,${sy}px) translate(-50%,${h.small ? '-50%' : '-100%'})`;
  }
  focus = roam.on || small ? best : null; const fh = hover || focus, fe = $('#focus'); fe.classList.toggle('off', !fh || open); if (phone) card1(); if (fh) { const q = fh.text(); if (fe.t !== q) { fe.t = q; $('#focus span').textContent = q; } hot.forEach(h => h.el.classList.toggle('near', h === fh)); }
  if (tick % 30 === 1) $('#now').textContent = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  // keep it smooth on slower machines
  if (raw > .034 && raw < .2) { if (++slow > 50 && dpr > .8) { dpr = Math.max(.75, dpr * .82); slow = 0; size(); } } else slow = Math.max(0, slow - 1);
}
let busy = false, sang = false;
function start() {
  if (ready || busy) return; busy = true; stop = new AbortController(); for (const k in got) delete got[k];
  load().then(() => { if (!classic()) gl.setAnimationLoop(frame); }).catch(e => { if (e.name === 'AbortError') return; console.error(e); $('#say p').textContent = 'The room could not load. Please refresh the page.'; }).finally(() => { busy = false; if (!ready && !classic() && stop.signal.aborted) start(); });
}
addEventListener('sitemode', () => { // classic mode: the room, its download and the music all rest
  if (classic()) { sang = playing(); hush(); keys.clear(); gl.setAnimationLoop(null); if (!ready) stop.abort(); return; }
  setMode((() => { try { return localStorage.getItem('room-time') || 'auto'; } catch (e) { return mode.pick; } })()); if (!ready) return start(); size(); if (sang) lofi(); gl.setAnimationLoop(frame);
});
start();
