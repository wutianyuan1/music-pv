import * as T from 'three'
import {Stage,material} from './stage'
import {Batch,group,addMesh,type Vertex} from './geometry'
import {sin,cos,PI,TAU,pow,lerp,random,rgb,mix,abs,type XYZ,type Color} from './math'
import {lantern} from './actors'

type Building={shell:T.BufferGeometry;corners?:T.BufferGeometry}
const buildings=new Map<string,Building>()
function tiered(tiers:number,night:boolean,detail:boolean) {
  const key=[tiers,night,detail].join('-')
  if(buildings.has(key))return buildings.get(key)!
  const b=new Batch(),eaves=new Batch(),r=random(864)
  const tiles=night?0x203445:0x2f4446,red=night?0x8f4030:0x773931
  const wood=night?0x41262a:0x4c3429
  const bronze=night?0xb87e46:0x986533
  const gold=night?rgb(0xefb568,1.095):rgb(0xc79950)
  const gold2=night?rgb(0xf4cf8d,1.083):rgb(0xf6ce77)
  const stone=night?0x484852:0x79756a
  const N=tiers===1?4:6
  const corner=(i:number,R:number,y:number):XYZ=>[R*sin(TAU*(i-.5)/N),y,R*cos(TAU*(i-.5)/N)]
  const side=(i:number,t:number,R:number,y:number):XYZ=>{
    const a=corner(i,R,y),p=corner(i+1,R,y)
    return [lerp(a[0],p[0],t),y,lerp(a[2],p[2],t)]
  }
  const frieze=(i:number,R:number,y:number,h:number,c:Color,bottomR=R)=>{
    b.quad([...corner(i,bottomR,y),c],[...corner(i+1,bottomR,y),c],[...corner(i+1,R,y+h),c],[...corner(i,R,y+h),c])
  }
  let base=.02
  for(let i=0;i<N;i++){
    frieze(i,1.59,-.18,.41,stone,1.72)
    frieze(i,1.59,.22,.12,bronze,1.66)
    frieze(i,1.49,.34,.18,wood,1.43)
  }
  base=.47
  for(let k=0;k<tiers;k++){
    const top=k===tiers-1, scale=1-.44*k/Math.max(1,tiers)
    const H=(k===0?1.43:1.17)*(.94+.06*scale),h=base+H
    const R=1.123*scale, radius=(top?2.04:2.22)*scale
    for(let i=0;i<N;i++){
      frieze(i,1.43*scale,base-.072,.173,wood,1.321*scale)
      frieze(i,1.465*scale,base+.058,.045,gold)
      frieze(i,R,base+.094,H-.094,red)
      const windowCount=detail?6:4
      for(let j=0;j<windowCount;j++){
        const w0=(j+.083)/windowCount,w1=(j+.91)/windowCount
        const lit=r()>.11
        const color=lit?(night?rgb(0xffa657,1.04+.37*r()):rgb(0xffb250,1.08+.16*r())):rgb(0x292730)
        const at=(u:number,y:number):Vertex=>[...side(i,u*(w1-w0)+w0,R+.008,base+.29+y*(H-.54)),color,2+u,y]
        b.quad(at(0,0),at(1,0),at(1,1),at(0,1))
      }
      frieze(i,R+.033,base+.19,.077,gold)
      frieze(i,R+.043,h-.263,.073,bronze)
      for(const u of detail?[0,.25,.5,.75]:[0,.5]){
        const a=1.27*scale
        b.line(side(i,u,a,base),side(i,u,a,h),u===0?.065:.042,red,6)
        if(detail){
          b.line(side(i,u,a,base),side(i,u,a,base+.16),.066,bronze,6)
          b.line(side(i,u,a,h-.19),side(i,u,a,h-.106),.067,gold,6)
          b.line(side(i,u,a,h-.17),side(i,u,1.68*scale,h+.027),.057,wood,4,.078)
        }
      }
      if(detail||k===0){
        for(let j=0;j<8;j++){
          const foot=side(i,j/8,1.409*scale,base+.07)
          b.line(foot,side(i,j/8,1.409*scale,base+.36),.016,bronze,4)
        }
        for(const l of [.23,.38])b.line(corner(i,1.414*scale,base+l),corner(i+1,1.414*scale,base+l),.017,gold,5)
      }
      // Flying eaves lift at every corner. The crown converges to the bronze finial.
      const roof=(u:number,v:number,dy=0):XYZ=>{
        const f=abs(2*u-1)
        const R0=top?.051:.64*scale
        const rad=lerp(radius,R0,v)+.134*pow(f,5)*pow(1.-v,3.)
        const rise=(top?1.48:.683)*(.14*v+.86*v**2.72)
        const wing=(.314+.122*scale)*f**3.6*(1.-v)**2.41
        return side(i,u,rad,h+rise+wing+dy)
      }
      const nx=detail?26:12,ny=detail?9:5
      b.grid(nx,ny,(u,v)=>{
        const shade=.79+.26*cos(u*nx*PI)+.13*v
        return [...roof(u,v),mix(rgb(tiles,shade),night?0x56686c:0x415958,.18),u,v]
      })
      b.grid(nx,1,(u,v)=>[...roof(u,0,(v-1)*.101),v?bronze:wood])
      b.grid(nx,2,(u,v)=>[...roof(u,v*.61,-.105),v>.2?wood:red])
      b.tube(nx,4,u=>roof(u,0,.014),.023,gold)
      b.tube(10,5,u=>roof(0,u,.044),u=>.025+.042*(1-u)**2,bronze)
      b.tube(11,4,u=>roof(0,u,.085),.015,gold2)
      const a=roof(0,0)
      const btm=corner(i,radius+.336,a[1]+.248)
      b.line(a,btm,.067,gold,6,.014)
      if(detail){
        for(let j=1;j<16;j++){
          const u=j/16
          b.tube(6,3,v=>roof(u,v,.013),.0115,j%4===0?bronze:mix(tiles,gold,.21))
          b.ellipsoid(...roof(u,0,-.027),.023,.022,.018,gold2,4,3)
        }
        b.tube(nx,4,u=>roof(u,0,-.091),.012,gold2)
        b.line(a,[a[0],a[1]-.26,a[2]],.008,gold)
        b.ellipsoid(a[0],a[1]-.26,a[2],.064,.092,.064,gold2,6,5)
        if(night)eaves.grid(1,1,(u,v)=>[a[0]+u-.5,a[1]-.26+v-.5,a[2]+.063,0xffbb6b])
        b.line([a[0],a[1]-.342,a[2]],[a[0],a[1]-.57,a[2]],.012,red,5,.031)
      }
    }
    base=h+(top?1.43:.29)
  }
  const height=tiers===1?.529:1.45
  b.line([0,base,0],[0,base+height,0],.062,gold2,8,.011)
  for(let j=0;j<7;j++){
    const R=.197-.023*j
    const y=base+height*(.075+j*.113)
    b.line([0,y,0],[0,y+.055,0],R,j%2?gold:bronze,9,R*.62)
  }
  b.ellipsoid(0,base+height,0,.064,.083,.064,gold2)
  const geometry:Building={shell:b.geo(),corners:eaves.p.length?eaves.geo():undefined}
  buildings.set(key,geometry)
  return geometry
}

// Low windows catch first. The lamp under each roof corner follows its own storey.
const lamplight=`
  uniform float lamps;
  float kindle(vec3 p){
    float delay=.38*clamp(p.y/12.,0.,1.)+.23*hash21(floor(p.xy*vec2(1.17,.72)))+.11*min(1.,abs(p.x)*.09);
    return smoothstep(delay,delay+.26,lamps);
  }
`
export function pagoda(s:Stage,parent:T.Object3D,tiers=5,night=false,detail=true) {
  const {shell,corners}=tiered(tiers,night,detail)
  const tower=addMesh(parent,shell,material(s,{shared:lamplight,light:night?.18:.55,frag:`
    float lit=kindle(world);
    if(tex.x>=1.99){
      vec2 cell=fract(vec2(tex.x*2.,tex.y*4.));
      vec2 line=smoothstep(vec2(.0),vec2(.102),min(cell,1.-cell));
      c*=.51+.49*line.x*line.y;
      c*=.96+.04*sin(t*3.+loc.x*1.7+loc.y*12.)+.085*music.y;
      c*=.79+.24*gauss((tex.y-.38)*2.);
      c=mix(vec3(.108,.155,.185),c,lit);
    } else{
      c*=.91+.15*fbm(world.xy*19.);
      c+=vec3(.054,.041,.017)*max(0.,nor.y);
      c=mix(vec3(.071,.114,.143)+.21*c,c,lit);
    }`}))
  if(corners)addMesh(tower,corners,material(s,{shared:lamplight,plus:true,mist:.28,light:0,frag:`
    float r=length(tex-.5);
    alpha=kindle(world)*(.26*gauss(5.8*r)+.37*gauss(14.*r));
  `}),2)
  return tower
}

export function village(s:Stage,parent:T.Object3D,n:number,night=false,seed=689){
  const r=random(seed),b=new Batch()
  const wood=night?0x44272a:0x402d27,tile=night?0x1d2d38:0x203336,wall=night?0x804332:0xe5cfaa
  for(let j=0;j<n;j++){
    const cx=(j-(n-1)/2)*2.74,cz=r()*1.51
    const floors=r()<.66?2:1
    const w=1.29+.28*r(),d=1.06+r()*.36,h=.97+r()*.41
    b.box(cx,.06,cz,w*2.1,.39,d*2.21,0x5b5146)
    for(let f=0;f<floors;f++){
      const base=.19+f*(h+.061),Y=base+h
      b.box(cx,base+h*.5,cz,1.96*w,h,1.97*d,f===0&&r()<.42?wood:wall)
      b.box(cx,base+.05,cz,2*w,.162,2*d,wood)
      for(const side of [-1,1]){
        for(let i=0;i<6;i++){
          const x=cx+((i+.5)/6*2-1)*w*.83
          const fire=r()<.173?rgb(0x41312b):rgb(night?0xffb363:0xffac44,.87+r()*.39)
          b.box(x,base+h*.49,cz+side*d,.256*w,.58*h,.048,fire)
          for(const dy of [.28,.71])b.box(x,base+h*dy,cz+side*(d+.029),.3*w,.034,.024,wood)
          b.box(x,base+h*.5,cz+side*(d+.027),.019,.56*h,.024,wood)
        }
        for(const v of [-.955,-.485,0,.485,.955]){
          b.box(cx+v*w,base+h*.5,cz+side*(d+.062),.064,h,.074,wood)
        }
        b.box(cx+side*w,base+h*.48,cz,.052,.54*h,d,wood)
        b.box(cx+side*(w+.029),base+h*.45,cz,.046,.424*h,d*.82,0xdc9848)
        b.box(cx,base+.14,cz+side*d,w*2,.079,.11,wood)
        const roof=(u:number,v:number):XYZ=>[cx+(2*u-1)*(w+.32),Y+.21*pow(abs(2*u-1),3.)+.65*v**2.,cz+(1-v)*side*(d+.51)]
        b.grid(32,8,(u,v)=>[...roof(u,v),rgb(tile,.94+.27*cos(u*PI*32))])
        b.tube(18,5,u=>roof(u,0),.049,wood)
        b.tube(18,5,u=>roof(u,1),.057,tile)
        for(let i=1;i<16;i++)b.tube(5,3,v=>roof(i/16,v),.012,0x615846)
        for(const dx of [-1,1]){
          b.grid(11,1,(u,v)=>{
            const y=Y+.081+.648*u*u
            return [cx+dx*w*.97,lerp(Y-.07,y,v),cz+(1-u)*side*d,wall]
          })
        }
        for(const u of [0,1])b.tube(7,5,v=>roof(u,v),.047,0x665232)
      }
      b.box(cx,Y-.02,cz,2*w,.086,d*2.08,wood)
    }
  }
  return addMesh(parent,b,material(s,{light:.43,shared:lamplight,frag:`
    c*=.88+.18*fbm(loc.xy*8.);
    c=mix(vec3(.069,.083,.112)+.21*c,c,kindle(world));`}))
}

export function arch(s:Stage,parent:T.Object3D) {
  const g=group(parent),b=new Batch(),r=random(185)
  const w=6.51,H=2.17,stone=0x515b53,red=0x842e1e,wood=0x52251c,gold=0xe1a552
  const z=(x:number)=>.6*sin(.41*x)
  const y=(x:number)=>.415+H*(1.-(x/w)**2)
  const q=(x:number,h:number,f:number):XYZ=>[x,y(x)+h,z(x)+f]
  const arc=(u:number,h:number,side:number):XYZ=>{
    const a=(u-.5)*PI
    return [(4.2+h)*sin(a),(1.987+h)*cos(a)-.084,z((4.2+h)*sin(a))+side*1.021]
  }
  for(const side of [-1,1]){
    b.grid(74,3,(u,v)=>{
      const x=(u*2-1)*w
      const lower=x*x<4.2**2?Math.sqrt(1.-(x/4.2)**2)*1.987-.086:-.21
      return [x,lerp(lower,y(x),v),z(x)+side,stone]
    })
    for(let i=0;i<35;i++){
      const col=mix(stone,0xc4b69b,.22+r()*.36)
      b.grid(2,1,(u,v)=>[...arc((i+u*.97)/35,.295*v,side),col])
    }
    b.tube(66,6,t=>arc(t,0,side),.046,0x312e26)
    b.tube(66,6,t=>arc(t,.29,side),.044,0xb39b73)
    for(const h of [.05,.46,.71]){
      b.tube(67,6,u=>q((2*u-1)*w,h,.932*side),h===.71?.056:.032,h===.46?wood:red)
    }
    for(let j=0;j<=24;j++){
      const X=(j/12-1)*w
      const big=j%3===0
      b.line(q(X,-.13,side*.94),q(X,big?.927:.712,side*.94),big?.077:.041,red,6)
      if(big){
        b.ellipsoid(...q(X,.927,side*.94),.097,.134,.097,gold,8)
        b.line(q(X,.712,side*.94),q(X,.8,side*.94),.084,gold)
        b.line(q(X,.0,side*.94),q(X,.184,side*.94),.089,wood)
      }
    }
    for(let j=0;j<72;j++){
      const X=(j/36-1)*w
      b.line(q(X,.144,side*.94),q(X,.465,side*.94),.018,wood,4)
    }
  }
  b.grid(72,2,(u,v)=>[...arc(u,.009,2*v-1),0x333934])
  for(let j=0;j<62;j++){
    b.grid(1,1,(u,v)=>[...q(((j+u)/31-1)*w,.014,(v*2-1)*1.069),mix(0x644a39,0xa18b65,r()*.61)])
  }
  for(const x of [-6.54,6.54]){
    b.box(x,.04,z(x),1.96,.81,2.81,stone)
    for(const a of [-1,1]){
      const p=z(x)+a*1.13
      b.line([x,.11,p],[x,2.912,p],.073,wood)
      b.line([x-.58,2.84,p],[x+.58,2.84,p],.046,red)
      lantern(s,g,.211).position.set(x-Math.sign(x)*.498,2.54,p)
    }
  }
  addMesh(g,b,material(s,{light:.37,frag:`
    float wet=fbm(world.xy*vec2(9.,15.));
    c*=.87+wet*.29;
    float moss=smoothstep(.45,.7,wet)*gauss(world.y*1.1);
    c=mix(c,vec3(.169,.262,.15),moss);
    if(abs(loc.z)<.79)c*=.68;
    if(c.g>c.r&&loc.y<2.53){
      vec2 block=fract(vec2(loc.x*1.68+.5*floor(loc.y*4.4),loc.y*4.4)+wet*.054);
      vec2 joints=smoothstep(vec2(.0),vec2(.022,.056),min(block,1.-block));
      c*=.83+.17*joints.x*joints.y;
    }`}))
  return g
}
