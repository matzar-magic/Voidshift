import { randomInt, randomUUID } from 'node:crypto'
import { heroes, artifacts, fields, labels, scenarios } from '../shared/cards.js'
import type { Field } from '../shared/cards.js'
import type { Action, Phase, Snapshot, Line, Result, Member } from '../shared/protocol.js'
import { pick,deal } from './decks.js'
import { matchData, roundData, circulate, moves, resolve, hidden, statuses } from './powers.js'

function check(condition:unknown, message='Сейчас это действие недоступно.'): asserts condition {
  if (!condition) throw new Error(message)
}
const botNames = ['Искра', 'Маяк', 'Ворон', 'Пепел', 'Морж', 'Сова', 'Север', 'Марс', 'Гайка', 'Радар', 'Эхо', 'Ноль']
export class Player {
  id = randomUUID() as string
  token = randomUUID() as string
  online = true
  disconnected = 0
  game = matchData()
  constructor(public name:string, public bot = false) {}
}

export class Room {
  players:Player[] = []
  host = ''
  phase:Phase = 'lobby'
  deadline = 0
  round = 0
  scenario = -1
  chosenScenario = -1
  duration = 90
  lines:Line[] = []
  serial = 0
  results:Result[] = []
  out = ''
  tie = false
  outcome = ''
  decree?: {kind:'duel'|'pact'|'orbit'|'guard'|'stunt',a:string,b:string,law:string}
  judge = ''
  seal=false
  blackout=false
  publicVote=false
  lastActive = Date.now()
  constructor(public code:string, private password:string) {}

  get alive(){return this.players.filter(p=>!p.game.ghost)}
  get seats(){return Math.floor(this.players.length/2)}
  get rule(){return scenarios[this.scenario]?.rule}
  log(text:string, author?:string, detail?:string){
    this.lines.push({id:++this.serial, text, author, detail})
    if(this.lines.length>100) this.lines.shift()
  }
  join(name:string, password:string, bot=false) {
    check(this.phase==='lobby','Партия уже идёт.')
    check(password===this.password,'Неверный пароль комнаты.')
    check(this.players.length<12,'В комнате нет места.')
    check(typeof name==='string' && name.trim() && name.trim().length<=18,'Введите имя до 18 символов.')
    name = name.trim()
    check(!this.players.some(p=>p.name.toLowerCase()===name.toLowerCase()),'Это имя уже занято.')
    const p = new Player(name,bot)
    this.players.push(p)
    if(!this.host) this.host=p.id
    this.log(name+' в комнате.')
    return p
  }
  newHost() {
    this.host=this.players.find(p=>p.online && !p.bot)?.id ||
      this.players.find(p=>!p.bot)?.id || ''
  }
  leave(p:Player) {
    this.log(p.name+' покидает комнату.')
    if(this.phase==='lobby'|| this.phase==='end'){
      this.players=this.players.filter(q=>q!==p)
    }else{
      p.bot=true
      p.online=true
      p.token=randomUUID()
      this.automate(p)
    }
    if(this.host===p.id) this.newHost()
    this.progress()
  }
  required(p:Player){
    return this.phase==='discuss'&&!p.game.ghost&&!p.game.opened&&hidden(p).length>0
      && !(this.rule==='masked'&&this.round===1)
  }
  open(p:Player,field:Field|undefined){
    const g=p.game
    check(this.phase==='discuss'&&!g.ready&&!g.ghost&&!g.opened&&field&&hidden(p).includes(field),
      'Выберите одну закрытую карту досье.')
    g.open.add(field)
    g.opened=true
    this.log(p.name+' · открыта карта «'+labels[field]+'»')
  }
  play(p:Player,a:Action){
    check(!this.required(p),'Сначала откройте одну карту досье.')
    const ability=moves(this,p).find(m=>m.move===a.move)
    check(ability,'Можно сыграть одну карту до готовности.')
    check(!ability.reason,ability.reason)
    check(a.effect===undefined||a.effect===ability.effect,'Карта изменилась. Выберите действие заново.')
    const choice=ability.choices.find(c=>c.id===(a.target??''))
    check(choice,'Эта цель больше недоступна.')
    check(choice.fields.length?a.field&&choice.fields.includes(a.field):!a.field,'Выберите доступную категорию.')
    resolve(this,p,ability,this.players.find(q=>q.id===choice.id),a.field)
  }
  eligible(){
    const d=this.decree
    return this.alive.filter(q=>{
      if(d?.kind==='orbit')return q.id!==d.a
      if(d?.kind==='duel')return q.id===d.a||q.id===d.b
      return true
    })
  }
  candidates(p:Player) {
    if(p.game.noVote||p.game.ghost)return []
    const d=this.decree
    return this.eligible().filter(q=>{
      if(q===p)return false
      return d?.kind!=='pact'||!((p.id===d.a&&q.id===d.b)||(p.id===d.b&&q.id===d.a))
    })
  }
  automate(p:Player) {
    const g=p.game
    if(this.phase==='choose') g.hero??=pick(g.options)
    if(this.phase==='discuss'&&!g.ready){
      if(this.required(p))this.open(p,pick(hidden(p)))
      const available=moves(this,p).filter(m=>!m.reason)
      if(available.length){
        const m=pick(available)
        const choice=pick(m.choices)
        this.play(p,{type:'play',move:m.move,target:choice.id,field:choice.fields.length?pick(choice.fields):undefined})
      }
      g.ready=true
    }
    if(this.phase==='vote'&&!g.vote){
      const targets=this.candidates(p)
      if(targets.length){
        const disclosed=targets.map(q=>q.game.boxed?0:q.game.open.size)
        g.vote=pick(targets.filter((_,i)=>disclosed[i]===Math.min(...disclosed))).id
      }
    }
  }
  setPhase(phase:Phase, seconds=0) {
    this.phase=phase
    this.deadline=seconds?Date.now()+seconds*1000:0
    for(const p of this.players) if(p.bot) this.automate(p)
  }
  start() {
    check(this.phase==='lobby' && this.players.length>=3, 'Нужно минимум 3 игрока. Можно добавить ботов.')
    check(this.players.every(p=>p.online),'Дождитесь подключения всех игроков или удалите отключённых.')
    this.scenario=this.chosenScenario===-1?randomInt(scenarios.length):this.chosenScenario
    const deck=heroes.map((_,i)=>i)
    const draw=()=>deck.splice(randomInt(deck.length),1)[0]
    for(const p of this.players) p.game.options=[draw(),draw()]
    this.log('Сценарий · '+scenarios[this.scenario].name)
    this.setPhase('choose',45)
  }
  tally(){
    const d=this.decree
    function countAs(id:string){
      if(d?.kind==='stunt'&&id===d.a)return d.b
      if((d?.kind==='guard'||d?.kind==='stunt')&&id===d.b)return d.a
      return id
    }
    const pool=this.eligible().filter(q=>!(d?.kind==='guard'&&q.id===d.b))
    this.results=pool.map(p=>({
      id:p.id,votes:this.alive.filter(q=>countAs(q.game.vote)===p.id).length,
    })).sort((a,b)=>b.votes-a.votes)
    const tied=this.results.filter(r=>r.votes===this.results[0].votes)
    this.tie=tied.length>1
    const preferred=tied.filter(r=>this.alive.find(p=>p.id===r.id)!.game.revealed===(this.rule==='hunt'))
    const judged=this.tie&&tied.some(r=>r.id===this.judge)
    this.out=judged?this.judge:pick(preferred.length?preferred:tied).id
    const out=this.alive.find(p=>p.id===this.out)!
    this.outcome=judged?'Ничью решил Арбитр.':!this.tie?'Больше всего голосов.':
      preferred.length===1?'При равенстве выбыл '+(this.rule==='hunt'?'раскрытый':'скрытый')+' класс.':
      'При равенстве решил жребий'+(preferred.length&&preferred.length<tied.length?' среди '+(this.rule==='hunt'?'раскрытых':'скрытых')+' классов':'')+'.'
    for(const p of this.alive){
      if(p.game.recorder)p.game.intel.unshift('Раунд '+this.round+' · '+this.alive.map(q=>
        q.name+' → '+(this.players.find(r=>r.id===q.game.vote)?.name||'пропуск')).join(' • '))
    }
    out.game.ghost=out.game.revealed=true
    this.log(out.name+' теперь призрак.')
    const haunted=this.alive.find(p=>p.id===out.game.haunt)
    if(haunted){
      haunted.game.spent=true
      this.log(haunted.name+' теряет способность по договору с Фантомом.')
    }
    if(this.alive.length<=this.seats){
      this.players.forEach(p=>p.game.revealed=true)
      this.setPhase('end')
    } else this.setPhase('results',18)
  }
  advance(){
    switch(this.phase){
      case 'choose':
        for(const p of this.players) p.game.hero??=pick(p.game.options)
        deal(this.players.map(p=>p.game.hero!)).forEach((dossier,i)=>{
          const g=this.players[i].game
          g.dossier=dossier
          g.original={...dossier}
          if(this.rule==='exposed')g.open.add('age')
          if(this.rule==='fog')g.open.add('fear')
        })
        this.beginRound()
        break
      case 'results': this.beginRound(); break
      case 'discuss':
        for(const p of this.alive)if(this.required(p))this.open(p,pick(hidden(p)))
        this.log('Голосование открыто.')
        this.setPhase('vote',40)
        break
      case 'vote': this.tally(); break
    }
  }
  beginRound(){
    this.round++
    this.decree=undefined
    this.judge=''
    this.seal=this.blackout=false
    this.publicVote=this.rule==='loud'
    this.out=''
    this.outcome=''
    this.tie=false
    this.results=[]
    if(this.rule==='pulse'&&this.round%2===0)circulate(this.alive,'bag')
    const common=this.rule==='resonance'?randomInt(artifacts.length):null
    this.log('Раунд '+this.round+' · Обсуждение')
    for(const p of this.players){
      Object.assign(p.game,roundData())
      if(!p.game.ghost) p.game.artifact=common??randomInt(artifacts.length)
    }
    this.setPhase('discuss',this.duration)
  }
  progress(){
    while((this.phase==='choose' && this.players.every(p=>p.game.hero!==null))||
       (this.phase==='discuss' && this.players.every(p=>p.game.ready))||
       (this.phase==='vote' && this.alive.every(p=>p.game.noVote||p.game.vote))) this.advance()
  }
  tick(now:number){
    let changed=false
    const host=this.players.find(p=>p.id===this.host)
    if(host && !host.online && now-host.disconnected>15000 && this.players.some(p=>!p.bot&&p.online)){
      this.newHost()
      changed=true
    }
    if(this.deadline && now>=this.deadline){
      this.advance()
      this.progress()
      changed=true
    }
    return changed
  }
  act(p:Player,a:Action){
    check(this.players.includes(p))
    const g=p.game
    switch(a.type){
      case 'chat':
        check(typeof a.text==='string'&&a.text.trim()&&a.text.length<=240,'Сообщение должно содержать от 1 до 240 символов.')
        this.log(a.text.trim(),p.name)
        return
      case 'choose':
        check(this.phase==='choose' && g.hero===null && typeof a.hero==='number' && g.options.includes(a.hero))
        g.hero=a.hero
        break
      case 'reveal':
        check(this.phase==='discuss'&&!g.ghost&&!g.ready&&!g.revealed)
        g.revealed=true
        this.log(p.name+' раскрывает класс · '+heroes[g.hero!].name)
        break
      case 'open': this.open(p,a.field); break
      case 'play': this.play(p,a); break
      case 'ready':
        check(this.phase==='discuss')
        check(!this.required(p),'Сначала раскройте одну карту досье.')
        g.ready=!g.ready
        break
      case 'vote':
        check(this.phase==='vote'&&!g.ghost&&!g.vote)
        check(a.target && this.candidates(p).some(q=>q.id===a.target),'Выберите другого живого игрока.')
        g.vote=a.target
        break
      default:
        check(p.id===this.host,'Действие доступно ведущему.')
        if(a.type==='next'){
          check(this.phase==='results')
          this.advance()
        }else if(a.type==='reset'){
          check(this.phase==='end')
          this.round=0
          this.scenario=this.chosenScenario
          this.results=[]
          this.out=''
          this.tie=false
          this.lines=[]
          this.outcome=this.judge=''
          this.decree=undefined
          this.publicVote=this.seal=this.blackout=false
          for(const q of this.players) q.game=matchData()
          this.setPhase('lobby')
        }else{
          check(this.phase==='lobby')
          switch(a.type){
            case 'addBot': this.join(botNames.find(n=>!this.players.some(q=>q.name.toLowerCase()===n.toLowerCase()))||'Бот',this.password,true); break
            case 'kick': {
              const q=this.players.find(q=>q.id===a.target)
              check(q&&q!==p)
              this.leave(q)
              break
            }
            case 'setup':
              if(a.duration!==undefined){
                check([45,90,150,240].includes(a.duration))
                this.duration=a.duration
              }
              if(a.scenario!==undefined){
                check(Number.isInteger(a.scenario)&&a.scenario>=-1 && a.scenario<scenarios.length)
                this.chosenScenario=this.scenario=a.scenario
              }
              break
            case 'start': this.start(); break
            default: check(false)
          }
        }
    }
    this.progress()
  }
  snapshot(viewer:Player):Snapshot{
    const g=viewer.game
    const end=this.phase==='end'
    const results=end||this.phase==='results'
    const voters=this.players.filter(p=>(!p.game.ghost||p.id===this.out)&&!p.game.noVote)
    const members=this.players.map((q):Member=>{
      const t=q.game
      const open=end?fields:t.boxed?[]:[...t.open]
      const dossier=Object.fromEntries((viewer===q?fields:open).filter(f=>t.dossier[f]).map(f=>[f,t.dossier[f]]))
      const visible=t.broadcast||g.oracle||(results&&this.publicVote)
      return {
        id:q.id,name:q.name,bot:q.bot,online:q.online,status:statuses(this,q),dossier,open,
        ghost:t.ghost,ready:t.ready,chosen:t.hero!==null,revealed:t.revealed,
        hero:q===viewer||t.revealed?t.hero:null,played:!!t.action,
        voted:!!t.vote&&(this.rule!=='hush'||results||q===viewer||visible),
        ballot:visible?t.vote:'',
      }
    })
    const laws:string[]=[]
    if(this.decree)laws.push(this.decree.law)
    if(this.judge)laws.push('Выбор Арбитра при ничьей — '+this.players.find(p=>p.id===this.judge)?.name+'.')
    if(this.seal)laws.push('Печать Хранителя блокирует новые проклятия.')
    if(this.blackout)laws.push('Тесла отключил артефакты.')
    if(this.publicVote&&this.rule!=='loud')laws.push('Бюллетени опубликуют после голосования.')
    return {
      code:this.code, locked:!!this.password, host:this.host, phase:this.phase, round:this.round,
      seats:this.seats, scenario:this.scenario, duration:this.duration, deadline:this.deadline, now:Date.now(),
      members, me:viewer.id, options:g.options, action:g.action, vote:g.vote,
      results:this.results, out:this.out, lines:this.lines,tie:this.tie,outcome:this.outcome,
      intel:g.intel,laws,moves:moves(this,viewer),required:this.required(viewer),
      available:this.phase==='discuss'&&!g.opened&&!g.ghost&&!g.ready?hidden(viewer):[],
      candidates:this.phase==='vote'?this.candidates(viewer).map(p=>p.id):[],
      voted:voters.filter(q=>q.game.vote).length,voters:voters.length,
    }
  }
}
