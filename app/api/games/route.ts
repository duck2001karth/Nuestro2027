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
function failure(error:{code:string;message:string}){
 return json({error:error.code==="PGRST202"?"Ejecuta upgrade-v2.0.sql en Supabase para activar Juegos y vales.":error.code==="P0001"?error.message:"No se pudo completar la acción. Revisa los datos e inténtalo de nuevo."},400);
}
export async function GET(req:Request){
 const db=await client(req);if(!db)return json({error:"Acceso privado no autorizado."},401);
 const {data,error}=await db.rpc("our_game_state");return error?failure(error):json(data);
}
export async function POST(req:Request){
 const db=await client(req);if(!db)return json({error:"Acceso privado no autorizado."},401);
 let body;try{const raw=await req.text();if(raw.length>16000)return json({error:"El mensaje es demasiado largo."},400);body=JSON.parse(raw);}catch{return json({error:"Datos inválidos."},400);}
 if(!body||!["create_game","create_reward","toggle_game","toggle_reward","play","redeem","request","review"].includes(body.action)||!body.data||typeof body.data!=="object"||Array.isArray(body.data))return json({error:"Acción inválida."},400);
 const {data,error}=await db.rpc("our_game_action",{p_action:body.action,p_data:body.data});return error?failure(error):json(data);
}
