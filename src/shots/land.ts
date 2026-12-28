import {Stage,U} from '../stage'
import {environment} from '../background'
import {group} from '../geometry'
import {keys,sin,smooth,fade,random,lerp,cos,mix} from '../math'
import {painted,mountains,birds,mist,ranges} from '../nature'
import {skiff,figure} from '../actors'
import {lotuses,willow} from '../flora'
import {dust,rain} from '../particles'

export function valley(){
  const s=environment(new Stage('纸上西洲'))
  painted(s)
  const g=group(s.scene)
  const lift=U(0)
  mountains(s,g,ranges,{lift})
  const fog=mist(s,g,-7,1.66,37,3.5,0xffedd7,.7)
  mist(s,g,-1,.47,25,1.9,0xfaf3df,.62)
  const flock=birds(s,g,12,0x162520,.96)
  const rainCurtain=rain(s,g)
  const mistDust=dust(s,g,1430,0xfbb648,[23,10,17],.34)
  const boat=skiff(s,g,false,true)
  const maiden=figure(s,boat,{female:true,parasol:true,shade:.09,wind:1.18})
  maiden.position.set(-.22,.295,0)
  maiden.rotation.y=-.29
  const lotusField=group(s.scene)
  const r=random(745)
  const field:number[][]=[
    [-2.91,.36,3.6,.47],[-3.3,.58,3.9,.36],[-2.46,.22,3.63,.27],
    [2.98,.38,3.53,.63],[2.25,.18,3.86,.3],[3.86,.39,4.42,.44],
    [.79,.15,4.51,.29],[4.9,.65,2.6,.42],
    [-4.9,.31,1.03,.5],[-5.26,.52,2.6,.6],[-.84,.34,5.28,.32]
  ]
  for(let j=0;j<27;j++){
    field.push([(j%2?1:-1)*(3.5+r()*6),.056+.34*r(),r()*9-5.6,.24+r()*.29])
  }
  lotuses(s,lotusField,field)
  const fronds=willow(s,g,21,0x152f2c,0x81955a)
  fronds.position.set(-7.4,7.1,4.3)
  const farBoat=skiff(s,g,true,false,.038)
  farBoat.position.set(4.82,0,-9)
  farBoat.scale.setScalar(.57)
  figure(s,farBoat,{shade:.62,wind:.45}).position.set(.6,.285,0)
  s.tick((t,a)=>{
    const spring=smooth(15.15,21.7,t),arrive=smooth(23,31.6,t)
    const rain=fade(t,40,46,50,52)
    const x=keys(t,14,-2,21,1.9,27,3,38,-1.86,45,1.9,53,-4.62)
    const y=keys(t,14,5.3,23,4.76,28,2.71,37,1.86,43,2.03,53,3.3)
    const z=keys(t,14,18.9,24,15.5,32,11.36,37.9,8.4,43,12.62,52,14.1)
    const ty=keys(t,14,3.26,22,2.78,27,2.55,32,2.47,38,2.06,43,2.32,52,2.75)
    const pan=keys(t,14,.9,27,-1.53,33,.16,39,.56,46,-.41,52,1.1)
    s.view(x,y+.058*sin(t*.69),z,pan,ty)
    lift.value=.06+.31*spring+.63*smooth(25.94,31.48,t)
    boat.position.set(lerp(-13,-.71,smooth(23.51,31.69,t))+1.35*smooth(32,48,t),
      .022*sin(t*1.89)+.016*a.bass,-.7+.76*sin(t*.29))
    boat.rotation.y=.24+.21*sin(t*.23)
    boat.rotation.x=.018*sin(t*1.4)
    boat.rotation.z=.009*cos(t*1.44)
    boat.visible=t>23.5
    farBoat.position.set(keys(t,14,-4.8,21,.68,29,4.46,38,7.61,51,2.7),.027*sin(t*1.78),keys(t,14,4,18,3.3,31,-9))
    farBoat.rotation.y=.21+.42*fade(t,17,24,27,33)
    farBoat.scale.setScalar(lerp(1.03,.57,smooth(20,31,t)))
    lotusField.scale.y=.001+smooth(23.8,30.9,t)
    lotusField.position.y=-1.2*(1.-smooth(23.9,28.2,t))
    lotusField.visible=t>24
    fronds.position.y=7.35+5*(1.-arrive)
    flock.position.set(9-12*smooth(15,52,t),3.5+2.14*lift.value+.26*sin(t*.41),-9)
    fog.material.uniforms.opacity.value=.64+.41*rain
    rainCurtain.material.uniforms.intensity.value=1.34*rain
    rainCurtain.visible=rain>.001
    mistDust.material.uniforms.intensity.value=.41+.58*a.chime
    s.u.sun.value.set(.242+.032*sin(t*.143)-.12*fade(t,20,26,28,32),.143+.167*arrive,.096-.024*arrive,
      (.87-.81*rain)*fade(t,14.78,16.29,49.96,51.6))
    s.u.sunColor.value.set(...mix(0xdb6739,0xc69d6e,rain))
    s.u.haze.value=.53+rain*.51
    s.u.fog.value.set(...mix(0xf4ead1,0xc4d3cb,rain),.038+.023*rain)
    s.u.surf.value.set(.41+.19*rain,.82,.03,.54)
    s.u.veil.value=.18*(1.-spring)+.059*rain
    s.u.paper.value=.88+.08*(1.-spring)
  })
  return s
}
