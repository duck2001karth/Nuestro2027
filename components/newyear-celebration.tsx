"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Heart, Sparkles, X, RotateCcw, MailOpen, ChevronRight } from "lucide-react";
import type { Entry } from "@/lib/model";
import { newYearOfLetter } from "@/lib/newyear";
import { LetterPaper } from "@/components/letter-studio";
type Props={entry:Entry;name:string;preview?:boolean;onClose:()=>void};
const colors=["#f1bacf","#ffe3ac","#d6a0d8","#fff5eb","#c56d95"];
const pieces=Array.from({length:40},(_,i)=>({
 style:{"--x":((i*37+13)%101)+"%","--delay":((i*19)%23)/10+"s","--duration":(2.6+(i%7)*.18)+"s","--drift":((i*53)%130-65)+"px","--spin":((i%2?1:-1)*(180+i*31))+"deg","--color":colors[i%colors.length]} as CSSProperties,heart:i%6===0
}));
function CelebrationDecor({burst}:{burst:number}){
 return <div className="ny-decor" aria-hidden="true" key={burst}>
  <div className="ny-stars">{Array.from({length:20},(_,i)=><i key={i} style={{left:((i*37+7)%99)+"%",top:((i*53+11)%98)+"%",opacity:.25+(i%5)*.12}}/>)}</div>
  <div className="ny-firework ny-firework-left">{Array.from({length:12},(_,i)=><i key={i} style={{"--rotation":(i*30)+"deg"} as CSSProperties}/>)}</div>
  <div className="ny-firework ny-firework-right">{Array.from({length:12},(_,i)=><i key={i} style={{"--rotation":(i*30)+"deg"} as CSSProperties}/>)}</div>
  <div className="ny-confetti">{pieces.map((p,i)=><span className={p.heart?"ny-heart":"ny-piece"} style={p.style} key={i}>{p.heart&&<Heart size={15} fill="currentColor"/>}</span>)}</div>
 </div>;
}
export default function NewYearCelebration({entry,name,preview=false,onClose}:Props){
 const dialog=useRef<HTMLDialogElement>(null);
 const openingTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const paper=useRef<HTMLDivElement>(null);
 const [stage,setStage]=useState<"sealed"|"opening"|"letter">("sealed");
 const [burst,setBurst]=useState(0);
 const year=newYearOfLetter(entry)||2027;
 useEffect(()=>{
  const element=dialog.current;
  if(element&&!element.open)element.showModal();
  const overflow=document.body.style.overflow;document.body.style.overflow="hidden";
  return()=>{if(openingTimer.current)clearTimeout(openingTimer.current);if(element?.open)element.close();document.body.style.overflow=overflow;};
 },[]);
 useEffect(()=>{if(stage==="letter"){dialog.current?.scrollTo({top:0,behavior:"auto"});paper.current?.focus({preventScroll:true});}else if(stage==="sealed"&&burst>0){dialog.current?.scrollTo({top:0,behavior:"auto"});dialog.current?.querySelector<HTMLButtonElement>(".ny-envelope")?.focus({preventScroll:true});}},[stage,burst]);
 function openEnvelope(){
  if(stage!=="sealed")return;
  setStage("opening");setBurst(v=>v+1);
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduced)setStage("letter");
  else openingTimer.current=setTimeout(()=>setStage("letter"),850);
 }
 function replay(){if(openingTimer.current)clearTimeout(openingTimer.current);setStage("sealed");setBurst(v=>v+1);}
 return <dialog className="newyear-dialog" ref={dialog} aria-labelledby="ny-title" onCancel={e=>{e.preventDefault();onClose();}}>
  <div className="ny-shell">
   <CelebrationDecor burst={burst}/>
   <header className="ny-toolbar"><span className="ny-brand"><Heart size={18} fill="currentColor"/> Nuestro {year}</span>{preview&&<span className="ny-preview">Vista previa privada</span>}<button className="ny-close" type="button" onClick={onClose} aria-label="Cerrar celebración"><X size={23}/></button></header>
   <main className={"ny-content "+(stage==="letter"?"ny-reading":"")}>
    {stage!=="letter"?<div className="ny-intro">
     <div className="ny-kicker"><Sparkles size={16}/> 1 de enero · 00:00</div>
     <p className="ny-year">{year}</p>
     <h1 id="ny-title">¡Feliz Año Nuevo,<br/><em>{name||"mi amor"}!</em></h1>
     <p className="ny-message">El primer minuto de un nuevo año.<br/>Y mi lugar favorito sigue siendo contigo.</p>
     <button className={"ny-envelope "+(stage==="opening"?"opening":"")} type="button" disabled={stage==="opening"} aria-label="Abrir sobre de Año Nuevo" onClick={openEnvelope}>
       <span className="ny-envelope-back"/><span className="ny-envelope-letter"><Heart fill="currentColor" size={32}/><span>Para ti</span></span><span className="ny-envelope-fold"/><span className="ny-envelope-flap"/><span className="ny-envelope-seal"><Heart fill="currentColor" size={24}/></span>
     </button>
     <button type="button" className="ny-primary" disabled={stage==="opening"} onClick={openEnvelope}>{stage==="opening"?"Abriendo tu sorpresa…":"Abrir mi carta"} <MailOpen size={19}/></button>
     <button type="button" className="ny-skip" onClick={onClose}>Leer más tarde <ChevronRight size={16}/></button>
    </div>:<div className="ny-letter-wrap" ref={paper} tabIndex={-1}>
     <h1 id="ny-title" className="ny-reading-title">El primer minuto de nuestro año <Heart fill="currentColor" size={21}/></h1>
     <LetterPaper entry={entry}/>
     <div className="ny-end"><button type="button" className="ny-primary" onClick={onClose}>{preview?"Cerrar vista previa":"Volver a nuestro espacio"} <Heart size={18}/></button><button type="button" className="ny-skip" onClick={replay}><RotateCcw size={16}/> Volver a ver la celebración</button></div>
    </div>}
   </main>
   <footer className="ny-footer"><Heart size={13}/> Hecho para nosotros dos</footer>
  </div>
 </dialog>;
}
