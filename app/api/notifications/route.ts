import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
async function client(req:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
 if(!url||!key||!token)return null;
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:"Bearer "+token}}});
 const {data,error}=await db.auth.getUser(token);if(error||!data.user)return null;return db;
}
function failure(error:{code:string;message:string}){return json({error:error.code==="PGRST202"?"Ejecuta upgrade-v2.2.sql en Supabase para activar las notificaciones.":"No pudimos actualizar las novedades."},400);}
export async function GET(req:Request){const db=await client(req);if(!db)return json({error:"Acceso privado no autorizado."},401);const {data,error}=await db.rpc("our_notifications");return error?failure(error):json(data);}
export async function POST(req:Request){const db=await client(req);if(!db)return json({error:"Acceso privado no autorizado."},401);let ids:unknown;try{const raw=await req.text();if(raw.length>45000)return json({error:"Demasiadas novedades."},400);ids=JSON.parse(raw).ids;}catch{return json({error:"Datos inválidos."},400);}if(!Array.isArray(ids)||ids.length>200||ids.some(x=>typeof x!=="string"||x.length>200||!x.length))return json({error:"Novedades inválidas."},400);const {data,error}=await db.rpc("our_read_notifications",{p_ids:ids});return error?failure(error):json(data);}
