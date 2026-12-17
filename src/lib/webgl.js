// Utilidades WebGL1 para los buffers intercalados de puntos y líneas que usan todas las escenas.
import { STRIDE_FLOATS } from './math.js';
import { QUALITY } from './quality.js';

const STRIDE_BYTES = STRIDE_FLOATS * 4;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(log);
  }
  return s;
}

/**
 * Crea el contexto WebGL, enlaza el programa y obtiene las ubicaciones de atributos y uniforms.
 * Devuelve un renderer con utilidades de buffers y un dispose() para el cleanup del efecto de React.
 */
export function createRenderer(canvas, { vs, fs, uniforms, clear = [0, 0, 0, 1] }) {
  // En teléfonos se omite el MSAA: con pixel ratio alto cuesta mucho para puntos de 1-2 px.
  const gl = canvas.getContext('webgl', { antialias: QUALITY.antialias, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL no está disponible en este navegador.');

  const vShader = compileShader(gl, gl.VERTEX_SHADER, vs);
  const fShader = compileShader(gl, gl.FRAGMENT_SHADER, fs);
  const prog = gl.createProgram();
  gl.attachShader(prog, vShader);
  gl.attachShader(prog, fShader);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const loc = {};
  for (const n of ['aPos', 'aCol', 'aVec', 'aSF']) loc[n] = gl.getAttribLocation(prog, n);
  const U = {};
  for (const n of uniforms) U[n] = gl.getUniformLocation(prog, n);

  const buffers = [];
  // Tras perder el contexto, estos objetos pertenecen a un contexto muerto: no se borran.
  let lost = false;
  const onLost = () => (lost = true);
  canvas.addEventListener('webglcontextlost', onLost);

  function createBuffer(data, usage = gl.STATIC_DRAW) {
    const slot = { b: gl.createBuffer(), n: 0 };
    buffers.push(slot.b);
    if (data) upload(slot, data, usage);
    return slot;
  }

  function upload(slot, data, usage = gl.STATIC_DRAW) {
    const arr = data instanceof Float32Array ? data : new Float32Array(data);
    gl.bindBuffer(gl.ARRAY_BUFFER, slot.b);
    gl.bufferData(gl.ARRAY_BUFFER, arr, usage);
    slot.n = arr.length / STRIDE_FLOATS;
  }

  function updateSub(slot, arr) {
    gl.bindBuffer(gl.ARRAY_BUFFER, slot.b);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr);
  }

  function bind(slot) {
    gl.bindBuffer(gl.ARRAY_BUFFER, slot.b);
    gl.enableVertexAttribArray(loc.aPos); gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, STRIDE_BYTES, 0);
    gl.enableVertexAttribArray(loc.aCol); gl.vertexAttribPointer(loc.aCol, 3, gl.FLOAT, false, STRIDE_BYTES, 12);
    gl.enableVertexAttribArray(loc.aVec); gl.vertexAttribPointer(loc.aVec, 3, gl.FLOAT, false, STRIDE_BYTES, 24);
    gl.enableVertexAttribArray(loc.aSF); gl.vertexAttribPointer(loc.aSF, 2, gl.FLOAT, false, STRIDE_BYTES, 36);
  }

  function draw(slot, mode) {
    if (!slot.n) return;
    bind(slot);
    gl.drawArrays(mode, 0, slot.n);
  }

  // Ajusta la resolución interna del canvas al viewport (DPR limitado según el perfil del dispositivo).
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, QUALITY.maxDpr);
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    return { w, h };
  }

  function beginFrame() {
    gl.depthMask(true);
    gl.clearColor(clear[0], clear[1], clear[2], clear[3]);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
  }

  function dispose() {
    canvas.removeEventListener('webglcontextlost', onLost);
    if (lost) return;
    buffers.forEach((b) => gl.deleteBuffer(b));
    gl.deleteProgram(prog);
    gl.deleteShader(vShader);
    gl.deleteShader(fShader);
  }

  return { gl, U, createBuffer, upload, updateSub, draw, resize, beginFrame, dispose };
}
