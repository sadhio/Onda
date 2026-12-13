const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('onda',{
  hold:key=>ipcRenderer.send('hold-key',key),
  onHeld:fn=>ipcRenderer.on('held',(_,pressed)=>fn(pressed)),
  muteKey:enabled=>ipcRenderer.invoke('mute-key',enabled),
  onMute:fn=>ipcRenderer.on('toggle-mute',()=>fn()),
  tray:value=>ipcRenderer.send('tray-mode',value),
  copyInvite:link=>ipcRenderer.invoke('copy-invite',link)
})
