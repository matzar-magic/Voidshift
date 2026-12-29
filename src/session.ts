import {useEffect, useRef, useState} from 'react'
import type {Action, Snapshot, Reply} from '../shared/protocol'

let context:AudioContext|undefined
export function sound(event:'button'|'phase'|'alert'='button'){
  if (localStorage.muted==='1'||!window.AudioContext) return
  context??=new AudioContext()
  const ctx=context
  if(ctx.state==='suspended') void ctx.resume()
  const osc=ctx.createOscillator(), gain=ctx.createGain(), t=ctx.currentTime
  const length=event==='button'?.06:.32
  osc.type=event==='button'?'triangle':'sine'
  osc.frequency.setValueAtTime(event==='alert'?230:event==='button'?630:370,t)
  osc.frequency.exponentialRampToValueAtTime(event==='phase'?710:90,t+length)
  gain.gain.setValueAtTime(.065*Number(localStorage.volume??.6),t)
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.connect(gain).connect(ctx.destination)
  osc.start()
  osc.stop(t+length)
}

export function useRoom(){
  const [state,setState]=useState<Snapshot|null>(null)
  const [online,setOnline]=useState(false)
  const [address,setAddress]=useState('')
  const [outdated,setOutdated]=useState(false)
  const [notice,setNotice]=useState('')
  const socket=useRef<WebSocket|null>(null)
  const timer=useRef<number>(0)
  function notify(message:string){
    clearTimeout(timer.current)
    setNotice(message)
    timer.current=window.setTimeout(()=>setNotice(''),3400)
  }
  useEffect(()=>{
    let closed=false
    let retry:number
    let lastPhase=''
    function connect(){
      const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/play')
      socket.current=ws
      ws.onmessage=e=>{
        const msg:Reply=JSON.parse(e.data)
        if(msg.type==='hello'){
          setOutdated(msg.version!==2)
          if(msg.version!==2)return
          setAddress(msg.address)
          setOnline(true)
          if(sessionStorage.room)ws.send(JSON.stringify({type:'resume',...JSON.parse(sessionStorage.room)}))
        }
        else if(msg.type==='state'){
          const {state:s,token}=msg
          if(token) {
            sessionStorage.room=JSON.stringify({code:s.code,token})
            history.replaceState(null,'','/')
          }
          if(s.phase!==lastPhase && lastPhase) sound('phase')
          lastPhase=s.phase
          s.deadline=s.deadline?Date.now()+s.deadline-s.now:0
          setState(s)
        }else{
          if(msg.type==='left'){
            lastPhase=''
            sessionStorage.removeItem('room')
            setState(null)
          }
          if(msg.message){ sound('alert'); notify(msg.message) }
        }
      }
      ws.onclose=()=>{
        if(closed)return
        setOnline(false)
        retry=window.setTimeout(connect,1300)
      }
    }
    function onReturn(){
      if(document.visibilityState==='visible' && socket.current?.readyState===WebSocket.CLOSED){
        window.clearTimeout(retry)
        connect()
      }
    }
    connect()
    document.addEventListener('visibilitychange',onReturn)
    return ()=>{closed=true;clearTimeout(retry);socket.current?.close();document.removeEventListener('visibilitychange',onReturn)}
  },[])
  function send(action:Action){
    if(socket.current?.readyState!==WebSocket.OPEN) return notify('Нет подключения к серверу. Пробуем снова…')
    socket.current.send(JSON.stringify(action))
  }
  return {state,online,outdated,address,notice,notify,send}
}
