"use client";
import {useState,useMemo} from "react";
import {Search,Copy,Sparkles,Heart,ChevronDown,ChevronUp,BookOpen,Plus,Check} from "lucide-react";
import {gameNames,type GameKind} from "@/lib/games";
import {gameTemplates,isChoiceGame,templateText,type GameTemplate} from "@/lib/game-templates";
export default function GameTemplateLibrary({onApply,disabled=false}:{onApply:(t:GameTemplate)=>void;disabled?:boolean}){
 const [filter,setFilter]=useState<GameKind|"all">("riddle"),[query,setQuery]=useState(""),[expanded,setExpanded]=useState<string|null>(null),[copied,setCopied]=useState(""),[manual,setManual]=useState<GameTemplate|null>(null);
 const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const list=useMemo(()=>gameTemplates.filter(t=>(filter==="all"||t.kind===filter)&&normalize(t.title+" "+t.prompt+" "+t.options.join(" ")).includes(normalize(query.trim()))),[filter,query]);
 async function copy(t:GameTemplate){try{await navigator.clipboard.writeText(templateText(t));setCopied(t.id);setManual(null);}catch{setManual(t);setCopied("");}}
 return <section className="game-panel template-library" aria-label="Biblioteca de plantillas">
  <div className="template-title"><div className="game-kind-icon"><BookOpen size={25}/></div><div><h2>Biblioteca de juegos</h2><p>{gameTemplates.length} plantillas para preparar sorpresas en segundos.</p></div></div>
  <div className="game-template-list"><button type="button" aria-pressed={filter==="all"} className={filter==="all"?"selected":""} onClick={()=>setFilter("all")}>Todas</button>{(Object.keys(gameNames) as GameKind[]).map(k=><button type="button" aria-pressed={filter===k} className={filter===k?"selected":""} key={k} onClick={()=>{setFilter(k);setExpanded(null);}}>{gameNames[k]} ({gameTemplates.filter(t=>t.kind===k).length})</button>)}</div>
  <label className="template-search"><Search size={17}/><input aria-label="Buscar plantillas" placeholder="Buscar chocolate, aniversario, abrazo…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <small className="template-count">{list.length} resultados</small>
  {list.length?<div className="template-grid">{list.map(t=><article className="template-card" key={t.id}><div className="template-card-meta"><span>{gameNames[t.kind]}</span><span className="game-badge"><Heart size={12} fill="currentColor"/> {t.points}</span></div><h3>{t.title}</h3><p>{t.prompt}</p>{t.personalize&&<span className="template-personalize">Personaliza la respuesta</span>}<button type="button" className="template-expand" aria-expanded={expanded===t.id} onClick={()=>setExpanded(v=>v===t.id?null:t.id)}>{expanded===t.id?"Ocultar opciones":"Ver opciones"}{expanded===t.id?<ChevronUp size={16}/>:<ChevronDown size={16}/>}</button>{expanded===t.id&&<ul className="template-options">{t.options.map((opt,i)=><li key={i}>{opt}{isChoiceGame(t.kind)&&i===t.correct_index&&<span><Check size={13}/> {t.personalize?"Ejemplo":"Correcta"}</span>}</li>)}</ul>}<div className="template-actions"><button type="button" className="primary" disabled={disabled} onClick={()=>onApply(t)}><Plus size={16}/> Usar plantilla</button><button type="button" className="secondary" onClick={()=>copy(t)} aria-label={"Copiar "+t.title}>{copied===t.id?<><Check size={16}/> Copiado</>:<><Copy size={16}/> Copiar</>}</button></div></article>)}</div>:<div className="empty"><Sparkles size={24}/> No encontramos una plantilla con esa búsqueda.</div>}
  {manual&&<div className="template-manual"><label>Selecciona y copia el texto<textarea readOnly value={templateText(manual)} rows={10} onFocus={e=>e.target.select()}/></label><button type="button" className="secondary" onClick={()=>setManual(null)}>Cerrar texto</button></div>}
 </section>;
}
