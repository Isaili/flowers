// Shaders GLSL portados tal cual desde pinkblue.html

export const VS = `
attribute vec3 aPos, aCol, aVec;
attribute vec2 aSF;
uniform mat3 uR;
uniform float uT, uF, uAsp, uPs, uAlpha, uBias, uHair, uMode, uPulse;
varying vec4 vC;

vec3 flow(vec3 p, float t){
  return vec3(
    sin(p.y*1.8 + t*0.55) + 0.6*sin(p.z*3.0 + p.x*1.3 + t*0.37),
    sin(p.x*2.1 + t*0.47 + 1.7) + 0.6*sin(p.z*2.6 - t*0.41 + p.y*0.9),
    sin(p.x*2.8 + p.y*1.1 + t*0.43) + 0.6*sin(p.y*2.4 - t*0.52)
  );
}

void main(){
  float s = aSF.x, tip = aSF.y;
  vec3 p = aPos;

  if (uMode < 0.5) {
    // Flores, cilios y líneas
    p += 0.042 * flow(p, uT);
    p += 0.011 * flow(p*3.7 + 4.0, uT*1.9);
    p += 0.0032 * vec3(sin(uT*2.3 + s*90.0), cos(uT*2.9 + s*70.0), sin(uT*1.7 + s*50.0));
    vec3 hv = aVec * uHair * (0.7 + 0.5*sin(uT*1.4 + s*40.0));
    hv += length(aVec) * 0.4 * vec3(sin(uT*2.1 + s*61.0), cos(uT*1.7 + s*47.0), sin(uT*1.3 + s*29.0));
    p += tip * hv;
  } else if (uMode < 1.5) {
    // Polen bioluminiscente y polvo de estrellas flotando
    p += 0.18 * flow(p * 1.1, uT * 0.85);
    p.y += sin(uT * 0.9 + s * 25.0) * 0.14;
  }
  // uMode == 2.0 -> mariposas (ya animadas en el espacio del mundo desde la CPU)

  vec3 q = uR * p;
  float w = 6.2 - q.z;
  gl_Position = vec4(q.x * uF / uAsp, (q.y + 0.16) * uF, (-q.z * 0.15 - uBias) * w, w);

  float sizeMult = (uMode > 1.5) ? (s * 0.62) : (uMode > 0.5 ? (0.8 + 0.7 * sin(uT * 3.2 + s * 40.0)) : 1.0);
  gl_PointSize = uPs * sizeMult * 6.2 / w;

  vec3 col = aCol * (1.0 + uPulse * 0.38 * sin(uT * 2.6 - length(aPos.xy) * 2.2));
  vC = vec4(col, uAlpha * (uMode > 1.5 ? 0.95 : (1.0 - 0.45 * tip)));
}`;

export const FS = `
precision mediump float;
varying vec4 vC;
void main(){
  gl_FragColor = vC;
}`;
