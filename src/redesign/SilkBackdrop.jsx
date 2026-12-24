import React, { useEffect, useRef } from 'react';

const vertex = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

// Broad directional cloth folds, lit by grazing light. Pointer disturbances
// modify the surface coordinates, not the foreground wordmark or its geometry.
const fragment = `
precision mediump float;
uniform vec2 resolution;
uniform float time;
uniform vec3 cursor;
uniform vec4 ripples[8];

void main() {
  vec2 p = (gl_FragCoord.xy - .5 * resolution) / resolution.y;
  vec2 q = p;
  vec2 ptr = p - cursor.xy;
  float touch = exp(-dot(ptr, ptr)*5.5) * cursor.z;
  q += vec2(.12, -.065) * touch;
  float disturbed = 0.0;
  for (int i=0; i<8; i++) {
    vec4 wave = ripples[i];
    vec2 d = p - wave.xy;
    // Cloth stretches in one direction; disturbances follow slightly asymmetric folds.
    float r = length(vec2(d.x*.88 + d.y*.20, d.y*1.2));
    float age = wave.z;
    float front = (r-age*.34)*5.2;
    float band = exp(-front*front);
    float envelope = band * exp(-age*1.15) * wave.w;
    float phase = sin(r*18.0-age*7.2 + sin(d.x*5.0+d.y*3.0)*1.0);
    q += (d/(r+.10)) * phase * envelope * .11;
    disturbed += phase * envelope;
  }
  float t = time * .16;
  // Layered, gently bending ribbons create a silk sheen with no drawn rings.
  float grain = q.x*6.5 + q.y*4.4
      + 1.9*sin(q.y*3.2-q.x*.9+t)
      + .55*sin(q.x*5.0+q.y*2.1-t*.7);
  float fold = sin(grain);
  float secondary = sin(q.x*3.1-q.y*6.2 + sin(q.x*3.7+t)*1.5-t*.6);
  float sheen = pow(.5 + .5*fold, 4.0);
  float soft = pow(.5 + .5*secondary, 2.0);
  float movingLight = .024*disturbed + .027*touch;
  float edge = 1.0-smoothstep(.15, 1.05, length(p*vec2(.68,1.02)));
  float value = .083 + .05*sheen + .013*pow(.5+.5*fold,12.0) + .014*soft + .009*edge + movingLight;
  gl_FragColor = vec4(vec3(value, value*.992, value*.985),1.0);
}
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function SilkBackdrop({ paused }) {
  const canvasRef = useRef(null);
  const fallbackRef = useRef(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (paused || media.matches) return;
    const canvas = canvasRef.current;
    const fallback = fallbackRef.current;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false });
    const v = gl && compile(gl, gl.VERTEX_SHADER, vertex);
    const f = gl && compile(gl, gl.FRAGMENT_SHADER, fragment);
    const program = v && f && gl.createProgram();
    if (program) {
      gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);
    }
    const valid = program && gl.getProgramParameter(program, gl.LINK_STATUS);
    if (!valid) {
      canvas.style.display = 'none';
      fallback.style.opacity = '1';
      const move = e => {
        fallback.style.setProperty('--silk-x', e.clientX/window.innerWidth*100+'%');
        fallback.style.setProperty('--silk-y', e.clientY/window.innerHeight*100+'%');
      };
      window.addEventListener('pointermove',move,{passive:true});
      return () => { window.removeEventListener('pointermove',move);fallback.style.opacity='0'; };
    }

    canvas.style.display = 'block';
    fallback.style.opacity = '0';
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program,'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    const resolution = gl.getUniformLocation(program,'resolution');
    const timeUniform = gl.getUniformLocation(program,'time');
    const cursorUniform = gl.getUniformLocation(program,'cursor');
    const ripplesUniform = gl.getUniformLocation(program,'ripples[0]');

    let width = 1, height = 1, frame = 0, lastRender = 0, lastWave = -1000, lastMotion = -1000;
    let targetX = 0, targetY = 0, mouseX = 0, mouseY = 0, strength = 0;
    let prevX = null, prevY = null;
    const waves = [];
    const values = new Float32Array(32);
    const start = performance.now();
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.35, Math.sqrt(1900000/(canvas.clientWidth*canvas.clientHeight)));
      width = canvas.clientWidth; height = canvas.clientHeight;
      canvas.width = Math.max(1,Math.round(width*dpr));canvas.height = Math.max(1,Math.round(height*dpr));
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform2f(resolution,canvas.width,canvas.height);
    };
    const move = e => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      targetX = (e.clientX-width*.5)/height;
      targetY = (.5*height-e.clientY)/height;
      if (prevX === null) {mouseX = targetX;mouseY = targetY;prevX=e.clientX;prevY=e.clientY;}
      const distance = Math.hypot(e.clientX-prevX,e.clientY-prevY);
      lastMotion = now;
      if (now-lastWave>90 && distance>5) {
        waves.unshift({ x: targetX, y: targetY, at: now, intensity: Math.min(1,.4+distance/70) });
        waves.length=Math.min(waves.length,8);
        lastWave=now;prevX=e.clientX;prevY=e.clientY;
      }
    };
    const render = now => {
      frame=requestAnimationFrame(render);
      if (now-lastRender<30) return;
      lastRender=now;
      mouseX += (targetX-mouseX)*.17;mouseY += (targetY-mouseY)*.17;
      strength += ((now-lastMotion<150 ? 1 : 0)-strength)*.10;
      values.fill(0);
      for (let i=0;i<waves.length;i++) {
        const wave=waves[i], age=(now-wave.at)/1000;
        if (age<3) values.set([wave.x,wave.y,age,wave.intensity],i*4);
      }
      gl.uniform1f(timeUniform,(now-start)/1000);
      gl.uniform3f(cursorUniform,mouseX,mouseY,strength);
      gl.uniform4fv(ripplesUniform,values);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    };
    resize();
    window.addEventListener('resize',resize);
    window.addEventListener('pointermove',move,{passive:true});
    frame=requestAnimationFrame(render);
    const lost = e => {e.preventDefault();cancelAnimationFrame(frame);canvas.style.display='none';fallback.style.opacity='1';};
    canvas.addEventListener('webglcontextlost',lost);
    return () => {
      cancelAnimationFrame(frame);window.removeEventListener('resize',resize);
      window.removeEventListener('pointermove',move);
      canvas.removeEventListener('webglcontextlost',lost);
      gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(v);gl.deleteShader(f);
    };
  }, [paused]);

  return <><div ref={fallbackRef} className="silk-fallback" aria-hidden="true"/><canvas ref={canvasRef} className="ripple-canvas" aria-hidden="true"/></>;
}
