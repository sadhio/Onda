const {chromium}=require('playwright-core')
const server=require('node:child_process').spawn(process.execPath,['server.js'],{env:{...process.env,ONDA_PORT:'38472'}})
server.stderr.pipe(process.stderr)
require('node:readline').createInterface({input:server.stdout}).on('line',async data=>{
  if(!data.startsWith('http://'))return
  let browser
  try{
    browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
    async function join(url,name){
      const p=await browser.newPage()
      p.setDefaultTimeout(7000)
      p.on('pageerror',console.error)
      if(process.env.BLOCK_DIRECT)await p.addInitScript(()=>{
        window.RTCPeerConnection=class extends RTCPeerConnection {
          constructor(){super({iceTransportPolicy:'relay',iceServers:[]})}
        }
      })
      await p.goto(process.env.APP_JOIN ? String(data).trim() : url)
      if(process.env.APP_JOIN && name==='Luis'){
        await p.click('#joinMode')
        await p.fill('#inviteInput',url)
      }
      if(name==='Ana'){
        for(const [width,height] of [[960,668],[760,558]]){
          await p.setViewportSize({width,height})
          if(process.env.PREVIEW)await p.screenshot({path:process.env.TEMP+'/onda'+width+'.png'})
          if(await p.locator('article').evaluate(el=>el.scrollHeight>el.clientHeight))throw Error('Desborde '+width)
        }
      }
      if(name==='Ana'){
        await p.click('#settingsButton')
        await p.uncheck('#chimes')
        await p.reload()
        if(await p.isChecked('#chimes'))throw Error('Ajustes no guardados')
        await p.click('#settingsButton')
        await p.check('#chimes')
        await p.click('#done')
      }
      await p.click('#settingsButton')
      await p.waitForSelector('#settings[open]')
      await p.click('#detect')
      await p.waitForFunction(()=>document.getElementById('inputDevice').options.length>1)
      await p.click('#done')
      await p.fill('#nick',name)
      if(name==='Ana')await p.uncheck('#online')
      await p.click('#start')
      await p.waitForSelector('#live')
      if(!await p.evaluate(()=>gateNode && microphone.getAudioTracks()[0].getSettings().autoGainControl===false))throw Error('Filtro o ganancia')
      return p
    }
    const a=await join(String(data).trim(),'Ana')
    await a.click('#settingsButton')
    await a.click('#detect')
    await a.waitForFunction(()=>document.getElementById('deviceError').textContent.startsWith('Lista'))
    await a.selectOption('#inputDevice',{index:1})
    await a.waitForFunction(()=>activeInput!=='')
    await a.uncheck('#clean')
    await a.waitForFunction(()=>!gateNode)
    await a.check('#clean')
    await a.waitForFunction(()=>!!gateNode)
    await a.click('#done')
    await a.setViewportSize({width:960,height:668})
    if(process.env.PREVIEW)await a.screenshot({path:process.env.TEMP+'/onda-empty.png'})
    await a.click('#suggestions button:first-child')
    if(!await a.inputValue('#message') || await a.isVisible('#messages p'))throw Error('Borrador')
    await a.fill('#message','Hola <b>amigos</b>')
    await a.press('#message','Enter')
    await a.waitForSelector('#messages p')
    if(await a.isVisible('#link') || !await a.isVisible('#copy'))throw Error('Invitación compacta')
    const levels=await a.evaluate(async()=>{
      const osc=ctx.createOscillator(),input=ctx.createGain(),meter=ctx.createAnalyser()
      const gate=new AudioWorkletNode(ctx,'voice-gate',{outputChannelCount:[1]})
      gate.port.postMessage(10**(-48/20))
      osc.connect(input).connect(gate).connect(meter)
      meter.connect(ctx.createMediaStreamDestination())
      osc.start()
      const sample=async amp=>{
        input.gain.value=amp
        await new Promise(r=>setTimeout(r,600))
        const data=new Float32Array(meter.fftSize)
        meter.getFloatTimeDomainData(data)
        return Math.max(...data)
      }
      const results=[await sample(.001),await sample(.1),await sample(.001)]
      osc.stop()
      return results
    })
    console.log('Prueba de umbral',levels)
    if(levels[0]>.0001 || levels[1]<.09 || levels[2]>.0001)throw Error('Umbral')
    await a.click('#mute')
    await a.evaluate(()=>{
      window.tones=0
      const create=ctx.createOscillator.bind(ctx)
      ctx.createOscillator=()=>{window.tones++;return create()}
    })
    const b=await join(await a.inputValue('#link'),'Luis')
    await a.waitForFunction(()=>window.tones===2)
    await b.waitForSelector('.remoteMute')
    await a.click('#mute')
    await b.waitForSelector('.remoteMute',{state:'hidden'})
    await b.waitForSelector('#messages p')
    if(await b.textContent('#messages p')!=='Hola <b>amigos</b>')throw Error('Historial')
    await b.fill('#message','Hola Ana')
    await a.waitForSelector('#typing:text("Luis")')
    await b.click('[aria-label="Enviar mensaje"]')
    await a.waitForSelector('#messages p:text("Hola Ana")')
    for(const [width,height] of [[390,740],[760,558],[960,668]]){
      await a.setViewportSize({width,height})
      const list=await a.locator('aside #people').boundingBox()
      const chat=await a.locator('#chatPanel').boundingBox()
      if(!list || !chat || chat.height<180 || (width>710 && list.x+list.width>chat.x))throw Error('Distribución '+width)
    }
    if(process.env.PREVIEW)await a.screenshot({path:process.env.TEMP+'/onda-chat.png'})
    for(const page of [a,b]){
      const matches=await page.evaluate(()=>{
        const colors=new Map([...document.querySelectorAll('#people b')].map(el=>[el.textContent,getComputedStyle(el).color]))
        return new Set(colors.values()).size===2 && [...document.querySelectorAll('#messages b')].every(el=>colors.get(el.textContent)===getComputedStyle(el).color)
      })
      if(!matches)throw Error('Colores inconsistentes')
    }
    await a.click('.postTools [title="Fijar o soltar mensaje"]')
    await b.waitForSelector('#pinBar')
    await b.click('.postTools [title="Reaccionar"]')
    await b.click('#choices button')
    await a.waitForSelector('.votes button')
    await b.click('.postTools [title="Responder"]')
    await b.click('#mention')
    await b.click('#choices button')
    await b.click('#emoji')
    await b.click('#choices button')
    await b.evaluate(()=>document.getElementById('message').value+=' https://example.org/prueba')
    await b.press('#message','Enter')
    await a.waitForSelector('.mentioned .urlCard')
    await a.waitForSelector('.mentioned blockquote')
    await a.evaluate(async()=>{
      const canvas=document.createElement('canvas')
      const blob=await new Promise(resolve=>canvas.toBlob(resolve))
      const transfer=new DataTransfer()
      transfer.items.add(new File([blob],'captura.png',{type:'image/png'}))
      document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:transfer}))
    })
    await a.waitForSelector('#fileNotice img')
    await a.click('[title="Compartir archivo"]')
    await b.waitForSelector('#messages img')
    const download=b.waitForEvent('download')
    await b.click('[title="Descargar archivo"]')
    if((await download).suggestedFilename()!=='captura.png')throw Error('Descarga')
    if(!await b.evaluate(async()=> (await fetch('/files/')).status===403))throw Error('Acceso sin autorización')
    await b.setInputFiles('#browse',{name:'archivo.txt',mimeType:'text/plain',buffer:Buffer.from('Onda')})
    await b.click('[title="Compartir archivo"]')
    await a.waitForSelector('#messages p:text("archivo.txt")')
    await b.evaluate(()=>{
      const transfer=new DataTransfer()
      const bytes=Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='),c=>c.charCodeAt(0))
      transfer.items.add(new File([bytes],'prueba.gif',{type:'image/gif'}))
      document.getElementById('chatPanel').dispatchEvent(new DragEvent('drop',{dataTransfer:transfer}))
    })
    await b.click('[title="Compartir archivo"]')
    await a.waitForSelector('#messages img[alt="prueba.gif"]')
    await b.evaluate(()=>stage(new File([new Uint8Array(5242881)],'grande')))
    await b.waitForSelector('#fileNotice span:text("5 MB")')
    await b.click('#fileNotice button')
    console.log('OK arrastre de GIF y límite de adjuntos')
    console.log('OK archivos, captura, descarga y rechazo sin credencial')
    console.log('OK historial, chat, reacciones, citas, menciones y enlaces')
    if(!process.env.BLOCK_DIRECT)for(const p of [a,b])await p.waitForFunction(async()=>{
      for(const {pc,audio} of peers.values()){
        const stats=await pc.getStats()
        return !audio.paused && [...stats.values()].some(s=>s.type==='inbound-rtp' && s.totalAudioEnergy>0)
      }
    })
    const remote='#people .mic:not(#mute)'
    await a.waitForSelector(remote+' .waves')
    await a.click(remote)
    await a.waitForSelector(remote+' .slash')
    if(await a.isVisible(remote+' .waves'))throw Error('Parlante silenciado')
    await a.waitForFunction(()=>[...peers.values()][0].audio.muted)
    await a.click(remote)
    if(!process.env.BLOCK_DIRECT)await a.evaluate(()=>relay(peers.keys().next().value))
    for(const p of [a,b])await p.waitForFunction(()=>{
      const peer=[...peers.values()][0]
      if(!peer?.gain)return false
      if(!peer.meter){
        peer.meter=ctx.createAnalyser()
        peer.gain.connect(peer.meter)
      }
      const samples=new Float32Array(2048)
      peer.meter.getFloatTimeDomainData(samples)
      return peer.frames>=5 && samples.some(n=>Math.abs(n)>0.001)
    },null,{timeout:15000})
    await b.waitForSelector('#people .speaking:has(.remoteMute)')
    console.log('OK retransmisión en ambas direcciones')
    await a.click(remote)
    await a.waitForFunction(()=>[...peers.values()][0].gain.gain.value===0 && stream.getAudioTracks()[0].enabled)
    await a.click(remote)
    await a.waitForFunction(()=>[...peers.values()][0].gain.gain.value===1)
    await a.click('#mute')
    console.log('OK iconos de silencio local y remoto')
    await a.waitForFunction(()=>!stream.getAudioTracks()[0].enabled)
    await a.click('#settingsButton')
    await a.selectOption('#inputDevice','')
    await a.waitForFunction(()=>activeInput==='')
    await a.uncheck('#clean')
    await a.waitForFunction(()=>!gateNode && !microphone.getAudioTracks()[0].enabled)
    await a.check('#clean')
    await a.waitForFunction(()=>!!gateNode && !microphone.getAudioTracks()[0].enabled)
    await a.selectOption('#outputDevice',{index:1})
    await a.waitForFunction(()=>!!ctx.sinkId)
    await a.selectOption('#outputDevice','')
    await a.waitForFunction(()=>!ctx.sinkId)
    await a.click('#done')
    console.log('OK cambios en sala con silencio activo')
    await b.waitForSelector('.remoteMute')
    if(await b.getAttribute(remote,'aria-pressed')!=='false')throw Error('Parlante modificado')
    await a.click('#mute')
    await b.waitForSelector('.remoteMute',{state:'hidden'})
    console.log('OK silencio compartido al entrar y durante la llamada')
    await a.evaluate(()=>{
      $('hold').value='F8'
      $('hold').onchange()
      const t=stream.getAudioTracks()[0]
      if(t.enabled)throw Error('PTT abierto')
      holdState(true)
      if(!t.enabled)throw Error('PTT cerrado')
      holdState(false)
      if(t.enabled)throw Error('PTT no liberado')
    })
    await a.click('#leave')
    await b.waitForFunction(()=>stream.getTracks()[0].readyState==='ended')
    await b.waitForFunction(()=>!$('messages').childElementCount)
    console.log('OK audio bidireccional, silencio y cierre')
  }finally{server.kill();await browser?.close()}
})
