'use strict'
// Serve only the two finished pages. No source tree or directory listings.
const http=require('node:http'),fs=require('node:fs'),os=require('node:os')
const {join}=require('./settings.cjs')
const options=process.argv.slice(2),lan=options.includes('--lan')
const port=Number(options.find(x=>x!=='--lan')||4173)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('请选择 1024 到 65535 之间的端口')
const server=http.createServer((req,res)=>{
 const page=({'/':'index.html','/index.html':'index.html','/cats.html':'cats.html'})[req.url.split('?')[0]]
 if(typeof page!=='string'||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end('Not found');return}
 fs.readFile(join('play/'+page),(e,b)=>{
  if(e){res.writeHead(503);res.end('Run node tools/build.cjs first');return}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':b.length})
  res.end(req.method==='HEAD'?undefined:b)
 })
})
server.once('error',e=>{console.error(e.code==='EADDRINUSE'?'端口已占用。换用 node tools/serve.cjs '+(port+1):e.message);process.exitCode=1})
server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
 console.log('游戏  http://127.0.0.1:'+port+'/\n双猫  http://127.0.0.1:'+port+'/cats.html\n按 Ctrl+C 停止')
 if(lan)for(const a of Object.values(os.networkInterfaces()).flat()){
  if(a.family==='IPv4'&&!a.internal)console.log('同一网络可尝试  http://'+a.address+':'+port+'/')
 }
})
