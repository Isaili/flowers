import { useEffect, useRef, useState } from 'react';
import { clamp, orbitMatrix } from '../../lib/math.js';
import { createRenderer } from '../../lib/webgl.js';
import { attachZoom } from '../../lib/zoom.js';
import { IS_TOUCH, thinPoints } from '../../lib/quality.js';
import { useContextRestore } from '../../lib/useContextRestore.js';
import { buildGardenGeometry } from './geometry.js';
import { createFlock } from './flock.js';
import { VS, FS } from './shaders.js';
import './ButterflyGarden.css';

const UNIFORMS = ['uR', 'uT', 'uF', 'uAsp', 'uPs', 'uAlpha', 'uBias', 'uHair', 'uMode', 'uPulse'];

export default function ButterflyGarden() {
  const canvasRef = useRef(null);
  // Controles que usan los botones del HUD; se rellenan cuando la escena está montada.
  const controls = useRef({ autoOrbit: true, pulse: 0.25, flock: null });
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [glow, setGlow] = useState(false);
  const glEpoch = useContextRestore(canvasRef);

  useEffect(() => {
    controls.current.autoOrbit = autoOrbit;
  }, [autoOrbit]);
  useEffect(() => {
    controls.current.pulse = glow ? 1.0 : 0.25;
  }, [glow]);

  useEffect(() => {
    const canvas = canvasRef.current;
    // Lanza un error si no hay WebGL; el ErrorBoundary de App muestra el mensaje.
    const r = createRenderer(canvas, { vs: VS, fs: FS, uniforms: UNIFORMS, clear: [0.008, 0.012, 0.028, 1] });
    const { gl, U } = r;
    const ctl = controls.current;
    const geo = buildGardenGeometry();
    const flock = createFlock(geo.butterfly, geo.landingSpots);
    ctl.flock = flock;

    const { data: pts, pointScale } = thinPoints(geo.pts);
    const B = {
      pts: r.createBuffer(pts),
      hair: r.createBuffer(geo.hair),
      conn: r.createBuffer(geo.conn),
      pollen: r.createBuffer(geo.pollen),
      bfly: r.createBuffer(flock.array, gl.DYNAMIC_DRAW),
    };

    let size = r.resize();
    const onResize = () => (size = r.resize());
    window.addEventListener('resize', onResize);

    // Arrastrar con un puntero orbita; un toque/clic sin arrastrar llama a las mariposas a ese punto.
    // Un segundo dedo convierte el gesto en pellizco: ni órbita ni llamada.
    const cam = { yaw: 0, pitch: 0.04, tYaw: 0, tPitch: 0.04, dragging: false, lx: 0, ly: 0, moved: false };
    const zoom = { cur: 1.08, target: 1.08 };
    const pointers = new Set();
    let dragId = null;

    const onDown = (ev) => {
      pointers.add(ev.pointerId);
      if (pointers.size === 1) {
        dragId = ev.pointerId;
        cam.dragging = true;
        cam.moved = false;
        cam.lx = ev.clientX;
        cam.ly = ev.clientY;
      } else {
        dragId = null;
        cam.dragging = false;
      }
    };
    const onMove = (ev) => {
      if (ev.pointerId !== dragId) return;
      const dx = ev.clientX - cam.lx;
      const dy = ev.clientY - cam.ly;
      if (Math.hypot(dx, dy) > 4) cam.moved = true;
      cam.tYaw += dx * 0.0065;
      cam.tPitch = clamp(cam.tPitch + dy * 0.0055, -0.75, 0.75);
      cam.lx = ev.clientX;
      cam.ly = ev.clientY;
    };
    const onUp = (ev) => {
      if (!pointers.delete(ev.pointerId)) return;
      if (ev.pointerId === dragId) {
        if (ev.type === 'pointerup' && !cam.moved) {
          flock.summon((ev.clientX / size.w) * 2 - 1, -(ev.clientY / size.h) * 2 + 1);
        }
        dragId = null;
        cam.dragging = false;
      }
    };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    const detachZoom = attachZoom(canvas, zoom, 0.7, 2.2);

    let t = 0, last = performance.now(), raf = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;

      if (ctl.autoOrbit && !cam.dragging) {
        cam.tYaw = Math.sin(t * 0.26) * 0.28;
        cam.tPitch = Math.sin(t * 0.19 + 0.8) * 0.08 + 0.04;
      }
      cam.yaw += (cam.tYaw - cam.yaw) * 0.06;
      cam.pitch += (cam.tPitch - cam.pitch) * 0.06;
      zoom.cur += (zoom.target - zoom.cur) * 0.08;

      // Simula las mariposas en la CPU y las copia al buffer dinámico.
      flock.update(dt, t);
      r.updateSub(B.bfly, flock.array);

      const asp = canvas.width / canvas.height;
      const baseF = Math.min(6.2 / 2.25, (6.2 * asp) / 2.0);

      r.beginFrame();
      gl.uniformMatrix3fv(U.uR, false, orbitMatrix(cam.yaw, cam.pitch));
      gl.uniform1f(U.uT, t);
      gl.uniform1f(U.uAsp, asp);
      gl.uniform1f(U.uF, baseF * zoom.cur);
      const basePs = Math.max(1.8, (Math.min(canvas.height, canvas.width * 1.2) / 900) * 2.65 * Math.sqrt(zoom.cur));
      gl.uniform1f(U.uPs, basePs * pointScale);
      gl.uniform1f(U.uHair, 1.0 + 0.45 * Math.sin(t * 0.55));
      gl.uniform1f(U.uPulse, ctl.pulse);

      // 1. Lirios, tallos, hojas y anteras
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.uniform1f(U.uMode, 0.0);
      gl.uniform1f(U.uAlpha, 1.0);
      gl.uniform1f(U.uBias, 0.0);
      r.draw(B.pts, gl.POINTS);

      gl.uniform1f(U.uPs, basePs); // el polen y las mariposas conservan su tamaño original

      // 2. Hilos finos color cobalto que conectan la escena
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(U.uAlpha, 0.22);
      r.draw(B.conn, gl.LINES);

      // 3. Cilios azul eléctrico en los bordes
      gl.uniform1f(U.uAlpha, 0.74);
      gl.uniform1f(U.uBias, 0.004);
      r.draw(B.hair, gl.LINES);

      // 4. Motas flotantes de néctar y polvo de estrellas (mezcla aditiva)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(U.uMode, 1.0);
      gl.uniform1f(U.uAlpha, 0.78);
      r.draw(B.pollen, gl.POINTS);

      // 5. Mariposas de partículas
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(true);
      gl.uniform1f(U.uMode, 2.0);
      gl.uniform1f(U.uAlpha, 1.0);
      gl.uniform1f(U.uBias, 0.008);
      r.draw(B.bfly, gl.POINTS);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      detachZoom();
      ctl.flock = null;
      r.dispose();
    };
  }, [glEpoch]);

  return (
    <div className="garden">
      <div className="garden__hint">
        {IS_TOUCH
          ? 'Arrastra para orbitar · Toca para llamar a las mariposas · Pellizca para hacer zoom'
          : 'Arrastra para orbitar · Haz clic para llamar a las mariposas · Rueda para hacer zoom'}
      </div>
      <canvas ref={canvasRef} className="scene-canvas garden__canvas" />
      <div className="garden__hud">
        <button
          type="button"
          className={`garden__pill${autoOrbit ? ' is-active' : ''}`}
          aria-pressed={autoOrbit}
          onClick={() => setAutoOrbit((v) => !v)}
        >
          Órbita automática
        </button>
        <button type="button" className="garden__pill" onClick={() => controls.current.flock?.landAll()}>
          Posarse en pétalos
        </button>
        <button type="button" className="garden__pill" onClick={() => controls.current.flock?.scatter()}>
          Dispersar
        </button>
        <button
          type="button"
          className={`garden__pill${glow ? ' is-active' : ''}`}
          aria-pressed={glow}
          onClick={() => setGlow((v) => !v)}
        >
          Pulso de néctar
        </button>
      </div>
    </div>
  );
}
