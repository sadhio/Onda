
let selfId,replyTo
function element(tag,text,cls){
  const el=document.createElement(tag)
  el.textContent=text
  if(cls)el.className=cls
  return el
}
function action(label,icon,fn){
  const button=element('button',icon)
  button.type='button'
  button.title=label
  button.setAttribute('aria-label',label)
  button.onclick=fn
  return button
}
function quote(msg){
  replyTo=msg?.id
  $('contextBar').hidden=!msg
  $('contextBar').firstChild.textContent=msg?'Responder a '+msg.name+' · '+msg.text:''
  if(msg)$('message').focus()
}
$('contextBar').lastChild.onclick=()=>quote(null)
function decorate(item,msg){
  if(msg.author!==selfId && mentionsMe(msg.text))item.classList.add('mentioned')
  formatText(item.querySelector('p'),msg.text)
  item.id='post-'+msg.id
  const tools=element('section','','postTools')
  tools.append(action('Responder','↩',()=>quote(msg)))
  tools.append(action('Reaccionar','☺',()=>picker(icon=>send({react:msg.id,icon}))))
  if(!$('share').hidden)tools.append(action('Fijar o soltar mensaje','⚑',()=>send({pin:msg.id})))
  item.prepend(tools)
  if(msg.file)attachment(item,msg.file)
  item.append(element('section','','votes'))
  renderVotes(item,msg.id,msg.votes)
  if(msg.reply){
    const ref=element('blockquote',msg.reply.name+' · '+msg.reply.text)
    ref.onclick=()=>$('post-'+msg.reply.id)?.scrollIntoView({block:'center'})
    item.querySelector('p').before(ref)
  }
}
function clearChat(){
  ticket=null
  dismiss()
  chatEvent({pinned:null})
  $('choices').hidden=true
  clearTimeout(typingTimer)
  lastTyping=0
  for(const id of writers.keys())writer(id)
  quote(null)
}

const emojis=Array.from('👍❤😂🔥🎉👏😮😢😎🎮👋✅💯🤔🚀🤣😅🫡🙌⭐')
function choose(options){
  const menu=$('choices')
  menu.replaceChildren(...options)
  menu.hidden=false
}
function insertText(value){
  const input=$('message')
  if(input.value.length+value.length>1000)return
  input.setRangeText(value,input.selectionStart,input.selectionEnd,'end')
  input.focus()
}
function picker(fn){
  choose(emojis.map(icon=>action(icon,icon,()=>{$('choices').hidden=true;fn(icon)})))
}
$('emoji').onclick=()=>picker(insertText)
document.addEventListener('pointerdown',e=>{
  if(!$('choices').contains(e.target))$('choices').hidden=true
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('choices').hidden=true})

function renderVotes(item,id,votes={}){
  const box=item?.querySelector('.votes')
  if(!box)return
  const values=Object.values(votes)
  box.replaceChildren(...Array.from(new Set(values),icon=>{
    const btn=action('Reaccionar con '+icon,icon+' '+values.filter(v=>v===icon).length,()=>send({react:id,icon}))
    btn.setAttribute('aria-pressed',votes[selfId]===icon)
    return btn
  }))
}
function chatEvent(m){
  if(m.ticket)ticket=m.ticket
  if(m.peers){
    $('attach').hidden=!ticket
    $('attach').title='Adjuntar archivo, imagen o GIF · Hasta 5 MB'
  }
  if('pinned' in m){
    const pin=m.pinned
    $('pinBar').hidden=!pin
    $('pinBar').textContent=pin?'⚑  '+pin.name+' · '+pin.text:''
    $('pinBar').onclick=()=>$('post-'+pin?.id)?.scrollIntoView({block:'center'})
  }
  if(m.remove)writer(m.remove)
  if(typeof m.typing==='boolean'){writer(m.id,m.typing?m.name:null);return true}
  if(m.chat && m.chat.author!==selfId && $('notifyChat').checked)window.onda?.alert(m.chat.name)
  if(m.react){renderVotes($('post-'+m.react),m.react,m.votes);return true}
}

const writers=new Map()
let lastTyping=0,typingTimer
function writer(id,name){
  clearTimeout(writers.get(id)?.timer)
  if(name)writers.set(id,{name,timer:setTimeout(()=>writer(id),3200)})
  else writers.delete(id)
  $('typing').textContent=writers.size?[...writers.values()].map(w=>w.name).join(', ')+(writers.size===1?' está escribiendo…':' están escribiendo…'):''
}
function finishTyping(){
  if(lastTyping && socket?.readyState===1)send({typing:false})
  lastTyping=0
  clearTimeout(typingTimer)
}
$('message').addEventListener('input',()=>{
  if(!$('message').value.trim())return finishTyping()
  if(Date.now()-lastTyping>1000){lastTyping=Date.now();send({typing:true})}
  clearTimeout(typingTimer)
  typingTimer=setTimeout(finishTyping,1800)
})

function formatText(node,text){
  node.replaceChildren()
  let preview
  for(const piece of text.split(/(https?:\/\/[^\s<>]+)/gi)){
    if(/^https?:/i.test(piece)){
      try{
        const url=new URL(piece)
        if(url.username||url.password)throw Error()
        const link=element('a',piece)
        link.href=url.href
        link.target='_blank'
        link.rel='noopener noreferrer'
        node.append(link)
        if(!preview){
          preview=link.cloneNode(false)
          preview.className='urlCard'
          preview.append(element('strong',url.host),element('em',url.pathname))
        }
        continue
      }catch{}
    }
    node.append(piece)
  }
  if(preview)node.after(preview)
}

function mentionsMe(text){
  const name=$('nick').value.trim().toLowerCase()
  return text.toLowerCase().split('@').slice(1).some(v=>v.startsWith(name) && !/[\p{L}\p{N}_]/u.test(v.charAt(name.length)))
}
function mentionList(typed){
  const names=Array.from(peers.values(),p=>p.el.querySelector('b').textContent)
  if(!names.length)return
  choose(names.map(name=>action('Mencionar a '+name,'@'+name,()=>{insertText((typed?'':'@')+name+' ');$('choices').hidden=true})))
}
$('mention').onclick=()=>mentionList(false)
$('message').addEventListener('input',e=>{
  if(e.data==='@')mentionList(true)
  else $('choices').hidden=true
})

let ticket,pending
function requestFile(id='',options={}){
  const base=socket.url.replace(/^ws/,'http')
  return fetch(new URL('/files/'+id,base),{
    ...options,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',
    headers:{...options.headers,Authorization:'Bearer '+ticket}
  })
}
function notice(text){
  $('fileNotice').hidden=false
  $('fileNotice').replaceChildren(element('span',text),action('Cerrar','×',dismiss))
}
function dismiss(){
  pending=null
  $('browse').value=''
  $('fileNotice').hidden=true
  $('fileNotice').replaceChildren()
}
function stage(file){
  if(!file || !ticket)return
  dismiss()
  if(!file.size || file.size>5242880)return notice('Elige un archivo de hasta 5 MB que no esté vacío.')
  pending=file
  notice(file.name+' · '+Math.ceil(file.size/1024)+' KB')
  if(/^image\/(png|jpeg|webp|gif)$/.test(file.type))preview($('fileNotice'),file,file.name)
  $('fileNotice').append(action('Compartir archivo','Enviar archivo',async()=>{
    const current=ticket
    notice('Enviando…')
    try{
      const res=await requestFile('',{method:'POST',body:file,headers:{'X-File-Name':encodeURIComponent(file.name),'Content-Type':'application/octet-stream'}})
      if(current!==ticket || pending!==file)return
      if(res.ok)dismiss()
      else notice(res.status===409?'Sala sin espacio o transferencia en curso. Límite de 25 MB.':'No se pudo compartir el archivo.')
    }catch{if(current===ticket)notice('Transferencia interrumpida.')}
  }))
}
async function getFile(file){
  const res=await requestFile(file.id)
  if(!res.ok)throw Error('file')
  return res.blob()
}
function preview(container,blob,name){
  const img=new Image()
  if(blob.type==='image/gif')img.title='GIF animado'
  img.alt=name
  const url=URL.createObjectURL(blob)
  img.onload=img.onerror=()=>{
    URL.revokeObjectURL(url)
    const log=$('messages')
    if(container===log.lastChild && log.scrollHeight-log.scrollTop-log.clientHeight<img.height+60)log.scrollTop=log.scrollHeight
  }
  img.src=url
  container.append(img)
}
function attachment(item,file){
  if(file.image)getFile(file).then(blob=>{
    if(item.isConnected)preview(item,blob.slice(0,blob.size,file.image),file.name)
  }).catch(()=>{})

  item.append(action('Descargar archivo','↓ Descargar · '+Math.ceil(file.size/1024)+' KB',async()=>{
    try{
      const blob=await getFile(file)
      const a=element('a','')
      a.download=file.name
      a.href=URL.createObjectURL(blob)
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    }catch{notice('El archivo ya no está disponible.')}
  }))
}
$('attach').onclick=()=>$('browse').click()
$('browse').onchange=()=>stage($('browse').files[0])
$('chatPanel').ondragover=e=>e.preventDefault()
$('chatPanel').ondrop=e=>{e.preventDefault();stage(e.dataTransfer.files[0])}

document.addEventListener('paste',e=>{
  if($('live').hidden || document.querySelector('dialog[open]'))return
  const file=e.clipboardData?.files[0]
  if(file && file.type.startsWith('image/')){
    e.preventDefault()
    stage(file)
  }
})
