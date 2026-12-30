/* 3D picture of one invented radio site: tower outside, equipment inside a see-through shelter.
   Schematic: positions, cable routes and tower height are simplified. */
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

const V = (x, y, z) => new T.Vector3(x, y, z), rad = d => d * Math.PI / 180;
const SH = { x: 4.3, z: 1.6, w: 4.8, h: 2.7, d: 3 };            // shelter
const COL = { antenna: '#f2f3f5', radio: '#1f9d4d', dish: '#f56300', bbu: '#0071e3', transport: '#5ac8e0', power: '#6e6e73', battery: '#a1a1a6' };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function create(onpick) {
  const root = document.createElement('div'); root.className = 's3';
  root.innerHTML = '<canvas role="img"></canvas><div class="s3-l" aria-hidden="true"></div><div class="s3-v" role="group" aria-label="Camera"><button type="button" data-v="site">Whole site</button><button type="button" data-v="shelter">Shelter</button><button type="button" data-v="tower">Antennas</button></div><label class="s3-b"><input type="checkbox" checked> Coverage</label>';
  const cv = root.querySelector('canvas'), lab = root.querySelector('.s3-l');
  const gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 200);
  const hemi = new T.HemisphereLight('#ffffff', '#8b949c', 2.1), sun = new T.DirectionalLight('#ffffff', 2.4);
  sun.position.set(9, 18, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 16, bottom: -12, far: 50 }); scene.add(hemi, sun);

  const std = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: .6, metalness: .08, ...o });
  const M = Object.fromEntries(Object.entries(COL).map(([k, c]) => [k, std(c)]));
  const X = { steel: std('#aeb6bd', { metalness: .35, roughness: .45 }), ground: std('#dfe5e1', { roughness: 1 }), pad: std('#c3c9ce', { roughness: .95 }), rack: std('#30353b'), slot: std('#1b1e22'), led: new T.MeshBasicMaterial({ color: '#4be08a' }),
    glass: new T.MeshStandardMaterial({ color: '#a9cbdc', transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide, roughness: .2 }), roof: new T.MeshStandardMaterial({ color: '#a9cbdc', transparent: true, opacity: .3, depthWrite: false }),
    edge: new T.LineBasicMaterial({ color: '#6f8794' }), bad: std('#d70015') };
  let site = null, spec = null, picked = null, labels = [], pulses = [], beams = [], H = 10, view = 'site', showBeams = true;

  const mesh = (geo, mat, x, y, z, k, to) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = !mat.transparent; if (k) m.userData.k = k; (to || site).add(m); return m; };
  const box = (w, h, d, mat, x, y, z, k, to) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, k, to);

  function bars(list, mat) {                                      // many thin struts in one draw call
    const im = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 6), mat, list.length), m = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0);
    list.forEach(([a, b, r], i) => { const d = b.clone().sub(a), l = d.length(); q.setFromUnitVectors(up, d.normalize()); m.compose(a.clone().add(b).multiplyScalar(.5), q, V(r, l, r)); im.setMatrixAt(i, m); });
    im.castShadow = true; im.receiveShadow = true; site.add(im);
  }
  function cable(pts, color, k) {
    const c = new T.CatmullRomCurve3(pts, false, 'catmullrom', .08), m = std(color);
    const t = mesh(new T.TubeGeometry(c, 90, .035, 6), m, 0, 0, 0, k); t.receiveShadow = false;
    const p = mesh(new T.SphereGeometry(.085, 10, 8), new T.MeshBasicMaterial({ color: '#ffffff' }), 0, 0, 0); p.castShadow = false; p.visible = !still; pulses.push([p, c, Math.random()]);
  }
  const tag = (text, p, views, k) => { const e = document.createElement('span'); e.textContent = text; lab.append(e); labels.push({ e, p, views, k }); };

  function clear() {
    if (site) { scene.remove(site); const keep = new Set([...Object.values(M), ...Object.values(X)]); site.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !keep.has(o.material)) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
    site = new T.Group(); scene.add(site); lab.textContent = ''; labels = []; pulses = []; beams = [];
  }

  function show(s) {
    spec = s; clear(); H = 8.5 + (s.h - 20) / 28 * 4;
    cv.setAttribute('aria-label', '3D picture of ' + s.id + ': a tower with three antennas and a shelter with equipment inside. Drag to turn it.');
    /* ground */
    const land = mesh(new T.CylinderGeometry(10.5, 10.8, .3, 72), X.ground, 1.8, -.35, .4); land.castShadow = false;
    box(12.6, .2, 7.6, X.pad, 1.9, -.1, .5).castShadow = false;
    const L = [], x0 = -4.3, x1 = 8.1, z0 = -3.2, z1 = 4.2;       // fence, open at the front
    for (let x = x0; x <= x1 + .01; x += 1.55) { L.push([V(x, 0, z0), V(x, 1.1, z0), .03]); if (x < 1 || x > 4) L.push([V(x, 0, z1), V(x, 1.1, z1), .03]); }
    for (let z = z0; z <= z1 + .01; z += 1.48) for (const x of [x0, x1]) L.push([V(x, 0, z), V(x, 1.1, z), .03]);
    for (const y of [.55, 1.08]) { L.push([V(x0, y, z0), V(x1, y, z0), .018], [V(x0, y, z0), V(x0, y, z1), .018], [V(x1, y, z0), V(x1, y, z1), .018], [V(x0, y, z1), V(.35, y, z1), .018], [V(5, y, z1), V(x1, y, z1), .018]); }
    /* tower */
    const w = y => 1.15 - .72 * y / H, c = (i, y) => V([-1, 1, 1, -1][i] * w(y), y, [-1, -1, 1, 1][i] * w(y)), n = 8;
    for (let i = 0; i < 4; i++) { L.push([c(i, 0), c(i, H), .06]); for (let j = 0; j < n; j++) { const a = H * j / n, b = H * (j + 1) / n, k = (i + 1) % 4; L.push([c(i, a), c(k, b), .026], [c(k, a), c(i, b), .026], [c(i, b), c(k, b), .03]); } }
    L.push([V(0, H, 0), V(0, H + 1.1, 0), .03]);
    for (let i = 0; i < 4; i++) box(.55, .25, .55, X.pad, c(i, 0).x, .08, c(i, 0).z);
    const top = H - .75;
    /* sectors: antenna in front, radio units behind it */
    for (let i = 0; i < 3; i++) {
      const g = new T.Group(); g.rotation.y = -rad(s.az + i * 120); g.position.y = top; site.add(g);
      const st = (a, b, d, x, y, z) => box(a, b, d, X.steel, x, y, z, null, g);
      st(.07, .07, 1.3, 0, .55, -.85); st(.07, .07, 1.3, 0, -.55, -.85); st(.08, 2.2, .08, 0, 0, -1.45);
      box(.46, 2, .18, s.bad[i] ? X.bad : M.antenna, 0, .1, -1.64, 'antenna', g);
      for (let r = 0; r < (s.five ? 2 : 1); r++) { box(.4, .55, .24, M.radio, 0, .32 - r * .72, -1.24, 'radio', g); for (let f = -2; f < 3; f++) box(.02, .5, .05, X.steel, f * .075, .32 - r * .72, -1.1, null, g); }
      for (const [len, op] of s.five ? [[5.2, .15], [3.4, .24]] : [[5.2, .17]]) {
        const b = new T.Mesh(new T.CircleGeometry(len, 28, Math.PI / 2 - rad(32), rad(64)), new T.MeshBasicMaterial({ color: s.bad[i] ? '#d70015' : COL.radio, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false }));
        b.rotation.x = -Math.PI / 2 - .12; b.position.set(0, .1, -1.75); b.visible = showBeams; g.add(b); beams.push(b);
      }
      const d = V(Math.sin(rad(s.az + i * 120)), 0, -Math.cos(rad(s.az + i * 120)));
      if (i === 0) { tag('Antennas', d.clone().multiplyScalar(1.7).setY(top + 1.35), 'site tower', 'antenna'); }
      if (i === 1) tag('Radio units', d.clone().multiplyScalar(1.3).setY(top - (s.five ? .95 : .3)), 'site tower', 'radio');
      const off = (i - 1) * .1;
      cable([d.clone().multiplyScalar(1.2).setY(top - .3), V(off, top - .9, .1), V(off, 5, .1), V(off, 2.9, .1), V(1.2, 2.42, .6 + off), V(SH.x - 1.7, 2.42, SH.z - .5 + off), V(SH.x - 1.4 + off, 1.95, SH.z - .35), V(SH.x - 1.4 + off, 1.62, SH.z - .1)], COL.radio, 'radio');
    }
    box(2.4, .05, .4, X.steel, 1.5, 2.36, .8);                    // cable tray
    /* microwave dish or buried fibre */
    const R = V(SH.x - 1.4, .98, SH.z + .05);
    if (s.mw != null) {
      const y = H * .58, g = new T.Group(); g.rotation.y = -rad(s.mw); g.position.y = y; site.add(g);
      box(.08, .9, .08, X.steel, 0, 0, -w(y) - .25, null, g); box(.07, .07, .5, X.steel, 0, 0, -w(y) - .05, null, g);
      const drum = mesh(new T.CylinderGeometry(.62, .5, .34, 36), M.dish, 0, 0, -w(y) - .52, 'dish', g); drum.rotation.x = -Math.PI / 2;
      const face = mesh(new T.CircleGeometry(.55, 36), M.antenna, 0, 0, -w(y) - .7, 'dish', g); face.rotation.y = Math.PI;
      const d = V(Math.sin(rad(s.mw)), 0, -Math.cos(rad(s.mw)));
      tag('Microwave link', d.clone().multiplyScalar(w(y) + .6).setY(y + .95), 'site', 'dish');
      cable([d.clone().multiplyScalar(w(y) + .3).setY(y), V(.2, y - .5, .2), V(.2, 2.95, .2), V(1.2, 2.44, 1), V(SH.x - 1.9, 2.44, SH.z - .2), V(SH.x - 1.95, 1.4, SH.z - .1), R], COL.dish, 'dish');
    } else cable([R, V(SH.x - 1.95, .9, SH.z + .1), V(SH.x - 1.95, .06, SH.z + .5), V(SH.x - 1.95, .06, 4.6), V(SH.x - 1.95, .02, 7.6)], COL.transport, 'transport');
    /* shelter with equipment inside */
    const { x, z, w: sw, h: sh, d: sd } = SH;
    box(sw + .3, .16, sd + .3, X.pad, x, .06, z);
    const shell = new T.BoxGeometry(sw, sh, sd), wall = mesh(shell, X.glass, x, sh / 2 + .14, z); wall.renderOrder = 2;
    const ed = new T.LineSegments(new T.EdgesGeometry(shell), X.edge); ed.position.copy(wall.position); site.add(ed);
    box(sw + .3, .12, sd + .3, X.roof, x, sh + .2, z).renderOrder = 3;
    const rack = (rx, rw) => { box(rw, .08, .8, X.rack, rx, .2, z - .3); box(rw, .08, .8, X.rack, rx, 2.2, z - .3); for (const sx of [-1, 1]) box(.06, 2, .8, X.rack, rx + sx * (rw / 2 - .03), 1.2, z - .3); box(rw, 2, .05, X.rack, rx, 1.2, z - .68); };
    const leds = (cx, cy, cz, k) => { for (let i = 0; i < k; i++) mesh(new T.SphereGeometry(.025, 8, 6), X.led, cx + i * .09, cy, cz).castShadow = false; };
    const r1 = x - 1.4, r2 = x, r3 = x + 1.45, f = z + .1;
    rack(r1, 1.05);
    box(.92, .42, .72, M.bbu, r1, 1.55, z - .28, 'bbu'); for (let i = 0; i < 6; i++) box(.115, .3, .03, X.slot, r1 - .35 + i * .14, 1.55, f, 'bbu'); leds(r1 - .35, 1.44, f + .02, 6);
    box(.92, .24, .72, M.transport, r1, .98, z - .28, 'transport'); for (let i = 0; i < 8; i++) box(.07, .08, .03, X.slot, r1 - .36 + i * .1, .98, f, 'transport'); leds(r1 - .36, 1.06, f + .01, 3);
    rack(r2, 1.05);
    for (let i = 0; i < 4; i++) { box(.92, .3, .72, M.power, r2, .6 + i * .42, z - .28, 'power'); box(.5, .05, .03, X.slot, r2 - .1, .6 + i * .42, f, 'power'); leds(r2 + .3, .6 + i * .42, f + .01, 1); }
    for (const y of [.25, .98]) { box(1.2, .06, .8, X.rack, r3, y, z - .3); for (let i = 0; i < 4; i++) { box(.25, .46, .62, M.battery, r3 - .42 + i * .28, y + .28, z - .3, 'battery'); box(.06, .05, .06, X.steel, r3 - .42 + i * .28, y + .53, z - .12); } }
    for (const sx of [-1, 1]) for (const zz of [-.66, .06]) L.push([V(r3 + sx * .6, .14, z + zz), V(r3 + sx * .6, 1.75, z + zz), .025]);
    cable([V(r1 + .2, 1.36, f + .06), V(r1 + .3, 1.25, f + .16), V(r1 + .2, 1.1, f + .06)], COL.bbu, 'bbu');
    tag('Baseband unit', V(r1, 2.5, f), 'shelter', 'bbu'); tag(s.mw != null ? 'Microwave indoor unit' : 'Fibre unit', V(r1, .5, f + .1), 'shelter', 'transport');
    tag('Power', V(r2, 2.5, f), 'shelter', 'power'); tag('Batteries', V(r3, 2.05, f), 'shelter', 'battery'); tag('Shelter', V(x + .6, sh + .75, z), 'site', '');
    bars(L, X.steel); pick(picked); if (view === 'site' || view === 'tower') go(view, true); wake();
  }

  function pick(k) { picked = k; for (const [n, m] of Object.entries(M)) { m.emissive.set(n === 'antenna' ? COL.bbu : COL[n]); m.emissiveIntensity = n === k ? (n === 'antenna' ? .45 : .75) : 0; } for (const l of labels) l.e.classList.toggle('on', !!k && l.k === k); wake(); }

  /* camera */
  const now = { t: V(1.5, 4.5, .5), r: 32, a: .55, p: 1.25 }; let want = null, idle = !still, W = 0, Hh = 0, held = false;
  function go(v, soft) {
    view = v; root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    const as = W && Hh ? W / Hh : 1, fit = (h, wd) => Math.max(h, wd / as) / 2 / Math.tan(rad(16));
    want = v === 'shelter' ? { t: V(SH.x, 1.3, SH.z), r: fit(3.9, 6.4) + 1.5, a: .22, p: 1.32 } : v === 'tower' ? { t: V(0, H - .7, 0), r: fit(5.4, 6.6), a: soft ? now.a : .7, p: 1.12 } : { t: V(1.3, H * .46, .3), r: fit(H + 4.5, 13) * (held ? 1.12 : 1), a: soft ? now.a : .5, p: 1.24 };
    if (!soft) idle = !still && !held && v !== 'shelter';
    if (still || held || (soft && !cv.dataset.ready)) { now.t.copy(want.t); Object.assign(now, { r: want.r, a: want.a, p: want.p }); want = null; }
    cv.dataset.ready = 1; wake();
  }
  function size() {
    const w = root.clientWidth, h = root.clientHeight; if (!w || !h || (w === W && h === Hh)) return;
    W = w; Hh = h; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (spec) { delete cv.dataset.ready; const v = view; go(v, v !== 'shelter'); }
  }

  /* loop: runs only while on screen and something moves */
  let seen = false, on = false, last = 0; const tmp = V(0, 0, 0);
  const wake = () => { if (!on && seen) { on = true; last = 0; requestAnimationFrame(frame); } };
  function frame(ms) {
    if (!seen || !root.isConnected) { on = false; return; }
    const dt = Math.min(.05, last ? (ms - last) / 1000 : .016); last = ms;
    if (want) { const e = 1 - Math.exp(-dt * 6); now.t.lerp(want.t, e); for (const k of ['r', 'a', 'p']) now[k] += (want[k] - now[k]) * e; if (Math.abs(want.r - now.r) < .02 && now.t.distanceTo(want.t) < .01) want = null; }
    else if (idle) now.a += dt * .12;
    cam.position.set(now.t.x + now.r * Math.sin(now.p) * Math.sin(now.a), Math.max(.4, now.t.y + now.r * Math.cos(now.p)), now.t.z + now.r * Math.sin(now.p) * Math.cos(now.a)); cam.lookAt(now.t);
    if (!held) for (const p of pulses) { p[2] = (p[2] + dt * .16) % 1; p[1].getPointAt(p[2], p[0].position); }
    gl.render(scene, cam);
    for (const l of labels) { tmp.copy(l.p).project(cam); const vis = l.views.split(' ').includes(view) && (W > 340 || view !== 'shelter' || l.k === picked); l.e.style.opacity = vis ? 1 : 0; const half = l.e.offsetWidth / 2 + 4; l.e.style.transform = `translate(${Math.max(half, Math.min(W - half, (tmp.x + 1) / 2 * W))}px,${Math.max(14, (1 - tmp.y) / 2 * Hh)}px) translate(-50%,-50%)`; }
    if (still && !want) { on = false; return; }
    requestAnimationFrame(frame);
  }
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }).observe(root);
  new ResizeObserver(size).observe(root);

  /* input: drag turns, a tap selects */
  const ray = new T.Raycaster(); let d0 = null, moved = false;
  cv.addEventListener('pointerdown', e => { d0 = [e.clientX, e.clientY, now.a, now.p]; moved = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!d0) return; const dx = e.clientX - d0[0], dy = e.clientY - d0[1]; if (!moved && Math.hypot(dx, dy) < 5) return; moved = true; idle = false; want = null; now.a = d0[2] - dx * .008; now.p = Math.max(.25, Math.min(1.5, d0[3] - dy * .006)); wake(); });
  cv.addEventListener('pointerup', e => {
    if (d0 && !moved && site) { const b = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const h = ray.intersectObjects(site.children, true).find(i => i.object.userData.k); const k = h ? h.object.userData.k : null; pick(k); onpick(k); }
    d0 = null;
  });
  cv.addEventListener('pointercancel', () => { d0 = null; });
  cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); want = null; now.r = Math.max(5, Math.min(60, now.r * Math.exp(e.deltaY * .003))); wake(); }, { passive: false });
  root.querySelector('.s3-v').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); };
  root.querySelector('input').onchange = e => { showBeams = e.target.checked; for (const b of beams) b.visible = showBeams; wake(); };

  function theme(dark) { X.ground.color.set(dark ? '#2b3230' : '#dfe5e1'); X.pad.color.set(dark ? '#4a5157' : '#c3c9ce'); X.steel.color.set(dark ? '#98a2aa' : '#a3acb4'); X.edge.color.set(dark ? '#9fb9c6' : '#6f8794'); hemi.intensity = dark ? 1.3 : 2.1; sun.intensity = dark ? 1.9 : 2.4; wake(); }
  return { root, show, pick, theme, go, hold(b) { held = b; }, mount(host) { if (root.parentNode !== host) { host.replaceChildren(root); W = 0; } size(); wake(); } };
}
