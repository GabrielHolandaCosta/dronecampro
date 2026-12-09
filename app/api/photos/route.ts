import { env } from "cloudflare:workers";
import { authorized, fail, sameOrigin } from "../_common";

export async function GET() {
  if (!env.DB) return Response.json({ photos: [] });
  const result = await env.DB.prepare("SELECT id, title, event, event_date AS eventDate, location, description, price_cents AS priceCents, created_at AS createdAt FROM photos ORDER BY created_at DESC").all();
  return Response.json({photos: result.results}, {headers:{"Cache-Control":"no-store"}});
}
export async function POST(request: Request) {
  if (!sameOrigin(request) || !(await authorized(request))) return fail("Acesso não autorizado", 401);
  if (!env.DB || !env.BUCKET) return fail("Armazenamento ainda não configurado", 503);
  const form = await request.formData();
  const original = form.get("original"), preview = form.get("preview");
  const title = String(form.get("title") || "").trim(), event = String(form.get("event") || "").trim(), description = String(form.get("description") || "").trim();
  const eventDate = String(form.get("eventDate") || "").trim(), location = String(form.get("location") || "").trim();
  const price = Number(form.get("priceCents"));
  if (!(original instanceof File) || !(preview instanceof File) || !["image/jpeg","image/png","image/webp"].includes(original.type) || preview.type !== "image/jpeg" || original.size > 20_000_000 || preview.size > 4_000_000 || !title || !event || title.length > 120 || event.length > 120 || description.length > 1000 || location.length > 120 || (eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) || !Number.isSafeInteger(price) || price < 1 || price > 100000000) return fail("Confira os dados e use uma imagem de até 20 MB.");
  const requestedId = String(form.get("uploadId") || "");
  if (requestedId && !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestedId)) return fail("Identificador de envio inválido.");
  const id = requestedId || crypto.randomUUID(), originalKey = `original/${id}`, previewKey = `preview/${id}`;
  const existing = await env.DB.prepare("SELECT id FROM photos WHERE id = ?").bind(id).first();
  if (existing) return Response.json({ok:true});
  try {
    await env.BUCKET.put(originalKey, await original.arrayBuffer(), {httpMetadata:{contentType:original.type}});
    await env.BUCKET.put(previewKey, await preview.arrayBuffer(), {httpMetadata:{contentType:"image/jpeg"}});
    await env.DB.prepare("INSERT INTO photos (id,title,event,event_date,location,description,price_cents,original_key,preview_key,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)").bind(id,title,event,eventDate || null,location || null,description,price,originalKey,previewKey,Date.now()).run();
    return Response.json({ok:true});
  } catch {
    await Promise.allSettled([env.BUCKET.delete(originalKey), env.BUCKET.delete(previewKey)]);
    return fail("Não foi possível salvar a foto", 500);
  }
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request) || !(await authorized(request))) return fail("Acesso não autorizado", 401);
  if (!env.DB || !env.BUCKET) return fail("Armazenamento indisponível", 503);
  const id = new URL(request.url).searchParams.get("id");
  const photo = await env.DB.prepare("SELECT original_key, preview_key FROM photos WHERE id = ?").bind(id).first<{original_key:string;preview_key:string}>();
  if (!photo) return fail("Foto não encontrada", 404);
  await env.DB.prepare("DELETE FROM photos WHERE id = ?").bind(id).run();
  await Promise.all([env.BUCKET.delete(photo.original_key), env.BUCKET.delete(photo.preview_key)]);
  return Response.json({ok:true});
}
