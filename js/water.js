import { THREE, U, SKY_GLSL } from './common.js';
import { WL, height } from './world.js';
export class Water {
  constructor(scene) {
    const N = 512, S = 256, d = new Uint16Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d[y * N + x] = THREE.DataUtils.toHalfFloat(WL - height((x + .5) / N * S - S / 2, (y + .5) / N * S - S / 2));
    const t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    this.rt = new THREE.WebGLRenderTarget(512, 512, { type:THREE.HalfFloatType, samples:0 }); this.cam = new THREE.PerspectiveCamera(); this.cam.layers.set(1); this.clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -WL + .02)]; this.none = [];
    this.u = { ...U, tRef:{ value:this.rt.texture }, tDepth:{ value:t }, uMat:{ value:new THREE.Matrix4() } };
    const m = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent:true, uniforms:this.u,
      vertexShader:`varying vec3 vW; varying vec4 vR; uniform mat4 uMat; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uMat*w; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader:`varying vec3 vW; varying vec4 vR; uniform sampler2D tRef,tDepth; ${SKY_GLSL}
      vec2 sl(vec2 p){ return texture2D(uNoise,p).ba*2.-1.; }
      void main(){ vec3 V=cameraPosition-vW; float dist=length(V); V/=dist; vec2 p=vW.xz; float dep=texture2D(tDepth,p/256.+.5).r; if(abs(p.x)>127.||abs(p.y)>127.) dep=4.; if(dep<-.12) discard;
        float w=length(uWind); vec2 wd=normalize(uWind.xz+1e-4);
        // 風の筋。凪いだ面とさざ波の面が入れ替わる
        float gust=smoothstep(.32,.7,texture2D(uNoise,p*vec2(.006,.011)+uTime*.0035*wd).g);
        float amp=(.011+.034*gust)*(.5+.6*w);
        vec2 s=sl(p*.045+uTime*.011*wd)*1.1+sl(p*.11+uTime*.02*vec2(wd.y,-wd.x))*1.+sl(p*.27-uTime*.034*wd)*.8+sl(p*.71+uTime*.06*wd.yx)*.5*gust;
        // 岸へ寄せる小さなうねり
        float ph=dep*9.+uTime*1.3+texture2D(uNoise,p*.05).r*9.; float sh=exp(-dep*2.4)*step(0.,dep); s+=normalize(p+1e-3)*cos(ph)*sh*.7;
        s*=amp; vec3 N=normalize(vec3(-s.x,1.,-s.y)); float nv=clamp(dot(N,V),0.,1.); float F=.03+.97*pow(1.-nv,5.); 
        vec2 uv=vR.xy/vR.w; vec2 off=vec2(s.x*.55,s.y*1.5)*(.35+.65*smoothstep(1.,14.,dist)); vec3 r=vec3(0.); float bl=amp*.42;
        r+=texture2D(tRef,uv+off).rgb*.34; r+=texture2D(tRef,uv+off*1.25+vec2(0.,bl)).rgb*.24; r+=texture2D(tRef,uv+off*.8-vec2(0.,bl*.6)).rgb*.24; r+=texture2D(tRef,uv+off*1.5+vec2(0.,bl*2.1)).rgb*.18;
        vec3 R=reflect(-V,normalize(vec3(-s.x*1.7,1.,-s.y*1.7))); vec3 L=uSunCol*(pow(max(dot(R,uSunDir),0.),260.)*3.2+pow(max(dot(R,uSunDir),0.),1800.)*14.); L+=vec3(.8,.88,1.)*uMoonK*(pow(max(dot(R,uMoonDir),0.),220.)*.5+pow(max(dot(R,uMoonDir),0.),1500.)*3.);
        vec3 fp=uFirePos-vW; vec3 fd=normalize(fp*vec3(1.,.45,1.)); vec3 Rf=normalize(R*vec3(1.,.45,1.)); L+=vec3(1.,.42,.12)*uFireK*(pow(max(dot(Rf,fd),0.),240.)*1.1+pow(max(dot(Rf,fd),0.),40.)*.1+.03*max(dot(N,normalize(fp)),0.)/(1.+dot(fp,fp)*.05));
        float ex=1.-exp(-max(dep,0.)*.75); vec3 body=mix(vec3(.10,.17,.15),vec3(.012,.045,.06),ex)*(uAmb*1.5+uSunCol*.25);
        float opa=1.-exp(-max(dep,0.)*2.1); float a=clamp(mix(opa*.93,1.,F),0.,1.); vec3 c=(body*opa*(1.-F)+r*F*1.02+L)/max(a,.02);
        // 波打ちぎわ
        float ln=texture2D(uNoise,p*.6+uTime*.012).r; float edge=dep+.03*sin(uTime*.9+ln*7.); float foam=smoothstep(.05,.012,abs(edge-.03))*(.3+.7*ln); a=mix(a*smoothstep(-.015,.03,edge),.55,foam*.55); c=mix(c,(uAmb*1.1+uSunCol*.5+vec3(1.,.42,.14)*uFireK*.05/(1.+dot(fp,fp)*.06)),foam*.5);
        gl_FragColor=vec4(applyFog(c,vW),a); }` }));
    m.position.y = WL; m.renderOrder = 1; scene.add(m);
  }
  size(w, h) { this.rt.setSize(Math.max(64, w | 0), Math.max(64, h | 0)); }
  render(r, scene, cam) {
    const c = this.cam, p = cam.position, q = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    c.position.set(p.x, 2 * WL - p.y, p.z); c.up.set(up.x, -up.y, up.z).negate(); c.up.set(-c.up.x, -c.up.y, -c.up.z); c.lookAt(p.x + q.x, 2 * WL - p.y - q.y, p.z + q.z); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.updateMatrixWorld();
    this.u.uMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.clippingPlanes = this.clip; this.mesh.visible = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); this.mesh.visible = true; r.clippingPlanes = this.none; r.shadowMap.autoUpdate = au;
  }
}
