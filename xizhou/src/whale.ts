import * as T from 'three'
import {Stage,material,U,type SetVars} from './stage'
import {Batch,addMesh,group} from './geometry'
import {points} from './particles'
import {type XYZ,rgb,mix,random,sin,cos,TAU,PI,bell,clamp,smooth,pow,v3} from './math'

const segments=32
const bodyGLSL=`
  varying vec3 skin;
  uniform float dissolve;
  uniform vec3 spine[${segments+1}];
  vec3 swim(vec3 q) {
    // The flukes extend along the last moving segment of the peduncle.
    float u=clamp((5.37-q.x)/10.15,0.,1.19)*${segments}.;
    int i=min(int(u),${segments-1});
    return q+mix(spine[i],spine[i+1],u-float(i));
  }
  vec3 wingbeat(vec3 q){
    float v=length(q-vec3(1.68,0.,0.))*.19*smoothstep(-4.36,-2.33,q.x);
    q.y+=.29*v*v*sin(t*1.87-v*3.1);
    q.z+=.36*v*v*cos(t*1.87-v*3.1);
    return q;
  }
`
// Ink gathers in slow, irregular pools. Star points and the pale belly can
// show through the wash without a specular layer or a luminous contour.
const shade=`
  vec3 V=normalize(cameraPosition-world);
  float edge=1.-smoothstep(.0,.46,abs(dot(V,nor)));
  vec2 q=vec2(skin.x*.97,skin.y*1.67)+skin.z*.21;
  float a=fbm(q+vec2(flow*.054,1.67*fbm(q*.76)));
  float b=fbm(q*vec2(1.4,3.1)+a*3.6);
  float detail=fbm(q*vec2(3.6,9.4)+b*3.8);
  float h=smoothstep(.26,.74,a*.55+.29*b+.16*detail);
  float fiber=n(skin.xy*vec2(49.,123.)+skin.z);
  float pools=gauss((b+.22*detail-.62)*17.);
  c=mix(c*.79,vec3(.81,.886,.809),.17+.59*h);
  c+=vec3(.122,.146,.126)*pools*(.29+.56*h);
  c+=vec3(.382,.361,.252)*pow(fiber,25.)*(.43+.49*h);
  c=mix(c,vec3(.849,.882,.786),edge*.4);
  float key=.48+.46*(b-.5)+.41*(a-.5)+.23*(detail-.5)+.029*loc.x;
  float ink=smoothstep(dissolve-.079,dissolve+.086,key);
  c=mix(c,vec3(.92,.812,.604),.54*gauss((key-dissolve)*11.)*smoothstep(.0,.38,dissolve));
  if(ink<.026)discard;
`
function xAt(u:number){return 5.37-10.15*u}
function width(u:number){
  return 1.412*Math.sqrt(Math.max(0.,1.-(2*u-1)**2))*pow(1.28-.992*u,1.49)+.123*smooth(.72,.99,u)
}
function center(u:number){
  return .147*cos(PI*u)-.182*smooth(.38,1.,u)
}
function surface(u:number,theta:number,offset=0):XYZ{
  const d=width(u)+offset
  const radius=d*(.97+.082*cos(theta)+.044*sin(theta*3)*bell(u-.32,.321))
  return [xAt(u),center(u)+radius*cos(theta),d*.91*sin(theta)]
}
function dorsalTint(u:number,theta:number) {
  const h=cos(theta)
  const base=mix(0x375664,0x427876,.73*bell(u-.46,.396))
  const belly=mix(0x85b0a5,0xdbe4d0,smooth(.0,.65,-h))
  return mix(base,belly,smooth(.11,.64,-h))
}

function fins(s:Stage,whale:T.Object3D,uniforms:SetVars){
  const skin=new Batch(),lines=new Batch(),r=random(149)
  const ochre=rgb(0xe0be87)
  // The two lobes meet on the very same point that carries the silk.
  function fluke(k:number,u:number,v:number):XYZ{
    const f=Math.sin(PI*u)
    const x=xAt(1)-u*1.47+(v-.5)*(.39*(1-u)+1.48*f)+.41*f-.29*u*u
    const z=k*u*2.47
    return [x,center(1)+.26*z-.092*u*u+.116*f*sin(v*PI),z]
  }
  for(const side of [-1,1]){
    skin.grid(45,18,(u,v)=>[...fluke(side,u,v),mix(0x305963,0x83b2a3,.21+.63*v)])
    for(const v of [0.,.16,.33,.56,.84,1.])lines.tube(40,4,u=>fluke(side,u,v),v===0||v===1?.017:.006,v<.18?ochre:rgb(0x9fbeb6))
  }
  const fin=(far:boolean,u:number,v:number):XYZ=>{
    const w=(v-.5)*((1.-u)*1.05+sin(PI*u)*.73)
    const bend=(1.-v)*.51*sin(PI*u)
    if(far)return [1.68-4.37*u+w, .43+2.13*u+.77*sin(PI*u)-.71*w-.43*u*u, -.653-2.63*u+bend]
    return [1.68-3.86*u**1.46+w,-.21-1.48*u-.66*sin(PI*u)-.68*w,1.073+2.17*u+bend]
  }
  for(const far of [true,false]){
    skin.grid(65,20,(u,v)=>[...fin(far,u,v),mix(far?0x526c73:0x2f5760,0x86b6aa,(1-v)**2*.77+.16*u)])
    for(let j=0;j<17;j++){
      const v=j/16
      lines.tube(45,4,u=>fin(far,u,v),u=>(j%16===0?.021:.0042)*(1.-.63*u),
        (u)=>mix(v<.16||v>.9?ochre:rgb(0x7a9e9a),0xcbd2ba,u*.61))
    }
  }
  const ribbons=new Batch()
  // Long pectoral streamers. Offset veins lag the leading edge and narrow at the tip.
  for(const far of [false,true]){
    for(let i=0;i<23;i++){
      const k=i/22,span=1.3+3.09*(1-k)**.68+r()*.56
      const c=mix(0x669b91,0xc37f66,.12+.73*k)
      const path=(u:number):XYZ=>{
        const start=fin(far,.33+.64*k,.041)
        const d=far?1:-1
        return [start[0]-span*u,
          start[1]+d*(u*(.27+.88*(1.-k))+.29*sin(u*4.3+k*2.))*(far?.81:.47)+.21*sin(k*7+u*6)*u,
          start[2]+d*(-.86*u)+.162*sin(u*5.11+k*7.)]
      }
      ribbons.silk(56,path,u=>[.041*sin(PI*u),.079*sin(PI*u)*cos(u*3.+k),.069*sin(PI*u)],
        u=>mix(c,0xd1d6b9,smooth(.23,.91,u)),4)
      if(i%2)lines.tube(49,4,path,u=>.011*(1.-u)+.001,i%4===1?rgb(0xb5cebf):ochre)
    }
  }
  const vert='skin=loc;p=swim(wingbeat(p));'
  const shared=bodyGLSL
  addMesh(whale,skin,material(s,{shared,uniforms,vert,light:0,mist:.08,alpha:true,write:true,
    frag:shade+'alpha=ink*(.44+.32*h)*(.73+.27*smoothstep(0.,.14,min(tex.y,1.-tex.y)));'}),4).frustumCulled=false
  addMesh(whale,lines,material(s,{shared,uniforms,vert,light:0,mist:0,plus:true,
    frag:'alpha=(1.-dissolve)*(.143+.061*sin(loc.x*3.+t));'}),6).frustumCulled=false
  addMesh(whale,ribbons,material(s,{shared,uniforms,vert,light:0,mist:0,plus:true,
    frag:`float k=pow(max(.0,sin(PI*clamp(tex.y,0.,1.))),.64);
      c+=vec3(.13,.11,.08)*pow(clamp(abs(tex.x-.5)*2.,0.,1.),7.);
      alpha=(1.-dissolve)*k*(.053+.033*sin(t*1.33+tex.y*6.));
    `}),5).frustumCulled=false
}

export function leviathan(s:Stage,parent:T.Object3D){
  const whale=group(parent)
  const body=new Batch(),detail=new Batch()
  const dissolve=U(0)
  const spine=Array.from({length:segments+1},()=>v3())
  const tail=v3()
  const uniforms={dissolve,spine:U(spine)}
  body.grid(200,92,(u,v)=>{
    const a=v*TAU
    return [...surface(u,a),dorsalTint(u,a)]
  })
  const gold=rgb(0xe6c78a),turquoise=rgb(0xadcfc3)
  // Thin ventral grooves running from the rostrum to the pleated throat.
  for(const side of [1,-1]){
    for(let i=0;i<19;i++){
      const p=i/18
      detail.tube(82,5,u=>{
        const k=.004+u*(.682-.221*p)
        const a=1.773+.066*i+.171*sin(u*3.81)+.19*u
        return surface(k,side*a,.013)
      },u=>(.008+.004*sin(u*PI))*(1.-u**5),i%7?0x597e7f:turquoise)
    }
    const mouth=(v:number):XYZ=>surface(.00003+v*.193,side*(1.713+.067*sin(PI*v)-.018*v),.018)
    detail.tube(57,6,mouth,u=>.004+.013*sin(u*PI),0x273f44)
    detail.tube(57,4,u=>{const a=mouth(u);a[1]-=.036;return a},.0076,gold)
    // Gold filigree follows the lateral line and curls towards the eye.
    for(let j=0;j<4;j++){
      detail.tube(112,4,v=>surface(.293+v*.626,side*(1.29+.137*j+.19*sin(v*8.+j*.28)),.022),
        u=>.003+.006*sin(PI*u),j%3===0?gold:turquoise)
    }
    const [x,y,z]=surface(.231,side*1.569)
    detail.ellipsoid(x,y,z,.086,.057,.036,0x142d34,16,9)
    detail.ellipsoid(x+.008,y+.034,z+.041*side,.023,.023,.011,gold,9)
    detail.tube(31,4,u=>[x+.116*cos(PI*u),y-.069*sin(PI*u),z+.031*side],.008,gold)
    for(let j=0;j<64;j++){
      const p=j/64
      const q=surface(.283+.58*p,side*(1.44+.164*sin(4.28*p)),.031)
      const h=.014+.021*cos(j*.963)**2
      detail.ellipsoid(...q,h,h*.68,h*.74,j%3?turquoise:gold,6,4)
    }
  }
  for(let i=0;i<6;i++){
    detail.tube(124,4,u=>surface(.047+.919*u,.101*(i-2)+.141*sin(u*13.+i*.33),.023),u=>.013*(.42+.56*sin(u*PI)),i%3===0?gold:turquoise)
  }
  body.grid(16,16,(u,v)=>{
    const c=surface(.60+(1-u)*.144,0)
    return [c[0]-.52*v,c[1]+.57*v*sin(PI*u),c[2]+.08*sin(PI*v),0x4c7379]
  })
  const vert='skin=loc;p=swim(p);'
  const shared=bodyGLSL
  const m=material(s,{shared,uniforms,vert,alpha:true,front:true,light:0,write:true,mist:.16,
    frag:shade+`
      float gill=gauss((tex.y-.332)*19.)*(1.-smoothstep(.34,.74,tex.x));
      float scale=pow(abs(cos(tex.y*TAU*49.+7.*sin(tex.x*6.))),12.);
      c+=gill*scale*vec3(.068,.081,.069);
      alpha=ink*(.49+.292*h+.057*detail)*(.99-.43*edge);
      if(alpha<.019)discard;
    `})
  addMesh(whale,body,m,3).frustumCulled=false
  addMesh(whale,detail,material(s,{shared,uniforms,light:0,mist:0,vert,alpha:true,write:true,frag:'alpha=(.57+.34*step(col.r,.13))*(1.-smoothstep(.08,.68,dissolve));if(alpha<.02)discard;'}),6).frustumCulled=false
  fins(s,whale,uniforms)
  points(s,whale,23600,{shared,uniforms,
    vertex:`
      float u=seed.x;
      float theta=TAU*seed.y;
      float R=1.41*sqrt(max(0.,1.-sq(2.*u-1.)))*pow(1.28-.992*u,1.49)+.123*smoothstep(.72,.99,u);
      float C=.147*cos(PI*u)-.182*smoothstep(.38,1.,u);
      float spray=.031+.68*pow(seed.w,7.);
      p=vec3(5.37-10.15*u,C+(R*(.97+.082*cos(theta)+.044*sin(theta*3.)*gauss((u-.32)/.321))+spray)*cos(theta),
        (.913*R+spray)*sin(theta));
      p=swim(p);
      p+=curl(p*.94+t*.74)*spray*.57;
      p+=dissolve*(curl(p*.43+seed.xyz*4.94+t*.72)*2.46+vec3(-3.*seed.w,-4.*seed.z,1.71*seed.y));
      c=mix(vec3(.54,.81,.776),vec3(1.02,.872,.58),smoothstep(.68,.93,seed.z));
      a=(.224+.189*sin(seed.z*137.+2.31*t))*smoothstep(.0,.41,seed.w)*(1.-smoothstep(.53,1.,dissolve));
      size=1.11+5.2*pow(seed.z,7.);
    `})
  points(s,whale,12600,{shared,uniforms,
    vertex:`
      float u=fract(seed.x+flow*.251);
      float phi=TAU*seed.y+t*.71;
      float split=step(.5,seed.y)*2.-1.;
      float k=seed.w*seed.w;
      p=vec3(1.52-u*10.81,split*(.19+2.31*sin(2.17*u)+.45*sin(6.3*u))*seed.z+1.46*u,
         1.08*split*sin(phi)*seed.z);
      p=swim(wingbeat(p));
      p+=curl(p*.58+seed.xyz+t*.72)*(.14+1.11*k)*u;
      c=mix(vec3(.49,.72,.691),vec3(.962,.707,.481),seed.w);
      a=(.46+.39*cos(seed.w*74.1+t*2.14))*sin(PI*u)*.32*(1.-dissolve);
      size=1.39+4.8*pow(seed.z,9.);
    `})
  // Two seconds between stations, with continuous velocity through the breach.
  const route=new T.CatmullRomCurve3([
    v3(-9.5,-6.53,-4.06),v3(-4.96,-.18,-3.14),v3(-1.43,3.68,-2.24),
    v3(1.21,5.4,-1.74),v3(3.1,5.94,-1.86),v3(4.49,5.88,-2.31),
    v3(5.57,5.63,-2.97),v3(6.6,5.4,-3.84),v3(7.64,5.45,-5.06),
    v3(8.76,5.87,-6.58),v3(10.,6.79,-8.38),v3(11.38,7.91,-10.39)
  ],false,'catmullrom',.5)
  const tangent=v3()
  s.tick(t=>{
    whale.visible=t>272.53&&t<293.7
    if(!whale.visible)return
    const rise=smooth(272.49,278.24,t)
    const progress=clamp((t-272)/22)
    route.getPoint(progress,whale.position)
    route.getTangent(progress,tangent)
    whale.rotation.set(.09*sin(t*1.23),Math.atan2(-tangent.z,tangent.x),
      Math.atan2(tangent.y,Math.hypot(tangent.x,tangent.z)),'YZX')
    whale.scale.setScalar(.72+.374*rise)
    // Increasing phase lag from snout to flukes. Shorten each segment's
    // horizontal projection as it bends, keeping its length through the stroke.
    const breach=1.-smooth(275.4,277.88,t)
    const step=10.15/segments
    let x=0
    for(let i=0;i<=segments;i++){
      const u=i/segments
      const phase=(t-277)*1.86-.98+(1.-u)*4.25
      const y=(.041+u*u*(.21+.79*u))*(1.-.36*breach)*sin(phase)-.53*breach*u*u
      const z=.167*u*u*sin(phase*.77+.43)
      if(i){
        const prev=spine[i-1]
        x+=step-Math.sqrt(step*step-(y-prev.y)**2-(z-prev.z)**2)
      }
      spine[i].set(x,y,z)
    }
    whale.updateMatrix()
    tail.set(xAt(1),center(1),0).add(spine[segments]).applyMatrix4(whale.matrix)
    dissolve.value=smooth(287.4,293.26,t)
  })
  return {whale,tail}
}
