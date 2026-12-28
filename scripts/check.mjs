import {chromium} from 'playwright'
import {readFile,mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
page.on('console',m=>{if(['error','warning'].includes(m.type())){errors.push(m.text()); console.error(m.text().slice(0,1800))}})
try{
  const file=process.env.URL||pathToFileURL('release/吹梦到西洲.html').href
  if(file.startsWith('file:'))await page.context().setOffline(true)
  await page.goto(file)
  await page.waitForFunction(()=>window.pv&&pv.audio.readyState>=2)
  const source=(await readFile('lyrics.lrc','utf8')).trim().split(/\r?\n/)
  const report=await page.evaluate(()=>{
    const gl=pv.canvas.getContext('webgl2')
    return {track:pv.audio.duration,envelope:pv.analysis,voices:pv.lyrics.reduce((m,l)=>{
      m[l.voice]=(m[l.voice]??0)+1;return m
    },{}),lines:pv.lrc,fonts:Array.from(document.fonts).map(f=>f.family+' '+f.status),
      renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
  })
  assert.equal(report.lines.length,source.length)
  for(const [i,row] of source.entries()){
    const [,m,s,text]=row.match(/^\[(\d+):([\d.]+)\](.*)$/)
    assert.equal(report.lines[i].text,text.trim())
    assert.ok(Math.abs(report.lines[i].at-Number(m)*60-Number(s))<.00001)
  }
  assert.ok(Math.abs(report.track-315.86)<.01)
  assert.ok(Math.abs(report.envelope.count/60-report.track)<1/60)
  assert.ok(report.fonts.every(name=>name.endsWith('loaded')))
  console.log({...report,lines:source.length})
  await page.evaluate(()=>pv.audio.muted=true)
  await page.click('#enter')
  await page.waitForFunction(()=>pv.playing&&pv.time>.33)
  await page.waitForFunction(()=>document.querySelector('main').classList.contains('hidden'),null,{timeout:6500})
  await page.keyboard.press('Space')
  assert.ok(!await page.evaluate(()=>pv.playing))
  await page.mouse.move(638,371)
  await page.click('#marks button:nth-child(4)')
  assert.ok(Math.abs(await page.evaluate(()=>pv.time)-168.397)<.001)
  for(const [key,el,attribute,value] of [['l','#words','aria-pressed','false'],['h','main','class','clean']]){
    await page.keyboard.press(key)
    assert.ok((await page.getAttribute(el,attribute)).includes(value))
    await page.keyboard.press(key)
  }
  await page.keyboard.press('m')
  assert.ok(!await page.evaluate(()=>pv.audio.muted))
  await page.keyboard.press('m')
  await page.keyboard.press('f')
  await page.waitForFunction(()=>!!document.fullscreenElement)
  await page.keyboard.press('f')
  await page.waitForFunction(()=>!document.fullscreenElement)
  const scrub=await page.locator('#seek').boundingBox()
  await page.mouse.move(scrub.x+scrub.width*.38,scrub.y+scrub.height*.5)
  await page.mouse.down()
  await page.mouse.move(scrub.x+scrub.width*.71,scrub.y+scrub.height*.5,{steps:8})
  await page.mouse.up()
  assert.ok(Math.abs(await page.evaluate(()=>pv.time)-.71*315.86)<2.1)
  await mkdir('.cache/frames',{recursive:true})
  await page.screenshot({path:'.cache/frames/controls.png'})
  console.log('Audio, idle bar, chapter, scrub and keyboard checks passed')
  const result=await page.evaluate(async()=>{
    const gl=pv.canvas.getContext('webgl2')
    const times=[0,2.2,7,14.78,18,32,51.6,56.9,74,83.245,90.3,96,115.6,120,125.42,134,142,150.05,154,161,168.4,178,187.83,191,200.18,218,228.47,245,253.86,260,268,273,278,288.6,293.12,300,308,315.86]
    const mismatch=[],bad=[]
    function shot(t,seek){
      if(seek)pv.seek(t);else pv.renderAtTime(t)
      if(gl.getError()!==0)bad.push(t)
      return pv.canvas.toDataURL()
    }
    const first=times.map(t=>shot(t,true))
    for(let i=times.length-1;i>=0;i--){
      if(first[i]!==shot(times[i],false))mismatch.push(times[i])
    }
    let voice
    for(const {at,text} of pv.lrc){
      pv.renderAtTime(at)
      if(text.startsWith('（'))voice=text.slice(1,-1)
      const lyric=text&&!text.startsWith('（')&&at>14.8&&at<288
      if(lyric?(pv.lyric?.text!==text||pv.lyric?.voice!==voice):!!pv.lyric)bad.push(at)
      if(gl.getError()!==0)bad.push(at)
    }
    return {checks:times.length*2+pv.lrc.length,mismatch,bad}
  })
  console.log(result)
  assert.deepEqual(result.mismatch,[])
  assert.deepEqual(result.bad,[])
  assert.deepEqual(errors,[])
}finally{await browser.close()}
