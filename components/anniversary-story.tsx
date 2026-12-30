"use client";
import { useEffect, useRef, useState } from "react";
import { Heart, CalendarHeart, ChevronLeft, ChevronRight, Pause, Play, Plus, Images, ArrowUpRight, Settings } from "lucide-react";
import { anniversaryState, anniversaryDateLabel } from "@/lib/anniversary";
import type { Entry } from "@/lib/model";
export type StoryFrame={key:string;src:string;entry:Entry};
const labels=["Días","Horas","Min","Seg"];
export default function AnniversaryStory({frames,now,start,name,onAdd,onAlbum,onOpen,onSettings,suspended=false}:{
 frames:StoryFrame[];now:number;start?:string|null;name:string;onAdd:()=>void;onAlbum:()=>void;onOpen:(e:Entry)=>void;onSettings?:()=>void;suspended?:boolean;
}){
 const [selected,setSelected]=useState(0);
 const [playing,setPlaying]=useState(true);
 const [visible,setVisible]=useState(true);
 const [reduced,setReduced]=useState(false);
 const touch=useRef<number|null>(null);
 const index=frames.length?selected%frames.length:0;
 const frame=frames[index];
 const [failed,setFailed]=useState("");
 const current=frame&&failed!==frame.src?frame:null;
 const count=frames.length;
 useEffect(()=>{
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  const update=()=>{setReduced(media.matches);if(media.matches)setPlaying(false);};
  const visibility=()=>setVisible(!document.hidden);
  update();visibility();
  media.addEventListener("change",update);document.addEventListener("visibilitychange",visibility);
  return()=>{media.removeEventListener("change",update);document.removeEventListener("visibilitychange",visibility);};
 },[]);
 useEffect(()=>{
  if(!playing||!visible||suspended||count<2)return;
  const timer=window.setInterval(()=>setSelected(i=>(i+1)%count),6000);
  return()=>window.clearInterval(timer);
 },[playing,visible,suspended,count,selected]);
 function step(delta:number){if(count>1)setSelected((index+delta+count)%count);}
 const a=anniversaryState(now,start);
 return <section className="anniversary-feature" aria-label="Nuestro aniversario">
  <div className="anniversary-stage" onTouchStart={e=>{touch.current=e.touches[0].clientX;}} onTouchEnd={e=>{if(touch.current!==null&&Math.abs(e.changedTouches[0].clientX-touch.current)>45)step(e.changedTouches[0].clientX<touch.current?1:-1);touch.current=null;}}>
   <div className="anniversary-background" aria-hidden="true">{current?<img key={current.key} className={"anniversary-photo"+(reduced?" still":"")} src={current.src} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(current.src)}/>:<div className="anniversary-art"><Heart size={100} strokeWidth={.7}/><Heart size={46} strokeWidth={1}/><Heart size={24} strokeWidth={1}/></div>}</div>
   <div className="anniversary-shade"/>
   <div className="anniversary-top"><span><Heart fill="currentColor" size={15}/> Nuestro día 29</span>{count>0&&<span className="anniversary-position">{index+1} / {count}</span>}</div>
   <div className="anniversary-content">
    <span className="anniversary-kicker"><CalendarHeart size={17}/>{a.celebrating?"Hoy es nuestro día":"Nuestro próximo aniversario"}</span>
    <h1>{a.celebrating?<>¡Feliz aniversario,<br/><em>{name}!</em></>:<>Cada 29,<br/><em>te vuelvo a elegir.</em></>}</h1>
    {a.elapsedDays!==null&&<div className="anniversary-elapsed"><strong>{a.elapsedDays.toLocaleString("es-BO")}</strong><span>días juntos{a.completedMonths!==null&&a.completedMonths>0&&<> · {a.completedMonths} {a.completedMonths===1?"mes":"meses"}</>}</span></div>}
    {a.celebrating?<p className="anniversary-celebrate">Un mes más de nuestra historia. ♡</p>:<><p className="anniversary-target">{anniversaryDateLabel(a.next)}</p><div className="anniversary-counter" aria-label="Cuenta regresiva al aniversario">{a.parts.map((part,i)=><div key={labels[i]}><strong>{String(part).padStart(2,"0")}</strong><small>{labels[i]}</small></div>)}</div></>}
    {frame&&<button className="anniversary-caption" onClick={()=>onOpen(frame.entry)}><Images size={17}/><span>{frame.entry.title}</span><ArrowUpRight size={17}/></button>}
   </div>
   {count>1&&<div className="anniversary-controls"><button type="button" aria-label="Recuerdo anterior" onClick={()=>step(-1)}><ChevronLeft size={23}/></button><button type="button" aria-label={playing?"Pausar recuerdos":"Reproducir recuerdos"} onClick={()=>setPlaying(p=>!p)}>{playing?<Pause size={20}/>:<Play size={20}/>}</button><button type="button" aria-label="Recuerdo siguiente" onClick={()=>step(1)}><ChevronRight size={23}/></button></div>}
   {count>1&&<div className="anniversary-progress" aria-hidden="true"><span style={{width:((index+1)/count*100)+"%"}}/></div>}
  </div>
  <div className="anniversary-footer"><div><strong>{count?"Nuestros recuerdos":"Nuestra historia empieza aquí"}</strong><small>{count?"Las fotos que guardamos juntos":"Agrega fotos de sus momentos especiales."}</small></div><div className="anniversary-actions"><button className="secondary" onClick={onAlbum}><Images size={18}/> Álbum</button><button className="primary" onClick={onAdd}><Plus size={18}/> Subir recuerdo</button></div>{onSettings&&a.elapsedDays===null&&<button className="anniversary-settings" onClick={onSettings}><Settings size={14}/> Configurar fecha de inicio</button>}</div>
 </section>;
}
