"use client";
import { newYearOfLetter } from "@/lib/newyear";
import {useRomanticDialog} from "@/components/romantic-dialog";
import { useState } from "react";
import { CalendarHeart, ChevronRight, Heart, LockKeyhole, Mail, MailOpen, MoonStar, Pencil, Plus, Sparkles, X } from "lucide-react";
import { letterCountdown, letterDateLabel, letterPreset, letterTemplates, makeLetter, type LetterSchedule, type LetterTemplate } from "@/lib/letters";
import { fromLocalInput, localInput, type Entry } from "@/lib/model";

export function SealedLetter({item,now,compact=false,onView,onRefresh}:{item:LetterSchedule;now:number;compact?:boolean;onView?:()=>void;onRefresh?:()=>void}){
 const due=Date.parse(item.reveal_at)<=now;
 const parts=letterCountdown(item.reveal_at,now);
 return <article className={"sealed-letter"+(compact?" compact":"")} aria-label="Carta sellada">
  <div className="envelope-art" aria-hidden="true"><div className="envelope-paper"/><div className="envelope-front"/><div className="envelope-seal"><Heart fill="currentColor" size={25}/></div><Sparkles className="envelope-spark" size={27}/></div>
  <div className="sealed-content"><div className="letter-status"><LockKeyhole size={14}/> {due?"Comprobando apertura":"Sobre sellado"}</div><h2>Una carta para ti</h2><p>Hay palabras que esperan su momento.</p><div className="sealed-date"><CalendarHeart size={16}/> {letterDateLabel(item.reveal_at)} (Bolivia)</div>
   {due?<p className="letter-wait">¡Llegó la hora! Comprobando la apertura…</p>:<div className="sealed-countdown" aria-label="Cuenta regresiva de la carta">{parts.map((v,i)=><div key={i}><strong>{String(v).padStart(2,"0")}</strong><small>{["Días","Horas","Min","Seg"][i]}</small></div>)}</div>}
   {onView&&<button className="secondary" onClick={onView}>Ir a cartas <ChevronRight size={16}/></button>}
   {due&&onRefresh&&<button className="primary" onClick={onRefresh}>Comprobar ahora <MailOpen size={16}/></button>}
  </div>
 </article>;
}
export function LetterPaper({entry}:{entry:Entry}){
 return <article className="letter-paper"><div className="letter-paper-mark"><Heart fill="currentColor" size={19}/></div><span className="eyebrow">Con todo mi amor</span><h2>{entry.title||"Carta sin título"}</h2>{entry.reveal_at&&<small>{letterDateLabel(entry.reveal_at)}</small>}<div className="letter-paper-body">{entry.body||"Escribe tus palabras aquí…"}</div><div className="letter-paper-end"><Heart size={17}/></div></article>;
}
export function LetterComposer({entry,now,name,onChange,onPreviewCelebration}:{entry:Entry;now:number;name:string;onChange:(p:Partial<Entry>)=>void;onPreviewCelebration?:()=>void}){
 const [preview,setPreview]=useState(false);const dialogs=useRomanticDialog();
 async function apply(template:LetterTemplate){if((entry.title.trim()||entry.body.trim())&&!await dialogs.confirm({title:"¿Empezamos con nuevas palabras?",message:"Esta plantilla reemplazará el título, texto y programación de la carta que estás escribiendo.",tone:"warning",confirmLabel:"Usar plantilla",cancelLabel:"Conservar mi carta"}))return;onChange(makeLetter(template,name,now));}
 return <div className="letter-composer">
  <div className="letter-templates"><h3><Sparkles size={18}/> Inspírate con una plantilla</h3><div className="letter-template-grid">{letterTemplates.map(([key,label])=><button type="button" className="secondary" key={key} onClick={()=>apply(key)}>{label}</button>)}</div><small>Personaliza las palabras antes de guardar.</small></div>
  <label>Título de la carta<input maxLength={120} required value={entry.title} placeholder="Para el primer minuto del año…" onChange={e=>onChange({title:e.target.value})}/></label>
  <label>Tu carta<textarea required rows={9} maxLength={5000} value={entry.body} placeholder="Mi amor…" onChange={e=>onChange({body:e.target.value})}/><small>{entry.body.length}/5000 caracteres</small></label>
  <div className="letter-scheduling"><h3><MoonStar size={18}/> ¿Cuándo podrá abrirla?</h3><div className="letter-template-grid"><button type="button" className="secondary" onClick={()=>onChange({reveal_at:letterPreset(now,"newyear"),shared:true})}>Año Nuevo · 00:00</button><button type="button" className="secondary" onClick={()=>onChange({reveal_at:letterPreset(now,"midnight"),shared:true})}>Próxima medianoche</button><button type="button" className="secondary" onClick={()=>onChange({reveal_at:letterPreset(now,"anniversary"),shared:true})}>Próximo 29 · 00:00</button><button type="button" className="secondary" onClick={()=>onChange({reveal_at:null,shared:true})}>Ahora</button></div>
  <label>Fecha y hora de apertura (Bolivia)<input type="datetime-local" value={localInput(entry.reveal_at)} onChange={e=>onChange({reveal_at:fromLocalInput(e.target.value)})}/></label>
  <label className="check"><input type="checkbox" checked={entry.shared} onChange={e=>onChange({shared:e.target.checked})}/> Compartir con ella</label>
  <small>{!entry.shared?"Borrador privado: ella no verá ni el sobre.":entry.reveal_at&&Date.parse(entry.reveal_at)>now?"El sobre aparecerá cerrado; el contenido se desbloquea a la hora indicada.":"Disponible al guardar."}</small>
  </div>
  <button type="button" className="secondary wide" onClick={()=>setPreview(p=>!p)}>{preview?<X size={17}/>:<MailOpen size={17}/>} {preview?"Cerrar vista previa":"Vista previa de la carta"}</button>
  {preview&&<LetterPaper entry={entry}/>}
  {newYearOfLetter(entry)!==null&&onPreviewCelebration&&<button type="button" className="secondary wide" onClick={onPreviewCelebration}><Sparkles size={17}/> Probar animación de Año Nuevo</button>}
 </div>;
}

export function LetterCollection({entries,schedule,now,admin,onNew,onNewYear,onOpen,onEdit,onDelete,onRefresh,onPreviewCelebration,migrationMissing=false}:{entries:Entry[];schedule:LetterSchedule[];now:number;admin:boolean;onNew:()=>void;onNewYear:()=>void;onOpen:(e:Entry)=>void;onEdit:(e:Entry)=>void;onDelete:(e:Entry)=>void;onRefresh:()=>void;onPreviewCelebration?: (entry?:Entry)=>void;migrationMissing?:boolean}){
 const [filter,setFilter]=useState("all");
 const state=(e:Entry)=>!e.shared?"draft":e.reveal_at&&Date.parse(e.reveal_at)>now?"scheduled":"open";
 const list=entries.filter(e=>filter==="all"||state(e)===filter);
 return <section className="letter-collection">
  <div className="section-head"><div><h1>Cartas para nosotros</h1><p>Palabras guardadas para el momento perfecto.</p></div>{admin&&<button className="primary" onClick={onNew}><Plus size={17}/> Nueva carta</button>}</div>
  {admin&&<div className="letter-newyear"><div className="letter-newyear-icon"><MoonStar size={32}/></div><div><h3>El primer minuto del año</h3><p>Prepara una carta para el 1 de enero a las 00:00.</p></div><button className="primary" onClick={onNewYear}>Crear carta de Año Nuevo <ChevronRight size={16}/></button>{onPreviewCelebration&&<button className="secondary" onClick={()=>onPreviewCelebration()}><Sparkles size={16}/> Probar animación</button>}</div>}
  {admin&&migrationMissing&&<div className="error">Ejecuta upgrade-v1.6.sql en Supabase para que ella pueda ver los sobres sellados antes de su apertura.</div>}
  {!admin&&schedule.length>0&&<><div className="section-head"><h2>Por abrir</h2></div><div className="letter-sealed-grid">{schedule.map(item=><SealedLetter key={item.id} item={item} now={now} onRefresh={onRefresh}/>)}</div></>}
  {admin&&<div className="letter-filters">{[["all","Todas"],["scheduled","Programadas"],["open","Disponibles"],["draft","Borradores"]].map(([v,l])=><button className={filter===v?"active":""} type="button" key={v} onClick={()=>setFilter(v)}>{l}</button>)}</div>}
  <div className="section-head"><h2>{admin?"Tus cartas":"Cartas disponibles"}</h2></div>
  {list.length?<div className="cards">{list.map(e=><article className="entry letter-card" key={e.id}><div className="letter-card-art"><Mail size={38} strokeWidth={1.3}/><Heart className="letter-card-heart" size={17} fill="currentColor"/></div><div className="entry-content"><div className="letter-status">{state(e)==="draft"?"Borrador privado":state(e)==="scheduled"?"Programada":"Disponible"}</div><h3>{e.title}</h3>{e.reveal_at&&<small><CalendarHeart size={15}/> {letterDateLabel(e.reveal_at)}</small>}<div className="actions"><button className="secondary" onClick={()=>onOpen(e)}><MailOpen size={16}/> {admin?"Ver carta":newYearOfLetter(e)!==null?"Abrir celebración":"Abrir carta"}</button>{admin&&<>{newYearOfLetter(e)!==null&&onPreviewCelebration&&<button className="icon-button" aria-label={"Probar animación de "+e.title} onClick={()=>onPreviewCelebration(e)}><Sparkles size={17}/></button>}<button className="icon-button" aria-label={"Editar "+e.title} onClick={()=>onEdit(e)}><Pencil size={17}/></button><button className="icon-button" aria-label={"Eliminar "+e.title} onClick={()=>onDelete(e)}><X size={18}/></button></>}</div></div></article>)}</div>:<div className="empty"><Mail size={32}/><h3>{admin?"No hay cartas en esta vista":"Todavía no hay cartas abiertas"}</h3><p>{admin?"Escribe algo especial para ella.":"Cuando llegue el momento, tus cartas estarán aquí."}</p></div>}
 </section>;
}
