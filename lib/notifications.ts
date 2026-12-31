import type {Entry,Role} from "./model";
import type {GameState} from "./games";
export type NoticeCategory="proposal"|"letter"|"game"|"reward"|"celebration"|"message";
export type Notice={id:string;category:NoticeCategory;title:string;message:string;at:string;section:string;target:string;read:boolean};
export const noticeCategories:Record<NoticeCategory,string>={proposal:"Planes y citas",letter:"Cartas",game:"Juegos",reward:"Vales y pedidos",celebration:"Celebraciones",message:"Recuerdos y mensajes"};
// El modo demo reproduce la bandeja local. En producción las novedades se obtienen de la RPC privada.
export function demoNotices(entries:Entry[],gameState:GameState,role:Role,uid:string,now:number,readIds:string[]):Notice[]{
 const result:Notice[]=[],reads=new Set(readIds);
 const add=(id:string,category:NoticeCategory,title:string,message:string,at:string,section:string,target="")=>result.push({id,category,title,message,at,section,target,read:reads.has(id)});
 const statuses:Record<string,string>={pending:"Una nueva propuesta para ti",confirmed:"¡Una cita aceptada!",changes_requested:"Una idea para cambiar el plan",declined:"Respuesta a tu propuesta",completed:"Un recuerdo más juntos",cancelled:"Una cita cancelada"};
 for(const e of entries){if(!e.shared)continue;
  if(e.kind==="proposal"){if(e.status==="pending"?e.owner!==uid:e.updated_by?e.updated_by!==uid:e.owner===uid)add("proposal:"+e.id+":"+e.status+":"+(e.updated_at||e.created_at),"proposal",statuses[e.status]||"Nueva respuesta",e.title,e.updated_at||e.created_at,"proposal",e.id);continue;}
  if(e.reveal_at&&Date.parse(e.reveal_at)>now){if(role==="partner"&&e.kind==="letter")add("sealed:"+e.id+":"+e.reveal_at,"letter","Una carta espera su momento","Se abrirá el "+new Date(e.reveal_at).toLocaleString("es-BO",{timeZone:"America/La_Paz"})+" (Bolivia)",e.created_at,"letter");continue;}
  if(e.owner===uid)continue;
  const titles:Record<string,string>={letter:"Una carta para ti",experience:"Un nuevo plan juntos",gift:"Un detalle para ti",response:"Respondieron a tu cita",wish:"Un nuevo deseo",memory:"Un nuevo recuerdo",message:"Un mensaje para ti"};if(!titles[e.kind])continue;
  const newYear=e.kind==="letter"&&e.reveal_at&&/01-01T04:00:00/.test(e.reveal_at);
  const at=e.reveal_at&&Date.parse(e.reveal_at)>Date.parse(e.created_at)?e.reveal_at:e.created_at;
  add("entry:"+e.id+":"+at,newYear?"celebration":e.kind==="letter"?"letter":e.kind==="experience"?"proposal":"message",newYear?"¡Tu carta de Año Nuevo está lista!":titles[e.kind],e.title,at,e.kind==="response"?"experience":e.kind,e.id);
 }
 if(role==="partner"){
  const gTitles={riddle:"¡Un nuevo acertijo!",quiz:"Una trivia para ti",memory:"Adivina nuestro recuerdo",wheel:"Una ruleta de planes",box:"Una caja sorpresa"};
  for(const g of gameState.games)if(g.active&&(!g.available_at||Date.parse(g.available_at)<=now)){const at=g.available_at&&Date.parse(g.available_at)>Date.parse(g.created_at)?g.available_at:g.created_at;add("game:"+g.id+":"+at,"game",gTitles[g.kind],g.title,at,"games",g.id);}
  for(const w of gameState.rewards)if(w.active)add("reward:"+w.id,"reward","Un nuevo vale para ti",w.title,w.created_at,"rewards",w.id);
 }else for(const p of gameState.history)if(p.event_kind==="earned")add("earned:"+p.id,"game","¡Ella completó un reto!",p.title+" · +"+p.delta+" corazones",p.created_at,"games",p.ref_id);
 for(const d of gameState.redemptions)if(role==="admin"?d.status==="pending":d.status!=="pending")add("order:"+d.id+":"+d.status,"reward",({pending:"Un pedido para ti",approved:"¡Tu pedido fue aceptado!",delivered:"¡Un detalle entregado!",declined:"Tu pedido no está disponible"})[d.status],d.title+(d.status==="declined"&&d.cost?" · Corazones devueltos":""),d.updated_at||d.created_at,"requests",d.id);
 if(now>0){const local=new Date(now-4*3600000),y=local.getUTCFullYear(),m=local.getUTCMonth(),day=local.getUTCDate();if(m===0&&day<=7)add("newyear:"+y,"celebration","¡Feliz Año Nuevo, mi amor!","Un nuevo año para seguir creando recuerdos.",new Date(Date.UTC(y,0,1,4)).toISOString(),"home");
 if(day===Math.min(29,new Date(Date.UTC(y,m+1,0)).getUTCDate()))add("anniversary:"+y+"-"+(m+1),"celebration","¡Feliz aniversario!","Un mes más de nuestra historia.",new Date(Date.UTC(y,m,day,4)).toISOString(),"home");}
 return result.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).slice(0,200);
}
