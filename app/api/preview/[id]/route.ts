import { env } from "cloudflare:workers";
export async function GET(_request: Request, {params}: {params: Promise<{id:string}>}) {
  const {id} = await params;
  if (!env.DB || !env.BUCKET || !/^[a-f0-9-]{36}$/.test(id)) return new Response(null,{status:404});
  const photo = await env.DB.prepare("SELECT preview_key FROM photos WHERE id = ?").bind(id).first<{preview_key:string}>();
  if (!photo) return new Response(null,{status:404});
  const image = await env.BUCKET.get(photo.preview_key);
  return image ? new Response(image.body,{headers:{"Content-Type":"image/jpeg","Cache-Control":"public, max-age=86400","X-Content-Type-Options":"nosniff"}}) : new Response(null,{status:404});
}
