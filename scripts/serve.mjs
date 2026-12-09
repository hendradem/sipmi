import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { existsSync } from 'node:fs'
const root=resolve(['dist','.output/public'].find(d=>existsSync(d+'/index.html'))??'.output/public')
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.woff2':'font/woff2'}
createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');let file=resolve(root,'.'+decodeURIComponent(url.pathname));if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return}try{if((await stat(file)).isDirectory())file=resolve(file,'index.html');await stat(file)}catch{if(extname(file)){res.writeHead(404);res.end();return}file=resolve(root,'index.html')}const data=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data)}catch{res.writeHead(500);res.end('Server error')}}).listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('Static SIPMI http://localhost:'+ (process.env.PORT||4173)))
