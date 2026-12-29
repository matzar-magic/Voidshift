import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../server/game.ts'
import {heroes,artifacts,scenarios} from '../shared/cards.ts'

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
  users.forEach(p=>room.act(p,{type:'ready'}))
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
  room.act(a,{type:'play',move:'mark',target:b.id})
  assert.equal(room.stats(b).mark,2)
  assert.throws(()=>room.act(a,{type:'play',move:'mark',target:b.id}))
  b.game.artifact=4
  room.act(b,{type:'play',move:'artifact'})
  assert.equal(room.stats(b).mark,0)
  assert.throws(()=>room.act(b,{type:'play',move:'power',target:c.id}))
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
  room.act(a,{type:'ready'})
  room.tally()
  room.players.forEach(p=>{p.bot=!p.game.ghost})
  const ghost=room.players.find(p=>p.game.ghost)!
  room.advance()
  room.act(ghost,{type:'ready'})
  assert.equal(room.phase,'end')
})
test('Все сочетания карт и сценариев дают корректные счётчики',()=>{
  for(const id of scenarios.keys()){
    const {room,a,b}=make(3,id)
    room.start()
    room.advance()
    for(const [cards,move] of [[heroes,'power'],[artifacts,'artifact']] as const){
      for(const index of cards.keys()){
        room.beginRound()
        if(move==='power')a.game.hero=index
        else a.game.artifact=index
        room.act(a,{type:'play',move,target:b.id})
        for(const p of [a,b]){
          const {voice,mark,armor}=room.stats(p)
          assert.ok([voice,mark,armor].every(n=>Number.isSafeInteger(n)&&n>=0))
        }
      }
    }
  }
})
