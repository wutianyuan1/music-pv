import * as T from 'three'
import {Stage,material,U} from '../stage'
import {environment} from '../background'
import {Batch,addMesh,group} from '../geometry'
import {keys,fade,smooth,TAU,sin,cos,random,rgb,mix,v3} from '../math'
import {figure} from '../actors'
import {lotuses} from '../flora'
import {dust,points} from '../particles'
import {chart} from '../astrolabe'
import {leviathan} from '../whale'
import {petals} from './seasons'

function destiny(s:Stage,g:T.Object3D,tail:T.Vector3){
  const samples=321
  const coords=new Float32Array(samples*4)
  const map=new T.DataTexture(coords,samples,1,T.RGBAFormat,T.FloatType)
  map.needsUpdate=true
  const progress=U(0)
  const shared=`
    uniform sampler2D cord;
    uniform float progress;
    vec3 at(float u) {
      float j=clamp(u,.0,1.)*320.;
      float x=(floor(j)+.5)/321.;
      return mix(texture2D(cord,vec2(x,.5)).xyz,texture2D(cord,vec2(x+.003115265,.5)).xyz,fract(j));
    }
    vec3 silk(float u,float v) {
      vec3 T=normalize(at(u+.004)-at(u-.004));
      vec3 N=normalize(cross(T,vec3(0.,0.,1.)));
      float k=(sin(26.*u+t*1.23)*1.21+.31*cos(15.*u-t))*smoothstep(.07,.22,u);
      vec3 q=at(u);
      float d=mix(.023,.098,smoothstep(.0,.16,u))*(1.-.39*smoothstep(.71,1.,u))*(.41+.59*sq(cos(u*12.3-.81)));
      return q+d*(N*cos(k)+cross(N,T)*sin(k))*v;
    }
  `
  const uniforms={cord:U(map),progress}
  const ribbon=new Batch()
  ribbon.grid(320,10,(u,v)=>[u,v*2-1,0,0xb23d35])
  for(const side of [-1,1])ribbon.grid(320,1,(u,v)=>[u,side*(1.49+.36*sin(u*34.)+.11*v),0,0xd89364])
  const m=material(s,{shared,uniforms,light:0,alpha:true,mist:0,write:true,
    vert:'p=silk(p.x,p.y);',
    frag:`
      if(tex.x>progress)discard;
      vec2 uv=clamp(tex,0.,1.);
      float light=sin(t*1.29+loc.x*28.+uv.y*1.63);
      float fibre=n(vec2(152.*uv.x,49.*uv.y));
      float thread=pow(abs(2.*uv.y-1.),18.);
      float silk=smoothstep(.13,.93,.53+.33*light+.24*(fibre-.5));
      c=mix(col*vec3(.84,.69,.74),col*vec3(1.26,1.17,1.09),silk);
      c=mix(c,vec3(.97,.741,.409),clamp(.53*thread+.13*gauss((fract(uv.x-.144*flow)-.5)*23.),0.,1.));
      alpha=(1.-smoothstep(288.7,291.21,t))*(.96-.53*step(1.02,abs(loc.y)))*smoothstep(.0,.049,progress-uv.x);
      if(alpha<.019)discard;
    `})
  const obj=addMesh(g,ribbon,m,9)
  obj.frustumCulled=false
  const flecks=points(s,g,4270,{shared,uniforms,ink:true,order:10,
    vertex:`
      float u=fract(seed.x+flow*.13);
      p=silk(u,seed.y*2.-1.);
      p+=curl(1.11*p+seed.xyz*5.+flow*.73)*(.021+.31*pow(seed.w,2.));
      c=mix(vec3(.766,.213,.157),vec3(.98,.68,.36),seed.w);
      size=1.29+4.11*pow(seed.z,7.);
      a=.56*seed.w*smoothstep(.0,.04,progress-u)*(1.-smoothstep(289.,292.6,t));`})
  const path=new T.CatmullRomCurve3()
  const p=v3()
  s.tick(t=>{
    flecks.visible=obj.visible=t>=273.02&&t<292.6
    if(!obj.visible)return
    const k=smooth(272.96,278.1,t),w=t-278
    const a=sin(.76*w),b=cos(.76*w)
    const airborne=smooth(-.35,1.8,tail.y)
    path.points=[
      tail,v3(tail.x-1.76*airborne,.08+(tail.y-.76+.22*b)*airborne,tail.z+.96*airborne),
      v3(-7.48-.38*b,4.11*k+.32*a,-1.43),v3(-8.4-.63*a,5.19*k,1.44),v3(-7.21,5.29*k-.43*a,2.49),
      v3(-5.43+.81*b,2.91-.94*a,3.22),v3(-3.51,.91+.37*b,1.61),
      v3(-.44,.827,.94),v3(.44,.838,1.03),
      v3(3.26,1.82+.91*a,-.29),v3(5.63+.32*a,2.61+.83*b,1.56),
      v3(4.14,.81,3.17),v3(3.05,1.24+.56*a,2.41),
      v3(5.53,2.51+.79*b,.0),v3(10.39,.481+.33*a,1.19),v3(14.19,2.61,1.34)
    ]
    for(let j=0;j<samples;j++){
      path.getPoint(j/(samples-1),p)
      p.toArray(coords,j*4)
    }
    map.needsUpdate=true
    progress.value=1.13*smooth(273.02,278.68,t)*smooth(-1.6,.67,tail.y)
  })
}

function reunion(s:Stage,g:T.Group) {
  const people=group(g)
  for(const sign of [-1,1]){
    const artist=figure(s,people,{female:sign===1,shade:sign<0?.72:.473,wind:.94})
    artist.position.set(sign*.34,.027,1.)
    artist.scale.setScalar(sign===1?.64:.703)
    artist.rotation.y=-sign*.23
    s.tick(t=>{
      artist.position.x=sign*(.337+1.59*(1.-smooth(254.01,274.58,t)))
    })
  }
  const pool=new Batch()
  for(let i=0;i<12;i++){
    const r=.57+i*.187
    pool.grid(186,1,(u,v)=>[cos(TAU*u)*(r+v*.026),.028,sin(TAU*u)*(r+v*.026)+1,
      i%3?0x8db0aa:rgb(0xd7ad74),u,i])
  }
  addMesh(people,pool,material(s,{light:0,plus:true,mist:0,
    vert:'p.xz*=.96+.11*sin(tex.y*.38+t*1.77);',frag:'alpha=(.26+.14*cos(t*2.31+tex.x*32.))*(1.-tex.y/13.);'}),3)
}

function blossoming(s:Stage,g:T.Group){
  const r=random(673)
  const coords=[
    [-5.42,.29,3.48,1.12,.22],[-3.5,.09,4.96,.584,.34],[4.62,.08,3.67,1.07,.18],
    [2.36,.113,4.35,.52,.23],[-2.77,1.26,-3.69,.56,.74],[3.64,1.11,-4.3,.67,.62],
    [-6.1,3.36,-3.31,.934,.45],[5.69,4.66,-6.32,1.05,.76],
    [-8.68,5.51,-5.58,.63,.53],[7.62,1.96,-6.33,.68,.51]
  ]
  for(let j=0;j<10;j++){
    coords.push([(j%2?1:-1)*(4.4+r()*6.33),r()*.64,r()*9.-8,.44+r()*.49,.18])
  }
  const lily=coords.map(([x,y,z,w,tilt],i)=>{
    const o=group(g)
    const setOpacity=lotuses(s,o,[[0,0,0,w,tilt]],true,192+i*87)
    const delay=265.53+(i<4?i*.19:1.36*r()+.41)
    return {o,setOpacity,delay,x,y,z}
  })
  s.tick(t=>{
    for(const [i,{o,setOpacity,delay,x,y,z}] of lily.entries()){
      const open=smooth(delay,delay+2.6,t)
      o.visible=open>0
      if(!o.visible)continue
      setOpacity(open)
      const back=1.-smooth(271.6,275.56,t)*(i>3&&i<10?.97:.31)
      o.scale.setScalar((.78+.22*open)*back)
      o.position.set(x+(i>3?sin(t*.48+i)*.113:0),y+.04+.035*sin(t*.79+i),z)
      o.rotation.y=.126*sin(.68*t+i*7.)
    }
  })
  const petals=points(s,g,1970,{vertex:`
    float phase=t-265.71;
    float age=fract(seed.y+phase*(.051+.071*seed.z));
    p=vec3(seed.x*26.-13.,11.2*age,seed.z*24.-16.);
    p+=.71*curl(p*.316+flow*.57);
    c=mix(vec3(.446,.674,.632),vec3(.886,.557,.456),seed.w);
    a=.31*sin(age*PI)*seed.w*smoothstep(.0,3.,phase)*(1.-smoothstep(272.,276.,t));
    size=2.13+14.6*pow(seed.w,6.);`,
    frag:`vec2 u=rot(t*1.89+seed.x*42.)*coord;
    float r=length(u*vec2(1.91,1.));
    alpha*=.76*gauss(3.*r)+.21*gauss(8.*(r-.35));`})
  s.tick(t=>petals.visible=t>265.59&&t<276.)
}

export function cosmos(){
  const s=environment(new Stage('二十八宿鲲鲸'))
  const g=group(s.scene)
  chart(s,g)
  reunion(s,g)
  blossoming(s,g)
  const {tail}=leviathan(s,g)
  destiny(s,g,tail)
  const skyDust=dust(s,g,7420,0xb2c7c6,[38,14,38],.36)
  const gold=dust(s,g,3690,0xe5ba78,[27,9,24],.84)
  const falling=petals(s,g,3280,true)
  points(s,g,9400,{vertex:`
    float age=t-273.-seed.y*1.63;
    float theta=seed.x*TAU;
    float h=seed.z;
    float r=1.58+seed.w*3.66+age*1.41;
    p=vec3(-2.67+cos(theta)*r,(4.7+h*4.6)*age-3.226*age*age,sin(theta)*r*.55-2.1);
    p+=curl(p*.78+seed.xyz*1.55)*.21;
    c=mix(vec3(.354,.647,.661),vec3(.932,.883,.71),seed.w);
    a=smoothstep(-.11,.23,age)*(1.-smoothstep(1.4,3.54,age))*(.16+.39*seed.w);
    size=1.68+5.94*pow(seed.w,6.);`})
  const swarm=points(s,g,16900,{vertex:`
    float a0=seed.x*TAU+flow*.061;
    float r=2.38+seed.y*19.;
    p=vec3(r*cos(a0),.036+.38*pow(seed.z,6.),r*sin(a0)-5.);
    p.y+=.038*sin(p.x*3.+p.z*7.+flow);
    c=mix(vec3(.49,.69,.71),vec3(.99,.82,.53),seed.w);
    size=1.11+6.31*pow(seed.z,9.);
    a=(.43+.41*sin(seed.z*82.+t*1.44))*seed.y;`})
  s.tick(t=>{
    const awake=smooth(254.28,260.24,t)
    const moon=smooth(265.37,269.19,t)
    const leap=smooth(272.66,277.59,t)
    const descent=smooth(287.84,294.3,t)
    const x=keys(t,253,-.3,260,.816,268,-.88,273,.36,279,1.31,284,-1.04,289,-1.61,294,.26)
    const z=keys(t,253,21.7,260,18.43,267.5,15.11,273,16.47,278,17.68,283,16.48,289,20.8,294,23.6)
    const fy=keys(t,253,1.4,258,2.14,268,1.43,274,1.23,280,1.42,288,2.88,294,6.34)
    const ty=keys(t,253,2.6,258,3.16,267,3.52,272,3.21,278,3.48,282,3.89,288,3.68,294,3.89)
    s.view(x,fy,z,keys(t,253,0,274,0,283,1.01,294,-.41),ty,0,38.6)
    s.colors(mix(0x112832,0x0f2132,awake),mix(0x29454f,0x2a4457,awake),
      mix(0x587878,0x9e7970,moon),mix(0x587578,0x687e89,moon),0x132a33,0x425967,.012)
    s.u.paper.value=.48
    s.u.haze.value=.38
    s.u.stars.value=.29+.35*awake
    s.u.nebula.value=.16+.39*awake+.03*leap
    s.u.sun.value.w=0
    s.u.surf.value.set(.078+.078*leap,.882,.087,.39)
    s.u.bloom.value=.169-.027*moon
    s.u.edgeDark.value=.155
    s.u.ring.value.set(-2.71,-2.33,(t-273.47)*3.6,.42*fade(t,273.12,273.6,275.66,278.14))
    s.u.veil.value=.28*descent
    skyDust.material.uniforms.intensity.value=.093+.266*awake
    gold.material.uniforms.intensity.value=.093+.31*moon
    swarm.material.uniforms.intensity.value=.15+.21*awake
    falling.dancer.visible=t>=287.52
    falling.clock.value=t-287.5
    falling.amount.value=smooth(287.51,290.62,t)
  })
  return s
}
