const {randomUUID}=require('node:crypto')
const limit=5*1024*1024
module.exports=function transfers(guests,publish){
  const files=new Map()
  let bytes=0
  function remove(id){
    const data=files.get(id)
    if(data){bytes-=data.length;files.delete(id)}
  }
  async function handle(req,res){
    res.setHeader('Access-Control-Allow-Origin','*')
    res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type,X-File-Name')
    res.setHeader('Access-Control-Allow-Methods','POST,GET,OPTIONS')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    function end(code,data){res.writeHead(code);res.end(data)}
    if(req.method==='OPTIONS')return end(204)
    const user=Array.from(guests.values()).find(p=>req.headers.authorization==='Bearer '+p.ticket)
    if(!user)return end(403)
    const id=req.url.slice('/files/'.length)
    if(req.method==='GET'){
      if(!files.has(id))return end(404)
      res.setHeader('Content-Type','application/octet-stream')
      res.setHeader('Content-Disposition','attachment')
      return end(200,files.get(id))
    }
    const size=Number(req.headers['content-length'])
    if(req.method!=='POST'||id||!Number.isSafeInteger(size)||size<1||size>limit)return end(413)
    if(bytes+size>limit*5 || user.uploading)return end(409)
    bytes+=size
    user.uploading=true
    let retained=false
    try{
      const name=decodeURIComponent(req.headers['x-file-name']||'archivo').replace(/[\\/:*?"<>|\x00-\x1f\u202a-\u202e]/g,'_').slice(-120)
      const chunks=[]
      let received=0
      for await(const chunk of req){
        received+=chunk.length
        if(received>size)return end(413)
        chunks.push(chunk)
      }
      if(received!==size || user.readyState!==1 || !guests.has(user.uid))return end(410)
      const file={name,size,id:randomUUID()}
      const data=Buffer.concat(chunks)
      const magic=data.subarray(0,12).toString('hex')
      if(magic.startsWith('89504e470d0a1a0a'))file.image='image/png'
      if(magic.startsWith('ffd8ff'))file.image='image/jpeg'
      if(magic.startsWith('47494638'))file.image='image/gif'
      if(/^52494646.{8}57454250/.test(magic))file.image='image/webp'
      files.set(file.id,data)
      retained=true
      publish(user,file)
      end(201)
    }catch{if(!res.headersSent)end(400)}
    finally{user.uploading=false;if(!retained)bytes-=size}
  }
  return {handle,remove,clear(){for(const id of files.keys())remove(id)}}
}
