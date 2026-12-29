import {useEffect, useRef, useState} from 'react'
import type {ReactNode} from 'react'
import { X, Shield, Radio, Microscope, Wrench, ChevronRight, BookOpen, VenetianMask, Ghost, Box, Vote, Users, Flame, TriangleAlert, Plus, Minus, Eye } from 'lucide-react'
import {heroes, specialties, artifacts, scenarios, anomalies} from '../shared/cards'

export function Modal({title,children,close,wide=false}:{title:string,children:ReactNode,close:()=>void,wide?:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog ref={ref} className={wide?'wide':''} onCancel={close} aria-label={title} onClick={e=>{if(e.target===ref.current) close()}}>
    <div className="dialogBody">
      <div className="dialogHead"><h2>{title}</h2><button className="iconButton" aria-label="Закрыть" onClick={close}><X/></button></div>
      {children}
    </div>
  </dialog>
}

import {Portrait} from './portrait'
export {Portrait}

export function Specialty({id}:{id:number}){
  const Icon=[Microscope,Wrench,Shield,Radio][id]
  return <span className="spec"><Icon size={15}/>{specialties[id]}</span>
}
export function Character({id,children,favored}:{id:number,children?:ReactNode,favored?:number}){
  const h=heroes[id]
  return <div className="character panel">
    <div className="photo"><Portrait id={id}/><div><Specialty id={h.specialty}/><h3>{h.name}</h3></div></div>
    <div className="characterBody">
      {favored===h.specialty&&<small className="accent">Раскройтесь для защиты от призраков</small>}
      <h4>{h.power}</h4>
      <p className="effect"><Plus/>{h.text}</p>
      <p className="effect cost"><Minus/>{h.cost}</p>
    </div>
    {children}
  </div>
}

export function Scenario({id}:{id:number}){
  const s=scenarios[id]
  return <div className="scenario panel">
    <span className="kicker"><Flame size={15}/>Сценарий</span>
    <h3>{s.name}</h3><p>{s.story}</p>
    <div className="rule"><TriangleAlert/>{anomalies[s.rule]}</div>
    <div className="rule"><Shield/>Открытый класс «{specialties[s.specialty]}» защищает от новых проклятий.</div>
  </div>
}

export function Collection(){
  const [tab,setTab]=useState(0)
  const [search,setSearch]=useState('')
  const has=(name:string)=>name.toLowerCase().includes(search.toLowerCase().trim())
  const items=tab===0?heroes:tab===1?artifacts:scenarios
  return <>
    <div className="tabs">{['Классы','Артефакты','Сценарии'].map((l,i)=><button key={i} className={tab===i?'active':''} onClick={()=>{setSearch('');setTab(i)}}>{l} <small>{[heroes,artifacts,scenarios][i].length}</small></button>)}</div>
    <input type="search" placeholder="Поиск в коллекции" aria-label="Поиск" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div className={'collection '+(tab?'rows':'')}>
      {tab===0?heroes.map((h,i)=>has(h.name+" "+h.power+" "+h.text)&&<Character id={i} key={i}/>):tab===1?
        artifacts.map((a,i)=>has(a.name)&&<div className="panel item" key={i}><Box/><div><h4>{a.name}</h4><p>{a.text}</p></div></div>):
        scenarios.map((s,i)=>has(s.name)&&<Scenario id={i} key={i}/>)}
    </div>
    {!items.some(v=>has(v.name+("power" in v?" "+v.power+" "+v.text:"")))&&<p>Ничего не найдено</p>}
  </>
}
const guide=[
  [Users,'Цель — попасть в бункер','На всех мест не хватит. Останется половина группы с округлением вниз. Убедите остальных, что именно вы нужны в этом сценарии. Общайтесь за столом или в чате.'],
  [VenetianMask,'Выберите героя','На выбор из двух классов есть 45 секунд. Затем решит случай. Класс можно раскрыть бесплатно во время обсуждения. Если его специальность подходит сценарию, новые проклятия на вас не действуют.'],
  [Eye,'Откройте одну карту досье','В начале обсуждения выберите, что рассказать о себе. Остальные карты видны только вам, пока их не откроет или не прочтёт чья-то способность. При тайм-ауте обязательная карта откроется случайно.'],
  [Box,'Решите, что сыграть','Одно действие за раунд. Сила класса доступна раз за игру и раскрывает героя. Артефакт меняется каждый раунд. Можно пропустить действие. Изменения досье сохраняются, ограничения хода и голосования действуют до конца раунда, если на карте не сказано иначе.'],
  [Radio,'Обсудите и нажмите «Я готов»','Сравните досье во вкладке «Игроки». Новые правила и личные сведения появятся на вашем экране. Когда все готовы или время истечёт, начнётся голосование.'],
  [Vote,'Выберите, кто выбывает','Каждый живой подаёт один голос против другого игрока. Выбывает тот, против кого больше голосов. При равенстве сначала выбывают скрытые классы, затем решает жребий. Сценарий и способности могут изменить правила раунда.'],
  [Ghost,'Играйте после выбывания','Призраки остаются в чате. Каждое обсуждение можно раскрыть чужую карту, отключить артефакт или подменить багаж. Голосовать могут только живые.'],
] as const
export function Rules({close}:{close:()=>void}){
  return <div className="guide">{guide.map(([Icon,title,body])=>
    <div className="item" key={title}><Icon/><div><h4>{title}</h4><p>{body}</p></div></div>)}
    <button className="btn primary" onClick={close}><BookOpen/>Понятно<ChevronRight/></button></div>
}
