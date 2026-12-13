const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('onda',{
  hold:key=>ipcRenderer.send('hold-key',key),
  onHeld:fn=>ipcRenderer.on('held',(_,pressed)=>fn(pressed)),
  copyInvite:link=>ipcRenderer.invoke('copy-invite',link)
})
