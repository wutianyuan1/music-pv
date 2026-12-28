import * as T from 'three'
import {Stage,material} from './stage'
import {Batch,addMesh} from './geometry'
import {PI,random,rgb,lerp,cos,sin,type XYZ} from './math'
import {points} from './particles'

const river=`
  uniform float rise;
  vec3 riverPath(vec4 k) {
    float arc=fract(k.x+flow*.018);
    float sky=step(.39,k.y);
    float radius=.83+1.22*k.w;
    float angle=k.y*52.+flow*.41;
    float phi=6.62*arc+1.21+.44*sin(t*.46);
    vec3 o=vec3(
      sin(phi)*5.79+cos(angle)*radius,
      .12+pow(arc,1.53)*14.29+sin(arc*9.51)*1.59+sin(angle)*radius*.63,
      6.7-arc*36.+cos(3.*phi)*2.
    );
    o.x+=1.78*sin(arc*14.4);
    o.y=max(.19,o.y*rise);
    vec3 river=vec3((k.x-.5)*25.,.16+.49*k.w,-22.+29.*k.z);
    river.x+=sin(river.z*.65+flow*.44)*.71;
    river.x+=sign(river.x)*1.35;
    vec3 p=mix(river,o,sky);
    if(k.y>.82){
      p=vec3((k.x-.5)*33.,.19+rise*(.13+12.8*fract(k.w+flow*(.031+.022*k.z))),k.z*26.-20.);
    }
    p.y+=.071*sin(k.z*32.+1.59*t)+.021*music.y;
    return p;
  }
`
export function lanternRiver(s:Stage,g:T.Object3D,rise:T.IUniform<number>){
  const r=random(278)
  const geo=new Batch()
  // The paper shade widens at the top. End caps and wooden battens share the instance transform.
  const sheet=(i:number,v:number):XYZ=>{
    const a=(i+.5)*Math.PI*.5,R=(.61+.27*v+.09*sin(v*PI))
    return [R*cos(a),1.43*(v-.5),R*sin(a)]
  }
  for(let i=0;i<4;i++){
    geo.grid(3,7,(u,v)=>{
      const a=sheet(i,v),b=sheet(i+1,v)
      return [lerp(a[0],b[0],u),a[1],lerp(a[2],b[2],u),rgb(0xf08b3f,i%2?.89:1.)]
    })
    geo.line(sheet(i,0),sheet(i,1),.017,0x96351a,4)
    geo.line(sheet(i,1),sheet(i+1,1),.027,0x852415,4)
    geo.line(sheet(i,0),sheet(i+1,0),.031,0xbe5314,4)
    geo.tri([...sheet(i,1),0xec7436],[...sheet(i+1,1),0xec7436],[0,.715,0,0xff8c32])
    geo.tri([...sheet(i,0),0xffb529],[...sheet(i+1,0),0xffb529],[0,-.715,0,rgb(0xffd98c,1.12)])
  }
  const base=geo.geo()
  const n=1428
  const inst=new T.InstancedBufferGeometry()
  inst.setIndex(base.index)
  for(const name of Object.keys(base.attributes))inst.setAttribute(name,base.getAttribute(name))
  inst.instanceCount=n
  inst.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:4*n},r),4))
  const mat=material(s,{light:0,mist:.47,shared:river+'\nvarying vec4 randomV;',uniforms:{rise},
    vert:`
      randomV=seed;
      vec3 offset=riverPath(seed);
      float w=.093+.19*pow(seed.z,2.9);
      float fade=smoothstep(0.,.08,fract(seed.x+flow*.018))*smoothstep(.0,.083,1.-fract(seed.x+flow*.018));
      if(seed.y<.39){w*=.52;fade=1.;}
      if(seed.y>.82){fade=1.;w*=.95;}
      offset.x+=sign(offset.x)*(1.-smoothstep(0.,2.45,abs(offset.x)))*smoothstep(-3.,.5,offset.z)*1.77;
      p.xz=rot(seed.x*70.+t*.13)*p.xz;p.xy=rot(.121*sin(seed.y*31.+t))*p.xy;
      p=offset+p*w*fade*rise;
    `,frag:`
      float flame=gauss((loc.y+.278)*1.72);
      float edge=pow(clamp(abs(tex.x-.5)*2.,0.,1.),5.);
      float slat=step(.52,col.x);
      c*=.83+.14*randomV.w;
      c+=vec3(.43,.342,.143)*flame*slat;
      c*=1.013-.27*edge+.047*hit+.069*sin(t*3.1+randomV.w*72.);
      c*=mix(vec3(.99,.71,.68),vec3(1.08,1.03,.93),randomV.x);
      float panel=1.-.17*pow(abs(cos(22.*loc.y)),19.);
      c*=panel*mix(.84,1.07,randomV.w);
      c*=1.-.48*smoothstep(.83,.919,gl_FragCoord.x/viewport.x);
    `})
  mat.vertexShader='attribute vec4 seed;\n'+mat.vertexShader
  addMesh(g,inst,mat).frustumCulled=false
  const fire=points(s,g,49000,{shared:river,uniforms:{rise},vertex:`
    vec4 k=seed;
    k.y=.394+.424*k.y;
    p=riverPath(k);
    p+=curl(p*.41+seed.xyz*3.14+flow*.34)*(.26+.97*seed.w);
    c=mix(vec3(.982,.436,.151),vec3(1.16,.89,.481),seed.w);
    a=(.278+.206*sin(seed.w*74.+t*3.5))*seed.z*rise;
    size=1.98+6.6*pow(seed.y,4.6);`})
  points(s,g,13500,{shared:river,uniforms:{rise},vertex:`
    float a0=t*1.16+seed.w*TAU;
    p=vec3((seed.x-.5)*25.,seed.w*.43+.26,seed.z*29.-20.);
    p.y+=rise*(1.6+2.18*sin(seed.z*11.+seed.x*5.))*(.5+.5*cos(a0))*pow(seed.y,3.);
    p+=.48*curl(.58*p+t*.49);
    c=vec3(1.22,.752,.34);
    a=rise*(.348+.27*sin(t*3.23+seed.y*49.))*seed.x;
    size=1.61+7.*pow(seed.w,7.);`})
  return fire
}
