// Encuadre de cámara y etiquetas de cada flor del Studio botánico (el orden = teclas 1–7).
export const FLOWERS = [
  { key: 'lily', name: 'Lirio', label: 'Lirio · Point-Lines', camW: 6.2, camY: 0.24, spanY: 2.15, spanX: 1.95 },
  { key: 'rose', name: 'Rosa', label: 'Rosa de jardín · Point-Lines', camW: 7.2, camY: 0.26, spanY: 2.65, spanX: 2.45 },
  { key: 'spider', name: 'Lirio araña', label: 'Lirio araña rojo · Point-Lines', camW: 7.6, camY: 0.28, spanY: 2.85, spanX: 2.65 },
  { key: 'sunflower', name: 'Girasol', label: 'Girasol · Point-Lines', camW: 7.4, camY: 0.26, spanY: 2.75, spanX: 2.55 },
  { key: 'lavender', name: 'Lavanda', label: 'Lavanda · Point-Lines', camW: 7.4, camY: 0.26, spanY: 2.75, spanX: 2.45 },
  { key: 'hydrangea', name: 'Hortensia', label: 'Hortensia · Point-Lines', camW: 7.2, camY: 0.26, spanY: 2.65, spanX: 2.45 },
  { key: 'bouquet', name: 'Ramo mixto', label: 'Ramo mixto · Point-Lines', camW: 7.8, camY: 0.28, spanY: 2.95, spanX: 2.75 },
];

export const FLOWER_KEYS = FLOWERS.map((f) => f.key);
export const FLOWER_BY_KEY = Object.fromEntries(FLOWERS.map((f) => [f.key, f]));
