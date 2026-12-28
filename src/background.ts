import * as T from 'three'
import skyFrag from './glsl/sky.frag?raw'
import seaFrag from './glsl/water.frag?raw'
import {Stage,common} from './stage'
export const screenVert='varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}'
export const screen=new T.PlaneGeometry(2,2)
export function environment(s:Stage,water=true) {
  const sky=new T.Mesh(screen,new T.ShaderMaterial({
    uniforms:s.u,vertexShader:screenVert,fragmentShader:common+skyFrag,
    depthWrite:false,depthTest:false
  }))
  sky.frustumCulled=false;sky.renderOrder=-999
  s.sky=sky;s.scene.add(sky)
  if(water) {
    const sea=new T.Mesh(new T.PlaneGeometry(680,680).rotateX(-Math.PI/2),new T.ShaderMaterial({
      uniforms:s.u,
      vertexShader:'varying vec3 w; void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader:common+seaFrag
    }))
    s.water=sea;sea.renderOrder=-500;s.scene.add(sea)
  }
  return s
}
