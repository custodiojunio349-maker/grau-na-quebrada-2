import * as THREE from 'three';
import { V, limita, luz, mistura } from '../modelos/geometria';
import { clima } from './solo';

/* a sombra some aos poucos na borda da área em que é calculada, em vez de acabar num corte */
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {\n\n\t\tfloat shadow = 1.0;', 'float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {\n\t\tfloat shadow = 1.0;vec2 bd=abs(shadowCoord.xy/shadowCoord.w-.5)*2.;float some=smoothstep(.78,.98,max(bd.x,bd.y));if(some>=1.)return 1.;').replace('\t\treturn shadow;\n\n\t}\n\n\t// cubeToUV', '\t\treturn mix(shadow,1.,some);\n\n\t}\n\n\t// cubeToUV');
/* sombra comum: 4 leituras com mistura no lugar das 25 da sombra macia (que fica só no gráfico alto) */
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );', 'vec2 tx=1./shadowMapSize,uv=shadowCoord.xy*shadowMapSize-.5,fr=fract(uv);uv=(floor(uv)+.5)*tx;float z=shadowCoord.z;shadow=mix(mix(texture2DCompare(shadowMap,uv,z),texture2DCompare(shadowMap,uv+vec2(tx.x,0.),z),fr.x),mix(texture2DCompare(shadowMap,uv+vec2(0.,tx.y),z),texture2DCompare(shadowMap,uv+tx,z),fr.x),fr.y);');
/* parede, chão e roupa são foscos: o reflexo deles é quase igual à luz do céu, então usa a mesma leitura */
THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', 'vec3 luzCeu=getIBLIrradiance(geometryNormal);iblIrradiance+=luzCeu;').replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', 'if(material.roughness>.78)radiance+=luzCeu*RECIPROCAL_PI;else radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);');

type Cor = [number, number, number];
/** cores do céu e da luz em cada hora. hz = horizonte, meio, topo, sol = clarão do sol, n0/n1 = sombra e luz das nuvens */
interface Hora { h: number; hz: Cor; meio: Cor; topo: Cor; sol: Cor; n0: Cor; n1: Cor; luz: number; forca: number; amb: Cor; ambF: number; nevoa: number; exp: number; noite: number }
const HORAS: Hora[] = [
  { h: 0, hz: [.05, .06, .12], meio: [.028, .036, .085], topo: [.008, .012, .035], sol: [0, 0, 0], n0: [.02, .024, .045], n1: [.07, .08, .13], luz: 0x9db4ff, forca: .75, amb: [.42, .5, .85], ambF: 1.0, nevoa: 0x141a2e, exp: 1.25, noite: 1 },
  { h: 5, hz: [.07, .07, .13], meio: [.03, .04, .09], topo: [.01, .014, .04], sol: [0, 0, 0], n0: [.02, .024, .045], n1: [.08, .09, .14], luz: 0x9db4ff, forca: .6, amb: [.42, .5, .85], ambF: 1.0, nevoa: 0x181d32, exp: 1.25, noite: 1 },
  { h: 6.3, hz: [1.0, .6, .45], meio: [.6, .45, .5], topo: [.18, .28, .5], sol: [1, .5, .3], n0: [.35, .3, .4], n1: [1.2, .75, .6], luz: 0xffb38a, forca: 1.4, amb: [.62, .68, .9], ambF: .45, nevoa: 0xcf9a88, exp: 1.0, noite: .25 },
  { h: 8.5, hz: [.78, .86, .94], meio: [.46, .64, .88], topo: [.14, .31, .64], sol: [.7, .55, .35], n0: [.55, .6, .7], n1: [1.25, 1.18, 1.08], luz: 0xfff0d8, forca: 3.4, amb: [.62, .74, .95], ambF: .4, nevoa: 0xb9cad6, exp: .86, noite: 0 },
  { h: 14.5, hz: [.8, .86, .92], meio: [.46, .64, .88], topo: [.13, .3, .64], sol: [.7, .55, .35], n0: [.55, .6, .7], n1: [1.25, 1.18, 1.08], luz: 0xfff0d8, forca: 3.5, amb: [.62, .74, .95], ambF: .4, nevoa: 0xb9cad6, exp: .86, noite: 0 },
  { h: 17, hz: [1.05, .52, .24], meio: [.72, .5, .46], topo: [.2, .34, .62], sol: [1.1, .5, .16], n0: [.46, .36, .45], n1: [1.5, .86, .5], luz: 0xffbd7e, forca: 3.7, amb: [.62, .7, .88], ambF: .35, nevoa: 0xe0a078, exp: .92, noite: 0 },
  { h: 18.3, hz: [.95, .32, .14], meio: [.42, .24, .32], topo: [.08, .12, .3], sol: [1.2, .4, .1], n0: [.2, .15, .24], n1: [1.2, .45, .3], luz: 0xff8a50, forca: 1.5, amb: [.55, .55, .85], ambF: .42, nevoa: 0x9a5e52, exp: 1.02, noite: .6 },
  { h: 19.3, hz: [.1, .08, .15], meio: [.045, .05, .11], topo: [.012, .017, .05], sol: [0, 0, 0], n0: [.025, .026, .05], n1: [.09, .09, .15], luz: 0x9db4ff, forca: .55, amb: [.42, .5, .85], ambF: .95, nevoa: 0x1b1e34, exp: 1.22, noite: 1 },
  { h: 24, hz: [.05, .06, .12], meio: [.028, .036, .085], topo: [.008, .012, .035], sol: [0, 0, 0], n0: [.02, .024, .045], n1: [.07, .08, .13], luz: 0x9db4ff, forca: .75, amb: [.42, .5, .85], ambF: 1.0, nevoa: 0x141a2e, exp: 1.25, noite: 1 },
];
const LUA = V(-.45, .62, .5).normalize(), FAIXAS = 16;
/** direção do sol: nasce no +x, se põe no -x */
const solEm = (h: number, v: THREE.Vector3) => { const a = Math.PI * (h - 5.8) / 12.8; return v.set(Math.cos(a), Math.sin(a), .07 + Math.max(0, Math.sin(a)) * .12).normalize(); };

/**
 * Céu com hora e chuva. A imagem do céu é calculada aos pedaços (uma faixa por quadro)
 * e serve de fundo e de reflexo, então o tempo passa sem pesar no celular.
 */
export class Ceu {
  readonly sol = new THREE.DirectionalLight(0xffbd7e, 3.7); hora = 17; chuva = 0; noite = 0; exposicao = .92;
  private alvo: THREE.WebGLRenderTarget[]; private u: Record<string, { value: any }>; private c1 = new THREE.Scene(); private cam = new THREE.Camera(); private faixa = 0; private mostra = 0; private pmrem: THREE.PMREMGenerator; private env: THREE.WebGLRenderTarget | null = null; private esperaEnv = 0; private dirSol = V(0, 1, 0); private dirLuz = V(0, 1, 0);
  private domo: THREE.Mesh; private halo: THREE.Sprite; private hemi = new THREE.HemisphereLight(0x9fb4e0, 0x7a5a40, .35); private mat: THREE.ShaderMaterial; private nevoa = new THREE.Fog(0xe0a078, 120, 1000); private area = 9;
  constructor(private cena: THREE.Scene, private ren: THREE.WebGLRenderer) {
    this.alvo = [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(1536, 768, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); t.texture.mapping = THREE.EquirectangularReflectionMapping; t.texture.wrapS = THREE.RepeatWrapping; return t; });
    this.u = { s: { value: V(0, 1, 0) }, cob: { value: .47 } }; for (const k of ['hz', 'meio', 'topo', 'csol', 'n0', 'n1']) this.u[k] = { value: V(0, 0, 0) };
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, toneMapped: false, uniforms: this.u, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform vec3 s,hz,meio,topo,csol,n0,n1;uniform float cob;varying vec2 vUv;
      float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return r;}
      void main(){vec2 q=vUv;float f=(q.y-.5)*3.14159265,t=(q.x-.5)*6.2831853;vec3 d=vec3(cos(t)*cos(f),sin(f),sin(t)*cos(f));float y=max(d.y,0.),k=max(dot(d,s),0.);
        vec3 c=mix(hz,meio,smoothstep(0.,.16,y));c=mix(c,topo,smoothstep(.08,.75,y));c+=csol*pow(k,6.)*.55*(1.-y*.6)+csol*1.6*pow(k,60.)*.9;
        vec2 p=d.xz/(y+.13);float m=fbm(p*.75+vec2(3.,1.)),m2=fbm(p*.75+vec2(3.,1.)+s.xz*.16),dens=smoothstep(cob,cob+.31,m)*smoothstep(.015,.2,y);
        vec3 nu=mix(n0,n1,clamp((m-m2)*5.+.42,0.,1.));nu+=csol*pow(k,5.)*.6;c=mix(c,nu,dens*.88);float ci=smoothstep(.5,.85,fbm(vec2(p.x*.35+p.y*.2,p.y*1.9)+9.));c=mix(c,mix(n1,hz,.4)*.9,ci*.28*smoothstep(.1,.4,y));
        if(d.y<0.)c=mix(hz*.76,vec3(.2,.165,.14)*dot(hz,vec3(.45)),smoothstep(0.,-.12,d.y));gl_FragColor=vec4(c,1.);}` })); quad.frustumCulled = false; this.c1.add(quad);
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { m: { value: this.alvo[0].texture }, s: { value: V(0, 1, 0) }, l: { value: LUA }, es: { value: 0 }, ds: { value: 1 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D m;uniform vec3 s,l;uniform float es,ds;varying vec3 p;float h(vec3 q){q=fract(q*vec3(.1031,.103,.0973));q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec3 d=normalize(p);vec3 c=texture2D(m,vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5)).rgb;c+=vec3(9.,6.,3.)*ds*smoothstep(.99955,.9998,dot(d,s));
      if(es>.01){vec3 g=floor(d*210.),e=fract(d*210.)-.5;float r=h(g);c+=es*step(.9965,r)*smoothstep(.42,.05,length(e))*vec3(.75,.82,1.)*smoothstep(.02,.3,d.y)*fract(r*977.);float k=dot(d,l);c+=es*(vec3(1.5,1.5,1.35)*smoothstep(.99963,.9997,k)*(.8+.2*h(floor(d*300.)))+vec3(.12,.15,.22)*pow(max(k,0.),300.));}
      gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.domo = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), this.mat); this.domo.renderOrder = -1; this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, color: 0xffa860, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: .38, fog: false })); this.halo.scale.set(620, 620, 1);
    this.pmrem = new THREE.PMREMGenerator(ren); cena.add(this.domo, this.halo, this.sol, this.sol.target, this.hemi); cena.fog = this.nevoa; this.sol.shadow.mapSize.set(1024, 1024); this.sol.shadow.camera.near = 5; this.sol.shadow.bias = -.0006; this.alcance(9); this.poe(17, 0);
  }
  /** meia largura da área com sombra: 9 m na pista (sombra bem nítida), mais na cidade (sombra dos prédios) */
  /** até onde dá pra ver antes da névoa cobrir: 1 = tudo */ visao = 1; enxerga(v: number) { if (v !== this.visao) { this.visao = v; this.contas(); } }
  alcance(v: number) { this.area = v; const c = this.sol.shadow.camera; c.left = c.bottom = -v; c.right = c.top = v; c.far = v > 20 ? 190 : 90; c.updateProjectionMatrix(); this.sol.shadow.normalBias = v > 20 ? .06 : .02; }
  /** muda tudo na hora (troca de modo, por exemplo) */
  poe(hora: number, chuva: number) { this.hora = hora; this.chuva = chuva; this.contas(); for (this.faixa = 0; this.faixa < FAIXAS;) this.pinta(); this.reflexo(); }
  private contas() {
    let i = 0; while (HORAS[i + 1].h < this.hora) i++; const A = HORAS[i], B = HORAS[i + 1], t = limita((this.hora - A.h) / (B.h - A.h), 0, 1), ch = this.chuva, k = (n: 'forca' | 'ambF' | 'exp' | 'noite') => mistura(A[n], B[n], t), noite = (this.noite = k('noite')); clima.noite.value = noite;
    const cor = (n: 'hz' | 'meio' | 'topo' | 'sol' | 'n0' | 'n1' | 'amb') => { const v = [0, 1, 2].map(q => mistura(A[n][q], B[n][q], t)), l = v[0] * .3 + v[1] * .5 + v[2] * .2; return v.map((x, q) => mistura(x, l * [.6, .64, .7][q], n === 'amb' ? ch * .5 : ch * .85)) as Cor; };
    this.u.hz.value.fromArray(cor('hz')); this.u.meio.value.fromArray(cor('meio')); this.u.topo.value.fromArray(cor('topo')).multiplyScalar(1 + ch * .5); this.u.csol.value.fromArray(cor('sol')).multiplyScalar(1 - ch * .9); this.u.n0.value.fromArray(cor('n0')).multiplyScalar(1 - ch * .25); this.u.n1.value.fromArray(cor('n1')).multiplyScalar(1 - ch * .15); this.u.cob.value = mistura(.47, .2, ch); solEm(this.hora, this.dirSol); this.u.s.value.copy(this.dirSol); this.mat.uniforms.s.value.copy(this.dirSol); this.mat.uniforms.es.value = noite * (1 - ch * .95); this.mat.uniforms.ds.value = (1 - ch) * limita(this.dirSol.y * 12 + .6, 0, 1);
    /* uma luz só: sol de dia, lua de noite. Na troca ela apaga e acende */
    const dia = this.dirSol.y > .035; this.dirLuz.copy(dia ? this.dirSol : LUA); if (dia && this.dirLuz.y < .14) this.dirLuz.setY(.14).normalize(); const troca = limita(Math.abs(this.dirSol.y - .035) * 14, 0, 1); this.sol.color.setHex(A.luz).lerp(new THREE.Color(B.luz), t); this.sol.intensity = k('forca') * troca * (1 - ch * .72); this.hemi.color.setRGB(...cor('amb')); this.hemi.groundColor.setRGB(.2 + .28 * (1 - noite), .17 + .18 * (1 - noite), .17 + .08 * (1 - noite)); this.hemi.intensity = k('ambF') * (1 + ch * .5); this.exposicao = k('exp');
    this.nevoa.color.setHex(A.nevoa).lerp(new THREE.Color(B.nevoa), t); const cz = this.nevoa.color, l = cz.r * .3 + cz.g * .5 + cz.b * .2; cz.lerp(new THREE.Color(l * .92, l * .98, l * 1.06), ch * .8); this.nevoa.near = mistura(120, 30, ch) * this.visao; this.nevoa.far = mistura(1000, 520, ch) * this.visao; (this.halo.material as THREE.SpriteMaterial).opacity = .38 * (1 - ch) * limita(this.dirSol.y * 8 + .5, 0, 1) * limita(1.3 - this.dirSol.y, 0, 1);
  }
  private pinta() { const T = this.alvo[1 - this.mostra], h = T.height / FAIXAS, r = this.ren, tm = r.toneMapping, ac = r.autoClear; r.toneMapping = THREE.NoToneMapping; r.autoClear = false; T.scissorTest = true; T.scissor.set(0, this.faixa * h, T.width, h); r.setRenderTarget(T); const sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.render(this.c1, this.cam); r.shadowMap.autoUpdate = sm; r.setRenderTarget(null); T.scissorTest = false; r.toneMapping = tm; r.autoClear = ac; if (++this.faixa === FAIXAS) { this.mostra = 1 - this.mostra; this.mat.uniforms.m.value = this.alvo[this.mostra].texture; } }
  private reflexo() { const novo = this.pmrem.fromEquirectangular(this.alvo[this.mostra].texture); this.cena.environment = novo.texture; this.env?.dispose(); this.env = novo; this.esperaEnv = 0; }
  /** o relógio anda devagar; o céu é redesenhado aos poucos */
  quadro(dt: number, hora: number, chuva: number) {
    if (Math.abs(hora - this.hora) < 1e-5 && Math.abs(chuva - this.chuva) < 1e-4 && this.faixa === FAIXAS) return; const salto = Math.abs(hora - this.hora) > .4 && Math.abs(hora - this.hora) < 23.5; if (salto) { this.poe(hora, chuva); return; }
    this.hora = hora; this.chuva = chuva; this.contas(); this.esperaEnv += dt; if (this.faixa >= FAIXAS) { if (this.esperaEnv > 9) this.reflexo(); this.faixa = 0; } this.pinta();
  }
  segue(x: number, y: number, z: number, cam: THREE.Vector3, fx = 0, fz = 0) {
    const s = this.sol, L = this.dirLuz, a = this.area > 20 ? 110 : 45, g = (this.area * 2) / s.shadow.mapSize.x; if (this.area > 20) { x += fx * this.area * .55; z += fz * this.area * .55; }
    x = Math.round(x / g) * g; z = Math.round(z / g) * g; s.target.position.set(x, y, z); s.position.set(x + L.x * a, y + L.y * a, z + L.z * a); this.domo.position.copy(cam); this.halo.position.copy(cam).addScaledVector(this.dirSol, 900);
  }
}

/** Chuva: riscos em volta da câmera e respingos no chão, animados na placa de vídeo. */
export class Chuva {
  private riscos: THREE.LineSegments; private pingos: THREE.Points; private u = { t: { value: 0 }, f: { value: 0 }, c: { value: V(0, 0, 0) }, y: { value: 0 }, luz: { value: 1 } };
  constructor(cena: THREE.Scene, n = 900) {
    const p = new Float32Array(n * 6), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const q = [Math.random() * 36, Math.random() * 18, Math.random() * 36]; p.set([...q, ...q], i * 6); k[i * 2 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
    this.riscos = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute float k;uniform float t;uniform vec3 c;varying float a;void main(){vec3 b=vec3(36.,18.,36.),o=c-b*.5+vec3(0.,3.,0.),q=o+mod(position+vec3(-2.*t,-19.*t,0.)-o,b);a=1.-k*.8;q+=k*vec3(.06,.55,0.);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}', fragmentShader: 'uniform float f,luz;varying float a;void main(){gl_FragColor=vec4(vec3(.72,.78,.86)*luz,a*.38*f);}' })); this.riscos.frustumCulled = false;
    const m = 260, q = new Float32Array(m * 3); for (let i = 0; i < m * 3; i++) q[i] = Math.random(); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(q, 3)); this.pingos = new THREE.Points(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'uniform float t,y;uniform vec3 c;varying float a;void main(){float s=t*3.+position.y*7.,i=floor(s),e=fract(s);vec2 r=fract(position.xz+vec2(i*.618,i*.367)),o=c.xz-9.;vec2 q=o+mod(r*18.-o,18.);a=1.-e;vec4 v=viewMatrix*vec4(q.x,y+.03+e*(1.-e)*.35,q.y,1.);gl_Position=projectionMatrix*v;gl_PointSize=(30.+60.*e)/-v.z;}', fragmentShader: 'uniform float f,luz;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.8,.85,.92)*luz,smoothstep(.5,.35,d)*smoothstep(.1,.4,d)*a*.5*f);}' })); this.pingos.frustumCulled = false; cena.add(this.riscos, this.pingos);
  }
  quadro(dt: number, forca: number, cam: THREE.Vector3, y: number, noite: number) { this.riscos.visible = this.pingos.visible = forca > .02; this.u.t.value = (this.u.t.value + dt) % 600; this.u.f.value = forca; this.u.c.value.copy(cam); this.u.y.value = y; this.u.luz.value = 1 - noite * .6; }
}
