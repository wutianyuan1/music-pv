import * as T from 'three'
import common from './glsl/common.glsl?raw'
import {type AudioFrame} from './score'
import {type Color,random,v3,rgb,TAU,sin} from './math'
import {Batch,addMesh} from './geometry'

export {common}
const rand=random(271934)
const bytes=Uint8Array.from({length:512*512*4},()=>Math.floor(rand()*256))
export const grain=new T.DataTexture(bytes,512,512,T.RGBAFormat)
grain.wrapS=grain.wrapT=T.RepeatWrapping
grain.magFilter=grain.minFilter=T.LinearFilter
grain.needsUpdate=true
export const U=<T>(value:T)=>({value})
export type SetVars=Record<string,T.IUniform>
type Settings={
  vert?:string; frag?:string; shared?:string; uniforms?:SetVars; light?:number; mist?:number
  alpha?:boolean; plus?:boolean; depth?:boolean; write?:boolean; front?:boolean
}
const varyings=`
varying vec2 tex;
varying vec3 loc,world,col,N;
varying float dist;
`
export function material(s:Stage,opt:Settings={}) {
  return new T.ShaderMaterial({
    uniforms:{...s.u,light:U(opt.light??.38),mist:U(opt.mist??1),...opt.uniforms},
    vertexShader:common+varyings+(opt.shared??'')+`
      attribute vec3 color;
      void main(){
        loc=position;tex=uv;col=color;
        vec3 p=loc;
        vec3 norm=normal;
        { ${opt.vert??''} }
        N=normalize(mat3(modelMatrix)*norm);
        world=(modelMatrix*vec4(p,1.)).xyz;
        vec4 eye=viewMatrix*vec4(world,1.);
        dist=-eye.z;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:common+varyings+(opt.shared??'')+`
      uniform float light,mist;
      void main(){
        if(mirrorPass>.5 && world.y<-.015)discard;
        vec3 nor=normalize(N);
        if(dot(nor,cameraPosition-world)<0.)nor=-nor;
        float diffuse=dot(nor,normalize(vec3(-.65,.73,.39)));
        vec3 c=col*mix(1.,.78+.4*diffuse,light);
        float alpha=1.;
        { ${opt.frag??''} }
        float f=sat(1.-exp(-max(0.,dist-10.)*fog.w*mist));
        gl_FragColor=vec4(mix(c,fog.rgb,f),alpha);
      }`,
    side:opt.front?T.FrontSide:T.DoubleSide,forceSinglePass:true,
    depthTest:opt.depth??true,depthWrite:opt.write??!(opt.alpha||opt.plus),
    transparent:opt.alpha||opt.plus||false,
    blending:opt.plus?T.AdditiveBlending:T.NormalBlending
  })
}
export function card(s:Stage,parent:T.Object3D,map:T.Texture,w:number,h:number,opt:Settings={},order=0) {
  const g=new Batch().grid(1,1,(u,v)=>[(u-.5)*w,(v-.5)*h,0])
  return addMesh(parent,g,material(s,{
    alpha:true,light:0,...opt,
    uniforms:{art:U(map),opacity:U(1),...opt.uniforms},
    shared:'uniform sampler2D art;uniform float opacity;\n'+(opt.shared??''),
    frag:'vec4 pixel=texture2D(art,tex);c*=pixel.rgb;alpha=pixel.a*opacity;if(alpha<.004)discard;\n'+(opt.frag??'')
  }),order)
}
type Tick=(time:number,a:AudioFrame)=>void
export class Stage {
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(36,16/9,.08,440)
  audioZoom=.14
  reflected=this.camera.clone()
  target=v3()
  ticks:Tick[]=[]
  water?:T.Mesh
  sky?:T.Mesh
  picture?:{stage:Stage;image:T.IUniform<T.Texture|null>}
  u={
    t:U(0),flow:U(0),hit:U(0),music:U(new T.Vector4()),
    viewport:U(new T.Vector2(1280,720)),grain:U(grain),
    mirrorPass:U(0),paper:U(0),bloom:U(.62),
    fog:U(new T.Vector4(.72,.8,.8,.016)),
    horizon:U(.4),yaw:U(0),haze:U(.45),
    zenith:U(v3(.03,.1,.25)),middle:U(v3(.1,.35,.56)),edge:U(v3(1.,.6,.33)),
    cloud:U(v3(1,.86,.7)),stars:U(0),nebula:U(0),moon:U(0),lamps:U(1),
    sun:U(new T.Vector4(-.25,.18,.06,1)),sunColor:U(v3(1.3,1,.6)),
    ocean:U(v3(.03,.12,.19)),surf:U(new T.Vector4(.24,.85,.05,1.)),
    swell:U(0),ring:U(new T.Vector4(0,0,-1,0)),echo:U(new T.Vector4(0,0,-1,0)),
    veil:U(0),edgeDark:U(.18),
    reflectedScene:U<T.Texture|null>(null)
  }
  constructor(public name:string) {}
  colors(zenith:Color,mid:Color,edge:Color,cloud:Color,water:Color,fog:Color,density:number) {
    this.u.zenith.value.set(...rgb(zenith))
    this.u.middle.value.set(...rgb(mid))
    this.u.edge.value.set(...rgb(edge))
    this.u.cloud.value.set(...rgb(cloud))
    this.u.ocean.value.set(...rgb(water))
    this.u.fog.value.set(...rgb(fog),density)
    return this
  }
  tick(fn:Tick) {this.ticks.push(fn)}
  view(x:number,y:number,z:number,tx:number,ty:number,tz=0,fov=36){
    const camera=this.camera
    camera.position.set(x,y,z)
    this.target.set(tx,ty,tz)
    camera.fov=fov
  }
  frame(time:number,a:AudioFrame,w:number,h:number,px=0,py=0) {
    const u=this.u
    u.t.value=time;u.flow.value=a.flow;u.hit.value=a.hit
    u.music.value.set(a.rms,a.bass,a.vocal,a.chime)
    u.viewport.value.set(w,h)
    for(const fn of this.ticks)fn(time,a)
    const c=this.camera,r=this.reflected,o=this.target
    c.position.x+=px*.25;c.position.y+=py*.12
    c.fov+=sin(time*.64)*.11-this.audioZoom*a.rms
    c.lookAt(o);c.updateProjectionMatrix();c.updateMatrixWorld()
    r.position.copy(c.position);r.position.y*=-1
    r.lookAt(o.x,-o.y,o.z);r.fov=c.fov;r.updateProjectionMatrix();r.updateMatrixWorld()
    const d=c.position.clone().sub(o)
    u.yaw.value=Math.atan2(d.x,d.z)
    u.horizon.value=.5+.5*d.y/Math.hypot(d.x,d.z)/Math.tan(c.fov*TAU/720)
  }
  mirror(on:boolean){
    this.u.mirrorPass.value=on?1:0
    if(this.water)this.water.visible=!on
  }
}
// A soft, depth-tested optical halo that always faces the lens.
export function glow(s:Stage,parent:T.Object3D,color:Color,size:number,strength=1,order=6) {
  const mat=material(s,{plus:true,light:0,mist:.25,
    uniforms:{intensity:U(strength)},shared:'uniform float intensity;',
    vert:'p=mat3(viewMatrix)[0]*0.+(vec4(p,0.)*viewMatrix).xyz;',
    frag:`float r=length(tex-.5)*2.;alpha=intensity*(.86*exp(-10.*r*r)+.14*exp(-3.*r*r))*(1.-smoothstep(.84,1.,r));`
  })
  return addMesh(parent,new Batch().grid(1,1,(u,v)=>[(u-.5)*size,(v-.5)*size,0,color]),mat,order)
}
