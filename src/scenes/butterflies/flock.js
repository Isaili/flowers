// Mariposas de partículas autónomas: vuelan, eligen un pétalo libre, se posan, descansan y vuelven a despegar.
// Portado desde pinkblue.html, envuelto en una fábrica para que cada escena montada tenga su propia bandada.
import { TAU, rand, rnd } from '../../lib/math.js';

export const N_BFLIES = 5;

export function createFlock(template, landingSpotsTemplate) {
  // Copias nuevas y mutables para que al volver a montar el componente se empiece desde cero.
  const landingSpots = landingSpotsTemplate.map((s) => ({ pos: s.pos, normal: s.normal, occupied: false }));
  const pointsPerBfly = template.forePts.length * 2 + template.hindPts.length * 2 + template.bodyPts.length;
  const array = new Float32Array(N_BFLIES * pointsPerBfly * 11);

  const butterflies = [];
  for (let i = 0; i < N_BFLIES; i++) {
    const startSpot = i < 2 && landingSpots[i * 2] ? landingSpots[i * 2] : null;
    if (startSpot) startSpot.occupied = true;
    butterflies.push({
      id: i,
      pos: startSpot ? [...startSpot.pos] : [rnd(-1.6, 1.6), rnd(-1.1, 1.5), rnd(0.4, 1.4)],
      vel: [0, 0, 0],
      target: [rnd(-1.4, 1.4), rnd(-1.0, 1.4), rnd(0.4, 1.3)],
      yaw: rnd(0, TAU),
      pitch: 0.35,
      state: startSpot ? 'perched' : 'flying', // 'flying' | 'approaching' | 'perched'
      spot: startSpot,
      stateTimer: rnd(2.5, 6.5),
      flapPhase: rnd(0, TAU),
      scale: rnd(0.86, 1.18),
      orbitBias: (i % 2 === 0 ? 1 : -1) * rnd(0.5, 1.2),
    });
  }

  function release(b) {
    if (b.spot) {
      b.spot.occupied = false;
      b.spot = null;
    }
  }

  function update(dt, elapsed) {
    let ptr = 0;

    for (const b of butterflies) {
      b.stateTimer -= dt;

      if (b.state === 'perched') {
        // Abre y cierra las alas despacio mientras descansa sobre un pétalo
        b.flapPhase += dt * 2.1;
        if (b.spot) {
          b.pos[0] = b.spot.pos[0] + b.spot.normal[0] * 0.03;
          b.pos[1] = b.spot.pos[1] + b.spot.normal[1] * 0.03;
          b.pos[2] = b.spot.pos[2] + b.spot.normal[2] * 0.03;
        }
        if (b.stateTimer <= 0) {
          release(b);
          b.state = 'flying';
          b.stateTimer = rnd(4.0, 8.0);
          b.target = [rnd(-1.7, 1.7), rnd(-1.2, 1.6), rnd(0.45, 1.55)];
        }
      } else {
        // Aleteo rápido mientras vuela
        b.flapPhase += dt * (b.state === 'approaching' ? 16.5 : 13.5);

        if (b.state === 'flying' && b.stateTimer <= 0) {
          // Elige un pétalo libre donde posarse
          const freeSpots = landingSpots.filter((s) => !s.occupied);
          if (freeSpots.length > 0 && rand() < 0.72) {
            const chosen = freeSpots[(rand() * freeSpots.length) | 0];
            chosen.occupied = true;
            b.spot = chosen;
            b.state = 'approaching';
            b.stateTimer = 7.0;
          } else {
            b.target = [rnd(-1.75, 1.75), rnd(-1.25, 1.65), rnd(0.45, 1.55)];
            b.stateTimer = rnd(2.2, 4.5);
          }
        }

        const goal = b.state === 'approaching' && b.spot ? b.spot.pos : b.target;
        const dx = goal[0] - b.pos[0];
        const dy = goal[1] - b.pos[1];
        const dz = goal[2] - b.pos[2];
        const dist = Math.hypot(dx, dy, dz) || 0.001;

        if (b.state === 'approaching' && dist < 0.09) {
          b.state = 'perched';
          b.stateTimer = rnd(4.5, 9.0);
        } else if (b.state === 'flying' && dist < 0.25) {
          b.target = [
            Math.cos(elapsed * 0.6 + b.id * 2.1) * rnd(0.9, 1.85),
            Math.sin(elapsed * 0.5 + b.id * 1.7) * rnd(0.8, 1.55),
            rnd(0.45, 1.5),
          ];
        }

        const speed = b.state === 'approaching' ? Math.min(1.15, 0.35 + dist * 0.9) : 1.05;
        const flutterY = Math.sin(b.flapPhase) * 0.14;
        const desiredVx = (dx / dist) * speed + Math.cos(elapsed * 1.9 + b.id) * 0.22 * b.orbitBias;
        const desiredVy = (dy / dist) * speed + flutterY;
        const desiredVz = (dz / dist) * speed + Math.sin(elapsed * 1.6 + b.id) * 0.18;

        const k = Math.min(1, dt * 3.4);
        b.vel[0] += (desiredVx - b.vel[0]) * k;
        b.vel[1] += (desiredVy - b.vel[1]) * k;
        b.vel[2] += (desiredVz - b.vel[2]) * k;

        b.pos[0] += b.vel[0] * dt;
        b.pos[1] += b.vel[1] * dt;
        b.pos[2] += b.vel[2] * dt;

        const targetYaw = Math.atan2(-b.vel[0], b.vel[1]);
        let diffYaw = targetYaw - b.yaw;
        while (diffYaw > Math.PI) diffYaw -= TAU;
        while (diffYaw < -Math.PI) diffYaw += TAU;
        b.yaw += diffYaw * Math.min(1, dt * 5.0);
      }

      // Ángulo del aleteo: amplio en vuelo, lento y suave cuando está posada
      const flapAngle =
        b.state === 'perched'
          ? 0.28 + 0.58 * Math.pow(0.5 + 0.5 * Math.sin(b.flapPhase), 1.6)
          : Math.sin(b.flapPhase) * 0.92;
      const hindFlap = flapAngle * 0.88 - 0.08;

      const cy = Math.cos(b.yaw), sy = Math.sin(b.yaw);
      const cp = Math.cos(b.pitch), sp = Math.sin(b.pitch);
      const sc = b.scale;

      const writePt = (lx, ly, lz, col, sz) => {
        // Escala -> inclinación en X -> giro en Z -> traslado al mundo
        const sx = lx * sc, sy0 = ly * sc, sz0 = lz * sc;
        const py = sy0 * cp - sz0 * sp;
        const pz = sy0 * sp + sz0 * cp;
        array[ptr++] = b.pos[0] + (sx * cy - py * sy);
        array[ptr++] = b.pos[1] + (sx * sy + py * cy);
        array[ptr++] = b.pos[2] + pz;
        array[ptr++] = col[0];
        array[ptr++] = col[1];
        array[ptr++] = col[2];
        array[ptr++] = 0;
        array[ptr++] = 0;
        array[ptr++] = 0;
        array[ptr++] = sz;
        array[ptr++] = 1.0;
      };

      const cf = Math.cos(flapAngle), sf = Math.sin(flapAngle);
      for (const p of template.forePts) {
        const rx = p.x * cf - p.z * sf;
        const rz = p.x * sf + p.z * cf;
        writePt(rx, p.y, rz, p.col, p.size);
        writePt(-rx, p.y, rz, p.col, p.size);
      }

      const ch = Math.cos(hindFlap), shf = Math.sin(hindFlap);
      for (const p of template.hindPts) {
        const rx = p.x * ch - p.z * shf;
        const rz = p.x * shf + p.z * ch;
        writePt(rx, p.y, rz, p.col, p.size);
        writePt(-rx, p.y, rz, p.col, p.size);
      }

      for (const p of template.bodyPts) writePt(p.x, p.y, p.z, p.col, p.size);
    }
  }

  // Clic en cualquier lugar: toda la bandada vuela hacia ese punto de la pantalla.
  function summon(nx, ny) {
    const worldX = nx * 1.75;
    const worldY = ny * 1.55 - 0.15;
    butterflies.forEach((b, idx) => {
      release(b);
      b.state = 'flying';
      b.stateTimer = rnd(3.5, 6.0);
      const ang = (idx / N_BFLIES) * TAU;
      b.target = [worldX + Math.cos(ang) * 0.35, worldY + Math.sin(ang) * 0.35, rnd(0.55, 1.25)];
    });
  }

  function landAll() {
    landingSpots.forEach((s) => (s.occupied = false));
    butterflies.forEach((b, idx) => {
      const spot = landingSpots[idx % landingSpots.length];
      if (spot) {
        spot.occupied = true;
        b.spot = spot;
        b.state = 'approaching';
        b.stateTimer = 8.0;
      }
    });
  }

  function scatter() {
    butterflies.forEach((b, idx) => {
      release(b);
      b.state = 'flying';
      b.stateTimer = rnd(4.0, 7.0);
      const a = (idx / N_BFLIES) * TAU + rnd(-0.3, 0.3);
      b.vel = [Math.cos(a) * 2.4, Math.sin(a) * 2.4, rnd(0.5, 1.4)];
      b.target = [Math.cos(a) * 1.65, Math.sin(a) * 1.45, rnd(0.5, 1.4)];
    });
  }

  return { array, update, summon, landAll, scatter };
}
