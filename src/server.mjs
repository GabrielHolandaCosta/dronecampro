import {seed} from './seed.mjs';

const demoPreviews = new Map(seed.photos.map(photo => [photo.original, photo.preview]));


const enc=new TextEncoder();
const json=(value,status=200,extra={})=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const safeString=(v,max=100)=>typeof v==='string'&&v.length<=max;
const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const unb64=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
const equal=(a,b)=>{if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0};
const publicOrder=order=>({...order,photos:order.photos.map(({original,...photo})=>photo)});
async function passwordHash(password,salt){const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},key,256));}
async function sign(value,secret){const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return b64(await crypto.subtle.sign('HMAC',key,enc.encode(value)));}
async function isAdmin(request,env){if(!env.ADMIN_SESSION_SECRET||!env.ADMIN_EMAIL)return false;try{const token=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('pf_session='))?.slice(11);if(!token)return false;const[payload,sig]=token.split('.');if(!payload||!sig)return false;const expected=await sign(payload,env.ADMIN_SESSION_SECRET);if(!equal(enc.encode(expected),enc.encode(sig)))return false;const session=JSON.parse(new TextDecoder().decode(unb64(payload)));return session.email===env.ADMIN_EMAIL.toLowerCase()&&session.exp>Date.now();}catch{return false}}
function bucket(env){if(!env.BUCKET)fail('O armazenamento do site ainda não está disponível. Tente novamente em instantes.',503);return env.BUCKET;}
async function catalog(env){const object=await bucket(env).get('catalog.json');if(!object)return{...structuredClone(seed),version:'initial'};const saved=await object.json();if(saved.photos.some(p=>p.demo&&p.preview?.includes('images.unsplash.com'))){const oldIds=new Set(saved.albums.filter(a=>a.demo).map(a=>a.id));saved.albums=[...structuredClone(seed.albums),...saved.albums.filter(a=>!oldIds.has(a.id))];saved.photos=[...structuredClone(seed.photos),...saved.photos.filter(p=>!oldIds.has(p.albumId))];saved.settings={...saved.settings,name:'DroneCamPro',bio:seed.settings.bio};}
  // Stored catalogs may still reference the demo files from before the new watermark.
  for (const photo of saved.photos) {
    if (photo.demo && photo.preview === photo.original && demoPreviews.has(photo.original)) {
      photo.preview = demoPreviews.get(photo.original);
    }
  }
  for (const album of saved.albums) {
    if (album.demo && demoPreviews.has(album.cover)) album.cover = demoPreviews.get(album.cover);
  }
  return {...saved, version:object.etag};
}
function publicCatalog(data){const albums=data.albums.filter(a=>a.published);return{settings:data.settings,albums,photos:data.photos.filter(p=>albums.some(a=>a.id===p.albumId)).map(({original,...p})=>p)};}
function validateCatalog(data){if(!data||!Array.isArray(data.albums)||!Array.isArray(data.photos)||data.albums.length>500||data.photos.length>10000)fail('O catálogo é inválido ou excede o limite desta demonstração.');if(!data.settings||!safeString(data.settings.name,50)||!data.settings.name.trim()||!safeString(data.settings.bio,1200))fail('Confira o nome e a apresentação.');const urlOk=s=>typeof s==='string'&&(((s.startsWith('/media/previews/')||s.startsWith('/portfolio/'))||s.startsWith('data:image/png;base64,'))||/^https:\/\/images\.unsplash\.com\/photo-[a-zA-Z0-9-]+\?/.test(s));if(!urlOk(data.settings.hero))fail('Imagem de apresentação inválida.');const ids=new Set();for(const a of data.albums){if(!safeString(a.id,100)||!a.id||ids.has(a.id)||!safeString(a.title,100)||!a.title.trim()||!safeString(a.location,100)||!safeString(a.description,600)||!/^\d{4}-\d{2}-\d{2}$/.test(a.date)||!Number.isFinite(new Date(a.date+'T12:00:00').valueOf())||!['Corrida','Ciclismo','Trail','Surf','Outros','Jet ski','Quadriciclo','Ensaios','Celebrações','Paisagens'].includes(a.category)||typeof a.published!=='boolean'||!Number.isFinite(a.price)||a.price<1||a.price>9999||!urlOk(a.cover))fail('Confira os dados da galeria.');ids.add(a.id);}const photos=new Set();for(const p of data.photos){if(!safeString(p.id,100)||!p.id||photos.has(p.id)||!ids.has(p.albumId)||!safeString(p.title,120)||!urlOk(p.preview)||!Array.isArray(p.bibs)||p.bibs.length>20||p.bibs.some(x=>!safeString(x,20)))fail('Confira os dados das fotos.');if(p.demo){if(!urlOk(p.original))fail('Foto demonstrativa inválida.')}else if(!/^originals\/[a-f0-9-]+\.(jpg|png|webp)$/.test(p.original))fail('Arquivo original inválido.');photos.add(p.id);}}
async function saveCatalog(env,next,version){validateCatalog(next);delete next.version;const current=await catalog(env);if(version!==current.version)fail('A galeria foi alterada em outra janela. Feche e reabra o painel antes de salvar.',409);const result=await bucket(env).put('catalog.json',JSON.stringify(next),{httpMetadata:{contentType:'application/json'},onlyIf:version==='initial'?{etagDoesNotMatch:'*'}:{etagMatches:version}});if(!result)fail('Houve outra alteração. Reabra o painel e tente novamente.',409);return{...next,version:result.etag};}
async function readJSON(request,max=1500000){if(Number(request.headers.get('Content-Length'))>max)fail('Conteúdo muito grande.',413);const raw=await request.text();if(raw.length>max)fail('Conteúdo muito grande.',413);try{return JSON.parse(raw)}catch{fail('Conteúdo inválido.')}}
const imageType=bytes=>bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'image/jpeg':bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71?'image/png':String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'?'image/webp':null;
export async function handle(request,env,assets){
  const url=new URL(request.url),path=url.pathname;
  try{
    if(path.startsWith('/api/')){
      if(!['GET','HEAD'].includes(request.method)){
        const origin=request.headers.get('Origin');if(origin!==url.origin)fail('Origem da solicitação não autorizada.',403);
        if(path!=='/api/admin/upload'&&!request.headers.get('Content-Type')?.startsWith('application/json'))fail('Formato de solicitação inválido.',415);
      }
      if(path==='/api/catalog'&&request.method==='GET')return json(publicCatalog(await catalog(env)));
      if(path==='/api/me'&&request.method==='GET')return json({admin:await isAdmin(request,env)});
      if(path==='/api/login'&&request.method==='POST'){
        if(!env.ADMIN_PASSWORD_HASH||!env.ADMIN_SALT||!env.ADMIN_SESSION_SECRET||!env.ADMIN_EMAIL)fail('O acesso do fotógrafo ainda precisa ser configurado.',503);
        const {email,password}=await readJSON(request,3000);
        if(!safeString(email,200)||!safeString(password,200))fail('E-mail ou senha incorretos.',401);
        const ip=request.headers.get('CF-Connecting-IP')||'local';const ipHash=b64(await crypto.subtle.digest('SHA-256',enc.encode(ip)));const rateKey='rate/'+ipHash;const current=await bucket(env).get(rateKey);let rate=current?await current.json():{attempts:0,until:Date.now()+15*60*1000};if(rate.until<Date.now())rate={attempts:0,until:Date.now()+15*60*1000};if(rate.attempts>=5)fail('Muitas tentativas. Aguarde 15 minutos para tentar novamente.',429);rate.attempts++;await bucket(env).put(rateKey,JSON.stringify(rate));
        const hash=await passwordHash(password,env.ADMIN_SALT);
        if(email.trim().toLowerCase()!==env.ADMIN_EMAIL.toLowerCase()||!equal(hash,unb64(env.ADMIN_PASSWORD_HASH)))fail('E-mail ou senha incorretos.',401);
        await bucket(env).delete(rateKey);const payload=b64(enc.encode(JSON.stringify({email:env.ADMIN_EMAIL.toLowerCase(),exp:Date.now()+8*60*60*1000})));const token=payload+'.'+await sign(payload,env.ADMIN_SESSION_SECRET);
        return json({ok:true},200,{'Set-Cookie':`pf_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${url.protocol==='https:'?'; Secure':''}`});
      }
      if(path==='/api/logout'&&request.method==='POST')return json({ok:true},200,{'Set-Cookie':`pf_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${url.protocol==='https:'?'; Secure':''}`});
      if(path.startsWith('/api/admin/')){
        if(!await isAdmin(request,env))fail('Entre com o acesso autorizado do fotógrafo.',401);
        if(path==='/api/admin/catalog'&&request.method==='GET')return json(await catalog(env));
        if(path==='/api/admin/catalog'&&request.method==='PUT'){
          const next=await readJSON(request);const previous=await catalog(env);
          // The client may edit titles, prices, bibs and album membership, never original object paths.
          for(const photo of next.photos||[]){const existing=previous.photos.find(p=>p.id===photo.id);if(!existing||existing.original!==photo.original||existing.preview!==photo.preview||existing.demo!==photo.demo)fail('Envie fotos pelo campo de upload. Não é permitido alterar o arquivo original.');}
          return json(await saveCatalog(env,next,request.headers.get('If-Match')));
        }
        if(path==='/api/admin/upload'&&request.method==='POST'){
          if(Number(request.headers.get('Content-Length'))>13*1024*1024)fail('O envio ultrapassou o limite permitido.',413);
          const form=await request.formData();const original=form.get('original'),preview=form.get('preview'),albumId=form.get('albumId');
          if(!original||typeof original.arrayBuffer!=='function'||!preview||typeof preview.arrayBuffer!=='function')fail('Selecione uma foto e sua prévia.');
          if(original.size>10*1024*1024||preview.size>2*1024*1024)fail('O original deve ter até 10 MB e a prévia até 2 MB.',413);
          const ob=await original.arrayBuffer(),pb=await preview.arrayBuffer(),type=imageType(new Uint8Array(ob));if(!type||imageType(new Uint8Array(pb))!=='image/jpeg')fail('Use uma imagem JPG, PNG ou WebP válida.');
          const width=Number(form.get('width')),height=Number(form.get('height'));if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||width*height>150000000)fail('Dimensões inválidas.');
          const next=await catalog(env);const album=next.albums.find(a=>a.id===albumId);if(!album)fail('A galeria não existe.',404);if(request.headers.get('If-Match')!==next.version)fail('O catálogo mudou. Reabra a galeria antes de enviar.',409);
          const id=crypto.randomUUID(),ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[type],originalKey=`originals/${id}.${ext}`,previewKey=`previews/${id}.jpg`;
          await bucket(env).put(originalKey,ob,{httpMetadata:{contentType:type}});await bucket(env).put(previewKey,pb,{httpMetadata:{contentType:'image/jpeg'}});
          const photo={id,albumId,title:original.name?.replace(/\.[^.]+$/,'').slice(0,120)||'Novo momento',preview:'/media/'+previewKey,original:originalKey,bibs:[],demo:false,width,height};next.photos.push(photo);if(next.photos.filter(p=>p.albumId===albumId).length===1)album.cover=photo.preview;
          try{return json(await saveCatalog(env,next,next.version));}catch(err){await bucket(env).delete([originalKey,previewKey]);throw err;}
        }
        fail('Função não encontrada.',404);
      }
      if(path==='/api/orders'&&request.method==='POST'){
        const body=await readJSON(request,30000);if(!Array.isArray(body.photoIds)||body.photoIds.length<1||body.photoIds.length>100||new Set(body.photoIds).size!==body.photoIds.length||!['pix','card'].includes(body.method)||!/^[-a-f0-9]{36}$/.test(body.requestId))fail('Confira a seleção de fotos.');
        const existing=await bucket(env).get('orders/'+body.requestId+'.json');if(existing)return json(publicOrder(await existing.json()));
        const c=await catalog(env);const photos=body.photoIds.map(id=>{const p=c.photos.find(p=>p.id===id),a=c.albums.find(a=>a.id===p?.albumId&&a.published);if(!p||!a)fail('Uma foto da seleção não está mais disponível. Atualize a página.',409);return{...p,albumTitle:a.title,price:a.price};});
        const cents=photos.reduce((s,p)=>s+Math.round(p.price*100),0),rate=photos.length>=5?.2:photos.length>=3?.1:0,discount=Math.round(cents*rate);const token=crypto.randomUUID()+crypto.randomUUID();
        const order={id:body.requestId,token,createdAt:new Date().toISOString(),method:body.method,subtotal:cents/100,discount:discount/100,total:(cents-discount)/100,simulated:true,photos};
        // Every order is explicitly simulated. A real gateway must replace this endpoint before selling.
        const created=await bucket(env).put('orders/'+order.id+'.json',JSON.stringify(order),{onlyIf:{etagDoesNotMatch:'*'}});const saved=created?order:await(await bucket(env).get('orders/'+order.id+'.json')).json();
        return json(publicOrder(saved));
      }
      if(path.startsWith('/api/download/')&&request.method==='GET'){
        const parts=path.split('/'),id=parts[3],photoId=parts[4];if(!/^[-a-f0-9]{36}$/.test(id||''))fail('Pedido inválido.',404);const object=await bucket(env).get('orders/'+id+'.json');if(!object)fail('Pedido não encontrado.',404);const order=await object.json();if(!equal(enc.encode(order.token),enc.encode(url.searchParams.get('token')||'')))fail('Download não autorizado.',403);const photo=order.photos.find(p=>p.id===photoId);if(!photo)fail('Foto não encontrada neste pedido.',404);
        let stream,type;if(photo.demo&&photo.original.startsWith('/portfolio/')){const a=assets[photo.original];if(!a)fail('Foto indisponível.',404);stream=Uint8Array.from(atob(a.body),c=>c.charCodeAt(0));type=a.type;}else if(photo.demo){const result=await fetch(photo.original);if(!result.ok)fail('O banco de imagens está indisponível. Tente novamente em instantes.',502);stream=result.body;type=result.headers.get('Content-Type')||'image/jpeg';}else{const result=await bucket(env).get(photo.original);if(!result)fail('Arquivo original indisponível.',404);stream=result.body;type=result.httpMetadata?.contentType||'image/jpeg';}
        const ext=type==='image/png'?'png':type==='image/webp'?'webp':'jpg';return new Response(stream,{headers:{'Content-Type':type,'Content-Disposition':`attachment; filename="paulo-fotos-${photoId.replace(/[^a-zA-Z0-9-]/g,'')}.${ext}"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
      }
      fail('Página não encontrada.',404);
    }
    if(path.startsWith('/media/')){if(!/^\/media\/previews\/[a-f0-9-]+\.jpg$/.test(path))fail('Arquivo não encontrado.',404);const object=await bucket(env).get(path.slice(7));if(!object)fail('Prévia não encontrada.',404);return new Response(object.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'public,max-age=86400','X-Content-Type-Options':'nosniff'}});}
    const asset=assets[path==='/'?'/index.html':path];if(!asset)return new Response('Página não encontrada',{status:404});return new Response(asset.base64?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body,{headers:{'Content-Type':asset.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://images.unsplash.com; connect-src 'self'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com; base-uri 'self'; form-action 'self'"}});
  }catch(err){return json({error:err.status?err.message:'Não foi possível concluir a ação. Tente novamente.'},err.status||500);}
}
