import * as T from 'three'
import {type XYZ,v3,clamp} from './math'
import {U} from './stage'

// Arc-length parametrised centre line shared by the surface, hairlines and GPU sparks.
export function spline(knots:XYZ[]){
  const curve=new T.CatmullRomCurve3(knots.map(p=>v3(...p)),false,'centripetal')
  curve.arcLengthDivisions=2048
  const samples=curve.getSpacedPoints(511)
  const data=new Float32Array(512*4)
  samples.forEach((p,i)=>p.toArray(data,i*4))
  const map=new T.DataTexture(data,512,1,T.RGBAFormat,T.FloatType)
  map.needsUpdate=true
  const length=curve.getLength()
  const rail=U(0)
  const shared=`
    uniform sampler2D pathMap;
    uniform float extent,rail;
    vec3 centre(float t){
      float k=clamp(t/extent,.0,1.)*511.;
      float x=(floor(k)+.5)/512.;
      return mix(texture2D(pathMap,vec2(x,.5)).xyz,texture2D(pathMap,vec2(x+1./512.,.5)).xyz,fract(k));
    }
    mat3 triad(float k) {
      vec3 X=normalize(centre(k+.144)-centre(k-.144));
      vec3 Y=normalize(cross(vec3(.0,.0,1.),X));
      return mat3(X,Y,cross(X,Y));
    }
    vec3 ride(vec3 q){
      float k=clamp(rail+q.x,.0,extent);
      return centre(k)+triad(k)*vec3(rail+q.x-k,q.yz);
    }
  `
  const uniforms={pathMap:U(map),extent:U(length),rail}
  return {shared,uniforms,length,rail,curve,point:(t:number)=>curve.getPointAt(clamp(t/length))}
}
