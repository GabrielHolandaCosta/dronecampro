import { getStore } from "@netlify/blobs";
import { authorized, fail, sameOrigin } from "../_common";

export async function POST(request:Request) {
  if(!sameOrigin(request) || !(await authorized(request)))return fail("Acesso não autorizado",401);
  const form=await request.formData(), id=String(form.get("id")||""), kind=String(form.get("kind")||""), index=Number(form.get("index")), file=form.get("chunk");
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) || !["original","preview"].includes(kind) || !Number.isInteger(index) || index<0 || index>10 || !(file instanceof File) || file.size<1 || file.size>2_000_000)return fail("Parte do arquivo inválida.");
  const store=getStore({name:"dronecampro-uploads",consistency:"strong"});
  await store.set(`tmp/${id}/${kind}/${index}`,await file.arrayBuffer());
  return Response.json({ok:true});
}
