import * as T from 'three'
import {texture} from './geometry'
import {type Lyric,lrc,lineAt} from './score'
import {TAU,cos,random,sin,smooth} from './math'
export const title='吹梦到西洲'
export const F={kai:'XizhouKai',cao:'XizhouCao',song:'XizhouSong',xingkai:'XizhouXingkai'}
type Ctx=CanvasRenderingContext2D
export async function loadFonts() {
  const sample=title+'情'+lrc.map(row=>row.text).join('')
  await Promise.all(Object.values(F).map(name=>document.fonts.load('42px '+name,sample)))
  await document.fonts.ready
}
// Centre the actual brush impression, independently of each typeface's em square.
export function glyph(c:Ctx,ch:string,x:number,y:number,size:number,font=F.kai,rotate=0,stretch=1,weight=0) {
  c.save()
  c.font=size+'px '+font+', XizhouKai, XizhouSong, serif'
  c.textAlign='left';c.textBaseline='alphabetic'
  const m=c.measureText(ch)
  const l=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2, b=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  c.translate(x,y);c.rotate(rotate);c.scale(stretch,1)
  if(weight>0){c.lineWidth=size*weight;c.strokeStyle=c.fillStyle;c.lineJoin='round';c.strokeText(ch,l,b)}
  c.fillText(ch,l,b)
  c.restore()
}
export function column(c:Ctx,txt:string,x:number,y:number,size:number,step=size*1.23,font=F.song) {
  Array.from(txt).forEach((ch,i)=>glyph(c,ch,x,y+i*step,size,font))
}
export function seal(c:Ctx,x:number,y:number,w:number,h:number,text:string,ink='#b43722',old=true) {
  c.save();c.translate(x,y);c.rotate(-.038);c.scale(w/100,h/100)
  const r=random(189)
  c.beginPath();c.roundRect(-50,-50,100,100,6)
  c.fillStyle=ink;c.fill()
  c.lineWidth=2.7;c.strokeStyle='#f8eacf'
  c.beginPath();c.roundRect(-45,-45,90,90,4);c.stroke()
  c.fillStyle='#ffefd5'
  const n=text.length>3?2:1
  const rows=n===1?text.length:Math.ceil(text.length/2)
  for(let i=0;i<text.length;i++){
    let nr=n===2&&i>=rows?text.length-rows:rows
    c.save();c.translate(n===1?0:i>=rows?-21:21,((i%rows+.5)/nr-.5)*84)
    c.scale(.82/n,.82/nr);glyph(c,text[i],0,0,99,F.kai,0,1,.016);c.restore()
  }
  if(old)for(let i=0;i<145;i++){
    c.fillStyle=r()<.54?'#fff0cb92':'#8c2719ac'
    c.fillRect(r()*98-49,r()*98-49,r()*3,r()*2)
  }
  c.restore()
}
export function dry(c:Ctx,w:number,h:number,seed=78,amount=1){
  const r=random(seed)
  c.save();c.globalCompositeOperation='destination-out'
  for(let i=0;i<w*h*.014*amount;i++){
    const x=r()*w,y=r()*h
    c.globalAlpha=.08+.65*r();c.fillRect(x,y,r()*3+.25,.4+r()*2.5)
  }
  for(let i=0;i<320*amount;i++){
    const x=r()*w,y=r()*h,l=r()**2*.15*h
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-l*.07,y+l*.65,x-l*.36,y+l)
    c.globalAlpha=.07+.26*r();c.lineWidth=.2+3.1*r();c.stroke()
  }
  c.restore()
}
function lyricTexture(line:Lyric,pale:boolean) {
  const k=line.voice==='妖扬'?0:line.voice==='黄诗扶'?1:2
  const parts=line.text.split(/\s+/)
  const w=232
  return texture(w*3,2160,c=>{
    c.scale(3,3)
    const x=166,y0=135
    const longest=Math.max(...parts.map(p=>p.length))
    const size=parts.length>2?26:30
    const step=size*1.26
    const y=y0+Math.max(0,9-longest)*5
    const ink=(pale?['#162f34','#762733','#722519']:['#e3fbff','#ffe2c9','#ffedb8'])[k]
    const accent=pale?'#9c4c2b':'#ffce79'
    const glow=(pale?['#f9f2da','#fff4e6','#fff0cd']:['#123b56','#512332','#952a1d'])[k]
    for(let j=0;j<parts.length;j++){
      const height=step*parts[j].length
      c.save()
      c.translate(x-j*size*1.39,y+j*step*.96+height*.5-step*.57)
      c.scale(52,height*.5+71)
      const wash=c.createRadialGradient(0,0,0,0,0,1)
      const bg=pale?'#fff3d9':'#09142b'
      wash.addColorStop(0,bg+(pale?'85':'49'));wash.addColorStop(.53,bg+(pale?'59':'26'));wash.addColorStop(1,bg+'00')
      c.fillStyle=wash;c.fillRect(-1,-1,2,2);c.restore()
    }
    c.strokeStyle=accent;c.fillStyle=accent
    c.lineWidth=.85
    c.beginPath();c.moveTo(x,y-57);c.lineTo(x,y-29);c.stroke()
    c.beginPath()
    for(let a=0;a<4;a++)c.lineTo(x+cos(a*TAU/4)*3.8,y-59+sin(a*TAU/4)*5.9)
    c.fill()
    for(let pass=0;pass<3;pass++){
      c.shadowBlur=pass===0?26:pass===1?8:0
      c.shadowColor=pass===0?(pale?'#fff6de':'#091428'):glow
      c.fillStyle=ink
      for(let j=0;j<parts.length;j++){
        const start=y+j*step*.96
        column(c,parts[j],x-j*size*1.39,start,size,step,F.kai)
      }
    }
    const lx=x-(parts.length-1)*size*1.39
    const ly=y+(parts.length-1)*step*.96+(parts[parts.length-1].length-.2)*step
    c.shadowBlur=0
    if(k===2) {
      seal(c,lx,ly+13,17,25,'西洲','#b53526')
      c.strokeStyle=accent;c.lineWidth=.72
      c.beginPath();c.moveTo(lx,ly+35);c.lineTo(lx,ly+53);c.stroke()
    }else{
      c.fillStyle=accent
      c.beginPath();c.arc(lx,ly+5,1.7,0,TAU);c.fill()
      c.beginPath();c.arc(lx,ly+5,4.8,0,TAU);c.lineWidth=.8;c.stroke()
    }
  })
}
export class Captions {
  last?:Lyric
  pale=false
  map:T.Texture=texture(1,1,()=>{})
  update(t:number,on:boolean,pale:boolean) {
    const line=on?lineAt(t):undefined
    if(!line)return {opacity:0,age:0}
    if(this.last!==line||this.pale!==pale) {
      this.map.dispose()
      this.map=lyricTexture(line,pale)
      this.last=line; this.pale=pale
    }
    return {opacity:smooth(0,.28,t-line.from)*smooth(0,.34,line.to-t),age:t-line.from}
  }
}
