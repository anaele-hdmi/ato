// 描画の合成：本編 → 炎（低解像度）→ にじみ → 階調
import { THREE } from './common.js';
const VS = `out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.Camera(); this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.quad.frustumCulled = false; this.s = new THREE.Scene().add(this.quad);
    const H = { type:THREE.HalfFloatType, depthBuffer:false }; this.main = new THREE.WebGLRenderTarget(4, 4, { type:THREE.HalfFloatType, samples:4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.fx = new THREE.WebGLRenderTarget(4, 4, H); this.dn = Array.from({ length:6 }, () => new THREE.WebGLRenderTarget(4, 4, H)); this.up = Array.from({ length:5 }, () => new THREE.WebGLRenderTarget(4, 4, H));
    const M = (u, f) => new THREE.ShaderMaterial({ glslVersion:THREE.GLSL3, depthTest:false, depthWrite:false, uniforms:Object.fromEntries(u.map(k => [k, { value:null }])), vertexShader:VS, fragmentShader:`in vec2 v; out vec4 o; ${f}` });
    this.mix = M(['a', 'b'], `uniform sampler2D a,b; void main(){ vec3 c=max(texture(a,v).rgb+texture(b,v).rgb,vec3(0.)); float l=max(c.r,max(c.g,c.b)); o=vec4(min(c,vec3(14.))*smoothstep(.45,1.6,l),1.); }`);
    this.down = M(['a', 'px'], `uniform sampler2D a; uniform vec2 px; void main(){ vec3 c=texture(a,v).rgb*.25; for(int i=0;i<4;i++){ vec2 d=vec2(i%2==0?-1.:1.,i<2?-1.:1.); c+=texture(a,v+d*px).rgb*.1875; } o=vec4(c,1.); }`);
    this.upm = M(['a', 'b', 'px'], `uniform sampler2D a,b; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) c+=texture(a,v+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.); o=vec4(c/16.*.78+texture(b,v).rgb,1.); }`);
    this.out = M(['a', 'fx', 'bl', 'uT', 'uDim', 'uExp', 'uAsp'], `uniform sampler2D a,fx,bl; uniform float uT,uDim,uExp,uAsp;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ float he=texture(fx,v).a+.6*texture(fx,v-vec2(0.,.05)).a+.4*texture(fx,v-vec2(0.,.1)).a; vec2 hz=vec2(sin(v.y*170.-uT*13.)+sin(v.y*97.-uT*9.+v.x*60.),0.)*.0011*min(he,1.); vec2 px=.75/vec2(textureSize(fx,0)); vec4 F=(texture(fx,v)*2.+texture(fx,v+px)+texture(fx,v-px)+texture(fx,v+vec2(px.x,-px.y))+texture(fx,v+vec2(-px.x,px.y)))/6.;
        vec3 c=texture(a,v+hz).rgb*(1.-.35*clamp(F.g*.5,0.,1.))+F.rgb+texture(bl,v).rgb*.055; vec2 q=(v-.5)*vec2(min(uAsp,1.)*.9+.1,1.); c*=1.-dot(q,q)*.75; c*=uExp;
        c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.06); c=clamp(c,0.,1.); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c=mix(c,c*vec3(1.01,1.,.975)+vec3(.006,.006,.012),1.-l); float g=h(gl_FragCoord.xy+fract(uT)*97.)-.5; c+=g*(.022*(1.-l)+.004); o=vec4(c*uDim,1.); }`);
  }
  size(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); this.fx.setSize(w >> 1, h >> 1); this.dn.forEach((t, i) => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); this.up.forEach((t, i) => t.setSize(this.dn[i].width, this.dn[i].height)); }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.s, this.cam); }
  finish(t, dim, exp) {
    const { mix, down, upm, out } = this; mix.uniforms.a.value = this.main.texture; mix.uniforms.b.value = this.fx.texture; this.pass(mix, this.dn[0]);
    for (let i = 1; i < 6; i++) { const s = this.dn[i - 1]; down.uniforms.a.value = s.texture; down.uniforms.px.value = new THREE.Vector2(1 / s.width, 1 / s.height); this.pass(down, this.dn[i]); }
    let c = this.dn[5]; for (let i = 4; i >= 0; i--) { upm.uniforms.a.value = c.texture; upm.uniforms.b.value = this.dn[i].texture; upm.uniforms.px.value = new THREE.Vector2(1 / c.width, 1 / c.height); this.pass(upm, this.up[i]); c = this.up[i]; }
    Object.entries({ a:this.main.texture, fx:this.fx.texture, bl:c.texture, uT:t % 100, uDim:dim, uExp:exp, uAsp:this.w / this.h }).forEach(([k, v]) => out.uniforms[k].value = v); this.pass(out, null);
  }
}
