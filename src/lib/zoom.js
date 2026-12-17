import { clamp } from './math.js';

/**
 * Conecta el zoom con la rueda del ratón y con pellizco de dos dedos; escribe en `zoom.target`.
 * Devuelve una función de limpieza para llamarla en el cleanup de un useEffect.
 */
export function attachZoom(canvas, zoom, min, max, { pinch = true } = {}) {
  let pinchDist = 0;
  const dist = (e) =>
    Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);

  const onWheel = (e) => {
    e.preventDefault();
    zoom.target = clamp(zoom.target * Math.exp(-e.deltaY * 0.0012), min, max);
  };
  const onTouchStart = (e) => {
    if (e.touches.length === 2) pinchDist = dist(e);
  };
  const onTouchMove = (e) => {
    if (e.touches.length !== 2) return;
    const d = dist(e);
    if (pinchDist > 0) zoom.target = clamp(zoom.target * (d / pinchDist), min, max);
    pinchDist = d;
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  if (pinch) {
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: true });
  }
  return () => {
    window.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('touchstart', onTouchStart);
    canvas.removeEventListener('touchmove', onTouchMove);
  };
}
