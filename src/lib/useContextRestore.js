import { useEffect, useState } from 'react';

/**
 * Los navegadores móviles descartan el contexto WebGL al pasar la pestaña a segundo plano o bloquear
 * el teléfono. Este hook permite recuperarlo y devuelve un contador que aumenta en cada recuperación:
 * agrégalo a las dependencias del efecto de la escena para que el renderer se reconstruya solo.
 */
export function useContextRestore(canvasRef) {
  const [epoch, setEpoch] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const onLost = (e) => e.preventDefault(); // necesario para que se dispare 'webglcontextrestored'
    const onRestored = () => setEpoch((n) => n + 1);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [canvasRef]);

  return epoch;
}
