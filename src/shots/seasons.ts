import * as T from 'three'
import {Stage,material,U} from '../stage'
import {environment} from '../background'
import {Batch,addMesh,group} from '../geometry'
import {keys,smooth,fade,sin,cos,random,mix,PI} from '../math'
import {mountains,mist,ranges} from '../nature'
import {figure} from '../actors'
import {plum,bank} from '../plum'
import {dust,points} from '../particles'

export function petals(s:Stage,g:T.Object3D,count:number,finale=false){
  const b=new Batch(),r=random(533)
  b.grid(4,6,(u,v)=>{
    const x=(u-.5)*Math.pow(Math.max(0,sin(PI*v)),.58)
    return [x,1.61*(v-.5)-.16*v**4*Math.pow(1.-Math.abs(u-.5)*2,5),.51*x*x+.68*(v-.5)**2]
  })
  const shape=b.geo()
  const petals=new T.InstancedBufferGeometry()
  petals.setIndex(shape.index)
  for(const name of Object.keys(shape.attributes))petals.setAttribute(name,shape.getAttribute(name))
  petals.instanceCount=count
  petals.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:4*count},r),4))
  const ice=U(0),clock=U(0),amount=U(1)
  const dancer=addMesh(g,petals,material(s,{light:0,mist:.26,alpha:true,write:true,shared:`
    uniform float ice,clock,amount,finale;
    varying vec4 indexV;
    varying float age;
  `+ '\n#ifdef IS_VERTEX\nattribute vec4 seed;\n#endif\n',
    uniforms:{ice,clock,amount,finale:U(Number(finale))},
    vert:`
      indexV=seed;
      float d=seed.w*TAU,rate=.052+.097*seed.y;
      // Anchor the drift at the held frame so the snow and finale keep their paths.
      float drift=finale>.5?0.:min(clock-8.5,0.);
      float phase=clock-drift;
      float anchor=fract(seed.y+phase*rate);
      age=fract(seed.y+(phase+.55*drift)*rate);
      vec3 o=vec3(seed.x*28.-14.,11.7*(1.-age),seed.z*21.5-13.4);
      float k=phase*.93+seed.x*31.;
      float whirl=.87+.54*seed.w;
      o.x+=whirl*(cos(k*.74+anchor*3.9)*2.8+1.32*sin(k*.62));
      o.z+=whirl*2.63*sin(k*.76+anchor*3.23);
      o.y+=sin(seed.x*8.46+phase*1.06+d)*1.12;
      float sway=drift*(.41+.19*seed.x);
      o.x+=drift*(.22+.16*seed.z)+(.41+.24*seed.w)*(sin(d+sway)-sin(d));
      o.y+=.097*(cos(d+sway)-cos(d));
      o.z+=drift*.047+.11*(sin(k+sway*.63)-sin(k));
      float size=(.013+.095*pow(seed.w,4.)+.046*pow(seed.w,42.))*(.86+seed.z*.57);
      p*=size*(1.-ice*.45);
      mat2 A=rot(phase*(1.33+seed.z*2.6)+d+drift*(.27+.38*seed.z));
      mat2 B=rot(k+seed.w+drift*(.12+.16*seed.y)+.29*(sin(d+sway)-sin(d)));
      p.xz=A*p.xz;p.xy=B*p.xy;
      norm.xz=A*norm.xz;norm.xy=B*norm.xy;
      p+=o;
    `,frag:`
      vec3 warm=mix(vec3(.52,.104,.095),vec3(.917,.232,.151),indexV.x);
      warm+=vec3(.31,.23,.15)*pow(clamp(tex.y,0.,1.),3.)+.15*vec3(1.,.72,.48)*abs(nor.y);
      if(finale>.5)warm=mix(vec3(1.08,.843,.48),vec3(.19,.17,.14),smoothstep(.55,.9,indexV.x));
      vec3 snow=vec3(.82,.878,.898)+.112*indexV.x;
      c=mix(warm,snow,ice);
      alpha=(.57+.39*indexV.w)*smoothstep(.0,.05,age)*smoothstep(.0,.1,1.-age)*amount;
      if(alpha<.036)discard;
    `}),5)
  dancer.material.vertexShader='#define IS_VERTEX\n'+dancer.material.vertexShader
  dancer.frustumCulled=false
  return {dancer,ice,clock,amount}
}

export function seasons(){
  const s=environment(new Stage('红豆白头'))
  const g=group(s.scene)
  const hills=group(g)
  mountains(s,hills,[...ranges.slice(0,7),[-11,-10,13,5,52,6],[14,-10,15,6.4,40,7]],{jade:.23})
  hills.scale.y=.72
  const air=mist(s,g,-3.11,1.2,34,3.9,0xffdcae,.62)
  mist(s,g,.2,.27,31,1.48,0xffefe1,.42)
  const freeze:(T.IUniform<number>)[]=[]
  for(const side of [-1,1]){
    const base=group(g,side*3.56,0,side*-.68)
    const {ice}=bank(s,base,side,126+side,0x241c26)
    freeze.push(ice)
    const actor=figure(s,base,{female:side>0,parasol:side>0,shade:.7,wind:1.13})
    actor.position.set(.16*side,.457,.07)
    actor.rotation.y=-side*.91
    actor.scale.setScalar(side>0?.762:.838)
    const tree=plum(s,base,side>0?669:179,[0x1d1824,0xae343a,0xef967b])
    tree.g.position.set(side*3.76,.428,-1)
    tree.g.scale.set(-side*1.1,1.136,.98)
    freeze.push(tree.ice)
  }
  const flakes=petals(s,g,6800)
  const drift=dust(s,g,5500,0xff9c4e,[28,13,24],.88)
  const flurry=points(s,g,7400,{vertex:`
    float age=fract(seed.y+flow*(.041+seed.x*.086));
    p=vec3(seed.x*28.-14.,11.3*(1.-age),seed.z*23.-14.);
    p+=.74*curl(p*.412+t*.32);
    c=vec3(.76,.83,.85);
    size=1.2+7.*pow(seed.w,4.);
    a=.73*seed.w*smoothstep(.0,.09,age);`})
  s.tick(t=>{
    const winter=smooth(157.96,160.86,t)
    s.view(keys(t,149,-2.1,157.9,1.81,163,2.37,169,-1.84),2.18+.66*cos((t-152)*.39),
      keys(t,149,19.9,155.91,13.4,160.66,12.88,169,18.96),-.28*sin(t*.32),2.81+.43*sin(t*.63))
    s.colors(mix(0x875252,0x273b4d,winter),mix(0xe99a75,0x648294,winter),mix(0xffdfa5,0xc4d5d4,winter),
      mix(0xfbc793,0xd5dcdb,winter),mix(0x704b43,0x213b4c,winter),mix(0xf0bb98,0x9eb7c3,winter),.052)
    s.u.sun.value.set(-.067,.2,.131-.023*winter,(.98-.17*winter)*smooth(149.75,151.34,t)*(1.-smooth(166.99,168.81,t)))
    s.u.sunColor.value.set(...mix([1.12,.87,.58],[.908,.935,.903],winter))
    s.u.moon.value=winter
    s.u.haze.value=.65
    s.u.paper.value=.68-.14*winter
    s.u.stars.value=.32*winter
    s.u.bloom.value=.18-.051*winter
    s.u.surf.value.set(.31-.16*winter,.9,.13,.64)
    for(const k of freeze)k.value=winter
    flakes.ice.value=winter
    // Time slows, holds motionless at the colour change, then resumes as snow.
    const x=t-158.39
    flakes.clock.value=8.5+Math.min(0,x)*smooth(0,1.69,-x)+.39*Math.max(0,x-1.37)*smooth(1.37,2.8,x)
    flakes.amount.value=.63+.284*fade(t,150,153,157,159)
    drift.material.uniforms.intensity.value=.44-.36*winter
    flurry.material.uniforms.intensity.value=.67*winter
    air.material.uniforms.opacity.value=.64-.31*winter
  })
  return s
}
