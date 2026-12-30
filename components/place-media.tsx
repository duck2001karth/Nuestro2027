"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, Navigation, ExternalLink, ImageOff } from "lucide-react";
import { mapLinks, type Entry } from "@/lib/model";

export function LocationLinks({entry,compact=false}:{entry:Entry;compact?:boolean}) {
 const links=mapLinks(entry);
 if(!links.map)return null;
 return <div className={compact?"location-actions compact":"location-panel"}>
  {!compact&&<div className="location-title"><MapPin size={22}/><div><strong>{entry.place||"Ubicación de la cita"}</strong>{entry.address&&<p>{entry.address}</p>}</div></div>}
  <div className="location-actions">
   <a className="map-action" href={links.map} rel="noreferrer"><MapPin size={17}/> Abrir en Maps <ExternalLink size={14}/></a>
   {!compact&&links.directions&&<a className="map-action route-action" href={links.directions} rel="noreferrer"><Navigation size={17}/> Cómo llegar</a>}
  </div>
  {!compact&&<small>Se abrirá Google Maps o el navegador, según tu dispositivo.</small>}
 </div>;
}

export function PhotoGallery({sources,title}:{sources:string[];title:string}) {
 const [index,setIndex]=useState(0);
 const [start,setStart]=useState<number|null>(null);
 if(!sources.length)return null;
 const active=Math.min(index,sources.length-1);
 const step=(n:number)=>setIndex((active+n+sources.length)%sources.length);
 return <div className="photo-gallery" aria-label="Galería de fotos">
  <div className="gallery-stage" onTouchStart={e=>setStart(e.touches[0].clientX)} onTouchEnd={e=>{if(start!==null&&Math.abs(e.changedTouches[0].clientX-start)>45)step(e.changedTouches[0].clientX<start?1:-1);setStart(null);}}>
   <img src={sources[active]} alt={title+" · Foto "+(active+1)} referrerPolicy="no-referrer"/>
   {sources.length>1&&<><button type="button" className="gallery-arrow prev" onClick={()=>step(-1)} aria-label="Foto anterior"><ChevronLeft/></button><button type="button" className="gallery-arrow next" onClick={()=>step(1)} aria-label="Foto siguiente"><ChevronRight/></button><span className="photo-count" aria-live="polite">{active+1} / {sources.length}</span></>}
  </div>
  {sources.length>1&&<div className="gallery-thumbs">{sources.map((src,i)=><button type="button" key={src} className={i===active?"selected":""} onClick={()=>setIndex(i)} aria-label={"Ver foto "+(i+1)} aria-pressed={i===active}><img src={src} alt="" referrerPolicy="no-referrer" loading="lazy"/></button>)}</div>}
 </div>;
}

export function PhotoPreview({src}:{src:string}) {
 return src?<img src={src} alt="" referrerPolicy="no-referrer"/>:<span className="photo-placeholder"><ImageOff size={20}/></span>;
}
