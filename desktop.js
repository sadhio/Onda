const {app,BrowserWindow,Notification,shell,Menu,Tray,session,globalShortcut,ipcMain,clipboard}=require('electron')
const path=require('node:path')
const smoke=process.argv.includes('--smoke-test')
if(smoke)app.setPath('userData',path.join(app.getPath('temp'),'OndaSmoke'))
if(smoke)app.commandLine.appendSwitch('use-fake-device-for-media-stream')
let win,tray
if(!smoke && !app.requestSingleInstanceLock())app.quit()
else {
  app.on('second-instance',()=>{win?.show();win?.restore();win?.focus()})
  app.on('window-all-closed',()=>app.quit())
  app.whenReady().then(async()=>{
    if(smoke && process.argv.includes('--test-invite')){
      const {EventEmitter}=require('node:events')
      require('node:child_process').spawn=()=>{
        const proc=new EventEmitter()
        proc.stderr=new EventEmitter()
        proc.kill=()=>{}
        setImmediate(()=>proc.stderr.emit('data','https://onda-prueba.trycloudflare.com'))
        return proc
      }
    }
    const server=require('./server')
    app.on('before-quit',server.stop)
    const local=await server.ready
    const origin=new URL(local).origin
    const allowed=url=>new URL(url).origin===origin
    session.defaultSession.setPermissionRequestHandler((wc,type,cb,d)=>{
      cb(allowed(wc.getURL()) && type==='media' && d.mediaTypes?.every(t=>t==='audio'))
    })
    win=new BrowserWindow({width:960,height:668,minWidth:760,minHeight:558,
      titleBarStyle:'hidden',titleBarOverlay:{color:'#0c111a',symbolColor:'#d2deea',height:41},
      icon:path.join(__dirname,'onda.ico'),backgroundColor:'#090f16',show:false,
      webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}})
    let copied
    const target=smoke ? {writeText:async value=>{await new Promise(r=>setTimeout(r,20));copied=value},readText:async()=>copied} : clipboard
    ipcMain.handle('copy-invite',async (event,link)=>{
      if(event.senderFrame!==win.webContents.mainFrame || !allowed(event.senderFrame.url)
        || !link || link!==server.invite())return false
      await target.writeText(link)
      return (await target.readText())===link
    })
    require('./hold')(win,ipcMain)
    let muteKey='Control+Shift+M'
    function clearMute(){globalShortcut.unregister(muteKey)}
    win.webContents.on('did-start-loading',clearMute)
    app.on('will-quit',clearMute)
    ipcMain.handle('mute-key',(event,enable,custom,probe,exclude)=>{
      if(event.senderFrame!==win.webContents.mainFrame)return false
      clearMute()
      if(!enable)return ''
      if(custom && !require('./hold').parseShortcut(custom))return ''
      const keys=custom?[custom.replace('Ctrl','Control')]:['Control+Shift+M','Control+Alt+M','Control+Shift+F11']
      for(const key of keys){
        if(key.replace('Control','Ctrl')===exclude)continue
        if(globalShortcut.register(key,()=>win.webContents.send('toggle-mute'))){
          muteKey=key
          if(probe)clearMute()
          return key.replace('Control','Ctrl')
        }
      }
      return ''
    })
    if(!smoke || process.argv.includes('--test-controls')){
      const restore=()=>{win.show();win.restore();win.focus()}
      tray=new Tray(path.join(__dirname,'onda.ico'))
      tray.setToolTip('Onda · Voz y chat')
      tray.setContextMenu(Menu.buildFromTemplate([
        {label:'Abrir Onda',click:restore},
        {label:'Silenciar o activar micrófono',click:()=>win.webContents.send('toggle-mute')},
        {type:'separator'},
        {label:'Salir de Onda',click:()=>app.quit()}
      ]))
      tray.on('click',restore)
      let toTray=true
      ipcMain.on('tray-mode',(event,value)=>{
        if(event.senderFrame===win.webContents.mainFrame)toTray=!!value
      })
      win.on('minimize',()=>{if(toTray)win.hide()})
      app.on('will-quit',()=>tray.destroy())
    }
    let lastAlert=0
    ipcMain.on('chat-alert',(event,name)=>{
      if(event.senderFrame!==win.webContents.mainFrame || win.isFocused() || !Notification.isSupported())return
      if(Date.now()-lastAlert<3000)return
      lastAlert=Date.now()
      const note=new Notification({title:'Onda · Nuevo mensaje',body:String(name).slice(0,24)+' te escribió en la sala',silent:true})
      note.on('click',()=>{if(!win.isDestroyed()){win.show();win.restore();win.focus()}})
      note.show()
    })
    win.removeMenu()
    win.webContents.setWindowOpenHandler(({url})=>{
      if(allowed(win.webContents.getURL()) && /^https?:\/\//i.test(url)){
        const parsed=new URL(url)
        if(!parsed.username && !parsed.password)shell.openExternal(parsed.href).catch(()=>{})
      }
      return {action:'deny'}
    })
    win.webContents.on('will-navigate',e=>e.preventDefault())
    await win.loadURL(local)
    if(!smoke)return win.show()
    const controls=process.argv.includes('--test-controls')
    const ok=await win.webContents.executeJavaScript(`(async()=>{
      $('nick').value='Prueba'
      $('online').checked=${process.argv.includes('--test-invite')}
      $('start').click()
      for(let i=0;i<80;i++){
        await new Promise(r=>setTimeout(r,100))
        if(!$('live').hidden && $('link').value){
          await $('copy').onclick()
          if($('copy').textContent!=='Copiado')return false
          if(await window.onda.copyInvite('invalid'))return false
          if(${controls}){
            $('settingsButton').click()
            await devices(true)
            if(['clean','inputDevice','outputDevice','detect'].some(id=>$(id).disabled))return false
            $('clean').checked=$('filters').checked=false
            await switchAudio('filters')
            if(gateNode)return false
            $('clean').checked=$('filters').checked=true
            await switchAudio('filters')
            if(!gateNode)return false
            const press=(code,ctrlKey=false)=>window.dispatchEvent(new KeyboardEvent('keydown',{key:code,code,ctrlKey}))
            $('recordHold').click()
            press('F8')
            if(talkCombo!=='F8')return false
            $('recordHold').click()
            press('KeyJ',true)
            if($('hold').value!=='Ctrl+J')return false
            $('recordMute').click()
            press('KeyJ',true)
            if(!recording)return false
            press('Escape')
            if(recording)return false
            $('recordMute').click()
            press('F9',true)
            await new Promise(r=>setTimeout(r,150))
            if(muteCombo!=='Ctrl+F9' || localStorage.getItem('onda.muteCombo')!==muteCombo)return false
            $('done').click()
            if(stream.getAudioTracks()[0].enabled)return false
          }else $('leave').click()
          return true
        }
      }
      return false
    })()`)
    if(ok && controls){
      if(!tray || tray.isDestroyed())return app.exit(5)
      if(!globalShortcut.isRegistered(muteKey))return app.exit(3)
      console.log(muteKey)
      async function check(channel,value,condition){
        win.webContents.send(channel,value)
        await new Promise(r=>setTimeout(r,50))
        if(!await win.webContents.executeJavaScript(condition))throw Error(channel)
      }
      await check('held',true,'stream.getAudioTracks()[0].enabled')
      await check('held',false,'!stream.getAudioTracks()[0].enabled')
      await check('toggle-mute',null,'locked')
      await check('held',true,'!stream.getAudioTracks()[0].enabled')
      await win.webContents.executeJavaScript("document.getElementById('leave').click()")
      await new Promise(r=>setTimeout(r,250))
      if(globalShortcut.isRegistered(muteKey))return app.exit(4)
    }
    app.exit(ok?0:1)
  }).catch(err=>{console.error(err);app.exit(2)})
}
