import http from 'node:http'
import { once } from 'node:events'
import os from 'node:os'
import { existsSync } from 'node:fs'
import { randomInt } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import sirv from 'sirv'
import { Room, type Player } from './game.ts'
import type { Action, Reply } from '../shared/protocol.ts'

const dev = process.argv.includes('--dev')
if (!dev && !existsSync('dist/index.html')) throw new Error('Выполните npm run build перед запуском.')
const preferredPort = Number(process.env.PORT || 5173)
const lastPort = dev && !process.env.PORT ? preferredPort + 10 : preferredPort
const addresses = Object.values(os.networkInterfaces()).flat().filter(a=>a?.family==='IPv4'&&!a.internal)
const ip = addresses.find(a=>a?.address.startsWith('192.168.'))?.address ?? addresses[0]?.address
const vite = dev ? await (await import('vite')).createServer({server:{middlewareMode:true, hmr:false}, appType:'spa'}) : null
const serve = vite?.middlewares ?? sirv('dist',{single:true,etag:true})
const server = http.createServer((req,res)=>serve(req,res))

// Bind first so ws cannot forward a failed listen attempt as an unhandled error.
for (let candidate = preferredPort; ; candidate++) {
  try {
    await once(server.listen(candidate, '0.0.0.0'), 'listening')
    break
  } catch (error) {
    const busy = (error as NodeJS.ErrnoException).code === 'EADDRINUSE'
    if (busy && candidate < lastPort) {
      console.log(`Порт ${candidate} занят, пробуем ${candidate + 1}.`)
      continue
    }
    console.error(busy
      ? `Порт ${candidate} занят. Укажите свободный порт, например PORT=8080 ${dev ? 'npm run dev' : 'npm start'}.`
      : 'Не удалось запустить сервер: ' + String(error))
    await vite?.close()
    process.exit(1)
  }
}
const bound = server.address()
if (!bound || typeof bound === 'string') throw new Error('Не удалось определить порт сервера.')
const port = bound.port
const address = ip ? 'http://'+ip+':'+port : ''
const wss = new WebSocketServer({server, path:'/play', maxPayload:4096,
  verifyClient:({origin,req}:{origin:string,req:http.IncomingMessage})=>!origin || ['http://','https://'].some(prefix=>origin===prefix+req.headers.host)
})
const rooms=new Map<string,Room>()
const sockets=new Map<Player,WebSocket>()
function send(ws:WebSocket,data:Reply) {
  if(ws.readyState===WebSocket.OPEN) ws.send(JSON.stringify(data))
}
function broadcast(room:Room,login?:Player){
  for(const p of room.players){
    const sock=sockets.get(p)
    if(sock) send(sock,{type:'state',state:room.snapshot(p),token:p===login?p.token:undefined})
  }
}
function code(){
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join('')
}
function detach(room:Room,p:Player,message=''){
  const sock=sockets.get(p)
  if(sock) send(sock,{type:'left',message})
  sockets.delete(p)
  room.leave(p)
  if(!room.host) rooms.delete(room.code)
  broadcast(room)
}
const silent=new Set<WebSocket>()
wss.on('connection',ws=>{
  let room:Room|undefined
  let player:Player|undefined
  let count=0, windowStart=0
  send(ws,{type:'hello', address, version:2})
  ws.on('error',()=>ws.terminate())
  ws.on('pong',()=>silent.delete(ws))
  ws.on('close',()=>{
    silent.delete(ws)
    if(room && player && sockets.get(player)===ws){
      sockets.delete(player)
      player.online=false
      player.disconnected=room.lastActive=Date.now()
      broadcast(room)
    }
  })
  ws.on('message',raw=>{
    try {
      if(Date.now()-windowStart>5000){count=0; windowStart=Date.now()}
      if(++count>35) throw new Error('Слишком много действий, подождите немного.')
      const action:Action=JSON.parse(raw.toString())
      if(!action || typeof action.type!=='string') return
      if(player && sockets.get(player)!==ws){ room=undefined; player=undefined }
      if(!player||!room){
        const pass=action.password??''
        if(typeof pass!=='string'||pass.length>32) throw new Error('Пароль должен быть не длиннее 32 символов.')
        if(action.type==='create'){
          let id=code()
          while(rooms.has(id)) id=code()
          room=new Room(id,pass)
          player=room.join(action.name??'',pass)
          rooms.set(id,room)
        }else if(action.type==='resume'){
          room=rooms.get(action.code??'')
          player=room?.players.find(q=>q.token===action.token&&!q.bot)
          if(!room||!player) return send(ws,{type:'left',message:'Сессия истекла. Войдите в комнату заново.'})
          const existing=sockets.get(player)
          if(existing) {send(existing,{type:'left',message:'Игра открыта в другой вкладке.'}); existing.close()}
          player.online=true
          player.disconnected=0
        }else if(action.type==='join'){
          room=rooms.get(String(action.code).trim().toUpperCase())
          if(!room) throw new Error('Комната не найдена. Проверьте код.')
          player=room.join(action.name??'',pass)
        }else throw new Error('Сначала войдите в комнату.')
        sockets.set(player,ws)
        return broadcast(room,player)
      }
      if(action.type==='leave'){
        detach(room,player)
        room=undefined
        player=undefined
        return
      }
      if(action.type==='kick'){
        const target=room.players.find(q=>q.id===action.target)
        if(target&&target!==player&&room.host===player.id&&room.phase==='lobby'){
          return detach(room,target,'Ведущий удалил вас из комнаты.')
        }
        throw new Error('Удаление недоступно.')
      }
      room.act(player,action)
      broadcast(room)
    } catch(e) {
      send(ws,{type:'error',message:e instanceof Error?e.message:'Ошибка команды.'})
    }
  })
})
setInterval(()=>{
  for(const ws of wss.clients){
    if(silent.has(ws)) ws.terminate()
    else {silent.add(ws); ws.ping()}
  }
},20000)
setInterval(()=>{
  const now=Date.now()
  for(const room of rooms.values()){
    if(!room.players.some(p=>!p.bot&&p.online) && now-room.lastActive>30*60*1000) rooms.delete(room.code)
    else if(room.tick(now)) broadcast(room)
  }
},500)
console.log('Voidshift · http://localhost:'+port)
if(address) console.log('В локальной сети · '+address)
