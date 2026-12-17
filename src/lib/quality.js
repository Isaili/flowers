// Calidad de render según el dispositivo: los teléfonos usan menor pixel ratio, sin MSAA y con tope de puntos.
import { STRIDE_FLOATS } from './math.js';

const hasWindow = typeof window !== 'undefined';
export const IS_TOUCH = hasWindow && window.matchMedia('(pointer: coarse)').matches;

const PROFILES = {
  alta: { maxDpr: 2, antialias: true, pointBudget: Infinity },
  media: { maxDpr: 1.5, antialias: false, pointBudget: 240_000 },
  baja: { maxDpr: 1.25, antialias: false, pointBudget: 150_000 },
};

function detectProfile() {
  // Para forzar un perfil al probar: ?calidad=alta|media|baja
  const forced = hasWindow && new URLSearchParams(window.location.search).get('calidad');
  if (forced && PROFILES[forced]) return forced;
  if (!IS_TOUCH) return 'alta';
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4; // iOS no lo expone -> se asume gama media
  return cores <= 4 || memory <= 3 ? 'baja' : 'media';
}

export const QUALITY_NAME = detectProfile();
export const QUALITY = PROFILES[QUALITY_NAME];

/**
 * Deja como máximo `budget` vértices de un buffer de POINTS, repartidos de forma uniforme con
 * una secuencia de proporción áurea (sin franjas visibles). Devuelve el nuevo arreglo y un
 * multiplicador del tamaño de punto que compensa en parte la cobertura perdida.
 */
export function thinPoints(arr, budget = QUALITY.pointBudget) {
  const n = arr.length / STRIDE_FLOATS;
  if (!(n > budget)) return { data: arr, pointScale: 1 };
  const ratio = budget / n;
  const out = new Float32Array(Math.ceil(budget + 1) * STRIDE_FLOATS);
  let m = 0;
  for (let i = 0; i < n; i++) {
    if ((i * 0.6180339887498949) % 1 >= ratio) continue;
    out.set(arr.subarray(i * STRIDE_FLOATS, (i + 1) * STRIDE_FLOATS), m * STRIDE_FLOATS);
    if (++m * STRIDE_FLOATS >= out.length) break;
  }
  return { data: out.slice(0, m * STRIDE_FLOATS), pointScale: Math.min(1.4, 1 / Math.sqrt(ratio)) };
}
