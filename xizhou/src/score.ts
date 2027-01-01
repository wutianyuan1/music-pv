import raw from '../lyrics.lrc?raw'
import features from './data/audioEnvelope.json'
import {clamp,lerp} from './math'
export const duration=315.86
export const chapters=[
  [0,'入画'],[83.248,'松香大漠'],[125.555,'江海更漏'],
  [168.397,'琉璃金楼'],[200.259,'墨尽飞白'],[253.903,'二十八宿鲲鲸']
] as const
export const clock=(t:number)=>[Math.floor(t/60),Math.floor(t%60)].map(n=>('0'+n).slice(-2)).join(':')
export type Voice='妖扬'|'黄诗扶'|'黄诗扶、妖扬'
export type Lyric={from:number,to:number,text:string,voice:Voice}
export const lyrics:Lyric[]=[]
export const lrc=raw.trim().split(/\r?\n/).map(row=>{
  const [,min,sec,txt]=row.match(/^\[(\d+):([\d.]+)\](.*)$/)!
  return {at: Number((Number(min)*60+Number(sec)).toFixed(3)),text:txt.trim()}
})
let voice:Voice='妖扬'
for (const [index,{at,text}] of lrc.entries()) {
  if(text.startsWith('（'))voice=text.slice(1,-1) as Voice
  else if(text && at>=14 && at<288)lyrics.push({from:at,to:lrc[index+1].at,text,voice})
}
export const lineAt=(t:number)=>lyrics.find(l=>l.from<=t&&l.to>t)
export interface AudioFrame {rms:number; bass:number; vocal:number; chime:number; hit:number; flow:number}
const {samples,fps}=features
// The primitive of the energy signal gives a speed-modulated but reversible phase.
const phase=new Float64Array(samples.length)
for(let i=1;i<phase.length;i++)phase[i]=phase[i-1]+(.67+.62*samples[i-1][0]/65535+.24*samples[i-1][4]/65535)/fps
export function sampleAudio(t:number):AudioFrame {
  const x=clamp(t*fps,0,samples.length-1), n=Math.floor(x), k=Math.min(n+1,samples.length-1)
  const get=(i:number)=>lerp(samples[n][i],samples[k][i],x-n)/65535
  return {rms:get(0),bass:get(1),vocal:get(2),chime:get(3),hit:get(4),flow:lerp(phase[n],phase[k],x-n)}
}
export const analysis={duration:features.duration,fps,count:samples.length,bands:features.bands}
