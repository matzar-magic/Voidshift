import {useEffect, useState} from 'react'
import {QRCodeSVG} from 'qrcode.react'
import {Box, Bot, Check, ChevronRight, Copy, Crown, DoorClosed, Eye, Ghost, Lock, Play, Plus, Radar, RotateCcw, Send as SendIcon, Shield, Skull, Sparkles, Target, Timer, Users, VenetianMask, Volume1, Vote, X, Zap } from 'lucide-react'
import type {Member, Move, Send, Snapshot} from '../shared/protocol'
import {heroes,artifacts,curses,scenarios,needsTarget} from '../shared/cards'
import {Character,Counters,Modal,Portrait,Scenario} from './ui'

interface Props {s:Snapshot, send:Send, address:string, notify:(t:string)=>void}
interface Board {s:Snapshot, send:Send, me:Member}

function Countdown({deadline}:{deadline:number}){
  const [now,tick]=useState(Date.now)
  useEffect(()=>{const timer=setInterval(()=>tick(Date.now()),250); return ()=>clearInterval(timer)},[])
  const sec=Math.max(0,Math.ceil((deadline-now)/1000))
  return <div className={'timer '+(sec<11?'accent':'')}><Timer/>{Math.floor(sec/60)}:{String(sec%60).padStart(2,'0')}</div>
}

function Person({m,s}:{m:Member,s:Snapshot}){
  return <div className="person">
    <div className="avatar">{m.ghost?<Ghost/>:m.hero!==null?<Portrait id={m.hero}/>:m.bot?<Bot/>:m.name.charAt(0).toUpperCase()}</div>
    <div><strong>{m.name}{s.me===m.id?' (вы)':''}{m.id===s.host&&<Crown size={15} className="accent"/>}</strong>
      <small>{!m.online?'Нет связи':s.phase==='lobby'?m.bot?'Бот':m.id===s.host?'Ведущий':'В сети':
        (m.ghost?'Призрак · ':'')+(m.hero!==null?heroes[m.hero].name:'Класс скрыт')+(m.bot?' · Бот':'')}</small></div>
  </div>
}

function Lobby({s,send,address,notify}:Props){
  const isHost=s.host===s.me
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
  const link=((local&&address)||location.origin)+'/?room='+s.code
  const [remove,setRemove]=useState<Member>()
  async function copy(text:string) {
    try{
      if(navigator.clipboard) await navigator.clipboard.writeText(text)
      else {
        const input=document.createElement('textarea')
        input.value=text
        document.body.append(input)
        input.select()
        const success=document.execCommand('copy')
        input.remove()
        if(!success)throw Error()
      }
      notify(text===link?'Ссылка скопирована':'Код скопирован')
    }catch{window.prompt('Скопируйте вручную',text)}
  }
  return <div className="lobby columns">
    <section>
      <div className="invite panel">
        <div><div className="kicker">{s.locked?<Lock size={16}/>:<Radar size={16}/>}Код комнаты</div>
          <button className="code" aria-label="Скопировать код" onClick={()=>copy(s.code)}>{s.code}<Copy/></button>
          <button className="simple" onClick={()=>copy(link)}><SendIcon/>Скопировать ссылку</button>
        </div>
        <QRCodeSVG value={link} marginSize={2} size={112} title="QR-код комнаты"/>
      </div>
      <div className="panel settings">
        <h3>Условия игры</h3>
        <label>Сценарий<select disabled={!isHost} value={s.scenario} onChange={e=>send({type:'setup',scenario:+e.target.value})}>
          <option value="-1">Случайный сценарий</option>
          {scenarios.map((scene,i)=><option key={i} value={i}>{scene.name}</option>)}</select></label>
        <label>Обсуждение<select disabled={!isHost} value={s.duration} onChange={e=>send({type:'setup',duration:+e.target.value})}>
          <option value={45}>45 секунд</option><option value={90}>1 мин. 30 сек.</option><option value={150}>2 мин. 30 сек.</option><option value={240}>4 минуты</option></select></label>
      </div>
      {s.scenario!==-1&&<Scenario id={s.scenario}/>}
    </section>
    <section className="panel roster">
      <div className="row"><h3>Игроки</h3><span className="spec"><Users size={15}/>{s.members.length} / 12</span></div>
      {s.members.map(m=><div className="member" key={m.id}><Person m={m} s={s}/>
        {isHost&&m.id!==s.me&&<button className="iconButton" aria-label={'Удалить '+m.name} onClick={()=>m.bot?send({type:'kick',target:m.id}):setRemove(m)}><X/></button>}</div>)}
      {isHost&&s.members.length<12&&<button className="add" onClick={()=>send({type:'addBot'})}><Plus/>Добавить бота</button>}
      <p className="hint">{s.members.length<3?'Для начала нужно минимум 3 игрока.':'Мест в бункере — '+s.seats+'.'} {!isHost&&'Ждём старта от ведущего.'}</p>
      {isHost&&<button className="btn primary" disabled={s.members.length<3} onClick={()=>send({type:'start'})}><Play/>Начать игру<ChevronRight/></button>}
    </section>
    {remove&&<Modal close={()=>setRemove(undefined)} title="Удалить игрока?"><p>Игрок {remove.name} покинет комнату.</p>
      <button className="btn primary" onClick={()=>{send({type:'kick',target:remove.id});setRemove(undefined)}}><X/>Удалить<ChevronRight/></button></Modal>}
  </div>
}

function Choose({s,send,me}:Board){
  return <>
    <div className="choice">
      {s.options.map(id=><Character key={id} id={id} favored={scenarios[s.scenario].specialty}>
        <button className={'btn '+(me.hero===null||me.hero===id?'primary':'')} disabled={me.hero!==null} onClick={()=>send({type:'choose',hero:id})}>
          {me.hero===id?<Check/>:<VenetianMask/>}{me.hero===id?'Выбрано':'Выбрать'}<ChevronRight/></button>
      </Character>)}
    </div>
    <p className="hint">{me.chosen?'Ждём остальных игроков.':'Если время истечёт, класс выберется случайно.'} Выбрали {s.members.filter(m=>m.chosen).length} из {s.members.length}</p>
  </>
}

function Discuss({s,me,send}:Board){
  const [move,setMove]=useState<Move>()
  const h=heroes[me.hero!]
  const actions=me.ghost ? [
    {id:'mark' as const, ...curses[0],Icon:Target},{id:'whisper' as const,...curses[1],Icon:Volume1}
  ] : [
    {id:'power' as const,name:h.power, text:h.text,cost:h.cost,effect:h.effect,Icon:Zap},
    {id:'artifact' as const,...artifacts[s.artifact!],Icon:Box}
  ]
  const current=actions.find(a=>a.id===move)
  function apply(target?:string) {send({type:'play',move,target});setMove(undefined)}
  return <div className="panel hand">
    {me.ghost?<div className="row accent"><h3>Вы призрак</h3><Ghost/></div>:
      <div className="row"><Person m={me} s={s}/><Counters stats={me}/></div>}
    {!me.ghost&&<div className="row disclosure">
      {me.revealed?'Ваш класс раскрыт':'Ваш класс скрыт'}
      {!me.revealed&&!me.ready&&<button className="simple" onClick={()=>send({type:'reveal'})}><Eye/>Раскрыть</button>}
    </div>}
    <p>{s.action?'Сыграно · '+s.action:me.ready?'Вы готовы к голосованию.':me.ghost?'Наложите одно проклятие на живого игрока.':'Сыграйте одну карту или пропустите ход.'}</p>
    {!s.action&&!me.ready&&actions.map(a=>
      <button className="playCard item" key={a.id} onClick={()=>setMove(a.id)}><a.Icon/>
        <div><small>{a.id==='power'?'Способность · раскрывает класс':a.id==='artifact'?'Артефакт':'Проклятие'}</small>
          <h4>{a.name}</h4><p>{a.text}</p>{'cost' in a&&<p className="cost">{a.cost}</p>}</div><ChevronRight/></button>
    )}
    <button className={'btn '+(me.ready?'':'primary')} onClick={()=>send({type:'ready'})}><Check/>{me.ready?'Отменить готовность':'Я готов'}<span>{s.members.filter(m=>m.ready).length}/{s.members.length}</span></button>
    {current&&<Modal title={current.name} close={()=>setMove(undefined)}>
      <p>{current.text} {'cost' in current&&current.cost}</p>
      {needsTarget(current.effect)?<>
        <h4>Выберите цель</h4>
        {s.members.filter(m=>!m.ghost&&m.id!==s.me).map(m=>
          <button key={m.id} className="member" onClick={()=>apply(m.id)}>
            <Person s={s} m={m}/><Counters stats={m}/><ChevronRight/></button>)}
      </>:<button className="btn primary" onClick={()=>apply()}><Sparkles/>Применить<ChevronRight/></button>}
    </Modal>}
  </div>
}

function Roster({s,me,send}:Board){
  const [target,setTarget]=useState('')
  const vote=s.phase==='vote'
  const canVote=vote&&!me.ghost&&!me.voted
  return <div className="panel roster">
    <h3>{vote?'Голосование':'Участники'}</h3>
    {vote&&<p>{me.ghost?'Призраки наблюдают за голосованием.':me.voted?'Вы проголосовали против '+s.members.find(m=>m.id===s.vote)?.name+'.':
      'Выберите, кто покинет бункер. Сила вашего голоса — '+me.voice+'.'}</p>}
    {s.members.map(m=>{
      const selectable=canVote&&m!==me&&!m.ghost
      return <button key={m.id} type="button" className={'member '+(target===m.id||s.vote===m.id?'selected':'')}
        disabled={!selectable} onClick={()=>setTarget(m.id)}>
        <Person s={s} m={m}/>{!m.ghost&&<Counters stats={m}/>}
        {selectable?(target===m.id?<Check/>:<ChevronRight/>):(vote?m.voted:m.ready)&&<Check size={17} className="accent"/>}
      </button>
    })}
    <div className="legend"><span><Volume1/>Голос</span><span><Target/>Метки</span><span><Shield/>Защита</span></div>
    {canVote&&<button disabled={!target} className="btn primary" onClick={()=>send({type:'vote',target})}><Vote/>Проголосовать<ChevronRight/></button>}
    {vote&&<small>Проголосовали {s.members.filter(m=>m.voted).length} из {s.members.filter(m=>!m.ghost).length}</small>}
  </div>
}

function Results({s,me,send}:Board){
  const out=s.members.find(m=>m.id===s.out)
  const end=s.phase==='end'
  return <div className="columns">
    <section className="panel">
      <div className="kicker">{end?<DoorClosed/>:<Ghost/>}{end?'Бункер запечатан':'Игрок выбыл'}</div>
      <h3>{end?(me.ghost?'Вы остались снаружи':'Вы в бункере!'):out===me?'Вы стали призраком':out?.name+' теперь призрак'}</h3>
      {end?<><p>Места в бункере заняли</p>
        {s.members.filter(m=>!m.ghost).map(m=><div key={m.id} className="member"><Person s={s} m={m}/><Shield className="accent"/></div>)}</>:
        <p>В следующем раунде призраки могут наложить проклятие на живых.</p>}
      {s.host===s.me?<button className="btn primary" onClick={()=>send({type:end?'reset':'next'})}>
        {end?<RotateCcw/>:<Play/>}{end?'Вернуться в лобби':'Следующий раунд'}<ChevronRight/></button>:<p>{end?'Ведущий может вернуть всех в лобби.':'Следующий раунд начнётся автоматически.'}</p>}
    </section>
    <section className="panel">
      <h3>Итоги голосования</h3>
      <p>Голоса + метки − защита</p>
      {s.results.map(r=>{
        const m=s.members.find(m=>m.id===r.id)
        return <div key={r.id} className={'result '+(s.out===r.id?'accent':'')}>
          <strong>{m?.name??'Игрок вышел'}{s.out===r.id&&<Skull/>}</strong><span>{r.votes} + {r.mark} − {r.armor} = <strong>{r.score}</strong></span></div>
      })}
      {s.tie&&<small>Ничья. Приоритет выбывания у {scenarios[s.scenario].rule==='hunt'?'раскрытых':'скрытых'} классов, затем решает жребий.</small>}
    </section>
  </div>
}

const phases={lobby:'Комната ожидания',choose:'Выберите класс',discuss:'Обсуждение',vote:'Кто выбывает?',results:'Итоги раунда',end:'Финал игры'}
export function RoomView(props:Props){
  const {s,send}=props
  const me=s.members.find(m=>m.id===s.me)!
  const board={me,s,send}
  useEffect(()=>{window.scrollTo(0,0)},[s.phase,s.round])
  return <main className="game" key={s.phase+s.round}>
    <div className="gameTitle"><div>
      <div className="eyebrow"><i/>{s.phase==='lobby'?'Voidshift':s.code+(s.round?' / Раунд '+s.round:'')+' / Мест '+s.seats}</div>
      <h2>{phases[s.phase]}</h2></div>
      {s.deadline>0&&<Countdown deadline={s.deadline}/>}
    </div>
    {s.phase==='lobby'?<Lobby {...props}/>:s.phase==='results'||s.phase==='end'?<Results {...board}/>:
      <div className="columns play">
        <section>
          {s.phase==='choose'?<Choose {...board}/>:s.phase==='discuss'?<Discuss {...board}/>:<Roster {...board}/>}
        </section>
        <section>
          <Scenario id={s.scenario}/>
          {s.phase==='discuss'&&<Roster {...board}/>}
          {s.round>0&&<div className="panel events"><h3>События</h3>
            {s.lines.slice(-5).reverse().map(l=><p key={l.id}>{l.author&&<strong>{l.author} </strong>}{l.text}</p>)}</div>}
        </section>
      </div>}
  </main>
}
