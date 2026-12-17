// Carga las flores del Studio botánico en un Web Worker y las guarda en caché en el hilo principal.
// Si los workers no están disponibles, las construye en el hilo principal.
import { QUALITY, thinPoints } from '../../lib/quality.js';

const ready = new Map(); // clave -> geometría
const pending = new Map(); // clave -> { promise, resolve, reject }
let worker = null;

function buildInline(key) {
  return import('./geometry.js').then(({ generateFlowerGeometry }) => {
    const geo = generateFlowerGeometry(key);
    const { data, pointScale } = thinPoints(geo.pts);
    return { ...geo, pts: data, pointScale };
  });
}

function settle(key, geo, error) {
  const p = pending.get(key);
  if (!p) return;
  pending.delete(key);
  if (error) p.reject(new Error(error));
  else {
    ready.set(key, geo);
    p.resolve(geo);
  }
}

function getWorker() {
  if (worker !== null) return worker;
  try {
    worker = new Worker(new URL('./geometry.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => settle(data.key, data.geo, data.error);
    worker.onerror = () => {
      // El worker falló (p. ej. sin soporte para module workers): se termina todo en el hilo principal.
      worker.terminate();
      worker = false;
      for (const key of pending.keys()) buildInline(key).then((g) => settle(key, g), (e) => settle(key, null, e.message));
    };
  } catch {
    worker = false;
  }
  return worker;
}

/** Geometría ya construida para `key`, o undefined. */
export const getFlower = (key) => ready.get(key);

/** Empieza a construir `key` (una sola vez) y resuelve con su geometría. */
export function requestFlower(key) {
  if (ready.has(key)) return Promise.resolve(ready.get(key));
  if (pending.has(key)) return pending.get(key).promise;
  let resolve, reject;
  const promise = new Promise((res, rej) => ((resolve = res), (reject = rej)));
  pending.set(key, { promise, resolve, reject });
  const w = getWorker();
  if (w) w.postMessage({ key, budget: QUALITY.pointBudget });
  else buildInline(key).then((g) => settle(key, g), (e) => settle(key, null, e.message));
  return promise;
}
