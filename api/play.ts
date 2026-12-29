import http from 'node:http'
import { attachGame } from '../server/socket.js'

// Vercel owns the listener. Only WebSocket upgrades start a player session.
const server = http.createServer((_req,res)=>{
  res.writeHead(426, {Upgrade:'websocket', 'Cache-Control':'no-store'})
  res.end('WebSocket connection required')
})
attachGame(server)
export default server
