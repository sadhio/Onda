const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('onda',{
  hold:key=>ipcRenderer.send('hold-key',key),
  onHeld:fn=>ipcRenderer.on('held',(_,pressed)=>fn(pressed)),
  muteKey:(enabled,key,probe,exclude)=>ipcRenderer.invoke('mute-key',enabled,key,probe,exclude),
  onMute:fn=>ipcRenderer.on('toggle-mute',()=>fn()),
  tray:value=>ipcRenderer.send('tray-mode',value),
  alert:name=>ipcRenderer.send('chat-alert',name),
  copyInvite:link=>ipcRenderer.invoke('copy-invite',link)
})
