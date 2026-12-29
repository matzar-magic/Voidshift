import type http from 'node:http'
import { randomInt } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import { Room, type Player } from './game.js'
import type { Action, Reply } from '../shared/protocol.js'

// The local HTTP server and the Vercel function share a single game protocol.
export function attachGame(server:http.Server, address=''){
  const wss = new WebSocketServer({
    server, maxPayload:4096,
    verifyClient:({origin,req}:{origin:string,req:http.IncomingMessage})=>{
      const path=req.url?.split('?')[0]
      if(path!=='/api/play' && path!=='/play')return false
      return !origin || ['http://','https://'].some(prefix=>origin===prefix+req.headers.host)
    }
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
  const heartbeat=setInterval(()=>{
    for(const ws of wss.clients){
      if(silent.has(ws)) ws.terminate()
      else {silent.add(ws); ws.ping()}
    }
  },20000).unref()
  const clock=setInterval(()=>{
    const now=Date.now()
    for(const room of rooms.values()){
      if(!room.players.some(p=>!p.bot&&p.online) && now-room.lastActive>30*60*1000) rooms.delete(room.code)
      else if(room.tick(now)) broadcast(room)
    }
  },500).unref()
  server.once('close',()=>{
    clearInterval(heartbeat)
    clearInterval(clock)
    wss.close()
  })
}
