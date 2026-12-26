// Geometry of the crude / vacuum unit. Units are metres, Y is up, +X is plant east, -Z is plant north.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const STREAMS = {
  crude:  { name: 'Crude oil', color: 0x6b3f1d, path: 'Battery limit, cold preheat, desalters, hot preheat, preflash drum, atmospheric heater, C-101' },
  ovhd:   { name: 'Naphtha and overhead', color: 0xe0a100, path: 'C-101 top, air coolers, reflux drum, then reflux to C-101 and naphtha through the stabiliser' },
  lpg:    { name: 'LPG', color: 0x35b5a2, path: 'Stabiliser top, condenser, reflux drum, then reflux and product' },
  kero:   { name: 'Kerosene', color: 0x1f8fd1, path: 'C-101 side draw, stripper C-102, E-101, air cooler, trim cooler, battery limit' },
  lgo:    { name: 'Light gas oil', color: 0x2e9e5b, path: 'C-101 side draw, stripper C-103, E-104, air cooler, trim cooler, battery limit' },
  hgo:    { name: 'Heavy gas oil', color: 0x0f6b63, path: 'C-101 side draw, stripper C-104, E-108, air cooler, trim cooler, battery limit' },
  pa:     { name: 'Pumparounds', color: 0x8a5cc2, path: 'Drawn from C-101, cooled against crude, returned higher up' },
  ar:     { name: 'Atmospheric residue', color: 0xc2410c, path: 'C-101 bottom, vacuum heater, C-201 flash zone' },
  vov:    { name: 'Vacuum overhead', color: 0x7fb7c9, path: 'C-201 top, three ejector stages, hotwell' },
  lvgo:   { name: 'Light vacuum gas oil', color: 0xd6578f, path: 'C-201 upper draw, E-102, air cooler, then return and product' },
  hvgo:   { name: 'Heavy vacuum gas oil', color: 0xa3174f, path: 'C-201 lower draw, E-109, E-105, then return and product' },
  vr:     { name: 'Vacuum residue', color: 0x2b2b30, path: 'C-201 bottom, E-110, E-107, steam generator, cooler, battery limit' },
  util:   { name: 'Steam, fuel gas and water', color: 0x9aa3a8, path: 'Stripping, motive and reboiler steam, burner fuel, desalter and cooling water' },
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildPlant() {
  const root = new THREE.Group(); root.name = 'Crude_and_vacuum_distillation_unit';
  const std = (name, color, metalness, roughness, o = {}) =>
    Object.assign(new THREE.MeshStandardMaterial({ color, metalness, roughness, ...o }), { name });
  const M = {
    shell: std('Insulated cladding', 0xd3d7d8, .55, .38, { side: THREE.DoubleSide }),
    vessel: std('Vessel cladding', 0xcfd3d4, .55, .4),
    band: std('Cladding bands', 0x9da4a7, .6, .4),
    steel: std('Structural steel', 0x77858c, .3, .6),
    grate: std('Grating', 0x8b9599, .4, .7),
    rail: std('Handrail', 0xf2b705, .1, .55),
    conc: std('Concrete', 0xb9b5aa, 0, .95),
    pave: std('Paving', 0xa9a79e, 0, 1),
    road: std('Road', 0x5a5d5e, 0, 1),
    grav: std('Gravel', 0xc3b99f, 0, 1),
    line: std('Road marking', 0xf1efe6, 0, .9),
    heater: std('Heater casing', 0xb4aa98, .35, .6),
    rib: std('Buckstays', 0x8d8475, .35, .6),
    stack: std('Stack', 0xc9c6bf, .3, .6),
    red: std('Stack marking', 0xc8321f, .1, .6),
    motor: std('Motors', 0x1f5f8b, .3, .5),
    pump: std('Pump casings', 0x4d6470, .4, .5),
    dark: std('Dark steel', 0x3a4145, .5, .5),
    bundle: std('Finned bundles', 0xaab4b8, .7, .35),
    tray: std('Trays', 0xe39a3b, .5, .45, { side: THREE.DoubleSide }),
    pack: std('Structured packing', 0x4f9fc4, .4, .6),
    wall: std('Building wall', 0xe2ddd0, 0, .9),
    glass: std('Glass', 0x37515e, .5, .2),
    vest: std('Coverall', 0xe8590c, 0, .8),
    hat: std('Hard hat', 0xffffff, 0, .5),
  };
  const equipment = {}, obstacles = [], paths = [];

  // ---------- small geometry kit ----------
  const norm = g => { g.deleteAttribute('uv'); return g.index ? g : mergeVertices(g); };
  class Part {
    constructor(name) { this.name = name; this.b = new Map(); }
    add(g, m) { if (!this.b.has(m)) this.b.set(m, []); this.b.get(m).push(norm(g)); return this; }
    box(m, x, y, z, w, h, d) { return this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), m); }
    vcyl(m, x, y0, y1, z, r, r2 = r, n = 32) { return this.add(new THREE.CylinderGeometry(r2, r, y1 - y0, n).translate(x, (y0 + y1) / 2, z), m); }
    rod(m, a, b, r, n = 8) {
      const d = b.clone().sub(a), L = d.length();
      const g = new THREE.CylinderGeometry(r, r, L, n);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
      return this.add(g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), m);
    }
    beam(m, a, b, w = .25, h = .3) {
      const d = b.clone().sub(a), L = d.length();
      const g = new THREE.BoxGeometry(w, h, L);
      g.applyMatrix4(new THREE.Matrix4().lookAt(b, a, Math.abs(d.y) > .9 * L ? V(1, 0, 0) : V(0, 1, 0)));
      return this.add(g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), m);
    }
    lathe(m, x, y, z, pts, n = 48) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n).translate(x, y, z), m); }
    ring(m, x, y, z, r, t = .06) { return this.add(new THREE.TorusGeometry(r, t, 6, 48).rotateX(Math.PI / 2).translate(x, y, z), m); }
    done(parent = root) {
      const g = new THREE.Group(); g.name = this.name;
      for (const [m, list] of this.b) {
        const mesh = new THREE.Mesh(mergeGeometries(list), m);
        mesh.name = this.name + ' ' + m.name; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
      }
      parent.add(g); return g;
    }
  }
  const head = (r, dir, y) => Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return dir > 0 ? [r * Math.cos(a), y + r / 2 * Math.sin(a)] : [r * Math.sin(a), y - r / 2 * Math.cos(a)]; });
  const register = (tag, group, info) => { group.userData.tag = tag; equipment[tag] = { tag, node: group, ...info }; };

  // Horizontal vessel along X or Z, on two saddles
  function hvessel(p, m, x, y, z, r, L, axis = 'x', saddleY = 0) {
    const pts = [...head(r, -1, -L / 2), ...head(r, 1, L / 2)];
    const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), 40);
    axis === 'x' ? g.rotateZ(-Math.PI / 2) : g.rotateX(Math.PI / 2);
    p.add(g.translate(x, y, z), m);
    for (const s of [-.32, .32]) {
      const w = axis === 'x' ? [.4, 1.7 * r] : [1.7 * r, .4], h = y - r * .5 - saddleY;
      p.box(M.conc, x + (axis === 'x' ? s * L : 0), saddleY + h / 2, z + (axis === 'z' ? s * L : 0), w[0], h, w[1]);
    }
    const n = Math.round(L / 2.4);
    for (let i = 0; i <= n; i++) {
      const t = new THREE.TorusGeometry(r + .01, .035, 6, 40), o = -L / 2 + i * L / n;
      axis === 'x' ? t.rotateY(Math.PI / 2).translate(x + o, y, z) : t.translate(x, y, z + o);
      p.add(t, M.band);
    }
    obstacles.push({ type: axis + 'cyl', x, y, z, r, L: L + r, name: p.name });
  }

  // Partial ring platform with handrail. a0..a1 in radians, 0 = east, PI/2 = south (+Z)
  function platform(p, x, y, z, r, w, a0, a1) {
    const s = new THREE.Shape(); s.absarc(0, 0, r + w, a0, a1, false); s.absarc(0, 0, r + .05, a1, a0, true);
    p.add(new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false, curveSegments: 28 }).rotateX(Math.PI / 2).translate(x, y, z), M.grate);
    const n = Math.max(3, Math.round((a1 - a0) * (r + w) / 1.6));
    const at = (a, rr, yy) => V(x + rr * Math.cos(a), yy, z + rr * Math.sin(a));
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      p.rod(M.rail, at(a, r + w - .06, y), at(a, r + w - .06, y + 1.1), .028, 5);
      if (i % 2 === 0) p.rod(M.steel, at(a, r, y - 1.1), at(a, r + w * .9, y - .1), .06, 5);
    }
    for (const h of [.55, 1.1]) p.add(new THREE.TorusGeometry(r + w - .06, .028, 5, 48, a1 - a0).rotateX(Math.PI / 2).rotateY(-a0).translate(x, y + h, z), M.rail);
    for (const a of [a0, a1]) p.rod(M.rail, at(a, r + .1, y + 1.1), at(a, r + w - .06, y + 1.1), .028, 5);
  }
  function ladder(p, x, z, a, r, y0, y1) {
    const rx = Math.cos(a), rz = Math.sin(a), tx = -rz, tz = rx, P = (s, o, y) => V(x + rx * (r + o) + tx * s, y, z + rz * (r + o) + tz * s);
    p.rod(M.rail, P(-.25, .3, y0), P(-.25, .3, y1 + 1.1), .035, 5).rod(M.rail, P(.25, .3, y0), P(.25, .3, y1 + 1.1), .035, 5);
    for (let y = y0 + .3; y < y1; y += .45) p.rod(M.rail, P(-.25, .3, y), P(.25, .3, y), .018, 4);
    for (let y = y0 + 2.3; y < y1 + 1; y += 1.1) {
      const hoop = [P(-.35, .3, y), P(-.35, .8, y), P(0, 1.05, y), P(.35, .8, y), P(.35, .3, y)];
      for (let i = 0; i < 4; i++) p.rod(M.rail, hoop[i], hoop[i + 1], .02, 4);
    }
    if (y1 - y0 > 3) for (const [s, o] of [[-.35, .8], [0, 1.05], [.35, .8]]) p.rod(M.rail, P(s, o, y0 + 2.3), P(s, o, y1 + 1), .016, 4);
  }
  // Rectangular deck with handrails
  function deck(p, x0, x1, z0, z1, y, rails = true) {
    p.box(M.grate, (x0 + x1) / 2, y - .05, (z0 + z1) / 2, x1 - x0, .1, z1 - z0);
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    c.forEach(([x, z], i) => {
      const [u, w] = c[(i + 1) % 4], L = Math.hypot(u - x, w - z), n = Math.round(L / 1.8);
      p.beam(M.steel, V(x, y - .25, z), V(u, y - .25, w), .18, .3);
      if (!rails) return;
      for (const h of [.55, 1.1]) p.rod(M.rail, V(x, y + h, z), V(u, y + h, w), .028, 5);
      for (let k = 0; k < n; k++) p.rod(M.rail, V(x + (u - x) * k / n, y, z + (w - z) * k / n), V(x + (u - x) * k / n, y + 1.1, z + (w - z) * k / n), .028, 5);
    });
  }

  // ---------- columns ----------
  const internals = new THREE.Group(); internals.name = 'Column internals'; root.add(internals);
  function column(tag, o) {
    const p = new Part(tag), { x, z, skirt, sections } = o;
    const first = sections[0], last = sections.at(-1);
    p.lathe(M.shell, x, 0, z, [...head(first[1], -1, first[0]), ...sections.map(s => [s[1], s[0]]), ...head(last[1], 1, last[0])], 64);
    p.vcyl(M.vessel, x, .4, first[0], z, first[1] + .25, first[1] + .02, 48);
    p.add(new THREE.CylinderGeometry(first[1] + .9, first[1] + .9, .5, 8).translate(x, .25, z), M.conc);
    const rAt = y => { for (let i = 1; i < sections.length; i++) if (y <= sections[i][0]) { const [a, b] = [sections[i - 1], sections[i]]; return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return last[1]; };
    // platforms sit on the north-west side, so pipes can run down the south and east sides
    let prev = 0;
    o.platforms.forEach((y, i) => {
      const r = rAt(y), w = o.pw || 1.5; platform(p, x, y, z, r, w, Math.PI * .98, Math.PI * 1.75);
      ladder(p, x, z, Math.PI * (i % 2 ? 1.22 : 1.48), Math.max(rAt(y), rAt(prev)) + .1, prev, y);
      const a = Math.PI * 1.35; // manway at each platform
      p.rod(M.vessel, V(x + Math.cos(a) * (r - .2), y + 1.1, z + Math.sin(a) * (r - .2)), V(x + Math.cos(a) * (r + .35), y + 1.1, z + Math.sin(a) * (r + .35)), .33, 20);
      p.rod(M.dark, V(x + Math.cos(a) * (r + .35), y + 1.1, z + Math.sin(a) * (r + .35)), V(x + Math.cos(a) * (r + .47), y + 1.1, z + Math.sin(a) * (r + .47)), .45, 20);
      prev = y;
    });
    const top = last[0] + last[1] / 2; // davit for lifting internals
    p.rod(M.rail, V(x - last[1] * .8, last[0], z - last[1] * .5), V(x - last[1] * .8, top + 2.4, z - last[1] * .5), .09).rod(M.rail, V(x - last[1] * .8, top + 2.4, z - last[1] * .5), V(x - last[1] - 1.6, top + 2.4, z - last[1] * .9), .08);
    for (let i = 1; i < sections.length; i++) obstacles.push({ type: 'vcyl', x, z, r: Math.min(sections[i - 1][1], sections[i][1]), y0: sections[i - 1][0], y1: sections[i][0], name: tag });
    const q = new Part(tag + ' internals');
    for (const y of o.trays || []) { // each tray leaves a downcomer gap on alternating sides
      const s = new THREE.Shape(), r = rAt(y) - .06, side = (q.n = (q.n || 0) + 1) % 2 ? 0 : Math.PI;
      s.absarc(0, 0, r, side + .55, side + Math.PI * 2 - .55, false);
      q.add(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false, curveSegments: 32 }).rotateX(Math.PI / 2).translate(x, y, z), M.tray);
      const c = r * Math.cos(.55) * Math.cos(side); q.box(M.tray, x + c, y - .3, z, .04, .5, 2 * r * Math.sin(.55));
    }
    for (const [a, b] of o.beds || []) {
      const r = rAt(a) - .08; q.vcyl(M.pack, x, a, b, z, r, r, 48);
      q.vcyl(M.tray, x, a - .18, a - .06, z, r, r, 48); // support grid
      q.box(M.tray, x, b + .6, z, 2 * r - .2, .12, .3); // distributor
      for (let k = -3; k <= 3; k++) q.box(M.tray, x + k * r / 3.8, b + .52, z, .1, .1, 2 * Math.sqrt(r * r - (k * r / 3.8) ** 2) - .3);
    }
    q.done(internals);
    register(tag, p.done(), { ...o.info, center: [x, (last[0]) / 2, z], label: o.label || [x, top + 3.5, z], size: last[0] + 4 });
    return rAt;
  }
  const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));

  const A = { x: -14, z: -19 }, S = { x: -1, z: -19 }, C = { x: 32, z: -19 };
  column('C-101', { ...A, platforms: [12.6, 19, 26.5, 34, 41.5, 47.5], pw: 1.6,
    sections: [[5, 2.8], [11.5, 2.8], [13.8, 4.4], [48, 4.4]],
    trays: [...span(6.4, 11, 6), ...span(17.2, 19.6, 4), ...span(20.6, 27.8, 11), ...span(28.8, 34.4, 9), ...span(35.4, 47, 17)],
    info: { name: 'Atmospheric distillation column', short: 'Atmospheric column', group: 'Atmospheric section', text: 'Splits hot, partly vaporised crude into naphtha, kerosene, two gas oils and residue. Vapour rises from the flash zone through the trays while reflux and two pumparounds take heat out.',
      data: [['Diameter', '8.8 m, 5.6 m below the flash zone'], ['Height', '50.2 m to top head'], ['Internals', '47 trays'], ['Flash zone', '355 °C, 2.2 bar(a)'], ['Column top', '125 °C, 1.7 bar(a)']] } });
  for (const [tag, x, prod, short] of [['C-104', -4.5, 'heavy gas oil', 'HGO stripper'], ['C-103', 0, 'light gas oil', 'LGO stripper'], ['C-102', 4.5, 'kerosene', 'Kerosene stripper']])
    column(tag, { x, z: S.z, label: [x, 19.4 + x / 1.5, S.z], platforms: [9.4, 14], pw: 1, sections: [[5, 1.2], [14.6, 1.2]], trays: span(6.4, 11.4, 6),
      info: { name: prod[0].toUpperCase() + prod.slice(1) + ' stripper', short, group: 'Atmospheric section', text: `Steam rises through six trays and strips light ends out of the ${prod} drawn from C-101. The vapour goes back to C-101 just above the draw.`,
        data: [['Diameter', '2.4 m'], ['Height', '15.2 m to top head'], ['Internals', '6 trays'], ['Stripping medium', 'Low-pressure steam']] } });
  column('C-301', { x: 18, z: 29, platforms: [11, 22, 31.4], pw: 1.2, sections: [[5, 1.6], [33, 1.6]], trays: [...span(8.6, 17, 14), ...span(18.8, 31, 20)],
    info: { name: 'Naphtha stabiliser', short: 'Naphtha stabiliser', group: 'Naphtha stabiliser', text: 'Distils LPG and lighter gas out of raw naphtha at higher pressure, so the naphtha can be stored without boiling off. LPG leaves the top and stabilised naphtha the bottom.',
      data: [['Diameter', '3.2 m'], ['Height', '33.8 m to top head'], ['Internals', '34 trays'], ['Column top', '60 °C, about 9 bar(a)'], ['Column bottom', '180 °C']] } });
  column('V-103', { x: 3.5, z: 23, platforms: [11.6], pw: 1.2, sections: [[4.5, 2], [12, 2]],
    info: { name: 'Preflash drum', short: 'Preflash drum', group: 'Feed and preheat', text: 'Lets the lightest part of the hot crude flash off as vapour, which goes straight to C-101. That unloads the charge heater and the last exchangers.',
      data: [['Size', '4.0 × 7.5 m'], ['Temperature', 'About 195 °C']] } });
  column('C-201', { ...C, platforms: [14, 19.5, 24.5, 30.5, 36.2, 41.6], pw: 1.7,
    sections: [[7, 2.8], [12.6, 2.8], [15.4, 5.5], [32, 5.5], [34.4, 3.6], [42, 3.6]],
    beds: [[19.6, 21.6], [24.3, 28.4], [36.9, 39.6]], trays: span(8.6, 12.4, 4),
    info: { name: 'Vacuum distillation column', short: 'Vacuum column', group: 'Vacuum section', text: 'Distils atmospheric residue under deep vacuum, so heavy gas oil boils off below its cracking temperature. The wide middle handles the very large vapour volume, and packing keeps pressure drop low.',
      data: [['Diameter', '11.0 m middle, 7.2 m top, 5.6 m bottom'], ['Height', '43.8 m to top head'], ['Internals', '3 packed beds, 4 bottom trays'], ['Flash zone', '400 °C, about 25 mmHg abs'], ['Column top', '65 °C, about 10 mmHg abs']] } });

  // ---------- fired heaters ----------
  function stack(p, x, z, y0, y1, r) {
    p.vcyl(M.stack, x, y0, y1, z, r * 1.12, r, 32);
    for (const f of [.7, .88]) { const y = y0 + (y1 - y0) * f; p.vcyl(M.red, x, y, y + 2.4, z, r * 1.08, r * 1.05, 32); }
    p.ring(M.dark, x, y1, z, r, .1);
    const y = y0 + (y1 - y0) * .55; platform(p, x, y, z, r * 1.12, 1.2, 0, Math.PI * 2); ladder(p, x, z, Math.PI * 1.5, r * 1.12, y0, y);
  }
  { // H-101 cabin heater
    const p = new Part('H-101'), x = -46, L = 24, W = 8.4;
    for (const z of [-26, -38]) {
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) p.box(M.conc, x - L / 2 + .5 + i * (L - 1) / 5, 1.1, z + s * (W / 2 - .5), .7, 2.2, .7);
    p.box(M.heater, x, 8.2, z, L, 12, W).box(M.rib, x, 2.3, z, L + .4, .3, W + .4);
    const sh = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [1.9, 2.6], [-1.9, 2.6]].map(q => new THREE.Vector2(...q)));
    p.add(new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - L / 2, 14.2, z), M.heater);
    p.box(M.heater, x, 19.6, z, L, 5.6, 3.8).box(M.rib, x, 22.5, z, L + .3, .25, 4.1);
    for (let i = 0; i <= 10; i++) { const u = x - L / 2 + i * L / 10; for (const s of [-1, 1]) p.box(M.rib, u, 8.2, z + s * (W / 2 + .1), .22, 12, .22).box(M.rib, u, 19.6, z + s * 2, .18, 5.6, .18); }
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const u = x - 10.8 + i * 2.4; p.vcyl(M.dark, u, 1.35, 2.2, z + s * 2.2, .34, .42, 14); if (i % 2) p.box(M.dark, u, 5, z + s * (W / 2 + .06), .4, .5, .16); }
    for (const y of [3.6, 11.5]) { deck(p, x - L / 2, x + L / 2, z + W / 2 + .1, z + W / 2 + 1.4, y); deck(p, x - L / 2, x + L / 2, z - W / 2 - 1.4, z - W / 2 - .1, y); }
    ladder(p, x - 7, z + W / 2 + 1.2, Math.PI / 2, 0, 0, 3.6); ladder(p, x - 7, z + W / 2 + 1.2, Math.PI / 2, 0, 3.6, 11.5);
    p.add(new THREE.CylinderGeometry(1.7, 2.7, 3, 4, 1).rotateY(Math.PI / 4).translate(x - 3, 24.1, z), M.heater);
    stack(p, x - 3, z, 25.4, 65, 1.45);
    obstacles.push({ type: 'box', x, y: 8.2, z, w: L, h: 12, d: W, name: 'H-101' }, { type: 'box', x, y: 19.6, z, w: L, h: 5.6, d: 3.8, name: 'H-101' });
    }
    register('H-101', p.done(), { name: 'Atmospheric charge heater', short: 'Atmospheric heater', group: 'Atmospheric section', center: [x, 14, -32], label: [x + 6, 26, -30], size: 50,
      text: 'Fired heater with two parallel cabin cells. Preheated crude enters the convection section at the top, then the radiant tubes, and leaves partly vaporised for C-101.',
      data: [['Radiant box', 'Two cells, each 24 × 8.4 × 12 m'], ['Stack height', '65 m, one per cell'], ['Crude in and out', '270 to 365 °C'], ['Burners', '40, fuel gas'], ['Duty', 'About 130 MW, estimated'], ['Setback', '15 m or more from C-101 and the rack']] });
  }
  { // H-201 vertical cylindrical heater
    const p = new Part('H-201'), x = 62, z = -27, R = 5.8;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.box(M.conc, x + 5.2 * Math.cos(a), 1.1, z + 5.2 * Math.sin(a), .7, 2.2, .7); }
    p.vcyl(M.rib, x, 2.2, 2.5, z, R + .2).vcyl(M.heater, x, 2.5, 16, z, R, R, 48).vcyl(M.heater, x, 16, 18.4, z, R, 2.4, 48).box(M.heater, x, 20.9, z, 4.4, 5, 4.4).box(M.rib, x, 23.5, z, 4.7, .25, 4.7);
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; p.box(M.rib, x + (R + .08) * Math.cos(a), 9.25, z + (R + .08) * Math.sin(a), .2, 13.5, .2); }
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; p.vcyl(M.dark, x + 3.2 * Math.cos(a), 1.35, 2.2, z + 3.2 * Math.sin(a), .34, .42, 14); }
    for (const y of [3.4, 10]) platform(p, x, y, z, R + .2, 1.2, -Math.PI * .4, Math.PI * .85);
    ladder(p, x, z, 0, R + .2, 0, 3.4); ladder(p, x, z, .35, R + .2, 3.4, 10);
    p.vcyl(M.heater, x, 23.6, 26, z, 2.2, 1.1, 32); stack(p, x, z, 26, 54, 1);
    obstacles.push({ type: 'vcyl', x, z, r: R, y0: 2.5, y1: 16, name: 'H-201' }, { type: 'box', x, y: 20.9, z, w: 4.4, h: 5, d: 4.4, name: 'H-201' });
    register('H-201', p.done(), { name: 'Vacuum heater', short: 'Vacuum heater', group: 'Vacuum section', center: [x, 14, z], label: [x + 3, 26.5, z], size: 38,
      text: 'Vertical cylindrical fired heater. Raises atmospheric residue to flash temperature quickly, since time at temperature lays down coke in the tubes.',
      data: [['Radiant section', '11.6 m diameter, 13.5 m tall'], ['Stack height', '54 m'], ['Duty', 'About 45 MW, estimated'], ['Residue in and out', '345 to 415 °C'], ['Burners', '10, fuel gas']] });
  }

  // ---------- pipe rack ----------
  const L1 = 6, L2 = 8.8, T1 = 7.6, T2 = 10.3, TOP = 11.5;
  {
    const p = new Part('Pipe rack'), xs = Array.from({ length: 20 }, (_, i) => -57 + 6 * i);
    for (const x of xs) {
      for (const z of [-6, 6]) p.beam(M.steel, V(x, 0, z), V(x, x > -48 && x < 46 ? TOP : 9.4, z), .32, .32).box(M.conc, x, .2, z, .8, .4, .8);
      for (const y of [L1, L2]) p.beam(M.steel, V(x, y - .18, -6), V(x, y - .18, 6), .26, .34);
      if (x > -48 && x < 46) p.beam(M.steel, V(x, TOP, -6.6), V(x, TOP, 6.6), .28, .4);
    }
    for (const z of [-6, 6]) {
      for (const y of [L1, L2]) p.beam(M.steel, V(-57, y - .18, z), V(57, y - .18, z), .2, .3);
      p.beam(M.steel, V(-45, TOP, z), V(45, TOP, z), .24, .36);
      for (let i = 1; i < 19; i += 5) p.beam(M.steel, V(xs[i], .4, z), V(xs[i + 1], L1 - .3, z), .14, .14);
    }
    register('Rack', p.done(), { name: 'Main pipe rack', short: 'Pipe rack', group: 'Shared', center: [0, 8, 0], label: [-39, 11, 0], size: 90, text: 'Two pipe levels run the length of the unit, with pumps underneath and air coolers on top. Heaters stand at the two ends, well clear of the columns.', data: [['Length', '114 m, 6 m bays'], ['Width', '12 m'], ['Pipe levels', '6.0 m and 8.8 m'], ['Cooler deck', '11.5 m']] });
  }
  // ---------- air coolers on the rack ----------
  function airCooler(tag, x0, bays, info) {
    const p = new Part(tag);
    for (let i = 0; i < bays; i++) {
      const x = x0 + 3 + 6 * i;
      p.box(M.bundle, x, 14.3, 0, 5.6, .45, 12.8);
      for (let k = -6; k <= 6; k++) p.box(M.band, x + k * .43, 14.56, 0, .06, .08, 12.6);
      p.box(M.dark, x, 14.3, -6.6, 5.6, .7, .45).box(M.dark, x, 14.3, 6.6, 5.6, .7, .45);
      for (const s of [-1, 1]) {
        p.add(new THREE.CylinderGeometry(3.75, 2.05, 1, 4, 1, true).rotateY(Math.PI / 4).scale(1, 1, 1).translate(x, 13.55, s * 3.2), M.shell);
        p.add(new THREE.CylinderGeometry(1.95, 1.95, .6, 32, 1, true).translate(x, 12.8, s * 3.2), M.shell);
        for (let b = 0; b < 4; b++) p.add(new THREE.BoxGeometry(1.75, .04, .34).rotateX(.3).translate(.95, 0, 0).rotateY(b * Math.PI / 2).translate(x, 12.8, s * 3.2), M.dark);
        p.vcyl(M.motor, x, 11.9, 12.7, s * 3.2, .28, .28, 14);
        for (const dx of [-2.8, 2.8]) p.beam(M.steel, V(x + dx, TOP, s * 6.2), V(x + dx, 14.1, s * 6.2), .16, .16);
      }
      obstacles.push({ type: 'box', x, y: 13.6, z: 0, w: 5.6, h: 2, d: 12.6, name: tag });
    }
    register(tag, p.done(), { ...info, center: [x0 + 3 * bays, 13, 0], label: [x0 + 3 * bays, 16.5, 0], size: bays * 6 + 6 });
  }
  airCooler('AC-101', -45, 10, { name: 'Atmospheric overhead condensers', short: 'Overhead condensers', group: 'Atmospheric section', text: 'Fan-cooled bays that condense the C-101 overhead vapour. Sitting on the rack saves plot space and drains by gravity to the reflux drum.', data: [['Bays', '10, two fans each'], ['Bundle length', '12.8 m'], ['In and out', '125 to 50 °C']] });
  [['AC-102', 'Kerosene'], ['AC-103', 'Light gas oil'], ['AC-104', 'Heavy gas oil'], ['AC-105', 'Light vacuum gas oil']].forEach(([tag, prod], i) => airCooler(tag, 21 + 6 * i, 1, { name: prod + ' air cooler', short: tag === 'AC-103' ? 'Product coolers' : undefined, minor: tag !== 'AC-103', group: 'Product cooling', text: `Fan-cooled bay that takes ${prod.toLowerCase()} down to about 60 °C, ahead of its water trim cooler.`, data: [['Bays', '1, two fans'], ['Outlet', 'About 60 °C']] }));

  // ---------- pumps: duty and spare under the rack ----------
  function pumps(tag, x, s, name, stream, dS, dD, group, text) {
    const p = new Part(tag);
    for (const dx of [-.9, .9]) {
      const u = x + dx;
      p.box(M.conc, u, .22, s * 2.7, 1, .44, 3.2).box(M.dark, u, .5, s * 2.7, .8, .12, 3);
      p.rod(M.pump, V(u, 1.05, s * 3.4), V(u, 1.05, s * 3.95), .44, 20).rod(M.pump, V(u, 1.05, s * 3), V(u, 1.05, s * 3.4), .2, 12);
      p.rod(M.rail, V(u, 1.05, s * 2.5), V(u, 1.05, s * 3), .17, 12).rod(M.motor, V(u, 1.05, s * 1.4), V(u, 1.05, s * 2.5), .38, 20).box(M.motor, u + .36, 1.2, s * 1.9, .3, .3, .4);
      pipe(stream, dS * .8, [V(u, 1.05, s * 3.9), V(u, 1.05, s * 7)], { local: true });
      pipe(stream, dD * .8, [V(u, 1.4, s * 3.7), V(u, 3.2, s * 3.7)], { local: true });
      p.vcyl(M.dark, u, 2.2, 2.6, s * 3.7, dD * .75, dD * .75, 14).add(new THREE.TorusGeometry(.2, .025, 6, 18).rotateY(Math.PI / 2).translate(u + dD * .75 + .28, 2.4, s * 3.7), M.red).rod(M.dark, V(u, 2.4, s * 3.7), V(u + dD * .75 + .28, 2.4, s * 3.7), .03);
    }
    pipe(stream, dS, [V(x - .9, 1.05, s * 7), V(x + .9, 1.05, s * 7)], { local: true });
    pipe(stream, dD, [V(x - .9, 3.2, s * 3.7), V(x + .9, 3.2, s * 3.7)], { local: true });
    register(tag, p.done(), { name, group, minor: true, center: [x, 1.5, s * 3], label: [x, 3.6, s * 5], size: 9, text, data: [['Arrangement', 'One duty, one spare'], ['Type', 'Horizontal centrifugal']] });
    return { suck: V(x - .9, 1.05, s * 7), D: x + .4, z: s * 7.7, s };
  }

  // ---------- piping ----------
  const pipeParts = {}; for (const k in STREAMS) { pipeParts[k] = new Part('Piping ' + STREAMS[k].name); M['p_' + k] = std('Pipe ' + STREAMS[k].name, STREAMS[k].color, .25, .45); }
  function pipe(stream, dia, pts, o = {}) {
    pts = pts.filter((q, i) => !i || q.distanceTo(pts[i - 1]) > .02);
    const r = dia / 2, m = M['p_' + stream], part = pipeParts[stream], n = dia > .7 ? 28 : 14;
    const cut = pts.map((q, i) => i && i < pts.length - 1 ? Math.min(dia * 1.5, q.distanceTo(pts[i - 1]) * .49, q.distanceTo(pts[i + 1]) * .49) : 0);
    const line = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const d = pts[i + 1].clone().sub(pts[i]).normalize();
      const a = pts[i].clone().addScaledVector(d, cut[i]), b = pts[i + 1].clone().addScaledVector(d, -cut[i + 1]);
      if (a.distanceTo(b) > .01) part.rod(m, a, b, r, n);
      line.push(a, b);
      if (cut[i + 1]) {
        const e = pts[i + 2].clone().sub(pts[i + 1]).normalize(), c = pts[i + 1].clone().addScaledVector(e, cut[i + 1]);
        const curve = new THREE.QuadraticBezierCurve3(b, pts[i + 1], c);
        part.add(new THREE.TubeGeometry(curve, 8, r, n), m); line.push(curve.getPoint(.5));
      }
    }
    for (const [q, w] of [[pts[0], pts[1]], [pts.at(-1), pts.at(-2)]]) { const d = w.clone().sub(q).normalize(); part.rod(M.dark, q.clone().addScaledVector(d, .28), q.clone().addScaledVector(d, .4), r * 1.45, n); }
    paths.push({ stream, r, pts, line, local: !!o.local });
  }
  // Rack lanes: a run takes the first lane that is free over its whole length
  const lanes = [];
  for (const [y, t] of [[L1, T1], [L2, T2]]) for (let i = 0; i < 14; i++) lanes.push({ y, t, z: -5.2 + i * .8, used: [] });
  function lane(x0, x1, level, near = 0, fallback = true) {
    const [a, b] = [Math.min(x0, x1) - .8, Math.max(x0, x1) + .8];
    const l = lanes.filter(q => q.y === (level === 1 ? L1 : L2) && q.used.every(([c, d]) => b < c || a > d)).sort((p, q) => Math.abs(p.z - near) - Math.abs(q.z - near))[0];
    if (!l && fallback) return lane(x0, x1, 3 - level, near, false);
    if (!l) throw new Error('No free lane ' + x0 + ' ' + x1 + ' level ' + level);
    l.used.push([a, b]); return l;
  }
  const BL = 74;
  // from / to: arrays of points outside the rack; the run between them is routed through a lane
  function run(stream, dia, from, to, { level = 1, near = 0, extend } = {}) {
    const a = from.at(-1), b = to[0], l = lane(Math.min(a.x, b.x, extend ?? b.x), Math.max(a.x, b.x, extend ?? b.x), level, near), y = l.y + dia / 2;
    const pts = [...from, V(a.x, l.t, a.z), V(a.x, l.t, l.z), V(a.x, y, l.z)];
    if (b.x === BL) pts.push(V(BL, y, l.z));
    else pts.push(V(b.x, y, l.z), V(b.x, l.t, l.z), V(b.x, l.t, b.z), ...to);
    pipe(stream, dia, pts);
    if (extend !== undefined) pipe(stream, dia, [V(extend > b.x ? Math.max(b.x, a.x) : Math.min(b.x, a.x), y, l.z), V(extend, y, l.z)]);
    return { l, y };
  }
  const out = (p, dx = 0) => [V(p.D + dx, 3.2, p.s * 3.7), V(p.D + dx, 3.2, p.z)];
  const suct = (p, ...pts) => [...pts, V(p.suck.x, pts.at(-1).y, p.s * 8.5), V(p.suck.x, 1.05, p.s * 8.5), p.suck];
  const surf = (c, r, x) => c.z + Math.sqrt(r * r - (x - c.x) ** 2) - .15; // south face of a shell at x

  const G1 = 'Atmospheric section', G2 = 'Vacuum section', G0 = 'Feed and preheat';
  const P101 = pumps('P-101', -54, 1, 'Crude charge pumps', 'crude', .6, .5, G0, 'Lift raw crude from the tank farm header through the cold preheat train and desalters.');
  const P102 = pumps('P-102', -30, 1, 'Desalted crude booster pumps', 'crude', .6, .5, G0, 'Push desalted crude through the hot preheat train to the preflash drum.');
  const P103 = pumps('P-103', 12, 1, 'Reflux and naphtha pumps', 'ovhd', .4, .3, G1, 'Return reflux to the top of C-101 and send raw naphtha to the stabiliser.');
  const P104 = pumps('P-104', -24, -1, 'Atmospheric residue pumps', 'ar', .5, .4, G1, 'Take hot residue from the bottom of C-101 to the vacuum heater.');
  const P105 = pumps('P-105', -18, -1, 'Bottom pumparound pumps', 'pa', .45, .35, G1, 'Circulate the lower pumparound through E-106.');
  const P106 = pumps('P-106', -12, -1, 'Top pumparound pumps', 'pa', .45, .35, G1, 'Circulate the upper pumparound through E-103.');
  const P107 = pumps('P-107', 6, -1, 'Kerosene pumps', 'kero', .3, .25, G1, 'Send stripped kerosene to E-101 and its coolers.');
  const P108 = pumps('P-108', 0, -1, 'Light gas oil pumps', 'lgo', .3, .25, G1, 'Send stripped light gas oil to E-104.');
  const P109 = pumps('P-109', -6, -1, 'Heavy gas oil pumps', 'hgo', .3, .25, G1, 'Send stripped heavy gas oil to E-108.');
  const P201 = pumps('P-201', 12, -1, 'Hotwell pumps', 'vov', .25, .2, G2, 'Clear condensed oil and sour water from the hotwell.');
  const P202 = pumps('P-202', 24, -1, 'Vacuum residue pumps', 'vr', .4, .3, G2, 'Draw residue from C-201. The tall skirt gives them enough suction head despite the vacuum.');
  const P203 = pumps('P-203', 30, -1, 'Heavy vacuum gas oil pumps', 'hvgo', .45, .35, G2, 'Circulate heavy vacuum gas oil through E-109 and E-105.');
  const P204 = pumps('P-204', 36, -1, 'Light vacuum gas oil pumps', 'lvgo', .4, .3, G2, 'Circulate light vacuum gas oil through E-102 and its air cooler.');
  const P110 = pumps('P-110', 0, 1, 'Preflash bottoms pumps', 'crude', .65, .5, G0, 'Pump flashed crude from V-103 through the last exchangers to the charge heater.');
  const P301 = pumps('P-301', 36, 1, 'Stabiliser reflux and LPG pumps', 'lpg', .3, .2, 'Naphtha stabiliser', 'Return reflux to the stabiliser and send LPG product out.');

  // ---------- exchangers ----------
  function exchanger(tag, x, zc, name, group, text, data, o = {}) {
    const p = new Part(tag);
    for (const y of [1.6, 3.6]) {
      const g = new THREE.LatheGeometry([...head(.7, -1, -3), [.7, 1.9], [.9, 1.9], [.9, 2.15], [.76, 2.15], [.76, 3], [.94, 3], [.94, 3.2], [0, 3.2]].map(q => new THREE.Vector2(...q)), 28);
      p.add(g.rotateX(-Math.PI / 2).translate(x, y, zc), M.vessel); // channel end faces the rack
      for (const z of [zc - 1, zc + 2.4]) p.box(M.steel, x, y - .85, z, 1.1, .5, .25);
      obstacles.push({ type: 'zcyl', x, y, z: zc, r: .7, L: 6.4, name: tag });
    }
    for (const z of [zc - 1, zc + 2.4]) p.box(M.conc, x, .4, z, 1.2, .8, .6);
    for (const z of [zc - 2.6, zc + 1]) p.vcyl(M.vessel, x, 1.9, 3, z, .2, .2, 14);
    register(tag, p.done(), { name, group, minor: true, center: [x, 2.5, zc], label: [x, 5.6, zc], size: 11, text, ...o, data: [['Shells', '2 stacked, shown as one pair per service'], ...data] });
  }
  // Preheat train in process order: tag, x, z of shell centre, hot stream, crude temperatures
  for (const [t, x, z, hot, temp] of [
    ['E-101', -26, 24, 'kerosene', '30 to 50 °C'], ['E-102', -22, 24, 'light vacuum gas oil', '50 to 75 °C'], ['E-103', -26, 14, 'top pumparound', '75 to 105 °C'], ['E-104', -22, 14, 'light gas oil', '105 to 130 °C'],
    ['E-105', -17, 14, 'heavy vacuum gas oil', '130 to 155 °C'], ['E-106', -13, 14, 'bottom pumparound', '155 to 185 °C'], ['E-107', -13, 24, 'vacuum residue', '185 to 200 °C'],
    ['E-108', -8, 14, 'heavy gas oil', '195 to 210 °C'], ['E-109', -4, 14, 'heavy vacuum gas oil', '210 to 240 °C'], ['E-110', -4, 24, 'vacuum residue', '240 to 270 °C']])
    exchanger(t, x, z, 'Crude / ' + hot + ' exchanger', G0, 'Heats crude by cooling ' + hot + ', which saves fuel in the charge heater.', [['Crude in and out', temp]], t === 'E-107' ? { minor: false, short: 'Preheat exchangers', label: [x, 6.5, 27] } : {});
  for (const [t, x, prod, g] of [['E-111', 25.5, 'Kerosene'], ['E-112', 31.5, 'Light gas oil'], ['E-113', 37.5, 'Heavy gas oil'], ['E-202', 43.5, 'Light vacuum gas oil'], ['E-203', 48.5, 'Vacuum residue']])
    exchanger(t, x, 14, prod + (t === 'E-203' ? ' product cooler' : ' trim cooler'), 'Product cooling', `Cools ${prod.toLowerCase()} product ${t === 'E-203' ? 'with tempered water before it leaves the unit' : 'with cooling water to storage temperature'}.`, [['Outlet', t === 'E-203' ? 'About 150 °C' : 'About 40 to 45 °C']], t === 'E-112' ? { minor: false, short: 'Trim coolers', label: [x, 6.5, 16] } : {});
  const G3 = 'Naphtha stabiliser';
  exchanger('E-301', 9, 24, 'Stabiliser feed / bottoms exchanger', G3, 'Heats raw naphtha on its way to the stabiliser with the hot stabilised naphtha leaving it.', [['Feed in and out', '50 to 120 °C']]);
  exchanger('E-304', 29, 24, 'Stabilised naphtha cooler', G3, 'Cools stabilised naphtha with cooling water before storage.', [['Outlet', 'About 40 °C']]);
  const hotIn = (x, z = 11.4) => [V(x, 3.8, z)], hotOut = (x, dx = 1.65) => [V(x + .5, 1.55, 11.4), V(x + dx, 1.55, 11.4)];
  // second row, z = 24: lines come over the first row at x = via
  const hotIn2 = (x, via) => [V(via, 5, 21.4), V(x, 5, 21.4), V(x, 3.8, 21.4)], hotOut2 = (x, via) => [V(x + .5, 1.55, 21.4), V(x + 1.5, 1.55, 21.4), V(x + 1.5, 1.55, 20.2), V(x + 1.5, 5, 20.2), V(via, 5, 20.2)];

  // ---------- desalters, drums ----------
  { const p = new Part('D-101'); for (const z of [13.5, 22]) { hvessel(p, M.vessel, -47, 3.4, z, 2.1, 27); for (const dx of [-3, 0, 3]) p.box(M.dark, -47 + dx, 6.2, z, 1.6, 1.4, 1.1).vcyl(M.band, -47 + dx, 5.3, 5.7, z, .3); }
    deck(p, -52, -42, 16, 19.5, 5.2); for (const x of [-52, -42]) for (const z of [16, 19.5]) p.beam(M.steel, V(x, 0, z), V(x, 5, z), .2, .2); ladder(p, -47, 19.5, Math.PI / 2, -.2, 0, 5.2);
    register('D-101', p.done(), { name: 'Two-stage desalters', short: 'Desalters', group: G0, center: [-47, 3, 17.5], label: [-47, 9, 17.5], size: 38, text: 'Wash water dissolves salt from the crude, then high-voltage grids inside each drum help the water settle out. This protects the overhead system from acid corrosion.', data: [['Size', 'Two drums, 4.2 × 27 m'], ['Temperature', 'About 130 °C'], ['Wash water', '5 to 10% of crude'], ['Boxes on top', 'Grid transformers']] }); }
  { const p = new Part('V-101'); hvessel(p, M.vessel, 12, 7.6, 14, 1.9, 8, 'x', 5); deck(p, 6.5, 17.5, 11, 17, 5);
    for (const x of [6.7, 12, 17.3]) for (const z of [11.2, 16.8]) p.beam(M.steel, V(x, 0, z), V(x, 4.8, z), .3, .3).box(M.conc, x, .15, z, .8, .3, .8);
    p.beam(M.steel, V(6.7, .3, 16.8), V(12, 4.7, 16.8), .14, .14).beam(M.steel, V(12, .3, 16.8), V(17.3, 4.7, 16.8), .14, .14); ladder(p, 17.5, 14, 0, 0, 0, 5);
    register('V-101', p.done(), { name: 'Overhead reflux drum', short: 'Reflux drum', group: G1, center: [12, 6, 14], label: [12, 10.5, 14], size: 18, text: 'Separates condensed naphtha, sour water and gas. Raised on a structure to give the reflux pumps suction head.', data: [['Size', '3.8 × 8.0 m'], ['Conditions', '50 °C, 1.3 bar(a)']] }); }
  function kettle(tag, x, z, info) {
    const p = new Part(tag), g = new THREE.LatheGeometry([...head(1.15, -1, -3.4), [1.15, 1], [.6, 2.2], [.6, 2.6], [.8, 2.6], [.8, 2.8], [.66, 2.8], [.66, 3.6], [0, 3.6]].map(q => new THREE.Vector2(...q)), 32);
    p.add(g.rotateX(-Math.PI / 2).translate(x, 2.2, z), M.vessel); for (const d of [-.8, 2.4]) p.box(M.conc, x, .6, z + d, 1.8, 1.2, .5); obstacles.push({ type: 'zcyl', x, y: 2.2, z: z + 1.4, r: 1.15, L: 4, name: tag });
    register(tag, p.done(), { minor: true, center: [x, 2.2, z], label: [x, 5, z], size: 12, ...info });
  }
  kettle('E-201', 19.5, 14.6, { name: 'Vacuum residue steam generator', group: 'Product cooling', text: 'Kettle exchanger that makes steam from the last useful heat in the vacuum residue.', data: [['Residue in and out', '260 to 180 °C']] });
  kettle('E-302', 24.5, 30.6, { name: 'Stabiliser reboiler', group: G3, text: 'Kettle exchanger that boils the stabiliser bottoms with steam. The vapour returns to the column and stabilised naphtha overflows to E-301.', data: [['Heating medium', 'Medium-pressure steam'], ['Temperature', 'About 180 °C']] });
  { const p = new Part('V-301'); deck(p, 32.5, 40, 25.5, 32.5, 5); deck(p, 32.5, 40, 25.5, 32.5, 9.4);
    for (const x of [32.7, 39.8]) for (const z of [25.7, 32.3]) p.beam(M.steel, V(x, 0, z), V(x, 9.2, z), .3, .3).box(M.conc, x, .15, z, .8, .3, .8);
    p.beam(M.steel, V(32.7, .3, 32.3), V(39.8, 4.7, 32.3), .14, .14).beam(M.steel, V(39.8, 5, 32.3), V(32.7, 9, 32.3), .14, .14); ladder(p, 40, 27, 0, 0, 0, 5); ladder(p, 40, 30.8, 0, 0, 5, 9.4);
    hvessel(p, M.vessel, 36.2, 6.9, 29, 1.1, 5, 'x', 5); register('V-301', p.done(), { name: 'Stabiliser reflux drum', group: G3, minor: true, center: [36, 6.9, 29], label: [36, 8.8, 32], size: 14, text: 'Collects condensed LPG and feeds the reflux and product pumps.', data: [['Size', '2.2 × 5.0 m'], ['Conditions', '45 °C, about 9 bar(a)']] });
    const c = new Part('E-303'); hvessel(c, M.vessel, 36.2, 10.8, 29, .7, 5.4, 'x', 9.4); register('E-303', c.done(), { name: 'Stabiliser condenser', group: G3, minor: true, center: [36, 10.8, 29], label: [36, 13, 29], size: 12, text: 'Condenses LPG from the stabiliser overhead with cooling water, then drains by gravity to the drum below.', data: [['Outlet', 'About 45 °C']] }); }
  { const p = new Part('V-102'); hvessel(p, M.vessel, 48, 2.4, 27, 1.4, 7); p.vcyl(M.vessel, 46, 3.6, 5.6, 27, .3);
    register('V-102', p.done(), { name: 'Blowdown drum', group: 'Shared', minor: true, center: [48, 2.4, 27], label: [48, 5.8, 27], size: 14, text: 'Catches liquid from relief and drain headers before vapour goes to flare. The headers themselves are not modelled.', data: [['Size', '2.8 × 7.0 m']] }); }
  { const p = new Part('Substation'), x = 61, z = 30; p.box(M.conc, x, .4, z, 15, .8, 9).box(M.wall, x, 3, z, 14, 4.4, 8).box(M.dark, x, 5.35, z, 14.6, .3, 8.6);
    for (const dx of [-4.5, -1.5, 1.5]) p.box(M.glass, x + dx, 3.6, z - 4.02, 1.6, 1.1, .08); p.box(M.motor, x + 5, 2, z - 4.03, 1.4, 2.4, .1); for (const dx of [-4, 0, 4]) p.box(M.vessel, x + dx, 6, z, 1.8, 1, 1.8);
    register('Substation', p.done(), { name: 'Substation and instrument room', group: 'Shared', minor: true, center: [x, 3, z], label: [x, 7.5, z], size: 22, text: 'Motor switchgear and control system cabinets.', data: [['Footprint', '14 × 8 m']] }); }

  { // ---------- ejector structure and hotwell ----------
    const p = new Part('J-201'), zs = [-20.4, -17, -13.6];
    for (const x of [8, 18]) for (const z of [-22.4, -11.6]) p.beam(M.steel, V(x, 0, z), V(x, 18, z), .36, .36).box(M.conc, x, .2, z, 1, .4, 1);
    for (const z of [-22.4, -11.6]) for (const [a, b] of [[.4, 6], [6, 12.4], [12.6, 17.8]]) p.beam(M.steel, V(8, a, z), V(18, b, z), .14, .14).beam(M.steel, V(8, b, z), V(18, b, z), .2, .3);
    deck(p, 8, 18, -22.4, -11.6, 12.5); deck(p, 8, 18, -22.4, -11.6, 18);
    ladder(p, 8, -20, Math.PI, 0, 0, 12.5); ladder(p, 8, -14, Math.PI, 0, 12.5, 18);
    zs.forEach((z, i) => {
      const k = 1 - i * .25;
      hvessel(p, M.vessel, 13, 14.2, z, .75 * k + .1, 6.4, 'x', 12.5);
      p.add(new THREE.LatheGeometry([[0, 0], [.55 * k, 0], [.55 * k, .9], [.2 * k, 3.4], [.2 * k, 4.2], [.42 * k, 7.6], [0, 7.6]].map(q => new THREE.Vector2(...q)), 24).rotateZ(Math.PI / 2).translate(17.2, 20, z), M.bundle);
      for (const x of [11, 15.5]) p.box(M.steel, x, 19, z, .2, 2, .5);
    });
    hvessel(p, M.vessel, 13, 2.1, -17, 1.2, 7);
    register('J-201', p.done(), { name: 'Vacuum ejectors and hotwell', short: 'Ejectors', group: G2, center: [13, 11, -17], label: [13, 23, -17], size: 28, text: 'Three steam ejectors in series pull the vacuum, with a condenser after each stage. Tall drain legs seal the condensers into the hotwell drum at grade.', data: [['Stages', '3, with condensers after each'], ['Suction', 'About 10 mmHg abs'], ['Drain leg height', 'Over 10 m, to seal against atmosphere'], ['Motive fluid', 'Medium-pressure steam']] });
    // vacuum overhead
    pipe('vov', 1.8, [V(32, 43.4, -19), V(32, 47, -19), V(21, 47, -19), V(21, 47, -17), V(21, 20, -17), V(21, 20, -20.4), V(17, 20, -20.4)]);
    zs.forEach((z, i) => {
      const d = .55 - i * .1; pipe('vov', d, [V(9.8, 20, z), V(9, 20, z), V(9, 16.6, z), V(10.6, 16.6, z), V(10.6, 14.6, z)]);
      if (i < 2) pipe('vov', d, [V(15.6, 14.6, z), V(15.6, 16.6, z), V(19.6 - i * .85, 16.6, z), V(19.6 - i * .85, 16.6, zs[i + 1]), V(19.6 - i * .85, 20, zs[i + 1]), V(17, 20, zs[i + 1])]);
      const x = 11.4 + i * 1.5; pipe('vov', .22, [V(x, 13.8, z), V(x, 9, z), V(x, 9 - Math.abs(z + 17) * 1.3 - .01, -17), V(x, 3, -17)]);
    });
    pipe('vov', .25, suct(P201, V(11.1, 1.2, -16.2), V(11.1, 1.05, -14)));
    run('vov', .2, out(P201), [V(BL, 0, 0)], { level: 2, near: -1 });
    run('vov', .25, [V(15.6, 14.6, -13.6), V(15.6, 15.6, -13.6), V(15.6, 15.6, -10.4), V(15.6, 9.6, -10.4)].slice(0, 4), [V(65, 9, -16), V(65, 1.2, -16), V(65, 1.2, -24)], { level: 2, near: -4 });
  }

  // ---------- crude route ----------
  pipe('crude', .75, [V(-BL, 1.05, 8.5), V(P101.suck.x, 1.05, 8.5), P101.suck]);
  run('crude', .65, out(P101), [V(-27.6, 5.6, 26.4), V(-26, 5.6, 26.4), V(-26, 3.8, 26.4)], { near: 4 });
  const over = (a, b, z) => pipe('crude', .45, [V(a, 3.8, z), V(a, 5, z), V(b, 5, z), V(b, 3.8, z)]);
  over(-26, -22, 23); over(-26, -22, 13); over(-17, -13, 13); over(-8, -4, 13);
  pipe('crude', .6, [V(-22, 3.8, 26.4), V(-22, 5.8, 26.4), V(-24.4, 5.8, 26.4), V(-24.4, 5.8, 16.4), V(-26, 5.8, 16.4), V(-26, 3.8, 16.4)]);
  for (const x of [-13, -4]) pipe('crude', .6, [V(x, 3.8, 16.4), V(x, 5.9, 16.4), V(x, 5.9, 23), V(x, 3.8, 23)]);
  pipe('crude', .65, [V(-13, 3.8, 26.4), V(-13, 5.5, 26.4), V(-13, 5.5, 28.6), V(3.5, 5.5, 28.6), V(3.5, 9, 28.6), V(3.5, 9, 24.9)]);
  run('crude', .6, [V(3.5, 12.8, 23), V(3.5, 14.4, 23), V(3.5, 14.4, 18.6)], [V(-9.6, 12, -12.7), V(-9.6, 16.6, -12.7), V(-9.6, 16.6, -16.6), V(-10.4, 16.6, -16.6)], { level: 2, near: 5 });
  pipe('crude', .65, suct(P110, V(3.5, 3.6, 23), V(3.5, 2.6, 23), V(3.5, 2.6, 10), V(-.9, 2.6, 10)));
  run('crude', .55, out(P110), [V(-9.6, 5.6, 16.4), V(-8, 5.6, 16.4), V(-8, 3.8, 16.4)], { near: 5 });
  pipe('crude', .65, [V(-22, 3.8, 16.4), V(-22, 6.6, 16.4), V(-22, 6.6, 19), V(-29.5, 6.6, 19), V(-29.5, 6.6, 13.5), V(-35, 6.6, 13.5), V(-35, 5.2, 13.5)]);
  pipe('crude', .65, [V(-59, 5.2, 13.5), V(-59, 6.6, 13.5), V(-59, 6.6, 22), V(-59, 5.2, 22)]);
  pipe('crude', .75, [V(-35, 5.2, 22), V(-35, 6.6, 22), V(-30.9, 6.6, 22), V(-30.9, 3.6, 22), V(-30.9, 3.6, 8.5), V(-30.9, 1.05, 8.5), P102.suck]);
  run('crude', .65, out(P102), [V(-18.4, 5.6, 16.4), V(-17, 5.6, 16.4), V(-17, 3.8, 16.4)], { near: 4 });
  run('crude', .65, [V(-4, 3.8, 26.4), V(-4, 5.6, 26.4), V(-.4, 5.6, 26.4)], [V(-31.5, 9, -15), V(-31.5, 20.5, -15), V(-31.5, 20.5, -38), V(-33.8, 20.5, -38)], { near: 3 });
  pipe('crude', .5, [V(-31.5, 20.5, -26), V(-33.8, 20.5, -26)]);
  pipe('crude', 1.1, [V(-34.2, 8, -38), V(-27.5, 8, -38), V(-27.5, 15.6, -38), V(-27.5, 15.6, -26)]);
  pipe('crude', 1.1, [V(-34.2, 8, -26), V(-29.8, 8, -26), V(-29.8, 15.6, -26), V(-27.5, 15.6, -26)]);
  pipe('crude', 1.5, [V(-27.5, 15.6, -26.6), V(-27.5, 15.6, -19), V(-18.2, 15.6, -19)]);

  // ---------- atmospheric overhead ----------
  pipe('ovhd', 1.5, [V(-14, 49.8, -19), V(-14, 53, -19), V(-14, 53, -11.4), V(-14, 16, -11.4), V(-14, 16, -7.9)]);
  pipe('ovhd', 1.1, [V(-43, 16, -7.9), V(13, 16, -7.9)]);
  pipe('ovhd', .7, [V(-43, 13, 7.9), V(13.4, 13, 7.9), V(13.4, 13, 14), V(13.4, 9.2, 14)]);
  for (let i = 0; i < 10; i++) { const x = -42 + 6 * i; pipe('ovhd', .45, [V(x, 16, -7.9), V(x, 16, -6.6), V(x, 14.5, -6.6)], { local: true }); pipe('ovhd', .35, [V(x, 14.2, 6.7), V(x, 14.2, 7.9), V(x, 13, 7.9)], { local: true }); }
  pipe('ovhd', .4, [V(11.1, 6, 14), V(11.1, 4.2, 14), V(11.1, 4.2, 8.5), V(11.1, 1.05, 8.5), P103.suck]);
  run('ovhd', .3, out(P103), [V(-10.9, 12, -12.7), V(-10.9, 46, -12.7), V(-10.9, 46, surf(A, 4.4, -10.9))], { near: 0 });
  pipe('ovhd', .25, [V(12.9, 3.2, 3.7), V(12.9, 3.2, 19), V(12.9, 6.3, 19), V(9, 6.3, 19), V(9, 6.3, 26.4), V(9, 3.8, 26.4)]);
  pipe('ovhd', .3, [V(9, 3.8, 23), V(9, 5.2, 23), V(14, 5.2, 23), V(14, 18, 23), V(14, 18, 29), V(16.6, 18, 29)]);
  pipe('ovhd', .5, [V(18, 4.4, 29), V(18, 2.6, 29), V(18, 2.6, 32.4), V(23.6, 2.6, 32.4)]);
  pipe('ovhd', .6, [V(24.5, 3.1, 32.4), V(24.5, 6.6, 32.4), V(24.5, 6.6, 29), V(19.4, 6.6, 29)]);
  pipe('ovhd', .3, [V(24.5, 1.8, 34.3), V(24.5, 1.8, 36.5), V(11.4, 1.8, 36.5), V(11.4, 1.8, 21.4), V(11.4, 4.8, 21.4), V(9, 4.8, 21.4), V(9, 3.8, 21.4)]);
  pipe('ovhd', .3, [V(9.5, 1.55, 21.4), V(10.5, 1.55, 21.4), V(10.5, 1.55, 20), V(10.5, 4.9, 20), V(29, 4.9, 20), V(29, 4.9, 21.4), V(29, 3.8, 21.4)]);
  run('ovhd', .25, [V(29.5, 1.55, 21.4), V(30.6, 1.55, 21.4)], [V(BL, 0, 0)], { level: 2, near: 5 });
  // LPG
  pipe('lpg', .5, [V(18, 33.6, 29), V(18, 35.8, 29), V(18, 35.8, 31.6), V(18, 14, 31.6), V(34.6, 14, 31.6), V(34.6, 14, 29), V(34.6, 11.3, 29)]);
  pipe('lpg', .3, [V(37.6, 10.2, 29), V(37.6, 7.8, 29)]);
  pipe('lpg', .3, suct(P301, V(35.1, 6, 29), V(35.1, 3.9, 29), V(35.1, 3.9, 12)));
  run('lpg', .2, out(P301), [V(21.7, 12, 29), V(21.7, 31.8, 29), V(19.4, 31.8, 29)], { near: 5 });
  run('lpg', .2, out(P301, .7), [V(BL, 0, 0)], { level: 2, near: 5 });

  // ---------- side draws, strippers ----------
  for (const [st, dDraw, x, p, d] of [['hgo', 20.1, -4.5, P109, .3], ['lgo', 28.3, 0, P108, .3], ['kero', 34.9, 4.5, P107, .3]]) {
    pipe(st, d, [V(-10.2, dDraw, -17), V(x, dDraw, -17), V(x, 12.4, -17), V(x, 12.4, -17.9)]);
    pipe(st, d, [V(x, 15, -19), V(x, dDraw + 1.3, -19), V(-9.8, dDraw + 1.3, -19)]);
    pipe(st, d, suct(p, V(x, 4.6, -19), V(x, 3.3, -19), V(x, 3.3, -13.2), V(p.suck.x, 3.3, -13.2)));
  }
  const cooler = (st, d, from, x, level = 1) => run(st, d, from, [V(x, 12, -8), V(x, 14.4, -8), V(x, 14.4, -6.7)], { level, near: -3 });
  const trim = (st, d, x) => { // air cooler bay outlet, water trim cooler, battery limit
    pipe(st, d, [V(x, 14.2, 6.7), V(x, 14.2, 8), V(x, 5.2, 8), V(x, 5.2, 11.4), V(x, 3.8, 11.4)]);
    run(st, d, hotOut(x, 2.1), [V(BL, 0, 0)], { level: 2, near: 2 });
  };
  run('kero', .25, out(P107), hotIn2(-26, -23.8), { near: 0 });
  cooler('kero', .25, hotOut2(-26, -23.1), 24, 2); trim('kero', .25, 25.5);
  run('lgo', .25, out(P108), [V(-22, 5, 11.4), ...hotIn(-22)], { near: -1 });
  cooler('lgo', .25, hotOut(-22), 30, 2); trim('lgo', .25, 31.5);
  run('hgo', .25, out(P109), [V(-8, 5, 11.4), ...hotIn(-8)], { near: 1 });
  cooler('hgo', .25, hotOut(-8), 36, 2); trim('hgo', .25, 37.5);

  // ---------- pumparounds ----------
  pipe('pa', .45, suct(P106, V(-12.9, 40.2, surf(A, 4.4, -12.9)), V(-12.9, 40.2, -12.7), V(-12.9, 4.6, -12.7)));
  run('pa', .35, out(P106, -.7), [V(-26, 5, 11.4), ...hotIn(-26)], { near: -2 });
  run('pa', .35, hotOut(-26), [V(-11.75, 12, -12.7), V(-11.75, 43.4, -12.7), V(-11.75, 43.4, surf(A, 4.4, -11.75))], { near: -1 });
  pipe('pa', .45, suct(P105, V(-16.3, 22.4, surf(A, 4.4, -16.3)), V(-16.3, 22.4, -12.7), V(-18.9, 22.4, -12.7), V(-18.9, 4.6, -12.7)));
  run('pa', .35, out(P105), [V(-13, 5, 11.4), ...hotIn(-13)], { near: 2 });
  run('pa', .35, hotOut(-13), [V(-15.4, 12, -12.7), V(-15.4, 25.2, -12.7), V(-15.4, 25.2, surf(A, 4.4, -15.4))], { near: 1 });

  // ---------- residue to vacuum section ----------
  pipe('ar', .5, suct(P104, V(-14, 4, -19), V(-14, 3, -19), V(-14, 3, -10.6), V(-24.9, 3, -10.6)));
  run('ar', .4, out(P104), [V(54, 9, -19), V(54, 21, -19), V(62, 21, -19), V(62, 21, -24.6)], { near: -4 });
  pipe('ar', 2, [V(56.5, 12.5, -27), V(48, 12.5, -27), V(48, 17.6, -27), V(48, 17.6, -19), V(37.2, 17.6, -19)]);

  // ---------- vacuum products ----------
  pipe('hvgo', .45, suct(P203, V(29.1, 23.2, surf(C, 5.5, 29.1)), V(29.1, 23.2, -11.2), V(29.1, 4.6, -11.2)));
  run('hvgo', .35, out(P203), [V(-4, 5, 11.4), ...hotIn(-4)], { near: 0 });
  run('hvgo', .35, hotOut(-4), [V(-17, 5, 11.4), ...hotIn(-17)], { near: 0 });
  run('hvgo', .35, hotOut(-17), [V(31, 12, -11.2), V(31, 29.7, -11.2), V(31, 29.7, surf(C, 5.5, 31))], { level: 2, near: -2, extend: BL });
  pipe('lvgo', .4, suct(P204, V(33.6, 36.1, surf(C, 3.6, 33.6)), V(33.6, 36.1, -11.2), V(35.1, 36.1, -11.2), V(35.1, 4.6, -11.2)));
  run('lvgo', .3, out(P204), hotIn2(-22, -19.8), { near: -2 });
  cooler('lvgo', .3, hotOut2(-22, -19.1), 42, 2);
  trim('lvgo', .3, 43.5);
  run('lvgo', .3, [V(43.5, 11.5, 8), V(43.5, 10.4, 8)], [V(32.4, 12, -11.2), V(32.4, 40.6, -11.2), V(32.4, 40.6, surf(C, 3.6, 32.4))], { level: 2, near: 2 });
  pipe('vr', .4, suct(P202, V(32, 6, -19), V(32, 3, -19), V(32, 3, -10), V(23.1, 3, -10)));
  run('vr', .3, out(P202), hotIn2(-4, -3.5), { near: -2 });
  run('vr', .3, hotOut2(-4, -1.6), hotIn2(-13, -10.8), { near: 3 });
  run('vr', .3, hotOut2(-13, -10.1), [V(19.5, 5, 11.4), V(19.5, 2.7, 11.4)], { near: 4 });
  run('vr', .3, [V(20, 2.2, 11.4), V(22.6, 2.2, 11.4)], [V(48.5, 5, 11.4), ...hotIn(48.5)], { near: 4 });
  run('vr', .3, hotOut(48.5), [V(BL, 0, 0)], { near: 4 });

  // ---------- utilities ----------
  { const st = lane(-10, BL, 2, -3.4), fg = lane(-46, BL, 2, 4.2), y = st.y + .15;
    pipe('util', .3, [V(BL, y, st.z), V(-10, y, st.z)]);
    const branch = (l, x, d, pts) => pipe('util', d, [V(x, l.y + .15, l.z), V(x, l.t, l.z), V(x, l.t, pts[0].z), ...pts]);
    branch(st, -8.1, .2, [V(-8.1, 6.6, -19), V(-11.3, 6.6, -19)]);
    for (const x of [-4.5, 0, 4.5]) branch(st, x + 1.9, .15, [V(x + 1.9, 6, -19), V(x + 1.1, 6, -19)]);
    branch(st, 24.4, .25, [V(24.4, 4, 27.4), V(24.4, 2.7, 27.4)]);
    // cooling water supply and return to the trim coolers, E-304 and E-303
    pipe('util', .5, [V(BL, .7, 19), V(25, .7, 19)]); pipe('util', .5, [V(BL, 1.6, 20), V(23.5, 1.6, 20)]);
    for (const x of [25.5, 31.5, 37.5, 43.5, 48.5]) { pipe('util', .25, [V(x, 3.8, 16.4), V(x, 4.8, 16.4), V(x, 4.8, 19), V(x, .7, 19)]); pipe('util', .25, [V(x - .5, 1.6, 16.4), V(x - 1.4, 1.6, 16.4), V(x - 1.4, 1.6, 20)]); }
    pipe('util', .25, [V(29, 3.8, 26.4), V(29, 4.9, 26.4), V(27.5, 4.9, 26.4), V(27.5, .7, 26.4), V(27.5, .7, 19)]); pipe('util', .25, [V(28.5, 1.6, 24), V(26.8, 1.6, 24), V(26.8, 1.6, 20)]);
    pipe('util', .25, [V(39, 10.8, 29), V(41.9, 10.8, 29), V(41.9, .7, 29), V(41.9, .7, 19)]); pipe('util', .25, [V(35.8, 11.4, 29), V(35.8, 12.2, 29), V(42.6, 12.2, 29), V(42.6, 1.6, 29), V(42.6, 1.6, 20)]);
    branch(st, 19.8, .2, [V(19.8, 21.4, -10.6), V(17, 21.4, -10.6), V(17, 21.4, -20.4), V(17, 20.3, -20.4)]);
    pipe('util', .2, [V(BL, fg.y + .1, fg.z), V(-46, fg.y + .1, fg.z)]);
    branch(fg, -43.5, .2, [V(-43.5, 1.1, -18), V(-43.5, 1.1, -36)]);
    branch(fg, 56, .2, [V(56, 1.1, -17), V(59, 1.1, -17), V(59, 1.1, -24)]);
    pipe('util', .2, [V(-37, .9, 40), V(-37, .9, 22), V(-37, 1.6, 22)]); pipe('util', .2, [V(-57, 1.6, 22), V(-57, .7, 22), V(-57, .7, 13.5), V(-57, 1.6, 13.5)]);
    pipe('util', .25, [V(-37, 1.6, 13.5), V(-37, .5, 13.5), V(-37, .5, 10), V(-64, .5, 10), V(-64, .5, 40)]);
  }
  for (const k in pipeParts) { const g = pipeParts[k].done(); g.userData.stream = k; STREAMS[k].group = g; }

  { // ---------- site ----------
    const p = new Part('Site');
    p.box(M.grav, 0, -.32, -3, 190, .4, 126).box(M.pave, 0, -.06, -3, 144, .16, 86);
    p.box(M.road, 0, -.07, 49, 190, .14, 8).box(M.road, 0, -.07, -54, 190, .14, 8).box(M.road, -82, -.075, -2.5, 8, .14, 111).box(M.road, 82, -.075, -2.5, 8, .14, 111);
    for (let x = -90; x <= 90; x += 6) for (const z of [49, -54]) p.box(M.line, x, .01, z, 2.6, .02, .16);
    for (const z of [-46.2, 40.4]) p.box(M.conc, 0, .1, z, 144, .3, .25); for (const x of [-72, 72]) p.box(M.conc, x, .1, -3, .25, .3, 86);
    for (const [x, z] of [[-66, 38], [-24, 38], [28, 38], [66, 38], [-66, -45], [-22, -45], [22, -45], [46, -45]]) p.vcyl(M.steel, x, 0, 11, z, .13, .08, 10).box(M.steel, x, 11, z, 1.6, .12, .3).box(M.hat, x - .6, 10.95, z, .5, .1, .32).box(M.hat, x + .6, 10.95, z, .5, .1, .32);
    for (const x of [-60, -28, 4, 34, 64]) for (const z of [41.6, -47.4]) p.vcyl(M.red, x, 0, 1, z, .16, .16, 14).vcyl(M.red, x, 1, 1.35, z, .1, .1, 10).rod(M.red, V(x, 1.35, z), V(x, 1.7, z - Math.sign(z) * .9), .07);
    for (const [x, z, a] of [[-20, 9, 0], [-19.2, 9.3, 1], [3, -9.4, 2], [40, 8.6, .5], [-34, 26, 1.4], [14, 33, 0], [46, -10, 1]]) {
      p.vcyl(M.vest, x, .05, 1.42, z, .17, .22, 12).add(new THREE.SphereGeometry(.13, 12, 8).translate(x, 1.58, z), M.pave).add(new THREE.SphereGeometry(.17, 12, 8, 0, 7, 0, 1.6).translate(x, 1.63, z), M.hat);
    }
    p.box(M.hat, 30, 1.5, 47.4, 5.6, 1.6, 2).box(M.glass, 33.1, 1.75, 47.4, .7, .9, 1.9).box(M.motor, 33.6, 1.15, 47.4, 1.6, 1, 2);
    for (const x of [28.3, 33.4]) for (const z of [46.5, 48.3]) p.rod(M.dark, V(x, .45, z - .13), V(x, .45, z + .13), .45, 18);
    const g = p.done(); g.userData.site = true;
  }
  return { root, equipment, internals, materials: M, paths, obstacles, lanes };
}
