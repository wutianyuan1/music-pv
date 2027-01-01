import * as T from 'three'
import { type XYZ,type Color,TAU,sin,cos,rgb,v3,lerp } from './math'

export type Vertex = [number,number,number,Color?,number?,number?]
type Field = (u:number,v:number)=>Vertex
type Path = (u:number)=>XYZ
type Scalar = number | ((u:number)=>number)
const val=(v:Scalar,u:number)=>typeof v==='number'?v:v(u)
const toFloat=(data:number[],size:number)=>new T.Float32BufferAttribute(data,size)

// One indexed mesh for the many small roof tiles, strips of silk or branches in a shot.
export class Batch {
  p:number[]=[]
  c:number[]=[]
  idx:number[]=[]
  uv:number[]=[]
  vertex(a:Vertex,u=0,v=0) {
    this.p.push(a[0],a[1],a[2])
    const color=rgb(a[3]??0xffffff)
    this.c.push(color[0],color[1],color[2])
    this.uv.push(a[4]??u,a[5]??v)
  }
  grid(nx:number,ny:number,pt:Field) {
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny
      const n=this.p.length/3
      this.vertex(pt(u,v),u,v)
      if(i*j) this.idx.push(n-nx-2,n-nx-1,n,n-nx-2,n,n-1)
    }
    return this
  }
  quad(a:Vertex,b:Vertex,c:Vertex,d:Vertex) {
    const n=this.p.length/3
    this.vertex(a);this.vertex(b,1);this.vertex(c,1,1);this.vertex(d,0,1)
    this.idx.push(n,n+1,n+2,n,n+2,n+3)
    return this
  }
  tri(a:Vertex,b:Vertex,c:Vertex){
    const n=this.p.length/3
    this.vertex(a);this.vertex(b,1);this.vertex(c,.5,1)
    this.idx.push(n,n+1,n+2)
    return this
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,col:Color) {
    const p=(i:number,j:number,k:number):Vertex=>[x+w*i*.5,y+h*j*.5,z+d*k*.5,col]
    for(const s of [-1,1]){
      this.quad(p(-s,-1,s),p(s,-1,s),p(s,1,s),p(-s,1,s))
      this.quad(p(s,-1,s),p(s,-1,-s),p(s,1,-s),p(s,1,s))
      this.quad(p(-1,s,s),p(1,s,s),p(1,s,-s),p(-1,s,-s))
    }
    return this
  }
  ellipsoid(x:number,y:number,z:number,w:number,h:number,d:number,col:Color,n=10,m=6) {
    return this.grid(n,m,(u,v)=>{
      const a=u*TAU,l=(v-.5)*Math.PI
      return [x+cos(a)*cos(l)*w,y+sin(l)*h,z-sin(a)*cos(l)*d,col]
    })
  }
  tube(num:number,sides:number,path:Path,radius:Scalar,col:Color|((u:number)=>Color)) {
    let last=v3(0,0,1)
    const frames=Array.from({length:num+1},(_,i)=>{
      const t=i/num,p=v3(...path(t))
      const z=v3(...path(Math.min(t+.0001,1))).sub(v3(...path(Math.max(0,t-.0001)))).normalize()
      if(Math.abs(z.dot(last))>.999)last.set(0,1,0)
      const x=last.clone().cross(z).normalize()
      const y=z.clone().cross(x).normalize()
      last=y
      return {p,x,y,r:val(radius,t),c:typeof col==='function'?col(t):col}
    })
    return this.grid(sides,num,(a,t)=>{
      const {x,y,p,c,r}=frames[Math.round(t*num)],q=r*cos(a*TAU),s=r*sin(a*TAU)
      return [p.x+x.x*q+y.x*s,p.y+x.y*q+y.y*s,p.z+x.z*q+y.z*s,c]
    })
  }
  line(a:XYZ,b:XYZ,width:number,col:Color,n=5,r2=width) {
    return this.tube(1,n,t=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],t=>lerp(width,r2,t),col)
  }
  // Narrow strips, with an explicit direction so a twist changes the glint.
  silk(num:number,path:Path,dir:Path,col:Color|((u:number,v:number)=>Color),across=1) {
    return this.grid(num,across,(u,v)=>{
      const p=path(u),d=dir(u),s=(v-.5)*2
      return [p[0]+d[0]*s,p[1]+d[1]*s,p[2]+d[2]*s,typeof col==='function'?col(u,v):col,v,u]
    })
  }
  geo(normals=true) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',toFloat(this.p,3))
    geo.setAttribute('color',toFloat(this.c,3))
    geo.setAttribute('uv',toFloat(this.uv,2))
    geo.setIndex(this.idx)
    if(normals)geo.computeVertexNormals()
    return geo
  }
}
export function group(parent:T.Object3D,x=0,y=0,z=0) {
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}
export function addMesh(parent:T.Object3D,g:Batch|T.BufferGeometry,m:T.ShaderMaterial,order=0) {
  const mesh=new T.Mesh(g instanceof Batch?g.geo():g,m)
  parent.add(mesh)
  mesh.renderOrder=order
  return mesh
}
export function texture(w:number,h:number,paint:(ctx:CanvasRenderingContext2D,w:number,h:number)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d')!,w,h)
  const tex=new T.CanvasTexture(canvas)
  tex.anisotropy=4
  return tex
}
