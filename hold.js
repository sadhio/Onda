// Solo se consulta la tecla de función elegida, mientras la sala está activa.
module.exports=function hold(win,ipcMain){
  const keyState=require('koffi').load('user32.dll').func('short GetAsyncKeyState(int)')
  let timer
  function stop(){clearInterval(timer)}
  win.on('closed',stop)
  win.webContents.on('did-start-loading',stop)
  ipcMain.on('hold-key',(event,key)=>{
    if(event.senderFrame!==win.webContents.mainFrame)return
    stop()
    if(![7,8,9,10].includes(key))return
    let down=false,last=0
    timer=setInterval(()=>{
      const pressed=keyState(111+key)<0
      if(down!==pressed || (pressed && Date.now()-last>=100)){
        down=pressed
        last=Date.now()
        win.webContents.send('held',pressed)
      }
    },20)
  })
}
