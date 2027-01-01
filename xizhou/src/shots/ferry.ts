import {Stage,material} from '../stage'
import {environment} from '../background'
import {Batch,addMesh,group} from '../geometry'
import {keys,smooth,fade,sin,random,mix} from '../math'
import {painted,mountains,birds,mist,ranges} from '../nature'
import {skiff,figure,lantern} from '../actors'
import {willow} from '../flora'
import {village,arch,pagoda} from '../architecture'
import {dust,rain} from '../particles'

export function ferry(){
  const s=environment(new Stage('待你桥头'))
  painted(s)
  const g=group(s.scene)
  mountains(s,g,[...ranges.slice(0,9),[-23,-6,15,13,14,9],[21,-8,16,14,178,6]])
  mist(s,g,-19,2.3,55,7.6,0xffebcd,.72)
  mist(s,g,-7,1.61,42,3.16,0xffeecf,.58)
  mist(s,g,1.22,.52,27,1.666,0xffedd5,.66)
  const b=new Batch(),r=random(921)
  for(const side of [-1,1]){
    village(s,g,4,false,81+side).position.set(side*9.14,.25,-7.6)
    village(s,g,7,false,84+side).position.set(side*10.37,1.39,-11.78)
    const front=village(s,g,3,false,31+side)
    front.rotation.y=-side*1.21;front.position.set(side*9.76,.14,-.45)
    const tower=pagoda(s,g,side<0?5:3)
    tower.position.set(side*6.17,.07,-13.74)
    tower.scale.setScalar(side<0?.927:1.131)
    const near=pagoda(s,g,1)
    near.position.set(side*7.83,.35,3.3);near.scale.setScalar(.83)
    b.box(side*10.32,-.098,-.72,6.69,.8,12.7,0x645a43)
    b.box(side*10.28,-.08,-8,14.41,.91,5.81,0x625e51)
    b.box(side*10.76,.27,-11.95,16.44,2.1,4.91,0x675b48)
    for(let j=0;j<5;j++){
      b.box(side*(6.76+.12*j),-.19+j*.111,.09,.46,.144,8.9,0x626f5e)
      lantern(s,g,.126).position.set(side*(4.29+j*1.18),1.27,-5.03)
    }
    for(let i=0;i<19;i++){
      const x=side*(7.24+r()*4.7)
      const z=r()*8.-3.56
      b.ellipsoid(x,.22,z,.37+r()*.86,.28+r()*.4,.43+r()*.61,mix(0x68764b,0x444531,r()),8,5)
    }
    const vine=willow(s,g,17,0x1f3533,0x768648,886+side)
    vine.position.set(side*8.69,6.79,5.14)
  }
  addMesh(g,b,material(s,{light:.46,frag:'c*=.72+.42*fbm(world.xy*vec2(3.,12.));'}))
  const bridge=arch(s,g)
  const poet=figure(s,bridge,{wind:.96,shade:.44})
  poet.rotation.y=-.47;poet.scale.setScalar(.825)
  poet.position.set(.4,2.58,.31)
  const boat=skiff(s,g,false,true)
  boat.scale.setScalar(.69)
  const birds1=birds(s,g,12,0x2f302c,.79)
  const glow=dust(s,g,2249,0xffb847,[26,13,21],.4)
  const fronds=willow(s,g,24)
  fronds.position.set(-6.71,8.36,5.61)
  const drops=rain(s,g)
  s.tick((t,a)=>{
    const sweep=smooth(69,78.2,t),launch=smooth(79.32,84.15,t)
    const x=keys(t,50,-3.2,58,-6.55,67,-5.07,75,2.92,79.8,1.68,84,-1.26)
    const y=keys(t,50,3.31,56,4.67,62.95,6.62,69,4.26,74.41,2.31,79.8,3.68,84.2,10.93)
    const z=keys(t,50,9.49,59,7.3,66,15.72,72,16.5,77.56,10.43,81.46,4.29,84,-2.12)
    const tx=keys(t,50,-7.9,57,-7.18,65,-2.38,74,-.34,78.51,.44,84,1.39)
    const ty=keys(t,50,2.38,58,2.22,65,2.1,72,2.87,77,2.74,80,3.62,84,14.93)
    const tz=keys(t,50,-5.89,59,-5.31,66,-1.24,77,.0,80,-1.21,84,-12)
    s.view(x,y,z,tx,ty,tz,37.8+.8*launch)
    boat.position.set(keys(t,50,-3.29,70,-2.9,81,3.65),.016*sin(t*1.34),3.11+.56*sin(t*.17))
    boat.rotation.y=-.43+.26*sin(t*.34)
    birds1.position.set(-4.+(t-53)*.46,6.92+sin(t*.34),-8.8)
    const sun=smooth(53,66,t)
    s.u.sun.value.set(-.31+.37*sun,.239+.065*sun,.095,.85*fade(t,51.6,53.68,79.32,82.4))
    s.u.zenith.value.set(...mix(0xe0d3ae,0xbb896c,sun))
    s.u.middle.value.set(...mix(0xf9eac2,0xf1d6ac,sun))
    s.u.edge.value.set(...mix(0xffebbb,0xf9dfb2,sun))
    s.u.cloud.value.set(...mix(0xffeac5,0xffedc0,sun))
    s.u.fog.value.set(...mix(0xf4dfc5,0xf3d8af,sun),.043-.019*sweep)
    s.u.sunColor.value.set(1.02,.623+.221*sun,.366+.214*sun)
    s.u.ocean.value.set(.157,.299,.302)
    s.u.paper.value=.82-.16*launch
    s.u.haze.value=.71
    s.u.bloom.value=.115+.05*sun
    s.u.veil.value=.32*launch
    s.u.surf.value.set(.42,.91,.21,.79)
    glow.material.uniforms.intensity.value=.39+.21*a.chime
    drops.visible=t<57;drops.material.uniforms.intensity.value=smooth(57,50,t)
    fronds.position.y=7.86+3.14*fade(t,52,55,61,65)+4*smooth(66,71,t)
  })
  return s
}
