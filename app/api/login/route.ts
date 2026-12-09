import { env } from "cloudflare:workers";
import { equal, fail, sameOrigin, signature } from "../_common";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Origem inválida", 403);
  if (!env.DB || !env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || !env.SESSION_SECRET) return fail("Acesso ainda não configurado", 503);
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const key = await signature(ip);
  const now = Date.now();
  const previous = await env.DB.prepare("SELECT count, reset_at FROM login_attempts WHERE key = ?").bind(key).first<{ count: number; reset_at: number }>();
  if (previous && previous.reset_at > now && previous.count >= 8) return fail("Muitas tentativas. Aguarde 15 minutos.", 429);
  const data = await request.json().catch(() => null) as {email?: string; password?: string} | null;
  if (!data || typeof data.email !== "string" || typeof data.password !== "string" || data.email.length > 254 || data.password.length > 256) return fail("Dados inválidos");
  const valid = (await equal(data.email.trim().toLowerCase(), env.ADMIN_EMAIL.toLowerCase())) && (await equal(data.password, env.ADMIN_PASSWORD));
  if (!valid) {
    await env.DB.prepare("INSERT INTO login_attempts (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = CASE WHEN reset_at <= ? THEN 1 ELSE count + 1 END, reset_at = CASE WHEN reset_at <= ? THEN ? ELSE reset_at END").bind(key, now + 900000, now, now, now + 900000).run();
    return fail("E-mail ou senha incorretos", 401);
  }
  await env.DB.prepare("DELETE FROM login_attempts WHERE key = ?").bind(key).run();
  const expiry = String(now + 8 * 3600000);
  return Response.json({ ok: true }, { headers: { "Set-Cookie": `dcp_session=${expiry}.${await signature(expiry)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800`, "Cache-Control": "no-store" } });
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return fail("Origem inválida", 403);
  return Response.json({ok:true}, {headers:{"Set-Cookie":"dcp_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"}});
}
