"use client";
import {createContext,useCallback,useContext,useEffect,useId,useRef,useState,type ReactNode} from "react";
import {Heart,HeartHandshake,Sparkles,Mail,AlertCircle,Trash2,X,Check} from "lucide-react";
type Tone="love"|"success"|"warning"|"danger"|"message";
export type DialogOptions={title:string;message:string;detail?:string;confirmLabel?:string;cancelLabel?:string;tone?:Tone};
type Pending=DialogOptions&{question:boolean;resolve:(value:boolean)=>void};
type DialogApi={confirm:(o:DialogOptions)=>Promise<boolean>;inform:(o:DialogOptions)=>Promise<boolean>;isOpen:boolean};
const Context=createContext<DialogApi|null>(null);
export function useRomanticDialog(){const api=useContext(Context);if(!api)throw Error("Falta RomanticDialogProvider");return api;}
const icons={love:Heart,success:Sparkles,warning:HeartHandshake,danger:Trash2,message:Mail};
export default function RomanticDialogProvider({children}:{children:ReactNode}){
 const [current,setCurrent]=useState<Pending|null>(null),pending=useRef<Pending|null>(null),dialog=useRef<HTMLDialogElement>(null),safeButton=useRef<HTMLButtonElement>(null),previous=useRef<HTMLElement|null>(null);
 const titleId=useId(),bodyId=useId();
 const open=useCallback((options:DialogOptions,question:boolean)=>new Promise<boolean>(resolve=>{
  if(pending.current){resolve(false);return;}
  previous.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const item={...options,question,resolve};pending.current=item;setCurrent(item);
 }),[]);
 const finish=useCallback((value:boolean)=>{
  const item=pending.current;if(!item)return;pending.current=null;
  if(dialog.current?.open)dialog.current.close();setCurrent(null);item.resolve(value);
  if(previous.current?.isConnected)previous.current.focus({preventScroll:true});previous.current=null;
 },[]);
 useEffect(()=>{if(!current||!dialog.current)return;const node=dialog.current;if(!node.open)node.showModal();safeButton.current?.focus({preventScroll:true});},[current]);
 useEffect(()=>()=>{pending.current?.resolve(false);pending.current=null;},[]);
 const confirm=useCallback((o:DialogOptions)=>open(o,true),[open]),inform=useCallback((o:DialogOptions)=>open(o,false),[open]);
 const tone=current?.tone||"love",Icon=icons[tone];
 return <Context.Provider value={{confirm,inform,isOpen:!!current}}>{children}
  {current&&<dialog ref={dialog} className={"romantic-alert "+tone} role={current.question?"alertdialog":"dialog"} aria-modal="true" aria-labelledby={titleId} aria-describedby={bodyId} onCancel={e=>{e.preventDefault();finish(false);}} onClose={e=>{if(pending.current&&dialog.current===e.currentTarget&&!e.currentTarget.open)finish(false);}} onKeyDown={e=>{if(e.key==="Escape")e.stopPropagation();}}>
   <div className="romantic-alert-inner"><button type="button" className="romantic-alert-close" aria-label={current.question?"Cancelar diálogo":"Cerrar aviso"} onClick={()=>finish(false)}><X size={20}/></button>
   <div className="romantic-alert-mark" aria-hidden="true"><Heart className="romantic-alert-orbit left" size={14}/><Icon size={31} fill={tone==="love"?"currentColor":"none"}/><Heart className="romantic-alert-orbit right" size={12}/></div>
   <h2 id={titleId}>{current.title}</h2><div id={bodyId}><p>{current.message}</p>{current.detail&&<div className="romantic-alert-detail">{current.detail}</div>}</div>
   <div className="romantic-alert-actions">{current.question&&<button type="button" ref={safeButton} className="secondary" onClick={()=>finish(false)}>{current.cancelLabel||"Volver"}</button>}<button type="button" ref={current.question?undefined:safeButton} className={tone==="danger"?"romantic-danger":"primary"} onClick={()=>finish(true)}>{current.confirmLabel||(current.question?"Confirmar":"Entendido")} {tone==="success"?<Check size={16}/>:tone==="danger"?<Trash2 size={16}/>:tone==="warning"?<AlertCircle size={16}/>:<Heart size={16}/>}</button></div>
   </div>
  </dialog>}
 </Context.Provider>;
}
