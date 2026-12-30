import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { accessConfig, resolveIdentity } from "@/lib/access-server";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const denial="No pudimos abrir nuestro espacio con esa contraseña. Comprueba la contraseña y tu enlace personal.";
function json(data:unknown,status=200){
 return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store, private","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}});
}
export async function POST(req:Request){
 // No cookies ni credenciales implícitas: solo solicitudes JSON del mismo sitio.
 const origin=req.headers.get("origin");
 if(req.headers.get("sec-fetch-site")==="cross-site" || (origin && origin!==new URL(req.url).origin))return json({error:"Solicitud no permitida."},403);
 if(!req.headers.get("content-type")?.includes("application/json"))return json({error:"Solicitud inválida."},415);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const config=accessConfig(process.env);
 if(!url||!key||!config)return json({error:"El acceso personal todavía no está configurado. Pídele al administrador que revise las variables de entorno."},503);
 let body:unknown;
 try {body=await req.json();}catch{return json({error:denial},400);}
 if(!body||typeof body!=="object")return json({error:denial},400);
 const {code,password}=body as Record<string,unknown>;
 if(typeof code!=="string"||typeof password!=="string"||!password.length||password.length>1024||code.length>128)return json({error:denial},400);
 const identity=resolveIdentity(code,config);
 if(!identity)return json({error:denial},401);
 try{
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const {data,error}=await client.auth.signInWithPassword({email:identity.email,password});
  if(error||!data.session||!data.user){
   if(error?.status===429)return json({error:"Demasiados intentos. Espera unos minutos y vuelve a intentarlo."},429);
   return json({error:denial},401);
  }
  const {data:member,error:memberError}=await client.from("members").select("role").eq("id",data.user.id).maybeSingle();
  if(memberError||member?.role!==identity.role){await client.auth.signOut({scope:"local"});return json({error:denial},401);}
  // Entrega al SDK los tokens, no publica el correo ni códigos configurados.
  return json({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
 }catch{return json({error:"No se pudo conectar. Inténtalo de nuevo en unos minutos."},503);}
}
