"use client";
import { useEffect, useState } from "react";
import "../site.css";

type Photo = {id:string; title:string; event:string; priceCents:number};
async function watermarked(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas"); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Não foi possível processar a imagem.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  ctx.save(); ctx.translate(canvas.width/2,canvas.height/2); ctx.rotate(-Math.PI/7);
  const size = Math.max(14, Math.min(canvas.width, canvas.height) / 15);
  const extent = Math.hypot(canvas.width, canvas.height);
  ctx.font = `700 ${size}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255,255,255,.48)"; ctx.strokeStyle = "rgba(0,0,0,.38)"; ctx.lineWidth = Math.max(1, size / 22);
  const rows = Math.ceil(extent / (size * 2.6));
  const columns = Math.ceil(extent / (size * 14)) + 1;
  for (let row = -rows; row <= rows; row++) {
    const y = row * size * 2.6;
    if (Math.abs(y) > extent) continue;
    for (let col = -columns; col <= columns; col++) {
      const x = col * size * 14 + (Math.abs(row) % 2 ? size * 7 : 0);
      if (Math.abs(x) > extent) continue;
      ctx.strokeText("DRONECAMPRO • PRÉVIA", x, y); ctx.fillText("DRONECAMPRO • PRÉVIA", x, y);
    }
  }
  ctx.restore();
  return await new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Não foi possível gerar a prévia.")),"image/jpeg",.82));
}
export default function Admin() {
  const [logged, setLogged] = useState(false), [photos,setPhotos] = useState<Photo[]>([]), [message,setMessage] = useState(""), [busy,setBusy] = useState(false);
  async function refresh() { const response = await fetch("/api/photos",{cache:"no-store"}); const data = await response.json() as {photos?:Photo[]}; setPhotos(data.photos || []); }
  useEffect(() => { refresh().catch(() => {}); },[]);
  async function login(e:React.FormEvent<HTMLFormElement>) { e.preventDefault(); setBusy(true); setMessage(""); const form=new FormData(e.currentTarget); try {const response=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:form.get("email"),password:form.get("password")})}); const data=await response.json() as {error?:string}; if(!response.ok) throw new Error(data.error); setLogged(true);} catch(error){setMessage(error instanceof Error?error.message:"Falha no acesso");} finally {setBusy(false);} }
  async function upload(e:React.FormEvent<HTMLFormElement>) {e.preventDefault(); const element=e.currentTarget; const form=new FormData(element); const file=form.get("original"); if(!(file instanceof File)||!file.size) return; setBusy(true);setMessage("Preparando a foto e aplicando a marca d’água..."); try {const preview=await watermarked(file); form.set("preview",preview,"preview.jpg"); form.set("priceCents",String(Math.round(Number(String(form.get("price")).replace(",","."))*100))); const response=await fetch("/api/photos",{method:"POST",body:form});const data=await response.json() as {error?:string};if(!response.ok)throw new Error(data.error);element.reset();setMessage("Foto publicada com sucesso.");await refresh();}catch(error){setMessage(error instanceof Error?error.message:"Erro ao enviar foto.");}finally{setBusy(false);}}
  async function remove(id:string) {if(!confirm("Excluir esta foto da galeria?"))return; const response=await fetch(`/api/photos?id=${encodeURIComponent(id)}`,{method:"DELETE"});if(response.ok)await refresh();else setMessage("Não foi possível excluir a foto.");}
  return <main className="admin"><header><a className="footerBrand" href="/">DRONE<span>CAM</span>PRO</a><a href="/">Voltar ao site</a></header><div className="adminWrap"><div className="label">ÁREA DO FOTÓGRAFO</div><h1>Seu painel.</h1><p>Organize suas fotos, eventos e valores em um só lugar.</p>{!logged ? <form className="adminCard" onSubmit={login}><h2>Entrar no painel</h2><label>E-mail<input type="email" name="email" autoComplete="username" required/></label><label>Senha<input type="password" name="password" autoComplete="current-password" required/></label><button className="primary" disabled={busy}>Entrar</button></form> : <><form className="adminCard" onSubmit={upload}><h2>Adicionar uma foto</h2><p>Uma prévia com marca d’água será criada automaticamente.</p><label>Foto original<input type="file" name="original" accept="image/jpeg,image/png,image/webp" required/></label><label>Nome da foto<input name="title" maxLength={120} required/></label><p>Local: <strong>Farol Ponta Verde · Maceió / AL</strong></p><input type="hidden" name="event" value="Farol Ponta Verde"/><input type="hidden" name="location" value="Maceió / AL"/><label>Data em que a foto foi tirada<input type="date" name="eventDate" required/></label><p>As fotos com a mesma data aparecem juntas na galeria desse dia.</p><label>Descrição (opcional)<textarea name="description" maxLength={1000}/></label><label>Preço em reais<input name="price" type="number" step="0.01" min="0.01" required/></label><button className="primary" disabled={busy}>{busy?"Enviando...":"Publicar foto"}</button></form><div className="adminCard"><h2>Fotos publicadas</h2>{photos.length ? photos.map(photo=><div className="adminPhoto" key={photo.id}><img src={`/api/preview/${photo.id}`} alt=""/><div><strong>{photo.title}</strong><p>{photo.event} · {(photo.priceCents/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}</p></div><button onClick={()=>remove(photo.id)}>Excluir</button></div>) : <p>Nenhuma foto publicada ainda.</p>}<button onClick={async()=>{await fetch("/api/login",{method:"DELETE"});setLogged(false)}}>Sair do painel</button></div></>}{message && <p role="status" className="notice">{message}</p>}</div></main>;
}



