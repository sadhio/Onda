const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('onda',{
  copyInvite:link=>ipcRenderer.invoke('copy-invite',link)
})
