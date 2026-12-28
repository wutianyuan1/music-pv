import './style.css'
import soundtrack from '../audio.mp3?url'
import {Film} from './engine'
import {loadFonts} from './lettering'
import {clamp} from './math'
import {chapters,clock,duration,lyrics,lrc,lineAt,sampleAudio,analysis} from './score'

const byId=(id:string)=>document.getElementById(id)!
const input=(id:string)=>byId(id) as HTMLInputElement
const video=byId('player'), enter=byId('enter') as HTMLButtonElement
const sound=document.querySelector('audio')!
const bar=byId('dock'),track=byId('track'),tip=byId('tip')
const seekBar=input('seek'),gain=input('gain')
sound.src=soundtrack
const paths={
  play:'M6 4L20 12 6 20Z',pause:'M6 5H9V19H6Z M15 5H18V19H15Z',
  sound:'M3 9H7L12 5V19L7 15H3Z M15 8Q19 12 15 16M18 5Q24 12 18 19',
  mute:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15M22 9L16 15',
  full:'M3 10V4H9 M15 4H21V10 M3 14V20H9M21 14V20H15',
  clean:'M2 12Q12 -3 22 12Q12 27 2 12 M9 12A3 3 0 1 1 15 12A3 3 0 1 1 9 12 M3 21L21 3'
}
function icon(el:string,key:keyof typeof paths){
  const fill=key==='play'||key==='pause'
  byId(el).innerHTML='<svg viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
}
icon('run','play');icon('mute','sound');icon('clean','clean');icon('full','full')
let pos=0, opening=true, running=false, drag=false, resume=false
let manual=false,hover=false,idle=0, exact=false
let dx=0,dy=0,px=0,py=0
const cached={time:'',line:'',chapter:''}
const chapter=(t:number)=>chapters.reduce((a,b)=>b[0]<=t?b:a,chapters[0] as typeof chapters[number])
let film:Film
function reflectUI(t:number) {
  track.style.setProperty('--at',t/duration*100+'%')
  if(!drag)seekBar.value=String(t)
  const e=t>=duration?'05:16':clock(t), l=lineAt(t)?.text??'',c=chapter(t)[1]
  if(e!==cached.time)byId('elapsed').textContent=cached.time=e
  if(l!==cached.line)byId('live').textContent=cached.line=l
  if(c!==cached.chapter)byId('chapter').textContent=cached.chapter=c
}
function updateBar(){
  const hidden=manual||(!hover&&!drag&&running&&performance.now()-idle>2500)
  video.classList.toggle('hidden',hidden)
  bar.inert=opening||hidden
}
function wake(){
  idle=performance.now()
  updateBar()
}
function closeCurtain() {
  opening=false;video.classList.remove('opening');byId('curtain').inert=true
}
function pause(){
  running=false;sound.pause();icon('run','play');wake()
}
function frame(t:number){
  pos=clamp(t,0,duration)
  film.paint(pos)
  reflectUI(pos)
}
function locate(t:number,media=true){
  closeCurtain()
  if(running)pause()
  px=0;py=0;dx=0;dy=0
  frame(t)
  if(media)sound.currentTime=pos
  video.classList.add('hidden')
  bar.inert=true
  return pos
}
async function play(){
  if(running)return
  if(opening||pos>=duration-.005)pos=0
  if(Math.abs(sound.currentTime-pos)>.001)sound.currentTime=pos
  closeCurtain()
  running=true;icon('run','pause')
  wake()
  try {await sound.play()} catch(e) {
    if((e as Error).name!=='AbortError'){pause();throw e}
  }
}
const toggle=()=>running?pause():play()
function volume(){
  sound.muted=!sound.muted
  icon('mute',sound.muted?'mute':'sound')
  gain.value=String(sound.muted?0:sound.volume)
  wake()
}
function captions(){
  film.lyrics=!film.lyrics
  byId('words').setAttribute('aria-pressed',String(film.lyrics))
  if(!running&&!opening)frame(pos)
}
function clean(){manual=!manual;video.classList.toggle('clean',manual);wake()}
function full(){return document.fullscreenElement?document.exitFullscreen():video.requestFullscreen()}
function resize(){
  if(!film||exact)return
  const w=clamp(Math.round(Math.min(innerWidth,innerHeight*16/9)*devicePixelRatio/16)*16,640,1920)
  film.resize(w,w*9/16)
  if(!running&&!opening)frame(pos)
}
let last=-1
function loop(now:number){
  if(opening){
    if(now-last>32){film.paint(10.3+1.75*Math.sin(now*.00028));last=now}
  }else if(running){
    pos=clamp(sound.currentTime,0,duration)
    px+=(dx-px)*.044;py+=(dy-py)*.044
    film.paint(pos,px,py)
    reflectUI(pos);updateBar()
  }
  requestAnimationFrame(loop)
}
function bind(){
  enter.onclick=play;film.canvas.onclick=toggle;film.canvas.ondblclick=full
  byId('run').onclick=toggle;byId('mute').onclick=volume
  byId('words').onclick=captions;byId('clean').onclick=clean;byId('full').onclick=full
  sound.onended=()=>{pause();frame(duration)}
  gain.oninput=()=>{
    sound.volume=+gain.value
    sound.muted=sound.volume===0
    icon('mute',sound.muted?'mute':'sound')
  }
  for(const [at,name] of chapters) {
    const btn=document.createElement('button')
    btn.setAttribute('aria-label',name+' '+clock(at))
    btn.style.left=(100*at/duration)+'%';btn.dataset.at=String(at)
    btn.onclick=()=>{
      const was=running;locate(at);wake();if(was)play()
    }
    byId('marks').append(btn)
  }
  track.onpointermove=e=>{
    const {left,width}=track.getBoundingClientRect()
    const t=Number((e.target as HTMLElement).dataset.at??clamp((e.clientX-left)/width)*duration)
    tip.textContent=clock(t)+'　'+chapter(t)[1]
    tip.style.left=clamp(100*t/duration,8,92)+'%'
  }
  seekBar.onpointerdown=e=>{
    drag=true;resume=running;pause()
    seekBar.setPointerCapture(e.pointerId)
  }
  seekBar.oninput=()=>{frame(+seekBar.value);sound.currentTime=pos}
  seekBar.onlostpointercapture=()=>{drag=false;if(resume)play();wake()}
  video.onpointermove=e=>{
    const b=video.getBoundingClientRect()
    dx=(e.clientX-b.left)/b.width-.5;dy=.5-(e.clientY-b.top)/b.height
    wake()
  }
  bar.onpointerenter=()=>{hover=true;wake()}
  bar.onpointerleave=()=>{hover=false;wake()}
  window.onresize=resize
  document.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
    const command:Record<string,()=>unknown>={Space:toggle,KeyM:volume,KeyH:clean,KeyL:captions,KeyF:full}
    const fn=command[e.code]
    if(fn){e.preventDefault();fn()}
  }
}
async function boot(){
  await loadFonts()
  film=new Film(byId('screen') as HTMLCanvasElement)
  resize();film.paint(10.3)
  bind()
  const api={
    seek:(t:number)=>locate(t),
    renderAtTime:(t:number)=>{locate(t,false);return film.canvas},
    play,pause,duration,chapters,lyrics,lrc,analysis,sampleAudio,
    get time(){return pos},get scene(){return film.active},
    get lyric(){return lineAt(pos)},get playing(){return running},
    get canvas(){return film.canvas},
    get audio(){return sound},
    setLyrics:(on:boolean)=>{if(film.lyrics!==on)captions()},
    setSize:(w=0,h=Math.round(w*9/16))=>{exact=w>0;if(exact)film.resize(w,h);else resize();if(!opening)frame(pos)}
  }
  Object.assign(window,{pv:api})
  enter.disabled=false;video.classList.remove('loading')
  requestAnimationFrame(loop)
}
boot()
