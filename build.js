const fs=require('node:fs')
const path=require('node:path')
const dest='dist/Onda'
const app=dest+'/resources/app'
const runtime=path.dirname(require('electron'))
const locales=new Set(['es-419.pak','es.pak','en-US.pak','en-GB.pak'])
fs.cpSync(runtime,dest,{
  recursive:true,
  filter(source){
    if(source===path.join(runtime,'resources','default_app.asar'))return false
    return path.dirname(source)!==path.join(runtime,'locales') || locales.has(path.basename(source))
  }
})
if(fs.existsSync(dest+'/Onda.exe'))fs.unlinkSync(dest+'/Onda.exe')
fs.renameSync(dest+'/electron.exe',dest+'/Onda.exe')
fs.mkdirSync(app,{recursive:true})
for(const file of ['files.js','chat.js','chat.css','hold.js','node_modules/koffi','node_modules/@koromix/koffi-win32-x64','desktop.js','preload.js','server.js','index.html','package.json','LICENSE','onda.ico','cloudflared.exe','node_modules/ws']){
  fs.cpSync(file,app+'/'+file,{recursive:true})
}
