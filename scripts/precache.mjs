import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { existsSync } from 'node:fs'
const dist=['dist','.output/public'].find(d=>existsSync(d+'/index.html'))
if(!dist)throw new Error('No generated output found in dist or .output/public')
async function walk(dir){return (await Promise.all((await readdir(dir,{withFileTypes:true})).map(async e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]))).flat()}
const files=(await walk(dist)).filter(f=>!f.endsWith('/sw.js')&&!f.endsWith('.map')&&!f.endsWith('.br')&&!f.endsWith('.gz')).sort()
const hash=createHash('sha256');for(const f of files)hash.update(await readFile(f))
const version='sipmi-'+hash.digest('hex').slice(0,12)
const urls=files.map(f=>'/'+f.slice(dist.length+1))
await writeFile(dist+'/sw.js',`const CACHE=${JSON.stringify(version)};const ASSETS=${JSON.stringify(urls)};const ALLOWED=new Set(ASSETS);self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));self.addEventListener('message',e=>{if(e.data==='ACTIVATE')self.skipWaiting()});self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sipmi-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;if(e.request.mode==='navigate'){e.respondWith(caches.open(CACHE).then(async c=>await c.match(u.pathname.replace(/\\/$/,'')+'/index.html')||await c.match('/index.html')||fetch(e.request)));return}if(ALLOWED.has(u.pathname))e.respondWith(caches.open(CACHE).then(async c=>await c.match(u.pathname)||fetch(e.request)))})`)
console.log('Precache:',urls.length,'static assets')
