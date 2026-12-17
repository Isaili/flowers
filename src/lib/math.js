// Utilidades matemáticas deterministas compartidas por todas las escenas.

export const TAU = Math.PI * 2;

// Generador congruencial lineal: la misma semilla siempre produce las mismas flores.
let _s = 20261110;
export function seedRng(s = 20261110) {
  _s = s >>> 0;
}
export function rand() {
  _s = (_s * 1664525 + 1013904223) >>> 0;
  return _s / 4294967296;
}
export const rnd = (a, b) => a + rand() * (b - a);

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (a, b, x) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const mix3 = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

// Sistema de referencia local ortonormal con el eje Z en la dirección de `axis` y centro en `center`.
export function frame(center, axis) {
  const Z = norm(axis);
  let X = cross([0, 1, 0], Z);
  if (Math.hypot(...X) < 1e-3) X = [1, 0, 0];
  X = norm(X);
  const Y = cross(Z, X);
  return {
    pt: (p) => [
      center[0] + X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2],
      center[1] + X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2],
      center[2] + X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2],
    ],
    dir: (p) => [
      X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2],
      X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2],
      X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2],
    ],
    Z,
  };
}

// Cada vértice son 11 floats: posición(3) color(3) vector(3) semilla(1) bandera(1).
export const STRIDE_FLOATS = 11;
export function put(arr, p, c, v, seed, flag) {
  arr.push(p[0], p[1], p[2], c[0], c[1], c[2], v[0], v[1], v[2], seed, flag);
}

// Matriz de rotación R = Rx(pitch) * Ry(yaw), por columnas para uniformMatrix3fv.
export function orbitMatrix(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cx = Math.cos(pitch), sx = Math.sin(pitch);
  return [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
}
