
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
