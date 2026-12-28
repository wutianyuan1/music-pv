import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows','--autoplay-policy=no-user-gesture-required']})
const w=+(process.env.WIDTH||1280)
const page=await browser.newPage({viewport:{width:w,height:w*9/16}})
try{
  page.on('pageerror',e=>console.error(e))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.error(m.type(),m.text().slice(0,1300))})
  console.log('Empty document rAF',await page.evaluate(async()=>{
    const frame=()=>new Promise(r=>requestAnimationFrame(r))
    const start=await frame()
    for(let n=0;n<29;n++)await frame()
    return (30000/((await frame())-start)).toFixed(1)+' Hz'
  }))
  await page.goto(process.env.URL||'http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.pv,{},{timeout:60000})
  const frames=process.argv.slice(2).map(Number)
  if(!frames.length)frames.push(7,32,74,96,134,158,178,191,218,245,268,278,308)
  console.log(await page.evaluate(()=>{
    const gl=pv.canvas.getContext('webgl2')
    return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),gl.drawingBufferWidth,gl.drawingBufferHeight]
  }))
  for (const t of frames) {
    const r=await page.evaluate(async ({t,count})=>{
      pv.audio.muted=true
      pv.seek(t)
      await pv.play()
      const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      for(let i=0;i<18;i++)await raf()
      const times=[]
      for(let i=0;i<=count;i++)times.push(await raf())
      const dt=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b)
      pv.pause()
      return [pv.scene,+(1000*count/(times[count]-times[0])).toFixed(1)+' FPS',dt[Math.floor(count*.95)].toFixed(1)+'ms p95',pv.time.toFixed(3),pv.canvas.getContext('webgl2').getError()]
    },{t,count:Number(process.env.COUNT||90)})
    console.log(t,...r)
  }
}finally{await browser.close()}
