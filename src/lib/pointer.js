import { clamp } from './math.js';

/**
 * Control de cámara compartido por las escenas de flores:
 * - ratón: al moverlo, la cámara se desplaza (parallax); al arrastrar, orbita;
 * - táctil: un dedo arrastra desde donde tocó (sin saltos); con dos dedos solo hay
 *   zoom por pellizco y la cámara no se mueve.
 * Escribe en `target.tx / target.ty` dentro de [-limit, limit]. Devuelve una función de limpieza.
 */
export function attachParallax(canvas, target, getSize, { gain = 2.4, limit = 1.4 } = {}) {
  const pointers = new Set();
  let dragId = null, lastX = 0, lastY = 0;

  const onDown = (ev) => {
    pointers.add(ev.pointerId);
    if (pointers.size === 1) {
      dragId = ev.pointerId;
      lastX = ev.clientX;
      lastY = ev.clientY;
    } else {
      dragId = null; // segundo dedo -> pellizco, se deja de orbitar
    }
  };
  const onUp = (ev) => {
    pointers.delete(ev.pointerId);
    if (ev.pointerId === dragId) dragId = null;
  };
  const onMove = (ev) => {
    const { w, h } = getSize();
    if (ev.pointerType === 'mouse' && dragId === null) {
      target.tx = (ev.clientX / w) * 2 - 1;
      target.ty = (ev.clientY / h) * 2 - 1;
    } else if (ev.pointerId === dragId) {
      const dx = (ev.clientX - lastX) / Math.max(w, 1);
      const dy = (ev.clientY - lastY) / Math.max(h, 1);
      lastX = ev.clientX;
      lastY = ev.clientY;
      target.tx = clamp(target.tx + dx * gain, -limit, limit);
      target.ty = clamp(target.ty + dy * gain, -limit, limit);
    }
  };

  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  return () => {
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
}
