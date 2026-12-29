import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../server/game.js'
import {heroes,artifacts,scenarios,fields,type Effect} from '../shared/cards.js'

function make(count=3, scenario=0){
  const room=new Room('ABCDE','secret')
  const users=Array.from({length:count},(_,i)=>room.join('Игрок '+i,'secret'))
  const [a,b,c]=users
  room.act(a,{type:'setup',scenario})
  return {room,a,b,c,users}
}
test('Права ведущего, пароль, размер комнаты и имена',()=>{
  const {room,a,b}=make(2)
  assert.throws(()=>room.join('Гость',''))
  assert.throws(()=>room.join('игрок 1','secret'))
  assert.throws(()=>room.act(b,{type:'addBot'}))
  assert.throws(()=>room.act(a,{type:'start'}))
  for(let i=0;i<10;i++)room.act(a,{type:'addBot'})
  assert.throws(()=>room.act(a,{type:'addBot'}))
  room.act(a,{type:'start'})
  const ids=new Set(room.players.flatMap(p=>p.game.options))
  assert.equal(ids.size,24)
  assert.equal(room.snapshot(a).members[2].hero,null)
  assert.throws(()=>room.act(a,{type:'choose',hero:b.game.options[0]}))
  assert.throws(()=>room.join('Ещё','secret'))
  assert.ok(!JSON.stringify(room.snapshot(b)).includes('secret'))
  assert.ok(!JSON.stringify(room.snapshot(b)).includes(a.token))
})
test('Приватность, голосование, призраки, оберег и новая игра',()=>{
  const {room,a,b,c,users}=make()
  room.start()
  users.forEach(p=>room.act(p,{type:'choose',hero:p.game.options[0]}))
  assert.equal(room.phase,'discuss')
  assert.equal(room.snapshot(b).members[0].hero,null)
  room.act(b,{type:'reveal'})
  assert.equal(room.snapshot(a).members[1].hero,b.game.hero)
  users.forEach(p=>{if(!p.game.ghost)room.act(p,{type:"open",field:"age"})
    room.act(p,{type:"ready"})})
  assert.throws(()=>room.act(b,{type:'vote',target:b.id}))
  room.act(a,{type:'vote',target:b.id})
  assert.equal(room.snapshot(c).vote,'')
  assert.throws(()=>room.act(a,{type:'vote',target:c.id}))
  room.act(b,{type:'vote',target:a.id})
  room.act(c,{type:'vote',target:a.id})
  assert.equal(room.out,a.id)
  assert.equal(room.phase,'results')
  room.act(a,{type:'next'})
  assert.equal(a.game.ghost,true)
  assert.throws(()=>room.act(a,{type:'play',move:'power'}))
  b.game.hero=0
  b.game.artifact=4
  room.act(b,{type:'open',field:'hobby'})
  room.act(b,{type:'play',move:'artifact'})
  assert.throws(()=>room.act(a,{type:'play',move:'chill',target:b.id}))
  room.act(a,{type:'play',move:'leak',target:c.id,field:'bag'})
  assert.equal(c.game.open.size,3)
  assert.ok(c.game.open.has('bag'))
  assert.throws(()=>room.act(a,{type:'play',move:'chill',target:c.id}))
  assert.throws(()=>room.act(b,{type:'play',move:'power',target:c.id}))
  room.act(c,{type:'open',field:room.snapshot(c).available[0]})
  users.forEach(p=>room.act(p,{type:'ready'}))
  assert.throws(()=>room.act(a,{type:'vote',target:b.id}))
  room.act(b,{type:'vote',target:c.id})
  room.act(c,{type:'vote',target:b.id})
  assert.equal(room.phase,'end')
  assert.equal(room.alive[0],b)
  room.act(a,{type:'reset'})
  assert.equal(room.phase,'lobby')
  assert.equal(room.alive.length,3)
  assert.equal(a.game.hero,null)
})
test('Таймеры, выбор класса по умолчанию и смена ведущего',()=>{
  const {room,a,b}=make()
  room.start()
  a.online=false
  a.disconnected=Date.now()
  room.tick(a.disconnected+16000)
  assert.equal(room.host,b.id)
  for(const phase of ['discuss','vote','results','discuss','vote','end']){
    room.tick(room.deadline+1)
    assert.equal(room.phase,phase)
    assert.ok(room.players.every(p=>p.game.hero!==null))
  }
})
test('Соло с ботами, включая участие призрака',()=>{
  const {room,a,b,c}=make()
  b.bot=c.bot=true
  room.start()
  room.act(a,{type:'choose',hero:a.game.options[0]})
  if(room.required(a))room.act(a,{type:'open',field:room.snapshot(a).available[0]})
  room.act(a,{type:'ready'})
  if(room.phase==='vote')room.tally()
  room.players.forEach(p=>{p.bot=!p.game.ghost})
  const ghost=room.players.find(p=>p.game.ghost)!
  room.advance()
  room.act(ghost,{type:'ready'})
  assert.equal(room.phase,'end')
})
function playAs(effect:Effect,n=4,scenario=0){
  const game=make(n,scenario)
  const {room,a,users}=game
  room.start()
  const id=heroes.findIndex(h=>h.effect===effect)
  const rest=heroes.map((_,i)=>i).filter(i=>i!==id)
  for(const p of users)p.game.hero=p===a?id:rest.shift()!
  room.advance()
  return game
}
test('Досье приватны, карты не повторяются в раздаче, нельзя пропустить раскрытие или открыть две',()=>{
  const {room,a,b,users}=playAs('guard',12)
  for(const f of fields)assert.equal(new Set(users.map(p=>p.game.dossier[f])).size,12)
  const state=room.snapshot(b)
  assert.deepEqual(state.members[0].dossier,{})
  assert.equal(JSON.stringify(state).includes(a.game.dossier.secret),false)
  assert.deepEqual(state.members[1].dossier,b.game.dossier)
  assert.throws(()=>room.act(a,{type:'ready'}))
  assert.throws(()=>room.act(a,{type:'play',move:'power',target:b.id}))
  room.act(a,{type:'open',field:'health'})
  assert.throws(()=>room.act(a,{type:'open',field:'age'}))
  assert.deepEqual(room.snapshot(b).members[0].dossier,{health:a.game.dossier.health})
  room.tick(room.deadline+1)
  assert.ok(users.every(p=>p.game.open.size===1))
  assert.equal(room.phase,'vote')
})
test('Каждая способность и каждый артефакт исполняются на сервере',()=>{
  for(const deck of [heroes,artifacts] as const){
    const unique=new Set(deck.map(c=>c.effect))
    assert.equal(unique.size,deck.length)
    for(const [id,card] of deck.entries()){
      const {room,a,b,c}=playAs(deck===heroes?card.effect:'guard')
      if(deck===artifacts)a.game.artifact=id
      room.act(a,{type:'open',field:'health'})
      if(card.effect==='seal')c.game.ghost=true
      if(card.effect==='courier')b.game.artifact=(a.game.artifact!+1)%artifacts.length
      if(card.effect==='rescue'||card.effect==='fork')b.game.noVote=true
      const option=room.snapshot(a).moves.find(m=>m.effect===card.effect)!
      assert.equal(option.reason,'',card.name)
      const choice=option.choices[0]
      room.act(a,{type:'play',move:option.move,field:choice.fields[0],target:choice.id})
      assert.equal(a.game.action,option.name)
      assert.throws(()=>room.act(a,{type:'play',move:option.move,target:b.id}))
      if(deck===heroes){
        assert.ok(a.game.revealed&&a.game.spent,card.name)
        room.beginRound()
        assert.ok(room.snapshot(a).moves[0].reason)
      }
    }
  }
})
test('Дуэль ограничивает круг кандидатов, спасение переносит голоса',()=>{
  for(const effect of ['duel','guard','stunt'] as const){
    const {room,a,b,c}=playAs(effect)
    room.act(a,{type:'open',field:'age'})
    room.act(a,{type:'play',move:'power',target:b.id})
    room.advance()
    if(effect==='duel'){
      assert.deepEqual(room.candidates(a),[b])
      assert.throws(()=>room.act(a,{type:'vote',target:c.id}))
    }
    for(const p of [...room.alive])room.act(p,{type:'vote',target:p===b?a.id:b.id})
    assert.equal(room.out,effect==='duel'?b.id:a.id)
    assert.equal(room.results[0].votes,effect==='guard'?4:3)
    room.advance()
    assert.equal(room.decree,undefined)
  }
})
test('Приватный обмен не публикуется для третьего игрока. Сейф блокирует тайные карты',()=>{
  const {room,a,b,c}=playAs('archive')
  b.game.hero=30
  room.act(b,{type:'open',field:'age'})
  room.act(b,{type:'play',move:'power'})
  room.act(a,{type:'open',field:'age'})
  room.act(a,{type:'play',move:'power',target:b.id})
  assert.ok(room.snapshot(a).intel[0].includes(b.game.dossier.hobby))
  assert.ok(!JSON.stringify(room.snapshot(a)).includes(b.game.dossier.secret))
  assert.ok(room.snapshot(b).intel[0].includes(a.game.dossier.secret))
  assert.ok(!JSON.stringify(room.snapshot(c)).includes(a.game.dossier.secret))
})
test('Оракул видит бюллетени, у других игроков голос скрыт',()=>{
  const {room,a,b,c}=playAs('oracle')
  room.act(a,{type:'open',field:'age'})
  room.act(a,{type:'play',move:'power'})
  room.advance()
  room.act(b,{type:'vote',target:c.id})
  assert.equal(room.snapshot(a).members[1].ballot,c.id)
  assert.equal(room.snapshot(c).members[1].ballot,'')
  room.act(a,{type:'vote',target:b.id})
  assert.equal(room.snapshot(c).members[0].ballot,b.id)
})
test('Запросы со старыми картами и запрещёнными категориями отклоняются до списания действия',()=>{
  const {room,a,b}=playAs('trick')
  room.act(a,{type:'open',field:'hobby'})
  assert.throws(()=>room.act(a,{type:'play',move:'power',target:b.id}))
  assert.throws(()=>room.act(a,{type:'play',move:'power',target:b.id,effect:'exam',field:'bag'}))
  assert.equal(a.game.action,'')
  const bag=b.game.dossier.bag
  room.act(a,{type:'play',move:'power',target:b.id,field:'bag'})
  assert.equal(a.game.dossier.bag,bag)
  assert.equal(room.snapshot(b).members[0].dossier.bag,bag)
})
test('Все сценарии можно завершить с ботами и таймерами при любом размере группы',()=>{
  for(const scenario of scenarios.keys())for(let n=3;n<=12;n++){
    const {room,users}=make(n,scenario)
    users.slice(1).forEach(p=>p.bot=true)
    room.start()
    for(let i=0;i<30&&room.phase!=='end';i++)room.tick(room.deadline+1)
    assert.equal(room.phase,'end')
    assert.equal(room.alive.length,Math.floor(n/2))
    assert.ok(room.snapshot(users[0]).members.every(m=>Object.keys(m.dossier).length===6))
  }
})
test('Космонавта нельзя исключить и ему нельзя вернуть голос спасением',()=>{
  const {room,a,b,c}=playAs('orbit')
  b.game.hero=33
  c.game.artifact=11
  for(const p of [a,b,c])room.act(p,{type:'open',field:'age'})
  room.act(a,{type:'play',move:'power'})
  assert.throws(()=>room.act(b,{type:'play',move:'power',target:a.id}))
  assert.throws(()=>room.act(c,{type:'play',move:'artifact',target:a.id}))
  room.advance()
  assert.deepEqual(room.candidates(a),[])
  assert.throws(()=>room.act(c,{type:'vote',target:a.id}))
  room.tally()
  assert.notEqual(room.out,a.id)
})
test('Зеркало поглощает ровно одну направленную карту и раскрывает тайну отправителя',()=>{
  const {room,a,b,c}=playAs('mirror')
  for(const p of [a,b,c])room.act(p,{type:'open',field:'age'})
  room.act(a,{type:'play',move:'power'})
  for(const p of [b,c]){
    p.game.artifact=9
    room.act(p,{type:'play',move:'artifact',target:a.id,field:'health'})
    assert.equal(a.game.open.has('health'),p===c)
    assert.equal(p.game.open.has('secret'),p===b)
  }
})
test('Смена сценария и новая партия очищают личные сведения и эффекты',()=>{
  const {room,a,b}=playAs('intercept')
  room.act(a,{type:'open',field:'bag'})
  room.act(a,{type:'play',move:'power',target:b.id})
  assert.equal(room.snapshot(a).intel.length,1)
  while(room.phase!=='end')room.tick(room.deadline+1)
  room.act(a,{type:'reset'})
  room.act(a,{type:'setup',scenario:2})
  room.act(a,{type:'start'})
  room.advance()
  assert.equal(room.snapshot(a).intel.length,0)
  assert.ok(!a.game.spent)
  assert.deepEqual(room.snapshot(b).members[0].open,['age'])
})
