import * as T from 'three'
import {Stage,material} from '../stage'
import {environment} from '../background'
import {Batch,addMesh,group} from '../geometry'
import {type XYZ,keys,smooth,TAU,sin,cos,lerp,random,mix} from '../math'
import {lantern} from '../actors'
import {mountains,mist} from '../nature'
import {lotuses} from '../flora'
import {pagoda} from '../architecture'
import {dust,points} from '../particles'

function moonGate(s:Stage,parent:T.Object3D){
  const b=new Batch(),wood=0x122928,bronze=0xa48151,shade=0x102629
  const R=4.43,cy=3.51
  const ring=(r:number,u:number,z:number):XYZ=>[cos(TAU*u)*r,cy+sin(TAU*u)*r,z]
  for(const sign of [-1,1]){
    for(let j=0;j<7;j++){
      const x=sign*(4.57+j*.77)
      b.box(x,4.58,.04,.079,10.6,.24,wood)
      b.box(x-.029*sign,4.58,.173,.024,10.6,.026,bronze)
      for(let l=0;l<7;l++){
        const y=l*1.52
        const point=(m:number,n:number):XYZ=>[x+sign*m*.77,y+n*1.52,.0]
        for(const d of [-1,1]){
          b.line(point(.5,.5*d+.5),point(0,.5+.296*d),.029,wood,4)
          b.line(point(.5,.5*d+.5),point(1,.5+.296*d),.029,wood,4)
          b.line(point(0,.5+.085*d),point(1,.5+.085*d),.037,wood,4)
          b.line(point(.5+.18*d,.417),point(.5+.18*d,.582),.036,wood,4)
        }
      }
    }
    for(let i=0;i<3;i++){
      const x=4.58+i*1.536
      b.line([x*sign,0,0],[x*sign,9.31,0],.141,wood,12)
      b.line([x*sign,0,0],[x*sign,.62,0],.214,shade,12)
      for(const y of [.61,1.03,6.39,7.41]){
        b.line([x*sign,y,0],[x*sign,y+.052,0],.164,bronze,12)
      }
    }
    b.box(7.44*sign,.34,0,6.79,.54,.96,shade)
    b.box(7.44*sign,.68,0,6.86,.11,1.03,bronze)
  }
  for(let j=0;j<2;j++)b.grid(180,1,(u,v)=>[...ring(R+v*.22,u,j*.31),wood])
  for(const [w,z,size,color] of [[0,.146,.172,wood],[-.14,.19,.019,bronze],[.161,.23,.081,wood],[.266,.21,.024,bronze],[-.061,.325,.011,0xcdaa74],[.045,.33,.015,bronze]]){
    b.tube(220,8,u=>ring(R+w,u,z),size,color)
  }
  // Repeating fretwork in the spandrels of the moon opening.
  for(let i=0;i<128;i++){
    const a=i/128
    b.tube(3,4,t=>ring(R+.029,a+t*.006,.313),.012,bronze)
    if(i%4===0){
      b.line(ring(R+.055,a,.326),ring(R+.174,a,.326),.015,bronze)
      b.ellipsoid(...ring(R+.097,a,.339),.037,.038,.016,0xc09756,6,4)
    }
  }
  for(const side of [-1,1]){
    const x=5.74*side
    b.line([x,8.,.49],[x,4.76,.49],.012,bronze)
    lantern(s,parent,.237,.68).position.set(x,4.514,.49)
    for(let i=0;i<3;i++){
      b.box(side*(8.26+i*.24),.058-i*.089,1.37+i*.39,7.47,.22,.412,shade)
    }
  }
  addMesh(parent,b,material(s,{light:.21,mist:0,frag:`
    float silver=smoothstep(.04,.89,nor.y*.63-nor.x*.44);
    float lamp=gauss(length(vec2(abs(loc.x)-5.74,loc.y-4.51))*.68);
    c*=.58+.23*lamp+.19*fbm(world.xy*19.);
    c+=vec3(.079,.111,.106)*silver+.11*vec3(1.,.62,.25)*lamp;
  `}))
  const glass=new Batch()
  for(const side of [-1,1]){
    glass.grid(1,1,(u,v)=>[side*(4.61+u*14.),v*14,-.24,0x0b2625])
  }
  addMesh(parent,glass,material(s,{alpha:true,mist:0,light:0,frag:`
    c+=vec3(.19,.097,.039)*gauss(length(vec2(abs(world.x)-5.74,world.y-4.514))*.73);
    c*=.64+.56*fbm(loc.xy*.72);
    alpha=.84;
  `}),1)
}

function bamboo(s:Stage,g:T.Object3D){
  const b=new Batch(),r=random(839)
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const x=side*(4.68+r()*1.97),height=8.3+r()*3.8,z=-1.33+r()*2.93
      const bend=side*(.22+1.45*r())
      const stalk=(u:number):XYZ=>[x-bend*u*u,u*height,z-.24*u]
      const colour=mix(0x0d292a,0x1f4240,r())
      for(let j=0;j<11;j++){
        const a=stalk(j/11),p=stalk((j+1)/11)
        const w=.047-.0024*j
        b.line(a,p,w,colour,6,w-.005)
        b.line(p,[p[0],p[1]+.034,p[2]],w+.009,0x345049,6)
        if(j<2||r()>.64)continue
        const dir=r()<.62?-side:side
        const span=(.38+1.41*r())*(j<6?.64:1.)
        const twig=(k:number):XYZ=>[p[0]+dir*span*k,p[1]+.73*k-.36*k*k,p[2]+.25*k]
        b.tube(8,4,twig,k=>.019*(1.-k)+.002,colour)
        for(let l=0;l<13;l++){
          const [cx,cy,cz]=twig(.22+.78*r())
          const dx=dir*(.24+.48*r()),dy=(l%3?.08:-.39)-.57*r(),w=.039+.045*r()
          const leaf=mix(0x112d2b,0x51715e,r()*.63)
          b.grid(1,8,(v,u)=>{
            const silk=Math.pow(sin(u*Math.PI),.82)*(2*v-1)*w
            return [cx+dx*u-silk*dy,cy+dy*u+.093*sin(Math.PI*u)+silk*dx,cz+.07*u,leaf]
          })
        }
      }
    }
  }
  addMesh(g,b,material(s,{light:0,mist:.19,vert:`
    p.x+=smoothstep(.4,8.,p.y)*(.127*sin(.91*t+loc.z)+.061*sin(.44*t+loc.y));
    p.y+=.034*sin(.97*t+.7*loc.x+.64*loc.y);
  `,frag:'c*=.74+.39*fbm(loc.xy*13.);'}))
}

function fireflies(s:Stage,g:T.Object3D){
  const dusting=dust(s,g,590,0xe2be78,[18,8,16],.32)
  dusting.material.uniforms.intensity.value=.26
  // A few drifting motes cross the surface. Normal blending keeps their
  // meeting just as quiet as the ends of the two trails.
  points(s,g,412,{ink:true,order:7,seed:251,vertex:`
    float side=seed.x<.5?-1.:1.;
    float age=fract(seed.y+flow*(.093+.032*seed.z));
    float join=smoothstep(242.36,252.5,t-2.85*(age-.5));
    float sway=t*.48-1.73*age;
    float reach=2.41-2.68*join;
    float x=side*(reach+.29*cos(sway)*(1.-join)+1.21*(age-.5));
    float y=1.46+.398*sin(sway+.48*side*(1.-join))+.26*cos(1.56*sway+side*(age-.5))+.29*join;
    p=vec3(x+.21*sin(sway*.64),y,.48+side*.36*cos(.61*sway));
    p+=curl(1.49*p+seed.xyz*6.1+flow*.23)*(.031+age*age*(.16+.39*seed.w));
    c=mix(vec3(.979,.797,.454),vec3(.829,.903,.871),step(.0,side));
    size=1.38+2.59*seed.w+3.46*pow(seed.z,11.);
    a=(.23+.63*seed.w)*sin(PI*age)*(.72+.27*cos(21.*seed.z+1.89*t))*(1.-smoothstep(251.2,254.8,t));
  `,frag:'alpha*=gauss(length(coord)*3.63);'})
}

export function garden(){
  const s=environment(new Stage('灵犀暗投'))
  s.colors(0x102937,0x304f59,0x89a29a,0x738b8d,0x102c32,0x516d6d,.032)
  const u=s.u
  u.sunColor.value.set(.89,.913,.863)
  u.moon.value=1
  u.paper.value=.52
  u.bloom.value=.093
  u.edgeDark.value=.224
  u.haze.value=.48
  u.stars.value=.23
  u.surf.value.set(.215,.789,.036,.31)
  const g=group(s.scene),frame=group(g,0,0,-2.16)
  moonGate(s,frame)
  const hills=group(g)
  mountains(s,hills,[[-13,-23,21,13.82,65,14],[9,-26,16,9.4,86,11],[-3,-34,25,8.1,46,7]],{night:.96})
  const tower=pagoda(s,hills,5,true,false)
  tower.scale.setScalar(.626);tower.position.set(4.24,.11,-18.3)
  u.lamps.value=.33
  mist(s,g,-11.52,1.63,42,4.76,0x92a7a6,.51)
  mist(s,g,-4.63,.31,37,2.66,0x7f9994,.62)
  mist(s,g,1.48,.31,29,2.02,0x95a990,.27)
  bamboo(s,g)
  lotuses(s,g,[[-3.3,.24,2.48,.64],[-2.35,.195,3.4,.31],[-4.83,.52,3.6,.57],
    [3.51,.28,2.39,.41],[4.6,.293,3.35,.71],[1.89,.13,4.3,.31],[-5.49,.41,1.26,.53]])
  fireflies(s,g)
  s.tick(t=>{
    const travel=smooth(228.12,253.91,t),join=smooth(242.14,252.46,t)
    const x=lerp(-2.94,1.184,travel),z=lerp(16.7,10.69,travel)
    s.view(x,keys(t,228,3.63,240,2.26,246,1.88,254,2.69),z,0,3.13-.74*join,-1.6,38)
    // Compensate most of the pan to keep the lone moon inside the circular opening.
    u.sun.value.set(-.088-.024*travel-1.46*Math.atan2(x,z+1.6),.198+.092*smooth(228.,244.,t),.057,.96*(1.-smooth(252.5,254.6,t)))
    const age=t-250.51
    u.ring.value.set(.21,.32,age*1.26,.21*smooth(0,.38,age)*(1.-smooth(1.57,3.46,age)))
  })
  return s
}
