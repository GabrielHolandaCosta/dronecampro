"use client";
import { useEffect, useRef, useState } from "react";
import ThemeToggle from "../../components/theme-toggle";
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
type UploadItem = {id:string; file:File; status:"aguardando"|"enviando"|"publicada"|"erro"; error?:string};
const MAX_SIZE = 20_000_000;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
function fileTitle(file:File) { return file.name.replace(/\.[^.]+$/, "").trim().slice(0,120) || "Foto"; }
const adminSteps = [
  {target:"admin-dados",title:"Defina a data e o preço",text:"Informe o dia em que as fotos foram tiradas e o preço de cada uma. Esses dados serão usados em todo o lote."},
  {target:"admin-arquivos",title:"Selecione suas fotos",text:"Escolha várias imagens de uma vez. A prévia com marca d’água será preparada automaticamente."},
  {target:"admin-publicar",title:"Publique e acompanhe",text:"Clique em publicar e mantenha a página aberta. Se alguma foto falhar, você poderá tentar enviá-la novamente."},
  {target:"admin-publicadas",title:"Confira suas fotos",text:"Aqui ficam as fotos publicadas. Você pode conferir os dados ou excluir uma foto quando precisar."},
];

export default function Admin() {
  const [logged,setLogged]=useState(false), [photos,setPhotos]=useState<Photo[]>([]), [message,setMessage]=useState(""), [busy,setBusy]=useState(false);
  const [items,setItems]=useState<UploadItem[]>([]), [date,setDate]=useState(""), [price,setPrice]=useState("");
  const [batchSettings,setBatchSettings]=useState<{date:string;priceCents:number}|null>(null);
  const [helpStep,setHelpStep]=useState(-1);
  function showHelp(index:number){setHelpStep(index);document.getElementById(adminSteps[index].target)?.scrollIntoView({behavior:"smooth",block:"center"});}
  const fileInput=useRef<HTMLInputElement>(null);
  async function refresh() { const response=await fetch("/api/photos",{cache:"no-store"}); if (!response.ok) throw new Error("Não foi possível atualizar a lista."); const data=await response.json() as {photos?:Photo[]}; setPhotos(data.photos || []); }
  useEffect(()=>{refresh().catch(()=>{});},[]);
  useEffect(()=>{ if(!busy)return; const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=""}; window.addEventListener("beforeunload",warn); return()=>window.removeEventListener("beforeunload",warn); },[busy]);
  async function login(e:React.FormEvent<HTMLFormElement>) { e.preventDefault(); setBusy(true); setMessage(""); const form=new FormData(e.currentTarget); try {const response=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:form.get("email"),password:form.get("password")})}); const data=await response.json() as {error?:string}; if(!response.ok) throw new Error(data.error); setLogged(true);} catch(error){setMessage(error instanceof Error?error.message:"Falha no acesso");} finally {setBusy(false);} }
  function addFiles(files:FileList|null) { if(!files || busy || batchSettings)return; const list=Array.from(files).map(file=>({id:crypto.randomUUID(),file,status:"aguardando" as const})); setItems(current=>{const keys=new Set(current.map(item=>`${item.file.name}|${item.file.size}|${item.file.lastModified}`)); const unique=list.filter(item=>{const key=`${item.file.name}|${item.file.size}|${item.file.lastModified}`;if(keys.has(key))return false;keys.add(key);return true;}); return [...current,...unique];}); setMessage(""); if(fileInput.current)fileInput.current.value=""; }
  function changeItem(id:string, update:Partial<UploadItem>) {setItems(current=>current.map(item=>item.id===id?{...item,...update}:item));}
  async function uploadBatch(onlyId?:string) {
    if(busy)return;
    const priceCents=Math.round(Number(price.replace(",","."))*100);
    const settings=batchSettings || {date,priceCents};
    if(!settings.date || !Number.isSafeInteger(settings.priceCents) || settings.priceCents<1 || settings.priceCents>100000000){setMessage("Informe a data das fotos e um preço válido para cada foto.");return;}
    const queue=items.filter(item=>(item.status==="aguardando" || item.status==="erro") && (!onlyId || item.id===onlyId));
    if(!queue.length){setMessage("Selecione fotos para publicar.");return;}
    setBatchSettings(settings); setBusy(true); setMessage("");
    let succeeded=0, failed=0;
    for(const item of queue) {
      changeItem(item.id,{status:"enviando",error:undefined});
      try {
        if(!ALLOWED_TYPES.includes(item.file.type)) throw new Error("Formato não aceito. Use JPG, PNG ou WebP.");
        if(item.file.size>MAX_SIZE || !item.file.size) throw new Error("Arquivo vazio ou maior que 20 MB.");
        const preview=await watermarked(item.file);
        async function sendParts(blob:Blob,kind:string){const count=Math.ceil(blob.size/2_000_000);for(let index=0;index<count;index++){const form=new FormData();form.set("id",item.id);form.set("kind",kind);form.set("index",String(index));form.set("chunk",blob.slice(index*2_000_000,(index+1)*2_000_000),"chunk");const response=await fetch("/api/chunks",{method:"POST",body:form});if(!response.ok){const data=await response.json().catch(()=>({})) as {error?:string};throw new Error(data.error || "Falha ao enviar parte do arquivo.");}}return count;}
        const originalParts=await sendParts(item.file,"original"),previewParts=await sendParts(preview,"preview");
        const response=await fetch("/api/photos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id,title:fileTitle(item.file),eventDate:settings.date,priceCents:settings.priceCents,originalType:item.file.type,originalSize:item.file.size,originalParts,previewSize:preview.size,previewParts})}); const data=await response.json() as {error?:string};
        if(!response.ok)throw new Error(data.error || "Não foi possível publicar.");
        changeItem(item.id,{status:"publicada"}); succeeded++;
      } catch(error) {changeItem(item.id,{status:"erro",error:error instanceof Error?error.message:"Falha ao enviar."});failed++;}
    }
    let refreshed=true; try {await refresh();} catch {refreshed=false;}
    const result=failed ? `${succeeded} foto(s) publicada(s); ${failed} precisam de atenção. Você pode tentar novamente.` : `${succeeded} foto(s) publicada(s) com sucesso.`;
    setMessage(refreshed ? result : `${result} Não foi possível atualizar a lista; recarregue a página para conferir.`);
    setBusy(false);
  }
  async function remove(id:string) {if(!confirm("Excluir esta foto da galeria?"))return; const response=await fetch(`/api/photos?id=${encodeURIComponent(id)}`,{method:"DELETE"});if(response.ok)await refresh();else setMessage("Não foi possível excluir a foto.");}
  const completed=items.filter(item=>item.status==="publicada").length;
  const pending=items.filter(item=>item.status==="aguardando"||item.status==="erro").length;
  function resetBatch(){setItems([]);setBatchSettings(null);setMessage("");}
  return <main className="admin"><header><a className="footerBrand" href="/">DRONE<span>CAM</span>PRO</a><div className="adminHeaderActions"><ThemeToggle/><a href="/">Voltar ao site</a></div></header><div className="adminWrap"><div className="label">ÁREA DO FOTÓGRAFO</div><h1>Seu painel.</h1><p>Publique suas fotos por data e acompanhe cada envio.</p>{logged && <button type="button" className="adminHelpButton" onClick={()=>showHelp(0)}>ⓘ &nbsp; Como usar o painel</button>}{!logged ? <form className="adminCard loginCard" onSubmit={login}><h2>Entrar no painel</h2><label>E-mail<input type="email" name="email" autoComplete="username" required/></label><label>Senha<input type="password" name="password" autoComplete="current-password" required/></label><button className="primary" disabled={busy}>Entrar</button></form> : <><section className="adminCard batchCard"><div className="batchHeading"><div><div className="label">NOVA GALERIA</div><h2>Publicar fotos</h2><p>Selecione várias fotos de um mesmo dia. A marca d’água será aplicada automaticamente.</p></div><span className="batchLocation">Farol Ponta Verde · Maceió / AL</span></div><div id="admin-dados" className={helpStep===0?"batchFields adminHighlight":"batchFields"}><label>Data das fotos<input type="date" value={date} onChange={e=>setDate(e.target.value)} disabled={busy||!!batchSettings} required/></label><label>Preço por foto (R$)<input type="number" step="0.01" min="0.01" max="1000000" placeholder="Ex.: 20,00" value={price} onChange={e=>setPrice(e.target.value)} disabled={busy||!!batchSettings} required/></label></div><p>A data e o preço serão aplicados a todas as fotos deste lote. Cada foto usará o nome do arquivo.</p><div id="admin-arquivos" className={helpStep===1?"filePicker adminHighlight":"filePicker"}><strong>Escolha suas fotos</strong><p>Selecione várias de uma vez. JPG, PNG ou WebP, até 20 MB por foto.</p><button type="button" className="chooseFiles" onClick={()=>fileInput.current?.click()} disabled={busy||!!batchSettings}>Selecionar fotos</button><input ref={fileInput} className="visuallyHidden" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>addFiles(e.target.files)} disabled={busy||!!batchSettings}/></div>{items.length>0 && <><div className="batchProgress"><div><strong>{completed} de {items.length} publicadas</strong><span>{busy?"Enviando...":`${pending} pendente(s)`}</span></div><progress max={items.length} value={completed} aria-label="Progresso do envio"/></div><div className="uploadList">{items.map(item=><div className="uploadRow" key={item.id}><div><strong title={item.file.name}>{item.file.name}</strong><small>{(item.file.size/1_000_000).toFixed(1)} MB · {item.status === "erro" ? item.error : item.status === "enviando" ? "Preparando e enviando" : item.status}</small></div>{!busy && item.status==="erro" && <button type="button" onClick={()=>uploadBatch(item.id)}>Tentar novamente</button>}{!busy && !batchSettings && <button type="button" onClick={()=>setItems(current=>current.filter(v=>v.id!==item.id))} aria-label={`Remover ${item.file.name}`}>Remover</button>}</div>)}</div></>}<div id="admin-publicar" className={helpStep===2?"batchActions adminHighlight":"batchActions"}><button type="button" className="primary" disabled={busy||!pending} onClick={()=>uploadBatch()}>{busy?"Publicando fotos...":batchSettings?"Tentar pendentes novamente":`Publicar ${items.length || ""} foto${items.length===1?"":"s"}`}</button>{items.length>0 && !busy && <button type="button" className="textButton" onClick={resetBatch}>Começar outro lote</button>}</div><p className="batchHint">Mantenha esta página aberta durante o envio. Você pode tentar novamente as fotos que falharem.</p></section><section id="admin-publicadas" className={helpStep===3?"adminCard adminHighlight":"adminCard"}><div className="batchHeading"><h2>Fotos publicadas <small>({photos.length})</small></h2></div>{photos.length ? photos.map(photo=><div className="adminPhoto" key={photo.id}><img src={`/api/preview/${photo.id}`} alt=""/><div><strong>{photo.title}</strong><p>{photo.event} · {(photo.priceCents/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}</p></div><button onClick={()=>remove(photo.id)}>Excluir</button></div>) : <p>Nenhuma foto publicada ainda.</p>}<button onClick={async()=>{await fetch("/api/login",{method:"DELETE"});setLogged(false)}}>Sair do painel</button></section></>}{message && <p role="status" className="notice">{message}</p>}</div>{helpStep>=0 && <><div className="tourBackdrop" aria-hidden="true"/><div className="tour" role="dialog" aria-modal="true" aria-labelledby="adminTourTitle"><button className="close" onClick={()=>setHelpStep(-1)} aria-label="Fechar ajuda">✕</button><div className="label">GUIA DO FOTÓGRAFO · {helpStep+1} DE {adminSteps.length}</div><h3 id="adminTourTitle">{adminSteps[helpStep].title}</h3><p>{adminSteps[helpStep].text}</p><div className="tourActions"><button onClick={()=>setHelpStep(-1)}>Pular guia</button><button className="primary" onClick={()=>helpStep===adminSteps.length-1?setHelpStep(-1):showHelp(helpStep+1)}>{helpStep===adminSteps.length-1?"Entendi":"Próximo"}</button></div></div></>}</main>;
}





