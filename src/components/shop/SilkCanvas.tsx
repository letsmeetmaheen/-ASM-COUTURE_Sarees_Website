"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Real-time silk simulation as a single WebGL fragment shader (~2 KB, no 3D library).
 * A layered sine height-field is shaded with Lambert + Blinn-Phong for a silk sheen;
 * the pointer moves the light, so the gold highlight glides across the folds.
 * Pauses offscreen / in background tabs; renders a single still frame for reduced motion.
 */
const FRAG = `
precision highp float;
uniform vec2 r; uniform float t; uniform vec2 m; uniform vec3 base; uniform vec3 deep; uniform vec3 gold;
float h(vec2 p){
  float v = sin(p.x*2.6 + t*.32 + sin(p.y*1.4 + t*.21)*1.3)*.55;
  v += sin(p.x*4.7 - p.y*.9 + t*.26)*.22;
  v += sin(p.y*1.9 + p.x*.7 - t*.17)*.38;
  v += sin((p.x+p.y)*7.3 + t*.4)*.04;
  return v;
}
void main(){
  vec2 uv = gl_FragCoord.xy / r;
  vec2 p = (gl_FragCoord.xy - .5*r) / r.y * 1.7;
  float e = .003;
  vec2 g = vec2(h(p+vec2(e,0.)) - h(p-vec2(e,0.)), h(p+vec2(0.,e)) - h(p-vec2(0.,e))) / (2.*e);
  vec3 n = normalize(vec3(-g*.22, 1.));
  vec3 L = normalize(vec3((m.x-.5)*1.6 + .35, (m.y-.5)*1.2 + .55, .75));
  float diff = clamp(dot(n, L), 0., 1.);
  vec3 H = normalize(L + vec3(0.,0.,1.));
  float spec = pow(clamp(dot(n, H), 0., 1.), 46.);
  float sheen = pow(1. - abs(n.z), 2.) * .35;
  vec3 col = mix(deep, base, smoothstep(.15, .95, diff));
  col = mix(col, gold, clamp(spec * .75 + sheen * .22, 0., .8));
  col *= .72 + .28 * smoothstep(1.25, .15, length(uv - vec2(.5, .55)));
  gl_FragColor = vec4(col, 1.);
}`;
const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export function SilkCanvas({ base = "#6B1F33", deep = "#2A0A13", gold = "#E3C58E", className = "" }: { base?: string; deep?: string; gold?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const c = ref.current!;
    const gl = c.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!gl) { setFailed(true); return; }
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { setFailed(true); return; }
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform3fv(U("base"), rgb(base)); gl.uniform3fv(U("deep"), rgb(deep)); gl.uniform3fv(U("gold"), rgb(gold));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1 : 1.5);
    const mouse = { x: 0.5, y: 0.6, tx: 0.5, ty: 0.6 };
    let raf = 0, visible = true, t0 = performance.now();
    const resize = () => { c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; gl.viewport(0, 0, c.width, c.height); gl.uniform2f(U("r"), c.width, c.height); };
    const draw = (now: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.04; mouse.y += (mouse.ty - mouse.y) * 0.04;
      gl.uniform1f(U("t"), reduce ? 8 : (now - t0) / 1000); gl.uniform2f(U("m"), mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const onMove = (e: PointerEvent) => { const b = c.getBoundingClientRect(); mouse.tx = (e.clientX - b.left) / b.width; mouse.ty = 1 - (e.clientY - b.top) / b.height; };
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(draw); });
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(draw); };
    resize(); raf = requestAnimationFrame(draw);
    io.observe(c); window.addEventListener("resize", resize); window.addEventListener("pointermove", onMove, { passive: true }); document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", resize); window.removeEventListener("pointermove", onMove); document.removeEventListener("visibilitychange", onVis); };
  }, [base, deep, gold]);
  if (failed) return <div className={className} style={{ background: `radial-gradient(ellipse at 60% 40%, ${base}, ${deep})` }} />;
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
