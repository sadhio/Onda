const fs=require('node:fs')
const path=require('node:path')
const dest='dist/Onda'
const app=dest+'/resources/app'
fs.cpSync(path.dirname(require('electron')),dest,{recursive:true})
if(fs.existsSync(dest+'/Onda.exe'))fs.unlinkSync(dest+'/Onda.exe')
fs.renameSync(dest+'/electron.exe',dest+'/Onda.exe')
fs.mkdirSync(app,{recursive:true})
for(const file of ['desktop.js','preload.js','server.js','index.html','package.json','LICENSE','onda.ico','cloudflared.exe','node_modules/ws']){
  fs.cpSync(file,app+'/'+file,{recursive:true})
}
