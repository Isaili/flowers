import { useEffect, useRef } from 'react';
import { orbitMatrix } from '../../lib/math.js';
import { createRenderer } from '../../lib/webgl.js';
import { attachZoom } from '../../lib/zoom.js';
import { attachParallax } from '../../lib/pointer.js';
import { thinPoints } from '../../lib/quality.js';
import { useContextRestore } from '../../lib/useContextRestore.js';
import { buildTulipGeometry } from './geometry.js';
import { VS, FS } from './shaders.js';

const UNIFORMS = ['uR', 'uT', 'uF', 'uAsp', 'uPs', 'uAlpha', 'uBias', 'uHair'];

export default function TulipScene() {
  const canvasRef = useRef(null);
  const glEpoch = useContextRestore(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    // Lanza un error si no hay WebGL; el ErrorBoundary de App muestra el mensaje.
    const r = createRenderer(canvas, { vs: VS, fs: FS, uniforms: UNIFORMS });
    const { gl, U } = r;
    const geo = buildTulipGeometry();
    const { data: pts, pointScale } = thinPoints(geo.pts);
    const B = { pts: r.createBuffer(pts), hair: r.createBuffer(geo.hair), conn: r.createBuffer(geo.conn) };

    let size = r.resize();
    const onResize = () => (size = r.resize());
    window.addEventListener('resize', onResize);

    // Parallax al mover el ratón; en táctil, arrastre con un dedo (el pellizco queda para el zoom).
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const detachPointer = attachParallax(canvas, mouse, () => size, { limit: 1.2 });

    const zoom = { cur: 1, target: 1 };
    const detachZoom = attachZoom(canvas, zoom, 0.65, 1.9);

    let paused = false;
    const onKey = (ev) => {
      if (ev.key === ' ') {
        paused = !paused;
        ev.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);

    let t = 0, last = performance.now(), raf = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!paused) t += dt;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      zoom.cur += (zoom.target - zoom.cur) * 0.08;

      const yaw = Math.sin(t * 0.23) * 0.1 + mouse.x * 0.28;
      const pitch = Math.sin(t * 0.17 + 1) * 0.04 + mouse.y * 0.16;
      const asp = canvas.width / canvas.height;
      const baseF = Math.min(6.5 / 2.25, (6.5 * asp) / 2.0);

      r.beginFrame();
      gl.uniformMatrix3fv(U.uR, false, orbitMatrix(yaw, pitch));
      gl.uniform1f(U.uT, t);
      gl.uniform1f(U.uAsp, asp);
      gl.uniform1f(U.uF, baseF * zoom.cur);
      gl.uniform1f(U.uPs, pointScale * Math.max(1.6, (Math.min(canvas.height, canvas.width * 1.2) / 900) * 2.45 * Math.sqrt(zoom.cur)));
      gl.uniform1f(U.uHair, 1.0 + 0.45 * Math.sin(t * 0.55));

      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.uniform1f(U.uAlpha, 1);
      gl.uniform1f(U.uBias, 0);
      r.draw(B.pts, gl.POINTS);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(U.uAlpha, 0.2);
      r.draw(B.conn, gl.LINES);
      gl.uniform1f(U.uAlpha, 0.7);
      gl.uniform1f(U.uBias, 0.004);
      r.draw(B.hair, gl.LINES);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      detachPointer();
      window.removeEventListener('keydown', onKey);
      detachZoom();
      r.dispose();
    };
  }, [glEpoch]);

  return (
    <div className="scene-root" style={{ background: '#000' }}>
      <canvas ref={canvasRef} className="scene-canvas" />
    </div>
  );
}
