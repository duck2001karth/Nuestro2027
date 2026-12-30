export type Kind = "experience"|"proposal"|"letter"|"wish"|"memory"|"gift"|"message"|"budget"|"history"|"response"|"settings";
export type Role = "admin"|"partner";
export type Entry = {
  id: string; kind: Kind; title: string; body: string; place: string; event_date: string|null;
  reveal_at: string|null; image: string; mode: "full"|"date"|"clue"; shared: boolean;
  amount: number; parent_id: string|null; status: string; review_note?: string; owner: string; created_at: string;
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
  return role==="admin" || (entry.owner===uid && canWrite(entry.kind,role) && (entry.kind!=="proposal" || ["pending","changes_requested","declined"].includes(entry.status)));
}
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
 return {id:crypto.randomUUID(),kind,title:"",body:"",place:"",event_date:null,reveal_at:null,image:"",mode:"full",shared:kind!=="budget",amount:0,parent_id:null,status:kind==="proposal"?"pending":"",review_note:"",owner:"",created_at:new Date().toISOString()};
}
export function payload(entry: Entry) {
 const {id,kind,title,body,place,event_date,reveal_at,image,mode,shared,amount,parent_id,status,review_note} = entry;
 const data={id,kind,title,body,place,event_date,reveal_at,image,mode,shared,amount,parent_id,status,review_note:review_note||""};
 if (data.kind==="experience" && data.mode!=="full") { data.place=""; data.image=""; if(data.mode==="date") data.body=""; }
 if (data.kind==="budget") data.shared=false;
 if (data.kind==="proposal") { data.shared=true; data.reveal_at=null; data.mode="full"; data.amount=0; data.parent_id=null; }
 return data;
}

export function normalizePartnerProposal(entry: Entry): Entry {
 return {...entry,kind:"proposal",shared:true,reveal_at:null,mode:"full",amount:0,parent_id:null,status:"pending",review_note:""};
}
