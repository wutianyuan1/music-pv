import * as T from 'three'
import {Stage,material,glow,U} from './stage'
import {Batch,addMesh,group,texture} from './geometry'
import {cos,sin,PI,TAU,rgb,fade,smooth,bell,type XYZ} from './math'
import {F,glyph} from './lettering'
import {points} from './particles'

export const mansions='角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫'
// Each little asterism is engraved in its own sector. These are pictorial glyphs, not an ephemeris.
const figures=[
 '17 82','15 42 54 88','13 65 84 39 13','18 36 54 82','16 53 86',
 '10 31 23 35 48 69 88 86 75','14 38 77 92',
 '02 23 42 56 88 95 56','13 45 84 66 38 13','13 73 45 68 13',
 '23 88','25 52 78','24 85','16 72',
 '08 15 25 32 51 71 84 88 69 46 26 08','12 57 82','14 53 79',
 '27 16 24 42 64 74 88','14 43 65 62 65 86 68 65 47 14','34 72 66 34',
 '11 79 18 81 11 45 55 65',
 '22 28 88 82 22 52 58 88','43 72 86 39 11 43','11 22 42 63 75 95 78 48',
 '21 34 64 55 86 99 68','11 46 67 84 48 22','23 51 85 63 78 49 26 23 04 19',
 '21 13 48 84 21'
]
function coordinates(x:number,y:number,R:number):XYZ {
  return [x*R,y*R,(x*x+y*y)*.127*R]
}
function constellations(){
  const nodes:number[][]=[]
  const ink=texture(2688,2688,(c,w,h)=>{
    c.translate(w/2,h/2);c.scale(w*.5,h*.5)
    c.strokeStyle='#d3ba8b';c.lineCap='round'
    function arc(r:number,line:number,color:string,a=0,b=TAU){
      c.lineWidth=line;c.strokeStyle=color
      c.beginPath();c.arc(0,0,r,a,b);c.stroke()
    }
    function line(a:number,x:number,b:number,y:number,width:number,color:string){
      c.beginPath();c.moveTo(a,x);c.lineTo(b,y);c.lineWidth=width;c.strokeStyle=color;c.stroke()
    }
    const pale='#d8c49d',ice='#b5c9c5',thin='#b59b73',bright='#f0e1bb'
    for(const r of [.344,.498,.516,.719,.812,.832,.899,.948])
      arc(r,r===.719||r===.899?.00251:.00146,r<.6?ice:pale)
    for(let i=0;i<28;i++){
      const theta=i*TAU/28
      const count=figures[i].split(' ')
      c.save();c.rotate(theta)
      const x=Math.tan(PI/28)
      line(-x*.526,-.526,-x*.81,-.81,.00145,pale)
      arc(.879,.00191,thin,-PI/2-.091,-PI/2+.09)
      c.beginPath();c.arc(0,-.862,.005,0,TAU)
      c.fillStyle=pale;c.fill()
      c.save()
      c.translate(0,-.77);c.scale(.001,.001)
      c.fillStyle=bright
      glyph(c,mansions[i],0,0,78,F.xingkai,0,1,.008)
      c.restore()
      c.beginPath()
      const seen=new Set()
      for(const part of count){
        const px=(Number(part[0])-4.5)*.0121,py=-.62+(Number(part[1])-4.5)*.0139
        c.lineTo(px,py)
        if(!seen.has(part))nodes.push([px*cos(theta)-py*sin(theta),-(py*cos(theta)+px*sin(theta)),i])
        seen.add(part)
      }
      c.strokeStyle=i%2?bright:ice;c.lineWidth=.00324;c.stroke()
      c.restore()
    }
    for(let i=0;i<4;i++){
      const a=i*TAU/4
      arc(.432,.0021,ice,a+.152,a+.917)
      arc(.447,.0027,pale,a+.62,a+1.419)
      arc(.952,.003,pale,a+.113,a+.246)
      line(.458*cos(a),.458*sin(a),.528*cos(a),.528*sin(a),.0042,bright)
    }
    for(let j=0;j<12;j++){
      const a=j*TAU/12,r=j%3===0?.0091:.0042
      c.beginPath();c.arc(.367*cos(a),.367*sin(a),r,0,TAU);c.fill()
    }
  })
  return {ink,nodes}
}

export function chart(s:Stage,g:T.Object3D){
  const root=group(g)
  const ring=group(root)
  const {ink,nodes}=constellations()
  const R=8.14
  const grid=new Batch().grid(58,58,(u,v)=>coordinates(u*2.-1.,v*2.-1.,R))
  const opacity=U(0),sweep=U(0)
  const m=material(s,{light:0,mist:0,plus:true,shared:'uniform sampler2D atlas;uniform float opacity,sweep;',
    uniforms:{atlas:U(ink),opacity,sweep},
    frag:`
      vec2 d=(tex-.5)*2.;
      vec4 art=texture2D(atlas,tex);
      float a=atan(d.x,d.y)/TAU+.5;
      float phi=length(d);
      float turn=fract(a+t*.056);
      float trail=gauss((turn-.5)*22.);
      float k=smoothstep(0.,.05,sweep-.69*phi-.26*abs(cos(a*PI)));
      float pulse=gauss((t-270.81)*1.02);
      c=art.rgb*(.88+.14*trail);
      alpha=art.a*opacity*k*(.58+.16*trail+.116*pulse);
      if(phi>.719&&phi<.818){c*=1.06;alpha*=1.22;}
    `})
  addMesh(ring,grid,m,2)
  const dots=new Batch()
  for(const [x,y,i] of nodes){
    const [X,Y,Z]=coordinates(x,y,R)
    const r=.038+(i%3===1?.016:0)
    dots.grid(1,1,(u,v)=>[X+(u-.5)*r*8.1,Y+(v-.5)*r*8.1,Z+.011,rgb(0xf2e3bc,1.04)])
  }
  addMesh(ring,dots,material(s,{plus:true,light:0,mist:0,shared:'uniform float opacity,sweep;',uniforms:{opacity,sweep},
    frag:`
      vec2 p=tex-.5;
      float turn=fract(atan(loc.x,loc.y)/TAU+.058*t);
      float k=smoothstep(.44,.49,sweep-.26*abs(cos((atan(loc.x,loc.y)/TAU+.5)*PI)));
      alpha=opacity*k*(.67+.26*gauss((turn-.5)*32.))*(.98*gauss(length(p)*10.)+.145*gauss(length(p)*3.6));
    `}),3)
  const dipper=group(root,.0,.25,.5)
  const dip:XYZ[]=[[-3.14,.828,0],[-2.14,1.096,0],[-1.16,.739,.016],[-.081,.36,.052],[.36,-.962,0],[2.095,-.83,0],[2.39,.76,0]]
  const line=new Batch()
  for(const [a,b] of [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]){
    const [x,y,z]=dip[a],[X,Y,Z]=dip[b]
    const w=.047/Math.hypot(X-x,Y-y)
    line.silk(1,u=>[x+(X-x)*u,y+(Y-y)*u,z+(Z-z)*u],()=>[(y-Y)*w,(X-x)*w,0],0xd4d6c4)
  }
  addMesh(dipper,line,material(s,{light:0,mist:0,plus:true,uniforms:{opacity},shared:'uniform float opacity;',
    frag:'alpha=.62*opacity*gauss((tex.x-.5)*4.28)*smoothstep(.0,.76,t-258.99-loc.x*.19);'}),4)
  const jewels=dip.map(([x,y,z])=>{
    const node=group(dipper,x,y,z)
    const gold=rgb(0xf3e5ba,1.06)
    const b=new Batch().ellipsoid(0,0,0,.071,.071,.071,gold,12,8)
    for(let j=0;j<4;j++){
      const a=j*TAU/4+.036
      b.tri([cos(a+PI/2)*.023,sin(a+PI/2)*.023,0,gold],
        [cos(a-PI/2)*.023,sin(a-PI/2)*.023,0,gold],[cos(a)*.231,sin(a)*.231,0,gold])
    }
    addMesh(node,b,material(s,{light:0,mist:0}))
    glow(s,node,0xd2c99c,1.02,.29)
    glow(s,node,0xf3c57d,2.11,.093)
    return node
  })
  points(s,ring,3910,{shared:'uniform float sweep,opacity;',uniforms:{sweep,opacity},vertex:`
    float radius=7.48+seed.z*.76;
    float theta=seed.x*TAU+flow*.121;
    p=vec3(radius*cos(theta),radius*sin(theta),.96);
    p+=curl(p*.48+t*.34)*seed.y*.46;
    size=1.19+pow(seed.w,7.)*5.1;
    c=vec3(.91,.79,.557);
    a=.34*seed.z*opacity*sweep;`})
  s.tick(t=>{
    const k=smooth(272.38,278.64,t)
    root.visible=t>258.78&&t<292
    if(!root.visible)return
    root.position.set(-.23,6.95-.21*k,-17.46)
    root.scale.setScalar(.74+.247*smooth(259.11,267.1,t)+k*.31)
    ring.rotation.z=.054*(t-268)
    ring.rotation.y=.23*sin(.26*t)
    ring.rotation.x=-.19+.06*cos(.42*t)
    dipper.rotation.z=-.162+.076*sin(.59*t)
    dipper.position.y=.23+3.96*k
    sweep.value=1.22*smooth(259.45,265.1,t)
    opacity.value=fade(t,258.88,259.64,286.88,291.)*(1.-.39*k)
    for(const [i,node] of jewels.entries()){
      const delay=258.83+i*.132
      const size=smooth(delay,delay+.28,t)*(1.+.36*bell(t-delay-.31,.28)+.082*sin(t*2.7+i))
      node.scale.setScalar(Math.max(.001,size*opacity.value))
    }
  })
  return root
}
