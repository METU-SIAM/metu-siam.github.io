// Before the earth: a beam of light, and we travel with it. Galaxies, the Milky Way, the solar system. All distances are real,
// in metres; only the galaxies are drawn three times too big, or nobody would see them.
const AU = 1.496e11, MW = 5e20; // the radius of the Milky Way
/** The way, as the seconds of a film that the reader moves by scrolling, and the logarithm of the distance to Ankara at that second. */
const KEYS = [[0, 24.4], [0.9, 24.05], [2.2, 22.1], [3.4, 21.18], [4.1, 17.2], [4.6, 13.5], [5.5, 11.95], [6.2, 9.7], [7.4, 7.4065]];
/** The first picture, with the whole beam in it, and the end above the earth. */
export const START = 0.9, FLIGHT = KEYS[KEYS.length - 1][0];
const slope = KEYS.map((k, i) => { if (!i || i === KEYS.length - 1) return 0; const a = (k[1] - KEYS[i - 1][1]) / (k[0] - KEYS[i - 1][0]), b = (KEYS[i + 1][1] - k[1]) / (KEYS[i + 1][0] - k[0]); return (2 * a * b) / (a + b); });
export function flight(s: number) {
  if (s >= FLIGHT) return KEYS[KEYS.length - 1][1]; let i = 0; while (s > KEYS[i + 1][0]) i++;
  const h = KEYS[i + 1][0] - KEYS[i][0], t = (s - KEYS[i][0]) / h, u = t * t, v = u * t; return (2 * v - 3 * u + 1) * KEYS[i][1] + (v - 2 * u + t) * h * slope[i] + (3 * u - 2 * v) * KEYS[i + 1][1] + (v - u) * h * slope[i + 1];
}
const ss = (v: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const FULL_V = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const SPACE = `#version 300 es
precision highp float;uniform vec2 uRes,uShift;uniform float uF,uE,uMw,uStars,uTime,uFront,uBeam,uRun;uniform vec3 uN,uU,uV,uSun;out vec4 o;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.52;}return s;}
void main(){vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y-uShift;vec3 d=normalize(vec3(p,-uF));vec3 c=vec3(0);
 if(uStars>.001){float k=hash(floor(d*190.));vec3 f=fract(d*190.)-.5;c+=uStars*step(.9965,k)*smoothstep(.34,0.,length(f))*(.25+.75*hash(floor(d*190.)+7.))*.8;}
 if(uMw>.001){vec3 e=vec3(0,0,uE);vec3 C=-.52*uU;float t=-dot(e,uN)/dot(d,uN);vec3 g=vec3(0);
  if(t>0.){vec3 q=e+d*t-C;vec2 m=vec2(dot(q,uU),dot(q,uV));float r=length(m)+1e-4;if(r<1.7){float a=atan(m.y,m.x);
   float n=fbm(m*5.+3.),n2=fbm(m*19.-5.),ph=a-3.9*log(r)+(n-.5)*1.5;
   float arm=pow(.5+.5*cos(2.*ph),2.6)+.42*pow(.5+.5*cos(4.*ph+1.2),3.);float disk=exp(-r*r*3.1)*smoothstep(1.35,.35,r);
   float lane=smoothstep(.42,.72,fbm(m*11.+n*3.))*pow(.5+.5*cos(2.*(ph+.42)),2.)*smoothstep(.1,.3,r);
   vec3 tint=mix(vec3(1.,.74,.46),vec3(.5,.68,1.),smoothstep(.08,.6,r));
   g+=tint*disk*(.10+arm*(.25+1.5*n2*n2))*1.15;
   g+=vec3(1.,.28,.42)*disk*arm*smoothstep(.66,.82,fbm(m*27.))*1.6;
   vec2 cell=m*(150.);float s=h2(floor(cell));g+=mix(vec3(1.,.85,.6),vec3(.75,.86,1.),h2(floor(cell)+9.))*step(.90,s)*smoothstep(.42,0.,length(fract(cell)-.5))*disk*(.4+arm*2.2)*.9*smoothstep(1.2,3.4,uE);
   g*=1.-.82*lane;
   vec2 b=mat2(.8,-.6,.6,.8)*m;g+=vec3(1.,.72,.42)*exp(-dot(b*vec2(5.,11.),b*vec2(5.,11.)))*.7;}}
  float near=length(cross(C-e,d));g+=vec3(1.,.8,.55)*(exp(-near*near*170.)*1.1+exp(-near*8.)*.16);
  c+=g*uMw;}
 if(uSun.z>0.){float r=length(p-uSun.xy);c+=vec3(1.,.86,.62)*uSun.z*(.0010/(r*r+.00005)+.0016/(r*r*3.+.05));}
 // the beam: a straight line to where we go, as wide as something that is near us
 {vec2 w=normalize(vec2(-.86,-.5));float s=dot(p,w),x=abs(dot(p,vec2(-w.y,w.x)));float open=.0009+.02*max(s,0.);
  float shown=smoothstep(uFront,uFront+.05+.2*uFront,s)*smoothstep(-.001,.012,s);float puls=.62+.75*noise(vec2(log(max(s,1e-4))*3.4+uRun,3.))*noise(vec2(log(max(s,1e-4))*9.+uRun*2.2,8.));
  float core=exp(-pow(x/open,2.)*3.),halo=exp(-x/(open*4.5));c+=uBeam*shown*(vec3(1.,.93,.76)*core*1.25*puls+vec3(1.,.62,.13)*halo*.36*puls);
  float head=length(p-w*uFront);c+=uBeam*step(.004,uFront)*vec3(1.,.86,.56)*(.0007/(head*head+.0003))*.6;
  float eye=length(p);c+=uBeam*vec3(1.,.8,.45)*.00042/(eye*eye+.00016)*(1.-smoothstep(.0,.35,uFront));}
 c=1.-exp(-c*1.35);c=pow(c,vec3(1./1.9));c+=(hash(vec3(gl_FragCoord.xy,uTime))-.5)/170.;o=vec4(c,1);}`;
const AT = `#version 300 es
precision highp float;uniform vec2 uRes,uShift;uniform float uF,uInv,uA,uStretch;
vec4 see(vec3 p,float z){float w=z-p.z;return vec4((p.x*uF+uShift.x*w)*2.*uRes.y/uRes.x,(p.y*uF+uShift.y*w)*2.,0.,w);}
`;
const GAL_V = AT + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;out vec2 vS;out float vA;void main(){vec3 p=a*uInv;vec4 q=see(p,1.);float s=b.x*uInv*uF/max(q.w,1e-6)*uRes.y*2.;gl_Position=q;gl_PointSize=clamp(s*2.2,2.2,900.);vA=uA*min(1.,.16+s/9.)*smoothstep(.0,.12,q.w)*smoothstep(40.,6.,length(p));vS=b.yz;if(vA<.004)gl_Position=vec4(2,2,2,1);}`;
const GAL_F = `#version 300 es
precision highp float;in vec2 vS;in float vA;out vec4 o;void main(){vec2 c=(gl_PointCoord-.5)*2.;float a=vS.x*6.283;c=mat2(cos(a),-sin(a),sin(a),cos(a))*c;if(length(c)>1.)discard;c.y/=max(vS.y,.16);float r=length(c)+.001,k=fract(vS.x*17.);
 float arm=k<.62?.35+1.1*pow(.5+.5*cos(2.*(atan(c.y,c.x)-(2.4+k*2.)*log(r))),2.):.8;vec3 col=mix(vec3(1.,.8,.55),k<.62?vec3(.58,.74,1.):vec3(1.,.72,.5),smoothstep(.02,.45,r));
 vec3 g=col*(exp(-r*r*7.)*arm*.75)+vec3(1.,.88,.7)*exp(-r*r*90.);o=vec4(g*vA*smoothstep(1.,.75,length((gl_PointCoord-.5)*2.)),1);}`;
const RUN_V = AT + `layout(location=0)in vec3 a;layout(location=1)in vec2 b;out float vA;out float vT;void main(){vec3 p=a*uInv;float r=length(p);gl_Position=see(p,b.x>.5?1.+uStretch:1.);vT=b.y;vA=uA*smoothstep(.03,.25,r)*smoothstep(50.,5.,r)*(b.x>.5?0.:1.)*(.3+.7*b.y);gl_PointSize=2.2*uRes.y/900.*(1.+b.y);}`;
const RUN_F = `#version 300 es
precision highp float;in float vA;in float vT;out vec4 o;void main(){o=vec4(mix(vec3(1.,.78,.5),vec3(.8,.9,1.),fract(vT*7.))*vA,1);}`;
const ORB_V = AT + `layout(location=0)in vec3 a;layout(location=1)in vec4 b;out vec3 vC;void main(){vec4 q=see(a*uInv,1.);gl_Position=q;vC=b.xyz*uA*(b.w>0.?1.:smoothstep(0.,.3,q.w));gl_PointSize=clamp(b.w*uInv*uF/max(q.w,1e-6)*uRes.y,3.6*uRes.y/900.,60.)*2.;}`;
const ORB_F = `#version 300 es
precision highp float;in vec3 vC;uniform float uDot;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;o=vec4(vC*(uDot>.5?exp(-r*r*5.)-.004:1.),1);if(o.x<0.)discard;}`;

type V3 = [number, number, number];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };

export function cosmos(gl: WebGL2RenderingContext) {
  const program = (v: string, f: string) => { const pr = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(sh)); gl.attachShader(pr, sh); } gl.linkProgram(pr); return { pr, ok: gl.getProgramParameter(pr, gl.LINK_STATUS) as boolean, u: (n: string) => gl.getUniformLocation(pr, n) }; };
  const space = program(FULL_V, SPACE), gal = program(GAL_V, GAL_F), run = program(RUN_V, RUN_F), orb = program(ORB_V, ORB_F); if (![space, gal, run, orb].every((p) => p.ok)) return null;
  const none = gl.createVertexArray();
  const mesh = (d: number[], sizes: number[]) => { const vao = gl.createVertexArray(), buf = gl.createBuffer(), all = sizes.reduce((a, b) => a + b, 0); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); let o = 0; sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, all * 4, o * 4); o += s; }); return { vao, n: d.length / all }; };
  let seed = 7; const r = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const around = (lo: number, hi: number): V3 => { const l = 10 ** (lo + (hi - lo) * r()), z = 2 * r() - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z); return [Math.cos(a) * q * l, Math.sin(a) * q * l, z * l]; };
  const G: number[] = []; for (let i = 0; i < 1900; i++) G.push(...around(22.15 + 0.5 * r(), 24.9 + 0.4 * r()), 3 * 10 ** (20.1 + r() * 0.75), r(), 0.16 + 0.84 * r());
  const S: number[] = []; for (let i = 0; i < 6500; i++) { const p = around(13.6, 20.7), b = r() ** 2; S.push(...p, 0, b, ...p, 1, b); }
  // The sun stands where the light on the globe comes from. All planets are in one plane with it.
  const sun = unit([-0.72, 0.62, -0.52]), up: V3 = [0.12, 0.8, 0.62], k = sun[0] * up[0] + sun[1] * up[1] + sun[2] * up[2], n = unit([up[0] - k * sun[0], up[1] - k * sun[1], up[2] - k * sun[2]]), side = cross(n, sun), S0 = sun.map((v) => v * AU) as V3;
  const on = (R: number, a: number, o: V3): V3 => [0, 1, 2].map((i) => o[i] + R * (-sun[i] * Math.cos(a) + side[i] * Math.sin(a))) as V3, O: number[] = [], P: number[] = [];
  ([[0.387, 2.1, [0.7, 0.65, 0.6]], [0.723, 4, [1, 0.88, 0.65]], [1, 0, [0.35, 0.6, 1]], [1.524, 0.9, [1, 0.5, 0.3]], [5.2, 5.6, [1, 0.8, 0.6]], [9.54, 1.6, [1, 0.88, 0.6]], [19.2, 3.6, [0.6, 0.9, 1]], [30.1, 0.5, [0.45, 0.6, 1]]] as [number, number, V3][]).forEach(([R, a, c]) => {
    for (let i = 0; i < 720; i++) for (const j of [i, i + 1]) O.push(...on(R * AU, (j / 720) * 2 * Math.PI, S0), ...(R === 1 ? [0.5, 0.35, 0.07] : [0.13, 0.16, 0.22]), 0); P.push(...on(R * AU, a, S0), ...c, 6.4e6);
  });
  for (let i = 0; i < 180; i++) for (const j of [i, i + 1]) O.push(...on(3.84e8, (j / 180) * 2 * Math.PI, [0, 0, 0]), 0.12, 0.13, 0.15, 0); P.push(...on(3.84e8, 2.2, [0, 0, 0]), 0.6, 0.6, 0.58, 1.7e6);
  const galaxies = mesh(G, [3, 3]), stars = mesh(S, [3, 2]), dust = mesh(S.filter((_, i) => Math.floor(i / 5) % 2 === 0), [3, 2]), orbits = mesh(O, [3, 4]), planets = mesh(P, [3, 4]);
  const N = unit([0.2, 0.83, 0.52]), U = unit(cross([0.35, 0, 1], N)), V = cross(N, U), u0: V3 = U[0] > 0 ? U : [-U[0], -U[1], -U[2]];
  return {
    /** s: the place in the film; born: 0 to 1, how much of the beam has arrived; speed: powers of ten in a second; t: any clock. Draws on top of what is there. */
    draw(s: number, born: number, speed: number, t: number, W: number, H: number, shift: [number, number], F: number) {
      const L = flight(s), dist = 10 ** L; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      const bind = (p: typeof space, a = 1) => { gl.useProgram(p.pr); gl.uniform2f(p.u("uRes"), W, H); gl.uniform2f(p.u("uShift"), ...shift); gl.uniform1f(p.u("uF"), F); gl.uniform1f(p.u("uInv"), 1 / dist); gl.uniform1f(p.u("uA"), a); gl.uniform1f(p.u("uStretch"), Math.min(1.5, speed * 0.05)); return p.u; };
      const w = dist - S0[2], sunny = ss(L, 14.6, 13.4) * ss(L, 8.4, 10.4), out = ss(L, 8, 9.2);
      { const u = bind(space); gl.uniform1f(u("uE"), Math.min(400, dist / MW)); gl.uniform1f(u("uMw"), ss(L, 19.5, 20.7) * ss(L, 23.4, 22.2)); gl.uniform1f(u("uStars"), ss(L, 17, 14) * ss(L, 8.5, 9.2)); gl.uniform1f(u("uTime"), t % 10); gl.uniform1f(u("uFront"), 1.5 * (1 - ss(born, 0, 1)) ** 1.6); gl.uniform1f(u("uBeam"), out); gl.uniform1f(u("uRun"), (24.4 - L) * 4 + t * 2); gl.uniform3fv(u("uN"), N); gl.uniform3fv(u("uU"), u0); gl.uniform3fv(u("uV"), V); gl.uniform3f(u("uSun"), (S0[0] * F) / w, (S0[1] * F) / w, sunny); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      const g = ss(L, 21.1, 22) * ss(born, 0.3, 1); if (g > 0) { bind(gal, g); gl.bindVertexArray(galaxies.vao); gl.drawArrays(gl.POINTS, 0, galaxies.n); }
      const f = ss(L, 21.2, 20) * ss(L, 12.6, 14.2); if (f > 0) { bind(run, f * 0.85); gl.bindVertexArray(stars.vao); gl.drawArrays(gl.LINES, 0, stars.n); bind(run, f * 0.7); gl.bindVertexArray(dust.vao); gl.drawArrays(gl.POINTS, 0, dust.n); }
      const o = ss(L, 13.9, 13) * ss(L, 7.9, 8.9); if (o > 0) { const u = bind(orb, o); gl.uniform1f(u("uDot"), 0); gl.bindVertexArray(orbits.vao); gl.drawArrays(gl.LINES, 0, orbits.n); bind(orb, o); gl.uniform1f(u("uDot"), 1); gl.bindVertexArray(planets.vao); gl.drawArrays(gl.POINTS, 0, planets.n); }
      gl.bindVertexArray(null);
    },
  };
}
