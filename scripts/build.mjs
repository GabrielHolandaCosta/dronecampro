import {readFile,mkdir,writeFile,copyFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {seed} from '../src/seed.mjs';
const types={'index.html':'text/html; charset=utf-8','styles.css':'text/css; charset=utf-8','app.js':'text/javascript; charset=utf-8'};
const assets={};for(const[file,type]of Object.entries(types))assets['/'+file]={type,body:await readFile(new URL('../src/'+file,import.meta.url),'utf8')};
for(const file of ['styles.css','app.js']){const hash=createHash('sha256').update(assets['/'+file].body).digest('hex').slice(0,12);assets['/index.html'].body=assets['/index.html'].body.replace('/'+file,'/'+file+'?v='+hash);}
for(const file of await readdir(new URL('../src/photos/',import.meta.url))){assets['/portfolio/'+file]={type:file.endsWith('.png')?'image/png':'image/jpeg',body:(await readFile(new URL('../src/photos/'+file,import.meta.url))).toString('base64'),base64:true};}
let source=await readFile(new URL('../src/server.mjs',import.meta.url),'utf8');source=source.replace("import {seed} from './seed.mjs';",'const seed='+JSON.stringify(seed)+';');
source+='\nconst ASSETS='+JSON.stringify(assets)+';\nexport default {fetch(request,env){return handle(request,env,ASSETS)}};\n';
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});await writeFile('dist/server/index.js',source);await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Site construído: Worker, galeria e painel ('+Math.round(Buffer.byteLength(source)/1024)+' KB).');
