import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { kinds, payload, validMapsUrl, validPhotoFields, canEdit, canWrite, normalizePartnerProposal, proposalReviewStatuses, type Entry, type Role } from "@/lib/model";
export const dynamic = "force-dynamic";
function json(data: unknown, status=200) { return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}}); }
async function auth(req: Request) {
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
 if(!url||!key||!token) return null;
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:"Bearer "+token}}});
 const {data:{user},error}=await db.auth.getUser(token);
 if(error||!user)return null;
 const {data:member}=await db.from("members").select("role").eq("id",user.id).maybeSingle();
 return member ? {db,user,role:member.role as Role} : null;
}
export async function GET(req: Request){
 const ctx=await auth(req); if(!ctx)return json({error:"Acceso privado no autorizado."},401);
 // Obtener primero los sobres evita un hueco si una carta se desbloquea entre consultas.
 const schedule=await ctx.db.rpc("our_letter_schedule");
 const {data,error}=await ctx.db.from("entries").select("*").order("created_at",{ascending:false});
 return error?json({error:"No se pudieron cargar los datos."},400):json({entries:data,role:ctx.role,user:ctx.user.id,letterSchedule:schedule.error?[]:schedule.data,letterScheduleAvailable:!schedule.error,serverNow:Date.now()});
}
export async function POST(req: Request){
 const ctx=await auth(req); if(!ctx)return json({error:"Acceso privado no autorizado."},401);
 let item:Entry;
 try {item=await req.json();}catch{return json({error:"Datos inválidos."},400);}
 if(!item||typeof item.title!=="string"||!item.title.trim()||item.title.length>120||!kinds.includes(item.kind)||typeof item.body!=="string"||item.body.length>5000||typeof item.id!=="string"||!["full","date","clue"].includes(item.mode))return json({error:"Revisa los campos."},400);
 if((item.address!==undefined&&(typeof item.address!=="string"||item.address.length>500))||(item.map_url!==undefined&&(typeof item.map_url!=="string"||!validMapsUrl(item.map_url)))||!validPhotoFields(item))return json({error:"Revisa la dirección, el enlace de Google Maps y las fotografías (máximo cinco)."},400);
 if(item.kind==="letter"&&!item.body.trim())return json({error:"Escribe el contenido de la carta."},400);
 if(!canWrite(item.kind,ctx.role))return json({error:"No tienes permiso para crear este registro."},403);
 if(item.kind==="proposal" && (!item.event_date || !item.place?.trim() || (item.review_note||"").length>2000))return json({error:"Completa la fecha y el lugar de la propuesta."},400);
 const {data:existing,error:lookupError}=await ctx.db.from("entries").select("*").eq("id",item.id).maybeSingle();
 if(lookupError)return json({error:"No se pudo verificar el registro."},400);
 if(existing&&existing.kind!==item.kind)return json({error:"No tienes permiso para cambiar el tipo."},403);
 let reviewOnly=false;
 if(item.kind==="proposal"){
  if(existing?.updated_at&&item.updated_at&&existing.updated_at!==item.updated_at)return json({error:"La propuesta cambió. Actualiza y vuelve a abrirla."},409);
  if(!existing||canEdit(existing as Entry,ctx.role,ctx.user.id))item=normalizePartnerProposal(item);
  else if(proposalReviewStatuses(existing as Entry,ctx.user.id).includes(item.status)){
   // La respuesta jamás altera la información original, aunque el cliente la envíe.
   reviewOnly=true;item={...existing,status:item.status,review_note:item.review_note||""} as Entry;
  }else return json({error:"No puedes responder ni editar esta propuesta en este estado."},403);
 }else if(existing&&!canEdit(existing as Entry,ctx.role,ctx.user.id))return json({error:"No tienes permiso para modificar este registro."},403);
 const values=reviewOnly?{status:item.status,review_note:item.review_note||""}:payload(item);
 // Los campos de propietario y creación siempre son controlados por la base de datos.

 const result= existing ? await (item.kind==="proposal"&&existing.updated_at?ctx.db.from("entries").update(values).eq("id",item.id).eq("updated_at",existing.updated_at):ctx.db.from("entries").update(values).eq("id",item.id)).select().single() : await ctx.db.from("entries").insert({...values,owner:ctx.user.id}).select().single();
 return result.error?json({error:result.error.code==="PGRST204"?"Falta actualizar la base de datos. Ejecuta upgrade-v1.4.sql en Supabase.":"No se pudo guardar. Verifica permisos y datos."},400):json(result.data);
}
export async function DELETE(req:Request){
 const ctx=await auth(req); if(!ctx)return json({error:"Acceso privado no autorizado."},401);
 const id=new URL(req.url).searchParams.get("id"); if(!id)return json({error:"ID requerido."},400);
 const {data,error}=await ctx.db.from("entries").delete().eq("id",id).select("id");
 return error||!data?.length?json({error:"No se pudo eliminar."},400):json({ok:true});
}
