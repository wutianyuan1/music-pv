import * as T from 'three'
import {Stage,material,U} from '../stage'
import {environment} from '../background'
import {Batch,addMesh,group} from '../geometry'
import {keys,smooth,fade,sin,cos,mix,fbm} from '../math'
import {mist} from '../nature'
import {points} from '../particles'

// The banks taper on alternate sides, leaving a winding channel to the horizon.
function dunes(s:Stage,g:T.Object3D){
  const sand=new Batch()
  const layers=[
    [-63,8.2,0,0,0xb89483,0xeac498],[-48,6.7,2.8,0,0xae8581,0xe6be92],
    [-37,5.6,5.3,0,0x9c7773,0xefc494],[-28,4.8,1.3,-1,0x926e73,0xdca375],
    [-21,4.25,5.9,1,0x836469,0xe6ae7b],[-14,3.9,2.4,-1,0x7c6268,0xd7a47a],
    [-8,3.3,5.2,1,0x695760,0xc59168],[-4,2.95,1.7,-1,0x635663,0xbd8767]
  ]
  const ridge=(x:number,i:number)=>{
    const [,h,a,side]=layers[i]
    const u=x/(h+1.5)
    const end=side?smooth([0,0,0,-6,-3,2,4,7][i],12+i,x*side):1
    const top=.78+.27*sin(1.24*u+a)+.12*cos(2.51*u+a*.63)+.19*sin(.76*u-2*a)
    return h*(top+.074*fbm(x*.21,a,4))*end
  }
  for(const [i,[z,h,a,,shadow,light]] of layers.entries()){
    sand.grid(322,26,(u,v)=>{
      const x=(u-.5)*(35-z*1.82),k=x/(h+1.5)
      const r=ridge(x,i)
      const curve=sin(k*1.37+a)+.5*sin(k*2.06-a)
      const y=r*(.17*v+.83*v**(1.38+.52*cos(k+a)))-.19
      const run=(1-v)*(1-v)*(.76+.23*curve)*h
      const lee=.46+.36*sin(k*1.46+a+.94*(1-v))+.14*cos(2.72*k+a+v*1.91)
      const c=mix(shadow,light,.02+.76*smooth(.26,.72,lee)+.18*v)
      return [x+run*.94,y,z+h*.36*curve+1.47*run,c,u,v]
    })
  }
  addMesh(g,sand,material(s,{light:0,mist:.68,frag:`
    float dune=fbm(loc.xz*vec2(.36,1.71)+tex.y*.77);
    float grit=fbm(loc.xy*vec2(3.,17.)+2.*dune);
    float striae=sin(27.*loc.y+2.3*loc.x+8.*dune+1.2*grit);
    c*=.782+.107*tex.y+.128*dune+.144*grit+.034*striae*smoothstep(.28,.58,grit);
    float haze=gauss((loc.y-.31+.39*(dune-.5))*.83);
    c=mix(c,fog.rgb,.38*haze+.084*(1.-tex.y));
  `}))
  // A single thread of smoke on the right ridge. Its foot stays on the sand.
  const x=10.4,i=4,[z,h,a]=layers[i],k=x/(h+1.5)
  const plume=addMesh(g,new Batch().grid(1,1,(u,v)=>[(u-.5)*7,v*8.1,0,0x62555a]),
    material(s,{alpha:true,light:0,mist:.16,frag:`
      float f=tex.y;
      vec2 q=loc.xy*vec2(1.1,.81)-vec2(.034*flow,.31*flow);
      float curl=fbm(q);
      float dust=fbm(2.2*q+curl*2.1);
      float trail=loc.x-f*f*(1.64+.39*sin(.51*t))+(curl-.49)*(1.04+1.7*f)+.07*sin(loc.y*3.-flow*1.22);
      float width=(.083+.396*f)*(.71+.64*dust);
      alpha=(gauss(trail/width)+.31*gauss(trail/(2.2*width)))*(.191+.207*dust)
        *smoothstep(.0,.079,f)*(1.-smoothstep(.29,.95,f));
    `}),1)
  plume.position.set(x,ridge(x,i)-.43,z+h*.36*(sin(k*1.37+a)+.5*sin(k*2.06-a))+.22)
}

// Two long brush strokes at different depths. Silvery hairlines travel with
// the same rolling front as the ink, and break where the brush runs dry.
function longWind(s:Stage,g:T.Object3D){
  const gust=U(0)
  for(const [i,z] of [-43,-22].entries()){
    const stroke=new Batch().grid(168,12,(u,v)=>[(u-.5)*(i?63:94),(v-.5)*(i?10.5:16),z])
    const m=material(s,{light:0,mist:0,alpha:true,shared:'uniform float gust,layer;',uniforms:{gust,layer:U(i)},
      vert:`
        float u=tex.x,phase=(t-82.)*.26;
        float dip=.63+.078*sin(phase);
        float crest=.316+.09*cos(.71*phase);
        float lift=4.35*gauss((u-crest)*5.1)-4.05*gauss((u-dip)*5.74);
        float drift=sin(7.*u+phase)+1.19*sin(3.*u+.73*phase);
        float taper=.82+.26*sin(12.1*u+phase)-.13*cos(27.*u+.54*phase);
        float high=16.45+lift+1.39*drift;
        float low=9.2+3.2*gauss((u-.37)*7.)+1.4*sin(7.4*u-phase*.6)+4.76*u;
        p.y=p.y*taper+mix(high,low,layer);
        p.y+=.42*gust*sin(14.5*u+phase)+.36*sin(1.2*phase+.13*p.x+tex.y);
        p.z+=2.1*cos(7.*u+phase);
      `,
      frag:`
        vec2 q=vec2(tex.x*11.3-flow*.19,tex.y*3.1+layer*13.);
        float wash=fbm(q+vec2(.0,2.7*fbm(q*.68+15.)));
        float dry=fbm(q*vec2(2.13,3.87)+wash*4.1);
        float w=tex.y-.5+.56*(wash-.5)+.129*(dry-.5);
        float grainy=fbm(q*vec2(3.,14.)+vec2(0.,7.*w+.75*wash));
        float weight=smoothstep(.34,.77,.54*wash+.29*dry+.17*grainy);
        float broken=fbm(vec2(tex.x*16.4-flow*.26,layer*5.+tex.y*1.9));
        float left=gauss((tex.x-.18-.054*sin(t*.21))*5.6);
        float right=gauss((tex.x-.684+.11*cos(t*.16))*5.4);
        float gap=mix(.26+.74*right,.86*left+.13*right,layer);
        float fade=smoothstep(0.,.15,min(tex.y,1.-tex.y))*smoothstep(.01,.22,min(tex.x,1.-tex.x));
        float silk=tex.y-.53+.081*sin(11.*tex.x-.36*flow+layer*2.3)+.033*sin(tex.x*16.+.26*flow);
        float tip=gauss((tex.x-.57-.12*sin(.34*flow+layer*4.))*4.1);
        float width=max(.0021,fwidth(silk)*.53);
        float line=gauss(silk/width)+.71*gauss((silk-.075-.048*sin(7.*tex.x+.2*flow))/width)
          +.47*gauss((silk+.054+.035*sin(13.*tex.x+.29*flow))/width);
        float hair=line*tip*(.42+.58*grainy)*gust*(1.-.81*layer)*smoothstep(.18,.53,broken);
        float ink=weight*(.67*gauss(w*3.69)+.33*gauss(w*7.1))*smoothstep(.16,.73,grainy+.27*dry)*gap;
        c=mix(vec3(.26,.32,.35),vec3(.49,.365,.339),wash);
        c=mix(c,vec3(.998,.898,.697),sat(2.4*hair));
        alpha=fade*(ink*(.38+.58*gust)*(.32+.96*broken)+.77*hair);
      `})
    addMesh(g,stroke,m,2+i).frustumCulled=false
  }
  const pollen=points(s,g,1050,{ink:true,seed:853,vertex:`
    float u=fract(seed.x+flow*(.033+.018*seed.z));
    p=vec3(36.*u-18.,seed.y*6.3+1.12+1.38*sin(6.*u-.3*flow),seed.z*14.-11.);
    p+=curl(p*.32+flow*.11)*.39;
    c=mix(vec3(.52,.41,.34),vec3(1.,.929,.72),seed.w);
    a=sin(PI*u)*(.18+.47*seed.y)*seed.w;
    size=.76+3.7*pow(seed.z,7.);`})
  s.tick((t,a)=>{
    gust.value=keys(t,82,.23,86,.89,89,.44,93,.96,98,.38,103,.85,108,.59,111,.99,116,.12)*(.88+.21*a.vocal)
    pollen.material.uniforms.intensity.value=gust.value
  })
}

export function tides(){
  const s=environment(new Stage('松香大漠'))
  const g=group(s.scene)
  dunes(s,g)
  longWind(s,g)
  const high=mist(s,g,-19,3.36,76,8.31,0xf4d3af,.66,4)
  const low=mist(s,g,-6,1.02,56,4.18,0xf4dbbd,.52,5)
  mist(s,g,1.6,.48,34,2.16,0xd8c4ad,.34,6)
  s.tick((t,a)=>{
    const sweep=smooth(82,116,t)
    const x=keys(t,82,-2.8,91,1.46,98,2.01,106,-1.43,116,.47)
    const y=keys(t,82,4.51,89,3.21,96.4,2.86,104,3.16,110,2.27,117,9.56)
    const z=keys(t,82,23.16,90,16.46,96,14.81,104,12.29,111,16.15,117,21.7)
    const cy=keys(t,82,5.87,89.5,2.77,96.4,3.21,105,2.6,110,3.11,117,7.87)
    s.view(x,y,z,.65*sin(.26*t),cy,-1.8,38.2-.33*a.rms)
    const dusk=fade(t,84,96,104,116.48),clear=fade(t,82.24,91.4,111.59,116.86)
    const tide=keys(t,82,.21,89,.45,91.5,.91,95,.52,100,.82,105,1.,109,.73,112,.93,117,.39)
    s.colors(mix(0x708686,0x876b70,dusk),mix(0xead0af,0xe8a17d,dusk),0xffdfae,
      mix(0xf7e4c6,0xf2c493,dusk),mix(0x467372,0x27595a,dusk),mix(0xecd9c1,0xeec4a0,dusk),.015+.033*(1.-clear))
    s.u.haze.value=.53+.17*(1.-clear)
    s.u.paper.value=.82
    s.u.sun.value.set(-.333+.148*sweep,.206-.076*sweep,.087+.016*dusk,.966*fade(t,82.4,84.6,113.8,115.64))
    s.u.sunColor.value.set(...mix([1.015,.68,.408],[1.09,.866,.59],dusk))
    s.u.surf.value.set(.26+.245*tide,.73,.05,.29)
    s.u.swell.value=tide*(.86+.23*a.bass)
    s.u.bloom.value=.127
    s.u.edgeDark.value=.126
    s.u.veil.value=.19*(1.-clear)
    high.material.uniforms.opacity.value=.28+.68*(1.-clear)
    low.material.uniforms.opacity.value=.39+.49*(1.-clear)
    const age=t-89.28
    s.u.ring.value.set(-1.1,2.57,age*1.84,.38*fade(age,0,.47,1.18,3.26))
  })
  return s
}
