import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'

const folder=process.env.OUT||'.cache/frames'
const width=Number(process.env.WIDTH||1280),height=width*9/16
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows','--autoplay-policy=no-user-gesture-required']})
try {
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  page.on('pageerror',e=>console.error('ERROR',e.message,e.stack))
  page.on('console',m=>{if(!['debug','info'].includes(m.type()))console.log(m.type(),m.text().slice(0,4500))})
  const now=performance.now()
  await page.goto(process.env.URL||'http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.pv,{},{timeout:90000})
  console.log('boot ms',Math.round(performance.now()-now),await page.evaluate(()=>{
    const gl=pv.canvas.getContext('webgl2')
    return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),pv.analysis,pv.audio.duration,pv.lyrics.length]
  }))
  const frames=process.argv.slice(2)
  if(!frames.length)frames.push('7','32','74','96','134','178','191','218','245','268','278','308')
  for(const arg of frames){
    if(arg!=='opening'){
      const state=await page.evaluate(t=>{
        pv.seek(t)
        const c=pv.canvas.getContext('webgl2')
        return [pv.time,pv.scene,pv.lyric?.text,c.getError()]
      },+arg)
      console.log(...state)
    }
    await page.screenshot({path:folder+'/'+arg+'.png',animations:'disabled',timeout:30000})
  }
} finally {
  await browser.close()
}
