// Geometría procedural (nube de puntos) del jardín de lirios rosa eléctrico y cobalto.
// Portada 1:1 desde pinkblue.html (flores, motas de polen y la plantilla de mariposa).
import { TAU, seedRng, rand, rnd, clamp, smooth, mix3, norm, cross, frame, put } from '../../lib/math.js';

const LIGHT = norm([-0.32, 0.58, 0.75]);
let PTS = [], HAIR = [], CONN = [], POLLEN = [], surfSamples = [];
let landingSpots = []; // Puntos 3D en bordes de pétalos y anteras donde se posan las mariposas


function petalSurface(o) {
  const N = 135, R = new Float32Array(N + 1), Zt = new Float32Array(N + 1), PH = new Float32Array(N + 1);
  let r = 0.03 * o.L, z = 0;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const ph = o.phi0 + o.a1 * u + o.a2 * u * u * u;
    R[i] = r; Zt[i] = z; PH[i] = ph;
    r += Math.sin(ph) * o.L / N;
    z += Math.cos(ph) * o.L / N;
  }
  const ca = Math.cos(o.az), sa = Math.sin(o.az);
  // Tépalos amplios y vistosos de lirio oriental Stargazer en rosa y azul eléctrico
  const width = u => o.W * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.74)), 0.66);

  function pos(u, v) {
    const uc = clamp(u, 0, 1), f = uc * N, i = Math.min(N - 1, f | 0), t = f - i;
    const rr = R[i] + (R[i + 1] - R[i]) * t;
    const zz = Zt[i] + (Zt[i + 1] - Zt[i]) * t;
    const ph = PH[i] + (PH[i + 1] - PH[i]) * t;
    const w = width(uc);
    const nr = -Math.cos(ph), nz = Math.sin(ph);
    const tw = o.tw * uc, ct = Math.cos(tw), st = Math.sin(tw);
    const off = w * (
      -o.k * v * v
      + o.ruf * Math.sin(uc * o.fr + o.ph + v * 1.4) * v * v * smooth(0.14, 0.58, uc)
      + o.ruf * 0.52 * Math.sin(uc * o.fr * 2.3 + o.ph * 2 - v * 2.1) * Math.abs(v) * v * v * uc
      - 0.11 * Math.exp(-(v * v) / 0.022)
    );
    const sv = v * w;
    const sideAmt = sv * ct - off * st, nAmt = sv * st + off * ct;
    const rad = rr + nr * nAmt, zloc = zz + nz * nAmt, tang = sideAmt + o.bend * uc * uc * o.L;
    return [ca * rad - sa * tang, sa * rad + ca * tang, zloc];
  }
  function inner(u) {
    const i = Math.round(clamp(u, 0, 1) * N), ph = PH[i];
    return [-Math.cos(ph) * ca, -Math.cos(ph) * sa, Math.sin(ph)];
  }
  return { pos, width, inner };
}

// Paleta: rosa neón, magenta ultravioleta, azul cobalto y garganta verde lima
const C = {
  crimson:   [0.98, 0.10, 0.46],
  pink:      [0.86, 0.22, 0.78],
  cobalt:    [0.08, 0.38, 1.00],
  cyanRim:   [0.24, 0.68, 1.00],
  pale:      [0.98, 0.95, 1.00],
  deep:      [0.42, 0.01, 0.22],
  nectar:    [0.52, 0.98, 0.34],
  backBlue:  [0.22, 0.44, 0.98],
  backGreen: [0.40, 0.86, 0.56],
  wiltBlue:  [0.18, 0.38, 0.96],
  wiltPink:  [0.92, 0.18, 0.66],
  leafD:     [0.07, 0.25, 0.12],
  leafL:     [0.24, 0.54, 0.24],
};

function addPetal(fr, o, mode, nPts, nHair, isHero) {
  const S = petalSurface(o);
  const spots = [];
  for (let i = 0; i < (mode === 'lily' ? 130 : mode === 'wilt' ? 55 : 0); i++) {
    spots.push([0.07 + 0.58 * Math.pow(rand(), 1.22), rnd(-0.78, 0.78), rnd(0.0045, 0.012) * o.L]);
  }

  // Registra puntos de aterrizaje en el borde exterior de los pétalos para las mariposas
  if (isHero && mode === 'lily') {
    for (const [lu, lv] of [[0.72, 0.78], [0.82, -0.74], [0.64, 0.82]]) {
      const lp = fr.pt(S.pos(lu, lv));
      const ln = fr.dir(S.inner(lu));
      landingSpots.push({ pos: lp, normal: norm([ln[0], Math.max(0.25, ln[1]), Math.max(0.35, ln[2])]), occupied: false });
    }
  }

  for (let i = 0; i < nPts; i++) {
    const u = Math.pow(rand(), 0.84), v = rnd(-1, 1), av = Math.abs(v);
    const P = S.pos(u, v), e = 0.004;
    const Pu = S.pos(u + e, v), Pv = S.pos(u, v + e);
    let nl = norm(cross([Pu[0] - P[0], Pu[1] - P[1], Pu[2] - P[2]], [Pv[0] - P[0], Pv[1] - P[1], Pv[2] - P[2]]));
    const ni = S.inner(u);
    if (nl[0] * ni[0] + nl[1] * ni[1] + nl[2] * ni[2] < 0) nl = [-nl[0], -nl[1], -nl[2]];
    let n = fr.dir(nl);
    const W = fr.pt(P);
    let front = n[2] > 0;
    if (!front) n = [-n[0], -n[1], -n[2]];

    let c;
    if (mode === 'leaf') {
      c = mix3(C.leafD, C.leafL, 0.25 + 0.55 * rand() * u);
      if (av < 0.07) c = mix3(c, C.leafL, 0.62);
    } else if (mode === 'wilt') {
      c = mix3(C.wiltPink, C.wiltBlue, smooth(0.25, 0.86, av) * 0.85 + 0.15 * Math.sin(u * 9 + v * 3));
      c = mix3(c, C.cobalt, smooth(0.72, 1.0, av) * 0.92);
    } else if (front) {
      c = mix3(C.crimson, C.pink, smooth(0.30, 0.70, av));
      if (av < 0.12 && u > 0.20) c = mix3(c, [1.0, 0.16, 0.54], 0.38 * (1 - av / 0.12));
      const blueEdge = Math.max(smooth(0.65, 0.93, av), smooth(0.78, 0.97, u) * 0.90);
      c = mix3(c, C.cobalt, blueEdge);
      // Brillo cian eléctrico en el borde ondulado más externo
      const outerLip = Math.max(smooth(0.88, 1.0, av), smooth(0.92, 1.0, u));
      c = mix3(c, C.cyanRim, outerLip * 0.52);

      const whiteHalo = (1 - smooth(0.14, 0.44, u)) * (1 - smooth(0.15, 0.62, av));
      c = mix3(c, C.pale, whiteHalo * 0.80);
      const nect = (1 - smooth(0.08, 0.35, u)) * (1 - smooth(0.06, 0.25 + 0.16 * (1 - u), av));
      c = mix3(c, C.nectar, nect * 0.95);
    } else {
      c = mix3(C.backBlue, C.backGreen, (1 - smooth(0.0, 0.38, av)) * 0.72);
      c = mix3(c, C.cobalt, smooth(0.70, 1.0, av) * 0.88);
    }

    if (front || mode === 'wilt') {
      const w = S.width(u);
      for (let s = 0; s < spots.length; s++) {
        const sp = spots[s], du = (u - sp[0]) * o.L, dv = (v - sp[1]) * w;
        if (du * du * 0.5 + dv * dv < sp[2] * sp[2]) {
          c = mix3(c, C.deep, mode === 'lily' ? 0.94 : 0.60);
          break;
        }
      }
    }

    const diff = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    let sh = (0.44 + 0.84 * diff) * (0.60 + 0.40 * smooth(0, 0.26, u)) * (0.85 + 0.30 * rand());
    if (rand() < 0.045) sh *= 1.52;
    c = [Math.min(1, c[0] * sh), Math.min(1, c[1] * sh), Math.min(1, c[2] * sh)];
    put(PTS, W, c, [0, 0, 0], rand(), 0);
    if (i % 16 === 0) surfSamples.push(W);
  }

  for (let i = 0; i < nHair; i++) {
    const u = 0.06 + 0.94 * Math.pow(rand(), 0.8), v = rand() < 0.5 ? -1 : 1;
    const P = S.pos(u, v), Q = S.pos(Math.min(1.02, u + 0.03 * rnd(-1, 2)), v * 1.3);
    let d = norm([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]);
    d = norm([d[0] + rnd(-.45, .45), d[1] + rnd(-.45, .45), d[2] + rnd(-.45, .45)]);
    const len = o.L * rnd(0.026, 0.076) * (rand() < 0.08 ? 2.1 : 1) * (mode === 'leaf' ? 0.6 : 1);
    const W = fr.pt(P), V = fr.dir(d).map(x => x * len);
    const base = mode === 'leaf' ? [0.40, 0.68, 0.42] : [0.18, 0.48, 1.00];
    const tip  = mode === 'leaf' ? [0.70, 0.88, 0.64] : [0.68, 0.86, 1.00];
    const seed = rand();
    put(HAIR, W, base, V, seed, 0);
    put(HAIR, W, tip, V, seed, 1);
  }
}

function petalOpts(L, az, inner, droop) {
  return {
    L: L * rnd(0.92, 1.07),
    W: L * (inner ? rnd(0.22, 0.255) : rnd(0.17, 0.205)), // Pétalos más anchos y llenos
    az,
    phi0: droop ? rnd(0.08, 0.28) : rnd(0.72, 0.92),
    a1: droop ? rnd(0.32, 0.72) : rnd(0.92, 1.28),
    a2: droop ? rnd(0.22, 1.22) : rnd(1.22, 2.35),
    tw: rnd(-1.05, 1.05),
    bend: rnd(-0.18, 0.18),
    k: rnd(0.22, 0.40),
    ruf: rnd(0.18, 0.33),
    fr: rnd(16, 26),
    ph: rnd(0, TAU),
  };
}

function addLily(center, axis, L, opts = {}) {
  const fr = frame(center, axis), base = rnd(0, TAU), droop = !!opts.wilt;
  const n = opts.n || 16000;
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 3; i++) {
      const az = base + i * TAU / 3 + (k ? TAU / 6 : 0) + rnd(-0.11, 0.11);
      addPetal(fr, petalOpts(L, az, k === 1, droop), droop ? 'wilt' : 'lily', k ? n : n * 0.82 | 0, droop ? 420 : 780, !!opts.hero && k === 1);
    }
  }
  if (!droop) {
    const sb = rnd(0, TAU);
    for (let i = 0; i < 7; i++) {
      const pist = i === 6, a = pist ? rnd(0, TAU) : sb + i * TAU / 6 + rnd(-0.25, 0.25);
      const len = L * (pist ? 0.80 : rnd(0.56, 0.70)), spread = pist ? 0.12 : rnd(0.28, 0.42);
      const ca = Math.cos(a), sa = Math.sin(a);
      const at = t => {
        const r = spread * len * t * t, z = len * t * (1 - 0.15 * t);
        return [ca * r, sa * r, z];
      };
      for (let k = 0; k < 560; k++) {
        const t = rand(), p = at(t), j = 0.007 * L;
        const c = pist ? mix3([0.46, 0.94, 0.44], [0.16, 0.34, 0.82], smooth(0.65, 1.0, t))
                       : mix3([0.52, 0.96, 0.46], [0.96, 0.90, 0.98], t);
        const sh = rnd(0.78, 1.16);
        put(PTS, fr.pt([p[0] + rnd(-j, j), p[1] + rnd(-j, j), p[2] + rnd(-j, j)]), c.map(x => Math.min(1, x * sh)), [0, 0, 0], rand(), 0);
      }
      const tip = at(1), t0 = at(0.96), ax = norm([tip[0] - t0[0], tip[1] - t0[1], tip[2] - t0[2]]);
      const side = norm(cross(ax, [ca, sa, 0.3]));

      if (opts.hero && i % 2 === 0) {
        landingSpots.push({ pos: fr.pt(tip), normal: norm([0, 0.5, 0.86]), occupied: false });
      }

      for (let k = 0; k < (pist ? 200 : 460); k++) {
        const s = rnd(-1, 1), th = rnd(0, TAU), rr = (pist ? 0.025 : 0.024) * L * Math.sqrt(1 - s * s);
        const along = pist ? ax : side, o = cross(along, pist ? side : ax), hl = (pist ? 0.024 : 0.084) * L;
        const p = [0, 1, 2].map(q => tip[q] + along[q] * s * hl + (o[q] * Math.cos(th) + (pist ? side[q] : ax[q]) * Math.sin(th)) * rr);
        const c = pist ? [0.12, 0.26, 0.78] : mix3([0.94, 0.34, 0.02], [1.00, 0.58, 0.06], rand());
        put(PTS, fr.pt(p), c, [0, 0, 0], rand(), 0);
      }
    }
  }
}

function addLeaf(origin, axis, az, L) {
  const fr = frame(origin, axis);
  addPetal(fr, { L, W: L * 0.145, az, phi0: rnd(0.85, 1.25), a1: rnd(0.25, 0.65), a2: rnd(0, 0.45), tw: rnd(-0.5, 0.5), bend: rnd(-0.12, 0.12), k: 0.45, ruf: 0.06, fr: 9, ph: rnd(0, TAU) }, 'leaf', 6500, 180, false);
}

function addBud(center, axis, L) {
  const fr = frame(center, axis);
  for (let i = 0; i < 9500; i++) {
    const s = rand(), th = rnd(0, TAU), rib = Math.cos(3 * th);
    const rad = 0.18 * L * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.72)), 0.8) * (1 + 0.1 * rib);
    const p = fr.pt([rad * Math.cos(th), rad * Math.sin(th), s * L]);
    let n = fr.dir(norm([Math.cos(th), Math.sin(th), 0.25 - s * 0.5]));
    if (n[2] < 0) n = n.map(x => -x);
    let c = mix3([0.36, 0.84, 0.52], [0.24, 0.36, 0.98], smooth(0.12, 0.72, s));
    c = mix3(c, [0.82, 0.36, 0.96], smooth(0.42, 0.95, s) * 0.48);
    if (rib < -0.75) c = mix3(c, [0.14, 0.28, 0.76], 0.6);
    const sh = (0.34 + 0.8 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2])) * rnd(0.85, 1.15);
    put(PTS, p, c.map(x => Math.min(1, x * sh)), [0, 0, 0], rand(), 0);
    if (i % 15 === 0) surfSamples.push(p);
    if (i % 24 === 0) {
      const d = fr.dir(norm([Math.cos(th) + rnd(-.4, .4), Math.sin(th) + rnd(-.4, .4), rnd(-.3, .5)])).map(x => x * L * rnd(0.02, 0.05));
      const seed = rand();
      put(HAIR, p, [0.35, 0.58, 1.0], d, seed, 0);
      put(HAIR, p, [0.78, 0.86, 1.0], d, seed, 1);
    }
  }
}

function addStem(a, ctrl, b, rad) {
  for (let i = 0; i < 4200; i++) {
    const t = rand(), m = 1 - t, th = rnd(0, TAU);
    const c = [0, 1, 2].map(q => m * m * a[q] + 2 * m * t * ctrl[q] + t * t * b[q]);
    const n = [Math.cos(th), 0, Math.sin(th)];
    const p = [c[0] + n[0] * rad, c[1], c[2] + n[2] * rad];
    const sh = (0.28 + 0.75 * Math.max(0, n[0] * LIGHT[0] + Math.abs(n[2]) * LIGHT[2])) * rnd(0.8, 1.15);
    put(PTS, p, [0.22 * sh, 0.50 * sh, 0.18 * sh], [0, 0, 0], rand(), 0);
    if (i % 40 === 0) surfSamples.push(p);
  }
}

function buildScene() {
  const root = [0.05, -2.75, -0.35];
  // Lirios principales grandes y cercanos que llenan el encuadre
  const F = [
    { c: [-0.66, 0.86, 0.14],  a: [-0.64, 0.24, 0.73], L: 1.48 },
    { c: [0.60, 0.14, 0.42],   a: [0.24, 0.02, 0.97],  L: 1.56 },
    { c: [-0.68, -0.94, 0.24], a: [-0.36, -0.42, 0.83], L: 1.50 },
  ];
  const wilt = { c: [0.92, -0.92, 0.02], a: [0.30, -0.82, 0.48], L: 1.18 };
  const bud  = { c: [0.44, 1.38, -0.22], a: [0.26, 0.94, 0.22], L: 0.92 };

  for (const f of [...F, wilt, bud]) {
    const ax = norm(f.a);
    const back = [f.c[0] - ax[0] * 0.82, f.c[1] - ax[1] * 0.82 - 0.34, f.c[2] - ax[2] * 0.82];
    addStem(f.c, back, root, 0.036);
  }
  addLeaf([0.04, 0.82, -0.30], [0.22, 0.90, 0.30], 0.3, 1.12);
  addLeaf([0.10, -0.22, -0.30], [-0.14, 0.90, 0.30], 2.6, 1.08);
  addLeaf([0.22, -0.58, -0.35], [0.52, 0.70, 0.30], 0.0, 1.18);
  addLeaf([0.10, -1.55, -0.30], [-0.52, 0.62, 0.40], 3.3, 1.05);
  addLeaf([0.62, 0.96, -0.40], [0.62, 0.60, 0.22], 0.4, 0.92);

  addBud(bud.c, bud.a, bud.L);
  addLily(wilt.c, wilt.a, wilt.L, { wilt: true, n: 10500 });
  for (const f of F) addLily(f.c, f.a, f.L, { n: 16500, hero: true });

  // Filamentos finos azul violeta de fondo
  const bins = new Map(), bh = 0.024;
  surfSamples.forEach((p, i) => {
    const k = Math.floor(p[1] / bh);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(i);
  });
  let made = 0, guard = 0;
  while (made < 6200 && guard++ < 220000) {
    const a = surfSamples[rand() * surfSamples.length | 0];
    const row = bins.get(Math.floor(a[1] / bh) + (rand() * 3 | 0) - 1);
    if (!row) continue;
    const b = surfSamples[row[rand() * row.length | 0]], dx = Math.abs(a[0] - b[0]);
    if (dx < 0.28 || dx > 1.45) continue;
    const z = Math.min(a[2], b[2]) - rnd(0.22, 0.55), g = rnd(0.32, 0.92);
    const col = [g * 0.58, g * 0.72, g * 1.0];
    put(CONN, [a[0], a[1], z], col, [0, 0, 0], rand(), 0);
    put(CONN, [b[0], b[1], z], col, [0, 0, 0], rand(), 0);
    made++;
  }

  // Motas flotantes de néctar luminoso y polvo cobalto alrededor de las flores
  for (let i = 0; i < 420; i++) {
    const ang = rnd(0, TAU), rad = rnd(0.3, 2.3), y = rnd(-2.0, 2.1);
    const p = [Math.cos(ang) * rad, y, Math.sin(ang) * rad * 0.7 + 0.3];
    const pick = rand();
    const c = pick < 0.45 ? [0.22, 0.58, 1.0] : pick < 0.80 ? [1.0, 0.24, 0.68] : [0.54, 1.0, 0.42];
    put(POLLEN, p, c, [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)], rand(), 0);
  }
}

function buildButterflyTemplate() {
  const forePts = [], hindPts = [], bodyPts = [];
  // Puntos del ala anterior y posterior en coordenadas locales de la mariposa:
  // X > 0 = ala derecha, Y = adelante/atrás a lo largo del cuerpo, Z = arriba
  for (let i = 0; i < 1650; i++) {
    const u = Math.pow(rand(), 0.75); // extensión radial 0 -> 1
    const v = rnd(-1, 1);             // a lo ancho del ala: -1 (atrás) -> +1 (borde de ataque)
    // Silueta del ala anterior tipo cola de golondrina
    const chord = (1.0 - 0.55 * Math.pow(u, 1.4)) * Math.sin(Math.PI * Math.pow(u, 0.55));
    const x = 0.03 + u * 0.34;
    const y = v * chord * 0.16 + Math.pow(u, 1.2) * 0.11;
    const z = Math.sin(u * Math.PI) * 0.015;

    // Centro rosa eléctrico -> violeta a media ala -> borde azul cobalto brillante + manchas blancas
    const dist = Math.hypot(u * 0.9, v * 0.65);
    let col = mix3([0.98, 0.14, 0.52], [0.76, 0.22, 0.92], smooth(0.25, 0.68, dist));
    col = mix3(col, [0.10, 0.48, 1.00], smooth(0.58, 0.92, dist));
    // Venas oscuras aterciopeladas del ala
    const vein = Math.abs(Math.sin(v * 14.0 + u * 4.0));
    if (vein > 0.94 && u > 0.2) col = mix3(col, [0.05, 0.06, 0.16], 0.75);
    // Puntos bioluminiscentes blancos/cian en el margen
    if (dist > 0.84 && Math.sin(v * 26.0) > 0.78) col = [0.85, 0.96, 1.0];

    forePts.push({ x, y, z, col, size: rnd(1.5, 2.7) });
  }

  for (let i = 0; i < 1150; i++) {
    const u = Math.pow(rand(), 0.78);
    const v = rnd(-1, 1);
    const chord = Math.sin(Math.PI * Math.pow(u, 0.62)) * 0.85;
    const x = 0.025 + u * 0.25;
    const y = -0.06 + v * chord * 0.14 - u * 0.08;
    // Prolongación de la cola de golondrina
    const tail = (u > 0.65 && v < -0.55) ? (u - 0.65) * 0.32 : 0;
    const yFinal = y - tail;
    const z = -0.005;

    const dist = Math.hypot(u * 0.95, v * 0.75);
    let col = mix3([0.52, 0.98, 0.38], [0.96, 0.16, 0.58], smooth(0.12, 0.45, dist));
    col = mix3(col, [0.12, 0.46, 1.00], smooth(0.52, 0.88, dist));
    if (tail > 0.02) col = [0.22, 0.68, 1.00];

    hindPts.push({ x, y: yFinal, z, col, size: rnd(1.4, 2.5) });
  }

  // Tórax, abdomen y antenas luminosas
  for (let i = 0; i < 260; i++) {
    const t = rnd(-1, 1);
    const rad = 0.022 * Math.sqrt(Math.max(0, 1 - t * t * 0.85));
    const th = rnd(0, TAU);
    bodyPts.push({
      x: Math.cos(th) * rad,
      y: t * 0.15,
      z: Math.sin(th) * rad,
      col: Math.abs(t) < 0.35 ? [0.98, 0.56, 0.10] : [0.24, 0.56, 1.0],
      size: 2.0
    });
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 28; k++) {
      const t = k / 27;
      bodyPts.push({
        x: side * (0.01 + t * t * 0.065),
        y: 0.14 + t * 0.13,
        z: 0.015 + t * 0.055,
        col: t > 0.82 ? [0.45, 0.88, 1.0] : [0.85, 0.32, 0.92],
        size: t > 0.82 ? 2.4 : 1.5
      });
    }
  }
  return { forePts, hindPts, bodyPts };
}

let cached = null;

export function buildGardenGeometry() {
  if (cached) return cached;
  seedRng(20261208);
  PTS = []; HAIR = []; CONN = []; POLLEN = []; surfSamples = []; landingSpots = [];
  buildScene();
  cached = {
    pts: new Float32Array(PTS),
    hair: new Float32Array(HAIR),
    conn: new Float32Array(CONN),
    pollen: new Float32Array(POLLEN),
    landingSpots: landingSpots.map((s) => ({ pos: s.pos, normal: s.normal })),
    butterfly: buildButterflyTemplate(),
  };
  PTS = []; HAIR = []; CONN = []; POLLEN = []; surfSamples = []; landingSpots = [];
  return cached;
}
