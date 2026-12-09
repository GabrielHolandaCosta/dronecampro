import { getDatabase } from "@netlify/database";
import { getStore } from "@netlify/blobs";
import { authorized, fail, sameOrigin } from "../_common";

const validId=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
export async function GET(){const db=getDatabase();const photos=await db.sql`SELECT id,title,event,event_date AS "eventDate",location,description,price_cents AS "priceCents",created_at AS "createdAt" FROM photos ORDER BY created_at DESC`;return Response.json({photos},{headers:{"Cache-Control":"no-store"}});}
export async function POST(request:Request){
  if(!sameOrigin(request)||!(await authorized(request)))return fail("Acesso não autorizado",401);
  const data=await request.json().catch(()=>null) as {id?:string;title?:string;eventDate?:string;priceCents?:number;originalType?:string;originalSize?:number;originalParts?:number;previewSize?:number;previewParts?:number}|null;
  if(!data || !validId(data.id||"") || !data.title || data.title.length>120 || !/^\d{4}-\d{2}-\d{2}$/.test(data.eventDate||"") || !Number.isSafeInteger(data.priceCents) || data.priceCents!<1 || data.priceCents!>100000000 || !["image/jpeg","image/png","image/webp"].includes(data.originalType||"") || !Number.isSafeInteger(data.originalSize) || data.originalSize!<1 || data.originalSize!>20000000 || !Number.isSafeInteger(data.previewSize) || data.previewSize!<1 || data.previewSize!>4000000 || data.originalParts!==Math.ceil(data.originalSize!/2000000) || data.previewParts!==Math.ceil(data.previewSize!/2000000))return fail("Dados da foto inválidos.");
  const id=data.id!,db=getDatabase(),store=getStore({name:"dronecampro-uploads",consistency:"strong"});
  const cleanup=()=>Promise.allSettled([...Array.from({length:data.originalParts!},(_,i)=>store.delete(`tmp/${id}/original/${i}`)),...Array.from({length:data.previewParts!},(_,i)=>store.delete(`tmp/${id}/preview/${i}`))]);
  const existing=await db.sql`SELECT id FROM photos WHERE id=${id}`;if(existing.length){await cleanup();return Response.json({ok:true});}
  async function assemble(kind:string,count:number,size:number){const parts=await Promise.all(Array.from({length:count},(_,i)=>store.get(`tmp/${id}/${kind}/${i}`,{type:"arrayBuffer"})));if(parts.some(part=>!part))throw new Error("Envio incompleto; tente novamente.");const buffer=Buffer.concat(parts.map(part=>Buffer.from(part!)));if(buffer.length!==size)throw new Error("Tamanho inválido; tente novamente.");return buffer;}
  try{const original=await assemble("original",data.originalParts!,data.originalSize!),preview=await assemble("preview",data.previewParts!,data.previewSize!);if(preview[0]!==255 || preview[1]!==216)throw new Error("Prévia inválida.");const originalKey=`original/${id}`,previewKey=`preview/${id}`;
    await store.set(originalKey,new Blob([Uint8Array.from(original)]),{metadata:{contentType:data.originalType!}});await store.set(previewKey,new Blob([Uint8Array.from(preview)]),{metadata:{contentType:"image/jpeg"}});
    await db.sql`INSERT INTO photos (id,title,event,event_date,location,description,price_cents,original_key,preview_key,created_at) VALUES (${id},${data.title},${"Farol Ponta Verde"},${data.eventDate},${"Maceió / AL"},${""},${data.priceCents},${originalKey},${previewKey},${Date.now()}) ON CONFLICT (id) DO NOTHING`;
    await cleanup();return Response.json({ok:true});
  }catch(error){return fail(error instanceof Error?error.message:"Não foi possível salvar a foto",500);}
}
export async function DELETE(request:Request){if(!sameOrigin(request)||!(await authorized(request)))return fail("Acesso não autorizado",401);const id=new URL(request.url).searchParams.get("id")||"";if(!validId(id))return fail("Foto não encontrada",404);const db=getDatabase(),store=getStore({name:"dronecampro-uploads",consistency:"strong"});const rows=await db.sql<{original_key:string;preview_key:string}>`DELETE FROM photos WHERE id=${id} RETURNING original_key,preview_key`;if(!rows.length)return fail("Foto não encontrada",404);await Promise.all([store.delete(rows[0].original_key),store.delete(rows[0].preview_key)]);return Response.json({ok:true});}

