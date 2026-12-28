import {Stage,U} from '../stage'
import {environment} from '../background'
import {group} from '../geometry'
import {smooth,fade,keys,sin,cos,lerp,mix} from '../math'
import {mountains,mist} from '../nature'
import {skiff,figure} from '../actors'
import {village,pagoda} from '../architecture'
import {dust,points} from '../particles'
import {lanternRiver} from '../palace'

export function towers(){
  const s=environment(new Stage('琉璃金楼'))
  const g=group(s.scene)
  mountains(s,g,[
    [-32,-42,36,24,126],[-11,-51,35,12,124],[12,-48,24,14,87],
    [33,-44,42,26,31],[-20,-23,18,14,65,12],[22,-22,20,17,51,8]
  ],{night:1})
  const main=pagoda(s,g,7,true)
  main.position.set(0,0,-6.86)
  main.rotation.y=.23
  for(const side of [-1,1]){
    const near=pagoda(s,g,side>0?5:4,true)
    near.position.set(side*6.96,.04,side>0?-9.16:-6.31)
    near.scale.setScalar(.89)
    near.rotation.y=side*.14
    for(let i=0;i<3;i++){
      const h=pagoda(s,g,3+i%3,true,false)
      h.position.set(side*(10.17+i*4.81),.03,-17.79-i*2.93)
      h.scale.setScalar(1.+.16*sin(i*2.46+side))
    }
    const pier=pagoda(s,g,3,true)
    pier.position.set(side*12.2,.02,1.3+side*2.29)
    pier.scale.setScalar(.87)
    for(let i=0;i<2;i++){
      const homes=village(s,g,6,true,17+side+i*9)
      homes.position.set(side*(12.24+.68*i),.02,-12.41+i*8.37)
      homes.rotation.y=-side*.23
    }
  }
  // The skyline and its reflection stay anchored while the camera passes
  // through a near bank of vapour, revealing the windows from bottom to top.
  mist(s,g,-20,3.1,73,9.7,0x9bacab,.77)
  mist(s,g,-4.3,1.54,56,4.78,0xb3b9ae,.66,3)
  mist(s,g,-1.1,.61,48,2.59,0x909d9a,.39,3)
  const vapour=mist(s,g,1.7,3.68,55,10.48,0x94acaf,.87,4)
  const gauze=mist(s,g,8.62,4.87,50,17.9,0x9db2b6,.91,5)
  const snow=points(s,g,1880,{ink:true,seed:613,order:6,vertex:`
    float age=fract(seed.y+flow*(.038+.041*seed.z));
    p=vec3(37.*(seed.x-.5),15.6*(1.-age),seed.z*32.-19.);
    p.x+=1.79*age+.6*sin(18.*seed.w+flow*.63);
    p+=curl(.41*p+.34*flow)*.49;
    size=(1.4+4.93*pow(seed.w,4.))*(.41+.78*seed.z);
    c=mix(vec3(.689,.762,.758),vec3(.987,.947,.85),seed.z);
    a=(.27+.57*seed.w)*sin(PI*age);
  `,frag:`alpha*=gauss(length(coord*vec2(1.,.89))*4.36);`})
  const u=s.u
  u.moon.value=1
  u.paper.value=.54
  u.edgeDark.value=.16
  s.tick((t,a)=>{
    const move=smooth(166.5,188.91,t),clear=smooth(168.4,178.52,t)
    const golden=smooth(172.69,187.43,t)
    const x=lerp(-3.74,1.61,move),z=lerp(26.4,14.64,move)
    s.view(x,lerp(3.41,5.34,move),z,.41*cos(t*.17),lerp(5.21,6.1,move),-6.49,41.6)
    s.colors(mix(0x253f50,0x132635,golden),mix(0x486574,0x364f60,golden),
      mix(0xa3b5b5,0xb18264,golden),mix(0x98abae,0x879094,golden),0x1a3540,
      mix(0x95aaaf,0x505a5d,golden),.059-.039*clear)
    u.lamps.value=smooth(169.38,181.73,t)
    u.stars.value=.114+.27*clear
    u.nebula.value=.16*golden
    u.haze.value=.79-.29*clear
    u.sun.value.set(-.36+.052*move,.342,.057,.813*fade(t,168.92,173.69,183.36,187.73))
    u.sunColor.value.set(.904,.917,.856)
    u.surf.value.set(.19,.849,.047,.34)
    u.bloom.value=.13+.08*golden
    u.veil.value=.093*(1.-clear)
    vapour.material.uniforms.opacity.value=.98-.69*clear
    gauze.material.uniforms.opacity.value=.94-.91*clear
    gauze.position.x=lerp(1.5,10.7,clear)
    snow.material.uniforms.intensity.value=(.94+.09*a.chime)*(1.-smooth(176.3,187.64,t))
  })
  return s
}

export function lights(){
  const s=environment(new Stage('萤灯洪流'))
  s.colors(0x0e1d2e,0x243e55,0xaa7155,0x596f80,0x162935,0x4a4850,.026)
  const g=group(s.scene)
  const bridge=group(g)
  mountains(s,bridge,[[-28,-40,32,13,12],[28,-40,32,11,26],[-14,-26,16,8.8,58],[17,-17,14,12,12]],{night:1})
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const town=village(s,bridge,6,true,75+i*side)
      town.position.set(side*12.79,.03,-8.31-i*6.12)
      town.rotation.y=-side*.71
      const tower=pagoda(s,bridge,3+(i+1)%3,true,i===0)
      tower.position.set(side*(9.28+i*2.14)+sin(i)*.51,.01,-6.71-i*6.1)
      tower.scale.setScalar(.86+.19*sin(i))
    }
  }
  mist(s,g,-7.43,1.18,48,3.23,0xe69c6c,.35)
  mist(s,g,-13.9,1.94,64,3.96,0xb19378,.44)
  const boat=skiff(s,g,false,true)
  const poet=figure(s,boat,{wind:1.31,shade:.76})
  poet.position.set(-.88,.33,.0)
  poet.rotation.y=-1.09
  boat.rotation.y=1.09
  const rise=U(0)
  lanternRiver(s,g,rise)
  const dusts=dust(s,g,7600,0xe7b16a,[24,11,28],1.03)
  s.tick((t,a)=>{
    const up=smooth(187.27,189.59,t),end=smooth(196.72,200.43,t)
    rise.value=.17+.83*up
    const k=smooth(187.,200.33,t)
    const y=keys(t,187,1.27,191.71,2.07,197.59,3.31,201,7.93)
    const z=lerp(14.31,10.63,k)
    s.view(lerp(-1.73,1.26,k),y,z,.58*sin(t*.47),2.93+.77*end,-1.,37.86)
    bridge.position.z=-1.28+5.67*k
    boat.rotation.y=.96+.54*k+.064*sin(t*.86)
    poet.rotation.y=-boat.rotation.y-.24
    boat.position.set(-.536+.51*sin(t*.56),.041*sin(t*1.61)+.021*a.bass,1.63-5.32*k)
    boat.rotation.x=.021*cos(t*1.48)
    s.u.paper.value=.43
    s.u.stars.value=.68
    s.u.nebula.value=.55
    s.u.haze.value=.36
    s.u.sun.value.set(.067,.13,.057,.28)
    s.u.sunColor.value.set(.985,.668,.408)
    s.u.surf.value.set(.37,.91,.16,.74)
    s.u.bloom.value=.33+.049*a.rms
    s.u.veil.value=.23*end
    dusts.material.uniforms.intensity.value=.43+.26*a.chime
  })
  return s
}
