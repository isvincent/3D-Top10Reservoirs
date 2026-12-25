import * as THREE from 'three';
import { X0, X1, Z0, Z1 } from './terrain.js';
export const skyU = { sun: { value: new THREE.Vector3(.5, .6, .3) }, sunC: { value: new THREE.Color('#fff1d6') }, top: { value: new THREE.Color('#3f86c4') }, hor: { value: new THREE.Color('#cfe3ea') }, time: { value: 0 }, night: { value: 0 }, cloud: { value: .45 } };
const N = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
export function sky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 sun,sunC,top,hor;uniform float time,night,cloud;varying vec3 d;${N}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.55));float s=max(dot(v,normalize(sun)),0.);c+=sunC*(pow(s,900.)*3.*(1.-night*.6)+pow(s,12.)*.22);
    if(v.y>.02){vec2 p=v.xz/(v.y+.18)*1.6+time*.006;float n=vn(p)*.5+vn(p*2.1+3.)*.28+vn(p*4.3)*.15+vn(p*9.)*.07;float k=smoothstep(1.-cloud-.12,1.-cloud+.28,n)*smoothstep(.02,.2,v.y);c=mix(c,mix(hor*1.08+.06,vec3(1.)*(1.-night*.85),.55-cloud*.35),k*.85);
    if(night>.3){vec2 q=floor(v.xz/(v.y+.3)*140.);c+=step(.9965,h21(q))*(1.-k)*night*.9;}}
    gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}
// kind 0：湖面（z<壩面）；1：下游河面
export function water(ter, kind, tint) {
  const u = { hm: { value: ter.tex }, lvl: { value: 0 }, tint: { value: new THREE.Color(tint) }, mud: { value: 0 }, flow: { value: kind ? .5 : 0 }, bulge: { value: 0 }, half: { value: 40 }, bell: { value: new THREE.Vector3(0, 0, 0) }, wind: { value: .35 }, kind: { value: kind }, rain: { value: 0 }, fogC: { value: new THREE.Color() }, fogR: { value: new THREE.Vector2(200, 600) } };
  for (const k in skyU) u[k] = skyU[k];
  const g = new THREE.PlaneGeometry(X1 - X0, kind ? Z1 + 4 : -Z0 + 2); g.rotateX(-Math.PI / 2); g.translate(0, 0, kind ? (Z1 - 4) / 2 : (Z0 + 2) / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: u,
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform sampler2D hm;uniform float lvl,mud,flow,time,bulge,half_,wind,night,rain,kind;uniform vec3 tint,sun,sunC,top,hor,fogC;uniform vec2 fogR;uniform vec3 bell;varying vec3 w;${N}
    float wv(vec2 p){float t=time;return vn(p*.35+vec2(t*.22,t*.13))*.55+vn(p*.9-vec2(t*.3,-t*.18))*.28+vn(p*2.3+vec2(-t*.4,t*.5))*.17;}
    void main(){vec2 p=w.xz;
      if(kind<.5){float q=clamp(p.x/half_,-1.,1.);if(p.y>-bulge*(1.-q*q)+.2)discard;if(distance(p,bell.xy)<bell.z)discard;}
      float h=texture2D(hm,vec2((p.x-(${X0.toFixed(1)}))/${(X1 - X0).toFixed(1)},(p.y-(${Z0.toFixed(1)}))/${(Z1 - Z0).toFixed(1)})).r;float dep=lvl-h;if(dep<-.5)discard;
      vec2 q=p;if(kind>.5)q.y-=time*(1.+flow*7.);
      float e=.35,a=wv(q),b=wv(q+vec2(e,0.)),c=wv(q+vec2(0.,e));float amp=.5+wind*1.6+flow*1.2+rain*.8;vec3 V=normalize(cameraPosition-w);float dist=length(cameraPosition-w);amp*=1./(1.+dist*.008);
      vec3 n=normalize(vec3((a-b)*amp,e*1.6,(a-c)*amp));vec3 R=reflect(-V,n);R.y=abs(R.y);
      vec3 sk=mix(hor,top,pow(R.y,.6));float F=.03+.75*pow(1.-max(dot(n,V),0.),4.);
      vec3 deep=mix(tint*.42,vec3(.36,.27,.16),mud),sh=mix(tint*1.25+.06,vec3(.62,.49,.31),mud);float k=1.-exp(-max(dep,0.)*.28);vec3 col=mix(sh,deep,k)*(1.-night*.82);
      col=mix(col,sk,F);float s=pow(max(dot(normalize(n*vec3(.6,1.,.6)),normalize(normalize(sun)+V)),0.),260.);col+=sunC*s*1.1*(1.-night*.4);
      float fo=smoothstep(.75,.05,dep)*smoothstep(.35,.7,vn(q*1.6+time*.35));if(kind>.5)fo=max(fo*.7,flow*smoothstep(.58,.82,vn(q*vec2(1.2,.35)))*.85);
      fo=max(fo,wind*wind*smoothstep(.74,.86,a)*.55);fo=max(fo,rain*step(.93,h21(floor(p*3.)+floor(time*9.)))*.35);col=mix(col,vec3(.93,.96,.95)*(1.-night*.7)*mix(vec3(1.),vec3(.85,.75,.6),mud),fo);
      float al=mix(.55,.97,k);al=max(al,fo);float f=smoothstep(fogR.x,fogR.y,dist);col=mix(col,fogC,f);
      gl_FragColor=vec4(col,al);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`.replaceAll('half_', 'halfW') }));
  u.halfW = u.half; m.renderOrder = kind ? 1 : 2; m.userData.u = u; m.name = kind ? 'river' : 'lake'; return m;
}
// 沿路徑流動的白水帶（溢洪道、壩頂水舌、放水管）
export function flowMat(mud = 0) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time: skyU.time, amt: { value: 0 }, mud: { value: mud }, night: skyU.night, sp: { value: 1 } },
    vertexShader: 'varying vec2 v;uniform float amt;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float time,amt,mud,night,sp;varying vec2 v;${N}
    void main(){if(amt<.01)discard;float t=time*sp;float n=vn(vec2(v.x*14.,v.y*.8-t*7.))*.5+vn(vec2(v.x*34.,v.y*2.2-t*12.))*.35+vn(vec2(v.x*70.,v.y*4.-t*15.))*.15;float ed=smoothstep(0.,.08,v.x)*smoothstep(1.,.92,v.x);
    vec3 c=mix(mix(vec3(.55,.76,.78),vec3(.55,.42,.26),mud),mix(vec3(.97,.99,.98),vec3(.86,.76,.6),mud),smoothstep(.28,.62,n));float a=ed*smoothstep(.1,.5,n+amt*.6)*min(1.,amt*2.2);gl_FragColor=vec4(c*(1.-night*.7),a*.94);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
}
// pts: [Vector3], side: 寬度方向, w: 寬度（數值或函式）
export function ribbon(pts, w, side) {
  const p = [], uv = [], ix = []; let L = 0;
  pts.forEach((c, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; if (i) L += c.distanceTo(pts[i - 1]);
    const s = side || new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize(), k = (typeof w === 'function' ? w(i / (pts.length - 1)) : w) / 2, S = 6;
    for (let j = 0; j <= S; j++) { const t = j / S * 2 - 1; p.push(c.x + s.x * k * t, c.y + (s.y || 0) * k * t, c.z + s.z * k * t); uv.push(j / S, L / 4); }
    if (i) for (let j = 0; j < S; j++) { const o = i * (S + 1) + j, q = o - S - 1; ix.push(q, o, q + 1, q + 1, o, o + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// 水花與霧氣粒子
export class Spray {
  constructor(n, color = '#ffffff') {
    this.n = n; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.l = new Float32Array(n).fill(0); this.src = []; this.amt = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('l', new THREE.BufferAttribute(this.l, 1));
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, night: skyU.night },
      vertexShader: 'attribute float l;varying float a;void main(){a=l;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=(l>0.?(2.2-l)*420.:0.)/-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform vec3 c;uniform float night;varying float a;void main(){float d=length(gl_PointCoord-.5);if(a<=0.||d>.5)discard;gl_FragColor=vec4(c*(1.-night*.7),smoothstep(.5,.05,d)*a*.3);\n#include <colorspace_fragment>\n}' }));
    this.m.frustumCulled = false; this.m.renderOrder = 6;
  }
  // src: {p:Vector3, r:半徑, up, out:Vector3, amt}
  tick(dt) {
    const S = this.src.filter(s => s.amt > .02), { p, v, l, n } = this; let any = false;
    for (let i = 0; i < n; i++) {
      if (l[i] > 0) { l[i] -= dt * .75; v[i * 3 + 1] -= 7 * dt; p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt; any = true; }
      else if (S.length && Math.random() < .25) { const s = S[i % S.length]; if (Math.random() > s.amt) continue; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * s.r; p[i * 3] = s.p.x + Math.cos(a) * r; p[i * 3 + 1] = s.p.y; p[i * 3 + 2] = s.p.z + Math.sin(a) * r * .6; v[i * 3] = (Math.random() - .5) * 3 + (s.out?.x || 0); v[i * 3 + 1] = (s.up || 5) * (.4 + Math.random() * .8); v[i * 3 + 2] = (Math.random() - .5) * 3 + (s.out?.z || 0); l[i] = .6 + Math.random() * .4; any = true; }
      else l[i] = 0;
    }
    this.m.visible = any; if (any) { this.m.geometry.attributes.position.needsUpdate = true; this.m.geometry.attributes.l.needsUpdate = true; }
  }
}
