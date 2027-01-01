import * as T from 'three'
import {common,Stage,U,type SetVars} from './stage'
import {random,rgb,type Color,type XYZ} from './math'

type FX={seed?:number;vertex:string;frag?:string;shared?:string;uniforms?:SetVars;ink?:boolean;order?:number;depth?:boolean}
const randoms=new Map<number,T.BufferGeometry>()
function cloud(count:number,seed:number) {
  const id=count*10000+seed
  if(randoms.has(id))return randoms.get(id)!
  const r=random(seed)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:3*count},r),3))
  geo.setAttribute('phase',new T.BufferAttribute(Float32Array.from({length:count},r),1))
  randoms.set(id,geo)
  return geo
}
const core=`
  float r=2.*length(coord);
  float spike=gauss(coord.x*23.)*gauss(coord.y*6.)+gauss(coord.x*6.)*gauss(coord.y*23.);
  alpha*=(.51*gauss(r*2.3)+.74*gauss(r*5.8)+.34*spike*step(.82,seed.x))*(1.-smoothstep(.7,1.,r));
`
export function points(s:Stage,g:T.Object3D,count:number,opt:FX) {
  const shared=common+`
    uniform float intensity;
    varying vec3 colorV;
    varying float strength;
    varying vec4 seed;`+(opt.shared??'')
  const mat=new T.ShaderMaterial({
    uniforms:{...s.u,intensity:U(1),...opt.uniforms},
    vertexShader:shared+`
    attribute float phase;
    // Curl of A = (sin(y+z), sin(z+x), sin(x+y)), with a second octave.
    vec3 whirl(vec3 p) {
      return cos(p.xyz+p.yzx)-cos(p.zxy+p.xyz);
    }
    vec3 curl(vec3 p) {
      return whirl(p)+.41*whirl(p*2.173+vec3(7.6,3.1,2.3));
    }
    void main(){
      seed=vec4(position,phase);
      vec3 p=position;
      vec3 c=vec3(1.);
      float a=1.,size=1.;
      { ${opt.vertex} }
      vec4 v=modelMatrix*vec4(p,1.);
      if(mirrorPass>.5&&v.y<0.)a=0.;
      gl_Position=projectionMatrix*viewMatrix*v;
      float px=size*(viewport.y/720.)*mix(1.,.6,mirrorPass);
      gl_PointSize=clamp(px,1.,105.*(viewport.y/720.));
      colorV=c;strength=a*intensity*min(1.,px);
      if(strength<.001)gl_Position=vec4(2.,2.,2.,1.);
    }`,
    fragmentShader:shared+`
    void main(){
      vec2 coord=gl_PointCoord-.5;
      vec3 c=colorV;
      float alpha=strength;
      { ${opt.frag??core} }
      gl_FragColor=vec4(c,alpha);
    }`,
    transparent:true,blending:opt.ink?T.NormalBlending:T.AdditiveBlending,
    depthTest:opt.depth??true,depthWrite:false
  })
  const obj=new T.Points(cloud(count,opt.seed??501),mat)
  obj.frustumCulled=false
  obj.renderOrder=opt.order??8
  g.add(obj)
  return obj
}

export function dust(s:Stage,g:T.Object3D,count:number,tint:Color=0xf7b65c,box:XYZ=[26,12,17],velocity=.45,ink=false) {
  return points(s,g,count,{ink,
    shared:'uniform vec3 tint,box;uniform float speed;',
    uniforms:{tint:U(new T.Vector3(...rgb(tint))),box:U(new T.Vector3(...box)),speed:U(velocity)},
    vertex:`
      float age=fract(seed.y+flow*speed*(.022+.027*seed.x));
      p=vec3(seed.x-.5,age,seed.z-.65)*box;
      float w=t*speed;
      p+=.38*curl(p*.54+vec3(.3*w,.2*w,-.28*w))+.62*vec3(sin(w*.32+seed.w*41.),0.,sin(w*.49+seed.y*52.));
      c=tint*mix(.96,1.46,seed.z);
      float flicker=.64+.36*sin(17.*seed.w+t*(1.3+seed.x));
      a=flicker*smoothstep(0.,.16,age)*smoothstep(0.,.15,1.-age)*(.27+.66*seed.w+.2*music.w+.21*hit);
      size=(1.6+8.*pow(seed.w,5.)+23.*pow(seed.w,65.))*(.55+seed.z);
    `})
}
export function rain(s:Stage,g:T.Object3D) {
  return points(s,g,2900,{ink:true,
    vertex:`
      float age=fract(seed.y+t*(.83+.23*seed.w));
      p=vec3((seed.x-.5)*24.-age*2.,(1.-age)*12.,(seed.z-.5)*18.);
      c=mix(vec3(.14,.29,.31),vec3(.91,.98,1.),seed.w);
      a=.29*seed.z*seed.z;
      size=8.+23.*seed.z;
    `,
    frag:`alpha*=gauss((coord.x+coord.y*.21)*58.)*gauss(coord.y*3.);`})
}
