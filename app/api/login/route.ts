import { getDatabase } from "@netlify/database";
import { equal, fail, sameOrigin, signature } from "../_common";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Origem inválida", 403);
  const {ADMIN_EMAIL,ADMIN_PASSWORD,SESSION_SECRET}=process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !SESSION_SECRET) return fail("Acesso ainda não configurado",503);
  const ip=request.headers.get("x-nf-client-connection-ip") || "unknown";
  const key=await signature(ip), now=Date.now(), db=getDatabase();
  const rows=await db.sql<{count:number;reset_at:string}>`SELECT count, reset_at FROM login_attempts WHERE key = ${key}`;
  const previous=rows[0];
  if(previous && Number(previous.reset_at)>now && previous.count>=8)return fail("Muitas tentativas. Aguarde 15 minutos.",429);
  const data=await request.json().catch(()=>null) as {email?:string;password?:string}|null;
  if(!data || typeof data.email!=="string" || typeof data.password!=="string" || data.email.length>254 || data.password.length>256)return fail("Dados inválidos");
  const valid=await equal(data.email.trim().toLowerCase(),ADMIN_EMAIL.toLowerCase()) && await equal(data.password,ADMIN_PASSWORD);
  if(!valid){await db.sql`INSERT INTO login_attempts (key,count,reset_at) VALUES (${key},1,${now+900000}) ON CONFLICT (key) DO UPDATE SET count = CASE WHEN login_attempts.reset_at <= ${now} THEN 1 ELSE login_attempts.count+1 END, reset_at = CASE WHEN login_attempts.reset_at <= ${now} THEN ${now+900000} ELSE login_attempts.reset_at END`;return fail("E-mail ou senha incorretos",401);}
  await db.sql`DELETE FROM login_attempts WHERE key = ${key}`;
  const expiry=String(now+8*3600000);
  return Response.json({ok:true},{headers:{"Set-Cookie":`dcp_session=${expiry}.${await signature(expiry)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800`,"Cache-Control":"no-store"}});
}
export async function DELETE(request:Request){if(!sameOrigin(request))return fail("Origem inválida",403);return Response.json({ok:true},{headers:{"Set-Cookie":"dcp_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"}});}
