"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Eye, EyeOff, Heart, LockKeyhole, Sparkles } from "lucide-react";

type Props={
 password:string; onPassword:(value:string)=>void; onSubmit:(e:FormEvent)=>void;
 busy:boolean; error:string; themeButton:ReactNode; demo?:boolean; retrySeconds?:number;
};
export default function AccessScreen({password,onPassword,onSubmit,busy,error,themeButton,demo,retrySeconds=0}:Props){
 const [show,setShow]=useState(false);
 return <main className="romantic-access">
  <div className="access-art" aria-hidden="true">
   <div className="access-orbit access-orbit-one"/><div className="access-orbit access-orbit-two"/>
   <Heart className="access-float-heart" strokeWidth={.75}/><Sparkles className="access-sparkles" strokeWidth={1.2}/>
   <div className="access-art-content"><div className="access-monogram"><Heart fill="currentColor" size={22}/><span>27</span></div><p>Nuestro 2027</p><h1>Mi lugar favorito{" "}<br/>siempre será{" "}<br/><em>contigo.</em></h1><span>Un año para crear recuerdos juntos.</span></div>
  </div>
  <div className="access-panel">
   <div className="access-toolbar"><div className="access-toolbar-theme">{themeButton}</div></div>
   <div className="access-card">
    <div className="access-brand"><Heart size={26} fill="currentColor"/><span>Nuestro <em>2027</em></span></div>
    <div className="access-icon"><LockKeyhole size={25} strokeWidth={1.65}/></div>
    <h2>Hola, mi amor.</h2>
    <p className="access-caption">Un pequeño universo que solo nos pertenece a los dos.</p>
    <form onSubmit={onSubmit}>
      <label htmlFor="romantic-password">Tu contraseña</label>
      <div className="access-input"><LockKeyhole size={19}/><input id="romantic-password" name="password" type={show?"text":"password"} required maxLength={1024} value={password} onChange={e=>onPassword(e.target.value)} autoComplete="current-password" placeholder="Escribe tu contraseña"/><button type="button" className="access-eye" aria-label={show?"Ocultar contraseña":"Mostrar contraseña"} aria-pressed={show} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div>
      {demo&&<p className="access-demo-note">Solo en modo demostración: <strong>2027</strong> (tú) o <strong>amor2027</strong> (ella).</p>}
      {error&&<p className="error" role="alert">{error}</p>}
      <button type="submit" className="primary access-submit" disabled={busy||!password||retrySeconds>0}>{busy?"Abriendo nuestro mundo…":retrySeconds>0?"Intenta en "+Math.floor(retrySeconds/60)+":"+String(retrySeconds%60).padStart(2,"0"):"Entrar a nuestro mundo"} <ArrowRight size={18}/></button>
     </form>
    <div className="access-privacy"><LockKeyhole size={14}/> Acceso privado para nosotros dos</div>
   </div>
   <div className="access-footer">Hecho con amor <Heart fill="currentColor" size={13}/></div>
  </div>
 </main>;
}
