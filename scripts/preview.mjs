import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,unlink,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {webcrypto} from 'node:crypto';
import {handle} from '../src/server.mjs';
globalThis.crypto??=webcrypto;
// Local preview credentials are isolated from the hosted photographer account.
const email='fotografo@demo.local',password='demo-local';
const salt=crypto.randomUUID();const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
const hash=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},key,256);
const root=resolve('.local-data');await mkdir(root,{recursive:true});
class LocalBucket{
  path(key){return resolve(root,Buffer.from(key).toString('hex'));}
  async get(key){try{const meta=JSON.parse(await readFile(this.path(key)+'.meta','utf8'));const bytes=await readFile(this.path(key));return{etag:meta.etag,httpMetadata:meta.httpMetadata,body:bytes,json:async()=>JSON.parse(bytes.toString())}}catch(err){if(err.code==='ENOENT')return null;throw err}}
  async put(key,value,options={}){const current=await this.get(key);if(options.onlyIf?.etagMatches&&current?.etag!==options.onlyIf.etagMatches)return null;if(options.onlyIf?.etagDoesNotMatch==='*'&&current)return null;const etag=crypto.randomUUID();await writeFile(this.path(key),typeof value==='string'?value:Buffer.from(value));await writeFile(this.path(key)+'.meta',JSON.stringify({etag,httpMetadata:options.httpMetadata}));return{etag};}
  async delete(keys){for(const key of Array.isArray(keys)?keys:[keys])for(const suffix of['','.meta'])try{await unlink(this.path(key)+suffix)}catch(err){if(err.code!=='ENOENT')throw err}}
}
const env={BUCKET:new LocalBucket(),ADMIN_EMAIL:email,ADMIN_SALT:salt,ADMIN_PASSWORD_HASH:Buffer.from(hash).toString('base64url'),ADMIN_SESSION_SECRET:crypto.randomUUID()+crypto.randomUUID()};
const types={'index.html':'text/html; charset=utf-8','styles.css':'text/css; charset=utf-8','app.js':'text/javascript; charset=utf-8'};
const photoRoot = new URL('../src/photos/', import.meta.url);
const photoAssets = {};
for (const file of await readdir(photoRoot)) {
  photoAssets['/portfolio/' + file] = {
    type: file.endsWith('.png') ? 'image/png' : 'image/jpeg',
    body: (await readFile(new URL(file, photoRoot))).toString('base64'),
    base64: true
  };
}
const server=createServer(async(req,res)=>{try{const chunks=[];for await(const chunk of req)chunks.push(chunk);const bytes=Buffer.concat(chunks);const headers=new Headers();for(const[k,v]of Object.entries(req.headers))if(v)headers.set(k,Array.isArray(v)?v.join(','):v);const request=new Request('http://127.0.0.1:4173'+req.url,{method:req.method,headers,...(bytes.length?{body:bytes}:{} )});const assets={...photoAssets};if(!req.url.startsWith('/api/')&&!req.url.startsWith('/media/'))for(const[file,type]of Object.entries(types))assets['/'+file]={type,body:await readFile(new URL('../src/'+file,import.meta.url),'utf8')};const response=await handle(request,env,assets);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}catch{res.writeHead(500);res.end('Erro na prévia local.')}});
server.listen(4173,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173\nPainel local: fotografo@demo.local / demo-local\nOs dados locais são separados do site publicado.'));
