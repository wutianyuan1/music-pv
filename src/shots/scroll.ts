import * as T from 'three'
import {Stage,U,material} from '../stage'
import {environment} from '../background'
import {Batch,addMesh,group,texture} from '../geometry'
import {PI,smooth,sin,lerp} from '../math'
import {painted,mountains,birds,mist,ranges} from '../nature'
import {figure,skiff} from '../actors'
import {arch,pagoda,village} from '../architecture'
import {F,glyph,dry,seal,column} from '../lettering'
import {overlay} from './inscription'
import {petals} from './seasons'
import {dust} from '../particles'
import {lrc} from '../score'

function painting(){
  const s=environment(new Stage('西洲图'))
  painted(s)
  const g=group(s.scene)
  mountains(s,g,[...ranges,[-9.5,1.2,7.18,3.76,144,9],[11.63,1.,9.3,4.43,68,14]])
  const temple=pagoda(s,g,5)
  temple.position.set(-6.21,.18,-7.1)
  temple.scale.setScalar(.81)
  const monk=pagoda(s,g,1);monk.position.set(5.99,.1,-2.86);monk.scale.setScalar(.68)
  const town=village(s,g,6)
  town.position.set(-4.51,0,-9.32);town.scale.setScalar(.74)
  const bridge=arch(s,g)
  bridge.position.set(.57,0,-5.51);bridge.scale.setScalar(.71)
  const boat=skiff(s,g,false,true)
  figure(s,boat,{female:true,parasol:true,shade:.22}).position.set(.33,.31,0)
  figure(s,boat,{shade:.61}).position.set(-1.03,.31,0)
  const geese=birds(s,g,10,0x252925,1.19)
  mist(s,g,-9.1,1.21,43,3.87,0xffefce,.89)
  mist(s,g,-4.1,.41,33,1.46,0xfff6e1,.76)
  mist(s,g,1.02,.56,37,1.81,0xfaefd9,.63)
  s.tick(t=>{
    const retreat=smooth(292.32,303.58,t)
    const still=Math.min(304.9,t)
    s.view(lerp(.71,-1.2,retreat),lerp(1.64,3.31,retreat),lerp(10.3,18.36,retreat),
      0,lerp(2.56,3.31,retreat),-.71,36.6)
    boat.position.set(lerp(-.06,-1.66,retreat),.018*sin(still*1.89),lerp(1.61,2.68,retreat))
    boat.scale.setScalar(lerp(.81,.539,retreat))
    boat.rotation.y=.19+.036*sin(still*.78)
    geese.position.set(3.46-.61*(still-295),5.71+sin(still*.81)*.26,-6.8)
    s.u.sun.value.set(.149,.234,.087,.91)
    s.u.fog.value.set(.928,.884,.746,.036)
    s.u.surf.value.set(.33-.26*retreat,.81,0,.42)
    if(t>304.9){
      s.u.flow.value=304.9;s.u.t.value=304.9
      s.u.music.value.set(.0,.0,.0,.0);s.u.hit.value=0.
    }
  })
  return s
}
function titleSeal(){
  return texture(980,2160,(c,w,h)=>{
    c.scale(2,2)
    c.fillStyle='#203831'
    for(const [i,ch] of [...'西洲图'].entries()){
      glyph(c,ch,246+[3,0,-4][i],159+105*i,117,F.cao,[.031,-.059,-.17][i],1,.021)
    }
    c.strokeStyle='#674d33';c.lineWidth=1.33
    c.beginPath();c.moveTo(166,172);c.lineTo(166,231);c.stroke()
    c.fillStyle='#70462e'
    column(c,'纸本设色',166,259,21,30)
    c.save();c.resetTransform();dry(c,w,h,893,.68);c.restore()
    seal(c,254,519,116,119,'吹梦到西洲','#af281b')
  })
}
function credits(){
  return texture(3200,1800,(c,w,h)=>{
    c.scale(w/1280,h/720)
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle='#f6db9a'
    c.font='14.9px XizhouSong, Georgia, serif'
    const info=lrc.map(x=>x.text.replace(/ *: */,'  '))
    c.fillText([...info.slice(0,2),'演唱  黄诗扶 / 妖扬',...info.slice(2,4)].join('　 ·　 '),640,625)
    c.fillStyle='#e2c998'
    c.font='13.3px XizhouSong, Georgia, serif'
    c.fillText(info.slice(-5,-1).join('　 /　 '),640,652)
    c.fillStyle='#cbb082'
    c.fillText(info[info.length-1],640,679)
    c.beginPath();c.strokeStyle='#d5ad67';c.lineWidth=.86
    for(const sign of [-1,1]){
      c.moveTo(640+sign*179,679);c.lineTo(640+sign*237,679)
      c.moveTo(640+sign*244,676);c.lineTo(640+sign*247,679)
      c.lineTo(640+sign*244,682);c.lineTo(640+sign*241,679);c.closePath()
    }
    c.stroke()
  })
}

export function scroll(){
  const s=environment(new Stage('万象归卷'),false)
  s.colors(0x132323,0x193532,0x0a1a1b,0x152323,0x102020,0x0f211e,0)
  s.u.haze.value=0;s.u.sun.value.w=0
  const image=U<T.Texture|null>(null),fold=U(0),extent=U(10.9),imprint=U(0)
  s.picture={stage:painting(),image}
  const g=group(s.scene)
  const paper=new Batch().grid(280,33,(u,v)=>[(u-.5)*22,(v-.5)*10.91,0])
  const uniforms={image,fold,extent,imprint,mark:U(titleSeal())}
  const shared=`
    uniform float fold,extent,imprint;
    uniform sampler2D image,mark;
  `
  const mat=material(s,{uniforms,shared,light:0,mist:0,
    vert:`
      float u=abs(p.x);
      float q=max(0.,u-extent);
      float angle=min(4.51,q/.246);
      p.x=sign(p.x)*(min(u,extent)+.246*sin(angle));
      p.z=fold*(.045*sin(loc.x*.931+loc.y*.16)+.044*sin(loc.x*1.71));
      p.z+=.246*(1.-cos(angle));
      tex=uv;
    `,
    frag:`
      vec2 q=tex;
      float x=abs(loc.x);
      if(x-extent>1.04)discard;
      vec3 stock=vec3(.962,.891,.719);
      float grainy=fbm(loc.xy*3.34);
      vec3 ink=texture2D(image,vec2(.5)+(q-.5)*vec2(1.1,1.035)).rgb;
      float paperGrain=n(loc.xy*vec2(117.,171.));
      float l=.68+grainy*.41;
      float edge=min(5.46-abs(loc.y),9.41-x);
      float blur=1.-smoothstep(.05,1.61,edge+.54*(grainy-.5));
      float bright=gauss((loc.x-6.52)/1.67)*smoothstep(-2.,2.74,loc.y);
      ink=mix(ink,ink*stock*.94+stock*.069,fold);
      c=mix(ink,stock,sat(blur+.95*bright)*fold);
      if(edge<.13||x>8.85){
        float satin=.55+.19*grainy+.21*sq(sin((loc.y+loc.x)*68.));
        vec3 brocade=mix(vec3(.37,.252,.12),vec3(.78,.56,.23),satin);
        c=mix(c,brocade,fold);
      }
      if(x>8.18&&x<8.23||abs(loc.y)>5.09&&abs(loc.y)<5.126)c=mix(c,vec3(.57,.348,.137),fold);
      vec2 p=vec2((loc.x-6.68)/4.62+.5,(loc.y-.33)/10.43+.5);
      vec2 dx=dFdx(p),dy=dFdy(p);
      if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){
        float press=1.-imprint;
        vec2 uv=vec2(.5,.52)+(p-vec2(.5,.52))*(1.-.114*press);
        vec4 stamp=textureGrad(mark,p.y<.587?uv:p,dx,dy);
        float a=p.y<.587?smoothstep(.0,.7,imprint+grainy*.14-.14):smoothstep(.36,.94,fold);
        c=mix(c,stamp.rgb,a*stamp.a);
      }
      float curl=clamp((x-extent)/.246,0.,3.14);
      c*=1.-fold*(.043*(.5-paperGrain)+.061*(.5-grainy)+.112*gauss((x-extent+.1)/.37));
      c*=.87+.13*cos(curl)+.087*sin(curl*1.8);
      c+=fold*.019*(sin(loc.x*2.83+loc.y*.23)+.67*cos(loc.x*1.26));
      if(curl>1.27)c*=1.-.57*smoothstep(1.27,2.9,curl);
    `})
  const sheet=addMesh(g,paper,mat)
  sheet.frustumCulled=false
  const rolls:{roll:T.Mesh;side:number}[]=[]
  for(const side of [-1,1]){
    const b=new Batch()
    const wood=0x251912,gold=0xf3bb57
    b.line([0,-5.64,0],[0,5.64,0],.242,wood,36)
    for(const d of [-1,1]){
      b.line([0,d*5.453,0],[0,d*5.498,0],.266,gold,36)
      b.line([0,d*5.62,0],[0,d*5.93,0],.158,0x613021,28,.21)
      b.line([0,d*5.78,0],[0,d*5.827,0],.201,gold,32)
      b.ellipsoid(0,d*5.934,0,.209,.071,.211,wood,32)
    }
    const roll=addMesh(g,b,material(s,{light:.52,mist:0,frag:'c*=.92+.09*sin(tex.x*TAU*16.);'}))
    rolls.push({roll,side})
  }
  const desk=new Batch().grid(1,1,(u,v)=>[(u-.5)*55,(v-.5)*32,-.42,0x132e29])
  addMesh(g,desk,material(s,{light:0,mist:0,shared,uniforms,frag:`
    vec2 xy=loc.xy;
    vec2 p=rot(.63)*loc.xy*15.;
    float cloth=n(p*vec2(3.,32.))+.54*n(p.yx*vec2(6.,41.));
    float light=gauss(length((xy-vec2(-6.,6.))*vec2(.068,.096)));
    c*=.66+.33*cloth+.36*fbm(p*.017);
    c+=vec3(.121,.093,.033)*light;
    vec2 tile=fract(rot(-.47)*xy*.94)-.5;
    float weave=abs(length(tile)-.429);
    c+=vec3(.148,.124,.077)*(1.-smoothstep(.0,.012,weave))*.161;
    vec2 shadow=abs(xy+vec2(-.16,.29))-vec2(extent+.21,5.5);
    c*=.33+.67*smoothstep(.0,1.32,length(max(shadow,.0)));
  `}))
  const flecks=petals(s,s.scene,1210,true)
  const air=dust(s,s.scene,1731,0xffbb35,[32,18,11],.41)
  air.position.set(0,-8.3,3.16)
  s.tick(t=>{
    const pull=smooth(296.91,309.92,t)
    const seal=smooth(306.71,307.37,t)
    const rest=smooth(311.11,315.86,t)
    s.view(.46*sin(pull*PI),.81*pull,lerp(13.1,22.84,pull),0,-.57*pull,0,36.)
    fold.value=smooth(295.13,304.61,t)
    extent.value=lerp(10.88,8.31,smooth(298.61,311.13,t))
    imprint.value=seal
    for(const {roll,side} of rolls)roll.position.set(side*extent.value,0,.246)
    g.rotation.z=(.034-.028*pull)*sin(PI*pull)
    g.rotation.x=-.084*sin(PI*pull)
    s.u.paper.value=.81+.16*pull
    s.u.bloom.value=.081
    s.u.edgeDark.value=.11+.24*pull+.19*rest
    air.material.uniforms.intensity.value=.57*(1.-pull)
    flecks.clock.value=t-287.5
    flecks.amount.value=1.-smooth(292.,299.27,t)
    flecks.dancer.visible=t<299.27
  })
  overlay(s,credits(),`
    vec4 text=texture2D(art,tex);
    c=text.rgb*(1.+.29*smoothstep(.0,1.,1.-tex.y));
    alpha=text.a*smoothstep(305.31,307.71,t)*(1.-smoothstep(313.76,315.85,t));
  `)
  return s
}
