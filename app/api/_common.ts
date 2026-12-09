import { env } from "cloudflare:workers";

const enc = new TextEncoder();
function hex(bytes: ArrayBuffer) { return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join(""); }
export async function signature(value: string) {
  if (!env.SESSION_SECRET) throw new Error("SESSION_SECRET ausente");
  const key = await crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(value)));
}
export async function equal(a: string, b: string) {
  const aa = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(a)));
  const bb = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(b)));
  let difference = 0; for (let i = 0; i < aa.length; i++) difference |= aa[i] ^ bb[i];
  return difference === 0;
}
export async function authorized(request: Request) {
  try {
    const cookie = request.headers.get("cookie")?.split("; ").find(v => v.startsWith("dcp_session="))?.slice(12);
    if (!cookie) return false;
    const [expiry, signed] = cookie.split(".");
    return Number(expiry) > Date.now() && Number(expiry) < Date.now() + 9 * 3600000 && await equal(signed || "", await signature(expiry));
  } catch { return false; }
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !!origin && origin === new URL(request.url).origin;
}
export function fail(message: string, status = 400) { return Response.json({ error: message }, { status }); }
