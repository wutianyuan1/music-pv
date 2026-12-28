import {Vector3} from 'three'

export const PI = Math.PI, TAU = 2 * PI
export const {sin, cos, pow, sqrt, abs, exp} = Math
export const clamp = (v: number, a=0, b=1) => Math.min(b,Math.max(a,v))
export const lerp = (a:number,b:number,p:number) => a + (b-a)*p
export function smooth(a:number,b:number,t:number) {
  const p=clamp((t-a)/(b-a))
  return p*p*(3-2*p)
}
export const fade = (t:number,a:number,b:number,c:number,d:number) => smooth(a,b,t)*smooth(d,c,t)
export const bell = (x:number,w=1) => exp(-x*x/(w*w))
export function random(seed=1) {
  return () => {
    seed|=0; seed=(seed + 0x6d2b79f5)|0
    let t = Math.imul(seed ^ seed>>>15, 1|seed)
    t ^= t + Math.imul(t ^ t>>>7, 61|t)
    return ((t ^ t>>>14)>>>0)/4294967296
  }
}
const rand=random(778)
const vals=Float32Array.from({length:65536},()=>rand()*2-1)
export function noise(x:number,y=0) {
  const ix=Math.floor(x),iy=Math.floor(y)
  const i=ix+256*iy,u=smooth(0,1,x-ix),v=smooth(0,1,y-iy)
  return lerp(lerp(vals[i&65535],vals[(i+1)&65535],u),
              lerp(vals[(i+256)&65535],vals[(i+257)&65535],u),v)
}
export function fbm(x:number,y:number,octaves=6) {
  let r=0,a=.56
  for(let i=0;i<octaves;i++) {
    r+=a*noise(x,y)
    x=x*2.07+34;y=y*2.01+23;a*=.54
  }
  return r
}
export type XYZ=[number,number,number]
export const v3=(x=0,y=0,z=0)=>new Vector3(x,y,z)
export type Color = number | XYZ
export function rgb(c:Color, a=1):XYZ {
  if(typeof c==='number')return [(c>>16&255)*a/255,(c>>8&255)*a/255,(c&255)*a/255]
  return [c[0]*a,c[1]*a,c[2]*a]
}
export function mix(a:Color,b:Color,p:number):XYZ {
  const m=rgb(a),n=rgb(b)
  return [lerp(m[0],n[0],p),lerp(m[1],n[1],p),lerp(m[2],n[2],p)]
}
// Cosine-smoothed interpolation for a sequence of time/value pairs.
export function keys(t:number, ...ks:number[]) {
  for(let i=2;i<ks.length;i+=2) if(t<ks[i])
    return lerp(ks[i-1],ks[i+1],smooth(ks[i-2],ks[i],t))
  return ks[ks.length-1]
}
