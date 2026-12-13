// Consultar solo la tecla elegida y modificadores durante la llamada.
const codes={Space:32,Up:38,Down:40,Left:37,Right:39,Home:36,End:35,PageUp:33,PageDown:34,Insert:45,Delete:46}
function parseShortcut(combo){
  if(typeof combo!=='string' || !/^(Ctrl\+)?(Alt\+)?(Shift\+)?([A-Z0-9]|F[1-9]|F1[0-9]|F2[0-4]|Space|Up|Down|Left|Right|Home|End|PageUp|PageDown|Insert|Delete)$/.test(combo))return
  const parts=combo.split('+'),key=parts.pop()
  const code=codes[key] || (key.length===1?key.charCodeAt(0):111+Number(key.slice(1)))
  return {code,mods:[['Ctrl',17],['Alt',18],['Shift',16]].map(([name,vk])=>[vk,parts.includes(name)])}
}
module.exports=function hold(win,ipcMain){
  const keyState=require('koffi').load('user32.dll').func('short GetAsyncKeyState(int)')
  let timer
  function stop(){clearInterval(timer)}
  win.on('closed',stop)
  win.webContents.on('did-start-loading',stop)
  ipcMain.on('hold-key',(event,key)=>{
    if(event.senderFrame!==win.webContents.mainFrame)return
    stop()
    const binding=parseShortcut(key)
    if(!binding)return
    let down=false,last=0,armed=false
    timer=setInterval(()=>{
      const held=keyState(binding.code)<0
      if(!held)armed=true
      const pressed=armed && held && binding.mods.every(([vk,required])=>(keyState(vk)<0)===required)
      if(down!==pressed || (pressed && Date.now()-last>=100)){
        down=pressed
        last=Date.now()
        win.webContents.send('held',pressed)
      }
    },20)
  })
}

module.exports.parseShortcut=parseShortcut
