"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, CircleHelp, CircleUserRound, MessageCircle, Search, ShoppingBag, Trash2, X } from "lucide-react";
import ThemeToggle from "../components/theme-toggle";
import "./site.css";

const whatsappLink = (message: string) => `https://wa.me/558291814224?text=${encodeURIComponent(message)}`;
const whatsappSite = whatsappLink("Olá! Estava navegando no site da DroneCamPro e gostaria de tirar uma dúvida sobre como usar o site.");
const whatsappFotos = whatsappLink("Olá! Estou procurando minhas fotos no site da DroneCamPro e gostaria de ajuda para encontrá-las.");
const whatsappGeral = whatsappLink("Olá! Vim pelo site da DroneCamPro e gostaria de conversar com vocês. Podem me ajudar?");
type Photo = {id:string;title:string;event:string;eventDate?:string|null;location?:string|null;description:string;priceCents:number;};
const imageUrl = (photo:Photo) => `/api/preview/${photo.id}`;
const eventKey = (photo:Photo) => photo.eventDate || "sem-data";
const displayDate = (date?:string|null) => date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"}).replace(/\./g,"") : "Data não informada";
const money = (cents:number) => (cents/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const steps = [
  { title: "Encontre seu momento", text: "Pesquise o local onde você foi fotografado.", target: "busca" },
  { title: "Explore as galerias", text: "Abra o local, escolha a data e adicione suas fotos favoritas ao carrinho.", target: "galerias" },
  { title: "Precisa de ajuda?", text: "Converse diretamente com a DroneCamPro pelo WhatsApp para tirar dúvidas sobre as fotos.", target: "contato" },
];

export default function Home() {
  const [entered, setEntered] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [step, setStep] = useState(-1);
  const [query, setQuery] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [activeEvent, setActiveEvent] = useState<string|null>(null);
  const [activePlace, setActivePlace] = useState(false);
  const [dateFilter, setDateFilter] = useState("");
  const [cart, setCart] = useState<Photo[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeKey, setNoticeKey] = useState(0);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { fetch("/api/photos").then(async r=>await r.json() as {photos?:Photo[]}).then(data=>setPhotos(data.photos || [])).catch(()=>{}); }, []);
  useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);
  useEffect(() => () => { if (transitionTimer.current) clearTimeout(transitionTimer.current); }, []);
  useEffect(() => { if (!cartOpen) return; const onKey = (event:KeyboardEvent) => { if (event.key === "Escape") setCartOpen(false); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [cartOpen]);
  const allPhotos = photos;
  const eventGroups = Array.from(allPhotos.reduce((groups, photo) => { const key=eventKey(photo); const group=groups.get(key) || []; group.push(photo); groups.set(key,group); return groups; }, new Map<string, Photo[]>()).entries()).sort(([a],[b]) => a === "sem-data" ? 1 : b === "sem-data" ? -1 : b.localeCompare(a));
  const normalized = (value:string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
  const placeSearch = normalized("Farol Ponta Verde Maceió Alagoas AL");
  const placeMatches = normalized(query.trim()).split(/[\s,/-]+/).filter(Boolean).every(term => placeSearch.includes(term));
  const filteredEvents = eventGroups.filter(([key]) => !dateFilter || key === dateFilter);
  const eventPhotos = eventGroups.find(([key]) => key === activeEvent)?.[1] || [];
  const subtotal = cart.reduce((sum, photo) => sum + photo.priceCents, 0);
  const percent = cart.length >= 5 ? 20 : cart.length >= 3 ? 10 : 0;
  const discount = Math.round(subtotal * percent / 100);

  function togglePhoto(photo:Photo) { const selected = cart.some(item => item.id === photo.id); setCart(current => selected ? current.filter(item => item.id !== photo.id) : [...current, photo]); if (!selected) { setNotice(`${photo.title} adicionada ao carrinho`); setNoticeKey(key => key + 1); if (noticeTimer.current) clearTimeout(noticeTimer.current); noticeTimer.current = setTimeout(() => setNotice(""), 4000); } }
  function openCart() { setNotice(""); setCartOpen(true); }
  function changeScreen(next:boolean) { if (transitionTimer.current) return; const finish=()=>{setEntered(next);setLeaving(false);setStep(-1);setCartOpen(false);window.scrollTo(0,0);transitionTimer.current=null;}; if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){finish();return;} setLeaving(true);transitionTimer.current=setTimeout(finish,260); }
  const orderMessage = `Olá! Gostaria de comprar estas fotos:\n${cart.map(photo=>`• ${photo.title} (${photo.event}) — ${money(photo.priceCents)}`).join("\n")}\nSubtotal: ${money(subtotal)}\nDesconto: ${percent}% (${money(discount)})\nTotal: ${money(subtotal-discount)}.\nComo faço para pagar?`;
  function showStep(index: number) { setStep(index); if (index === 0 && activePlace) { setActivePlace(false); setActiveEvent(null); requestAnimationFrame(() => document.getElementById("busca")?.scrollIntoView({behavior:"smooth",block:"center"})); } else document.getElementById(steps[index].target)?.scrollIntoView({ behavior: "smooth", block: "center" }); }
  if (!entered) return <main className={`welcome ${leaving ? "pageLeaving" : "pageEntering"}`}><header className="welcomeHeader"><div className="brand"><span className="brandIcon"><Camera size={21}/></span><span>DRONE<span>CAM</span>PRO<small>FOTOGRAFIA EM MOVIMENTO</small></span></div><div className="welcomeHeaderActions"><ThemeToggle/><a href="/admin"><CircleUserRound size={18} aria-hidden="true"/>Área do fotógrafo</a></div></header><div className="welcomeBody"><div className="welcomeCopy"><div className="welcomeEyebrow">FOTOGRAFIA EM MACEIÓ · AL</div><h1>Seu momento merece <em className="focusWord">ser lembrado.</em></h1><p>Passou pelo Farol Ponta Verde? Encontre as fotos feitas no dia da sua visita e escolha seus melhores cliques.</p><div className="welcomeSteps"><div><span>01</span><p>Encontre<br/><strong>o local</strong></p></div><div><span>02</span><p>Escolha<br/><strong>a data</strong></p></div><div><span>03</span><p>Selecione<br/><strong>suas fotos</strong></p></div></div><button className="primary welcomeEnter" onClick={()=>changeScreen(true)} disabled={leaving}>Encontrar minhas fotos</button><span className="welcomeHint">Encontre suas fotos pelo local e pela data</span><a className="welcomeHelp" href={whatsappGeral} target="_blank" rel="noreferrer"><MessageCircle size={18}/> Precisa de ajuda? Fale conosco</a></div></div><div className="welcomeBottom"><span>FOTOGRAFIA QUE GUARDA HISTÓRIAS</span><span>DRONECAMPRO</span></div></main>;
  return <main className={`siteScreen ${leaving ? "pageLeaving" : "pageEntering"}`}> 
    <header className="header"><a className="brand" href="#inicio" aria-label="DroneCamPro início"><span className="brandIcon"><Camera size={21}/></span><span>DRONE<span>CAM</span>PRO<small>FOTOGRAFIA EM MOVIMENTO</small></span></a><nav><button className="backWelcome" onClick={()=>changeScreen(false)} disabled={leaving} aria-label="Voltar à tela inicial"><ArrowLeft size={17} aria-hidden="true"/><span>Início</span></button><a href="#galerias">Galerias</a><a href="#sobre">Sobre</a><button onClick={() => showStep(0)}><CircleHelp size={17}/> Como funciona</button></nav><div className="headerActions"><ThemeToggle/><a className="headerContact" href={whatsappSite} target="_blank" rel="noreferrer"><MessageCircle size={17}/> Fale conosco</a><button className="cartButton" onClick={openCart} aria-label={`Abrir carrinho com ${cart.length} fotos`}><ShoppingBag size={20}/><span>{cart.length}</span></button></div></header>
    <section className="hero" id="inicio"><div className="heroImage"/><div className="heroShade"/><div className="heroContent"><div className="eyebrow"><span/> SUAS FOTOS ESTÃO AQUI</div><h1>Encontre seus <em>momentos.</em></h1><p>Pesquise o local onde você foi fotografado para encontrar suas fotos.</p><form className="heroSearch" onSubmit={e=>{e.preventDefault();setActivePlace(false);setActiveEvent(null);document.getElementById("galerias")?.scrollIntoView({behavior:"smooth",block:"start"});}}><Search size={21} aria-hidden="true"/><label className="visuallyHidden" htmlFor="heroLocal">Buscar local das fotos</label><input id="heroLocal" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ex.: Farol Ponta Verde"/><button className="primary" type="submit">Buscar fotos</button></form><button className="heroGuide" onClick={() => showStep(0)}><CircleHelp size={18}/> Precisa de ajuda? Veja como funciona</button><div className="heroFooter"><span>FOTOGRAFIA EM MACEIÓ · AL</span><span>DRONECAMPRO / BRASIL</span></div></div></section>
    <section className="gallery section" id="galerias"><div className="sectionHead"><div><div className="label">ENCONTRE SUA HISTÓRIA</div><h2>{activeEvent ? `Fotos de ${displayDate(eventPhotos[0]?.eventDate)}` : activePlace ? "Farol Ponta Verde" : "Encontre seu local."}</h2><p>{activeEvent ? "Encontre seus melhores cliques e adicione ao carrinho." : activePlace ? "Escolha o dia em que você passou pelo farol." : "Pesquise o local onde você foi fotografado."}</p></div>{!activePlace && <div id="busca" className={step === 0 ? "spotlight search" : "search"}><Search size={19}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar local" aria-label="Buscar local"/></div>}</div>
      <div className="discountBanner"><div><strong>Mais fotos, mais desconto</strong><span>O desconto é aplicado automaticamente no carrinho.</span></div><div className="discountTiers"><span><b>3 fotos</b> · 10% OFF</span><span><b>5 ou mais</b> · 20% OFF</span></div></div>
      <div key={activePlace ? (activeEvent || "dates") : "places"} className="galleryTransition">{!activePlace ? (placeMatches ? <div className={step === 1 ? "eventGrid spotlight" : "eventGrid"}><button className="eventCard" onClick={()=>{setActivePlace(true);setActiveEvent(null)}}><div className="eventCover"><img src="/capa-farol-ponta-verde.webp" alt=""/><span className="eventCount"><Camera size={15}/> {eventGroups.length} {eventGroups.length === 1 ? "data" : "datas"}</span></div><div className="eventInfo"><h3>Farol Ponta Verde</h3><div className="eventMeta"><span>Local</span><strong>Maceió / AL</strong></div><span className="eventAction">Ver datas</span></div></button></div> : <div className="empty"><div className="emptyIcon"><Search size={27}/></div><h3>Nenhum local encontrado</h3><p>Tente buscar por Farol Ponta Verde ou Maceió.</p><a href={whatsappFotos} target="_blank" rel="noreferrer">Falar com a DroneCamPro</a></div>) : activeEvent ? <><button className="backEvents" onClick={()=>setActiveEvent(null)}>‹ &nbsp; Voltar para as datas</button><div className="eventDetails"><span>Farol Ponta Verde · Maceió / AL</span><span>{eventPhotos.length} {eventPhotos.length === 1 ? "foto" : "fotos"}</span></div><div className={step === 1 ? "photoGrid spotlight" : "photoGrid"}>{eventPhotos.map(photo => {const selected=cart.some(item=>item.id===photo.id);return <article className="photoCard" key={photo.id}><div className="photoImage"><img loading="lazy" src={imageUrl(photo)} alt={photo.title}/></div><div className="photoInfo"><span>Farol Ponta Verde</span><h3>{photo.title}</h3><strong>{money(photo.priceCents)}</strong><button className={selected?"selectedPhoto":"primary"} onClick={()=>togglePhoto(photo)} aria-pressed={selected}>{selected?"Adicionada ao carrinho":"Adicionar ao carrinho"}</button></div></article>})}</div></> : <><button className="backEvents" onClick={()=>{setActivePlace(false);setDateFilter("")}}>‹ &nbsp; Voltar para locais</button><div className="dateFilter"><label htmlFor="dateFilter">Filtrar por data</label><input id="dateFilter" type="date" value={dateFilter} onChange={e=>setDateFilter(e.target.value)}/>{dateFilter && <button onClick={()=>setDateFilter("")}>Limpar filtro</button>}</div>{filteredEvents.length ? <div className={step === 1 ? "eventGrid spotlight" : "eventGrid"}>{filteredEvents.map(([key, group]) => <button className="eventCard" key={key} onClick={()=>{setActiveEvent(key);document.getElementById("galerias")?.scrollIntoView({behavior:"smooth",block:"start"})}}><div className="eventCover"><img loading="lazy" src="/capa-datas-farol.webp" alt=""/><span className="eventCount"><Camera size={15}/> {group.length} {group.length === 1 ? "foto" : "fotos"}</span></div><div className="eventInfo"><h3>Farol Ponta Verde</h3><div className="eventMeta"><span>{displayDate(group[0].eventDate)}</span><strong>Maceió / AL</strong></div><span className="eventAction">Ver fotos deste dia</span></div></button>)}</div> : <div className="empty"><h3>{dateFilter ? "Nenhuma foto nesta data" : "Nenhuma foto publicada ainda"}</h3><p>{dateFilter ? "Tente outra data ou limpe o filtro para ver todas as galerias." : "As fotos aparecerão aqui quando forem publicadas."}</p>{dateFilter && <button className="primary" onClick={()=>setDateFilter("")}>Ver todas as datas</button>}</div>}</>}</div></section>
    <section id="sobre" className="about section"><div><div className="label">POR TRÁS DAS LENTES</div><h2>Histórias que merecem<br/><em>ser vistas de novo.</em></h2></div><div><p>Somos apaixonados por registrar a energia dos eventos e os detalhes que fazem cada momento ser único.</p><a href="https://www.instagram.com/dronecampro/" target="_blank" rel="noreferrer"><Camera size={19}/> Acompanhe no Instagram</a></div></section>
    <section className="contactSection section" id="contato"><div className={step === 2 ? "contactCard spotlight" : "contactCard"}><div><div className="label">ESTAMOS AQUI PARA AJUDAR</div><h2>Ficou com alguma dúvida?</h2><p>Fale com a DroneCamPro pelo WhatsApp para encontrar suas fotos ou saber como comprar.</p></div><a className="primary" href={whatsappFotos} target="_blank" rel="noreferrer"><MessageCircle size={19}/> Falar pelo WhatsApp</a></div></section>
    <footer><a className="footerBrand" href="#inicio">DRONE<span>CAM</span>PRO</a><p>Seus melhores momentos, em foco.</p><a className="footerPhotographer" href="/admin"><CircleUserRound size={18} aria-hidden="true"/>Área do fotógrafo</a><p>© {new Date().getFullYear()} DroneCamPro</p></footer>
    {cart.length > 0 && !cartOpen && <div className="cartShortcut"><div className="cartNotice" aria-live="polite">{notice && <span key={noticeKey}>{notice}</span>}</div><button className="cartShortcutButton" onClick={openCart}><ShoppingBag size={20}/><span>Ver carrinho <b>({cart.length})</b></span><strong>{money(subtotal-discount)}</strong></button></div>}
    <a className="float" href={whatsappGeral} target="_blank" rel="noreferrer" aria-label="Falar pelo WhatsApp"><MessageCircle size={24}/></a>
    <div className={`cartOverlay ${cartOpen ? "isOpen" : ""}`} aria-hidden={!cartOpen} inert={!cartOpen} onClick={()=>setCartOpen(false)}><aside className="cartPanel" role="dialog" aria-modal="true" aria-labelledby="cartTitle" onClick={e=>e.stopPropagation()}><div className="cartHeader"><div><div className="label">SEUS MOMENTOS</div><h2 id="cartTitle">Seu carrinho <small>({cart.length})</small></h2></div><button onClick={()=>setCartOpen(false)} aria-label="Fechar carrinho"><X size={22}/></button></div>{cart.length === 0 ? <div className="cartEmpty"><ShoppingBag size={34}/><h3>Seu carrinho está vazio</h3><p>Escolha suas fotos favoritas para vê-las aqui.</p><button className="primary" onClick={()=>setCartOpen(false)}>Explorar fotos</button></div> : <><div className="cartPromo">{cart.length < 3 ? `Adicione mais ${3-cart.length} ${3-cart.length === 1 ? "foto" : "fotos"} para ganhar 10% de desconto.` : cart.length < 5 ? `Você ganhou 10%! Adicione mais ${5-cart.length} ${5-cart.length === 1 ? "foto" : "fotos"} para ganhar 20%.` : "Você ganhou 20% de desconto!"}</div><div className="cartItems">{cart.map(photo=><div className="cartItem" key={photo.id}><img src={imageUrl(photo)} alt=""/><div><strong>{photo.title}</strong><span>{photo.event}</span><b>{money(photo.priceCents)}</b></div><button onClick={()=>togglePhoto(photo)} aria-label={`Remover ${photo.title}`}><Trash2 size={18}/></button></div>)}</div><div className="cartSummary"><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div className="savings"><span>Desconto ({percent}%)</span><strong>− {money(discount)}</strong></div><div className="cartTotal"><span>Total</span><strong>{money(subtotal-discount)}</strong></div><p>Pagamento online ainda não disponível. Combine a compra pelo WhatsApp.</p><a className="primary checkout" href={whatsappLink(orderMessage)} target="_blank" rel="noreferrer">Consultar compra no WhatsApp</a></div></>}</aside></div>
    {step >= 0 && <><div className="tourBackdrop" aria-hidden="true"/><div className="tour" role="dialog" aria-modal="true" aria-labelledby="tourTitle"><button className="close" onClick={() => setStep(-1)} aria-label="Fechar ajuda"><X size={19}/></button><div className="label">GUIA RÁPIDO · {step + 1} DE {steps.length}</div><h3 id="tourTitle">{steps[step].title}</h3><p>{steps[step].text}</p><div className="tourActions"><button onClick={() => setStep(-1)}>Pular guia</button><button className="primary" onClick={() => step === steps.length - 1 ? setStep(-1) : showStep(step + 1)}>{step === steps.length - 1 ? "Entendi" : "Próximo"}</button></div></div></>}
  </main>
}


















