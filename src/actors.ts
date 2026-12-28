import * as T from 'three'
import {Stage,U,material,glow} from './stage'
import {Batch,addMesh,group} from './geometry'
import {type XYZ,type Color,TAU,PI,sin,cos,smooth,pow,abs,keys,lerp,clamp,mix,rgb} from './math'

export type Costume={female?:boolean;parasol?:boolean;shade?:number;wind?:number;ink?:boolean}
export function figure(s:Stage,parent:T.Object3D,opt:Costume={}) {
  const female=!!opt.female,g=group(parent)
  const dark=opt.shade??.15,wind=opt.wind??1
  const shade=(c:Color)=>opt.ink?mix(0x182524,0x10191b,dark):mix(c,0x14242e,dark)
  const fabric=shade(female?0xfff8ea:0x3b5057)
  const lining=shade(female?0xd89193:0x273c47)
  const edge=shade(female?0xa44c46:0x857658)
  const gold=opt.ink?0x433f32:mix(0xc9a26f,0x72624c,dark*.65)
  const black=opt.ink?0x101c1b:0x1c252b
  const staticPart=new Batch(),silk=new Batch(),streamers=new Batch()
  const hip=female?1.23:1.12
  // One continuous wash from the shoulder to the hem. The irregular dye line
  // follows the grain of the cloth, independently of the camera or light.
  silk.grid(54,48,(u,v)=>{
    const a=u*TAU,y=1.82*v,d=clamp(1-y/hip)
    const w=keys(y,0,female?.374:.328,.42,female?.259:.248,hip-.13,.143,hip,.132,1.61,.232,1.69,.211,1.82,.072)
    const radius=w+d*(.011*sin(6*a+1.1*d)+.006*sin(11*a+d))
    const x=.033*sin(v*3.9)+cos(a)*radius-.151*d*d
    const z=-sin(a)*radius*(.65+.064*d)+.08*d
    const dye=smooth(.005,.54,v+.04*sin(3*a+1.9*v)+.022*sin(6*a+2.1*d))
    const c=mix(lining,fabric,dye)
    return [x,y+.026*d*d*sin(3*a)+.052*Math.max(0,-x)*d,z,c,2+u,v]
  })
  // Curled, open sleeves. The long hem trails behind the hand.
  for(const side of [-1,1]){
    const raise=!!opt.parasol&&side===1
    const path=(u:number):XYZ=>[
      .19*side+side*(.174*sin(1.66*u)-.071*u*u),
      1.658-.446*u+(raise?.206:0)*u*u,
      -.06-.296*u+.115*sin(3.7*u)]
    silk.grid(28,24,(u,v)=>{
      const [x,y,z]=path(v),a=TAU*u
      const wide=.091+.074*v+v**2*.024+.005*sin(5*a+5*v)
      const drape=(.13+v**1.66*(female?.79:.54))*(1.-sin(a))*.5
      const tail=v*v*drape
      const c=mix(fabric,lining,.11+.26*v+.53*smooth(.87,1,v))
      return [x+side*wide*cos(a)-tail*.32,y+.085*sin(a)-drape,z+.178*drape+.039*sin(a*3),c]
    })
    const wrist=path(1)
    staticPart.ellipsoid(wrist[0],wrist[1]+.016,wrist[2]-.062,.049,.059,.072,shade(0xd09867),8)
  }
  // Sash, neck and the overlapping collar.
  staticPart.line([.018,hip-.048,0],[.016,hip+.048,0],.162,edge,24,.158)
  staticPart.line([.018,hip+.037,0],[.016,hip+.044,0],.164,gold,24)
  staticPart.ellipsoid(.022,hip,.15,.042,.032,.032,gold,12)
  for(const d of [-1,1]){
    staticPart.tube(14,5,u=>[d*(.09+.107*u)-.006,1.79-.156*u+.007*sin(u*PI),.062+.074*sin(u*2.22)],.017,edge)
    staticPart.tube(13,5,u=>[d*(.083+.107*u)-.006,1.8-.156*u,.065+.074*sin(u*2.22)],.004,gold)
  }
  staticPart.line([0,1.7,0],[-.013,1.96,-.037],.082,shade(0xe3b484),12,.065)
  // Back view only. A dark hair mass, a knotted chignon and a gilded pin.
  staticPart.ellipsoid(-.018,1.982,-.024,.142,.187,.146,black,24,16)
  staticPart.ellipsoid(-.015,2.137,.028,.129,.111,.12,black,22,12)
  staticPart.ellipsoid(.012,2.215,.063,.085,.077,.089,black,17,10)
  if(female){
    staticPart.ellipsoid(.075,2.131,.052,.094,.091,.103,black,15)
    staticPart.line([-.262,2.097,.06],[.226,2.196,.079],.009,gold,7,.013)
    staticPart.ellipsoid(.199,2.198,.078,.035,.039,.038,gold,8)
    for(let i=0;i<6;i++){
      const a=TAU*i/6
      staticPart.ellipsoid(.142+cos(a)*.041,2.143+sin(a)*.041,.109,.027,.025,.022,shade(0xdf4432))
    }
    for(let i=0;i<3;i++){
      const x=.157+i*.023,l=.11+.064*i
      staticPart.line([x,2.159,.091],[x,2.159-l,.09],.004,gold)
      staticPart.ellipsoid(x,2.159-l,.09,.015,.021,.013,gold,7)
    }
  }else{
    staticPart.line([-.015,2.136,.06],[-.015,2.198,.061],.107,edge,12,.085)
    staticPart.line([-.21,2.16,.06],[.2,2.177,.079],.009,gold)
  }
  for(let i=0;i<7;i++){
    const o=(i-3)/3
    streamers.tube(27,7,u=>[
      -.018+o*(.058+.045*sin(u*3.))-.041*sin(u*4.7)-.24*u*u,
      2.112-u*(female?1.25-.32*o*o:.81-.21*o*o),
      .093+.121*sin(u*2.6)+.08*u+.04*cos(o*4)
    ],u=>(.049+.012*sin(u*7))*(1-u**3)+.001,mix(black,0x343438,.32+.13*o))
  }
  for(let i=0;i<4;i++){
    const top=i<2
    const l=(top?.83:1.28)+i*.09
    streamers.silk(42,u=>[
      (i%2?.115:-.033)-u*l*.88+.18*sin(u*5+i)*u,
      (top?2.16:hip)-.19*sin(u*4.1+i*.67)*u-u*(top?.74:.79),
      .156+u*.23+.11*sin(u*5.6+i)*u
    ],u=>[0,cos(6*u+i)*(.02+.021*u),sin(6*u+i)*.05],
    (u,v)=>mix(edge,gold,.16*v+.13*sin(PI*u)),4)
  }
  const shared='uniform float wind,ink;'
  const uniforms={wind:U(wind),ink:U(Number(!!opt.ink))}
  const frag=`
    float stain=fbm(loc.xy*vec2(9.,4.3)+loc.z*.56);
    float fibre=fbm(loc.xy*vec2(164.,29.)+stain*2.1);
    float soft=1.-smoothstep(.0,.29,abs(dot(normalize(cameraPosition-world),nor)));
    c*=.918+.12*stain+.046*fibre;
    c=mix(c,fog.rgb,(.024+.092*soft+.037*gauss(loc.y*5.))*(1.-ink*.88));
  `
  const cloth=frag+`
    bool train=tex.x>1.5;
    float v=train?tex.y:1.-tex.y;
    float path=v-(train?.012:.016)-.003*(stain-.5);
    float width=max(.001,fwidth(v));
    float thread=gauss(path/max(width*.58,.0021))*min(1.,.005/width);
    float weft=tex.x*TAU+.27*v+.089*(stain-.5);
    float fold=gauss((fract(weft*.79)-.5)*9.)*(1.-smoothstep(.02,.59,v));
    float pleat=gauss((fract(weft*.53+.071*sin(7.*v))-.5)*24.)*(1.-smoothstep(.11,.66,v));
    c=mix(c,c*vec3(.53,.48,.45),(.74*thread+.16*fold+.25*pleat)*(.59+.41*fibre));
    c+=vec3(.075,.068,.052)*(pleat+.38*thread)*(1.-ink)*(1.-smoothstep(.23,.54,c.r));
  `
  addMesh(g,staticPart,material(s,{shared,uniforms,frag,light:0}))
  addMesh(g,silk,material(s,{shared,uniforms,frag:cloth,light:0,vert:`
    float w=wind*pow(max(0.,1.-p.y/1.62),1.7);
    p.x-=w*(.76-.23*smoothstep(-.21,.12,p.x))*(.21+.116*sin(t*1.94+p.z*8.+p.y*6.));
    p.z+=w*(.136*sin(t*1.54+p.y*5.+p.x*7.));
    p.y+=w*(.049+.032*sin(6.*p.x+t*3.2));`}))
  addMesh(g,streamers,material(s,{shared,uniforms,frag,light:0,vert:`
    float w=wind*tex.y*tex.y;
    p.x-=w*(.11+.156*sin(t*1.91+p.y*6.));
    p.z+=w*(.139*sin(t*2.22+p.y*5.+p.x*3.));
    p.y+=w*(.122+.091*sin(5.*p.x+t*2.46));`}))
  if(opt.parasol){
    const o=parasol(s,g,!!opt.ink)
    s.tick(t=>{o.rotation.z=-.18+.06*sin(t*.82);o.rotation.y=.1+.08*sin(t*.54)})
  }
  return g
}

function parasol(s:Stage,g:T.Object3D,ink:boolean){
  const base=group(g,.34,1.669,-.409)
  base.rotation.order='ZXY';base.rotation.x=.332
  const frame=new Batch(),shell=new Batch(),gold=ink?0x40372c:0xc6945c
  const R=1.077,ribs=36
  const shape=(u:number,v:number):XYZ=>{
    const a=u*TAU
    const r=v*R
    return [r*cos(a),1.423-.379*v**1.68-.011*(1.-cos(a*ribs))*v,r*sin(a)]
  }
  frame.line([0,-.506,0],[0,1.54,0],.014,0x633625,8)
  frame.line([0,1.426,0],[0,1.59,0],.039,gold,9,.026)
  frame.ellipsoid(0,1.425,0,.126,.04,.126,0x662517)
  shell.grid(ribs*4,17,(u,v)=>[...shape(u,v),ink?0x44342a:0xd45236])
  for(let i=0;i<ribs;i++){
    frame.tube(10,4,u=>shape(i/ribs,u),.0056,i%3?0x8b301b:gold)
    if(i%2===0)frame.line([0,.88,0],shape(i/ribs,.63),.0068,0xa26334)
    if(i%6===0){
      const [x,y,z]=shape(i/ribs,1)
      frame.line([x,y,z],[x,y-.168,z],.0046,gold)
      frame.ellipsoid(x,y-.122,z,.019,.024,.019,gold,7)
      frame.line([x,y-.153,z],[x-.017,y-.294,z],.007,0xc44022,7,.025)
    }
  }
  for(const v of [.959,.99,1])frame.tube(ribs*2,5,u=>shape(u,v),v===1?.012:.0046,v>.97?0x8d3023:gold)
  addMesh(base,frame,material(s,{light:0}))
  addMesh(base,shell,material(s,{light:0,alpha:true,write:true,frag:`
    float r=tex.y,a=tex.x;
    float flutes=pow(abs(cos(a*36.*PI)),10.);
    c*=.86+.11*fbm(tex*52.)+.15*(1.-r)+.041*cos(a*TAU)-.074*flutes;
    c+=vec3(.103,.088,.054)*gauss((r-.51)*2.1);
    c+=vec3(.14,.123,.094)*smoothstep(.61,.92,fbm(tex*vec2(153.,30.)))*gauss((r-.85)*8.);
    alpha=.925;
  `}),2)
  return base
}

export function lantern(s:Stage,parent:T.Object3D,r=.18,lit=1) {
  const g=group(parent)
  const body=new Batch(),ribs=new Batch()
  body.grid(24,16,(u,v)=>{
    const a=TAU*u,w=r*pow(sin(PI*(.14+.72*v)),.78)
    return [w*cos(a),r*(v-.5)*2.23,w*sin(a),rgb(0xd17438,lit)]
  })
  for(const side of [-1,1]){
    ribs.line([0,r*1.04*side,0],[0,r*1.23*side,0],r*.62,0x5b3020,12)
    ribs.line([0,r*1.1*side,0],[0,r*1.19*side,0],r*.64,0xf29834,12)
  }
  ribs.line([0,-r*1.14,0],[0,-r*1.83,0],r*.021,0x773415)
  ribs.line([0,-r*1.59,0],[0,-r*2.4,0],r*.052,0xbd3c19,7,r*.135)
  addMesh(g,ribs,material(s))
  addMesh(g,body,material(s,{light:0,frag:`
    float stripe=.93+.07*cos(132.*tex.y);
    c=(c+vec3(.46,.41,.18)*gauss((tex.y-.47)*2.7)*sqrt(col.r))*stripe;
    c*=.96+.09*sin(t*2.14)+.12*hit;`}))
  glow(s,g,0xf1a14e,r*9,.29*lit)
  return g
}
export function skiff(s:Stage,parent:T.Object3D,ink=false,lit=false,waterline=0) {
  const g=group(parent)
  const b=new Batch()
  const wood=ink?0x202822:0x42291d,light=ink?0x685738:0xb67739,trim=ink?0x383627:0xe4aa56
  const shape=(u:number,v:number,side:number):XYZ=>{
    const x=(2*u-1),f=abs(x)
    return [x*(2.18+.44*v),-.195+.48*v+f**4*(.32+.138*v),
      side*(.31+.239*v)*(1-f**1.78)]
  }
  for(const side of [-1,1]){
    for(let j=0;j<6;j++)b.grid(46,1,(u,v)=>[...shape(u,(j+v)/6,side),mix(wood,light,.074+(j%2)*.082+j*.05)])
    for(const v of [.4,.63,.95,1])b.tube(38,6,u=>shape(u,v,side),v===1?.039:.012,v===.95?trim:wood)
    for(let j=0;j<12;j++){
      const u=.068+j*.079
      b.line(shape(u,.24,side),shape(u,1,side),.021,wood)
    }
  }
  b.grid(44,2,(u,v)=>[...shape(u,.61,2*v-1),wood])
  for(let k=0;k<23;k++){
    const [x,y,z]=shape(.065+.87*k/22,.685,1)
    b.box(x,y,z*.01,.183,.033,z*1.98,mix(wood,light,.22+.09*(k%2)))
  }
  for(const x of [-1.23,0,1.38])b.box(x,.267,0,.348,.064,.918-.27*abs(x),light)
  b.line([-2.55,.34,.52],[.95,.47,-.21],.022,wood,8)
  b.line([-2.76,.34,.566],[-2.15,.351,.436],.062,wood,8,.034)
  if(lit) {
    b.line([1.76,.267,0],[1.83,1.12,0],.029,wood)
    b.line([1.81,1.094,0],[2.264,1.16,0],.021,wood)
    b.line([2.177,1.154,0],[2.177,1.,0],.009,wood)
    lantern(s,g,.14).position.set(2.177,.863,0)
  }
  addMesh(g,b,material(s,{light:.52,frag:`
    float timber=n(loc.xy*vec2(5.,120.));
    c*=.79+.34*timber;
  `}))
  const marks=new Batch()
  for(let j=0;j<6;j++)
    marks.grid(80,1,(u,v)=>{
      const a=u*TAU,r=.736+.179*j+(waterline?.096:.012)*(v-.5)
      return [cos(a)*(2.24+.49*r),0,sin(a)*r,ink?0x736653:0xffeba9,u,2*j+v]
    })
  // Keep the opening wake on the lake as its parent bobs and changes scale.
  addMesh(g,marks,material(s,{light:0,alpha:true,write:false,vert:`
    float j=floor(tex.y*.5);
    p.z*=1.+.12*sin(t*1.4+j);
    p.x+=.135*sin(t+j);
    ${waterline?`p.y=(${waterline}+.005*cos(tex.x*27.+t)-(modelMatrix*vec4(p,1.)).y)/modelMatrix[1].y;`
                :'p.y=.013+.008*cos(tex.x*27.+t);'}`,
    frag:`
      float j=floor(tex.y*.5);
      alpha=(.49+.36*sin(tex.x*77.+t+j))*(1.-.14*j);
      ${waterline?'alpha*=.25*(1.-smoothstep(.0,.5,abs(tex.y-2.*j-.5)));':''}
    `
  }),3)
  return g
}
