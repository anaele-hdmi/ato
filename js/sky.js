import { THREE, U, SKY_GLSL, col } from './common.js';
// 太陽高度ごとの色。[高度, 天頂, 中空, 地平, 太陽側, 輝きの強さ, 環境光, 主光源色, 主光源の強さ]
const KEYS = [
  [-18, 0x070e26, 0x0f1e44, 0x20355c, 0x283c66, .4, 0x24375f, 0x8fb0e8, 0],
  [-11, 0x09163a, 0x152b5c, 0x30446f, 0x54508a, .7, 0x283d6a, 0x8fb0e8, 0],
  [-7,  0x102556, 0x2b4684, 0x6970a0, 0xbb7890, .9, 0x364c7e, 0xff8a60, 0],
  [-3,  0x1b3568, 0x53689c, 0xc08c96, 0xff8448, 1.0, 0x566a98, 0xff7a40, .15],
  [1,   0x2c5088, 0x7f95b8, 0xeeb48e, 0xff9440, 1.05, 0x8291b0, 0xff8a45, 1.5],
  [7,   0x3a6ba6, 0x8db0cd, 0xefd3ac, 0xffbe70, .9, 0xa0b0c4, 0xffbf80, 2.6],
  [20,  0x2f70b8, 0x78acd8, 0xc6dde8, 0xf4ecd6, .5, 0xb0c4d8, 0xffecd0, 3.2],
  [45,  0x2768b4, 0x6aa3d6, 0xbcd8ea, 0xe8eee8, .3, 0xb8cce0, 0xfff4e2, 3.4],
];
export const SUNRISE = 5.9, SUNSET = 17.5;
const alt = h => { h = (h % 24 + 24) % 24; const D = SUNSET - SUNRISE; return h >= SUNRISE && h <= SUNSET ? 40 * Math.sin(Math.PI * (h - SUNRISE) / D) : -46 * Math.sin(Math.PI * ((h - SUNSET + 24) % 24) / (24 - D)); };
const az = h => { h = (h % 24 + 24) % 24; const D = SUNSET - SUNRISE; const a = h >= SUNRISE && h <= SUNSET ? -26 + 46 * (h - SUNRISE) / D : 20 - 46 * ((h - SUNSET + 24) % 24) / (24 - D); return a; };
const dir = (a, z, out) => { a *= Math.PI / 180; z *= Math.PI / 180; return out.set(Math.sin(z) * Math.cos(a), Math.sin(a), -Math.cos(z) * Math.cos(a)); };
export function moonAge(d = new Date()) { const L = 29.530588; return ((d.getTime() / 864e5 - 10962.76) % L + L) % L; } // 2000-01-06 18:14 UTC の新月から
export class Sky {
  constructor(scene) {
    this.u = { uPhase:{ value:Math.PI }, uStar:{ value:0 }, uRot:{ value:new THREE.Matrix3() }, uCloud:{ value:.4 }, uCloudT:{ value:0 } };
    const m = this.mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, uniforms:{ ...U, ...this.u },
      vertexShader:`varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`varying vec3 vD; ${SKY_GLSL} uniform float uPhase,uStar,uCloud,uCloudT; uniform mat3 uRot;
      float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float stars(vec3 d,float n,float th){ vec3 p=d*n,c=floor(p); float r=h31(c); if(r<th) return 0.; vec3 f=fract(p)-.5-(vec3(h31(c+7.),h31(c+13.),h31(c+29.))-.5)*.5; float b=(r-th)/(1.-th);
        return smoothstep(.16+.1*b,.0,length(f))*(.25+b*b*2.2)*(.78+.22*sin(uTime*(1.5+r*3.)+r*900.)); }
      float cl(vec2 p){ vec2 w=texture2D(uNoise,p*.21+uCloudT*.3).rg-.5; return texture2D(uNoise,p*.1+w*.1+uCloudT).r*.62+texture2D(uNoise,p*.33+w*.14+uCloudT*1.7).g*.26+texture2D(uNoise,p*1.1+uCloudT*2.).r*.12; }
      void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d); float up=smoothstep(-.01,.12,d.y);
        if(uStar>.01&&d.y>-.02){ vec3 s=uRot*d; float band=exp(-pow(dot(s,normalize(vec3(.62,.35,.7)))*3.4,2.)); vec2 mu=s.xy*.7+s.z*vec2(.31,-.47);
          float mw=band*(.35+.9*pow(texture2D(uNoise,mu*.9).r,2.))*(.55+.7*texture2D(uNoise,mu*2.6).g);
          float st=stars(s,150.,.974-.014*band)+stars(s,75.,.9945)*2.6+stars(s,260.,.99-.03*band)*.45;
          float tint=h31(floor(s*75.)+3.); c+=uStar*up*(st*mix(vec3(.72,.84,1.1),vec3(1.1,.9,.72),tint)*.75+mw*vec3(.055,.065,.1)); }
        float sd=dot(d,uSunDir); c+=uSunCol*(smoothstep(.99955,.99985,sd)*9.+pow(max(sd,0.),900.)*1.1+pow(max(sd,0.),60.)*.16);
        float md=dot(d,uMoonDir); vec3 mx=normalize(cross(uMoonDir,vec3(0.,1.,0.))),my=cross(mx,uMoonDir); vec2 q=vec2(dot(d,mx),dot(d,my))/.027; float r2=dot(q,q); float moonA=0.;
        if(md>0.&&r2<1.05){ vec3 n=vec3(q,sqrt(max(0.,1.-r2))); float lit=smoothstep(-.06,.22,dot(n,vec3(sin(uPhase),0.,-cos(uPhase)))); float mare=.72+.4*texture2D(uNoise,q*.13+.2).r; moonA=smoothstep(1.05,.92,r2);
          c=mix(c,c*.6+vec3(1.,.95,.84)*(lit*mare*1.9+.012),moonA*smoothstep(-.02,.03,d.y)); }
        c+=vec3(.55,.68,1.)*uMoonK*(pow(max(md,0.),700.)*.22+pow(max(md,0.),30.)*.045);
        if(d.y>.0){ vec2 p=d.xz/(d.y+.14)*1.5; float a=cl(p),th=.74-uCloud*.5; float den=smoothstep(th,th+.3,a); vec3 L=dot(uSunCol,vec3(1.))>.05?uSunDir:uMoonDir; float b=cl(p+normalize(L.xz)*.22);
          float edge=clamp((a-b)*3.2+.42,0.,1.); float s=max(dot(normalize(d.xz),normalize(uGlowDir.xz)),0.);
          vec3 lit=mix(uHor,uGlow,clamp(uGlowK*(.25+.75*s*s),0.,1.))*1.12+vec3(.3,.36,.5)*uMoonK*.22; vec3 shd=mix(uMid,uZen,.35)*.9+uAmb*.06; vec3 cc=mix(shd,lit,edge*(1.-.35*den));
          c=mix(c,cc,den*.86*smoothstep(.0,.1,d.y)); }
        gl_FragColor=vec4(c,1.); }` }));
    m.frustumCulled = false; m.renderOrder = -10; m.layers.enable(1); scene.add(m);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); this.sun = new THREE.DirectionalLight(0xffffff, 1);
    const s = this.sun; s.castShadow = true; s.shadow.autoUpdate = false; s.shadow.mapSize.set(1536, 1536); Object.assign(s.shadow.camera, { left:-16, right:16, top:16, bottom:-16, near:1, far:90 }); s.shadow.bias = -.0012; s.shadow.normalBias = .03;
    for (const l of [this.hemi, s]) { l.layers.enable(1); scene.add(l); } scene.add(s.target); this.age = moonAge();
  }
  update(h, weather) {
    const a = alt(h); this.alt = a; let i = 0; while (i < KEYS.length - 2 && a > KEYS[i + 1][0]) i++;
    const A = KEYS[i], B = KEYS[i + 1], t = Math.max(0, Math.min(1, (a - A[0]) / (B[0] - A[0]))), mx = (k, o, s = 1) => o.set(A[k]).lerp(new THREE.Color(B[k]), t).multiplyScalar(s);
    mx(1, U.uZen.value); mx(2, U.uMid.value); mx(3, U.uHor.value); mx(4, U.uGlow.value, a > -5 && a < 9 ? 1.18 : 1); mx(6, U.uAmb.value); U.uGlowK.value = A[5] + (B[5] - A[5]) * t;
    dir(a, az(h), U.uSunDir.value); dir(Math.max(a, 2), az(h), U.uGlowDir.value);
    const mh = h - this.age / 29.53 * 24, ma = alt(mh) * .62; dir(ma, az(mh) * .75 - 4, U.uMoonDir.value); this.u.uPhase.value = this.age / 29.53 * Math.PI * 2;
    const ill = (1 - Math.cos(this.u.uPhase.value)) / 2, dark = Math.max(0, Math.min(1, (-a - 3) / 9)); U.uMoonK.value = ill * dark * Math.max(0, Math.min(1, (ma + 2) / 8));
    this.u.uStar.value = Math.max(0, Math.min(1, (-a - 6) / 8)) * (1 - U.uMoonK.value * .45);
    this.u.uRot.value.setFromMatrix4(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(.25, .62, -.74).normalize(), h / 24 * Math.PI * 2)); this.u.uCloudT.value = h * .035; this.u.uCloud.value = weather;
    const inten = A[8] + (B[8] - A[8]) * t, s = this.sun; mx(7, s.color); U.uSunCol.value.copy(s.color).multiplyScalar(Math.min(1, Math.max(0, (a + 1.5) / 3)));
    if (inten > .02) { s.position.copy(U.uSunDir.value).setY(Math.max(U.uSunDir.value.y, .045)); s.intensity = inten; } else { s.color.set(0x86a6e0); s.position.copy(U.uMoonDir.value).setY(Math.max(U.uMoonDir.value.y, .1)); s.intensity = .5 * U.uMoonK.value; }
    s.position.normalize().multiplyScalar(45); this.hemi.color.copy(U.uAmb.value).lerp(U.uZen.value, .25); this.hemi.groundColor.copy(U.uAmb.value).multiply(col(0x9a8468)); this.hemi.intensity = a < -8 ? 1.5 : 1.9;
    U.uMist.value = .1 + .75 * Math.exp(-Math.pow((h - 5.9) / 1.5, 2)) + .16 * dark; U.uFogK.value = .0024;
  }
}
