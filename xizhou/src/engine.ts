import * as T from 'three'
import {screen,screenVert} from './background'
import {Stage,common,grain,U} from './stage'
import {texture} from './geometry'
import {Captions} from './lettering'
import {sampleAudio} from './score'
import {random,lerp,clamp,sin,cos} from './math'
import finish from './glsl/finish.frag?raw'
import bloom from './glsl/bloom.frag?raw'
import {sequence,wash} from './sequence'

function paperTexture(){
  const rnd=random(701)
  const tex=texture(1024,1024,c=>{
    c.fillStyle='#808080';c.fillRect(0,0,1024,1024)
    for(let i=0;i<92000;i++){
      const x=rnd()*1024,y=rnd()*1024,l=3+Math.pow(rnd(),5)*37
      const a=rnd()*3.14
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+cos(a+.28)*l*.51,y+sin(a+.28)*l*.51,x+l*cos(a),y+l*sin(a))
      c.lineWidth=rnd()**2*1.12+.18
      c.strokeStyle=rnd()<.47?'rgba(255,248,221,.115)':'rgba(38,23,12,.116)'
      c.stroke()
    }
    for(let i=0;i<33000;i++){
      c.fillStyle=rnd()>.5?'rgba(255,244,197,.1)':'rgba(31,18,6,.14)'
      c.fillRect(rnd()*1024,rnd()*1024,rnd()*1.7,rnd()*1.6)
    }
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  return tex
}

function target(depth=true,half=true,samples=0) {
  return new T.WebGLRenderTarget(2,2,{type:half?T.HalfFloatType:T.UnsignedByteType,depthBuffer:depth,samples})
}
const samples=new URLSearchParams(location.search).get('msaa')==='4'?4:0
export class Film {
  renderer:T.WebGLRenderer
  stages:Stage[]=[]
  a=target(true,true,samples)
  b=target(true,true,samples)
  mirror=target(true,false)
  picture=target()
  blurs=Array.from({length:6},()=>target(false))
  blurPass:T.ShaderMaterial
  finishPass:T.ShaderMaterial
  quad=new T.Mesh(screen,new T.ShaderMaterial())
  captions=new Captions()
  view=new T.Camera()
  width=1280;height=720
  lyrics=true
  active=''
  get canvas(){return this.renderer.domElement}
  constructor(canvas:HTMLCanvasElement) {
    const r=this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false,preserveDrawingBuffer:true})
    r.autoClear=false
    this.quad.frustumCulled=false
    this.stages=sequence.map(shot=>shot.make())
    this.blurPass=new T.ShaderMaterial({
      uniforms:{delta:U(new T.Vector2()),first:U(0),image:U(this.a.texture),other:U(this.b.texture),progress:U(0)},
      depthWrite:false,depthTest:false,vertexShader:screenVert,fragmentShader:bloom})
    this.finishPass=new T.ShaderMaterial({
      uniforms:{grain:U(grain),plate:U(this.a.texture),second:U(this.b.texture),
        b1:U(this.blurs[1].texture),b2:U(this.blurs[3].texture),b3:U(this.blurs[5].texture),
        bloom:U(.5),paper:U(0),edgeDark:U(0),veil:U(0),transition:U(0),style:U(0),subtitle:U(0),age:U(0),
        viewport:U(new T.Vector2()),fibres:U(paperTexture()),lyric:U(this.captions.map)},
      depthWrite:false,depthTest:false,vertexShader:screenVert,fragmentShader:common+finish})
    this.resize(1280,720)
  }
  resize(w:number,h:number){
    this.width=w;this.height=h
    this.renderer.setSize(w,h,false)
    for(const rt of [this.a,this.b,this.picture])rt.setSize(w,h)
    this.mirror.setSize(Math.ceil(w*.6),Math.ceil(h*.6))
    this.blurs.forEach((rt,i)=>{
      const k=[2,4,10][i>>1]
      rt.setSize(Math.ceil(w/k),Math.ceil(h/k))
    })
    this.finishPass.uniforms.viewport.value.set(w,h)
  }
  paint(time:number,dX=0,dY=0){
    const r=this.renderer,f=this.finishPass.uniforms
    let i=0,k=0
    for(let j=1;j<sequence.length;j++){
      const {at,width}=sequence[j]
      if(time>=at+width)i=j
      else {
        k=clamp((time-at+width)/(2*width))
        f.style.value=wash[sequence[j].wash]
        break
      }
    }
    const a=this.stages[i],b=this.stages[k>0?i+1:i],audio=sampleAudio(time)
    this.active=k<.5?a.name:b.name
    const draw=(s:Stage,rt:T.WebGLRenderTarget)=>{
      if(s.picture){
        draw(s.picture.stage,this.picture)
        s.picture.image.value=this.picture.texture
      }
      s.frame(time,audio,this.width,this.height,dX,dY)
      if(s.water){
        s.mirror(true)
        r.setRenderTarget(this.mirror);r.clear()
        r.render(s.scene,s.reflected)
        s.u.reflectedScene.value=this.mirror.texture
      }
      s.mirror(false)
      r.setRenderTarget(rt);r.clear()
      r.render(s.scene,s.camera)
    }
    draw(a,this.a)
    if(k>0)draw(b,this.b)
    for(const key of ['bloom','paper','edgeDark','veil'] as const)
      f[key].value=lerp(a.u[key].value,b.u[key].value,k)
    f.bloom.value*=.91+.1*audio.rms+.06*audio.hit
    f.transition.value=k
    const pale=time<125.45||time>=200.04&&time<228.34||time>=137&&time<157
    const lyric=this.captions.update(time,this.lyrics,pale)
    f.subtitle.value=lyric.opacity;f.age.value=lyric.age;f.lyric.value=this.captions.map
    const u=this.blurPass.uniforms
    this.quad.material=this.blurPass
    u.progress.value=k
    let source=this.a
    for(let j=0;j<6;j++){
      const dest=this.blurs[j]
      u.first.value=Number(j===0);u.image.value=source.texture
      u.delta.value.set(j%2?0:1.18/dest.width,j%2?1.18/dest.height:0)
      r.setRenderTarget(dest);r.render(this.quad,this.view)
      source=dest
    }
    this.quad.material=this.finishPass
    r.setRenderTarget(null)
    r.render(this.quad,this.view)
  }
}
