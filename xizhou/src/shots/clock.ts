import {Stage,material,U} from '../stage'
import {environment} from '../background'
import {Batch,addMesh,group} from '../geometry'
import {keys,smooth,fade,sin,cos,lerp,rgb,mix,PI} from '../math'
import {mountains,birds,mist,ranges} from '../nature'
import {skiff,figure} from '../actors'
import {willow} from '../flora'
import {pagoda} from '../architecture'
import {dust} from '../particles'
import {cloudOcean} from '../skyworks'

export function clouds(){
  const s=environment(new Stage('云中弦音'),false)
  s.colors(0x516a75,0xa9bcb5,0xf9d6a8,0xf3deb9,0x465d6a,0xdcceb9,.043)
  s.u.sunColor.value.set(...rgb(0xf2af72))
  s.u.haze.value=.72;s.u.paper.value=.74;s.u.bloom.value=.12
  const g=group(s.scene)
  const field=cloudOcean(s,g,0x667e82,0xffefd0)
  field.position.y=2.6
  mist(s,g,-6,4.1,51,6.22,0xfff0d7,.54)
  mist(s,g,3,4.72,51,5.1,0xfff0d7,.41)
  mountains(s,g,[...ranges.slice(0,10),[14,1,12,10.52,5],[-7,4,6,8.62,44]])
  const castle=pagoda(s,g,5)
  castle.position.set(-7.16,4.53,-12.34);castle.scale.setScalar(.75)
  mist(s,g,-10.23,4.77,33,3.66,0xefe4cf,.72,3)
  const geese=birds(s,g,11,0x172333,1.27)
  const specks=dust(s,g,920,0xe4bf88,[24,10,20],1.)
  specks.position.y=3.
  s.tick(t=>{
    const f=smooth(114.2,126.6,t)
    s.view(lerp(3.66,-1.92,f),lerp(11.67,6.4,f),lerp(20.65,1.21,f),-3.44,lerp(6.78,7.86,f),-11.31)
    geese.position.set(6.7-10.8*f,7.46+sin(t*.71)*.41,2.48-10*f)
    s.u.sun.value.set(-.194,.131,.088,.9*fade(t,115.64,117.34,123.64,125.48))
    s.u.veil.value=.24*fade(t,112,114,115,117.78)
    specks.material.uniforms.intensity.value=.48
  })
  return s
}

function swallow(s:Stage,g:Stage['scene']|ReturnType<typeof group>,j:number){
  const b=new Batch(),ink=0x172823
  // From the short bill to the narrow rump, the dorsal line stays unbroken.
  b.grid(16,44,(u,v)=>{
    const a=2*PI*u
    const r=keys(v,0,0,.12,.015,.23,.034,.4,.042,.62,.035,.9,.016,1,.009)
    const y=.016+.014*cos(v*PI)+.007*sin(3*PI*v)
    return [r*cos(a),y+.89*r*sin(a),-.279+.473*v,mix(ink,0x4e5042,.46*smooth(.04,-.9,sin(a))),0,0]
  })
  for(const side of [-1,1]){
    b.grid(34,12,(u,v)=>{
      const arch=sin(PI*u),chord=(.146+.015*arch)*(1-u**1.54)
      const lead=-.133-.066*arch+.287*u**2.53
      const a=2*PI*v,f=.5-.5*cos(a)
      const y=.019+.06*arch+.012*sin(PI*f)*arch-.017*f*(1-u)+.009*sin(a)*(1-u**5)
      return [side*(.013+.524*u),y,lead+f*chord,mix(ink,0x526058,f*f*.51),u,f]
    })
    // Rounded quills keep a thin ink stroke even when the tail banks edge-on.
    b.grid(20,8,(u,v)=>{
      const a=2*PI*v,taper=1-u**8
      const x=.013+.178*u**1.28+(.026-.016*u)*taper*cos(a)
      const y=.009+.018*u*u-.012*sin(PI*u)+(.014-.005*u)*taper*sin(a)
      return [side*x,y,.092+.365*u,ink,0,1+u]
    })
  }
  const mesh=addMesh(g,b,material(s,{uniforms:{bird:U(j)},shared:'uniform float bird;',light:0,
    vert:`
      float cycle=(t-136.)*(8.57+.55*bird)+bird*2.67;
      float glide=smoothstep(.18,.86,sin((t-136.)*1.57-bird*1.79));
      float arm=.22+mix(.71,.044,glide)*sin(cycle);
      float wrist=-.17+mix(.93,.073,glide)*sin(cycle-.83);
      float u=tex.x;
      float joint=sat((u-.23)/.51);
      float tip=max(0.,u-.74)+.51*joint*joint*joint*(1.-.5*joint);
      p.x+=sign(p.x)*.524*((u-tip)*cos(arm)+tip*cos(wrist)-u);
      p.y+=.524*((u-tip)*sin(arm)+tip*sin(wrist));
      p.y+=.019*max(0.,tex.y-1.)*sin(.49*cycle);
    `}))
  mesh.scale.setScalar(.89)
  s.tick(t=>{
    mesh.visible=t>=135.8
    mesh.position.set(1.328*(t-143)-.735*j,3.64+1.58*sin((t-137)*.76+j*.28)-j*.46,-.93+2.14*sin(.73*t+j*.21))
    mesh.rotation.set(.28*cos(.76*(t-137)+j*.28),-1.04+.12*sin(t*.77+j),
      .48+.16*cos((t-142)*1.13+j*1.73),'YXZ')
  })
}

export function timekeeper(){
  const s=environment(new Stage('江海更漏'))
  const g=group(s.scene)
  const peaks=mountains(s,g,[
    [-26,-43,43,10.7,113],[4,-47,45,8.53,124],[32,-42,42,14,31],
    [-17,-24,22,10,32,7],[-5,-31,21,7.6,87],[12,-29,18,7.3,5],
    [18,-17,20,10.4,71,9],[-14,-12,14,9.1,93,8]
  ],{jade:.66})
  const boat=skiff(s,g,false,true)
  figure(s,boat,{shade:.51,wind:.54}).position.set(-.57,.285,0)
  boat.scale.setScalar(.61)
  const high=mist(s,g,-17,3.64,58,5.31,0xc1cdc2,.47)
  const low=mist(s,g,-6,.46,40,2.4,0xe7e9da,.39)
  const stream=dust(s,g,840,0xe8cca0,[24,12,19],.34)
  const spring=group(g)
  for(const side of [-1,1]){
    const w=willow(s,spring,27,0x112f28,0x91ae57,128+side)
    w.position.set(side*(side===1?7.51:5.56),6.57,4.21)
  }
  for(let j=0;j<2;j++)swallow(s,g,j)
  // Let each ring recede while the next one is already opening.
  const beats=[125.37,126.67,127.65,129.3,130.68,131.98,132.75,133.97,135.62,137.0,137.98]
  s.tick((t,a)=>{
    const dawn=smooth(135.46,140.39,t),night=fade(t,125.74,131.09,134.53,139.82)
    s.view(keys(t,124,-1.5,134,1.15,141,-1.18,150,1.71),2.37+.29*cos(t*.46),keys(t,124,19.1,133,16.02,139,13.56,151,16.4),
      0,3.26-.82*dawn,0,37)
    spring.position.y=(1-dawn)*6.8
    boat.position.set(lerp(-14.21,1.44,smooth(125.21,145,t)),.016*sin(t*1.61),-.61)
    boat.rotation.y=.29
    const u=s.u
    u.ring.value.w=u.echo.value.w=0
    beats.forEach((when,i)=>{
      const age=t-when
      if(age<0||age>=1.92)return
      const ring=i%2?u.echo:u.ring
      ring.value.set(.86*sin(2.45*i)+.53,1.17+.47*cos(i*2.08),age*1.87,
        (.25+.07*sin(i*.94))*fade(age,0,.18,.87,1.92))
    })
    s.colors(mix(mix(0x9b8181,0x94b9af,dawn),0x1e3242,night),mix(mix(0xe6b497,0xfce8bc,dawn),0x455f6d,night),
      mix(0xffddad,0x9aaaa9,night),mix(0xffead2,0x9caaaf,night),mix(0x59857e,0x193342,night),
      mix(0xefe1c6,0x657c83,night),.031)
    peaks.material.uniforms.night.value=.74*night
    // Only the shared sky paints the disc. Move to the next bank while hidden in mist.
    const moon=fade(t,128.81,129.56,135.58,136.67)
    const day=fade(t,125.48,126.61,127.74,129.01)
    const silver=fade(t,129.46,130.29,134.98,136.03)
    const sunrise=fade(t,136.5,137.68,148.56,149.74)
    const x=keys(t,125,-.23,129.01,-.158,129.46,.146,133,.214,136.03,.265,136.5,-.25,146,-.19)
    const y=keys(t,125,.258,129.01,.128,129.46,.183,132,.267,134,.278,136.19,.146,141,.26,150,.294)
    u.sun.value.set(x,y,.084-.017*moon,.931*day+.97*silver+.93*sunrise)
    u.sunColor.value.set(...mix(mix(0xd27452,0xd96540,dawn),0xe4e7d9,moon))
    u.moon.value=moon
    u.stars.value=.29*night
    u.haze.value=.56+.12*night
    u.surf.value.set(.19+.14*dawn,.85,.06,.44)
    u.bloom.value=.098
    u.paper.value=.81-.23*night
    high.material.uniforms.opacity.value=.23+.26*night
    low.material.uniforms.opacity.value=.19+.36*dawn
    stream.material.uniforms.intensity.value=.26+.19*a.chime
  })
  return s
}
