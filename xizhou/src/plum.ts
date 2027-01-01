import * as T from 'three'
import {Stage,material,U} from './stage'
import {Batch,group,addMesh} from './geometry'
import {type Color,type XYZ,random,sin,cos,PI,TAU,mix,lerp} from './math'

// Tapered, angular branch strokes. The second UV records botanical depth for a travelling ink reveal.
export function plum(s:Stage,parent:T.Object3D,seed:number,colors:[Color,Color,Color],brush=false){
  const g=group(parent),r=random(seed),b=new Batch(),p=new Batch()
  const [ink,petal,tip]=colors
  function rosette(x:number,y:number,z:number,size:number){
    const A=r()*TAU
    for(let i=0;i<5;i++){
      const a=i*TAU/5+A
      const u=cos(a)*size,v=sin(a)*size
      const tint=mix(petal,tip,r()**2)
      p.grid(2,3,(a,b)=>{
        const w=(a-.5)*Math.max(0,sin(b*PI))**.61
        return [x+u*b-w*v,y+v*b+w*u,z+b*size*.41+Math.abs(w)*size*.28,mix(petal,tint,b)]
      })
    }
    p.tri([x-size*.171,y,z+.003,tip],[x,y+size*.22,z+.008,tip],[x+size*.17,y,z+.004,tip])
  }
  function twig(o:XYZ,a:number,len:number,w:number,h:number,lateral:number){
    let [x,y,z]=o, angle=a
    const n=h>3?8:5,sign=r()>.5?1:-1
    for(let j=0;j<n;j++){
      const v=j/n
      angle+=.76*(r()-.5)
      if(h<4)angle+=.057*(PI/2-angle)
      const u=x+cos(angle)*len/n,d=y+sin(angle)*len/n,f=z+(lateral+.11*(r()-.5))*len/n
      const q=w*(1.-v*.53)
      const level=1.-h/6+v/6
      b.grid(6,1,(t,k)=>{
        const m=cos(TAU*t)*q*(1.-.12*k)
        const depth=sin(TAU*t)*q
        const c=mix(ink,0x8e6143,.13+.11*r()+.13*m/w)
        return [lerp(x,u,k)+sin(angle)*m,lerp(y,d,k)-cos(angle)*m,lerp(z,f,k)+depth,c,t,level+.026*k]
      })
      if(h>0&&(j===n-1||j===n-3||j===1&&h>=3)){
        const side=j===n-1?-.28*sign:j===1?-1*sign:sign
        const k=(j===n-1?.769:.55)+r()*.12
        twig([u,d,f],angle+side*(.57+.56*r()),len*k,q*(j===n-1?1.12:.59),h-1,lateral*.53+(r()-.5)*.57)
      }
      if(h<2&&r()>.26){
        const size=.031+.071*r()**2
        rosette(u,d,f,size)
        if(r()>.53)rosette(u+(r()-.5)*.21,d+(r()-.5)*.22,f+.05,size*.71)
      }
      x=u;y=d;z=f
    }
  }
  twig([0,0,0],1.16,2.09,.221,5,.083)
  twig([.39,.1,-.02],1.59,1.53,.146,4,-.16)
  const progress=U(1),ice=U(0),alpha=U(1)
  const uniforms={progress,ice,strength:alpha},shared='uniform float progress,ice,strength;'
  const mat=material(s,{shared,uniforms,light:.29,alpha:brush,write:!brush,vert:`
    p.x+=.04*sin(p.y*3.+t*1.6)*tex.y;
  `,frag:`
    float heightMask=1.-smoothstep(progress-.09,progress+.04,tex.y);
    float ink=fbm(loc.xy*vec2(49.,9.));
    c*=.56+.67*ink;
    c=mix(c,vec3(.70,.83,.94),ice*smoothstep(.22,.92,nor.y+ink*.34));
    alpha=heightMask*strength*sat(ink+.51);
    if(alpha<.01)discard;
  `})
  addMesh(g,b,mat,2)
  addMesh(g,p,material(s,{shared,uniforms,light:.16,alpha:brush,write:!brush,
    vert:'p.x+=.04*sin(p.y*3.+t*1.6);',
    frag:`alpha=strength*smoothstep(.67,1.,progress);if(alpha<.01)discard;
    c=mix(c,vec3(.86,.94,1.1),ice);
    c+=vec3(.32,.17,.1)*tex.y*tex.y;`}),3)
  return {g,progress,ice,alpha}
}

export function bank(s:Stage,parent:T.Object3D,side:number,seed:number,base:Color){
  const b=new Batch(),r=random(seed)
  for(let i=0;i<57;i++){
    const x=r()**2*8,z=r()*3.1-1.47
    const R=.19+.64*r()
    const h=.14+.44*r()+x*.16
    const c=mix(base,0x445061,r()*.46)
    b.ellipsoid(x*side,h*.1,z,R,h,R*.7,c,7,4)
  }
  b.ellipsoid(.63*side,.118,0,1.56,.366,1.06,base,12,6)
  const ice=U(0)
  const mesh=addMesh(parent,b,material(s,{light:.78,shared:'uniform float ice;',uniforms:{ice},
    frag:`
      float vein=fbm(world.xy*vec2(5.,22.));
      float fleck=n(world.xz*113.);
      c*=.68+.47*vein+.23*fleck;
      c=mix(c,vec3(.79,.86,.94),ice*smoothstep(.41,1.,nor.y+.44*(vein-.45)));
      c+=vec3(.38,.25,.11)*smoothstep(.38,.88,nor.y)*pow(vein+.31,4.);
    `}))
  return {mesh,ice}
}
