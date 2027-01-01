import * as T from 'three'
import {Batch,addMesh,texture} from './geometry'
import {Stage,U,material} from './stage'
import {type XYZ,type Color,TAU,PI,random,noise,fbm,sin,cos,bell,rgb,pow} from './math'

type Peak=[number,number,number,number,number,number?] // centre, depth, width, height, seed, pine density
export const ranges:Peak[]=[
  [-29,-41,45,15,113],[8,-46,49,10.5,124],[32,-42,41,18,31],
  [-24,-26,24,10,32],[-9,-28,22,13,87],[8,-30,19,8,5],[21,-25,30,12,88],
  [-15,-16,21,12,65,9],[13,-14,19,9,3,8],[-12,-7,16,7.8,94,12],
  [13,-5,16,7.2,48,11],[-10,-2,9,4.3,4,6]
]
export type RangeOptions={lift?:T.IUniform<number>,night?:number,jade?:number,pine?:boolean,seed?:number}
export function mountains(s:Stage,g:T.Object3D,peaks:Peak[]=ranges,opt:RangeOptions={}){
  const b=new Batch()
  const lift=opt.lift??U(1)
  const trees:XYZ[]=[]
  for(const [x,z,w,h,seed,count=0] of peaks) {
    const r=random(seed+211)
    const c=seed*.345
    const slope=(r()-.5)*.36
    const knots=Array.from({length:5},(_,i)=>[.13+i*.169+(r()-.5)*.15,.18+.52*r(),.042+.106*r()])
    const top=(u:number)=>{
      const d=sin(PI*u)
      const t=fbm(u*5,c,8)
      let sum=bell(u-.5-slope*.42,.108+.056*noise(c))*.78
      for(const k of knots)sum=Math.max(sum,k[1]*bell(u-k[0],k[2]))
      return Math.max(.022,(.21+.68*sum+.24*t+.055*noise(u*57,c+7))*pow(d,.53))
    }
    const field=(u:number,v:number):XYZ=>{
      const v0=1-v
      const e=top(u)
      const f=fbm(u*12+c,v*1.9+4,5)
      const k=fbm(u*4+c,v,4)
      const px=x+w*(u-.5+v0*(slope*.56+f*.045+.047*k)+.023*sin(v*6+c)*v0)
      const py=h*(e*v-.017+(1-v)*f*.063)
      const pz=z+Math.min(w,1.75*h)*(.28*pow(v0,1.7)*(.61+.39*sin(u*PI))+.075*k+.042*f+.008*noise(u*87,v*4))
      return [px,py,pz]
    }
    const nx=z<-20?144:212,ny=z<-20?17:32
    b.grid(nx,ny,(u,v)=>[...field(u,v),[c,elevation(u),seed]])
    function elevation(u:number){return top(u)}
    if(opt.pine!==false)for(let i=0;i<count;i++){
      const u=.06+.88*r(),v=r()<.6?.99:.03+r()*.43
      const [px,py,pz]=field(u,v)
      trees.push([px,py,pz+.06])
    }
  }
  const shared='uniform float lift,night,jade;varying float relief;'
  const uniforms={lift,night:U(opt.night??0),jade:U(opt.jade??1)}
  const mat=material(s,{light:0,mist:1,uniforms,shared,vert:`
    float k=smoothstep(.0,1.,clamp(1.32*lift+.009*(-p.z)-.24+.14*sin(col.z*3.1),0.,1.));
    k=mix(.012,1.,k);
    float brush=smoothstep(-.16,.14,(t-15.)*.146-uv.x+sin(col.z)*.16);
    float height=k*mix(.14,1.,mix(brush,1.,smoothstep(.31,.48,lift)));
    // Submerge the nearest folds while the ink is still too thin to resolve.
    float nearBank=(1.-smoothstep(8.,20.,-p.z))*(1.-smoothstep(.31,.37,lift));
    p.y=p.y*height-.14*nearBank*(1.-smoothstep(.016,.11,height));
    relief=mix(1.,smoothstep(.018,.19,height),nearBank);
    p.z-=(1.-k)*loc.y*.8;
    tex.y=uv.y;
  `,frag:`
    float v=tex.y;
    vec2 point=vec2(tex.x*8.,v*1.42)+col.x;
    float base=fbm(point*1.32);
    float grainy=fbm(point*vec2(4.7,1.86)+base*2.2);
    float brush=fbm(point*vec2(13.,3.2)+vec2(base*6.1,grainy*2.));
    float grit=n(point*vec2(120.,260.));
    float moss=fbm(loc.xy*vec2(6.,11.)+grainy*1.74);
    float lightness=.53*nor.z-.52*nor.x+.42*nor.y;
    float fac=clamp(.42*base+.58*grainy+.58*(brush-.5)+.44*lightness-.16,0.,1.);
    vec3 ink=mix(vec3(.071,.151,.174),vec3(.125,.346,.384),fac);
    vec3 malachite=mix(vec3(.024,.27,.285),vec3(.365,.651,.556),fac);
    vec3 azure=mix(vec3(.029,.182,.279),vec3(.186,.494,.532),fac);
    vec3 stone=mix(vec3(.265,.265,.215),vec3(.845,.69,.416),fac);
    float lapis=smoothstep(.28,.79,v+base-.55+grainy*.18);
    c=mix(malachite,azure,lapis);
    float mineral=(1.-smoothstep(.28,.49,grainy*.73+base*.27))*smoothstep(.3,.79,moss);
    c=mix(c,stone,sat(1.42*mineral+.52*smoothstep(.76,.99,brush)));
    c=mix(ink,c,jade*(.22+.78*smoothstep(.13,.6,moss+.28*(v-.6))));
    float rib=abs(fract(6.6*base+2.12*grainy+1.2*brush+.11*grit)-.5)*2.;
    c*=.73+.42*brush+.16*grit-.27*(1.-smoothstep(.0,.17,rib));
    c+=vec3(.18,.17,.09)*smoothstep(.76,.975,moss);
    float fine=(1.-smoothstep(0.,.107,rib))*smoothstep(.59,.8,grainy+.11*grit);
    float width=max(fwidth(v),.001);
    float crest=relief*(1.-smoothstep(.33,1.33,(1.-v)/(width*.84+.0026*grit)));
    float cut=1.-smoothstep(.0,.06,abs(fract(4.*tex.x+base*.7+grainy*.22)-.5));
    vec3 leaf=mix(vec3(1.04,.816,.401),vec3(.46,.555,.55),night);
    c=mix(c,vec3(.064,.113,.144)*(.76+.58*fac)+c*.28,night);
    c=mix(c,leaf,(1.-.71*night)*sat(crest*(.6+.55*grit)+relief*(fine*.86+cut*.21*smoothstep(.71,1.,v))));
    float mist1=gauss((v-.08+.17*(base-.5))/.245);
    float mist2=gauss((world.y-.46+base*.23)/.83);
    c=mix(c,fog.rgb,sat(.42*mist1+.43*mist2+.14*base));
    float opening=1.-smoothstep(.28,.54,lift);
    float mark=smoothstep(-.1,.08,(t-15.)*.146-tex.x+sin(col.z)*.16);
    c=mix(fog.rgb*.98,c,max(relief*smoothstep(.08,.33,lift),crest*mark));
    c=mix(c,ink,relief*opening*mark*(1.-smoothstep(.0,width*2.4,1.-v))*.86);
  `})
  const ridge=addMesh(g,b,mat)
  if(trees.length){
    const r=random(88),pines=new Batch()
    for (const [x,y,z] of trees) {
      const h=.25+.94*r()**2,w=h*(.76+.3*r()),flip=r()<.5?-1:1
      pines.grid(1,1,(u,v)=>[x+(u-.5)*w*flip,y+(v-.105)*h,z,0xffffff])
    }
    addMesh(g,pines,material(s,{alpha:true,light:0,shared:'uniform sampler2D pine;uniform float lift,night;',
      uniforms:{pine:U(pineInk()),lift,night:uniforms.night},
      vert:'p.y*=smoothstep(0.,.9,lift);',
      frag:`vec4 p=texture2D(pine,tex);alpha=p.a*smoothstep(.72,1.,lift);c=p.rgb*(1.-night*.6);if(alpha<.016)discard;`
    }),1)
  }
  return ridge
}

let ink:T.Texture
export function pineInk() {
  if(ink)return ink
  return ink=texture(768,768,c=>{
    const rnd=random(215)
    function line(x:number,y:number,x2:number,y2:number,w:number,color:string) {
      c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2)
      c.strokeStyle=color;c.lineCap='round';c.lineWidth=w;c.stroke()
    }
    function crown(x:number,y:number,w:number) {
      for(let j=0;j<72;j++){
        const a=TAU*rnd(),r=Math.sqrt(rnd())
        const px=x+cos(a)*w*r,py=y+sin(a)*w*.28*r-14*cos(a)*cos(a)
        c.fillStyle=['#193739','#142728','#244b47','#345347','#233e38'][Math.floor(5*rnd())]
        c.beginPath();c.ellipse(px,py,6+18*rnd(),2+9*rnd(),.22-rnd()*.45,0,TAU);c.fill()
        for(let k=0;k<10;k++){
          const b=rnd()*PI
          line(px,py,px+cos(b)*27*rnd(),py-sin(b)*19,1+2*rnd(),rnd()<.121?'#968144':'#1b3530')
        }
      }
    }
    function limb(x:number,y:number,angle:number,l:number,w:number,depth:number){
      let a=angle
      for(let j=0;j<5;j++){
        a+=(rnd()-.5)*.68
        const X=x+cos(a)*l/5,Y=y+sin(a)*l/5,W=w*(1-.083*j)
        line(x,y,X,Y,W,'#1e2624')
        line(x-W*.3,y,X-W*.3,Y,W*.16,'#866644')
        if(depth>0&&(j===2||j===4))limb(X,Y,angle+(j===2?-.98:1.07),l*.72,w*.54,depth-1)
        x=X;y=Y
      }
      if(depth<2)crown(x,y,53+rnd()*42)
    }
    limb(373,730,-1.84,266,36,3)
    limb(390,729,-1.26,241,33,3)
    limb(340,499,-1.12,208,19,2)
  })
}
export function mist(s:Stage,g:T.Object3D,z:number,y:number,w:number,h:number,col:Color,opacity=.45,order=2) {
  const m=material(s,{light:0,mist:0,alpha:true,
    uniforms:{opacity:U(opacity)},shared:'uniform float opacity;',
    frag:`
      vec2 p=loc.xy*vec2(.28,.96)+vec2(flow*.046,0.);
      float a=fbm(p+vec2(0.,.76*fbm(p)));
      float k=fbm(p*vec2(1.,3.6)+a*2.2);
      alpha=smoothstep(.25,.76,k*.37+a*.63)*opacity*gauss((tex.y-.5+.48*(a-.5))*4.1)*sin(PI*tex.x);
    `})
  const obj=addMesh(g,new Batch().grid(1,1,(u,v)=>[(u-.5)*w,(v-.5)*h,0,col]),m,order)
  obj.position.set(0,y,z)
  return obj
}
export function birds(s:Stage,g:T.Object3D,n:number,col:Color,scale=1){
  const b=new Batch(),r=random(261)
  // Each vertex carries half-span, side and bird number. Deform around the
  // shoulder and wrist separately so a gliding wing still has a living tip.
  for(let i=0;i<n;i++){
    const x=(r()-.5)*6,y=(r()-.5)*1.58,z=(r()-.5)*2,len=(.13+r()*.23)*scale
    for(const side of [-1,1]){
      b.grid(15,2,(u,v)=>[x+side*len*u,y-v*len*(.163+.037*sin(PI*u))*(1-u**2.4),
        z+len*(.23*u*u-v*.25*(1-u)),[len,side,i]])
    }
    b.ellipsoid(x,y-.067*len,z-.056*len,len*.086,len*.092,len*.31,[len,0,i],8,5)
  }
  const m=material(s,{light:0,shared:'uniform vec3 tint;',uniforms:{tint:U(new T.Vector3(...rgb(col)))},vert:`
    float span=col.x,side=col.y,id=col.z;
    float seed=fract(id*.618034+.417);
    float cycle=t*(7.53+2.74*seed)+id*4.15+.44*sin(t*1.41+id);
    float glide=smoothstep(.42,.89,sin(t*(1.52+.46*seed)+id*2.37));
    float bank=.18*sin(.93*t+id*1.6)+.13*cos(t*.67+id);
    float arm=mix(.31+.75*sin(cycle),.19+.046*sin(cycle),glide);
    float wrist=mix(-.21+.89*sin(cycle-.84),.024+.076*sin(cycle-.62),glide);
    arm+=bank*side;
    wrist+=bank*side;
    float u=tex.x;
    float joint=sat((u-.23)/.51);
    float outer=max(0.,u-.74)+.51*joint*joint*joint*(1.-.5*joint);
    float inner=u-outer;
    float reach=inner*cos(arm)+outer*cos(wrist);
    float height=inner*sin(arm)+outer*sin(wrist)+.122*sin(u*PI);
    p.x+=side*span*(reach-u)+.27*sin(t*.49+1.77*id);
    p.y+=span*(height*abs(side)-.079*sin(cycle-.72)*(1.-glide))+.131*sin(t*.89+id);
    p.z+=span*.16*abs(side)*u*cos(cycle)*(1.-glide)+.21*sin(t*.53+id);
    col=tint;
  `})
  return addMesh(g,b,m)
}
export function painted(s:Stage) {
  s.colors(0xeadab7,0xfff2d7,0xffedce,0xf7f1dd,0x749b93,0xf1e9d4,.041)
  s.u.paper.value=1;s.u.bloom.value=.089;s.u.haze.value=.4
  s.u.sunColor.value.set(...rgb(0xd85f32))
  s.u.sun.value.set(-.28,.24,.084,.94)
  s.u.surf.value.set(.42,.83,.0,.69);s.u.edgeDark.value=.12
}
