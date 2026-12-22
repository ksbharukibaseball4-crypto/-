import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1080, H = 1920;
const TL = await (await fetch('timeline.json')).json();
const SP = await (await fetch('scenes.json')).json();
const SC = TL.scenes;

// ---------------- renderer ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07060b);
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 200);
camera.setViewOffset(W, H, 0, 150, W, H);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.55, 0.55, 0.22); composer.addPass(bloom);
const finish = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uT*7.13)*43758.5453); }
  void main(){ vec2 d=(vUv-.5); float ca=0.0016*length(d)*2.;
    vec3 c; c.r=texture2D(tDiffuse,vUv+d*ca*2.).r; c.g=texture2D(tDiffuse,vUv).g; c.b=texture2D(tDiffuse,vUv-d*ca*2.).b;
    float v=1.-smoothstep(.35,.95,length(d*vec2(1.,.75))); c*=mix(.55,1.,v);
    c+= (h(vUv*1000.)-.5)*0.022; gl_FragColor=vec4(c,1.); }`
});
composer.addPass(finish); composer.addPass(new OutputPass());

// ---------------- helpers ----------------
const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const ease = (u) => { u = Math.min(Math.max(u, 0), 1); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const FLOOR = -3.0;

function canvasTex(draw, s = 256) { const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const starTex = canvasTex((g, s) => {
  const m = s / 2; let gr = g.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.08, 'rgba(255,235,200,0.6)'); gr.addColorStop(0.35, 'rgba(255,210,160,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  for (const [w, h] of [[s, 3], [3, s * 0.75]]) { const l = g.createLinearGradient(m - w / 2, m - h / 2, m + w / 2, m + h / 2); g.globalCompositeOperation = 'lighter';
    const gg = w > h ? g.createLinearGradient(0, m, s, m) : g.createLinearGradient(m, m - h / 2, m, m + h / 2); gg.addColorStop(0, 'rgba(255,240,220,0)'); gg.addColorStop(0.5, 'rgba(255,245,230,0.95)'); gg.addColorStop(1, 'rgba(255,240,220,0)');
    g.fillStyle = gg; g.fillRect(m - w / 2, m - h / 2, w, h); }
}, 512);

// ---------------- background: light cones, floor, dust ----------------
function beam(x, z, top, bot, h, inten, tilt) {
  const geo = new THREE.CylinderGeometry(top, bot, h, 64, 1, true);
  const mat = new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: { uI: { value: inten } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uI; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(abs(dot(vN,vV)),2.2); float y=pow(vUv.y,1.6)*smoothstep(0.,.25,vUv.y); gl_FragColor=vec4(vec3(1.,.93,.82)*f*y*uI,1.); }` });
  const m = new THREE.Mesh(geo, mat); m.position.set(x, 13 - h / 2 + 0.0, z); m.rotation.z = tilt; scene.add(m); return m;
}
const beams = [beam(0, -1, 0.35, 4.6, 17, 0.11, 0), beam(-0.6, -2, 0.2, 2.6, 17, 0.07, -0.12), beam(0.7, -2.5, 0.2, 2.8, 17, 0.06, 0.14), beam(0, -3, 0.1, 1.2, 17, 0.08, 0.02)];
const floorMat = new THREE.ShaderMaterial({ ...add, uniforms: { uA: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uA; varying vec2 vUv; void main(){ vec2 p=vUv*2.-1.; float r=length(p); float g=exp(-r*r*18.)*0.035 + exp(-pow((r-.30)/.0015,2.))*0.03 + exp(-pow((r-.5)/.0015,2.))*0.018; gl_FragColor=vec4(vec3(.75,.72,.95)*g*uA,1.); }` });
const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 96), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; scene.add(floor);

const ND = 2600; const dpos = new Float32Array(ND * 3); const dseed = new Float32Array(ND);
let rs = 12345; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
for (let i = 0; i < ND; i++) { dpos[i * 3] = (rnd() - .5) * 30; dpos[i * 3 + 1] = rnd() * 17 - 6; dpos[i * 3 + 2] = rnd() * 30 - 16; dseed[i] = rnd(); }
const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3)); dgeo.setAttribute('seed', new THREE.BufferAttribute(dseed, 1));
const dmat = new THREE.ShaderMaterial({ ...add, uniforms: { uT: { value: 0 }, uA: { value: 1 } },
  vertexShader: `attribute float seed; uniform float uT; varying float vB; varying float vS; void main(){ vec3 p=position; p.y+= mod(uT*0.06*(0.4+seed)+seed*17.,17.)-8.5 + 0.0; p.y=mod(p.y+6.,17.)-6.; p.x+=sin(uT*.2+seed*30.)*.25;
    vec4 mv=modelViewMatrix*vec4(p,1.); float beamd=length(p.xz-vec2(0.,-1.)); vB=(0.12+0.9*exp(-beamd*beamd*.12))*(0.4+0.6*seed); vS=seed;
    float dz=-mv.z; float coc=abs(dz-17.)*0.55; float dzn=dz/31.; float coc2=abs(dz-31.)*0.18; gl_PointSize=(1.2+coc2*2.2)*(0.5+seed)*1.6/dzn; vB/= (1.+coc2*coc2*0.6); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform float uA; varying float vB; varying float vS; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.15,d); gl_FragColor=vec4(vec3(1.,.95,.88)*a*vB*uA*0.35,1.); }` });
scene.add(new THREE.Points(dgeo, dmat));

// ---------------- discs ----------------
const discVS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const discFS = `uniform vec3 uCol; uniform float uOp; uniform float uT; uniform float uSpin; uniform float uUnder; varying vec2 vUv;
void main(){ vec2 p=(vUv*2.-1.)*1.12; float r=length(p); float a=atan(p.y,p.x);
 float inside=smoothstep(1.0,0.992,r);
 float fill=inside*(0.025+0.22*pow(r,5.));
 float rings=0.; rings+=exp(-pow((r-.33)/.004,2.))*.30; rings+=exp(-pow((r-.52)/.0035,2.))*.40; rings+=exp(-pow((r-.71)/.003,2.))*.35; rings+=exp(-pow((r-.88)/.003,2.))*.55;
 float groove=inside*0.035*(0.5+0.5*sin(r*220.));
 float seg=step(.6,r)*step(r,.69)*smoothstep(.0,.2,sin(a*6.+uT*uSpin*.5))*0.10;
 float ticks=step(1.035,r)*step(r,1.06)*smoothstep(.82,1.,cos(a*120.))*0.9 + step(1.035,r)*step(r,1.09)*smoothstep(.985,1.,cos(a*12.))*1.2;
 float sw=inside*pow(max(0.,cos(a-uT*uSpin)),36.)*smoothstep(.2,1.,r)*0.9;
 float edge=exp(-pow((r-1.)/.006,2.))*1.8 + exp(-pow((r-1.)/.04,2.))*0.12;
 float v=(fill+rings+groove+seg+ticks+sw+edge); if(uUnder>0.5) v=fill*1.2+edge*.5;
 gl_FragColor=vec4(uCol*v*uOp,1.); }`;
const COL = { kyuryo: [0.75, 0.78, 1.0], h1: [0.5, 0.5, 0.62], h2: [0.5, 0.5, 0.62], cap: [1.0, 0.35, 0.32], bank: [0.42, 0.66, 1.05], kaisha: [1.05, 0.74, 0.38],
  pool: [1.0, 0.66, 0.32], tax: [1.0, 0.33, 0.33], e1: [0.45, 0.95, 0.72], e2: [0.45, 0.95, 0.72], e3: [0.45, 0.95, 0.72], e4: [0.45, 0.95, 0.72] };
const LAB = { kyuryo: ['給料', 'SALARY'], cap: ['上限', 'LIMIT'], bank: ['銀行', 'BANK'], kaisha: ['会社', 'COMPANY'], pool: ['現金', 'CASH'], tax: ['税金', 'TAX'],
  e1: ['家賃', ''], e2: ['車', ''], e3: ['通信', ''], e4: ['出張', ''], h1: ['?', ''], h2: ['?', ''] };
const D = {};
for (const [k, c] of Object.entries(COL)) {
  const g = new THREE.Group(); const col = new THREE.Vector3(...c);
  const mk = (under) => new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: { uCol: { value: col }, uOp: { value: 1 }, uT: { value: 0 }, uSpin: { value: 0.3 }, uUnder: { value: under } }, vertexShader: discVS, fragmentShader: discFS });
  const top = new THREE.Mesh(new THREE.CircleGeometry(1.12, 160), mk(0)); top.rotation.x = -Math.PI / 2; g.add(top);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(1.12, 160), mk(1)); bot.rotation.x = -Math.PI / 2; bot.position.y = -0.07; g.add(bot);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.07, 160, 1, true), new THREE.MeshBasicMaterial({ ...add, color: new THREE.Color(c[0] * .5, c[1] * .5, c[2] * .5), side: THREE.DoubleSide, opacity: 1 }));
  rim.position.y = -0.035; g.add(rim);
  scene.add(g); D[k] = { g, mats: [top.material, bot.material], rim, col: c };
}

// ---------------- figure ----------------
const figMat = new THREE.ShaderMaterial({ transparent: true, uniforms: { uA: { value: 1 }, uRim: { value: new THREE.Vector3(1.0, 0.75, 0.6) } },
  vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); vY=(modelMatrix*vec4(position,1.)).y; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform float uA; uniform vec3 uRim; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f=pow(1.-abs(dot(vN,vV)),2.5); vec3 base=mix(vec3(.05,.04,.10),vec3(.20,.18,.40),clamp((vY+3.3)/2.2,0.,1.)); vec3 c=base*.8+uRim*f*.75+vec3(.4,.45,1.)*max(vN.y,0.)*.12; gl_FragColor=vec4(c,uA); }` });
const fig = new THREE.Group();
function part(geo, x, y, z, rx = 0, rz = 0) { const m = new THREE.Mesh(geo, figMat); m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; fig.add(m); return m; }
part(new THREE.SphereGeometry(0.125, 32, 24), 0, 1.84, 0);
part(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 16), 0, 1.69, 0);
const torso = part(new THREE.CapsuleGeometry(0.19, 0.42, 8, 24), 0, 1.33, 0); torso.scale.set(1.15, 1, 0.68);
for (const s of [-1, 1]) {
  part(new THREE.CapsuleGeometry(0.052, 0.55, 6, 16), s * 0.27, 1.25, 0, 0, s * 0.06);
  const leg = part(new THREE.CapsuleGeometry(0.075, 0.78, 6, 16), s * 0.1, 0.5, 0, 0, s * 0.02);
  part(new THREE.CapsuleGeometry(0.05, 0.12, 4, 12), s * 0.1, 0.04, 0.06, Math.PI / 2);
}
fig.scale.setScalar(1.05); scene.add(fig);
const figRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.36, 96), new THREE.MeshBasicMaterial({ ...add, color: new THREE.Color(0.5, 0.5, 0.9), side: THREE.DoubleSide }));
figRing.rotation.x = -Math.PI / 2; scene.add(figRing);

// ---------------- particles (one buffer) ----------------
const MAXP = 9000; const ppos = new Float32Array(MAXP * 3), pcol = new Float32Array(MAXP * 3), psz = new Float32Array(MAXP);
const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3)); pgeo.setAttribute('color', new THREE.BufferAttribute(pcol, 3)); pgeo.setAttribute('size', new THREE.BufferAttribute(psz, 1));
const pmat = new THREE.ShaderMaterial({ ...add, vertexColors: true,
  vertexShader: `attribute float size; varying vec3 vC; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*1500./(-mv.z); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5); float a=exp(-d*d*30.); gl_FragColor=vec4(vC*a,1.); }` });
const pts = new THREE.Points(pgeo, pmat); pts.frustumCulled = false; scene.add(pts);
let NP = 0;
function P(x, y, z, c, a, s) { if (NP >= MAXP || a <= 0.003) return; const i = NP++; ppos[i * 3] = x; ppos[i * 3 + 1] = y; ppos[i * 3 + 2] = z; pcol[i * 3] = c[0] * a; pcol[i * 3 + 1] = c[1] * a; pcol[i * 3 + 2] = c[2] * a; psz[i] = s; }

// ---------------- lines (tubes) ----------------
function tubeMesh(col) { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ ...add, color: new THREE.Color(...col) })); m.frustumCulled = false; scene.add(m); return m; }
function setTube(m, pts3, r, a) { m.geometry.dispose(); if (a < 0.01 || pts3.length < 2) { m.visible = false; m.geometry = new THREE.BufferGeometry(); return; }
  m.visible = true; const curve = new THREE.CatmullRomCurve3(pts3); m.geometry = new THREE.TubeGeometry(curve, Math.min(600, pts3.length * 2), r, 6, false); m.material.opacity = a; }
const spiralM = tubeMesh([1.4, 1.25, 1.0]), houseM = tubeMesh([1.5, 1.1, 0.7]);
const flowLines = {}; for (const k of ['loan', 'interest', 'refi', 'salary', 'bypass']) flowLines[k] = tubeMesh(k === 'salary' ? [1.2, 0.85, 0.45] : [0.5, 0.75, 1.3]);
const stars = []; for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, ...add, color: 0xffffff })); s.scale.set(1.4, 1.4, 1); scene.add(s); stars.push(s); }

// ---------------- scene states ----------------
const S = {};
const B = [0, 2.5, 0, 2.1], K = [0, 0, 0, 2.55], PL = [0, -2.25, 0, 1.95];
const d = (p, a, s) => [...p, a, s];
const PERS_L = [-3.9, 1.4], PERS_C = [0, 2.4];
S[1] = { d: { kyuryo: [0, 0.4, 0, 2.5, 1, .25] }, person: [...PERS_L, 1] };
S[2] = { d: { kyuryo: [0, 2.4, 0, 2.2, 1, .25], h1: [0, 0.1, 0, 2.4, .35, .05], h2: [0, -2.2, 0, 2.6, .25, .05] }, person: [...PERS_L, 1] };
S[3] = { d: { kyuryo: [0, 0.4, 0, 2.5, .55, .25] }, person: [...PERS_L, .8], words: 1 };
S[4] = { d: { kyuryo: [0, 0.0, 0, 2.5, 1, .15], cap: [0, 1.7, 0, 2.3, 1, .05] }, person: [...PERS_L, 1], ceiling: 1 };
S[5] = { d: { h1: [0, 1.6, 0, 2.3, .3, .03], h2: [0, -0.6, 0, 2.5, .22, .03] }, person: [...PERS_C, 1] };
S[6] = { d: { bank: d([0, 3.3, 0, 2.0], 1, .3), kaisha: d([0, 0.6, 0, 2.45], 1, .4), pool: d([0, -1.9, 0, 1.85], .55, .1) }, spiral: 1 };
S[7] = { d: { bank: d(B, 1, .3), kaisha: d(K, 1, .4) }, flow: { loan: 1 }, big: '約8割' };
S[8] = { d: { bank: d(B, 1, .3), kaisha: d(K, 1, .4) }, flow: { loan: .7 }, big: '年4〜5%', big2: '個人ローンの上限は　年15〜20%' };
S[9] = { d: { bank: d(B, 1, .3), kaisha: d(K, 1, .5) }, flow: { loan: .7, salary: 1 }, person: [...PERS_L, 1] };
S[10] = { d: { bank: d(B, 1, .3), kaisha: d(K, 1, .5), tax: [2.9, 1.5, 0.6, 1.0, 1, .1] }, flow: { loan: .5 }, bypass: 1, big: '借入 ≠ 売上' };
S[11] = { d: { bank: d(B, 1, .3), kaisha: d(K, 1, .6), pool: d(PL, 1, .1) }, flow: { loan: .6, salary: .6 }, drip: 1, person: [...PERS_L, .9] };
S[12] = { d: { bank: d(B, 1, .4), kaisha: d(K, 1, 1.1), pool: d(PL, 1, .1) }, flow: { loan: 1 }, drip: 1, big: '1000万円', big2: '年4%で借りて　年10%で回す' };
S[13] = { d: { bank: d(B, 1, .4), kaisha: d(K, 1, 1.1), pool: d(PL, 1, .1) }, flow: { loan: .5, interest: 1 }, drip: 1.6, big: '+60万円', big2: '+100万円　−利息40万円' };
S[14] = { d: { bank: d(B, 1, .5), kaisha: [0, 0, 0, 2.85, 1, 1.3], pool: d(PL, 1, .1) }, flow: { loan: 1, interest: .6, refi: 1 }, drip: 1.6 };
S[15] = { d: { bank: d(B, 1, .8), kaisha: [0, 0, 0, 2.85, 1, 1.6], pool: d(PL, 1, .2) }, flow: { loan: 1, interest: .6, refi: 1 }, drip: 1.6, spiral: 1, loop: 1 };
S[16] = { d: { bank: d(B, .45, .3), kaisha: [0, -0.5, 0, 2.7, 1, .6], pool: [0, -2.7, 0, 1.9, .35, .1] }, house: 1, drip: .5, person: [...PERS_L, 1] };
S[17] = { d: { kaisha: [0, -0.2, 0, 2.4, 1, .6], e1: [0, 0, 0, .62, 1, .3], e2: [0, 0, 0, .62, 1, .3], e3: [0, 0, 0, .62, 1, .3], e4: [0, 0, 0, .62, 1, .3] }, orbit: 1 };
S[18] = { d: { bank: [0, 3.9, 0, 1.95, .9, .5], kaisha: [0, 1.2, 0, 2.4, 1, 1.2] }, flow: { loan: .8, interest: .5 }, spiral: .6, person: [...PERS_C, 1] };
S[19] = { d: { bank: [0, 4.3, 0, 1.85, .7, .5], kaisha: [0, 1.7, 0, 2.3, .8, 1.2] }, spiral: .5, person: [...PERS_C, 1], spot: 1 };
S[20] = { d: {}, person: [...PERS_C, 0] };
// [azDeg, elDeg, dist, targetY, azSpeed deg/s, push(0..), fov, targetYend]
const CAM = { 1: [-25, 4, 14, 0.4, 2.5, 0.12, 30], 2: [0, 20, 31, 2.4, 0, 0, 30, -1.2], 3: [0, 84, 27, 0.4, 7, 0.06, 30], 4: [32, 3, 16, 0.9, -2.5, 0.1, 30],
  5: [0, 38, 48, -0.6, 0, -0.08, 30], 6: [-75, 14, 33, 0.4, 16, 0.05, 30], 7: [12, -7, 27, 1.2, 2, 0.06, 30], 8: [0, 30, 30, 1.4, 3, 0.08, 30],
  9: [-38, 7, 24, -0.9, 2.5, 0.06, 30], 10: [38, 13, 28, 0.6, -2.5, 0.05, 30], 11: [-12, 22, 19, -1.8, 3, 0.1, 30], 12: [0, 12, 34, 0, 4, 0.38, 30],
  13: [0, 24, 36, 0.9, 9, 0.05, 30], 14: [22, 18, 37, 0, -4, 0.05, 30], 15: [0, 15, 33, 0, 48, 0, 30], 16: [-16, 9, 23, 0.4, 2.5, 0.08, 30],
  17: [0, 58, 33, -1.4, 11, 0.05, 30], 18: [0, 2, 27, -0.9, 1.2, 0.06, 32], 19: [0, 22, 32, -0.2, 0, -0.3, 30], 20: [0, 26, 42, 1.6, 0, 0, 30] };
const FLASH = new Set([1, 6, 7, 10, 12, 13, 15]);
const KW = { 1: '変えられません', 2: '本質', 3: '事業をしろ', 4: '限界', 5: 'やみくもに', 6: '仕組み', 7: '約8割', 8: '利率が低い', 9: 'そこから', 10: '売上じゃない', 11: 'キャッシュ', 12: '年10%', 13: '60万円', 14: '増やしていく', 15: '回し続ける', 16: '社宅', 17: '経費', 18: '怖がらない', 19: '昨日のあなた', 20: '' };
const NAMES = Object.keys(COL);
function lastDisc(nm, n) { for (let j = n; j >= 1; j--) if (S[j].d[nm]) return S[j].d[nm]; for (let j = n; j <= 20; j++) if (S[j].d[nm]) return S[j].d[nm]; return [0, 0, 0, 2, 0, 0]; }
function dstate(nm, n) { const v = S[n].d[nm]; if (v) return v; const l = lastDisc(nm, n); return [l[0], l[1], l[2], l[3], 0, l[5]]; }
function sceneAt(t) { for (let i = 0; i < SC.length; i++) if (t < SC[i].end || i === SC.length - 1) return i + 1; }
const TR = 0.9;
function state(t) {
  const n = sceneAt(t), pn = Math.max(n - 1, 1); const u = n > 1 ? ease((t - SC[n - 1].start) / TR) : 1;
  const disc = {}; for (const nm of NAMES) { const a = dstate(nm, pn), b = dstate(nm, n); disc[nm] = a.map((v, i) => lerp(v, b[i], u)); }
  const ex = {}; for (const k of ['spiral', 'words', 'ceiling', 'bypass', 'drip', 'loop', 'house', 'orbit', 'spot']) ex[k] = lerp(S[pn][k] || 0, S[n][k] || 0, u);
  const fl = {}; for (const k of ['loan', 'salary', 'interest', 'refi']) fl[k] = lerp((S[pn].flow || {})[k] || 0, (S[n].flow || {})[k] || 0, u);
  let pa = S[pn].person, pb = S[n].person || [pa ? pa[0] : 0, pa ? pa[1] : 2, 0]; if (!pa) pa = [pb[0], pb[1], 0];
  const person = pa.map((v, i) => lerp(v, pb[i], u));
  return { n, u, disc, ex, fl, person };
}

// ---------------- overlay ----------------
const ov = document.getElementById('ov'), svg = document.getElementById('svg');
const labEls = {}; for (const k of NAMES) { const e = document.createElement('div'); e.className = 'lab'; ov.appendChild(e); labEls[k] = e; }
const shade = document.createElement('div'); shade.style.cssText='position:absolute;left:0;top:1080px;width:1080px;height:560px;background:radial-gradient(ellipse 60% 45% at 50% 52%, rgba(4,3,8,.72), rgba(4,3,8,0) 100%)'; ov.appendChild(shade);
const subEl = document.createElement('div'); subEl.className = 'sub'; ov.appendChild(subEl);
const bigEl = document.createElement('div'); bigEl.className = 'big'; ov.appendChild(bigEl);
const big2El = document.createElement('div'); big2El.className = 'big'; ov.appendChild(big2El);
const noteEl = document.createElement('div'); noteEl.className = 'note'; ov.appendChild(noteEl);
const words = []; for (let i = 0; i < 6; i++) { const e = document.createElement('div'); e.className = 'word'; e.textContent = '事業をしろ'; ov.appendChild(e); words.push(e); }
const v3 = new THREE.Vector3();
function scr(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x * .5 + .5) * W, (-v3.y * .5 + .5) * H]; }
const hexc = (c, k = 1) => `rgb(${c.map((v) => Math.round(Math.min(255, v * 200 * k + 40))).join(',')})`;
let lastSub = -1;
function subtitleHTML(n) {
  let chunks = SC[n - 1].chunks.map((c) => c.display); if (n === 20) chunks = ['情報提供目的です。', '投資判断は', 'ご自身で。'];
  const txt = chunks.join(''); const kw = KW[n]; const k0 = kw && txt.includes(kw) ? txt.indexOf(kw) : -1, k1 = k0 + (kw ? kw.length : 0);
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); let pos = 0, html = '';
  for (const c of chunks) { let h = ''; for (const ch of c) { const b = pos >= k0 && pos < k1 && k0 >= 0; h += b ? '<b>' + esc(ch) + '</b>' : esc(ch); pos++; }
    html += '<span style="display:inline-block;white-space:nowrap">' + h.replace(/<\/b><b>/g, '') + '</span>'; }
  return html;
}
// ---------------- frame ----------------
const bez = (p0, p1, p2, p3, u) => { const a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u * u, e = u ** 3; return [0, 1, 2].map((i) => a * p0[i] + b * p1[i] + c * p2[i] + e * p3[i]); };
function flowParticles(ctrl, col, a, t, n, speed, size, line) {
  if (line) { const pts3 = []; for (let i = 0; i <= 60; i++) pts3.push(new THREE.Vector3(...bez(...ctrl, i / 60))); setTube(line, pts3, 0.006, a * 0.5); }
  if (a < 0.01) return;
  for (let k = 0; k < n; k++) { const u0 = (t * speed + k / n) % 1; for (let j = 0; j < 7; j++) { const uu = u0 - j * 0.01; if (uu < 0) continue; const p = bez(...ctrl, uu); P(p[0], p[1], p[2], col, a * (1 - j / 7) * (j === 0 ? 1.6 : 0.8), size * (1 - j * 0.1)); } }
}

window.renderAt = (t) => {
  const { n, u, disc, ex, fl, person } = state(t);
  NP = 0;
  const fadeAll = n === 20 ? 1 - ease((t - SC[19].start) / 1.4) : 1;
  // camera: per-scene shot, eased transitions
  const camAt = (m, tt) => { const c = CAM[m], lt = tt - SC[m - 1].start, dur = SC[m - 1].end - SC[m - 1].start, q = Math.max(0, Math.min(1.3, lt / dur));
    const az = (c[0] + c[4] * lt) * Math.PI / 180, el = c[1] * Math.PI / 180, dist = c[2] * (1 - c[5] * q), ty = c[7] !== undefined ? lerp(c[3], c[7], ease(q)) : c[3];
    return [az, el, dist, ty, c[6] || 30]; };
  let cp = camAt(n, t); if (n > 1) { const uc = ease((t - SC[n - 1].start) / 0.85); const pp = camAt(n - 1, t); cp = cp.map((v, i) => lerp(pp[i], v, uc)); }
  { const [az, el, dist, ty, fov] = cp; const hs = 0.06 * Math.sin(t * 0.9), vs = 0.05 * Math.sin(t * 0.7 + 1);
    camera.position.set(Math.sin(az) * Math.cos(el) * dist + hs, ty + Math.sin(el) * dist + vs, Math.cos(az) * Math.cos(el) * dist);
    camera.up.set(0, 1, 0); if (Math.abs(el) > 1.2) camera.up.set(-Math.sin(az), 0, -Math.cos(az));
    camera.lookAt(0, ty, 0); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); }
  const lt0 = t - SC[n - 1].start;
  bloom.strength = 0.55 + (FLASH.has(n) ? 0.8 * Math.exp(-lt0 / 0.28) : 0);
  dmat.uniforms.uT.value = t; dmat.uniforms.uA.value = 0.4 + 0.6 * fadeAll; finish.uniforms.uT.value = t;
  beams.forEach((b, i) => b.material.uniforms.uI.value = [0.05, 0.03, 0.025, 0.04][i] * (0.5 + 0.5 * fadeAll));
  // discs
  for (const nm of NAMES) {
    let [x, y, z, r, a, spin] = disc[nm]; const o = D[nm];
    if (nm[0] === 'e') { const k = +nm[1] - 1, th = t * 0.45 + k * Math.PI / 2, kd = disc.kaisha; x = kd[0] + 3.3 * Math.cos(th); z = kd[2] + 3.3 * Math.sin(th); y = kd[1] + 0.35; disc[nm] = [x, y, z, r, a, spin]; }
    a *= fadeAll; o.g.visible = a > 0.005; o.g.position.set(x, y, z); o.g.scale.set(r, 1, r);
    for (const m of o.mats) { m.uniforms.uOp.value = a; m.uniforms.uT.value = t; m.uniforms.uSpin.value = spin; }
    o.rim.material.opacity = a;
    // tiny orbiting points on rim
    for (let k = 0; k < 3; k++) { const th = t * spin * 1.6 + k * 2.094; P(x + r * 0.995 * Math.cos(th), y + 0.01, z + r * 0.995 * Math.sin(th), o.col, a * 2.2, 0.07); }
  }
  const b = disc.bank, k = disc.kaisha, pl = disc.pool; const [px, pz, pa0] = person; const pa = pa0 * fadeAll;
  // flows
  flowParticles([[b[0] - b[3] * .7, b[1] - .05, b[2] + b[3] * .55], [b[0] - b[3] * 1.6, b[1] - .6, b[2] + b[3] * .6], [k[0] - k[3] * 1.55, k[1] + 1.0, k[2] + k[3] * .55], [k[0] - k[3] * .75, k[1] + .02, k[2] + k[3] * .5]], [.55, .8, 1.5], fl.loan * fadeAll, t, fl.loan > .9 ? 26 : 16, .28, .085, flowLines.loan);
  flowParticles([[k[0] + k[3] * .75, k[1] + .02, k[2] + k[3] * .5], [k[0] + k[3] * 1.55, k[1] + 1.0, k[2] + k[3] * .55], [b[0] + b[3] * 1.6, b[1] - .6, b[2] + b[3] * .6], [b[0] + b[3] * .7, b[1] - .05, b[2] + b[3] * .55]], [.8, .88, 1.4], fl.interest * fadeAll, t, 10, .24, .065, flowLines.interest);
  flowParticles([[b[0] + .3, b[1] - .05, b[2] - b[3] * .6], [b[0] + .9, b[1] - 1.0, b[2] - b[3] * .9], [k[0] + .9, k[1] + 1.2, k[2] - k[3] * .9], [k[0] + .3, k[1] + .02, k[2] - k[3] * .6]], [.55, .8, 1.5], fl.refi * fadeAll, t + .5, 12, .4, .065, flowLines.refi);
  flowParticles([[k[0] - k[3] * .85, k[1] - .05, k[2] + k[3] * .45], [k[0] - k[3] * 1.2, k[1] - 1.0, k[2] + 1.2], [px + .6, FLOOR + 2.6, pz + .3], [px + .12, FLOOR + 1.45, pz]], [1.4, 1.0, .55], fl.salary * fadeAll * (pa > .3 ? 1 : 0), t, 12, .35, .07, flowLines.salary);
  if (ex.bypass > .01) { const tx = disc.tax; flowParticles([[b[0] + b[3] * .6, b[1] - .05, b[2] + b[3] * .5], [tx[0] - .2, tx[1] + 1.3, tx[2] + 1.2], [tx[0] - tx[3] * 1.8, tx[1] - .8, tx[2] + 1.0], [k[0] + k[3] * .6, k[1] + .02, k[2] + k[3] * .55]], [.55, .8, 1.5], ex.bypass * fadeAll, t, 14, .32, .08, flowLines.bypass); } else setTube(flowLines.bypass, [], 0, 0);
  // spiral
  if (ex.spiral > .01) {
    const y0 = b[4] > .05 ? b[1] - .1 : k[1] + 1.5, y1 = pl[4] > .05 ? pl[1] : k[1] - 1.2; const prog = n === 6 ? Math.min(1, (t - SC[5].start) / 2.6) : 1;
    const N = 220, m = Math.max(2, Math.floor(N * prog)); const p3 = [];
    for (let i = 0; i < m; i++) { const q = i / (N - 1), th = q * Math.PI * 2 * 3.2 + .6, rr = 2.75 - .5 * q; p3.push(new THREE.Vector3(rr * Math.cos(th), lerp(y0, y1, q), rr * Math.sin(th))); }
    setTube(spiralM, p3, 0.007, ex.spiral * fadeAll * .9);
    const heads = ex.loop > .5 ? [0, .33, .66].map((o) => ((t * .1 + o) % 1)) : [1];
    stars.forEach((s, i) => { if (i < heads.length && p3.length > 2) { const q = p3[Math.min(p3.length - 1, Math.floor(heads[i] * (p3.length - 1)))]; s.position.copy(q); s.material.opacity = ex.spiral * fadeAll * (.75 + .25 * Math.sin(t * 8 + i)); s.visible = true; } else s.visible = false; });
  } else { setTube(spiralM, [], 0, 0); stars.forEach((s) => s.visible = false); }
  // ceiling: particles rise and press under the cap
  if (ex.ceiling > .01) { const c = disc.cap, ky = disc.kyuryo; for (let i = 0; i < 90; i++) { const s = (i * 0.61803) % 1, th = i * 2.399, rr = Math.sqrt(s) * ky[3] * .85; const ph = (t * .45 + s) % 1; const yy = Math.min(c[1] - .08, ky[1] + ph * 3.0) - (ph > .5 ? .03 * Math.sin((ph - .5) * 40) * Math.exp(-(ph - .5) * 8) : 0); P(rr * Math.cos(th), yy, rr * Math.sin(th), [.8, .85, 1.4], ex.ceiling * fadeAll * (ph < .9 ? 1 : (1 - ph) * 10), .06); } }
  // drip: gravity fall from company into the cash pool
  if (ex.drip > .01) {
    const nn = Math.floor(70 * ex.drip) + 10, ys = k[1] - .08, ye = pl[1] + .02, hgt = Math.max(.3, ys - ye), Tf = Math.sqrt(2 * hgt / 9.8);
    for (let i = 0; i < nn; i++) { const s = (i * 0.7548) % 1, th = i * 2.399, rr = Math.sqrt(s) * k[3] * .7; const ph = (t / (Tf * 2.2) + i / nn) % 1; const tau = ph * Tf; const y = ys - .5 * 9.8 * tau * tau; const shrink = 1 - ph * .45;
      P(rr * Math.cos(th) * shrink, y, rr * Math.sin(th) * shrink, [1.6, 1.1, .5], Math.min(1, ex.drip) * fadeAll * 1.2, .075); }
    const grow = Math.min(1, Math.max(0, (t - SC[10].start) / (SC[14].end - SC[10].start))); const m = Math.floor(150 + 900 * grow);
    for (let i = 0; i < m; i++) { const s = ((i * 0.5698) % 1), th = i * 2.39996, rr = Math.sqrt(s) * pl[3] * .92; const tw = .6 + .4 * Math.sin(t * 3 + i * 1.7);
      P(pl[0] + rr * Math.cos(th), pl[1] + .03 + (1 - s) * .05 * grow, pl[2] + rr * Math.sin(th), [1.4, .95, .45], pl[4] * fadeAll * tw * .7, .05); }
  }
  // house outline
  if (ex.house > .01) { const hy = k[1] + .05, prog = n === 16 ? Math.min(1, (t - SC[15].start) / 1.4) : 1; const pp = [[-1.1, 0], [-1.1, 1.3], [0, 2.2], [1.1, 1.3], [1.1, 0], [-1.1, 0]];
    const seg = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 20; j++) { const q = j / 20; seg.push(new THREE.Vector3(lerp(pp[i][0], pp[i + 1][0], q), hy + lerp(pp[i][1], pp[i + 1][1], q), 0)); }
    setTube(houseM, seg.slice(0, Math.max(2, Math.floor(seg.length * prog))), .018, ex.house * fadeAll); } else setTube(houseM, [], 0, 0);
  // figure
  fig.visible = pa > .01; fig.position.set(px, FLOOR, pz); fig.rotation.y = px > .5 ? -0.3 : (px < -.5 ? 0.35 : 0); figMat.uniforms.uA.value = pa;
  figRing.position.set(px, FLOOR + .01, pz); figRing.material.opacity = pa * .7; figRing.visible = pa > .01; floorMat.uniforms.uA.value = fadeAll;
  if (ex.spot > .01) for (let i = 0; i < 160; i++) { const s = (i * .618) % 1; const yy = FLOOR + ((t * .3 + s) % 1) * 7; P(px + Math.sin(i * 7.1) * .5 * (yy - FLOOR) / 7, yy, pz + Math.cos(i * 3.3) * .4, [1.2, 1.1, .9], ex.spot * .5, .04); }
  // shockwave ring when a disc appears
  if (n > 1 && lt0 < 1.3) { const ph = lt0 / 1.3; for (const nm of NAMES) { if (nm[0] === 'e') continue; const a0 = dstate(nm, n - 1)[4], a1 = dstate(nm, n)[4]; if (a0 < .05 && a1 > .4) { const [x, y, z, r] = disc[nm];
      for (let i = 0; i < 140; i++) { const th = i / 140 * Math.PI * 2; const rr = r * (1 + ph * 1.1); P(x + rr * Math.cos(th), y, z + rr * Math.sin(th), D[nm].col, (1 - ph) ** 2 * 2.2 * fadeAll, .06); } } } }
  // spark burst on headline numbers
  if (S[n].big && lt0 < 1.8) { const ph = lt0; const c0 = S[n].big.startsWith('+') ? [.8, 1.6, 1.0] : [1.7, 1.2, .55]; const org = disc.kaisha[4] > .1 ? [0, disc.kaisha[1] + .1, 0] : [0, 1, 0];
    for (let i = 0; i < 220; i++) { const u1 = (i * .618) % 1, u2 = (i * .7548) % 1; const th = u1 * Math.PI * 2, ph2 = Math.acos(2 * u2 - 1); const sp = 3.5 + 3 * ((i * .37) % 1);
      const dx = Math.sin(ph2) * Math.cos(th), dy = Math.abs(Math.cos(ph2)) * .9 + .2, dz = Math.sin(ph2) * Math.sin(th); const tt = ph * .9;
      P(org[0] + dx * sp * tt, org[1] + dy * sp * tt - 4.9 * tt * tt, org[2] + dz * sp * tt, c0, Math.max(0, 1 - ph / 1.8) * 1.6 * fadeAll, .055); } }
  pgeo.setDrawRange(0, NP); pgeo.attributes.position.needsUpdate = true; pgeo.attributes.color.needsUpdate = true; pgeo.attributes.size.needsUpdate = true;
  composer.render();

  // ---------- overlay ----------
  let lines = '';
  for (const nm of NAMES) {
    const [x, y, z, r, a0] = disc[nm]; const a = a0 * fadeAll; const e = labEls[nm];
    if (a < .05 || !LAB[nm]) { e.style.opacity = 0; continue; }
    const [lj, le] = LAB[nm]; const c = D[nm].col; e.style.opacity = Math.min(1, a); e.style.color = hexc(c, 1.05);
    e.innerHTML = (le ? `<small>${le}</small>` : '') + lj;
    if (nm[0] === 'e' || nm === 'tax' || (nm === 'kaisha' && ex.orbit > .3)) { const [sx, sy] = scr(x, y + .25, z); e.style.left = (sx) + 'px'; e.style.top = (sy - 34) + 'px'; e.style.transform = 'translate(-50%,-100%)'; e.style.textAlign = 'center'; }
    else { const [sx, sy] = scr(x - r, y, z); e.style.left = (sx - 70) + 'px'; e.style.top = sy + 'px'; e.style.transform = 'translate(-100%,-50%)'; e.style.textAlign = 'right';
      lines += `<line x1="${sx - 62}" y1="${sy}" x2="${sx - 10}" y2="${sy}" stroke="${hexc(c)}" stroke-opacity="${(.55 * Math.min(1, a)).toFixed(3)}" stroke-width="1"/><circle cx="${sx - 8}" cy="${sy}" r="2.2" fill="${hexc(c, 1.2)}" fill-opacity="${Math.min(1, a).toFixed(3)}"/>`; }
  }
  svg.innerHTML = lines;
  const st = SC[n - 1].start, en = SC[n - 1].end; const ain = ease((t - st) / .55), aout = n < 20 ? 1 - ease((t - (en - .28)) / .28) : 1; const sa = ain * aout;
  if (lastSub !== n) { subEl.innerHTML = subtitleHTML(n); lastSub = n; }
  const nl = Math.round(subEl.offsetHeight / 78);
  subEl.style.top = (nl >= 3 ? 1196 : 1236) + 'px'; subEl.style.opacity = sa; shade.style.opacity = Math.max(.5, sa); subEl.style.filter = `blur(${((1 - ain) * 8).toFixed(2)}px)`; subEl.style.transform = `translateY(${((1 - ain) * 14).toFixed(1)}px)`;
  const bg = S[n].big, bg2 = S[n].big2;
  if (bg) { const gold = bg.startsWith('+') ? '#a6f0c2' : '#ffd99a'; bigEl.style.top = '250px'; bigEl.style.fontSize = '118px'; bigEl.style.color = gold; bigEl.style.textShadow = `0 0 40px ${bg.startsWith('+') ? 'rgba(120,255,170,.45)' : 'rgba(255,190,90,.45)'}`;
    bigEl.innerHTML = bg.replace('≠', '<span style="color:#ff9a8f;font-family:sans-serif;font-weight:200">≠</span>'); bigEl.style.opacity = sa; bigEl.style.filter = `blur(${((1 - ain) * 10).toFixed(2)}px)`; bigEl.style.letterSpacing = `${(0.04 + (1 - ain) * .12).toFixed(3)}em`; }
  else bigEl.style.opacity = 0;
  if (bg2) { big2El.style.top = '400px'; big2El.style.fontSize = '34px'; big2El.style.fontWeight = 400; big2El.style.color = bg2.includes('15〜20') ? '#ff9f95' : '#cfc9da'; big2El.textContent = bg2; big2El.style.opacity = sa * ease((t - st - .3) / .5); big2El.style.letterSpacing = '.12em'; }
  else big2El.style.opacity = 0;
  const sc = SP.scenes[n - 1]; const nt = [...(sc.note ? sc.note.split('／') : []), ...(sc.asof ? [SP.asof] : [])];
  noteEl.innerHTML = nt.join('<br>'); noteEl.style.opacity = sa;
  words.forEach((e, i) => { const pos = [[260, 560], [800, 640], [300, 1010], [780, 960], [540, 470], [600, 820]][i]; const ph = (t - st) * .9 - i * .3; const a = Math.max(0, Math.min(1, ph)) * Math.max(0, Math.min(1, 2.6 - ph * .6)) * ex.words;
    e.style.left = pos[0] + 'px'; e.style.top = (pos[1] - 14 * ph) + 'px'; e.style.fontSize = (i % 2 ? 40 : 50) + 'px'; e.style.opacity = a * .8; e.style.filter = `blur(${(i % 3 === 0 ? 2.5 : 0)}px)`; });
};

await document.fonts.load('400 52px ZK'); await document.fonts.load('900 52px ZK'); await document.fonts.load('300 52px ZK'); await document.fonts.load('500 27px ZK');
window.ready = true;
