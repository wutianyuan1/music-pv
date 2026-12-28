import * as T from 'three'
import {Stage,U,material} from '../stage'
import {Batch,texture,addMesh,group} from '../geometry'
import {glyph,F,seal,title,dry,column} from '../lettering'
import {TAU,cos,sin,random,fbm,smooth} from '../math'
import {environment} from '../background'
import {mountains,painted,birds,mist} from '../nature'
import {dust} from '../particles'

// A transparent plate attached to the camera, after the 3D mist, before grain and bloom.
export function overlay(s:Stage,art:T.Texture,frag:string,order=60) {
  const m=material(s,{mist:0,light:0,depth:false,alpha:true,uniforms:{art:U(art),opacity:U(1)},
    shared:'uniform sampler2D art;uniform float opacity;',
    frag:'if(mirrorPass>.5)discard;'+frag})
  const q=addMesh(s.scene,new Batch().grid(1,1,(u,v)=>[(u-.5)*16/9,v-.5,0]),m,order)
  s.tick(()=>{
    const cam=s.camera
    q.position.copy(cam.position)
    q.lookAt(s.target)
    q.rotateY(Math.PI)
    q.translateZ(-.5)
    q.scale.setScalar(Math.tan((cam.fov+.58)*Math.PI/360))
  })
  return q
}

function calligraphy(){
  return texture(3200,1800,(c,w,h)=>{
    c.scale(w/1280,h/720)
    const r=random(897)
    c.fillStyle='#132d2e'
    const letters=[
      [640,120,104,-.11,1.04],[659,216,117,.06,1.07],[645,306,101,-.14,1.04],
      [638,388,98,.07,1.03],[661,474,128,-.09,1.03]
    ]
    for(let i=0;i<5;i++){
      const [x,y,d,a,k]=letters[i]
      glyph(c,title[i],x,y,d,F.cao,a,k,.014)
    }
    for(let i=0;i<112;i++){
      const a=r()*TAU,d=38+r()**2*44
      const x=646+cos(a)*d,y=310+(r()-.5)*398
      c.beginPath();c.ellipse(x,y,.21+r()**5*1.8,.31+r()**4*1.9,a,0,TAU)
      c.fillStyle=r()<.49?'#bd934e':'#122c2bbb';c.fill()
    }
    c.save();c.resetTransform();dry(c,w,h,998,.76);c.restore()
    seal(c,729,434,30,61,'西洲梦')
    c.fillStyle='#263e3a'
    const credits=['作词','作曲','演唱']
    const names=['颀鞍','铃木航海','黄诗扶  妖扬']
    for(let i=0;i<3;i++){
      const x=546-i*31
      c.fillStyle='#945534';column(c,credits[i],x,217,14,19)
      c.fillStyle='#263b37';column(c,names[i],x,270,16,20)
      if(i===2){
        c.fillStyle='#af8345';c.beginPath();c.arc(x,339,1.8,0,TAU);c.fill()
      }
    }
  })
}
function circle(){
  return texture(2560,1440,c=>{
    c.scale(2,2)
    const r=random(930)
    c.translate(645,310)
    for(let k=0;k<205;k++){
      const a0=r()*TAU, len=k<2?TAU:(.038+.61*r())*(r()>.5?1:-1)
      const rad=k===0?251:k===1?247:245+40*(r()-.5)*r()
      const str=k<2?.81:r()*.41
      c.beginPath()
      for(let i=0;i<=88;i++){
        const t=i/88,a=a0+t*len,R=rad+(k>1?fbm(a*14,k)*2.3:0)
        c.lineTo(R*cos(a),R*sin(a))
      }
      c.lineWidth=k===0?1.3:.28+r()*.78
      c.strokeStyle='rgba(175,124,43,'+str+')';c.stroke()
    }
    for(let i=0;i<940;i++){
      const a=r()*TAU, R=248+(r()-.5)*104*r()
      c.fillStyle=r()<.53?'#a16b2388':'#b28c39a3'
      c.beginPath();c.arc(cos(a)*R,sin(a)*R,.16+1.27*r()**4,0,TAU);c.fill()
    }
  })
}
export function prologue() {
  const s=environment(new Stage('落墨入梦'))
  painted(s)
  const g=group(s.scene)
  mountains(s,g,[
    [-30,-39,52,16,55],[24,-39,38,13.5,93],[-5,-46,43,9,22],
    [-17,-24,30,11,18,7],[18,-26,22,13,41,7],[-14,-14,20,11,72,12],
    [12,-12,17,8.4,84,13],[-10,-5,14,6.2,89,10],[8,-5,10,5,22,8],
    [-9,.4,8,3.4,94,6],[10,1,13,3.5,16,9]
  ])
  const flock=birds(s,g,9,0x273635,.94)
  mist(s,g,-8,.78,40,2.7,0xffefcd,.84)
  mist(s,g,-2,.56,30,1.64,0xfff6db,.65)
  const dusts=dust(s,g,1500,0xffc656,[23,11,14],.51)
  s.u.sun.value.set(-.433,.27,.082,.88)
  s.u.surf.value.set(.28,.82,0,.74)
  s.u.fog.value.w=.046
  s.tick((t,a)=>{
    s.view(.38*Math.sin(t*.15),2.24,16.6-.096*t,0,4.18)
    s.u.sun.value.w=.88*(1.-smooth(13.26,14.78,t))
    flock.position.set(8.6-t*.29,6.19+sin(t*.36)*.33,-6)
    dusts.material.uniforms.intensity.value=.52+a.chime*.45+a.hit*.94
  })
  overlay(s,circle(),`
    vec2 p=(tex-vec2(.505,.569))*vec2(1.77778,1.);
    float a=atan(p.x,p.y);
    float d=length(p);
    float seed=fbm(p*8.);
    float ink=turbulence(p*6.+seed*.56);
    float edge=fbm(p*50.+ink*2.3);
    float blot=ink*.63+edge*.18+seed*.19;
    float time=max(0.,t-2.2);
    float radius=sqrt(time)*.3+.032*smoothstep(0.,.16,time)+.42*smoothstep(4.7,6.7,time);
    float w=d+(.52-blot)*(.33+.22*radius);
    float reveal=1.-smoothstep(radius-.045,radius+.065,w);
    float ring=gauss((w-radius)*23.)*.77+.41*gauss((w-radius+.046)*51.);
    vec3 coal=vec3(.055,.115,.115);
    vec3 ivory=vec3(.956,.912,.809)+.055*seed;
    float stain=sat(.52+blot*.51);
    float draw=smoothstep(2.18,2.33,t);
    float bleed=draw*(1.-smoothstep(.0,1.93,time));
    c=mix(ivory,coal,sat(draw*ring+bleed*stain*reveal));
    alpha=1.-draw*reveal*smoothstep(.0,1.87,time);
    float curl=(blot-.5)*.295;
    float sweep=gauss((d-.347+curl)*26.)*smoothstep(.1,1.,.49+.51*sin(a*2.));
    float residue=draw*(1.-smoothstep(11.2,14.35,t))*sweep*.19;
    c=mix(c,coal,residue);alpha+=residue;
    vec4 pigment=texture2D(art,tex);
    float foil=pigment.a*smoothstep(2.9,5.6,t)*(1.-smoothstep(12.35,14.76,t));
    c=mix(c,pigment.rgb,foil/(alpha+foil+.0001));
    alpha=sat(alpha+foil);
    if(t<2.24){
      float drop=length((p-vec2(.0,.58*(1.-smoothstep(1.8,2.2,t))))*vec2(1.,.88));
      float dr=1.-smoothstep(.016,.018,drop);
      c=mix(c,coal,dr);alpha=max(alpha,dr);
    }
  `)
  overlay(s,calligraphy(),`
    float m=fbm(tex*vec2(15.,23.));
    float d=t-3.17-(1.-tex.y)*2.72;
    float a=smoothstep(-.21,.47,d+m*.59);
    float b=1.-smoothstep(12.44,14.65,t+.71*(m-.5)+.64*(1.-tex.y));
    vec2 pos=vec2(.5)+((tex-.5)*(.991+.022*(1.-smoothstep(3.,13.,t))));
    pos+=.011*(1.-a*b)*(vec2(m,n(tex*147.))-.5);
    vec4 cal=texture2D(art,pos);
    c=cal.rgb;alpha=cal.a*a*b;
  `,61)
  return s
}
