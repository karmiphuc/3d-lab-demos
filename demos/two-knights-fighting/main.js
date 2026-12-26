import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { LIGHTS } from './lights.js';
import { PAGE, FIGURES, VIEWS, FIELD } from './scene.js';

const $ = id => document.getElementById(id), V3 = (...a) => new THREE.Vector3(...a), still = FIELD.still || matchMedia('(prefers-reduced-motion: reduce)').matches;
const col = c => new THREE.Color(...c);
const small = Math.min(innerWidth, innerHeight) < (matchMedia('(pointer: coarse)').matches ? 560 : 430) && !location.hash.includes('full') || location.hash.includes('lite');
// phones get half-size maps, no LOD0, no bloom and 30 pictures a second
const MIN = small ? 1 : 0, LITE = small ? 'lite/' : '', STEP = small ? 1000 / 31 : 0;

const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .05, 400);
const orbit = new OrbitControls(camera, renderer.domElement);
Object.assign(orbit, { enableDamping: true, dampingFactor: .07, minDistance: .55, maxDistance: 9, maxPolarAngle: 1.555, enablePan: true, screenSpacePanning: true });

// ------------------------------------------------------------------ light that every material shares
const U = {
  uSun: { value: V3() }, uSunC: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
  uCloud: { value: .5 }, uGlow: { value: 1 }, uStars: { value: 0 }, uFog: { value: .02 }, uMist: { value: .05 }, uTime: { value: 0 }, uEnv: { value: 1 },
  uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorOn: { value: FIELD.puddles > 0 ? 1 : 0 }, uWet: { value: FIELD.puddles > 0 ? 1 : 0 }, uFeet: { value: Array(8).fill(0).map(() => new THREE.Vector4(1e3, 1e3, 1e3 + 1, 1e3)) }, uMudTop: { value: FIELD.mudHeight }, uDry: { value: (1 - FIELD.puddles) * .16 },
};
const NOISE = `
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*vn(p)+.25*vn(p*2.03+7.)+.125*vn(p*4.1+3.)+.0625*vn(p*8.3);}
`;
const SKY = `
uniform vec3 uSun,uSunC,uZen,uHor,uLit,uShade;uniform float uCloud,uGlow,uStars;
vec3 horizon(vec3 d){float s=max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(uSun.x,0.,uSun.z)+1e-5)),0.);return uHor+uSunC*uGlow*(.10*pow(s,3.)+.14*pow(s,18.))*smoothstep(-.1,.12,uSun.y);}
`;
const FOG = `
uniform float uFog,uMist,uTime;
vec3 air(vec3 c,vec3 w){vec3 r=w-cameraPosition;float L=length(r);vec3 d=r/L;float k=1.15,dy=r.y,y0=max(cameraPosition.y,0.);
 float f=abs(dy)>.001?exp(-k*y0)*(1.-exp(-k*dy))/(k*dy):exp(-k*y0);
 float n=.45+1.1*vn(vec3(w.x*.23-uTime*.09,w.y*.8,w.z*.23+uTime*.04));
 float a=1.-exp(-(uFog*L+uMist*n*f*max(L-4.2,0.)));return mix(c,horizon(d),clamp(a,0.,1.));}
`;

// ------------------------------------------------------------------ sky, baked to a cube for the backdrop and the reflections
const cubeRT = new THREE.WebGLCubeRenderTarget(small ? 256 : 1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const cubeCam = new THREE.CubeCamera(.1, 10, cubeRT), skyScene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer);
skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(5, 48, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: U, vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: NOISE + SKY + `varying vec3 vD;
  void main(){vec3 d=normalize(vD);float y=max(d.y,0.),s=max(dot(d,uSun),0.);
   vec3 c=mix(horizon(d),uZen,pow(smoothstep(0.,.75,y),.62));
   c+=uSunC*uGlow*(.05*pow(s,5.)+.20*pow(s,48.)+.7*pow(s,420.));
   vec3 sc=floor(d*150.);float sr=h13(sc);float st=step(.9965,sr)*smoothstep(.34,.0,length(fract(d*150.)-.5))*smoothstep(.05,.4,d.y)*uStars;c+=st*vec3(.8,.9,1.)*(.08+.5*pow(h13(sc+5.),4.));
   vec2 q=d.xz/(d.y+.16);vec3 p=vec3(q*1.15,2.);vec3 w=vec3(fbm(p*1.3),fbm(p*1.3+9.),0.);float n=fbm(p*vec3(1.,1.5,1.)+w*1.7);
   float cv=smoothstep(1.-uCloud,1.-uCloud+.30,n*1.18)*smoothstep(.015,.22,d.y);
   float n2=fbm(p*vec3(1.,1.5,1.)+w*1.7+vec3(uSun.xz*.22,0.));float lit=clamp(.45+(n-n2)*4.5,0.,1.);
   vec3 cc=mix(uShade,uLit,lit)+uSunC*uGlow*(.10*pow(s,8.)+.45*pow(s,60.))*(1.-cv*.55);
   c=mix(c,cc,cv*.93);c+=uSunC*uGlow*14.*smoothstep(.99955,.99985,dot(d,uSun))*(1.-cv*.92);
   if(d.y<0.)c=mix(horizon(d),uHor*vec3(.20,.17,.14),smoothstep(0.,.25,-d.y));
   gl_FragColor=vec4(c,1.);}` })));
let envRT;
function bakeSky() { cubeCam.update(renderer, skyScene); const old = envRT; envRT = pmrem.fromCubemap(cubeRT.texture); scene.background = cubeRT.texture; scene.environment = envRT.texture; old?.dispose(); }

// ------------------------------------------------------------------ materials
const loader = new THREE.TextureLoader(), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const bytes = {}; let done = 0;
async function grab(url) {                               // counts real bytes for the progress bar
  const r = await fetch(url); if (!r.ok) throw Error(`${url}: ${r.status}`); const rd = r.body.getReader(), parts = [];
  for (;;) { const { done: d, value } = await rd.read(); if (d) break; parts.push(value); done += value.length; const t = done / TOTAL; $('prog').value = Math.min(t, 1); $('pct').textContent = `${(done / 1e6).toFixed(1)} of ${(TOTAL / 1e6).toFixed(1)} MB`; }
  return new Blob(parts);
}
let TOTAL = 9e6;
async function tex(name, { srgb = false, flip = true, rep = true } = {}) {
  const u = URL.createObjectURL(await grab('assets/' + LITE + name)), t = await loader.loadAsync(u); URL.revokeObjectURL(u);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.flipY = flip; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}
function patch(m, head, body) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, m.userData.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + (body.vhead || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (body.vert || '')).replace('#include <project_vertex>', `#include <project_vertex>
      {vec4 w_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw_=instanceMatrix*w_;\n#endif\nvW=(modelMatrix*w_).xyz;}`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + NOISE + SKY + FOG + 'float gAO=1.,gMud=0.;\n' + head);
    for (const [k, v] of Object.entries(body.frag)) f = f.replace(`#include <${k}>`, v);
    s.fragmentShader = f.replace('#include <opaque_fragment>', (body.last || '') + '\n#include <opaque_fragment>\ngl_FragColor.rgb=air(gl_FragColor.rgb,vW);if(any(isnan(gl_FragColor.rgb))||any(isinf(gl_FragColor.rgb)))gl_FragColor.rgb=vec3(.02);gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(80.));');          // a glint past the range of a half float turns infinite, and the glow then blacks out half the picture
  };
  m.customProgramCacheKey = () => m.name; return m;
}
// tileable detail: n = normal map, m = data map, s = repeats per metre of UV
const DETAIL = `uniform float uMudTop;uniform sampler2D dN,dM;uniform float dS,dK;
vec3 bump(vec3 N,vec2 uv,vec3 t,float k){vec3 e=-vViewPosition;vec3 q0=dFdx(e),q1=dFdy(e);vec2 a=dFdx(uv),b=dFdy(uv);vec3 p1=cross(q1,N),p0=cross(N,q0);vec3 T=p1*a.x+p0*b.x,B=p1*a.y+p0*b.y;float d=max(dot(T,T),dot(B,B));float s=d==0.?0.:inversesqrt(d);return normalize(T*(t.x*s*k)+B*(t.y*s*k)+N*t.z);}
float mudAt(float ao){float n=vn(vW*9.)*.6+vn(vW*27.)*.4;float low=smoothstep(uMudTop*.42,-.04,vW.y+(n-.5)*.36*uMudTop)*step(.01,uMudTop);float spl=smoothstep(.80,.86,vn(vW*41.)*.62+vn(vW*13.)*.45)*smoothstep(uMudTop+.001,uMudTop*.15,vW.y)*step(.01,uMudTop);return clamp(max(low*smoothstep(.42,.66,n+low*.22),spl),0.,1.)*mix(1.,.8,ao);}
`;
const OCC = `float dotNV_=saturate(dot(geometryNormal,geometryViewDir));reflectedLight.indirectDiffuse*=gAO;
 reflectedLight.indirectSpecular*=clamp(pow(dotNV_+gAO,exp2(-8.*material.roughness-1.))-1.+gAO,0.,1.)*mix(gAO,1.,.35);reflectedLight.directSpecular*=smoothstep(.0,.45,gAO);`;
const MUD = 'vec3(.046,.031,.020)';
function surface(name, base, o) {                          // vO: where a point is when he stands still, so mud and wear stay on him as he moves
  const O = q => q.replaceAll('vW', 'vO'), { n, m, s, k = 1, extra = {} } = o, [color, rough, nrm, head, last] = ['color', 'rough', 'nrm', 'head', 'last'].map(q => O(o[q] || ''));
  const mat = new THREE.MeshStandardMaterial({ name, side: THREE.DoubleSide, ...base }); mat.userData.u = { aT: { value: MASK }, dN: { value: n }, dM: { value: m }, dS: { value: s }, dK: { value: k }, uRest: { value: REST }, ...extra };
  return patch(mat, 'varying vec3 vO;' + O(DETAIL) + 'varying vec2 vU,vA;uniform sampler2D aT;' + head, { vhead: 'attribute vec2 uv1;varying vec2 vU,vA;varying vec3 vO;uniform mat4 uRest;', vert: 'vU=uv;vA=uv1;vO=(uRest*vec4(position,1.)).xyz;', last, frag: {
    color_fragment: `vec2 dU=vU*dS;vec4 D=texture2D(dM,dU);vec3 at_=vA.x<0.?vec3(.85,.5,.7):texture2D(aT,vA).rgb;gAO=at_.r;float tag=at_.g,edge=at_.b;if(!gl_FrontFacing){gAO*=.35;edge=0.;}gMud=mudAt(gAO);${color}
      diffuseColor.rgb=mix(diffuseColor.rgb,${MUD}*(.7+.6*D.r),1.-pow(1.-gMud,3.));`,
    roughnessmap_fragment: `float roughnessFactor=roughness;${rough}roughnessFactor=clamp(mix(roughnessFactor,.62+.25*D.r,gMud),.05,1.);`,
    metalnessmap_fragment: 'float metalnessFactor=metalness*(1.-gMud);',
    normal_fragment_maps: `vec3 tN=texture2D(dN,dU).xyz*2.-1.;tN.z=sqrt(max(1.-dot(tN.xy,tN.xy),.05));${nrm || 'normal=bump(normal,dU,tN,dK*(1.-gMud*.6)*faceDirection);'}
      normal=normalize(normal+gMud*.35*(vec3(vn(vO*90.),vn(vO*90.+7.),vn(vO*90.+13.))-.5));`,
    aomap_fragment: OCC } });
}

let MASK, REST;
let shared;
async function tiles() { return shared ??= await Promise.all([tex('steel_n.jpg'), tex('steel_m.jpg'), tex('mail_n.jpg'), tex('mail_m.jpg'), tex('cloth_n.jpg'), tex('leather_n.jpg')]); }
async function materials(fig) {
  const [sN, sM, mN, mM, cN, lN] = await tiles(), [mask, cH, shC, shN, face] = await Promise.all([tex(`${fig.name}_mask.webp`, { flip: false, rep: false }), tex(`coat_${fig.name}.webp`, { srgb: true, flip: false }), fig.shield && tex(`shield_${fig.name}.jpg`, { srgb: true, flip: false, rep: false }), fig.shield && tex(`shield_${fig.name}_n.jpg`, { flip: false, rep: false }), fig.face && tex(`face_${fig.name}.jpg`, { srgb: true, flip: false, rep: false })]);
  MASK = mask;
  const grime = `float gr=smoothstep(.25,.95,(1.-gAO)*1.15+D.b*.38);`;
  const metal = (a, dark) => `${grime}diffuseColor.rgb=vec3(${a})*(.90+.20*tag)*(1.-.22*D.b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${dark}),gr*.72);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${a})*1.18,edge*.5*(1.-gr));`;
  const steel = (name, a, r, k) => surface(name, { metalness: 1, roughness: r }, { n: sN, m: sM, s: 1 / .35, k, color: metal(a, '.10,.075,.055'), rough: `roughnessFactor=roughness+(D.r-.5)*.30+D.g*.10+tag*.06+gr*.28-edge*.05;` });
  const cloth = (name, map) => surface(name, { map, metalness: 0, roughness: .93, alphaTest: .5 }, { n: cN, m: cN, s: 26, k: .55,
    color: `diffuseColor.rgb*=(.72+.5*D.b)*mix(.55,1.,gAO);float wet=smoothstep(uMudTop*.87+.001,uMudTop*.32,vW.y+(vn(vW*6.)-.5)*.32*uMudTop)*step(.01,uMudTop);diffuseColor.rgb*=1.-.45*wet;gMud*=.8;`, rough: 'roughnessFactor=roughness-.18*wet;',
    nrm: `normal=bump(normal,dU,tN,dK*faceDirection*(1.-smoothstep(.15,.6,fwidth(dU.x)*24.)));{vec3 q=vW*vec3(21.,8.,21.);float a=vn(q),b=vn(q+vec3(.12,0,0)),c=vn(q+vec3(0,.12,0)),e=vn(q+vec3(0,0,.12));vec3 g=(viewMatrix*vec4(vec3(b-a,c-a,e-a)*1.9,0.)).xyz;normal=normalize(normal-g+normal*dot(g,normal));}`,
    last: `{float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=diffuseColor.rgb*rim*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)*1.6;}` });
  const hide = (name, c, r) => surface(name, { metalness: 0, roughness: r }, { n: lN, m: lN, s: 5, k: .4, color: `diffuseColor.rgb=vec3(${c})*(.55+.9*D.b)*(.8+.4*tag)*mix(.5,1.,gAO)+edge*vec3(.035,.022,.012);`, rough: 'roughnessFactor=roughness+(D.b-.5)*.3;' });
  const chain = surface('mail', { metalness: 1, roughness: .42 }, { n: mN, m: mM, s: 1, k: 1, color: `float far=smoothstep(.12,.5,fwidth(dU.x)*8.);float ho=mix(D.r*D.r,.40,far);diffuseColor.rgb=vec3(.50,.495,.49)*(.72+.5*mix(D.g,.5,far))*ho;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.085,.055)*ho,.35*smoothstep(.45,.8,vn(vW*11.)));gAO*=mix(.35+.65*D.r,.62,far);`, rough: 'roughnessFactor=roughness+far*.16;', nrm: 'normal=bump(normal,dU,tN,mix(1.,.35,far)*faceDirection);' });
  const M = {
    steel: steel('steel', '.60,.605,.62', .23, .55), blade: steel('blade', '.62,.625,.64', .20, .22), iron: steel('iron', '.20,.19,.18', .44, .7), brass: steel('brass', '.78,.52,.20', .26, .5), mail: chain,
    leather: hide('leather', '.145,.070,.034', .56), leather_dark: hide('leather_dark', '.052,.030,.020', .5), binding: hide('binding', '.05,.045,.045', .85), shield_back: hide('shield_back', '.10,.062,.036', .7),
    [`coat_${fig.name}`]: cloth('coat', cH), void: patch(new THREE.MeshBasicMaterial({ name: 'void', color: 0x020202, side: THREE.DoubleSide }), '', { frag: {} }),
    wood: surface('wood', { metalness: 0, roughness: .6 }, { n: lN, m: lN, s: 5, k: .25, color: 'float gn=vn(vec3(vU.x*420.,vU.y*7.,3.))*.6+vn(vec3(vU.x*900.,vU.y*19.,7.))*.4;diffuseColor.rgb=mix(vec3(.17,.105,.052),vec3(.33,.225,.125),gn)*(.8+.4*D.b)*mix(.6,1.,gAO);' }),
    hose: surface('hose', { metalness: 0, roughness: .95 }, { n: cN, m: cN, s: 20, k: .7, color: 'diffuseColor.rgb=vec3(.105,.090,.072)*(.6+.7*D.b)*mix(.5,1.,gAO);' }),
    quilt: surface('quilt', { metalness: 0, roughness: .95 }, { n: cN, m: cN, s: 26, k: .5, color: 'float ch=fract(vU.x/.036)-.5;diffuseColor.rgb=vec3(.40,.325,.205)*(.65+.55*D.b)*(.86+.22*vn(vW*14.))*mix(.42,1.,smoothstep(.5,.36,abs(ch)))*mix(.45,1.,gAO);', nrm: 'normal=bump(normal,dU,normalize(vec3(tN.xy*.5+vec2(ch*1.9,0.),1.)),1.*faceDirection);' }),
    ...fig.face && { skin: surface('skin', { map: face, metalness: 0, roughness: .58 }, { n: lN, m: lN, s: 14, k: .12, color: 'gMud=0.;gAO=mix(gAO,1.,.5);diffuseColor.rgb*=mix(vec3(.62,.44,.38),vec3(1.),gAO)*1.12;' }) },
    ...fig.shield && { shield_front: surface('shield_front', { map: shC, metalness: 0, roughness: .5 }, { n: lN, m: lN, s: 3, extra: { sN: { value: shN } }, head: 'uniform sampler2D sN;', color: 'diffuseColor.rgb*=mix(.5,1.,gAO);', rough: 'roughnessFactor=roughness+(D.b-.5)*.35;', nrm: 'normal=bump(normal,vU,texture2D(sN,vU).xyz*2.-1.,1.1*faceDirection);' }) },
  };
  return M;
}

// ------------------------------------------------------------------ the field
const PUDDLE = `float field(vec2 p){p+=vec2(13.5,18.0);return vn(vec3(p*.42+3.7,1.))*.62+vn(vec3(p*1.15,5.))*.28+vn(vec3(p*3.1,9.))*.10;}`;
const fr = Math.fround, fract = x => x - Math.floor(x);
const h13 = (x, y, z) => { x = fract(x * .1031); y = fract(y * .1031); z = fract(z * .1031); const d = x * (z + 31.32) + y * (y + 31.32) + z * (x + 31.32); x += d; y += d; z += d; return fract((x + y) * z); };
const vn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const L = (p, q, t) => p + (q - p) * t; const e = (u, v) => L(h13(i, j + u, k + v), h13(i + 1, j + u, k + v), a); return L(L(e(0, 0), e(1, 0), b), L(e(0, 1), e(1, 1), b), c); };
const field = (x, z) => (x += 13.5, z += 18.0, 1) && vn(x * .42 + 3.7, z * .42 + 3.7, 1) * .62 + vn(x * 1.15, z * 1.15, 5) * .28 + vn(x * 3.1, z * 3.1, 9) * .10;
const lift = (x, z) => { const r = Math.hypot(x, z), k = THREE.MathUtils.smoothstep(r, 5, 26); return k * ((vn(x * .07, z * .07, 2) - .5) * 1.5) ; };
async function ground() {
  const [g, n, m] = await Promise.all([tex('ground.jpg', { srgb: true }), tex('ground_n.jpg'), tex('ground_m.jpg')]);
  const R = 90, A = 96, B = 64, P = [], I = []; for (let i = 0; i <= B; i++) for (let j = 0; j < A; j++) { const r = R * Math.pow(i / B, 2.6), a = j / A * 6.28318, x = Math.cos(a) * r, z = Math.sin(a) * r; P.push(x, lift(x, z), z); }
  for (let i = 0; i < B; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A; I.push(a, b, a + A, b, b + A, a + A); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ name: 'ground', roughness: .9 }); mat.userData.u = { gC: { value: g }, gN: { value: n }, gM: { value: m } };
  patch(mat, `uniform sampler2D gC,gN,gM,uMirror;uniform mat4 uMirrorM;uniform float uMirrorOn,uWet,uDry;uniform vec4 uFeet[8];float pud,damp;vec2 g1,g2;float gw;vec3 gD;` + PUDDLE, { frag: {
    color_fragment: `g1=vW.xz/5.;g2=mat2(.8,-.6,.6,.8)*vW.xz/8.3+.37;gw=smoothstep(.35,.65,vn(vec3(vW.xz*.55,3.)));gD=mix(texture2D(gM,g1).rgb,texture2D(gM,g2).rgb,gw);
      float lv=field(vW.xz)+(.5-gD.r)*.34;pud=smoothstep(.575,.60,lv-uDry)*uWet;damp=smoothstep(.40,.60,lv-uDry)*uWet;
      vec3 a=mix(texture2D(gC,g1).rgb,texture2D(gC,g2).rgb,gw);float grs=smoothstep(.50,.30,field(vW.xz*.8+20.));a=mix(a,a*vec3(1.02,1.08,.72),grs*.7);if(uWet<.01){float tf=smoothstep(.25,.7,vn(vec3(vW.xz*2.1,4.))*.6+gD.r*.5);a=mix(a*vec3(.80,.92,.52),dot(a,vec3(.33))*vec3(.62,.88,.30)*1.25,tf);}
      a*=mix(1.,.42,damp);a=mix(a,vec3(.020,.016,.011),pud*.75);gAO=mix(.45+.55*gD.r,1.,pud);
      for(int i=0;i<8;i++){vec2 p0=uFeet[i].xy,ba=uFeet[i].zw-p0,pa=vW.xz-p0;float dd=length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));gAO*=mix(1.,smoothstep(-.03,.24,dd),.85);}a*=.35+.65*gAO;diffuseColor.rgb=a;`,
    roughnessmap_fragment: 'float roughnessFactor=mix(mix(.95,.58,damp*(1.-gD.g)),.045,pud);',
    normal_fragment_maps: `vec3 n1=texture2D(gN,g1).xyz*2.-1.,n2=texture2D(gN,g2).xyz*2.-1.;n2.xy=mat2(.8,.6,-.6,.8)*n2.xy;vec3 nn=mix(n1,n2,gw);float fz=length(fwidth(vW.xz));vec3 n3=texture2D(gN,vW.zx/1.37+.21).xyz*2.-1.;nn.xy+=n3.xy*.5*(1.-smoothstep(.002,.012,fz));nn.xy*=.42*(1.-pud)*mix(1.,.3,smoothstep(.006,.06,fz));
      vec2 rp=(vec2(vn(vec3(vW.xz*14.,uTime*.7)),vn(vec3(vW.xz*14.+9.,uTime*.7)))-.5)*.035*pud;vec3 wn=normalize(vec3(nn.x+rp.x,nn.z,-nn.y+rp.y));normal=normalize((viewMatrix*vec4(wn+vec3(0.),0.)).xyz);`,
    aomap_fragment: `reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO*(1.-pud*uMirrorOn);
      if(pud*uMirrorOn>.001){vec4 mp=uMirrorM*vec4(vW,1.);vec2 mu=mp.xy/mp.w+wn.xz*.9;float fr=.02+.98*pow(1.-saturate(dot(wn,normalize(cameraPosition-vW))),5.);reflectedLight.indirectSpecular+=texture2D(uMirror,mu).rgb*fr*pud;}` } });
  const me = new THREE.Mesh(geo, mat); me.receiveShadow = true; scene.add(me); return me;
}
function grass() {                                        // dead autumn tufts: blades of three triangles near by, one far off
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(99);
  const tuft = (blades, segs, wide) => {
    const P = [], N = [], C = [], I = [];
    for (let b = 0; b < blades; b++) { const a = rnd() * 6.283, r = rnd() * .05, h = .09 + rnd() * .15, l = .04 + rnd() * .12, w = (.0032 + rnd() * .002) * wide, x = Math.cos(a) * r, z = Math.sin(a) * r, dx = Math.cos(a), dz = Math.sin(a), o = P.length / 3;
      for (let s = 0; s <= segs; s++) { const t = s / segs, y = h * (t - .25 * t * t), k = l * t * t, ww = w * (1 - t * .75); for (const e of s === segs ? [0] : [-1, 1]) { P.push(x + dx * k - dz * ww * e, y, z + dz * k + dx * ww * e); N.push(dx * .4, 1, dz * .4); C.push(t, 0, 0); } }
      for (let s = 0; s < segs; s++) { const q = o + s * 2; I.push(q, q + 1, q + 2); if (s < segs - 1) I.push(q + 1, q + 3, q + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
  };
  const mat = patch(new THREE.MeshStandardMaterial({ name: 'grass', vertexColors: true, roughness: .8, side: THREE.DoubleSide }), '', { vhead: 'uniform float uTime;', vert: `{vec3 o_=instanceMatrix[3].xyz;float t_=color.r*color.r;transformed.x+=t_*(.018*sin(uTime*1.7+o_.x*1.3+o_.z)+.012*sin(uTime*3.1+o_.z*3.));}`,
    frag: { color_fragment: 'float q=vn(vW*1.7);diffuseColor.rgb=mix(vec3(.045,.036,.016),mix(vec3(.30,.235,.105),vec3(.13,.135,.045),smoothstep(.35,.7,q)),vColor.r*.8+.2);gAO=.25+.75*vColor.r;', aomap_fragment: 'reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO*.4;', normal_fragment_begin: 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;' }, last: 'outgoingLight+=diffuseColor.rgb*uSunC*.05*pow(max(dot(normalize(vW-cameraPosition),uSun),0.),3.);' });
  const o = new THREE.Object3D(), all = new THREE.Group();
  const sow = (geo, n, r0, r1, pow) => { const me = new THREE.InstancedMesh(geo, mat, n); let k = 0; for (let t = 0; t < n * 14 && k < n; t++) { const r = r0 + (r1 - r0) * Math.pow(rnd(), pow), a = rnd() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r, f = field(x, z); if (f > .50 + U.uDry.value || nearest(V3(x, .05, z))[0] < .06) continue; const dn = 1 - THREE.MathUtils.smoothstep(field(x * .8 + 20, z * .8 + 20), .34, .56); if (rnd() > dn * (r < 3.2 ? .32 : 1)) continue;
      o.position.set(x, lift(x, z) - .012, z); o.rotation.y = rnd() * 6.28; const s = (.55 + rnd() * .8) * (r < 3.2 ? .7 : 1); o.scale.set(s, s, s); o.updateMatrix(); me.setMatrixAt(k++, o.matrix); } me.count = k; me.receiveShadow = true; me.frustumCulled = false; all.add(me); };
  sow(tuft(8, 2, 1.15), (small ? 1100 : 2200) * FIELD.grass | 0, 1, 9, 1.1); sow(tuft(6, 1, 2.1), (small ? 2200 : 5200) * FIELD.grass | 0, 9, 25, 1); scene.add(all); return all;
}

// ------------------------------------------------------------------ lamps
const sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -2.7, right: 2.7, top: 2.7, bottom: -2.7, near: 1, far: 30 }); sun.shadow.bias = -.00012; sun.shadow.normalBias = .006; sun.shadow.radius = 2.2;
const rim = new THREE.DirectionalLight(), fire = new THREE.SpotLight(0xffffff, 0, 0, .85, .9, 2); fire.castShadow = true; fire.shadow.mapSize.setScalar(2048); fire.shadow.bias = -.0004; fire.shadow.normalBias = .01; fire.shadow.camera.near = .5; fire.visible = false; fire.target.position.set(0, .9, 0);
sun.target.position.set(0, 1.0, 0); scene.add(sun, sun.target, rim, fire, fire.target);

// ------------------------------------------------------------------ puddle mirror
const mirRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), mirCam = new THREE.PerspectiveCamera(); U.uMirror.value = mirRT.texture; let hidden = [];
function mirror() {
  if (!U.uMirrorOn.value || camera.position.y < .02) return;
  camera.updateMatrixWorld(); const p = V3().setFromMatrixPosition(camera.matrixWorld), d = V3(0, 0, -1).transformDirection(camera.matrixWorld), up = V3(0, 1, 0).transformDirection(camera.matrixWorld);
  mirCam.position.set(p.x, -p.y, p.z); mirCam.up.set(up.x, -up.y, up.z); mirCam.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); mirCam.projectionMatrix.copy(camera.projectionMatrix); mirCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); mirCam.updateMatrixWorld();
  U.uMirrorM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
  hidden.forEach(o => o.visible = false); const was = men.map(m => m.lod); men.forEach(m => show(m, Math.min(m.lod + 1, m.lods.length - 1))); U.uMirror.value = null; renderer.setRenderTarget(mirRT); renderer.clear(); renderer.render(scene, mirCam); renderer.setRenderTarget(null); hidden.forEach(o => o.visible = true); men.forEach((m, i) => show(m, was[i])); U.uMirror.value = mirRT.texture;
}

// ------------------------------------------------------------------ film
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 }), comp = new EffectComposer(renderer, rt); comp.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .2, .7, 1.1); if (!small) comp.addPass(bloom);
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uExp: { value: 1 }, uSat: { value: 1 }, uCon: { value: 1 }, uLo: { value: new THREE.Color(1, 1, 1) }, uHi: { value: new THREE.Color(1, 1, 1) }, uT: { value: 0 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float uExp,uSat,uCon,uT;uniform vec3 uLo,uHi;
  float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 aces(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
  void main(){vec2 q=v-.5;vec3 c=texture2D(tDiffuse,v).rgb;c*=uExp*(1.-.62*dot(q,q)*1.35);c=aces(c*1.35);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c*=mix(uLo,uHi,smoothstep(0.,.75,l));
   c=mix(c,c*c*(3.-2.*c),uCon);c=pow(max(c,0.),vec3(1./2.2));c+=(r(v*vec2(917.,631.)+uT)-.5)*.022;gl_FragColor=vec4(c,1.);}` }); grade.renderToScreen = true; comp.addPass(grade);

let quality = 1;
function size() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, small ? 1.5 : 1.75) * quality; renderer.setPixelRatio(d); renderer.setSize(w, h, false); comp.setPixelRatio(d); comp.setSize(w, h); mirRT.setSize(w * d * .6 | 0, h * d * .6 | 0); camera.aspect = w / h; camera.fov = w < h ? 46 : 32; camera.setViewOffset(w, h, 0, $('bar').offsetHeight * .42, w, h); }
addEventListener('resize', () => { size(); });

// ------------------------------------------------------------------ lighting treatments
const S = { light: '' }; let L;
const aim = (az, el) => { const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el); return V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); };
function relight(sky = true) {
  U.uSun.value.copy(L.fire ? aim(...L.fire.moon) : aim(S.az, S.el));            // by firelight the sliders carry the fire, and the moon stays put
  const low = THREE.MathUtils.smoothstep(L.fire ? 90 : S.el, -2, 22), warm = col(L.sunLow).lerp(col(L.sun), low); sun.color.copy(warm); sun.intensity = L.key * (L.fire ? 1 : S.key); sun.position.copy(U.uSun.value).multiplyScalar(12).add(sun.target.position);
  U.uSunC.value.copy(warm).multiplyScalar(L.disc * (L.fire ? 1 : S.key)); U.uZen.value.copy(col(L.zen)); U.uHor.value.copy(col(L.hor)); U.uLit.value.copy(col(L.lit)); U.uShade.value.copy(col(L.shade)); U.uCloud.value = L.cloud; U.uGlow.value = L.glow; U.uStars.value = L.stars || 0;
  U.uFog.value = L.fog * S.mist; U.uMist.value = L.mist * S.mist; scene.environmentIntensity = L.env; rim.color.copy(col(L.rim)); rim.intensity = L.rimI; rim.position.set(...L.rimAt);
  fire.visible = !!L.fire; if (L.fire) { fire.color.copy(col(L.fire.c)); fire.userData.i = L.fire.i * S.key; fire.intensity = fire.userData.i; fire.position.copy(aim(S.az, S.el)).multiplyScalar(4.7); }
  const g = grade.uniforms; g.uExp.value = L.exp * Math.pow(2, S.ev); g.uSat.value = L.sat; g.uCon.value = L.con; g.uLo.value.copy(col(L.lo)); g.uHi.value.copy(col(L.hi)); bloom.strength = L.bloom; bloom.threshold = L.bloomAt;
  if (sky) { bakeSky(); if (men.length) shadows(); }
}
function treat(id) { S.light = id; L = LIGHTS[id]; Object.assign(S, { az: L.az, el: L.el, key: 1, mist: 1, ev: 0 }); relight(); panel(); press($('lights'), id); }
const press = (box, id) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));

let fly = null;
function go(id, now) {
  const [, p, t, tall = 1.1, who] = VIEWS[id], P = V3(...p), T = V3(...t); CHASE.bone = null; CHASE.mid = false; if (who) { if (who[0] === 'all') CHASE.mid = moving(); else CHASE.bone = men.find(q => q.name === who[0]).bones[who[1]]; if (!CHASE.bone && !CHASE.mid) CHASE.at.set(0, 0, 0); chase(0, true); P.add(CHASE.at); T.add(CHASE.at); } if (innerWidth < innerHeight) P.sub(T).multiplyScalar(tall).add(T);
  press($('views'), id); redraw(8); if (now || still) { camera.position.copy(P); orbit.target.copy(T); orbit.update(); return; }
  const a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target)), b = new THREE.Spherical().setFromVector3(P.sub(T)); while (b.theta - a.theta > Math.PI) b.theta -= 2 * Math.PI; while (a.theta - b.theta > Math.PI) b.theta += 2 * Math.PI; fly = { a, b, t0: orbit.target.clone(), t1: T, s: performance.now() };
}
orbit.addEventListener('start', () => { $('cap').classList.add('gone'); fly = null; if (!CHASE.bone) press($('views'), ''); });

const SL = [['az', 'Light direction', -180, 180, 1, v => `${v}°`], ['el', 'Light height', 2, 70, 1, v => `${v}°`], ['key', 'Light strength', 0, 2, .05, v => `${Math.round(v * 100)}%`], ['mist', 'Mist', 0, 3, .05, v => `${Math.round(v * 100)}%`], ['ev', 'Exposure', -2, 2, .1, v => `${v > 0 ? '+' : ''}${(+v).toFixed(1)} EV`]];
function panel() { for (const [k, , , , , f] of SL) { $('s-' + k).value = S[k]; $('o-' + k).textContent = f(S[k]); } }
function ui() {
  $('lights').innerHTML = Object.entries(LIGHTS).map(([k, l]) => `<button data-id="${k}">${l.name}</button>`).join(''); $('views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-id="${k}">${v[0]}</button>`).join('');
  $('panel').innerHTML = SL.map(([k, n, a, b, s]) => `<label for="s-${k}"><span>${n}</span><output id="o-${k}" for="s-${k}"></output><input type="range" id="s-${k}" min="${a}" max="${b}" step="${s}"></label>`).join('') + '<label class="chk"><input type="checkbox" id="s-mir" checked>Reflections in the puddles</label><button id="reset">Reset this light</button>';
  $('lights').onclick = e => e.target.dataset.id && treat(e.target.dataset.id); $('views').onclick = e => e.target.dataset.id && go(e.target.dataset.id);
  let q; for (const [k, , , , , f] of SL) $('s-' + k).oninput = e => { S[k] = +e.target.value; $('o-' + k).textContent = f(S[k]); cancelAnimationFrame(q); q = requestAnimationFrame(() => relight(k !== 'ev' && k !== 'mist')); };
  $('s-mir').onchange = e => { U.uMirrorOn.value = +e.target.checked; }; $('reset').onclick = () => treat(S.light); const toggle = (b, p, other) => $(b).onclick = () => { const o = $(p).hidden; $(p).hidden = !o; $(b).setAttribute('aria-expanded', o); if (o && !$(other[1]).hidden) $(other[0]).click(); };
  toggle('adj', 'panel', ['ins', 'insp']); toggle('ins', 'insp', ['adj', 'panel']);
  $('insp').innerHTML = `<div class="row" id="i-look" role="group" aria-label="Show">${[['finished', 'Finished'], ['quads', 'Quads'], ['colliders', 'Colliders']].map(([k, n]) => `<button data-id="${k}">${n}</button>`).join('')}</div><div class="row" id="i-lod" role="group" aria-label="Level of detail">${['auto', 0, 1, 2, 3].filter(k => k === 'auto' || k >= MIN).map(k => `<button data-id="${k}">${k === 'auto' ? 'Auto' : 'LOD' + k}</button>`).join('')}</div><dl id="i-stat"></dl>`;
  $('i-look').onclick = e => e.target.dataset.id && inspect(e.target.dataset.id); $('i-lod').onclick = e => e.target.dataset.id && inspect(null, e.target.dataset.id);
}

// drop resolution, then the mirror, when the graphics card cannot keep up
let slow = 0, seen = 0;
function adapt(ms) {
  if (ms > 250 || ++seen < 30) return; slow = slow * .95 + ms * .05; if (seen % 60 || slow < (small ? 44 : 30)) return; seen = 0;
  if (quality > .55) { quality *= .78; size(); } else if (U.uMirrorOn.value) { U.uMirrorOn.value = 0; $('s-mir').checked = false; }
}
// ------------------------------------------------------------------ levels of detail, collision, inspection
const men = [], INS = { lod: 'auto', look: 'finished' };
const show = (m, i) => { m.lod = i; m.lods.forEach((g, k) => { g.visible = k === i && INS.look !== 'quads'; }); if (m.wire) m.wire.forEach((g, k) => { g.visible = k === i && INS.look === 'quads'; }); m.shell && m.shell.forEach((g, k) => { g.visible = k === i && INS.look === 'quads'; }); };
/** the coarsest LOD whose facets stay under 0.6 of a pixel at this distance */
function pickLod(m) {
  if (INS.lod !== 'auto') return Math.max(+INS.lod, MIN); const d = Math.max(camera.position.distanceTo(m.mid) - .5, .2), px = innerHeight * renderer.getPixelRatio() / (2 * d * Math.tan(camera.fov * Math.PI / 360)); let k = MIN;
  m.tol.forEach((t, i) => { if (t / 1000 * px < (i > m.lod ? .55 : .65)) k = Math.max(k, i); }); return k;
}
/** shadows of still figures are drawn once per light change, always from the finest LOD; of moving ones, every frame from the LOD on screen */
function shadows() { if (moving()) { renderer.shadowMap.needsUpdate = true; return; } const was = men.map(m => m.lod), look = INS.look; INS.look = 'finished'; men.forEach(m => show(m, MIN)); U.uMirror.value = null; hidden.forEach(o => o.visible = false); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(mirRT); renderer.render(scene, camera); renderer.setRenderTarget(null); hidden.forEach(o => o.visible = true); U.uMirror.value = mirRT.texture; INS.look = look; men.forEach((m, i) => show(m, was[i])); }
/** signed distance and way out of the nearest collider */
function nearest(p) {
  let best = 9; const n = V3(), a = V3();
  for (const m of men) for (const c of m.solids) {
    let d; if (c.r) { const t = THREE.MathUtils.clamp(a.subVectors(p, c.a).dot(c.ab) / c.ab.lengthSq(), 0, 1); a.copy(c.a).addScaledVector(c.ab, t).subVectors(p, a); d = a.length() - c.r; if (d < best) { best = d; n.copy(a).normalize(); } }
    else { a.subVectors(p, c.o); const q = c.ax.map(x => a.dot(x)), e = q.map((v, i) => Math.abs(v) - c.h[i]), out = V3(...e.map(v => Math.max(v, 0))).length(); d = out + Math.min(Math.max(...e), 0); if (d < best) { best = d; n.set(0, 0, 0); const k = e.indexOf(Math.max(...e)); if (out > 0) e.forEach((v, i) => v > 0 && n.addScaledVector(c.ax[i], v * Math.sign(q[i]))); else n.addScaledVector(c.ax[k], Math.sign(q[k])); n.normalize(); } }
  }
  return [best, n];
}
function collide() { for (let i = 0; i < 4; i++) { const [d, n] = nearest(camera.position); if (d >= .10) break; camera.position.addScaledVector(n, .10 - d); }
  // wedged between two parts: back away from what we look at until free
  const away = V3().subVectors(camera.position, orbit.target); if (away.lengthSq() < 1e-6) away.set(0, 0, 1); away.normalize(); for (let i = 0; i < 60 && nearest(camera.position)[0] < .08; i++) camera.position.addScaledVector(away, .05);
  camera.position.y = Math.max(camera.position.y, .07); camera.lookAt(orbit.target); }
const B2G = v => V3(v[0], v[2], -v[1]);
/** colliders of a figure, carried by its bones if it has any */
function solids(m, info) {
  m.group.updateMatrixWorld(true); const W = m.group.matrixWorld, mat = new THREE.MeshBasicMaterial({ color: 0x35c8ff, wireframe: true, transparent: true, opacity: .55, depthTest: false }); m.debug = new THREE.Group(); m.debug.visible = false; scene.add(m.debug);
  m.solids = info.colliders.map(c => {
    const bone = m.bones?.[c.bone], K = { name: c.name, bone, from: new THREE.Matrix4() }; if (bone) K.from.copy(bone.userData.rest).invert();
    if (c.type === 'capsule') { const a = B2G(c.a), ab = B2G(c.b).sub(a); if (ab.lengthSq() < 1e-8) ab.set(0, 1e-3, 0); Object.assign(K, { a0: a, b0: a.clone().add(ab), a: V3(), ab: V3(), r: c.r, mesh: new THREE.Mesh(new THREE.CapsuleGeometry(c.r, ab.length(), 4, 10), mat) }); }
    else Object.assign(K, { c0: B2G(c.center), x0: c.axes.map(B2G), o: V3(), ax: [V3(), V3(), V3()], h: c.half, mesh: new THREE.Mesh(new THREE.BoxGeometry(...c.half.map(h => 2 * h), 6, 6, 1), mat) });
    m.debug.add(K.mesh); return K;
  });
  carry(m, W);
}
const M4 = new THREE.Matrix4(), M3 = new THREE.Matrix3(), UP = V3(0, 1, 0), DIR = V3();
function carry(m) {
  for (const c of m.solids) {
    if (c.bone) M4.multiplyMatrices(c.bone.matrixWorld, c.from); else M4.copy(m.group.matrixWorld);
    if (c.r) { c.a.copy(c.a0).applyMatrix4(M4); c.ab.copy(c.b0).applyMatrix4(M4).sub(c.a); if (m.debug.visible || !c.set) { c.mesh.position.copy(c.a).addScaledVector(c.ab, .5); c.mesh.quaternion.setFromUnitVectors(UP, DIR.copy(c.ab).normalize()); } }
    else { c.o.copy(c.c0).applyMatrix4(M4); M3.setFromMatrix4(M4); c.ax.forEach((x, i) => x.copy(c.x0[i]).applyMatrix3(M3).normalize()); if (m.debug.visible || !c.set) { c.mesh.position.copy(c.o); c.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(...c.ax)); } }
    c.set = true;
  }
}
/** every part near the ground gets a contact shade: up to eight spots, the lowest first */
function contacts() {
  const q = []; for (const m of men) for (const c of m.solids) { if (c.name.startsWith('skirt')) continue; const low = c.r ? Math.min(c.a.y, c.a.y + c.ab.y) - c.r : c.o.y - c.h[1]; if (low > (c.r ? .05 : .08)) continue; const flat = c.r && Math.abs(c.ab.y) < .12, end = c.r && c.ab.y < 0; q.push([low, ...!c.r ? [c.o.x, c.o.z, c.o.x + .01, c.o.z] : flat ? [c.a.x, c.a.z, c.a.x + c.ab.x, c.a.z + c.ab.z] : end ? [c.a.x + c.ab.x, c.a.z + c.ab.z, c.a.x + c.ab.x + .01, c.a.z + c.ab.z] : [c.a.x, c.a.z, c.a.x + .01, c.a.z]]); }
  q.sort((a, b) => a[0] - b[0]); U.uFeet.value.forEach((v, i) => q[i] ? v.set(...q[i].slice(1)) : v.set(1e3, 1e3, 1e3 + 1, 1e3));
}

// ------------------------------------------------------------------ motion: one clock for everybody
const PLAY = { on: !still, t: 0, long: 0, rate: 1, dirty: true }, moving = () => PLAY.long > 0;
function pose(t) {
  PLAY.t = PLAY.long ? (t % PLAY.long + PLAY.long) % PLAY.long : 0; for (const m of men) if (m.mixer) { m.mixer.setTime(PLAY.t); m.group.updateMatrixWorld(true); carry(m); } contacts(); renderer.shadowMap.needsUpdate = true; PLAY.dirty = false;
  const q = $('time'); if (document.activeElement !== q || PLAY.on) q.value = PLAY.t; $('clock').textContent = PLAY.t.toFixed(1) + ' s';
}
function play(on) { PLAY.on = on; $('go').setAttribute('aria-label', on ? 'Pause' : 'Play'); $('go').dataset.on = +on; redraw(4); }
function timeline(hits) {
  $('play').hidden = false; $('time').max = PLAY.long; $('marks').replaceChildren(...hits.map(h => { const i = document.createElement('i'); i.style.left = `${h / PLAY.long * 100}%`; return i; }));
  $('go').onclick = () => play(!PLAY.on); $('time').oninput = e => { play(false); pose(+e.target.value); chase(9); }; $('rate').onclick = () => { const R = [1, .5, .25, .1]; PLAY.rate = R[(R.indexOf(PLAY.rate) + 1) % R.length]; $('rate').textContent = { 1: '1×', .5: '½×', .25: '¼×', .1: '⅒×' }[PLAY.rate]; };
  addEventListener('keydown', e => { if (e.key === ' ' && !/^(BUTTON|INPUT)$/.test(e.target.tagName)) { e.preventDefault(); play(!PLAY.on); } }); play(PLAY.on);
}
// close-ups travel with the man they show; ['all'] keeps the middle of all of them in the picture, softly, as a camera operator would
const CHASE = { bone: null, at: V3() }, NOW = V3();
function chase(dt, snap) { if (CHASE.mid) { let x = 0, z = 0; for (const m of men) { NOW.setFromMatrixPosition(m.bones.pelvis.matrixWorld); x += NOW.x / men.length; z += NOW.z / men.length; } NOW.set(x, 0, z); } else if (CHASE.bone) NOW.setFromMatrixPosition(CHASE.bone.matrixWorld); else return; const k = snap ? 1 : 1 - Math.exp(-dt * (CHASE.mid ? 1.8 : 5)); NOW.sub(CHASE.at).multiplyScalar(k); CHASE.at.add(NOW); if (!snap) { camera.position.add(NOW); orbit.target.add(NOW); if (fly) { fly.t0.add(NOW); fly.t1.add(NOW); } } }
async function inspect(look, lod) {
  if (look) INS.look = look; if (lod !== undefined) INS.lod = lod; press($('i-look'), INS.look); press($('i-lod'), String(INS.lod));
  if (INS.look === 'quads') for (const m of men) if (!m.wire) {
    m.wire = []; const g = await new GLTFLoader().parseAsync(await (await fetch(`assets/${m.name}_wire.glb`)).arrayBuffer(), ''); const ink = new THREE.LineBasicMaterial({ color: 0x0b2a4a }), clay = new THREE.MeshStandardMaterial({ color: 0xb9b4a8, roughness: .75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
    g.scene.traverse(o => { if (o.isLineSegments || o.isSkinnedMesh) { o.material = o.isSkinnedMesh ? new THREE.MeshBasicMaterial({ color: 0x0b2a4a, wireframe: true }) : ink; o.frustumCulled = false; if (o.isSkinnedMesh) o.bind(new THREE.Skeleton(o.skeleton.bones.map(b => m.bones[b.name]), o.skeleton.boneInverses), new THREE.Matrix4()); m.wire[+/LOD(\d)/.exec(o.name)[1]] = o; } }); m.wire.forEach(o => { o.removeFromParent(); m.group.add(o); }); m.shell = m.lods.map(l => { const c = l.clone(); c.traverse(o => { if (o.isMesh) { o.material = clay; o.castShadow = moving(); } }); m.group.add(c); return c; });
  }
  men.forEach(m => { m.debug.visible = INS.look === 'colliders'; show(m, m.lod); }); if (moving()) pose(PLAY.t);
}
let tick = 0;
function stats() { if ($('insp').hidden || ++tick % 20) return; $('i-stat').replaceChildren(...men.flatMap(m => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = m.label; b.textContent = `LOD${m.lod}: ${m.tris[m.lod].toLocaleString('en')} triangles`; return [a, b]; })); }
let clock = 0, last = performance.now();
// with FIELD.still the page draws only when something changed, which spares a phone's battery
let due = 3; const redraw = (n = 3) => { due = Math.max(due, n); };
for (const e of ['resize', 'pointermove', 'click', 'input', 'keydown', 'visibilitychange']) addEventListener(e, () => redraw(e === 'click' ? 8 : 3)); orbit.addEventListener('change', () => redraw(2));
function frame(now) {
  if (STEP && now - last < STEP - 2 && !location.hash.includes('hold')) return;
  if (FIELD.still && !(PLAY.on && moving()) && !location.hash.includes('hold')) { if (!due && !fly) { last = now; return; } due = Math.max(due - 1, 0); }
  adapt(now - last); const dt = Math.min(now - last, 100) / 1000; last = now; if (!still) clock += dt; U.uTime.value = clock; grade.uniforms.uT.value = still ? 0 : clock % 7;
  if (moving() && PLAY.on) pose(PLAY.t + dt * PLAY.rate); chase(dt);
  if (fly) { const k = Math.min((now - fly.s) / 1600, 1), e = k * k * k * (k * (k * 6 - 15) + 10), m = THREE.MathUtils.lerp, s = new THREE.Spherical(m(fly.a.radius, fly.b.radius, e), m(fly.a.phi, fly.b.phi, e), m(fly.a.theta, fly.b.theta, e)); orbit.target.lerpVectors(fly.t0, fly.t1, e); camera.position.setFromSpherical(s).add(orbit.target); if (k === 1) fly = null; }
  orbit.update(); collide(); camera.updateMatrixWorld(); if (!frame.n || !(frame.n % 6)) men.forEach(m => { const k = pickLod(m); if (k !== m.lod) show(m, k); }); frame.n = (frame.n || 0) + 1; stats();
  if (fire.visible && !still) fire.intensity = fire.userData.i * (.86 + .14 * Math.sin(clock * 9.1) * Math.sin(clock * 5.3 + 1) + .12 * Math.sin(clock * 23) * Math.sin(clock * 2.1));
  renderer.info.reset(); mirror(); comp.render(dt);
}

async function start() {
  document.title = PAGE.title; document.querySelector('h1').textContent = PAGE.title; $('cap').textContent = PAGE.hint; $('credit').innerHTML = PAGE.credit || ''; $('credit').hidden = !PAGE.credit; $('ins').hidden = !PAGE.tools && !/inspect|hold/.test(location.hash); size(); ui();
  // plain-JavaScript decoder if this page may not run WebAssembly
  let dec = (await import('three/addons/libs/meshopt_decoder.module.js')).MeshoptDecoder, ok = dec.supported; try { await dec.ready; } catch { ok = false; }
  if (!ok) dec = (await import('three/addons/libs/meshopt_decoder_reference.js')).MeshoptDecoder;
  TOTAL = (await (await fetch(`assets/${LITE}sizes.json`)).json()).total; const gl = new GLTFLoader().setMeshoptDecoder(dec);
  const load = async f => { const rest = REST = new THREE.Matrix4(), [info, g, M] = await Promise.all([fetch(`assets/${f.name}.json`).then(r => r.json()), grab(`assets/${LITE}${f.name}.glb`).then(b => b.arrayBuffer()).then(b => gl.parseAsync(b, '')), materials(f)]); return { f, info, g: g.scene, clip: g.animations[0], M, rest }; };
  const g = ground(), built = []; for (const f of FIGURES) built.push(await load(f)); const field_ = await g;
  for (const { f, info, g, clip, M, rest } of built) {
    const group = new THREE.Group(), lods = info.lods.map(() => new THREE.Group()); group.position.set(...f.at || [info.motion.at[0], 0, -info.motion.at[1]]); group.rotation.y = f.turn ?? info.motion.turn; scene.add(group); lods.forEach(l => group.add(l)); const parts = []; g.updateMatrixWorld(true); g.traverse(o => o.isMesh && parts.push(o)); let bones, mixer;
    if (clip) { bones = {}; g.traverse(o => { if (o.isBone) { bones[o.name] = o; o.userData.rest = o.matrixWorld.clone(); } }); group.add(g); mixer = new THREE.AnimationMixer(g); mixer.clipAction(clip).play(); PLAY.long = clip.duration; const s = parts[0].skeleton; rest.multiplyMatrices(s.bones[0].userData.rest, s.boneInverses[0]); }          // rest: file units (packed) -> metres
    else rest.makeRotationY(group.rotation.y).setPosition(group.position);
    for (const o of parts) { const k = /_LOD(\d)_(\w+?)(?:_\d+)?$/.exec(o.name) || /_LOD(\d)_(\w+)/.exec(o.name); o.matrix.copy(o.matrixWorld); o.matrix.decompose(o.position, o.quaternion, o.scale); if (!M[o.material.name]) throw Error(`main.js has no material called ${o.material.name}`); o.material = M[o.material.name]; o.castShadow = !['void', 'skin'].includes(o.material.name) && (!!clip || +k[1] === MIN); o.receiveShadow = true; if (clip) o.frustumCulled = false; lods[+k[1]].add(o); }
    const m = { name: f.name, label: f.label || f.name, group, lods, lod: MIN, tol: info.lods.map(l => l.tolerance_mm), tris: info.lods.map(l => l.tris), mid: group.position.clone().setY(1), bones, mixer }; men.push(m); show(m, MIN); solids(m, info);
  }
  if (moving()) { timeline(built[0].info.motion.hits.map(h => h.T)); pose(still ? built[0].info.motion.hits[0].T : 0); } else contacts();
  hidden = [field_, grass()];
  treat(Object.keys(LIGHTS)[0]); $('load').hidden = true; $('bar').hidden = false; size(); go(Object.keys(VIEWS)[0], true); shadows(); inspect('finished', 'auto'); addEventListener('keydown', e => { if (e.key === 'Escape') for (const [b, p] of [['adj', 'panel'], ['ins', 'insp']]) if (!$(p).hidden) $(b).click(); });
  if (location.hash.includes('hold')) window.__k = { THREE, scene, camera, orbit, renderer, treat, go, frame, S, relight, U, VIEWS, men, inspect, nearest, collide, INS, PLAY, pose, chase, CHASE }; if (!location.hash.includes('hold')) renderer.setAnimationLoop(frame); else frame(performance.now()); document.body.dataset.ready = 1;
}
start().catch(e => { console.error(e); $('load').firstElementChild.textContent = 'The figures could not be loaded'; $('pct').textContent = String(e.message || e); });
