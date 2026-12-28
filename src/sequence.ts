import {Stage} from './stage'
import {prologue} from './shots/inscription'
import {valley} from './shots/land'
import {ferry} from './shots/ferry'
import {tides} from './shots/tides'
import {clouds,timekeeper} from './shots/clock'
import {seasons} from './shots/seasons'
import {towers,lights} from './shots/towers'
import {white} from './shots/white'
import {garden} from './shots/garden'
import {cosmos} from './shots/galaxy'
import {scroll} from './shots/scroll'

// Half widths are in seconds. Keep the centre of each brush stroke on the phrase.
export const wash={ink:0,mist:1,dry:2,amber:3} as const
type Shot={at:number;width:number;wash:keyof typeof wash;make:()=>Stage}
export const sequence:Shot[]=[
  {at:0,width:0,wash:'ink',make:prologue},
  {at:14.78,width:1.44,wash:'ink',make:valley},
  {at:51.6,width:1.46,wash:'mist',make:ferry},
  {at:83.245,width:1.06,wash:'ink',make:tides},
  {at:115.6,width:1.56,wash:'mist',make:clouds},
  {at:125.42,width:1.37,wash:'mist',make:timekeeper},
  {at:150.05,width:1.48,wash:'ink',make:seasons},
  {at:168.4,width:1.09,wash:'mist',make:towers},
  {at:187.83,width:1.05,wash:'mist',make:lights},
  {at:200.18,width:1.02,wash:'dry',make:white},
  {at:228.47,width:1.46,wash:'dry',make:garden},
  {at:253.86,width:1.1,wash:'ink',make:cosmos},
  {at:293.12,width:1.6,wash:'amber',make:scroll},
]
