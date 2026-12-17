// Construye una flor fuera del hilo principal para que la animación nunca se congele.
import { thinPoints } from '../../lib/quality.js';
import { generateFlowerGeometry } from './geometry.js';

self.onmessage = ({ data: { key, budget } }) => {
  try {
    const geo = generateFlowerGeometry(key);
    const { data: pts, pointScale } = thinPoints(geo.pts, budget);
    const out = { pts, hair: geo.hair, fil: geo.fil, conn: geo.conn, pointScale };
    self.postMessage({ key, geo: out }, [pts.buffer, geo.hair.buffer, geo.fil.buffer, geo.conn.buffer]);
  } catch (err) {
    self.postMessage({ key, error: String(err?.message || err) });
  }
};
