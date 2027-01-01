import {Stage,U,material,card} from '../stage'
import {environment} from '../background'
import {Batch,addMesh,group} from '../geometry'
import {PI,TAU,keys,fade,smooth,sin,cos,random,rgb,mix,lerp} from '../math'
import {skiff,figure} from '../actors'
import {birds} from '../nature'
import {plum} from '../plum'
import {dust,points} from '../particles'
import {affection,feibai,splatter} from '../brush'

function boundary(s:Stage,g:ReturnType<typeof group>){
  const b=new Batch()
  const r=random(184)
  for(let j=0;j<7;j++){
    const R=3.62+r()*.41
    b.grid(290,1,(u,v)=>{
      const a=u*TAU,w=R+v*(j===0?.071:.02)+.022*sin(a*8.+j)
      return [cos(a)*w,.022+.038*j,sin(a)*w,rgb(j===0?0xb36e13:0xd19824)]
    })
  }
  const ring=addMesh(g,b,material(s,{light:0,alpha:true,mist:0,shared:'uniform float opacity;',uniforms:{opacity:U(0)},
    frag:`alpha=opacity*(.65+.35*sin(tex.x*31.+t));c+=.87*vec3(1.,.71,.21)*gauss((tex.x-fract(.81*t))*12.);`
  }),8)
  const sparks=points(s,g,18000,{ink:true,vertex:`
    float u=seed.x*TAU,age=t-226.23;
    float burst=max(.0,age+.26*seed.y);
    float R=(3.7+seed.w*.23)*smoothstep(222.8,226.06,t)+burst*seed.y*3.3;
    p=vec3(cos(u)*R,.06+.16*seed.y+burst*seed.z*4.,sin(u)*R);
    p+=curl(p+flow)*(.025+burst*.47);
    c=mix(vec3(.57,.263,.013),vec3(1.83,1.07,.16),seed.y);
    a=seed.w*smoothstep(223.1,224.3,t)*(1.-smoothstep(.91,2.7,burst));
    size=(1.3+4.8*pow(seed.z,4.))*(1.+.61*burst);
  `})
  s.tick(t=>{
    ring.visible=sparks.visible=t>222.83
    ring.scale.setScalar(smooth(222.8,226.06,t))
    ring.material.uniforms.opacity.value=fade(t,222.82,223.7,226.33,226.91)
  })
}

export function white(){
  const s=environment(new Stage('墨尽飞白'),false)
  s.audioZoom=0
  s.colors(0xefeada,0xfefcf1,0xfffaf0,0xfffbec,0xffffff,0xfbf9ed,0)
  s.u.haze.value=.07;s.u.sun.value.w=0;s.u.paper.value=1.03
  s.u.bloom.value=.021;s.u.edgeDark.value=.053
  const g=group(s.scene)
  const boat=skiff(s,g,true)
  const poet=figure(s,boat,{ink:true,wind:1.41})
  poet.position.set(.12,.31,0);poet.scale.setScalar(.84)
  const birds1=birds(s,g,7,0x192124,.92)
  const tr=plum(s,g,97,[0x0b0e0c,0x772622,0xbd4233],true)
  tr.g.position.set(-12.18,3.72,-2.71)
  tr.g.rotation.z=-1.06;tr.g.scale.set(1.54,1.64,1.54)
  const starts=[200.259,205.714,211.649,218.764,228.5]
  const brushA=feibai(),brushB=feibai(215,false)
  const strokes=Array.from({length:6},(_,i)=>{
    const brush=card(s,g,i%2?brushA:brushB,26-i*2.04,5.39-i*.42,{
      mist:0,shared:'uniform float progress;',uniforms:{progress:U(0)},frag:`
        float grainy=fbm(tex*vec2(14.,27.));
        float k=1.-smoothstep(progress-.11,progress+.21,tex.x+grainy*.13);
        alpha*=k;
      `},i<4?-2:8)
    return brush
  })
  const spots=card(s,g,splatter(),8.34,8.34,{mist:0},5)
  const second=card(s,g,splatter(22),7.6,7.6,{mist:0},5)
  const words=['物','事','人','念'].map((_,i)=>{
    const mark=card(s,g,affection(i),8.34,8.34,{
      mist:0,shared:'uniform float progress;',
      uniforms:{progress:U(0)},frag:`
        float grainy=fbm(tex*vec2(29.,18.));
        float l=.79*(1.-tex.y)+.36*tex.x+.25*(grainy-.45);
        float k=1.-smoothstep(progress-.081,progress+.163,l);
        c=mix(c,vec3(.34,.26,.21),.22*grainy);
        alpha*=k;
      `
    },4)
    return mark
  })
  const glass=new Batch(),r=random(152)
  for(let i=0;i<89;i++){
    const x=(r()-.5)*9.91,z=(r()-.5)*2.64,w=1.11*r()**2+.019
    glass.silk(6,u=>[x+(u-.5)*w,-.161,z+.021*sin(u*3.31+i)],u=>[0,.014*sin(u*PI),.052*sin(u*PI)],mix(0x364340,0xdfd7bd,r()))
  }
  const shadow=addMesh(g,glass,material(s,{alpha:true,light:0,vert:'p.x+=sin(loc.z*9.+t*.87)*.12;',frag:'alpha=.44;'}),1)
  const sparks=dust(s,g,2600,0xbd6a1a,[22,12,11],.49,true)
  const dusting=points(s,g,1600,{ink:true,vertex:`
    float age=fract(seed.x+flow*.068);
    p=vec3(-14.+age*25.,1.6+sin(age*3.21+1.)*1.06+seed.y*2.44+(1.-age)*3.,seed.z*7.-3.);
    p+=curl(p*.27+vec3(t*.2,.0,sin(t)))*seed.y;
    size=1.61+pow(seed.w,16.)*11.7;
    c=vec3(.11,.121,.109);
    a=seed.w*(.51+.46*sin(seed.y*71.+t*.8));`,
    frag:'alpha*=1.-smoothstep(.18,.39,length(coord*vec2(1.31,.87)));'})
  const circle=group(g)
  boundary(s,circle)
  s.tick(t=>{
    const i=t<starts[1]?0:t<starts[2]?1:t<starts[3]?2:3
    const elapsed=t-starts[i],length=starts[i+1]-starts[i]
    const f=elapsed/length
    const surge=fade(t,218.84,223.7,225.16,228.81)
    const close=fade(t,224.91,226.86,228.44,229.3)
    const x=lerp(-3.66,-1.65,smooth(199.94,222.18,t))+1.65*smooth(224.91,229.8,t)
    s.view(.2+.87*sin(t*.29),3.51+close*2.31,15.81+.21*sin(t*.25),0,2.32-.76*close)
    boat.rotation.y=.192+.24*sin(t*.47)
    boat.position.set(x,.053+.061*sin(t*1.31),2.09)
    circle.position.copy(boat.position)
    shadow.position.set(x,.115,2.1)
    birds1.position.set(-9.1+.32*(t-200.),5.08+.48*sin(t*.33),-2.14)
    tr.progress.value=keys(t,199,0,203.74,1.14,209.7,1.14,213.4,.1,218.88,1.05,223.56,1.22)
    tr.alpha.value=keys(t,199,.99,205.3,.88,211,.16,218,.48,223,.14,226.96,0)
    tr.g.rotation.z=-.77+.22*sin(t*.36)
    for(const [j,w] of words.entries()){
      w.visible=i===j
      if(!w.visible)continue
      w.material.uniforms.progress.value=1.37*smooth(-.51,1.51,elapsed)
      w.material.uniforms.opacity.value=(1.-smooth(length-.76,length,elapsed))*(1.-.82*close)
      const push=smooth(0,1,f)
      w.position.set(2.7,3.03-.24*surge-1.33*close,-3.41+1.66*push+.94*surge)
      w.scale.setScalar(.95+.076*j-.069*push)
    }
    const k=smooth(199.69,201.09,t)
    for(const [j,m] of strokes.entries()){
      const front=j>=4,age=t-199.8
      const times=[0,0,6.,11.,19.7,21.54]
      m.visible=age>times[j]-.13
      m.material.uniforms.progress.value=1.21*smooth(times[j],times[j]+1.62,age)
      m.material.uniforms.opacity.value=([.17,.59,.12,.17,.43,.44][j]+.09*surge)*(1.-close*.82)
      m.rotation.z=[.48,.19,-.35,-.36,.71,.24][j]+.043*sin(t*.48+j)
      m.position.set([-6.32,-6.42,3.77,-8.23,4.97,-5.93][j]+.58*cos(t*.42+j),[3.11,.67,5.48,5.99,.16,6.8][j],front?3.53:-4.36)
    }
    spots.position.set(-5,.58,-1.16);second.position.set(4.27,1.04,-1.6)
    spots.material.uniforms.opacity.value=k*(.46+.48*surge)
    second.material.uniforms.opacity.value=.16+.58*surge
    sparks.material.uniforms.intensity.value=.57+surge*.48
    dusting.material.uniforms.intensity.value=.37+surge*.61
  })
  return s
}
