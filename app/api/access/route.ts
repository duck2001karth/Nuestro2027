import { createClient, type Session } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { accessConfig, identities, decideAccess, AccessLimiter, rateKey, type AttemptKind, type Identity } from "@/lib/access-server";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const denial="La contraseña no es correcta o el acceso no está disponible. Vuelve a intentarlo.";
const limitMessage="Demasiados intentos. Espera unos minutos y vuelve a intentarlo.";
const limiter=new AccessLimiter();
function json(data:unknown,status=200,retryAfter?:number){
 const headers:Record<string,string>={"Cache-Control":"no-store, private","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"};
 if(retryAfter)headers["Retry-After"]=String(retryAfter);
 return NextResponse.json(data,{status,headers});
}
function newClient(url:string,key:string){return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});}
type Attempt={identity:Identity;client:ReturnType<typeof newClient>;kind:AttemptKind;session?:Session};
async function tryPassword(url:string,key:string,identity:Identity,password:string):Promise<Attempt>{
 const client=newClient(url,key);
 try{
  const {data,error}=await client.auth.signInWithPassword({email:identity.email,password});
  if(error){
   const status=error.status;
   const kind:AttemptKind=status===429?"limited":status===undefined||status<400||status>=500?"unavailable":"invalid";
   return {identity,client,kind};
  }
  if(!data.session||!data.user)return {identity,client,kind:"unavailable"};
  return {identity,client,kind:"valid",session:data.session};
 }catch{return {identity,client,kind:"unavailable"};}
}
async function revokeUnused(attempts:Attempt[],keep=-1){
 await Promise.allSettled(attempts.map((a,i)=>a.session&&i!==keep?a.client.auth.signOut({scope:"local"}):Promise.resolve()));
}
export async function POST(req:Request){
 const origin=req.headers.get("origin");
 if(req.headers.get("sec-fetch-site")==="cross-site" || (origin && origin!==new URL(req.url).origin))return json({error:"Solicitud no permitida."},403);
 if(!req.headers.get("content-type")?.includes("application/json"))return json({error:"Solicitud inválida."},415);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const config=accessConfig(process.env);
 if(!url||!key||!config)return json({error:"El acceso todavía no está configurado. Revisa los dos correos internos y la conexión a Supabase."},503);
 const allowed=limiter.take(rateKey(req.headers,process.env.VERCEL));
 if(!allowed.allowed)return json({error:limitMessage},429,allowed.retryAfter);
 let body:unknown;
 try{if(Number(req.headers.get("content-length"))>8192)return json({error:denial},400);const content=await req.text();if(content.length>8192)return json({error:denial},400);body=JSON.parse(content);}catch{return json({error:denial},400);}
 if(!body||typeof body!=="object")return json({error:denial},400);
 const {password}=body as Record<string,unknown>;
 if(typeof password!=="string"||!password.length||password.length>1024)return json({error:denial},400);
 let attempts:Attempt[]=[];
 try{
  // Dos clientes independientes; ambos se validan siempre. No se guarda la contraseña.
  attempts=await Promise.all(identities(config).map(identity=>tryPassword(url,key,identity,password)));
  const result=decideAccess(attempts.map(a=>a.kind));
  if(result.status!==200){
   await revokeUnused(attempts);
   if(result.status===429)return json({error:limitMessage},429,300);
   if(result.status===503)return json({error:"No se pudo conectar. Inténtalo nuevamente en unos minutos."},503);
   // Cero coincidencias o contraseña compartida: nunca autorizar una identidad ambigua.
   return json({error:denial},401);
  }
  const winner=attempts[result.index];
  const session=winner.session!;
  const {data:member,error:memberError}=await winner.client.from("members").select("role").eq("id",session.user.id).maybeSingle();
  if(memberError||member?.role!==winner.identity.role){await revokeUnused(attempts);return json({error:denial},401);}
  await revokeUnused(attempts,result.index);
  return json({access_token:session.access_token,refresh_token:session.refresh_token});
 }catch{await revokeUnused(attempts);return json({error:"No se pudo conectar. Inténtalo nuevamente en unos minutos."},503);}
}
