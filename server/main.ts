import http from 'node:http'
import { once } from 'node:events'
import os from 'node:os'
import { existsSync } from 'node:fs'
import sirv from 'sirv'
import { attachGame } from './socket.js'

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
attachGame(server, address)
console.log('Voidshift · http://localhost:'+port)
if(address) console.log('В локальной сети · '+address)
