import {artifacts, curses, fields, heroes, labels, scenarios} from '../shared/cards.js'
import type {Dossier, Field, Effect} from '../shared/cards.js'
import type {Ability, Move} from '../shared/protocol.js'
import {pick, shuffled, randomFields, replaceCard} from './decks.js'
import type {Player, Room} from './game.js'

export const roundData = () => ({
  ready:false, action:'', artifact:null as number|null, vote:'', opened:false,
  noVote:false, jammed:false, disarmed:false, sheltered:false, boxed:false, ward:false,
  reflect:'' as ''|'glass'|'mirror', oracle:false, broadcast:false, recorder:false, haunt:'',
})
export const matchData = () => ({
  ghost:false, hero:null as number|null, options:[] as number[], revealed:false,
  dossier:{} as Dossier, original:{} as Dossier, open:new Set<Field>(), intel:[] as string[],
  spent:false, sealed:false, tunnel:false, ...roundData()
})
export function locked(p:Player, f:Field){
  return p.game.sealed && (f==='bag'||f==='secret')
}
export function hidden(p:Player){
  return fields.filter(f=>!p.game.open.has(f)&&!locked(p,f))
}
export function protectedFromGhost(room:Room,p:Player) {
  const g=p.game
  return g.tunnel||g.ward||(g.revealed&&g.hero!==null&&heroes[g.hero].specialty===scenarios[room.scenario]?.specialty)
}
export function statuses(room:Room,p:Player){
  const g=p.game
  if(g.ghost || !room.round)return []
  const list:string[]=[]
  if(g.noVote)list.push('Не голосует')
  if(g.spent)list.push('Сила исчерпана')
  else if(g.jammed)list.push('Класс заблокирован')
  if(g.disarmed)list.push('Артефакт отключён')
  else if(room.rule==='prism'&&g.artifact!==null)list.push(artifacts[g.artifact].name)
  if(g.sheltered)list.push('В шлюзе')
  if(g.boxed)list.push('В коробке')
  if(g.sealed)list.push('Сейф')
  if(g.reflect)list.push(g.reflect==='mirror'?'Зеркало':'Щит')
  if(g.broadcast)list.push('Открытый голос')
  if(protectedFromGhost(room,p))list.push('Оберег')
  return list
}

// Both the server validator and the UI use this same list of legal choices.
export function moves(room:Room,p:Player):Ability[]{
  const g=p.game
  if(room.phase!=='discuss'||g.action||g.ready)return []
  function describe(move:Move, card:{name:string,text:string,effect:Effect,target:boolean,field:boolean}, cost?:string):Ability{
    const e=card.effect
    const living=room.alive
    const voters=living.filter(q=>!q.game.noVote)
    let reason=''
    if(move==='power' && g.spent) reason='Способность уже использована или утрачена.'
    else if(move==='power' && g.jammed) reason='Способность заблокирована до следующего раунда.'
    else if(move==='artifact' && g.disarmed) reason='Артефакт отключён до конца раунда.'
    else if(g.ghost&&room.seal) reason='Хранитель закрыл проход призракам.'
    else if(['duel','guard','pact','orbit','stunt'].includes(e) && room.decree) reason='Правило голосования уже изменено.'
    else if(['duel','guard','pact','orbit','quarantine'].includes(e)&&living.length<3) reason='Нужно хотя бы трое живых.'
    else if(e==='quarantine'&&(g.noVote||voters.length<3))reason='Должен остаться хотя бы один голосующий.'
    else if(['orbit','chorus'].includes(e)&&!g.noVote&&voters.length===1)reason='Вы последний голосующий.'
    else if(e==='garden'&&!living.some(q=>q.game.open.has('health')))reason='Сначала кто-то должен открыть здоровье.'
    else if(e==='hound'&&!living.some(q=>q!==p&&!q.game.revealed))reason='Все чужие классы уже раскрыты.'
    else if(e==='seal'&&!room.players.some(q=>q.game.ghost))reason='Пока нет призраков.'
    else if(e==='journal'&&room.publicVote)reason='Бюллетени уже будут опубликованы.'
    else if(e==='blackout'&&!living.some(q=>q!==p&&!q.game.action&&!q.game.disarmed))reason='Других доступных артефактов нет.'
    const choices:Ability['choices']=[]
    const inOrbit=(q:Player)=>room.decree?.kind==='orbit'&&room.decree.a===q.id
    const recipients = card.target ? living.filter(q=>q!==p||e==='timecapsule') : [p]
    for(const q of recipients){
      const t=q.game
      if(card.target&&p!==q&&t.sheltered)continue
      if(g.ghost&&protectedFromGhost(room,q))continue
      if((e==='noise' && (t.action||t.disarmed)) ||
         (e==='courier' && (t.action||room.blackout||(t.artifact===g.artifact&&!t.disarmed))) ||
         (e==='quarantine' && t.noVote) ||
         (e==='photo' && t.revealed) ||
         (e==='speaker' && (t.noVote||t.broadcast)) ||
         (e==='rescue' && (inOrbit(q)||!(t.jammed||t.noVote||t.disarmed))) ||
         (e==='fork' && (inOrbit(q)||(!t.noVote&&!g.noVote))) ||
         (['gold','jam','haunt'].includes(e) && (t.spent||(e!=='haunt'&&(t.action||t.jammed)))) ||
         (e==='backup'&&!hidden(p).some(f=>!locked(q,f))) ||
         (['pirate','chill','meal'].includes(e)&&locked(q,'bag')))continue
      let options:Field[]=[]
      if(card.field){
        if(e==='shard')options=randomFields.filter(f=>!locked(p,f))
        else if(e==='leak'||e==='tape'||e==='xray')options=hidden(q)
        else if(e==='chorus')options=fields.filter(f=>living.some(other=>hidden(other).includes(f)))
        else options=fields.filter(f=>!locked(q,f)&&!locked(p,f))
        if(!options.length)continue
      }
      choices.push({id:card.target?q.id:'',fields:options})
    }
    if(!choices.length&&!reason){
      if(g.ghost&&living.every(q=>q.game.sheltered||protectedFromGhost(room,q)))reason='Все живые защищены от проклятий.'
      else if(e==='rescue')reason='Пока ни с кого нельзя снять запреты.'
      else if(e==='fork')reason='Голосование никому не запрещено.'
      else reason='Сейчас нет подходящей цели.'
    }
    return {move,name:card.name,text:card.text,effect:e,cost,choices,reason}
  }
  if(g.ghost)return curses.map(c=>describe(c.effect,c))
  const h=heroes[g.hero!]
  return [describe('power',{...h,name:h.power},h.cost),describe('artifact',artifacts[g.artifact!])]
}

export function circulate(group:Player[],field:Field){
  const available=group.filter(p=>!locked(p,field))
  const values=available.map(p=>p.game.dossier[field])
  available.forEach((p,i)=>p.game.dossier[field]=values[(i+values.length-1)%values.length])
}
function expose(p:Player,...keys:Field[]){
  for(const key of keys)if(!locked(p,key))p.game.open.add(key)
}
function report(viewer:Player,subject:Player,keys=fields){
  const data=keys.filter(f=>!locked(subject,f)).map(f=>labels[f]+' — '+subject.game.dossier[f])
  if(data.length)viewer.game.intel.unshift(subject.name+' · '+data.join(' • '))
}

export function resolve(room:Room,actor:Player,ability:Ability,recipient?:Player,field?:Field){
  const g=actor.game
  const e=ability.effect
  const q=recipient??actor
  const t=q.game
  const alive=room.alive
  const f=field! // Validated against the selected choice before resolving a card.
  const healed='Восстановлено в медблоке'
  g.action=ability.name
  if(ability.move==='power'){g.spent=true; g.revealed=true}
  if(ability.move==='artifact'&&room.rule==='fragile')g.revealed=true
  room.log(actor.name+' · '+ability.name+(recipient?' → '+q.name:'')+(field?' · '+labels[field]:''),undefined,
    [ability.text,ability.cost].filter(Boolean).join(' '))
  if(recipient&&actor!==q&&!g.ghost&&t.reflect){
    if(t.reflect==='mirror') expose(actor,'secret')
    t.reflect=''
    g.action+=' · цель защищена'
    room.log('Карта поглощена. Цель защищена.')
    return
  }
  switch(e){
    case 'operate': t.dossier.health=healed; expose(q,'health'); expose(actor,'health'); break
    case 'shelter': t.sheltered=true; g.dossier.bag='Разобран на запчасти'; expose(actor,'bag'); break
    case 'intercept': g.intel.unshift(q.name+' · '+heroes[t.hero!].name+' • '+artifacts[t.artifact!].name); expose(actor,'secret'); break
    case 'quarantine': t.noVote=g.noVote=true; break
    case 'garden':
      for(const other of alive)if(other.game.open.has('health'))other.game.dossier.health='Восстановлено травами'
      g.dossier.bag='Ящик с рассадой'; expose(actor,'bag'); break
    case 'oracle': g.oracle=g.broadcast=true; break
    case 'backup':
      report(q,actor,hidden(actor))
      for(const key of hidden(actor))if(!locked(q,key))g.dossier[key]=t.dossier[key]
      break
    case 'pact': case 'duel': case 'orbit': case 'guard': case 'stunt': {
      const pair=actor.name+' и '+q.name
      const law={
        duel:'На голосовании только '+pair+'.',
        pact:pair+' не могут голосовать друг против друга.',
        orbit:actor.name+' в космосе. Исключить нельзя, голос пропускает.',
        guard:'Голоса против '+q.name+' перейдут к '+actor.name+'.',
        stunt:pair+' обменяются полученными голосами.',
      }[e]
      room.decree={kind:e,a:actor.id,b:q.id,law}
      if(e==='pact'){expose(q,'secret'); expose(actor,'secret')}
      if(e==='duel'){expose(q,'health'); expose(actor,'health')}
      if(e==='orbit')g.noVote=true
      if(e==='stunt')expose(actor,'fear')
      break
    }
    case 'census':
      g.intel.unshift('Перепись · '+shuffled(alive.map(other=>heroes[other.game.hero!].name)).join(', '))
      expose(actor,'age','hobby'); break
    case 'blackout':
      room.blackout=true
      for(const other of alive)other.game.disarmed=true
      expose(actor,'bag'); break
    case 'pirate':
      g.dossier.bag=t.dossier.bag; t.dossier.bag='Пустой сундук'; expose(actor,'bag'); break
    case 'trick':
      ;[g.dossier[f],t.dossier[f]]=[t.dossier[f],g.dossier[f]]
      expose(actor,f); break
    case 'exam': for(const other of alive)expose(other,'health')
      expose(actor,'fear'); break
    case 'scan': for(const other of alive)if(other!==actor)report(actor,other,[f])
      expose(actor,f); break
    case 'seal': room.seal=true; expose(actor,'secret'); break
    case 'airdrop': circulate(alive,'bag'); expose(actor,'bag'); break
    case 'meal':
      g.dossier.health=t.dossier.health=healed
      g.dossier.bag=t.dossier.bag='Пустая миска'
      break
    case 'haunt': g.haunt=q.id; expose(actor,'fear'); break
    case 'gold': t.jammed=true; g.dossier.bag='Золотой слиток'; expose(actor,'bag'); break
    case 'box': g.boxed=true; break
    case 'archive': report(actor,q); report(q,actor); break
    case 'clock':
      room.deadline+=60000; g.dossier.age=(parseInt(g.dossier.age)+10)+' лет'
      expose(actor,'age'); break
    case 'detective': expose(q,'secret','fear'); report(q,actor,['health','bag']); break
    case 'chorus': for(const other of alive) expose(other,f)
      g.noVote=true; break
    case 'tunnel': g.tunnel=t.tunnel=true; expose(actor,'bag'); expose(q,'bag'); break
    case 'editor': replaceCard(t.dossier,'fear'); replaceCard(t.dossier,'hobby')
      replaceCard(g.dossier,'hobby'); expose(actor,'hobby'); break
    case 'lock':
      g.sealed=true; g.open.delete('secret'); g.open.delete('bag')
      expose(actor,'health','fear'); break
    case 'judge': room.judge=q.id; break
    case 'mirror': g.reflect='mirror'; expose(actor,'age'); break
    case 'rescue':
      for(const prop of ['jammed','noVote','disarmed'] as const){
        g[prop] ||= t[prop]
        t[prop]=false
      }
      break
    case 'courier':
      t.artifact=g.artifact; t.disarmed=false; report(q,actor,['bag']); break
    case 'journal': room.publicVote=true; expose(actor,'secret'); break
    case 'dream': {
      const previous=g.dossier.fear
      g.dossier.fear=pick(alive.filter(other=>other!==actor)).game.dossier.fear
      for(const other of alive)if(other!==actor)other.game.dossier.fear=previous
      expose(actor,'fear')
      break
    }
    case 'recycle':
      expose(actor,'bag')
      for(const other of alive)if(other.game.open.has('bag'))replaceCard(other.game.dossier,'bag')
      break
    case 'hound': {
      const found=pick(alive.filter(other=>other!==actor&&!other.game.revealed))
      found.game.revealed=true
      room.log('Пёс нашёл след · '+found.name+' — '+heroes[found.game.hero!].name)
      expose(actor,'hobby'); break
    }
    case 'timecapsule': t.dossier={...t.original}; expose(q,'health'); break
    case 'xray': report(actor,q,[f]); break
    case 'key': g.sheltered=true; break
    case 'speaker': t.broadcast=true; break
    case 'compass': circulate(shuffled(alive),'fear'); break
    case 'foil': g.ward=true; break
    case 'ration': t.dossier.health=healed; break
    case 'glass': g.reflect='glass'; break
    case 'jam': t.jammed=true; break
    case 'capsule': replaceCard(g.dossier,'fear'); break
    case 'tape': expose(q,f); break
    case 'ticket': g.intel.unshift(alive.map(other=>other.name+' — '+artifacts[other.game.artifact!].name).join(' • ')); break
    case 'fork': g.noVote=t.noVote=false; break
    case 'photo': t.revealed=true; break
    case 'recorder': g.recorder=true; break
    case 'flare': room.deadline+=30000; break
    case 'shard': replaceCard(g.dossier,f as typeof randomFields[number]); break
    case 'leak':
      expose(q,f)
      if(room.rule==='echoes'&&hidden(q).length)expose(q,pick(hidden(q)))
      break
    case 'noise': t.disarmed=true; break
    case 'chill': replaceCard(t.dossier,'bag'); expose(q,'bag'); break
    default: {const unhandled:never=e; throw new Error('Неизвестный эффект '+unhandled)}
  }
}
