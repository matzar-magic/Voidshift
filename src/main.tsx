import {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import { Settings, Volume2, VolumeX, CircleHelp, Users, Clock3, Plus, ChevronRight, LogIn, Eye, EyeOff, ArrowUpRight, LogOut, X, MessageSquare, SendHorizontal, BookOpen, Settings2, Layers, Check } from 'lucide-react'
import type {Send, Snapshot} from '../shared/protocol'
import {useRoom, sound} from './session'
import {Collection, Rules, Modal, Portrait} from './ui'
import {RoomView} from './room'
import '@fontsource/oswald/cyrillic-600.css'
import '@fontsource/oswald/latin-600.css'
import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/golos-text'
import '@fontsource/ibm-plex-mono/cyrillic-500.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'

type Dialog='rules'|'create'|'join'|'collection'|'settings'|'leave'|'chat'|null
type Open=(modal:Dialog)=>void
const titles = {rules:'Как играть',create:'Создать комнату',join:'Войти в комнату',collection:'Коллекция карт',settings:'Настройки',leave:'Выйти из комнаты?',chat:'Чат и события'}
const roomCode=new URLSearchParams(location.search).get('room')?.slice(0,5).toUpperCase()||''

function Home({open,online}:{open:Open,online:boolean}){
  return <>
    <main className="home">
      <div className="menu">
        <div className="eyebrow"><i/>Карточная игра на выживание</div>
        <h1 aria-label="Voidshift">VOID<span>SHIFT</span></h1>
        <div className="facts"><Users/>3–12 игроков<b/><Clock3/>15–30 минут</div>
        <div className="actions">
          <button className="btn primary" onClick={()=>open('create')}><Plus/>Создать комнату<ChevronRight/></button>
          <button className="btn" onClick={()=>open('join')}><LogIn/>Войти в комнату<ChevronRight/></button>
        </div>
      </div>
    </main>
    <footer>
      <div className="status"><i className={'led '+(online?'':'off')}/>{online?'Сервер в сети':'Подключение…'}<b/><span>v2.0.0</span></div>
      <button className="archive" onClick={()=>open('collection')}>
        <div className="fan">{[12,3,14].map(id=><Portrait key={id} id={id}/>)}</div>
        Коллекция карт<ArrowUpRight size={17}/>
      </button>
    </footer>
  </>
}

function Entry({create,send,online}:{create:boolean,send:Send,online:boolean}){
  const [name,setName]=useState(localStorage.nickname||'')
  const [code,setCode]=useState(roomCode)
  const [password,setPassword]=useState('')
  const [show,setShow]=useState(false)
  const Icon=create?Plus:LogIn
  return <form className="entry" onSubmit={e=>{
    e.preventDefault()
    if(!name.trim())return
    localStorage.nickname=name.trim()
    send({type:create?'create':'join',name:name.trim(),code,password})
  }}>
    <label>Ваше имя<input autoFocus autoComplete="nickname" value={name} onChange={e=>setName(e.target.value)} placeholder="Введите имя" required maxLength={18}/></label>
    {!create&&<label>Код комнаты<input autoCapitalize="characters" autoComplete="off" value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/\s/g,''))} placeholder="5 символов" required maxLength={5}/></label>}
    <label>Пароль <span>{create?'необязательно':'если установлен'}</span>
      <div className="withButton"><input autoComplete={create?'new-password':'off'} type={show?'text':'password'} placeholder={create?'Для закрытой комнаты':'Пароль комнаты'} value={password} maxLength={32} onChange={e=>setPassword(e.target.value)}/>
      <button type="button" aria-label={show?'Скрыть пароль':'Показать пароль'} onClick={()=>setShow(!show)}>{show?<EyeOff/>:<Eye/>}</button></div>
    </label>
    <button className="btn primary" disabled={!online||!name.trim()||(!create&&code.length!==5)}><Icon/>{online?(create?'Создать комнату':'Войти в комнату'):'Подключение…'}<ChevronRight/></button>
  </form>
}

function Chat({s,send}:{s:Snapshot,send:Send}){
  const [value,setValue]=useState('')
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{ if(ref.current)ref.current.scrollTop=ref.current.scrollHeight },[s.lines.at(-1)?.id])
  return <>
    <div className="lines" ref={ref}>{s.lines.map(line=><p className={line.author?'message':''} key={line.id}>
      {line.author&&<strong>{line.author} </strong>}{line.text}</p>)}</div>
    <form className="chatInput" onSubmit={e=>{e.preventDefault();if(value.trim()){send({type:'chat',text:value});setValue('')}}}>
      <input placeholder="Сообщение" aria-label="Сообщение" value={value} onChange={e=>setValue(e.target.value)} maxLength={240}/>
      <button className="iconButton" disabled={!value.trim()} aria-label="Отправить"><SendHorizontal/></button>
    </form>
  </>
}

function App(){
  const {state:s,online,outdated,notice,notify,address,send}=useRoom()
  const [modal,open]=useState<Dialog>(roomCode&&!sessionStorage.room?'join':null)
  const [mute,setMute]=useState(localStorage.muted==='1')
  const [volume,setVolume]=useState(Number(localStorage.volume??.6))
  const [motion,setMotion]=useState(localStorage.still!=='1')
  const [read,setRead]=useState(0)
  const [big,setBig]=useState(localStorage.large==='1')
  function toggleMute(){localStorage.muted=mute?'0':'1';setMute(!mute);if(mute)sound()}
  useEffect(()=>{open(old=>s?.code||old==='leave'||old==='chat'?null:old); setRead(0)},[s?.code])
  useEffect(()=>{if(modal==='chat')setRead(s?.lines.at(-1)?.id||0)},[modal,s])
  function close(){
    if(!s&&location.search) history.replaceState(null,'','/')
    open(null)
  }
  const alert=notice&&<div className="toast" role="alert">{notice}</div>
  const last=s?.lines.findLast(l=>l.author)
  return <div className={'app '+(s?'inGame ':'')+(motion?'':'still ')+(big?'large':'')} onClickCapture={e=>{
    if((e.target as HTMLElement).closest('button'))sound()
  }}>
    <div className="backdrop"/>
    <div className="embers" aria-hidden="true">{Array.from({length:26},(_,i)=>
      <i key={i} style={{left:48+(i*19.7)%52+'%',bottom:5+(i*3.1)%46+'%',animationDelay:-(i*7.3)%13+'s',animationDuration:7+i%8+'s'}}/>)}</div>
    <header>
      <div className="brand"><img alt="" src="/mark.svg"/>VOIDSHIFT</div>
      <nav>
    {s&&<button className="iconButton chatButton" aria-label="Чат и события" onClick={()=>open('chat')}><MessageSquare/>{last && last.id>read&&<i className="led"/>}<span>Чат и события</span></button>}
        {s&&<button className="iconButton" title="Коллекция карт" aria-label="Коллекция карт" onClick={()=>open('collection')}><Layers/></button>}
        <button className="help" aria-label="Как играть" onClick={()=>open('rules')}><CircleHelp/><span>Как играть</span></button>
        <b/>
        <button className="iconButton mute" title={mute?'Включить звук':'Выключить звук'} aria-label={mute?'Включить звук':'Выключить звук'} onClick={toggleMute}>{mute?<VolumeX/>:<Volume2/>}</button>
        <button className="iconButton" aria-label="Настройки" onClick={()=>open('settings')}><Settings/></button>
        {s&&<button className="iconButton" aria-label="Выйти из комнаты" onClick={()=>open('leave')}><LogOut/></button>}
      </nav>
    </header>
    {s?<RoomView s={s} send={send} notify={notify} address={address}/>:<Home open={open} online={online}/>}
    {outdated&&<div className="toast" role="alert">Запущен старый сервер. Перезапустите npm run dev и откройте адрес из терминала.</div>}
    {s&&!online&&!outdated&&<div className="toast">Восстанавливаем соединение…</div>}
    {modal&&<Modal title={titles[modal]} close={close} wide={modal==='collection'}>
      {(modal==='create'||modal==='join')&&<Entry send={send} create={modal==='create'} online={online}/>}
      {modal==='rules'&&<Rules close={close}/>}
      {modal==='collection'&&<Collection/>}
      {modal==='chat'&&s&&<Chat s={s} send={send}/>}
      {modal==='settings'&&<div className="entry">
        <button className="switch" onClick={toggleMute}><Volume2/>Звуковые эффекты<i className={mute?'':'checked'}/></button>
        <label>Громкость <span>{Math.round(volume*100)}%</span>
          <input type="range" min="0" max="1" step=".05" value={volume} disabled={mute}
          onChange={e=>{localStorage.volume=e.target.value;setVolume(+e.target.value)}} onPointerUp={()=>sound('phase')}/></label>
        <button className="switch" onClick={()=>{localStorage.still=motion?'1':'0';setMotion(!motion)}}><Settings2/>Анимация<i className={motion?'checked':''}/></button>
        <button className="switch" onClick={()=>{localStorage.large=big?'0':'1';setBig(!big)}}><BookOpen/>Крупный текст карт<i className={big?'checked':''}/></button>
        <button className="btn primary" onClick={close}><Check/>Готово<ChevronRight/></button>
      </div>}
      {modal==='leave'&&s&&<div className="entry">
        <p>{s.phase==='lobby'||s.phase==='end'?'Вы покинете комнату '+s.code+'.':'Бот продолжит игру за вас. Вернуться в эту партию не получится.'}</p>
        <button className="btn primary" onClick={()=>{send({type:'leave'});close()}}><LogOut/>Выйти<ChevronRight/></button>
        <button className="simple" onClick={close}><X/>Отмена</button>
      </div>}
      {alert}
    </Modal>}
    {!modal&&alert}
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
