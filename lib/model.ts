export type Kind = "experience"|"proposal"|"letter"|"wish"|"memory"|"gift"|"message"|"budget"|"history"|"response"|"settings";
export type Role = "admin"|"partner";
export type Entry = {
  id: string; kind: Kind; title: string; body: string; place: string; event_date: string|null;
  reveal_at: string|null; image: string; photos?: string[]; address?: string; map_url?: string; mode: "full"|"date"|"clue"; shared: boolean;
  amount: number; parent_id: string|null; status: string; review_note?: string; owner: string; created_at: string; updated_at?:string; updated_by?:string|null;
};
export const months = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
export const kinds: Kind[] = ["experience","proposal","letter","wish","memory","gift","message","budget","history","response","settings"];
export const labels: Record<Kind,string> = {
 experience:"Cita",proposal:"Propuesta",letter:"Carta",wish:"Deseo",memory:"Recuerdo",gift:"Regalo",message:"Mensaje",budget:"Preparativo",history:"Momento",response:"Respuesta",settings:"Perfil"
};
export const partnerKinds: Kind[] = ["proposal","wish","memory","message","response","history"];
export function canRead(entry: Entry, role: Role, now = Date.now()) {
  return role === "admin" || (entry.shared && (!entry.reveal_at || Date.parse(entry.reveal_at) <= now));
}
export function canWrite(kind: Kind, role: Role) { return role === "admin" || partnerKinds.includes(kind); }
export const proposalStatuses: Record<string,string> = { pending:"Pendiente de respuesta", confirmed:"Aceptada", changes_requested:"Cambios sugeridos", declined:"No aceptada", completed:"Realizada", cancelled:"Cancelada" };
export function canEdit(entry: Entry, role: Role, uid: string) {
  if(entry.kind==="proposal")return entry.owner===uid&&["pending","changes_requested","declined"].includes(entry.status);
  return role==="admin" || (entry.owner===uid && canWrite(entry.kind,role));
}
export function canReviewProposal(entry:Entry,uid:string){return entry.kind==="proposal"&&(entry.status==="confirmed"||(entry.owner!==uid&&entry.status==="pending"));}
export function proposalReviewStatuses(entry:Entry,uid:string){return canReviewProposal(entry,uid)?(entry.status==="confirmed"?["completed","cancelled"]:["confirmed","changes_requested","declined"]):[];}
export function isPlan(entry: Entry) { return entry.kind==="experience" || entry.kind==="proposal"; }
export function isConfirmedPlan(entry: Entry) { return entry.kind==="experience" ? !["completed","cancelled"].includes(entry.status) : entry.kind==="proposal" && entry.status==="confirmed"; }
export function monthInBolivia(date: string) {
  const d = new Date(date);
  const parts = new Intl.DateTimeFormat("en-US",{timeZone:"America/La_Paz",year:"numeric",month:"numeric"}).formatToParts(d);
  return { year: Number(parts.find(p=>p.type==="year")?.value), month: Number(parts.find(p=>p.type==="month")?.value)-1 };
}
export function dateLabel(date: string|null) {
  return date ? new Intl.DateTimeFormat("es-BO",{dateStyle:"long",timeStyle:"short",timeZone:"America/La_Paz"}).format(new Date(date)) : "Fecha por definir";
}
export function localInput(date: string|null) { return date ? new Date(Date.parse(date)-4*3600000).toISOString().slice(0,16) : ""; }
export function fromLocalInput(date: string) { return date ? new Date(date+"-04:00").toISOString() : null; }
export function blank(kind: Kind): Entry {
 return {id:crypto.randomUUID(),kind,title:"",body:"",place:"",event_date:null,reveal_at:null,image:"",photos:[],address:"",map_url:"",mode:"full",shared:kind!=="budget",amount:0,parent_id:null,status:kind==="proposal"?"pending":"",review_note:"",owner:"",created_at:new Date().toISOString()};
}
export function payload(entry: Entry) {
 const {id,kind,title,body,place,event_date,reveal_at,image,mode,shared,amount,parent_id,status,review_note} = entry;
 const data={id,kind,title,body,place,event_date,reveal_at,image,photos:entry.photos||[],address:(entry.address||"").trim(),map_url:(entry.map_url||"").trim(),mode,shared,amount,parent_id,status,review_note:review_note||""};
 if (data.kind==="experience" && data.mode!=="full") { data.place=""; data.image=""; data.photos=[]; data.address=""; data.map_url=""; if(data.mode==="date") data.body=""; }
 if (data.kind==="response" && data.status!=="place") {data.place="";data.address="";data.map_url="";}
 if (data.kind==="budget") data.shared=false;
 if (data.kind==="proposal") { data.shared=true; data.reveal_at=null; data.mode="full"; data.amount=0; data.parent_id=null; }
 return data;
}

export function normalizePartnerProposal(entry: Entry): Entry {
 return {...entry,kind:"proposal",shared:true,reveal_at:null,mode:"full",amount:0,parent_id:null,status:"pending",review_note:""};
}

// V1.4 — La imagen histórica sigue siendo la portada.
export const MAX_PHOTOS=5;
export function entryPhotos(e: Pick<Entry,"image"|"photos">) {
 return [...new Set([e.image,...(e.photos||[])].filter(Boolean))].slice(0,MAX_PHOTOS);
}
export function photoPatch(photos:string[]): Pick<Entry,"image"|"photos"> {
 const unique=[...new Set(photos.filter(Boolean))].slice(0,MAX_PHOTOS);
 return {image:unique[0]||"",photos:unique.slice(1)};
}
// Solo enlaces HTTPS de Google Maps; no resolvemos enlaces ni hacemos peticiones desde el servidor.
export function validMapsUrl(value:string) {
 if(!value.trim()) return true;
 if(value.length>2048) return false;
 try {
  const u=new URL(value.trim());
  if(u.protocol!=="https:"||u.username||u.password||u.port) return false;
  if(u.hostname==="maps.app.goo.gl") return /^\/[A-Za-z0-9_-]+\/?$/.test(u.pathname);
  if(u.hostname==="goo.gl") return /^\/maps\/[A-Za-z0-9_-]+\/?$/.test(u.pathname);
  if(["google.com","www.google.com","maps.google.com","google.com.bo","www.google.com.bo","maps.google.com.bo"].includes(u.hostname))
   return /^\/maps(?:\/|$)/.test(u.pathname)||(u.hostname.startsWith("maps.google.")&&u.pathname==="/"&&u.searchParams.has("q"));
  return false;
 }catch{return false;}
}
export function mapLinks(e:Pick<Entry,"place"|"address"|"map_url"|"kind"|"mode"|"status">) {
 if((e.kind==="experience"&&e.mode!=="full")||(e.kind==="response"&&e.status!=="place"))return {map:"",directions:""};
 const explicit=(e.map_url||"").trim();
 const address=(e.address||"").trim();
 const place=e.place.trim();
 const query=[place,address].filter(Boolean).join(", ");
 const destination=address||(!explicit?place:"");
 const map=explicit&&validMapsUrl(explicit)?explicit:query?"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(query):"";
 return {map,directions:destination?"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(destination):""};
}
export function validPhotoFields(e:Entry) {
 return typeof e.image==="string" && (e.photos===undefined || (Array.isArray(e.photos)&&e.photos.length<=4&&(e.photos.length===0||!!e.image)&&e.photos.every(p=>typeof p==="string"&&/^storage:[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(p))));
}

// V1.5: únicamente recuerdos compartidos y ya revelados llegan al inicio.
// La galería completa sigue disponible en Recuerdos.
export function memoryStoryEntries(entries:Entry[],now:number){
 return entries.filter(e=>e.kind==="memory"&&e.shared&&(!e.reveal_at||Date.parse(e.reveal_at)<=now)&&entryPhotos(e).length>0)
  .sort((a,b)=>Date.parse(b.event_date||b.created_at)-Date.parse(a.event_date||a.created_at));
}
