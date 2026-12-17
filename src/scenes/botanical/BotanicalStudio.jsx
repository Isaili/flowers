import { useCallback, useEffect, useRef, useState } from 'react';
import { orbitMatrix } from '../../lib/math.js';
import { createRenderer } from '../../lib/webgl.js';
import { attachZoom } from '../../lib/zoom.js';
import { attachParallax } from '../../lib/pointer.js';
import { useContextRestore } from '../../lib/useContextRestore.js';
import { getFlower, requestFlower } from './flowerLoader.js';
import { FLOWERS, FLOWER_BY_KEY, FLOWER_KEYS } from './flowers.js';
import { VS, FS } from './shaders.js';
import './BotanicalStudio.css';

const UNIFORMS = ['uR', 'uT', 'uF', 'uAsp', 'uPs', 'uAlpha', 'uBias', 'uHair', 'uCamW', 'uCamY', 'uBloom', 'uDir'];

export default function BotanicalStudio() {
  const canvasRef = useRef(null);
  const pillRefs = useRef({});
  // Estado mutable del motor, compartido entre los handlers de React y el bucle de render.
  const engine = useRef({
    current: 'lily',
    pointScale: 1,
    bloom: { phase: 'closing', progress: 0, pendingKey: 'lily', dir: 1 },
  });

  const [active, setActive] = useState('lily');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const glEpoch = useContextRestore(canvasRef);
  if (loadError) throw loadError; // lo muestra SceneErrorBoundary

  // Pide al bucle que cierre la flor actual y luego cambie a `key` y la abra.
  const transitionTo = useCallback((key, dir) => {
    const e = engine.current;
    if (!FLOWER_BY_KEY[key]) return;
    if (key === e.current && e.bloom.phase === 'idle') return;
    e.bloom.dir = dir ?? (FLOWER_KEYS.indexOf(key) >= FLOWER_KEYS.indexOf(e.current) ? 1 : -1);
    e.bloom.pendingKey = key;
    e.bloom.phase = 'closing';
    // Se empieza a construir ya, para que el worker trabaje mientras la flor actual se cierra.
    requestFlower(key).catch(setLoadError);
  }, []);

  const step = useCallback(
    (delta) => {
      const e = engine.current;
      const idx = FLOWER_KEYS.indexOf(e.bloom.pendingKey || e.current);
      const next = (idx + delta + FLOWER_KEYS.length) % FLOWER_KEYS.length;
      transitionTo(FLOWER_KEYS[next], delta >= 0 ? 1 : -1);
    },
    [transitionTo],
  );

  // Mantiene visible el botón activo en el selector desplazable en pantallas pequeñas.
  useEffect(() => {
    pillRefs.current[active]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [active]);

  // Configuración de WebGL, entrada del usuario y bucle de render.
  useEffect(() => {
    const canvas = canvasRef.current;
    // Lanza un error si no hay WebGL; el ErrorBoundary de App muestra el mensaje.
    const r = createRenderer(canvas, { vs: VS, fs: FS, uniforms: UNIFORMS });
    const { gl, U } = r;
    const e = engine.current;
    const B = { pts: r.createBuffer(), hair: r.createBuffer(), fil: r.createBuffer(), conn: r.createBuffer() };

    const uploadGeometry = (key, geo) => {
      r.upload(B.pts, geo.pts);
      r.upload(B.hair, geo.hair);
      r.upload(B.fil, geo.fil);
      r.upload(B.conn, geo.conn);
      e.pointScale = geo.pointScale;
      e.current = key;
    };

    // (Re)inicia con la animación de florecer: tras recuperar el contexto reutiliza la flor en caché.
    if (!e.bloom.pendingKey) e.bloom.pendingKey = e.current;
    e.bloom.phase = 'closing';
    e.bloom.progress = 0;
    let waiting = false;
    let disposed = false;

    let size = r.resize();
    const onResize = () => (size = r.resize());
    window.addEventListener('resize', onResize);

    // Parallax con el ratón, arrastre de un dedo para orbitar, zoom con pellizco o rueda.
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const zoom = { cur: 1, target: 1 };
    const detachPointer = attachParallax(canvas, mouse, () => size);
    const detachZoom = attachZoom(canvas, zoom, 0.55, 2.1);

    // Teclado: flechas para recorrer, 1–7 para saltar, espacio congela el viento.
    let paused = false;
    const onKey = (ev) => {
      if (ev.key === ' ') {
        paused = !paused;
        ev.preventDefault();
      } else if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        step(1);
      } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        step(-1);
      } else if (ev.key >= '1' && ev.key <= String(FLOWER_KEYS.length)) {
        transitionTo(FLOWER_KEYS[Number(ev.key) - 1]);
      }
    };
    window.addEventListener('keydown', onKey);

    let t = 0, last = performance.now(), raf = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!paused) t += dt;

      // Máquina de estados de la transición: cerrando -> cambiar geometría -> abriendo -> reposo
      const bloom = e.bloom;
      if (bloom.phase === 'closing') {
        bloom.progress = Math.max(0, bloom.progress - dt / 0.42);
        if (bloom.progress <= 0) {
          const key = bloom.pendingKey;
          const geo = key && getFlower(key);
          if (geo) {
            uploadGeometry(key, geo);
            setActive(key);
            bloom.pendingKey = null;
            bloom.phase = 'opening';
            setLoading((waiting = false));
          } else if (key) {
            // El worker sigue construyendo: se mantiene cerrada y se muestra el aviso de carga.
            if (!waiting) {
              setLoading((waiting = true));
              requestFlower(key).catch((err) => !disposed && setLoadError(err));
            }
          } else {
            bloom.phase = 'opening';
          }
        }
      } else if (bloom.phase === 'opening') {
        bloom.progress = Math.min(1, bloom.progress + dt / 1.15);
        if (bloom.progress >= 1) {
          bloom.phase = 'idle';
          // Precarga la siguiente flor en segundo plano para que el cambio sea inmediato.
          const next = FLOWER_KEYS[(FLOWER_KEYS.indexOf(e.current) + 1) % FLOWER_KEYS.length];
          requestFlower(next).catch(() => {});
        }
      }

      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      zoom.cur += (zoom.target - zoom.cur) * 0.08;

      const yaw = Math.sin(t * 0.23) * 0.1 + mouse.x * 0.32;
      const pitch = Math.sin(t * 0.17 + 1.0) * 0.04 + mouse.y * 0.18;
      const meta = FLOWER_BY_KEY[e.current];
      const basePs = Math.max(1.45, (Math.min(canvas.height, canvas.width * 1.2) / 900) * 2.25 * Math.sqrt(zoom.cur));
      const asp = canvas.width / canvas.height;
      const baseF = Math.min(meta.camW / meta.spanY, (meta.camW * asp) / meta.spanX);

      r.beginFrame();
      gl.uniformMatrix3fv(U.uR, false, orbitMatrix(yaw, pitch));
      gl.uniform1f(U.uT, t);
      gl.uniform1f(U.uAsp, asp);
      gl.uniform1f(U.uCamW, meta.camW);
      gl.uniform1f(U.uCamY, meta.camY);
      gl.uniform1f(U.uF, baseF * zoom.cur);
      // Las nubes de puntos reducidas (teléfonos) usan puntos algo más grandes para mantener la densidad.
      gl.uniform1f(U.uPs, basePs * e.pointScale);
      gl.uniform1f(U.uHair, 1.0 + 0.45 * Math.sin(t * 0.55));
      gl.uniform1f(U.uBloom, bloom.progress);
      gl.uniform1f(U.uDir, bloom.dir);

      // 1. Pasada opaca de la nube de puntos
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.uniform1f(U.uAlpha, 1.0);
      gl.uniform1f(U.uBias, 0.0);
      r.draw(B.pts, gl.POINTS);

      // 2. Líneas semitransparentes: hilos de fondo, filamentos de estambres y cilios
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(U.uAlpha, 0.2);
      r.draw(B.conn, gl.LINES);
      gl.uniform1f(U.uAlpha, 0.88);
      gl.uniform1f(U.uBias, 0.002);
      r.draw(B.fil, gl.LINES);
      gl.uniform1f(U.uAlpha, 0.72);
      gl.uniform1f(U.uBias, 0.004);
      r.draw(B.hair, gl.LINES);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      detachPointer();
      detachZoom();
      r.dispose();
    };
  }, [step, transitionTo, glEpoch]);

  return (
    <div className="botanical">
      {/* key vuelve a montar la etiqueta para repetir su animación de entrada en cada cambio */}
      <div key={active} className="botanical__badge" aria-live="polite">
        {FLOWER_BY_KEY[active].label}
      </div>
      <canvas ref={canvasRef} className="scene-canvas" />
      {loading && <div className="scene-loading botanical__loading">Cultivando flor…</div>}
      {/* Pie fijo: selector de flores y, debajo, el crédito */}
      <footer className="botanical__footer">
        <nav className="botanical__ui" aria-label="Selector de flores">
          {FLOWERS.map((f) => (
            <button
              key={f.key}
              ref={(el) => {
                pillRefs.current[f.key] = el;
              }}
              type="button"
              className={`botanical__pill${active === f.key ? ' is-active' : ''}`}
              aria-pressed={active === f.key}
              onClick={() => transitionTo(f.key)}
            >
              {f.name}
            </button>
          ))}
        </nav>
        <p className="botanical__credit">
          Desarrollado por{' '}
          <a
            className="botanical__brand"
            href="https://official-softvana.vercel.app/#inicio"
            target="_blank"
            rel="noopener noreferrer"
          >
            Softvana S.A. de C.V.
          </a>
        </p>
      </footer>
    </div>
  );
}
