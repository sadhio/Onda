const http = require('node:http')
const {spawn} = require('node:child_process')
const {randomUUID} = require('node:crypto')
const {WebSocketServer} = require('ws')
const read=file=>require('node:fs').readFileSync(__dirname+'/'+file,'utf8')
const page=read('index.html')
  .replace('</style>',()=>read('chat.css')+'</style>')
  .replace('</script>',()=>read('chat.js')+'</script>')
const admin = randomUUID()
const guests = new Map()
const history=[]
function broadcast(data){for(const p of guests.values())send(p,data)}
const files=require('./files')(guests,(user,file)=>post(user,'Archivo · '+file.name,null,file))
function post(s,text,reply,file){
  const chat={id:randomUUID(),author:s.uid,name:s.name,color:s.color,text,time:Date.now(),reply,file}
  history.push(chat)
  if(history.length>100){
    const old=history.shift()
    if(old.file)files.remove(old.file.id)
    if(pinned?.id===old.id){pinned=null;broadcast({pinned})}
  }
  broadcast({chat})
}
let pinned=null
let host, key, tunnel, title, url
const server = http.createServer((req,res)=>{
  if(req.url.startsWith('/files/'))return files.handle(req,res)
  res.writeHead(req.url==='/'?200:404,{'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'no-referrer','Cache-Control':'no-store'})
  res.end(req.url==='/'?page:'')
})
const ws = new WebSocketServer({server,maxPayload:16384})
const send=(s,data)=>s.send(JSON.stringify(data))
function publish(owner){
  const proc=tunnel=spawn(__dirname+'/cloudflared.exe',['tunnel','--no-autoupdate','--url',base],{windowsHide:true})
  proc.stderr.on('data',chunk=>{
    const link=String(chunk).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)
    if(link && host===owner){
      url=link[0]
      send(owner,{invite:url+'/#'+key})
    }
  })
  proc.on('error',()=>{})
  proc.on('close',()=>{
    if(host===owner) send(owner,{error:'Túnel cerrado. Vuelve a crear la sala.'})
  })
}
function stop(){tunnel?.kill();tunnel=null}
process.on('exit',stop)
process.on('SIGINT',()=>process.exit())
const port=Number(process.env.ONDA_PORT)||38471
let base
ws.on('connection',(s,req)=>{
  const id=randomUUID()
  const timer=setTimeout(()=>s.close(),8000)
  s.on('error',()=>s.terminate())
  s.on('message',raw=>{
    try{
      const m=JSON.parse(raw)
      if(!guests.has(id)){
        const owner=m.token===admin && req.headers.origin===base && !host
        if(!owner && (!host || m.token!==key || guests.size>=6)) return s.close(4001)
        clearTimeout(timer)
        if(owner){
          host=s
          key=randomUUID()
          title=String(m.title).slice(0,36)
          url=base
          if(m.online) publish(s)
          else send(s,{invite:base+'/#'+key})
        }
        s.name=String(m.name).slice(0,24)
        const used=new Set(Array.from(guests.values(),p=>p.color))
        s.color=[0,1,2,3,4,5].find(i=>!used.has(i))
        s.ticket=randomUUID();s.uid=id
        send(s,{title,ticket:s.ticket,pinned,selfId:id,color:s.color,history,peers:Array.from(guests,([id,p])=>({id,name:p.name,color:p.color,muted:!!p.muted}))})
        for(const p of guests.values()) send(p,{add:id,name:s.name,color:s.color})
        guests.set(id,s)
      }else if(typeof m.muted==='boolean'){
        s.muted=m.muted
        for(const p of guests.values())if(p!==s)send(p,{from:id,muted:s.muted})
      }else if(typeof m.typing==='boolean'){
        for(const p of guests.values())if(p!==s)send(p,{typing:m.typing,id,name:s.name})
      }else if(m.pin && s===host){
        const entry=history.find(post=>post.id===m.pin)
        if(!entry)return
        pinned=pinned?.id===m.pin?null:{name:entry.name,id:entry.id,text:entry.text}
        broadcast({pinned})
      }else if(m.react){
        const post=history.find(entry=>entry.id===m.react)
        if(!post || !Array.from('👍❤😂🔥🎉👏😮😢😎🎮👋✅💯🤔🚀🤣😅🫡🙌⭐').includes(m.icon))return
        const votes=post.votes??={}
        if(votes[id]===m.icon)delete votes[id]
        else votes[id]=m.icon
        broadcast({react:post.id,votes})
      }else if(typeof m.chat==='string'){
        const text=m.chat.trim()
        if(!text || text.length>1000)return
        const time=Date.now()
        s.recent=(s.recent||[]).filter(t=>time-t<2000)
        if(s.recent.length>=8)return send(s,{error:'Espera un instante antes de enviar otro mensaje.'})
        s.recent.push(time)
        const parent=history.find(entry=>entry.id===m.reply)
        const reply=parent?{name:parent.name,text:parent.text.slice(0,140),id:parent.id}:null
        post(s,text,reply)
      }else if(guests.has(m.to)){
        const target=guests.get(m.to)
        if(m.pcm){
          if(target.bufferedAmount<32768 && typeof m.pcm==='string' && m.pcm.length===5464)
            send(target,{from:id,pcm:m.pcm})
        }else send(target,{from:id,relay:m.relay===true,desc:m.desc,ice:m.ice})
      }
    }catch{s.close(4002)}
  })
  s.on('close',()=>{
    clearTimeout(timer)
    if(!guests.delete(id)) return
    if(s===host){
      host=key=null
      stop()
      for(const p of guests.values()) p.close()
      guests.clear()
      history.length=0
      files.clear()
      pinned=null
    }else for(const p of guests.values()) send(p,{remove:id})
  })
})

let ready
module.exports={stop,invite:()=>host && url && url+'/#'+key,ready:new Promise(resolve=>{ready=resolve})}
let retry=true
ws.on('error',err=>{
  if(err.code==='EADDRINUSE' && retry){
    retry=false
    console.log('Puerto ocupado. Buscando otro disponible.')
    server.listen(0,'127.0.0.1')
  }else{
    console.error('No se pudo iniciar Onda',err.message)
    process.exitCode=1
  }
})
server.once('listening',()=>{
  base='http://127.0.0.1:'+server.address().port
  const local=base+'/#admin-'+admin
  ready(local)
  if(require.main===module) console.log(local)
  if(process.argv.includes('--open'))spawn('explorer.exe',[local])
})
server.listen(port,'127.0.0.1')
