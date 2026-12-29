import type {Dossier,Field,Effect} from './cards.js'

export type Phase = 'lobby' | 'choose' | 'discuss' | 'vote' | 'results' | 'end'
export type Move = 'power'|'artifact'|'leak'|'noise'|'chill'
export type Action = {type:'create'|'join'|'resume'|'leave'|'chat'|'addBot'|'kick'|'setup'|'start'|'choose'|'reveal'|'open'|'play'|'ready'|'vote'|'next'|'reset',
  code?:string, name?:string, password?:string, token?:string, target?:string,
  text?:string, scenario?:number, duration?:number, hero?:number, move?:Move, field?:Field, effect?:Effect}
export type Send = (action:Action) => void
export interface Ability {
  move:Move, name:string, text:string, cost?:string, effect:Effect, reason:string,
  choices: {id:string,fields:Field[]}[]
}
export interface Member {
  id:string, name:string, bot:boolean, online:boolean, ghost:boolean, ready:boolean,
  hero:number|null, revealed:boolean, played:boolean, voted:boolean, chosen:boolean,
  dossier:Partial<Dossier>, open:Field[], status:string[], ballot:string
}
export interface Result {
  id:string, votes:number
}
export interface Line {
  id:number, author?:string, text:string, detail?:string
}
export interface Snapshot {
  code:string, locked:boolean, host:string, phase:Phase, round:number, seats:number,
  scenario:number, duration:number, deadline:number, now:number,
  members:Member[], me:string, options:number[], action:string, vote:string,
  results:Result[], out:string, lines:Line[], tie:boolean, outcome:string,
  moves:Ability[], available:Field[], required:boolean, intel:string[], laws:string[],
  candidates:string[], voted:number, voters:number
}
export type Reply = {type:'state', state:Snapshot, token?:string} |
  {type:'error'|'left', message:string} | {type:'hello', address:string, version:number}
