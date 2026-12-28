import {texture} from './geometry'
import {F,glyph,dry,seal} from './lettering'
import {random,sin,cos,TAU,PI,noise,lerp} from './math'

export function feibai(seed=775,dark=true){
  return texture(2432,640,(c,w,h)=>{
    const r=random(seed)
    c.lineCap='round'
    const ink=dark?['#121e1c','#162226','#283532','#0d1717','#445454']:['#8b9991','#405754','#485556','#283939']
    for(let j=0;j<1127;j++){
      const off=(r()-.5)*.81
      const a=r()*.21+off*off*.2
      const end=.73+.2*r()+off*.092
      const scale=1+r()*.093
      const id=r()*22
      let active=false
      c.lineWidth=.36+3.83*r()**2
      c.strokeStyle=r()>.979?'#b38439':ink[Math.floor(r()*ink.length)]
      c.globalAlpha=(.17+.72*r())*(1.-Math.abs(off)*1.65)
      c.beginPath()
      for(let i=0;i<=123;i++){
        const t=i/123,x=lerp(a,end,t)
        const amp=(.81-.62*t+.246*noise(x*4,id))
        const y=.41+.26*sin(x*PI*1.72)+off*amp+.011*noise(x*18,id)+.076*sin(x*PI*3)*id/22
        const k=noise(i*.16,j*1.42)
        const alive=k+.36*noise(i*.54,j*3.4)>-.67+.78*t
        if(alive&&active)c.lineTo(x*w,y*h*scale)
        else c.moveTo(x*w,y*h*scale)
        active=alive
      }
      c.stroke()
    }
    for(let j=0;j<3220;j++){
      const t=r(),x=.07+t*.87,y=.49+.19*sin(x*PI*1.43)+(r()-.5)*r()*.54
      const sz=.5+6.*r()**6
      c.beginPath();c.ellipse(x*w,y*h,sz*(.6+r()*1.61),sz*(.35+r()*.46),r()-.5,0,TAU)
      c.fillStyle=ink[j%ink.length];c.globalAlpha=.23+r()*.54;c.fill()
    }
  })
}

export function affection(i:number){
  return texture(1400,1400,(c,w,h)=>{
    const r=random(849+i)
    c.save()
    c.translate(w*.49,w*.488);c.rotate([-.139,.071,-.071,-.193][i])
    c.fillStyle='#0e1c1b'
    glyph(c,'情',0,0,[1240,1190,1220,1220][i],i===1?F.kai:F.cao,0,1,.021)
    c.restore()
    c.save()
    c.globalCompositeOperation='source-atop'
    c.fillStyle='#b19254'
    for(let j=0;j<1620;j++){
      c.globalAlpha=r()**2*.62
      const x=r()*w,y=r()*h
      c.fillRect(x,y,1+r()*5,1+r()*7)
    }
    c.restore()
    dry(c,w,h,799+i,2.04)
    c.save()
    c.globalCompositeOperation='destination-out'
    for(let j=0;j<1780;j++){
      const x=r()*w,y=r()*h
      const l=10+r()**3*147
      c.beginPath();c.moveTo(x,y)
      c.quadraticCurveTo(x-.016*l,y+l*.36,x-.32*l,y+l)
      c.lineWidth=.5+r()**3*3.37;c.globalAlpha=.12+.5*r()
      c.stroke()
    }
    c.restore()
    for(let j=0;j<480;j++){
      const x=r()*1240+80,y=r()*1210+96
      const d=r()**6*8.6+.52
      if(r()<.54&&x>250&&x<1100)continue
      c.fillStyle=r()>.8?'#b48c49':'#142323'
      c.globalAlpha=r()*.91
      c.beginPath();c.ellipse(x,y,d,.52*d,.86*r(),0,TAU);c.fill()
    }
    c.globalAlpha=1
    seal(c,1221,1082,101,198,'一'+['物','事','人','念'][i])
  })
}

export function splatter(seed=308){
  return texture(1280,1280,(c,w,h)=>{
    const r=random(seed)
    c.translate(w/2,h/2)
    for(let i=0;i<240;i++){
      const a=r()*TAU,x=r()**1.91*400
      const sz=.61+r()**7*44
      c.fillStyle=r()>.85?'#b49257':'#162728'
      c.globalAlpha=r()*.76
      c.save();c.translate(x*cos(a),x*sin(a));c.rotate(a)
      c.beginPath()
      for(let j=0;j<39;j++){
        const theta=j/38*TAU
        const d=sz*(1+.27*noise(j*.31,i))
        c.lineTo(cos(theta)*d,sin(theta)*d*.81)
      }
      c.fill();c.restore()
    }
  })
}
