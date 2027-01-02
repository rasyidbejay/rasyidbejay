// How the room looks: baked light, reflections, subsurface scattering, light rays, motion blur and grade.
import * as T from 'three';
export const R = 8; // baked light is stored as (light / R) ^ (1/3)
export const U = {
  uDay: { value: new T.Vector3(1, 1, 1) }, uLamp: { value: 0 }, uTime: { value: 0 },
  uWin: { value: new T.Vector3(.2, 1.7, -2.6) }, uLampPos: { value: new T.Vector3(2, .6, -2.2) },
  tRefl: { value: null }, mRefl: { value: new T.Matrix4() }, tSun: { value: null }, mSun: { value: new T.Matrix4() }, uSunDir: { value: new T.Vector3() },
  uShut: { value: 0 }, uLA: { value: new T.Vector3() }, uLB: { value: new T.Vector3() }
};
// colour of each lamp: floor lamp, desk lamp, shelf / picture light, fairy lights and candle, screen and city
export const TINT = [[1, .84, .67], [1, .86, .72], [1, .84, .67], [1, .84, .67], [1, .68, .4], [.75, .8, 1]];
const glsl = a => `vec3(${a.map(v => v.toFixed(3))})`;
const boxEnv = T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', `
  reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
  { vec3 a = (vec3(2.6, 2.75, 3.0) - vWP) / reflectVec, b = (vec3(-2.6, 0., -2.6) - vWP) / reflectVec, m = max(a, b);
    reflectVec = vWP + reflectVec * min(min(m.x, m.y), m.z) - vec3(.2, 1.3, .35); }`);

// kind: '', 'skin', 'leaf', 'cloth', 'floor'
export function lit(m, maps, kind = '') {
  m = m.clone(); m.envMapIntensity = 1; if (m.normalMap && kind !== 'floor') m.normalScale.multiplyScalar(1);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tDay: { value: maps.day }, tShut: { value: maps.shut }, tA: { value: maps.A }, tB: { value: maps.B } });
    s.vertexShader = 'attribute vec2 uv1;\ncentroid varying vec2 vLM;\nvarying vec3 vWP;\nvarying vec3 vWN;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vLM = uv1; vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);`);
    const day = (l, c) => `mix(texture(tDay, vLM, ${l}).${c}, texture(tShut, vLM, ${l}).${c}, uShut)`;
    const fetch = (kind === 'skin' || kind === 'leaf' ? `
      // subsurface scattering: red light travels furthest under the surface, so it is blurred most
      vec3 D = vec3(${day('2.6', 'r')}, ${day('1.3', 'g')}, ${day('0.', 'b')});`
      : `vec3 D = textureLod(tDay, vLM, 0.).rgb; if (uShut > .002) D = mix(D, textureLod(tShut, vLM, 0.).rgb, uShut);`) + `
      vec3 P = vec3(0.), pa, pb; if (dot(uLA + uLB, vec3(1.)) > .004) { vec2 m = vec2(vLM.x, clamp(vLM.y, .001, .999) / 3.); vec2 o = vec2(0., 1. / 3.);
        pa = vec3(textureLod(tA, m, 0.).r, textureLod(tA, m + o, 0.).r, textureLod(tA, m + o * 2., 0.).r); pb = vec3(textureLod(tB, m, 0.).r, textureLod(tB, m + o, 0.).r, textureLod(tB, m + o * 2., 0.).r);
        pa *= pa * pa * uLA * ${R}.; pb *= pb * pb * uLB * ${R}.; P = ${TINT.map((c, i) => glsl(c) + ' * ' + (i < 3 ? 'pa' : 'pb') + '.' + 'xyz'[i % 3]).join(' + ')}; }`;
    s.fragmentShader = `uniform sampler2D tDay, tShut, tA, tB, tRefl, tSun; uniform mat4 mRefl, mSun; uniform vec3 uDay, uWin, uLampPos, uSunDir; uniform float uLamp, uTime, uShut; uniform vec3 uLA, uLB;
      centroid varying vec2 vLM; varying vec3 vWP; varying vec3 vWN;
      ` + s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', boxEnv).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        ${fetch}
        D = D * D * D * ${R}. * uDay * 2.2;
        vec3 N = inverseTransformDirection(normal, viewMatrix), G = normalize(vWN) * (gl_FrontFacing ? 1. : -1.);
        // let the normal map shape the baked light, as if it came from the window by day and the lamp by night
        vec3 lw = normalize(uWin - vWP), ll = normalize(uLampPos - vWP);
        float a = clamp((dot(N, lw) + 1.35) / (dot(G, lw) + 1.35), .5, 1.5), b = clamp((dot(N, ll) + 1.35) / (dot(G, ll) + 1.35), .5, 1.5);
        vec3 L = D * a + P * b;
        reflectedLight.indirectDiffuse = L * diffuseColor.rgb * (1. - metalnessFactor);
        float lum = dot(L, vec3(.3, .6, .1)), ref = dot(uDay, vec3(.33)) * .8 + max(uLB.z, uLamp) * .14;
        reflectedLight.indirectSpecular *= ${kind === 'hair' ? '1.' : '(gl_FrontFacing ? 1. : 0.)'} * mix(.25, 1., smoothstep(0., 1., lum / ref));
        ${kind === 'skin' || kind === 'leaf' ? `float thin = pow(max(dot(-geometryViewDir, (viewMatrix * vec4(-uSunDir, 0.)).xyz), 0.), 3.);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * ${kind === 'skin' ? 'vec3(1., .25, .12)' : 'vec3(.8, 1., .25)'} * D * thin * ${kind === 'skin' ? '.35' : '.9'};` : ''}
        ${kind === 'floor' ? `vec4 q = mRefl * vec4(vWP, 1.); vec2 ru = q.xy / q.w + (N.xz - G.xz) * .05;
        float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283, rr = roughnessFactor * .03; vec3 acc = vec3(0.);
        for (int i = 0; i < 6; i++) { float t = n + float(i) * 2.4, r = sqrt((float(i) + .5) / 6.) * rr; acc += textureLod(tRefl, ru + vec2(cos(t) * .6, sin(t) * 1.5) * r, 1.6 + roughnessFactor * 3.).rgb; }
        float F = .04 + .96 * pow(1. - saturate(dot(normal, geometryViewDir)), 5.); reflectedLight.indirectSpecular = min(acc / 6., vec3(6.)) * F * (1.1 - roughnessFactor * .6);` : ''}
      }`);
  };
  m.customProgramCacheKey = () => 'lit' + kind; return m;
}

// --- things that move: lit by small light probes around the room, plus real sun through the window
const GX = -2.25, GY = -2.7, GZ = [.35, 1, 1.65], FACE = [0, 1, 4, 5, 3, 2]; // stored in the model's axes; read back as +x -x +y -y +z -z of this page
export class Live {
  constructor(data) { this.d = data; this.u = { cLo: { value: Array.from({ length: 6 }, () => new T.Vector3()) }, cHi: { value: Array.from({ length: 6 }, () => new T.Vector3()) }, yLo: { value: .35 }, sunK: { value: 0 } }; }
  // p: where it stands; reads the light low and high
  update(p, lo = .35, hi = 1.5) {
    const D = this.d, a = [U.uLA.value, U.uLB.value], dy = U.uDay.value, sh = U.uShut.value, x = Math.min(6.999, Math.max(0, (p.x - GX) / .64)), y = Math.min(6.999, Math.max(0, (-p.z - GY) / .7)); this.u.yLo.value = lo; this.u.sunK.value = 1 - sh; this.hi = hi;
    [[lo, this.u.cLo.value], [hi, this.u.cHi.value]].forEach(([h, out]) => {
      const z = Math.min(1.999, Math.max(0, (h - .35) / .65)), x0 = x | 0, y0 = y | 0, z0 = z | 0; out.forEach(v => v.set(0, 0, 0)); let W = 0;
      for (let i = 0; i < 8; i++) { const X = x0 + (i & 1), Y = y0 + (i >> 1 & 1), Z = z0 + (i >> 2), w = ((i & 1) ? x - x0 : 1 - x + x0) * ((i >> 1 & 1) ? y - y0 : 1 - y + y0) * ((i >> 2) ? z - z0 : 1 - z + z0), b = ((Z * 8 + Y) * 8 + X) * 18; let sum = 0; for (let k = 0; k < 18; k++) sum += D.shut[b + k]; if (sum < .05 || w < 1e-4) continue; W += w; // skip probes buried in furniture
        for (let f = 0; f < 6; f++) { const o = b + FACE[f] * 3, v = out[f], A = D.A, B = D.B, l = [A[o] * a[0].x, A[o + 1] * a[0].y, A[o + 2] * a[0].z, B[o] * a[1].x, B[o + 1] * a[1].y, B[o + 2] * a[1].z]; 'xyz'.split('').forEach((c, j) => { let q = (D.day[o + j] * (1 - sh) + D.shut[o + j] * sh) * dy[c] * 2.2; for (let m = 0; m < 6; m++) q += l[m] * TINT[m][j]; v[c] += q * w; }); } }
      if (W) out.forEach(v => v.divideScalar(W));
    }); this.u.yHi ||= { value: hi }; this.u.yHi.value = hi;
  }
  mat(m, kind = '') {
    m = m.clone(); this.u.yHi ||= { value: 1.5 }; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, this.u); s.vertexShader = 'centroid varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = 'uniform vec3 cLo[6], cHi[6]; uniform float yLo, yHi, sunK, uLamp; uniform sampler2D tSun; uniform mat4 mSun; uniform vec3 uDay, uSunDir; centroid varying vec3 vWP;\n' + s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', boxEnv).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 N = inverseTransformDirection(normal, viewMatrix), n2 = N * N; float h = smoothstep(0., 1., (vWP.y - yLo) / max(yHi - yLo, .01));
          vec3 L = n2.x * (N.x > 0. ? mix(cLo[0], cHi[0], h) : mix(cLo[1], cHi[1], h)) + n2.y * (N.y > 0. ? mix(cLo[2], cHi[2], h) : mix(cLo[3], cHi[3], h)) + n2.z * (N.z > 0. ? mix(cLo[4], cHi[4], h) : mix(cLo[5], cHi[5], h));
          float nl = dot(N, -uSunDir); vec4 q = mSun * vec4(vWP + N * .02, 1.); float s = 0.; for (int i = 0; i < 4; i++) s += step(q.z - .003, texture2D(tSun, q.xy + (vec2(i % 2, i / 2) - .5) * .0022).r) * .25;
          vec3 S = uDay * vec3(1., .87, .7) * 18. * s * sunK * smoothstep(.02, .32, dot(normal, normalize(vViewPosition))) * ${kind === 'hair' ? '1.' : '(gl_FrontFacing ? 1. : 0.)'}; // no sparkle on thin edges
          ${kind === 'skin' ? 'vec3 w = vec3(.42, .2, .12); vec3 sss = clamp((vec3(nl) + w) / (1. + w), 0., 1.); L += S * sss * sss; vec3 m = (cHi[0] + cHi[1] + cHi[2] + cHi[3] + cHi[4] + cHi[5]) / 6.; L = mix(L, m, vec3(.3, .12, .08));' : 'L += S * max(nl, 0.);'}
          reflectedLight.indirectDiffuse = L * diffuseColor.rgb * (1. - metalnessFactor); reflectedLight.indirectSpecular *= ${kind === 'hair' ? '1.' : '(gl_FrontFacing ? 1. : 0.)'} * mix(.25, 1., smoothstep(0., 1., dot(L, vec3(.3, .6, .1)) / (dot(uDay, vec3(.33)) * .8 + .2))); }`);
      if (kind === 'hair') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); // strands keep the light of the head, seen from either side
    }; m.customProgramCacheKey = () => 'live' + kind; return m;
  }
}

// --- flat mirror under the floor
export function mirror(size) {
  const rt = new T.WebGLRenderTarget(size, size, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cam = new T.PerspectiveCamera(), v = new T.Vector3(), up = new T.Vector3(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  U.tRefl.value = rt.texture;
  return (gl, scene, c, hide) => {
    c.getWorldDirection(v).add(c.position); up.set(0, 1, 0).applyQuaternion(c.quaternion);
    cam.position.copy(c.position); cam.position.y *= -1; cam.up.set(up.x, -up.y, up.z); cam.lookAt(v.x, -v.y, v.z); cam.projectionMatrix.copy(c.projectionMatrix); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    U.mRefl.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    hide.forEach(o => o.visible = false); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam); hide.forEach(o => o.visible = true); gl.setRenderTarget(null);
  };
}

// --- what the sun can see, used by the light rays and the dust
export function sunMap(gl, scene, dir, hide, size = 1024) {
  const cam = new T.OrthographicCamera(-4.6, 4.6, 4.2, -4.2, .1, 20), rt = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  cam.position.copy(dir).multiplyScalar(-9).add(new T.Vector3(0, 1.3, .2)); cam.lookAt(0, 1.3, .2); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  U.tSun.value = rt.depthTexture; U.uSunDir.value.copy(dir); U.mSun.value.copy(new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1)).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  const om = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }); return () => { const old = scene.overrideMaterial; scene.overrideMaterial = om; hide.forEach(o => o.visible = false); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(null); hide.forEach(o => o.visible = true); scene.overrideMaterial = old; };
}

// --- dust in the air, bright only where the sun or a lamp reaches it
export function dust(n) {
  const p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random() * 5 - 2.5, Math.random() * 2.6, Math.random() * 5.4 - 2.5], i * 3); s[i] = Math.random(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('s', new T.BufferAttribute(s, 1));
  const m = new T.ShaderMaterial({ uniforms: { ...U, uPx: { value: 900 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float s; uniform sampler2D tSun; uniform mat4 mSun; uniform float uTime, uLamp, uPx; uniform vec3 uDay, uLampPos; varying vec3 vC;
      void main() { vec3 p = position; p += .12 * vec3(sin(uTime * .13 + s * 40.), sin(uTime * .1 + s * 70.), cos(uTime * .11 + s * 55.)); p.y = mod(p.y + uTime * .006 * (s - .3), 2.6);
      vec4 q = mSun * vec4(p, 1.); float lit = step(q.z - .002, texture2D(tSun, q.xy).r), d = distance(p, uLampPos);
      vC = uDay * vec3(1., .88, .7) * lit * .9 + vec3(1., .7, .42) * uLamp * .05 / (.12 + d * d);
      vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uPx * (.0016 + .0022 * s * s) / -v.z, 1., 9.); vC *= smoothstep(.25, .8, -v.z) * (.35 + .65 * s); }`,
    fragmentShader: `varying vec3 vC; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vC * smoothstep(.5, .1, d), 1.); }` });
  const o = new T.Points(g, m); o.frustumCulled = false; return o;
}

// --- lens: light rays + contact shadows (half size), glow, motion blur, grade
const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class Lens {
  constructor(gl, { msaa = 4, steps = 18 } = {}) {
    this.gl = gl; const H = { type: T.HalfFloatType };
    this.a = new T.WebGLRenderTarget(4, 4, { ...H, samples: msaa, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) });
    this.h = new T.WebGLRenderTarget(4, 4, { ...H, depthBuffer: false }); this.b = new T.WebGLRenderTarget(4, 4, { ...H, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; this.pass = (m, t) => { quad.material = m; gl.setRenderTarget(t); gl.render(quad, cam); };
    const c = { iP: { value: new T.Matrix4() }, iV: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, prev: { value: new T.Matrix4() }, px: { value: new T.Vector2() }, tD: { value: this.a.depthTexture }, tC: { value: this.a.texture }, tH: { value: this.h.texture }, tB: { value: this.b.texture }, exposure: { value: 1 }, night: { value: 0 }, blur: { value: 1 }, P: { value: new T.Matrix4() } }; this.c = c;
    const pos = 'vec3 world(vec2 u) { vec4 p = iP * vec4(u * 2. - 1., texture2D(tD, u).r * 2. - 1., 1.); return (iV * vec4(p.xyz / p.w, 1.)).xyz; } float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }';
    this.half = new T.ShaderMaterial({ uniforms: { ...U, ...c }, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv; uniform sampler2D tD, tSun; uniform mat4 iP, iV, mSun, P; uniform vec3 eye, uDay, uLampPos, uSunDir; uniform float uLamp, uTime; uniform vec2 px; ${pos}
      float glow(vec3 o, vec3 d, float l, vec3 p) { vec3 q = o - p; float b = dot(d, q), c = dot(q, q), s = 1. / sqrt(max(c - b * b, .002)); return s * (atan((l + b) * s) - atan(b * s)); }
      void main() {
        vec3 w = world(vUv), ray = w - eye; float l = length(ray); vec3 d = ray / l; vec2 b4 = mod(floor(gl_FragCoord.xy), 4.); float j = (mod((b4.x + b4.y * 4.) * 7., 16.) + .5) / 16., L = min(l, 7.), sum = 0.;
        for (int i = 0; i < ${steps}; i++) { vec3 p = eye + d * L * (float(i) + j) / ${steps}.; vec4 q = mSun * vec4(p, 1.); float n = .75 + .35 * sin(p.x * 3.1 + uTime * .21 + sin(p.y * 2.3)) * sin(p.z * 2.7 - uTime * .17 + p.y * 1.9); sum += step(q.z - .0015, texture2D(tSun, q.xy).r) * n; }
        float ph = .35 + 1.2 * pow(max(dot(d, -uSunDir), 0.), 3.);
        vec3 col = uDay * vec3(1., .86, .66) * sum / ${steps}. * L * ph * .022 + vec3(1., .66, .36) * uLamp * (glow(eye, d, l, uLampPos) * .006);
        float ao = 0.; if (l < 12.) { vec3 N = normalize(cross(dFdx(w), dFdy(w))); if (dot(N, d) > 0.) N = -N; float R = .28 / l * P[1][1] * .5;
          for (int i = 0; i < 10; i++) { float r = (float(i) + .5) / 10., t = j * 6.283 + float(i) * 2.4; vec3 s = world(vUv + vec2(cos(t) * px.y / px.x, sin(t)) * R * r) - w; float e = length(s); ao += max(0., dot(s / max(e, .001), N) - .12) * smoothstep(.35, .05, e); } ao /= 10.; }
        gl_FragColor = vec4(col, clamp(1. - ao * 1.5, 0., 1.)); }` });
    this.bright = new T.ShaderMaterial({ uniforms: c, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv; uniform sampler2D tC; uniform float exposure; void main() { vec3 c = vec3(0.); vec2 e = 1.5 / vec2(textureSize(tC, 0)); for (int i = 0; i < 4; i++) { vec3 s = min(texture2D(tC, vUv + e * vec2(i % 2 * 2 - 1, i / 2 * 2 - 1)).rgb * exposure, vec3(12.)); float l = max(s.r, max(s.g, s.b)); c += s * smoothstep(1.1, 3., l); } gl_FragColor = vec4(c / 4., 1.); }` });
    this.final = new T.ShaderMaterial({ uniforms: { ...U, ...c }, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv; uniform sampler2D tC, tD, tH, tB; uniform mat4 iP, iV, prev; uniform vec3 eye; uniform vec2 px; uniform float exposure, night, blur, uTime; ${pos}
      float lin(float d) { return 6. / (120. - d * 119.95); }
      vec3 agx(vec3 v) { const mat3 A = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104), B = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
        v = clamp((log2(max(A * v, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 x = v, x2 = x * x, x4 = x2 * x2; v = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + .4298 * x2 + .1191 * x - .00232;
        float l = dot(v, vec3(.2126, .7152, .0722)); v = pow(max(v, 0.), vec3(1.16)); v = l + (v - l) * 1.14; return pow(max(B * v, 0.), vec3(2.2)); }
      void main() {
        vec4 w = vec4(world(vUv), 1.), q = prev * w; vec2 vel = (vUv - (q.xy / q.w * .5 + .5)) * blur; float k = length(vel); vel *= min(1., .035 / max(k, 1e-5)); float j = ign(gl_FragCoord.xy + fract(uTime) * 60.);
        vec3 c = vec3(0.); for (int i = 0; i < 8; i++) c += min(texture2D(tC, vUv - vel * ((float(i) + j) / 8. - .5)).rgb, vec3(40.)); c /= 8.;
        vec4 h = vec4(0.); float zw = 0., dz; vec2 e = 2. / px; dz = lin(texture2D(tD, vUv).r); for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) { vec2 u = vUv + (vec2(x, y) - .5) * e; float k = .001 + step(abs(lin(texture2D(tD, u).r) - dz), .08 + dz * .05); h += texture2D(tH, u) * k; zw += k; } h /= zw;
        c = c * mix(1., h.a, .75) + h.rgb; c *= exposure;
        vec3 g = vec3(0.); for (int i = 1; i < 6; i++) { float s = exp2(float(i)) * 4.; for (int t = 0; t < 4; t++) g += textureLod(tB, vUv + (vec2(t % 2, t / 2) - .5) * s * 1.2 / px, float(i)).rgb / 4.; } c += g * .035; c *= mix(vec3(1.015, .995, .965), vec3(1.07, .985, .93), night); // white balance for warm lamps
        c = agx(c);
        // colour grade: soft warm day; blue shadows and warm lights at night
        float l = dot(c, vec3(.2126, .7152, .0722)); vec3 sh = mix(vec3(1.03, 1.0, .97), vec3(.95, .98, 1.1), night), hi = mix(vec3(1.01, 1., .985), vec3(1.05, 1., .93), night); c *= mix(sh, hi, smoothstep(.02, .5, l)); c = mix(vec3(l), c, 1.1); c = mix(c, c * c * (3. - 2. * c), .22 * (1. - night));
        vec2 v = (vUv - .5) * vec2(1., .85); c *= 1. - dot(v, v) * .55;
        c = pow(max(c, 0.), vec3(1. / 2.2)); c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 91., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .022; gl_FragColor = vec4(c, 1.); }` });
  }
  size(w, h) { this.a.setSize(w, h); this.h.setSize(w >> 1, h >> 1); this.b.setSize(w >> 2, h >> 2); this.c.px.value.set(w, h); }
  render(scene, cam) {
    const c = this.c; cam.updateMatrixWorld(); c.iP.value.copy(cam.projectionMatrixInverse); c.P.value.copy(cam.projectionMatrix); c.iV.value.copy(cam.matrixWorld); c.eye.value.copy(cam.position);
    this.gl.setRenderTarget(this.a); this.gl.clear(); this.gl.render(scene, cam); this.pass(this.half, this.h); this.pass(this.bright, this.b); this.pass(this.final, null);
    c.prev.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  }
}
