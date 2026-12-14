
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
  item.id='post-'+msg.id
  const tools=element('section','','postTools')
  tools.append(action('Responder','↩',()=>quote(msg)))
  item.prepend(tools)
  if(msg.reply){
    const ref=element('blockquote',msg.reply.name+' · '+msg.reply.text)
    ref.onclick=()=>$('post-'+msg.reply.id)?.scrollIntoView({block:'center'})
    item.querySelector('p').before(ref)
  }
}
function clearChat(){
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
