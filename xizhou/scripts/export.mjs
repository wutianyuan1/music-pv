import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import {open,mkdir,rm} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

// A short segment can be exported with: npm run export -- 273 282
const from=Math.max(0,Number(process.argv[2]??0))
const end=Math.min(315.86,Number(process.argv[3]??315.86))
if(!(end>from))throw new Error('请给出起止秒数，并保证结束时间晚于开始时间。')
const fps=60, width=1920, height=1080
const count=Math.ceil((end-from)*fps-1e-6)
const suffix=from===0&&end===315.86?'':'-'+from+'-'+end
const out=resolve('release','吹梦到西洲-1080p60'+suffix+'.mp4')
const raw=resolve('.cache','xizhou-'+process.pid+'.h264')
await mkdir('.cache',{recursive:true})
const file=await open(raw,'w')
const source=pathToFileURL('release/吹梦到西洲.html')
source.searchParams.set('msaa','4')
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--disable-backgrounding-occluded-windows',
  '--disable-background-timer-throttling']})
let errors=[]
try{
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{
    if(['error','warning'].includes(m.type())){errors.push(m.text());console.error(m.text().slice(0,900))}
    if(m.text().startsWith('frame '))console.log(m.text())
  })
  await page.exposeFunction('savePacket',async packet=>{await file.writeFile(Buffer.from(packet,'base64'))})
  await page.goto(source.href)
  await page.waitForFunction(()=>window.pv)
  const total=await page.evaluate(async ({from,count,fps,width,height})=>{
    const config={codec:'avc1.64002a',width,height,bitrate:32000000,framerate:fps,
      avc:{format:'annexb'},latencyMode:'realtime',hardwareAcceleration:'prefer-hardware'}
    if(!(await VideoEncoder.isConfigSupported(config)).supported)config.hardwareAcceleration='no-preference'
    const chunks=[]
    let written=0,error,queued=0
    const encoder=new VideoEncoder({
      error:e=>{error=e},
      output:packet=>{
        const data=new Uint8Array(packet.byteLength)
        packet.copyTo(data)
        chunks.push(data)
        written++;queued+=data.length
      }
    })
    encoder.configure(config)
    const send=async()=>{
      const data=new Uint8Array(queued)
      let i=0
      for(const chunk of chunks){data.set(chunk,i);i+=chunk.length}
      queued=0;chunks.length=0
      await window.savePacket(data.toBase64())
    }
    pv.setSize(width,height)
    const start=performance.now()
    const gl=pv.canvas.getContext('webgl2')
    for(let i=0;i<count;i++){
      if(error)throw error
      const canvas=pv.renderAtTime(from+i/fps)
      const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round((i+1)*1e6/fps)-Math.round(i*1e6/fps)})
      encoder.encode(frame,{keyFrame:i%120===0})
      frame.close()
      while(encoder.encodeQueueSize>5)await new Promise(resolve=>setTimeout(resolve,2))
      if(queued>1536*1024)await send()
      if(i%600===0){
        console.log('frame '+i+'/'+count+' · '+pv.scene+' · '+((performance.now()-start)/1000).toFixed(1)+'s')
        const err=gl.getError()
        if(err!==0)throw new Error('WebGL '+err)
      }
    }
    await encoder.flush()
    encoder.close()
    if(queued)await send()
    return written
  },{from,count,fps,width,height})
  if(total!==count)throw new Error('Encoded '+total+' of '+count+' frames')
  console.log('Encoded frames',total,'Browser messages',errors.length)
}finally{
  await file.close()
  await browser.close()
}
// The MP3 is the sole soundtrack. Its playback offset is handled by the decoder.
execFileSync('ffmpeg',['-v','error','-y','-fflags','+genpts','-r',String(fps),'-i',raw,
  '-ss',String(from),'-t',String(end-from),'-i','audio.mp3','-map','0:v','-map','1:a',
  '-c:v','copy','-video_track_timescale','60000','-c:a','aac','-b:a','320k','-movflags','+faststart',out],{stdio:'inherit'})
await rm(raw)
console.log(out)
