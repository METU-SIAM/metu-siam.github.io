// The picture of the journey: one camera that comes down from 24,000 km to a lit window, without a cut, and ends in its light.
import { DOT, EARTH, LAT, type Metu, type World, metu, onEarth, world } from "./journeyMap";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const seg = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export type Label = { text: string; at: [number, number, number]; from: number; to: number };

const SKY_V = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const SKY = `#version 300 es
precision highp float;uniform vec2 uRes,uShift;uniform vec3 uEye,uX,uY,uZ;uniform mat3 uSpin,uGeo;uniform float uF,uGlobe,uOn,uLand,uTime;uniform sampler2D uMap;out vec4 o;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y-uShift;vec3 d=normalize(uX*p.x+uY*p.y-uZ*uF);vec3 c=vec3(.0014,.0018,.003);
 if(uGlobe>.001){vec3 e=uEye+vec3(0,0,1.);float b=dot(e,d),q=dot(e,e)-b*b,h=b*b-dot(e,e)+1.;vec3 g=vec3(0);vec3 sun=normalize(vec3(-.72,.62,-.52));
  vec3 a=e-d*b;float r=sqrt(q);
  if(h<0.||b>0.){vec3 s=floor(d*190.);float k=hash(s);vec3 f=fract(d*190.)-.5;g+=step(.9965,k)*smoothstep(.34,0.,length(f))*(.25+.75*hash(s+7.))*.8;
   float day=clamp(dot(a/r,sun)*1.1+.62,0.,1.);float x=r-1.;g+=(vec3(.10,.27,.62)*exp(-x*34.)*.9+vec3(.42,.66,1.)*exp(-x*150.)*.8)*(day*day*1.25+.05);}
  else{vec3 n=e+d*(-b-sqrt(h));float mu=max(0.,-dot(n,d));vec3 t=uSpin*n,w=uGeo*t;float lat=asin(clamp(w.z,-1.,1.)),lon=atan(w.y,w.x);float land=texture(uMap,vec2(lon/6.2831853+.5,.5-lat/3.14159265)).r*uLand;
   float day=smoothstep(-.12,.5,dot(n,sun));g=mix(vec3(.0035,.007,.014),vec3(.019,.022,.026),land)*(.5+.5*mu);g+=mix(vec3(.02,.06,.13),vec3(.12,.13,.1),land)*day*.9;
   float rim=pow(1.-mu,3.2);g+=vec3(.12,.32,.7)*rim*(.06+1.1*clamp(dot(n,sun)+.45,0.,1.));}
  c=mix(c,g,uGlobe);}
 c*=uOn;c=pow(c*1.6,vec3(1./2.2));c+=(hash(vec3(gl_FragCoord.xy,uTime))-.5)/170.;o=vec4(c,1);}`;
const HEAD = `#version 300 es
precision highp float;uniform vec2 uRes,uShift;uniform vec3 uEye,uX,uY,uZ;uniform mat3 uSpin;uniform float uF,uUnit,uRound,uNear,uFar;
vec4 see(vec3 a,out float dist,out float back){vec3 p=a/uUnit;back=1.;if(uRound>.5){p.z+=1.;p=p*uSpin;back=dot(p,uEye+vec3(0,0,1)-p);p.z-=1.;}p-=uEye;float x=dot(p,uX),y=dot(p,uY),w=-dot(p,uZ);dist=w;return vec4((x*uF+uShift.x*w)*2.*uRes.y/uRes.x,(y*uF+uShift.y*w)*2.,(uFar+uNear)/(uFar-uNear)*w-2.*uFar*uNear/(uFar-uNear),w);}
`;
const DOT_V = HEAD + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;uniform float uMin,uMax,uAlpha,uTime,uFog;out float vA;out float vT;
void main(){float w,k;gl_Position=see(a,w,k);float s=b.x/uUnit*uF/max(w,1e-9)*uRes.y;vA=uAlpha*b.y*min(1.,.35+s/uMin*.65)*(.86+.14*sin(uTime*(1.+b.z*2.)+b.z*60.));if(uFog>0.)vA*=exp(-w/uFog);gl_PointSize=clamp(s,uMin,uMax)*2.4;vT=b.z;if(k<.0||w<=uNear||vA<.004){gl_Position=vec4(2,2,2,1);gl_PointSize=0.;}}`;
const DOT_F = `#version 300 es
precision highp float;in float vA;in float vT;uniform vec3 uA,uB;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float g=exp(-r*r*5.5)-.004;if(g<0.)discard;o=vec4(mix(uA,uB,vT)*g*vA,1);}`;
const LINE_V = HEAD + `layout(location=0)in vec3 a;layout(location=1)in float b;uniform float uAlpha,uFog;out float vA;void main(){float w,k;gl_Position=see(a,w,k);vA=uAlpha*b*(uFog>0.?exp(-max(w,0.)/uFog):1.)*smoothstep(0.,uRound>.5?.12:-1.,k);}`;
const LINE_F = `#version 300 es
precision highp float;in float vA;uniform vec3 uA;out vec4 o;void main(){o=vec4(uA*vA,1);}`;
const WALL_V = HEAD + `layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec3 u;uniform float uRise;out vec3 vN,vU,vP;flat out float vI;void main(){float w,k;vec3 q=vec3(a.xy,a.z*uRise);gl_Position=see(q,w,k);vN=n;vU=vec3(u.x,a.z,u.y);vP=vec3(a.xy,w*uUnit);vI=u.z;}`;
const WALL_F = `#version 300 es
precision highp float;in vec3 vN,vU,vP;flat in float vI;uniform float uAlpha,uFog,uHome,uTime;out vec4 o;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float home=vI<.5?1.:0.;vec3 moon=normalize(vec3(-.5,-.55,.66));float l=max(0.,dot(vN,moon));
 vec3 c=mix(vec3(.0045,.0052,.007),vec3(.017,.0195,.025),l)*(vN.z>.5?1.15:1.);vec3 warm=mix(vec3(1.,.5,.1),vec3(1.,.74,.34),hash(vec2(vI,3.)));
 if(vN.z<.5){float W=home>.5?2.6:3.1,F=3.5;float side=floor(vU.x/W+.5);vec2 g=vec2(home>.5?fract((vU.x-.5*mod(vU.z,W))/W):fract(vU.x/W),fract((vU.y)/F));vec2 id=vec2(home>.5?floor((vU.x-.5*mod(vU.z,W))/W):floor(vU.x/W),floor(vU.y/F));
  vec2 fw=fwidth(vec2(vU.x/W,vU.y/F))*1.2+.004;float in_=smoothstep(.2-fw.x,.2+fw.x,g.x)*smoothstep(.8+fw.x,.8-fw.x,g.x)*smoothstep(.28-fw.y,.28+fw.y,g.y)*smoothstep(.8+fw.y,.8-fw.y,g.y);
  float bar=home>.5?1.-.75*smoothstep(.02+fw.x,.0,abs(g.x-.5)):1.;in_*=home>.5?step(0.,vU.x-.5*mod(vU.z,W))*step(vU.x,vU.z-.5*mod(vU.z,W))*step(vU.y,10.5):1.;
  float h=hash(id+vec2(vI*7.3+floor(vN.x*9.),floor(vN.y*9.)));float on=home>.5?step(1.-mix(.4,.82,uHome),h):step(.72,h);float far=clamp(max(fw.x,fw.y)*1.4,0.,1.);
  float lit=mix(in_*bar*on,home>.5?.5:.07,far);float shade=home>.5?.72+.28*smoothstep(.28,.75,g.y)+.25*hash(id*3.7):1.;
  c+=warm*lit*(home>.5?1.05:.42)*shade;c+=vec3(.012,.016,.022)*in_*bar*(1.-on)*(1.-far);
  c+=warm*(home>.5?.05*exp(-vU.y*.16):.012*exp(-vU.y*.3));if(home>.5)c*=1.-.35*smoothstep(.06,.0,abs(fract(vU.y/F+.5)-.5))*(1.-far);}
 else if(home>.5)c+=mix(vec3(.55,.36,.05),vec3(.012,.0085,.003),smoothstep(2200.,500.,vP.z));
 c*=exp(-vP.z/uFog);c=pow(c*1.6,vec3(1./2.2));o=vec4(c*uAlpha,1);}`;

/** The middle window of the top floor: its centre in metres from the institute, and the direction in which it looks. */
const WINDOW = { at: [-5.7, -10.05, 8.89], turn: 4.09 };
/** Its light. It is all that one sees of the inside: when the eye is in the window, the picture is one colour, and the journey is over. */
const GLOW = `#version 300 es
precision highp float;uniform vec2 uRes,uShift;uniform vec3 uEye,uX,uY,uZ;uniform float uF,uAlpha,uIn;out vec4 o;
const vec3 C=vec3(-5.7,-10.05,8.89),A=vec3(.99745,.07133,0.),N=vec3(-.07133,.99745,0.);
void main(){vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y-uShift;vec3 e=uEye-C,d=uX*p.x+uY*p.y-uZ*uF,c=mix(vec3(1.,.93,.6),vec3(1.,.7608,.102),uIn);float z=dot(e,N),w=dot(d,N),a=1.;
 if(z<0.){if(w<=0.)discard;vec3 h=e-d*z/w;vec2 q=abs(vec2(dot(h,A),h.z))-vec2(.78,.91);float k=length(max(q,0.))+min(max(q.x,q.y),0.),f=fwidth(k);a=smoothstep(f,-f,k);a=max(a,.55*uIn*exp(-max(k,0.)*2.2));}
 o=vec4(c,a*uAlpha);}`;

/** Sodium light: the yellow of street lamps, a single colour near 589 nanometres. */
const SODIUM = [1, 0.66, 0.08], PALE = [1, 0.86, 0.55], PINE = [0.12, 0.36, 0.25], LEAF = [0.34, 0.5, 0.26];

export function scene(gl: WebGL2RenderingContext) {
  const program = (v: string, f: string) => {
    const pr = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(sh)); gl.attachShader(pr, sh); }
    gl.linkProgram(pr); const at = new Map<string, WebGLUniformLocation | null>(); return { pr, u: (n: string) => { if (!at.has(n)) at.set(n, gl.getUniformLocation(pr, n)); return at.get(n)!; }, ok: gl.getProgramParameter(pr, gl.LINK_STATUS) as boolean };
  };
  const sky = program(SKY_V, SKY), dot = program(DOT_V, DOT_F), line = program(LINE_V, LINE_F), wall = program(WALL_V, WALL_F), glow = program(SKY_V, GLOW); if (![sky, dot, line, wall, glow].every((p) => p.ok)) return null;
  type Mesh = { vao: WebGLVertexArrayObject; n: number }; const mesh = (d: Float32Array, sizes: number[]): Mesh => { const vao = gl.createVertexArray()!, all = sizes.reduce((a, b) => a + b, 0); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); let o = 0; sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, all * 4, o * 4); o += s; }); return { vao, n: d.length / all }; };
  const none = gl.createVertexArray(), map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let far: Record<"coast" | "border" | "lights", Mesh> | null = null, near: Record<"streets" | "lamps" | "ways" | "near" | "trees" | "edge" | "shore" | "walls", Mesh> | null = null, farAt = 0, nearAt = 0;
  // From the place of a point on the globe to its longitude and latitude
  const la = (LAT * Math.PI) / 180, lo = (32.7778859 * Math.PI) / 180, sl = Math.sin(la), cl = Math.cos(la), so = Math.sin(lo), co = Math.cos(lo), GEO = new Float32Array([-so, co, 0, -sl * co, -sl * so, cl, cl * co, cl * so, sl]);

  return {
    world(w: World) { const d = world(w); far = { coast: mesh(d.coast, [3, 1]), border: mesh(d.border, [3, 1]), lights: mesh(d.lights, [3, 3]) }; gl.bindTexture(gl.TEXTURE_2D, map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, d.land); },
    metu(m: Metu) { const d = metu(m), L = [3, 1], D = [3, DOT - 3]; near = { streets: mesh(d.streets, L), lamps: mesh(d.lamps, D), ways: mesh(d.ways, L), near: mesh(d.near, D), trees: mesh(d.trees, D), edge: mesh(d.edge, L), shore: mesh(d.shore, L), walls: mesh(d.walls, [3, 3, 3]) }; },
    /** z: the chapter, as a number that changes smoothly. Gives back a function from a place to the screen, and the height of the eye. */
    draw(z: number, t: number, W: number, H: number, on: number, still: boolean, far10 = 0, after?: (shift: [number, number], F: number) => void) {
      const wide = W / H, slim = wide < 0.9, F = 1.55, key = (v: number[]) => { const i = Math.min(v.length - 2, Math.floor(z)), f = z - i; return mix(v[i], v[i + 1], f); }, fit = slim ? 1.5 : 1;
      const dist = Math.exp(key([Math.log(slim ? 3.1e7 : 2.55e7), Math.log(2.4e6 * (slim ? 1.75 : 1)), Math.log(30000 * fit), Math.log(3000 * fit), Math.log(118 * fit), Math.log(1.5)]) + far10 * Math.LN10), pitch = key([90, 88, 72, 48, 21, 1.5]) * (Math.PI / 180), turn = (key([0, 0, -8, -26, -24, WINDOW.turn]) + (still ? 0 : Math.sin(t * 0.09) * mix(5 * seg(z, 3.2, 4), 1.6, seg(z, 4, 4.5)))) * (Math.PI / 180);
      const sx = slim ? key([0.02, 0, 0, 0, 0, 0]) : key([0.33, 0.06, 0.26, 0.24, 0.36, 0]) * Math.min(1, wide / 1.6), sy = slim ? key([0.2, 0.17, 0.17, 0.17, 0.12, 0]) : key([-0.03, 0.06, 0.04, 0.03, 0, 0]);
      const spin = (still ? -0.5 : -0.62 + 0.34 * Math.sin(t * 0.045)) * (1 - seg(z, 0.05, 0.9)), c = Math.cos(spin), s = Math.sin(spin), [ay, az] = [cl, sl], C = 1 - c, R = new Float32Array([c, az * s, -ay * s, -az * s, c + ay * ay * C, ay * az * C, ay * s, ay * az * C, c + az * az * C]); // around the axis of the earth
      const unit = dist > 60000 ? EARTH : dist, cp = Math.cos(pitch), sp = Math.sin(pitch), ct = Math.cos(turn), st = Math.sin(turn), go = seg(z, 4, 4.5), deep = 2.2 * seg(z, 4.6, 5), wt = (WINDOW.turn * Math.PI) / 180, aim = [(WINDOW.at[0] - Math.sin(wt) * deep) * go, (WINDOW.at[1] + Math.cos(wt) * deep) * go, mix(mix(0, 4.2, seg(z, 3.4, 4)), WINDOW.at[2] - 0.05, go)], Z = [st * cp, -ct * cp, sp], X = [ct, st, 0], Y = [-st * sp, ct * sp, cp], eye = Z.map((v, k) => (v * dist + aim[k]) / unit);
      const bind = (p: typeof sky, round = false) => { gl.useProgram(p.pr); const u = p.u; gl.uniform2f(u("uRes"), W, H); gl.uniform2f(u("uShift"), sx, sy); gl.uniform3fv(u("uEye"), round && unit !== EARTH ? eye.map((v) => (v * unit) / EARTH) : eye); gl.uniform3fv(u("uX"), X); gl.uniform3fv(u("uY"), Y); gl.uniform3fv(u("uZ"), Z); gl.uniform1f(u("uF"), F); gl.uniformMatrix3fv(u("uSpin"), false, R); const U = round ? EARTH : unit; gl.uniform1f(u("uUnit"), U); gl.uniform1f(u("uRound"), round ? 1 : 0); gl.uniform1f(u("uNear"), (dist * 0.03) / U); gl.uniform1f(u("uFar"), (dist * 60 + 2000) / U); return u; };
      if (far) farAt = still ? 1 : Math.min(1, farAt + 0.018); if (near) nearAt = still ? 1 : Math.min(1, nearAt + 0.018);
      const D = Math.log10(dist), px = H / 780; gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
      { const u = bind(sky, true); gl.uniformMatrix3fv(u("uGeo"), false, GEO); gl.uniform1f(u("uGlobe"), seg(D, 4.75, 5.4)); gl.uniform1f(u("uOn"), on * (1 - seg(D, 8.5, 9.2))); gl.uniform1f(u("uLand"), farAt); gl.uniform1f(u("uTime"), still ? 0 : t % 10); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      const dim = on;
      if (near && D < 4.3) { gl.enable(gl.DEPTH_TEST); const u = bind(wall); gl.uniform1f(u("uRise"), seg(D, 4.2, 3.7)); gl.uniform1f(u("uAlpha"), seg(D, 4.25, 3.75) * dim * nearAt); gl.uniform1f(u("uFog"), dist * 3.2 + 260); gl.uniform1f(u("uHome"), seg(z, 3, 3.9)); gl.bindVertexArray(near.walls.vao); gl.drawArrays(gl.TRIANGLES, 0, near.walls.n); gl.depthMask(false); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const lines = (m: Mesh, a: number, col: number[], round = false, fog = 0) => { if (a < 0.004) return; const u = bind(line, round); gl.uniform1f(u("uAlpha"), a * dim); gl.uniform1f(u("uFog"), fog / unit); gl.uniform3fv(u("uA"), col); gl.bindVertexArray(m.vao); gl.drawArrays(gl.LINES, 0, m.n); };
      const dots = (m: Mesh, a: number, min: number, max: number, A: number[], B: number[], round = false, fog = 0) => { if (a < 0.004) return; const u = bind(dot, round); gl.uniform1f(u("uAlpha"), a * dim); gl.uniform1f(u("uMin"), min * px); gl.uniform1f(u("uMax"), max * px); gl.uniform1f(u("uTime"), still ? 0 : t); gl.uniform1f(u("uFog"), fog / unit); gl.uniform3fv(u("uA"), A); gl.uniform3fv(u("uB"), B); gl.bindVertexArray(m.vao); gl.drawArrays(gl.POINTS, 0, m.n); };
      if (far) { const o = seg(D, 5, 5.7) * farAt * (1 - seg(D, 7.7, 8.3)); lines(far.coast, o * 0.2, [0.45, 0.62, 0.85], true); lines(far.border, o * seg(z, 0.3, 0.9) * 0.7, SODIUM, true); dots(far.lights, seg(D, 4.7, 5.5) * farAt * (1 - seg(far10, 0.01, 0.3)) * mix(0.75, 1, seg(z, 0.2, 1)), 1.15, 7, SODIUM, PALE, true); }
      if (near) {
        const city = seg(D, 5.9, 5.1) * nearAt, close = seg(D, 4.05, 3.6) * nearAt, fog = dist * 2.6 + 200;
        lines(near.streets, city * mix(0.1, 0.75, seg(D, 5.2, 4.4)) * mix(1, 0.4, seg(D, 3.8, 3)), SODIUM, false, fog); dots(near.lamps, city * mix(0.4, 1.7, seg(D, 5.3, 4.4)) * mix(1, 0.75, seg(D, 3.9, 3)), 1.35, 7, SODIUM, PALE, false, fog);
        lines(near.edge, seg(D, 5, 4.4) * seg(D, 3, 3.6) * nearAt * 0.55, [0.75, 0.85, 1]); lines(near.shore, close * 0.35, [0.3, 0.5, 0.7], false, fog);
        lines(near.ways, close * mix(0.5, 0.12, seg(D, 3.3, 2.3)), SODIUM, false, fog); dots(near.near, close * mix(1.7, 0.75, seg(D, 3.2, 2.2)), 1.5, 26, SODIUM, PALE, false, fog); dots(near.trees, seg(D, 4.6, 3.9) * nearAt * mix(0.8, 3.2, seg(D, 3.3, 2.2)), 1.25, 9, PINE, LEAF, false, fog);
      }
      after?.([sx, sy], F);
      if (near && z > 4.02) { gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const u = bind(glow); gl.uniform3fv(u("uEye"), eye.map((v) => v * unit)); gl.uniform1f(u("uAlpha"), seg(z, 4.02, 4.4) * nearAt * on); gl.uniform1f(u("uIn"), seg(z, 4.45, 4.9)); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      const height = dist * sp;
      const place = (a: [number, number, number]) => { const q = [a[0] / unit - eye[0], a[1] / unit - eye[1], a[2] / unit - eye[2]], w = -(q[0] * Z[0] + q[1] * Z[1] + q[2] * Z[2]), x = (q[0] * X[0] + q[1] * X[1]) * F, y = (q[0] * Y[0] + q[1] * Y[1] + q[2] * Y[2]) * F; return w > 0 ? ([x / w + sx + wide / 2, 0.5 - (y / w + sy)] as const) : null; }; // in heights of the picture, from the top left
      return { place, height };
    },
  };
}
export const ANKARA: Label = { text: "Ankara", at: onEarth(32.85, 39.93), from: 0.62, to: 1.22 };
