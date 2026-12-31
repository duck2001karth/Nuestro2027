"use client";
import {useState} from "react";
import {Bell,Heart,Mail,CalendarHeart,Gamepad2,Gift,Sparkles,MessageCircle,Check,CheckCheck,ChevronRight,RefreshCw} from "lucide-react";
import {noticeCategories,type Notice,type NoticeCategory} from "@/lib/notifications";
import {dateLabel} from "@/lib/model";
const icons={proposal:CalendarHeart,letter:Mail,game:Gamepad2,reward:Gift,celebration:Sparkles,message:MessageCircle};
export default function NotificationCenter({items,error,loading,onRead,onOpen,onRefresh}:{items:Notice[];error:string;loading:boolean;onRead:(ids:string[])=>void;onOpen:(n:Notice)=>void;onRefresh:()=>void}){
 const [filter,setFilter]=useState<"all"|"unread"|NoticeCategory>("all");
 const unread=items.filter(n=>!n.read);const filtered=items.filter(n=>filter==="all"||filter==="unread"&&!n.read||filter===n.category);
 return <section className="notification-center"><div className="notice-hero"><div><span className="eyebrow">Nuestro espacio</span><h1>Notificaciones</h1><p>Lo bonito que pasa entre nosotros, en un solo lugar.</p></div><div className="notice-summary"><Bell size={25}/><strong>{unread.length}</strong><span>{unread.length===1?"sin leer":"sin leer"}</span></div></div>
 <div className="notice-tools"><button className="secondary" onClick={onRefresh} disabled={loading}><RefreshCw size={16}/> Actualizar</button><button className="primary" disabled={!unread.length||loading} onClick={()=>onRead(unread.map(n=>n.id))}><CheckCheck size={17}/> Marcar todas como leídas</button></div>
 <div className="notice-filters" aria-label="Filtrar notificaciones">{(["all","unread",...Object.keys(noticeCategories)] as const).map(k=><button key={k} className={filter===k?"selected":""} aria-pressed={filter===k} onClick={()=>setFilter(k as typeof filter)}>{k==="all"?"Todas":k==="unread"?"Sin leer":noticeCategories[k as NoticeCategory]}</button>)}</div>
 {error&&<div className="error" role="alert">{error}</div>}
 {filtered.length?<div className="notice-list">{filtered.map(n=>{const Icon=icons[n.category]||Bell;return <article key={n.id} className={"notice-card "+(!n.read?"unread":"")}><button className="notice-main" onClick={()=>onOpen(n)}><span className={"notice-icon "+n.category}><Icon size={23}/></span><span className="notice-copy"><span className="notice-meta">{noticeCategories[n.category]}{!n.read&&<span className="notice-dot" aria-label="Sin leer"/>}</span><strong>{n.title}</strong><span>{n.message}</span><small>{dateLabel(n.at)}</small></span><ChevronRight className="notice-chevron" size={18}/></button>{!n.read&&<button className="notice-read" title="Marcar como leída" aria-label={"Marcar como leída: "+n.title} onClick={()=>onRead([n.id])}><Check size={18}/></button>}</article>;})}</div>:<div className="empty"><Heart size={33}/><h3>{loading?"Buscando novedades…":filter==="unread"?"¡Estás al día!":"Aún no hay novedades"}</h3><p>{filter==="unread"?"Ya conoces todas las sorpresas disponibles.":"Aquí aparecerán cartas, juegos y nuevas ideas de ustedes dos."}</p></div>}
 </section>;
}
