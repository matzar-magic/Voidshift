import {useEffect, useState} from 'react'
import {QRCodeSVG} from 'qrcode.react'
import {Backpack, HeartPulse, Fingerprint, Cake, Palette, Skull as Fear, ChevronDown, EyeOff, Radio, ListChecks, LockKeyhole, NotebookTabs, ScrollText, ArrowRight, Box, Bot, Check, ChevronRight, Copy, Crown, DoorClosed, Eye, Ghost, Lock, Play, Plus, Radar, RotateCcw, Send as SendIcon, Shield, Skull, Sparkles, Timer, Users, VenetianMask, Vote, X, Zap } from 'lucide-react'
import type {Member, Ability, Send, Snapshot, Line} from '../shared/protocol'
import {heroes,scenarios,fields,labels,anomalies,specialties,type Field} from '../shared/cards'
import {Character,Modal,Portrait,Scenario} from './ui'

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
      <p className="inviteHint">Друзья могут отсканировать QR-код или ввести код комнаты.{s.locked&&" Пароль передайте отдельно."}</p>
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
    <p className="prompt">Сила класса доступна раз за партию. При применении все узнают вашего героя.</p>
    <div className="choice">
      {s.options.map(id=><Character key={id} id={id} favored={scenarios[s.scenario].specialty}>
        <button className={'btn '+(me.hero===null||me.hero===id?'primary':'')} disabled={me.hero!==null} onClick={()=>send({type:'choose',hero:id})}>
          {me.hero===id?<Check/>:<VenetianMask/>}{me.hero===id?'Выбрано':'Выбрать'}<ChevronRight/></button>
      </Character>)}
    </div>
    <p className="hint">{me.chosen?'Ждём остальных игроков.':'Если время истечёт, класс выберется случайно.'} Выбрали {s.members.filter(m=>m.chosen).length} из {s.members.length}</p>
  </>
}

const icons={age:Cake,health:HeartPulse,hobby:Palette,bag:Backpack,fear:Fear,secret:Fingerprint}
function Dossier({m,available=[],select}:{m:Member,available?:Field[],select?:(f:Field)=>void}){
  return <div className="dossier">{fields.map(f=>{
    const Icon=icons[f]
    const open=m.open.includes(f)
    const canPick=available.includes(f)
    return <button type="button" className={'trait '+f+(open?' shown':'')+(canPick?' selectable':'')}
      disabled={!canPick} key={f} onClick={()=>select?.(f)}>
      <span><Icon/>{labels[f]}{open?<Eye aria-label="Видно всем"/>:canPick?<ArrowRight/>:<EyeOff aria-label="Закрыто"/>}</span>
      <strong>{m.dossier[f]??'Скрыто'}</strong>
    </button>
  })}</div>
}

function Tags({m}:{m:Member}){
  return m.status.length>0?<div className="tags">{m.status.map(t=><span key={t}>{t}</span>)}</div>:null
}
function FileView({m,s,close}:{m:Member,s:Snapshot,close:()=>void}){
  const hero=m.hero===null?null:heroes[m.hero]
  return <Modal title="Досье игрока" close={close}>
    <div className="detail">
      <Person m={m} s={s}/>
      <Tags m={m}/>
      <Dossier m={m}/>
      {hero&&<div className="detailPower"><h4>{hero.power}</h4><p>{hero.text}</p><p className="cost">{hero.cost}</p></div>}
    </div>
  </Modal>
}

function ChooseMove({s,send,ability,close}:{s:Snapshot,send:Send,ability:Ability,close:()=>void}){
  const [target,setTarget]=useState('')
  const [field,setField]=useState<Field>()
  const choice=ability.choices.find(c=>c.id===target)
  const valid=choice&&(!choice.fields.length||field&&choice.fields.includes(field))
  return <Modal title={ability.name} close={close}>
    <div className="detail">
      <div><p>{ability.text}</p>{ability.cost&&<p className="cost">{ability.cost}</p>}</div>
      {ability.reason?<p className="warning">{ability.reason}</p>:<>
        {ability.choices[0].id&&<div className="targets">
          <h4>Кого выбрать?</h4>
          {ability.choices.map(c=>{
            const m=s.members.find(m=>m.id===c.id)!
            return <button key={c.id} className={'member '+(target===c.id?'selected':'')}
              onClick={()=>{setTarget(c.id);setField(undefined)}} aria-pressed={target===c.id}>
              <Person m={m} s={s}/>{target===m.id?<Check/>:<ChevronRight/>}
            </button>
          })}
        </div>}
        {choice&&choice.fields.length>0&&<div>
          <h4>Какая карта?</h4>
          <div className="fieldChoices">{choice.fields.map(f=>{
            const Icon=icons[f]
            return <button key={f} aria-pressed={field===f} onClick={()=>setField(f)}><Icon/>{labels[f]}</button>
          })}</div>
        </div>}
        <button disabled={!valid} className="btn primary" onClick={()=>{
          send({type:'play',move:ability.move,target,field,effect:ability.effect});close()
        }}><Sparkles/>Применить<ChevronRight/></button>
      </>}
    </div>
  </Modal>
}

function EventLine({line}:{line:Line}){
  if(line.detail)return <details className="eventDetail">
    <summary>{line.text}<ChevronDown size={16}/></summary><p>{line.detail}</p>
  </details>
  return <p>{line.author&&<strong>{line.author} </strong>}{line.text}</p>
}

function Intel({s}:{s:Snapshot}){
  if(!s.intel.length)return null
  return <div className="intel">
    <strong><LockKeyhole/>Только для вас</strong><p>{s.intel[0]}</p>
    {s.intel.length>1&&<details><summary>Остальные сведения · {s.intel.length-1}</summary>
      {s.intel.slice(1).map((text,i)=><p key={i}>{text}</p>)}</details>}
  </div>
}
function Laws({s}:{s:Snapshot}){
  return s.laws.length?<div className="laws">{s.laws.map(law=><p key={law}><Radio/>{law}</p>)}</div>:null
}
function Discuss({s,me,send}:Board){
  const [field,pickField]=useState<Field>()
  const [effect,setEffect]=useState<Ability['effect']>()
  const [view,setView]=useState(false)
  const [showClass,setShowClass]=useState(false)
  const active=s.moves.find(a=>a.effect===effect)
  const hero=heroes[me.hero!]
  const step=s.required?1:!s.action&&!me.ready?2:3
  const required=s.required
  const available=s.moves.some(a=>!a.reason)
  const readyCount=s.members.filter(m=>m.ready).length
  return <section className="hand">
    <div className={'heroStrip '+(me.ghost?'spirit':'')}>
      <button type="button" className="heroInfo" aria-label="Мои карты" onClick={()=>setView(true)}>
        <div className="avatar">{me.ghost?<Ghost/>:<Portrait id={me.hero!}/>}</div>
        <div className="identity"><small>{me.ghost?hero.name:me.revealed?'Класс открыт':'Класс скрыт'}</small><h3>{me.ghost?'Вы призрак':hero.name} <ChevronRight size={15}/></h3></div>
      </button>
      {!me.ghost&&!me.revealed&&!me.ready?<button className="chip" onClick={()=>setShowClass(true)}><Eye/>Раскрыть класс</button>:
        <button className="chip" onClick={()=>setView(true)}><NotebookTabs/>Досье</button>}
    </div>
    <Tags m={me}/>
    <Intel s={s}/>
    {!me.ghost&&<div className="steps">{['Досье','Действие','Готовность'].map((title,i)=>
      <div key={title} className={i+1===step?'now':i+1<step?'done':''}>
        {i+1<step?<Check/>:<b>{i+1}</b>}{title}
      </div>)}</div>}
    {required?<div className="yourCards">
      <h3>Откройте одну карту</h3>
      <p>Выберите, что рассказать о себе. Значок глаза отмечает уже открытые карты.</p>
      <Dossier m={me} available={s.available} select={pickField}/>
      <small className="caption"><Timer/>Когда время истечёт, откроется случайная карта.</small>
    </div>:<>

      {s.available.length>0&&<details className="optional"><summary>Можно открыть карту по желанию</summary>
        <Dossier m={me} available={s.available} select={pickField}/></details>}
      {s.action&&<div className="played"><Check/>Сыграно · {s.action}</div>}
      {(s.action||me.ready)&&<div className="talk"><small>Вопрос для обсуждения</small><p>{scenarios[s.scenario].prompt}</p></div>}
      {me.ready?<div className="waitCard">
        <h4>Ждём остальных</h4>
        <p>Готовы {readyCount} из {s.members.length}. Пока можно изучить досье и обсудить выбор.</p>
      </div>:s.action?<p>Ход сделан. Когда закончите обсуждение, подтвердите готовность.</p>:<>
        <div><h3>{me.ghost?'Выберите проклятие':'Сыграйте одну карту'}</h3>
          <p className="prompt">{available?me.ghost?'Помешайте живым. Призраки не голосуют.':'Можно сохранить силу героя на другой раунд.': 'Доступных действий нет. Подтвердите готовность.'}</p>
        </div>
        {s.moves.map(a=>{
          const power=a.move==='power'
          const Icon=me.ghost?Ghost:power?Zap:Box
          return <button className={'playCard item '+(power?'power':me.ghost?'curse':'artifact')} key={a.move}
            disabled={!!a.reason} onClick={()=>setEffect(a.effect)}>
            <Icon/>
            <div><small>{power?'Класс · раз за игру':me.ghost?'Проклятие':'Артефакт · обновится в новом раунде'}</small>
              <h4>{a.name}</h4>
              <p>{a.reason||a.text}</p>
              {a.cost&&!a.reason&&<p className="cost">{a.cost}</p>}
            </div>
            {a.reason?<Lock/>:<ChevronRight/>}
          </button>
        })}
      </>}
      <button className={'btn readyButton '+(!me.ready&&(s.action||!available)?'primary':'')} onClick={()=>send({type:'ready'})}>
        <Check/>{me.ready?'Отменить готовность':s.action||!available?'Я готов':'Пропустить ход'}<span>{readyCount}/{s.members.length}</span>
      </button>
    </>}
    {view&&<FileView m={me} s={s} close={()=>setView(false)}/>}
    {field&&<Modal title={'Открыть карту «'+labels[field]+'»?'} close={()=>pickField(undefined)}>
      <div className="detail"><div><small>Это увидят все игроки</small><h3>{me.dossier[field]}</h3></div>
        {s.available.includes(field)?<button className="btn primary" onClick={()=>{send({type:'open',field});pickField(undefined)}}><Eye/>Открыть всем<ChevronRight/></button>:<p>Карта уже открыта. Выберите другую.</p>}
      </div>
    </Modal>}
    {showClass&&<Modal title="Раскрыть свой класс?" close={()=>setShowClass(false)}>
      <div className="detail"><p>Все увидят, что вы — {hero.name}. Это бесплатно и не заменяет открытие карты досье. Класс останется видимым до финала.</p>
        {hero.specialty===scenarios[s.scenario].specialty&&<p className="accent">Специальность защитит вас от новых проклятий.</p>}
        <button className="btn primary" onClick={()=>{send({type:'reveal'});setShowClass(false)}}><Eye/>Раскрыть класс<ChevronRight/></button></div>
    </Modal>}
    {active&&<ChooseMove s={s} send={send} ability={active} close={()=>setEffect(undefined)}/>}
  </section>
}

function Roster({s,me,send}:Board){
  const [target,setTarget]=useState('')
  const [view,setView]=useState('')
  const selected=s.members.find(m=>m.id===view)
  const vote=s.phase==='vote'
  const canVote=vote&&!!s.candidates.length&&!me.voted
  const name=(id:string)=>s.members.find(m=>m.id===id)?.name
  const ballots=s.members.filter(m=>m.ballot)
  return <div className="panel roster players">
    <div className="row"><h3>{vote?'Голосование':'Игроки'}</h3>
      {vote?<span className="count">{s.voted} / {s.voters}</span>:<small>В живых {s.members.filter(m=>!m.ghost).length}</small>}</div>
    {vote?<p>{me.ghost?'У призраков нет голоса. Ждите итогов.':me.voted?'Ваш выбор — '+name(s.vote)+'. Ждём других игроков.':
      canVote?'Выберите, кто покинет бункер. Кнопка досье справа откроет подробности.':'В этом раунде вы пропускаете голосование.'}</p>:
      <p className="prompt">Нажмите на игрока, чтобы прочитать досье.</p>}
    {ballots.length>0&&<div className="intel"><strong><Eye/>Доступные бюллетени</strong>
      {ballots.map(m=><p key={m.id}>{m.name} → {name(m.ballot)}</p>)}</div>}
    {s.members.map(m=>{
      const selectable=canVote&&s.candidates.includes(m.id)
      return <div key={m.id} className={'playerRow '+(target===m.id||s.vote===m.id?'selected':'')+(m.ghost?' out':'')}>
        <div className="row">
          <button type="button" aria-pressed={selectable?target===m.id:undefined}
            className={'member '+(selectable?'candidate':'')}
            onClick={()=>selectable?setTarget(m.id):setView(m.id)}>
            <Person s={s} m={m}/>
            {selectable?<span className="ballotPick">{target===m.id&&<Check/>}</span>:
              (vote?m.voted:s.phase==='discuss'&&m.ready)&&<Check size={17} className="accent"/>}
          </button>
          <button className="inspect" aria-label={'Досье · '+m.name} onClick={()=>setView(m.id)}><NotebookTabs/></button>
        </div>
        <Tags m={m}/>
        {!!m.open.length&&<div className="publicFacts">{m.open.map(f=>{
          const Icon=icons[f]
          return <span key={f} title={labels[f]}><Icon/>{m.dossier[f]}</span>
        })}</div>}
      </div>
    })}
    {canVote&&<div className="cast"><button disabled={!target} className="btn primary" onClick={()=>send({type:'vote',target})}><Vote/>Проголосовать<ChevronRight/></button>
      {target&&<small>Против игрока {name(target)}</small>}</div>}
    {selected&&<FileView m={selected} s={s} close={()=>setView('')}/>}
  </div>
}

function Results({s,me,send}:Board){
  const out=s.members.find(m=>m.id===s.out)
  const end=s.phase==='end'
  return <div className="columns">
    <section>
      <div className="panel verdict">
        <div className="kicker">{end?<DoorClosed/>:<Ghost/>}{end?'Бункер запечатан':'Игрок выбыл'}</div>
        <h3>{end?(me.ghost?'Вы остались снаружи':'Вы в бункере!'):out===me?'Вы стали призраком':out?.name+' теперь призрак'}</h3>
        {end?<><p>Места в бункере заняли</p>
          {s.members.filter(m=>!m.ghost).map(m=><div key={m.id} className="member"><Person s={s} m={m}/><Shield className="accent"/></div>)}</>:
          <p>В следующем обсуждении призраки смогут помешать живым, сыграв проклятие.</p>}
        {s.host===s.me?<button className="btn primary" onClick={()=>send({type:end?'reset':'next'})}>
          {end?<RotateCcw/>:<Play/>}{end?'Вернуться в лобби':'Следующий раунд'}<ChevronRight/></button>:<p>{end?'Ведущий может вернуть всех в лобби.':'Следующий раунд начнётся автоматически.'}</p>}
      </div>
      <div className="panel verdict">
        <h3>Итоги голосования</h3>
        <p>{s.outcome}</p><Laws s={s}/>
        {s.results.map(r=>{
          const m=s.members.find(m=>m.id===r.id)
          return <div key={r.id} className={'result '+(s.out===r.id?'accent':'')}>
            <strong>{m?.name??'Игрок вышел'}{s.out===r.id&&<Skull/>}</strong><span>{r.votes} <Vote/></span></div>
        })}
      </div>
      <Intel s={s}/>
    </section>
    <Roster me={me} s={s} send={send}/>
  </div>
}

function Briefing({s}:{s:Snapshot}){
  const scene=scenarios[s.scenario]
  return <details className="briefing">
    <summary><span><Radio/>{scene.name}</span><ChevronDown/></summary>
    <p>{scene.story} {scene.prompt}</p>
    <p><Shield/>Если раскрыть класс «{specialties[scene.specialty]}», новые проклятия не подействуют.</p>
  </details>
}

function Table({s,me,send}:Board){
  const [page,setPage]=useState(0)
  const board={s,me,send}
  const discussing=s.phase==='discuss'
  return <>
    <div className="situation"><Briefing s={s}/><div className="anomaly">{anomalies[scenarios[s.scenario].rule]}</div></div>
    <Laws s={s}/>
    {discussing&&<div className="mobileTabs">
      {[['Мой ход',ListChecks],['Игроки',Users],['События',ScrollText]].map(([label,Icon],i)=>
        <button key={i} aria-pressed={page===i} onClick={()=>{setPage(i);window.scrollTo(0,0)}}><Icon/>{String(label)}</button>)}
    </div>}
    <div className={'columns play table page'+page}>
      <section className="turn">
        {discussing?<Discuss {...board}/>:<><Intel s={s}/><Roster {...board}/></>}
      </section>
      <section className="side">
        {discussing&&<Roster {...board}/>}
        <div className="panel events"><h3>События</h3>
          {s.lines.slice(-18).reverse().map(l=><EventLine key={l.id} line={l}/>)}</div>
      </section>
    </div>
  </>
}

const phases={lobby:'Комната ожидания',choose:'Выберите класс',discuss:'Обсуждение',vote:'Кто выбывает?',results:'Итоги раунда',end:'Финал игры'}
export function RoomView(props:Props){
  const {s,send}=props
  const me=s.members.find(m=>m.id===s.me)!
  const board={me,s,send}
  useEffect(()=>{window.scrollTo(0,0)},[s.phase,s.round])
  return <main className={'game '+s.phase} key={s.phase+s.round}>
    <div className="gameTitle"><div>
      <div className="eyebrow"><i/>{s.phase==='lobby'?'Voidshift':s.code+(s.round?' / Раунд '+s.round:'')+' / Мест '+s.seats}</div>
      <h2>{phases[s.phase]}</h2></div>
      {s.deadline>0&&<Countdown deadline={s.deadline}/>}
    </div>
    {s.phase==='lobby'?<Lobby {...props}/>:s.phase==='results'||s.phase==='end'?<Results {...board}/>:
      s.phase==='choose'?<div className="columns play"><section><Choose {...board}/></section><Scenario id={s.scenario}/></div>:
      <Table {...board}/>}
  </main>
}
