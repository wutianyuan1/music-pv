import * as T from 'three'
import {Stage,U,material,glow} from './stage'
import {Batch,addMesh,group} from './geometry'
import {type XYZ,type Color,TAU,PI,sin,cos,smooth,pow,mix,rgb,random} from './math'

export function lotuses(s:Stage,parent:T.Object3D,coords:number[][],cosmic=false,seed=129){
  const leaves=new Batch(),petals=new Batch(),hearts=new Batch()
  const opacity=U(1),halos:T.IUniform<number>[]=[]
  const r=random(seed)
  const count=cosmic?4:3
  for(const [x,y,z,size,tilt=0] of coords){
    const hue=r(),gold=cosmic?rgb(0xeabd76):rgb(0xffbc32,1.02)
    const pitch=cos(tilt),roll=sin(tilt)
    function place(a:number,b:number,d:number):XYZ{
      return [x+size*a,y+size*(b*pitch-d*roll),z+size*(b*roll+d*pitch)]
    }
    for(let i=0;i<count;i++){
      const n=9-i
      for(let j=0;j<n;j++){
        const theta=(j/n+i*.061+j*.001*r())*TAU
        const h=.28+.23*i+.098*r(),w=.95-i*.22+r()*.13
        const c=cos(theta),k=sin(theta)
        petals.grid(cosmic?9:6,cosmic?13:8,(u,v)=>{
          const breadth=(.32-i*.045)*pow(Math.max(.0,sin(PI*v)),.65)*(.9+.23*v)
          const d=(2*u-1)*breadth
          const R=.086+v*w+sin(v*PI)*.061
          const a=h*v**1.33+.29*v*(1.-v)+d*d*1.58
          const root=cosmic?mix(0x8d5153,0x406563,hue):mix(0xdb625f,0xf59c8c,hue)
          const tip=cosmic?mix(0xf1c5b2,0xc2dad1,hue):rgb(0xfff6db,1.04)
          const t=smooth(.0,.73,v)*(.88-.12*cos(i))
          return [...place(R*c-d*k,a,R*k+d*c),mix(root,tip,t)]
        })
      }
    }
    hearts.ellipsoid(x,y+.161*size,z,.179*size,.19*size,.179*size,gold,10,7)
    for(let i=0;i<21;i++){
      const a=i*TAU/21,b=.149+r()*.1
      const A=place(cos(a)*.109,.071,sin(a)*.109),B=place(cos(a)*b,.29+r()*.11,sin(a)*b)
      hearts.line(A,B,.008*size,gold,4)
      hearts.ellipsoid(...B,.021*size,.03*size,.021*size,gold,4,3)
    }
    if(cosmic){
      const halo=glow(s,parent,hue>.5?0x89b4ac:0xd58d75,size*3.4,.089,4)
      halo.position.set(x,y+.16*size,z)
      halos.push(halo.material.uniforms.intensity)
    }else{
      const jade=mix(0x28554b,0x719766,hue)
      leaves.line([x-.06,-.05,z],[x,y+.09,z],.011*size,jade,5)
      for(let i=0;i<4;i++) {
        const a=r()*TAU,b=.61+r()*1.48,cx=x+cos(a)*size*b,cz=z+sin(a)*size*b
        const R=size*(.7+r()*.93),rot=r()*6.3,d=r()*.19
        leaves.grid(44,6,(u,v)=>{
          const j=u*6.04+rot
          const radius=R*(.93+.063*sin(j*6)+sin(9*j)*.038)*v
          return [cx+cos(j)*radius,.03+d*.41+R*(.064*v*v+.04*cos(8*j)*v**3+.148*cos(j*2.26)*v),cz+sin(j)*radius,
            mix(jade,0x163d3f,r()*.25+.36*sin(j*2))]
        })
      }
    }
  }
  const shared='uniform float moon,celestial,opacity;'
  const uniforms={celestial:U(Number(cosmic)),opacity}
  const moving=`
    p.y+=.025*sin(flow*2.+p.z*2.1+p.x)*(.5+music.y);
    p.x+=.043*sin(t*1.34+p.z*.69)*smoothstep(.0,1.,p.y);
  `
  addMesh(parent,petals,material(s,{shared,uniforms,light:.28,alpha:cosmic,write:true,
    vert:moving+`p.y+=.025*tex.y*sin(p.x*4.+2.*t);`,
    frag:`
      vec2 uv=clamp(tex,0.,1.);
      float veins=pow(abs(sin(uv.x*34.+uv.y)),18.);
      float edge=pow(abs(uv.x-.5)*2.,7.)+pow(uv.y,9.);
      c*=.88+.27*uv.y+.059*veins;
      c+=vec3(1.,.68,.48)*edge*(.11+.017*celestial);
      c+=celestial*vec3(.038,.031,.019)*gauss((uv.y-.6)*1.85);
      c+=celestial*vec3(.078,.062,.051)*veins;
      c=mix(c,vec3(.95,.21,.32),pow(uv.y,6.)*.54*(1.-celestial));
      c=mix(c,c*vec3(.58,.64,.68)+vec3(.017,.051,.057),moon);
      alpha=opacity*(1.-celestial*(.36-.15*uv.y-.1*edge));
    `}),3)
  addMesh(parent,hearts,material(s,{shared,uniforms,light:.13,alpha:cosmic,write:true,
    vert:moving,frag:'c*=1.-.49*moon;alpha=opacity;'}))
  if(!cosmic)addMesh(parent,leaves,material(s,{shared,uniforms,light:.52,vert:moving,
    frag:`
      float vein=pow(abs(cos(PI*tex.x*17.)),17.)*tex.y;
      c+=vec3(.41,.32,.126)*(.46*vein+.56*smoothstep(.92,1.,tex.y));
      c*=(.86+.38*fbm(world.xz*21.))*mix(vec3(1.),vec3(.36,.52,.61),moon);
    `}))
  return (value:number)=>{
    opacity.value=value
    for(const halo of halos)halo.value=.089*value
  }
}

export function willow(s:Stage,parent:T.Object3D,num:number,base:Color=0x365344,tip:Color=0x9eab53,seed=964){
  const r=random(seed),b=new Batch()
  const g=group(parent)
  for(let i=0;i<num;i++){
    const x=(r()-.5)*6,y=r()*.94,z=(r()-.5)*1.7,l=1.4+r()*3.73,curve=r()*.7-.1,a=r()*TAU
    const pos=(u:number):XYZ=>[x+curve*u+.16*sin(a+u*5.34)*u,y-l*u,z+.15*sin(u*6.+a)]
    const c=mix(base,tip,r()*.69)
    b.tube(20,4,pos,u=>.011*(1-u)+.0022,c)
    const N=Math.round(l*6)
    for(let j=1;j<N;j++){
      const v=j/N
      const [cx,cy,cz]=pos(v)
      const dir=((j%2)*2-1),w=.058+.096*r(),len=.265+.243*r(),d=(r()-.5)*.16
      const color=mix(c,tip,r()*.72)
      b.grid(1,6,(v,u)=>[cx+w*dir*sin(u*2.23)+(v-.5)*.048*sin(u*PI),
        cy-u*len,cz+d*u+.018*v*sin(u*PI),mix(color,c,u)])
    }
  }
  addMesh(g,b,material(s,{light:.24,vert:`
    float d=max(0.,-loc.y);
    p.x+=d*(.132+.07*sin(t*1.58+loc.z*2.+loc.y));
    p.y+=.039*sin(t*1.86+loc.z*6.)*d*.22;
    p.z+=.04*d*cos(t*1.26+loc.x*3.);
  `,frag:`c+=vec3(.143,.103,.024)*tex.x;`}))
  return g
}
