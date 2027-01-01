import * as T from 'three'
import {Stage,material,U} from './stage'
import {Batch,addMesh} from './geometry'
import {rgb,mix,type Color} from './math'

export function cloudOcean(s:Stage,parent:T.Object3D,deep:Color,tip:Color){
  const geo=new Batch()
  for(let j=0;j<2;j++){
    geo.grid(155,115,(u,v)=>[(u-.5)*122,j*1.54,-66+89*v,mix(deep,tip,j*.12)])
  }
  const m=material(s,{alpha:true,light:0,mist:.66,shared:'uniform vec3 tint;',
    uniforms:{tint:U(new T.Vector3(...rgb(tip)))},
    vert:`
      vec2 q=loc.xz*vec2(.092,.135)+vec2(flow*.031,loc.y*3.);
      float k=fbm(q+vec2(fbm(q*.73),0.));
      p.y+=k*5.96-1.7;
      tex=loc.xz;
    `,frag:`
      vec2 q=tex*vec2(.092,.135)+vec2(flow*.031,loc.y*3.);
      float k=fbm(q+vec2(fbm(q*.73),0.));
      float field=fbm(q*2.1+vec2(k*3.1));
      float grainy=fbm(q*8.+vec2(field*3.1));
      float pattern=field*.42+k*.32+grainy*.26;
      float rim=gauss((pattern-.585)*8.);
      c=mix(c,tint,smoothstep(.22,.84,pattern+.35*(grainy-.3)));
      c+=rim*vec3(.099,.089,.067);
      alpha=smoothstep(.21,.54,pattern)*.96;
    `})
  return addMesh(parent,geo,m,2)
}
