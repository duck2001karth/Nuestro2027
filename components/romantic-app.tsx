"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Heart, CalendarHeart, Gift, Images, Mail, MapPin, Sparkles, Home, Menu, X, Plus, LockKeyhole, Clock3, ChevronRight, Check, LogOut, Settings, MessageCircle, Wallet, BookOpen, Bell, Pencil, Trash2, CalendarDays, ArrowLeft, Camera, Sun, Moon, Monitor, PanelLeftClose, PanelLeftOpen, Search, Send, Inbox, ChevronDown, Compass, Gamepad2 } from "lucide-react";
import { blank, memoryStoryEntries, entryPhotos, photoPatch, MAX_PHOTOS, validMapsUrl, mapLinks, canRead, canWrite, canEdit, canReviewProposal, proposalReviewStatuses, isPlan, isConfirmedPlan, proposalStatuses, normalizePartnerProposal, dateLabel, fromLocalInput, localInput, labels, months, monthInBolivia, payload, type Entry, type Kind, type Role } from "@/lib/model";
import { seed } from "@/lib/demo";
import { preparePhoto } from "@/lib/photo-client";
import {useRomanticDialog} from "@/components/romantic-dialog";
import NotificationCenter from "@/components/notification-center";
import {demoNotices,type Notice} from "@/lib/notifications";
import {demoState} from "@/lib/games-demo";
import GamesHub from "@/components/games-hub";
import NewYearCelebration from "@/components/newyear-celebration";
import { availableNewYearLetters, canAutoCelebrate, celebrationKey, newYearOfLetter } from "@/lib/newyear";
import { LetterComposer, LetterCollection, LetterPaper, SealedLetter } from "@/components/letter-studio";
import { makeLetter, scheduledLetters, type LetterSchedule } from "@/lib/letters";
import AnniversaryStory from "@/components/anniversary-story";
import { LocationLinks, PhotoGallery, PhotoPreview } from "@/components/place-media";
import AccessScreen from "@/components/access-screen";
import { DEMO_SESSION, LOGOUT_LOCK, demoRoleForPassword } from "@/lib/access";
import { configured, demoEnabled, supabase } from "@/lib/supabase";

const sections = [
 {id:"home",label:"Inicio",icon:Home},{id:"calendar",label:"Calendario",icon:CalendarHeart},
 {id:"experience",label:"Citas",icon:CalendarDays},{id:"proposal",label:"Propuestas",icon:Send},{id:"wish",label:"Deseos",icon:Heart},
 {id:"memory",label:"Recuerdos",icon:Images},{id:"letter",label:"Cartas",icon:Mail},
 {id:"games",label:"Juegos y vales",icon:Gamepad2},{id:"gift",label:"Regalos",icon:Gift},{id:"history",label:"Nuestra historia",icon:BookOpen},
 {id:"message",label:"Buzón",icon:MessageCircle},{id:"notifications",label:"Notificaciones",icon:Bell},
 {id:"summary",label:"Nuestro año",icon:Sparkles},{id:"admin",label:"Administración",icon:Settings},
];
const descriptions: Record<string,string> = {
 experience:"Planes que nos esperan y momentos que ya vivimos.",proposal:"Las ideas de los dos: propongan, respondan y decidan juntos.",wish:"Restaurantes, tours y sueños por cumplir.",memory:"Lo bonito de cada día, guardado para siempre.",letter:"Palabras que merecen quedarse.",gift:"Pequeños detalles, grandes sonrisas.",history:"Cada momento importante tiene su lugar.",message:"Un espacio para decirnos lo que sentimos.",budget:"Reservas, gastos y preparativos que solo tú puedes ver."
};
const fmtMoney=(value:number)=>new Intl.NumberFormat("es-BO",{style:"currency",currency:"BOB"}).format(value);
const choices = [["accepted","¡Sí, me encanta!"],["place","Prefiero otro lugar"],["date","Cambiemos la fecha"],["declined","Esta vez no puedo"]];
type Editor = {entry:Entry; response?:boolean; review?:boolean};
type Theme = "light"|"dark"|"system";
const navigationGroups = [
 {name:"Nuestro año",ids:["home","experience","calendar","proposal","wish"]},
 {name:"Juntos y jugando",ids:["games"]},
 {name:"Recuerdos y detalles",ids:["memory","letter","gift","history","summary"]},
 {name:"Comunicación",ids:["message","notifications"]},
 {name:"Privado",ids:["admin"]}
];
const sectionIds = new Set(sections.map(s=>s.id));


export default function RomanticApp() {
 const dialogs=useRomanticDialog();
 const [entries,setEntries]=useState<Entry[]>([]);
 const [notificationState,setNotificationState]=useState<{uid:string;items:Notice[]}>({uid:"",items:[]});
 const [notificationError,setNotificationError]=useState("");const [notificationBusy,setNotificationBusy]=useState(false);const notificationSeq=useRef(0);const [gameDestination,setGameDestination]=useState<{tab:string;target:string;key:number}|null>(null);
 const [celebration,setCelebration]=useState<{entry:Entry;preview:boolean}|null>(null);
 const seenCelebrations=useRef(new Set<string>());
 const [pageVisible,setPageVisible]=useState(true);
 const [letterSchedule,setLetterSchedule]=useState<LetterSchedule[]>([]);
 const [letterScheduleAvailable,setLetterScheduleAvailable]=useState(true);
 const clockOffset=useRef(0);const lastUnlock=useRef("");const loadSequence=useRef(0);
 const [role,setRole]=useState<Role>("admin");
 const [uid,setUid]=useState("demo-admin");
 const [token,setToken]=useState("");
 const [ready,setReady]=useState(false);
 const [authorized,setAuthorized]=useState(false);
 const [password,setPassword]=useState("");
 const [forceLogin,setForceLogin]=useState(false);
 const [demoAccess,setDemoAccess]=useState(true);
 const [retryUntil,setRetryUntil]=useState(0);
 const lockedRef=useRef(false);
 const tokenRef=useRef("");
 const userRef=useRef("");
 function clearView(){notificationSeq.current++;setNotificationState({uid:"",items:[]});setNotificationError("");setGameDestination(null);setToken("");tokenRef.current="";setEntries([]);setCelebration(null);setLetterSchedule([]);lastUnlock.current="";clockOffset.current=0;loadSequence.current++;setAuthorized(false);setSigned({});setActive(null);setEditor(null);}
 function setSessionToken(value:string){tokenRef.current=value;setToken(value);}

 const [section,setSection]=useState("home"); const [menu,setMenu]=useState(false);
 const [theme,setTheme]=useState<Theme|null>(null); const [dark,setDark]=useState(false);
 const [collapsed,setCollapsed]=useState(false); const [search,setSearch]=useState(""); const [filter,setFilter]=useState("all");
 useEffect(()=>{
  try{const saved=localStorage.getItem("nuestro2027-theme");setTheme(saved==="light"||saved==="dark"||saved==="system"?saved:"system");setCollapsed(localStorage.getItem("nuestro2027-sidebar")==="collapsed");}catch{setTheme("system");}
  const sync=()=>{if(location.hash.startsWith("#acceso="))return;const id=location.hash.slice(1);setSection(sectionIds.has(id)?id:"home");setMenu(false);setActive(null);setEditor(null);setMonth(null);setSearch("");setFilter("all");};
  sync();window.addEventListener("hashchange",sync);window.addEventListener("popstate",sync);return()=>{window.removeEventListener("hashchange",sync);window.removeEventListener("popstate",sync);};
 },[]);
 useEffect(()=>{
  if(!theme)return;const query=window.matchMedia("(prefers-color-scheme: dark)");
  const apply=()=>{const actual=theme==="system"?(query.matches?"dark":"light"):theme;document.documentElement.dataset.theme=actual;setDark(actual==="dark");document.querySelector('meta[name="theme-color"]')?.setAttribute("content",actual==="dark"?"#1d171c":"#faf5f1");};
  apply();try{localStorage.setItem("nuestro2027-theme",theme);}catch{}query.addEventListener("change",apply);return()=>query.removeEventListener("change",apply);
 },[theme]);
 function toggleSidebar(){setCollapsed(v=>{try{localStorage.setItem("nuestro2027-sidebar",v?"expanded":"collapsed");}catch{}return !v;});}


 const [editor,setEditor]=useState<Editor|null>(null); const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState(""); const [error,setError]=useState("");
 const [year,setYear]=useState(2027); const [month,setMonth]=useState<number|null>(null);
 const [now,setNow]=useState(0);
 const [active,setActive]=useState<Entry|null>(null);
 const [signed,setSigned]=useState<Record<string,string>>({});
 const [loadingPhoto,setLoadingPhoto]=useState(false);
 useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!document.querySelector(".newyear-dialog[open], .romantic-alert[open]")&&!busy&&!loadingPhoto){setMenu(false);setActive(null);setEditor(null);}};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close);},[busy,loadingPhoto]);
 const draftPhotos=editor?entryPhotos(editor.entry).join("|"):"";

 async function load(access:string) {
   const sequence=++loadSequence.current;
   const res=await fetch("/api/records",{headers:{Authorization:"Bearer "+access},cache:"no-store"});
   const data=await res.json();
   if(!res.ok)throw Error(data.error||"No se pudo conectar.");
   if(lockedRef.current||tokenRef.current!==access||sequence!==loadSequence.current)return;
   if(typeof data.serverNow==="number"){clockOffset.current=data.serverNow-Date.now();setNow(Date.now()+clockOffset.current);}
   setLetterSchedule(Array.isArray(data.letterSchedule)?data.letterSchedule:[]);setLetterScheduleAvailable(data.letterScheduleAvailable!==false);
   setEntries(data.entries);setRole(data.role);setUid(data.user);setAuthorized(true);
 }
 useEffect(()=>{
  setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()+clockOffset.current),1000);
  // Elimina los identificadores antiguos de V1.2; ya no participan en el acceso.
  if(location.hash.startsWith("#acceso="))history.replaceState(null,"",location.pathname+location.search);
  try{localStorage.removeItem("nuestro2027-personal-link");sessionStorage.removeItem("nuestro2027-pending-link");
   if(sessionStorage.getItem(LOGOUT_LOCK)){lockedRef.current=true;setForceLogin(true);}
  }catch{}
  const cleanup=()=>clearInterval(timer);
  if(demoEnabled){
   try{const saved=localStorage.getItem("nuestro2027-v1");setEntries(saved?JSON.parse(saved):seed());
    const demoRole=sessionStorage.getItem(DEMO_SESSION);if(demoRole==="partner"||demoRole==="admin"){setRole(demoRole);setUid("demo-"+demoRole);setDemoAccess(false);}
   }catch{setEntries(seed());}
   setReady(true);return cleanup;
  }
  if(!supabase){setReady(true);return cleanup;}
  const client=supabase;
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
    if(lockedRef.current)return;
    if(session?.user.id!==userRef.current){clearView();userRef.current=session?.user.id||"";}
    setSessionToken(session?.access_token||"");
    if(!session){clearView();setReady(true);}
  });
  client.auth.getSession().then(({data})=>{if(!lockedRef.current)setSessionToken(data.session?.access_token||"");setReady(true);}).catch(()=>setReady(true));
  return()=>{subscription.unsubscribe();cleanup();};
 },[]);
 useEffect(()=>{
  if(!token||demoEnabled||forceLogin)return;
  let mounted=true; const refresh=()=>load(token).catch(e=>{if(mounted&&!lockedRef.current&&tokenRef.current===token)setError(e.message);}).finally(()=>{if(mounted)setReady(true);});
  refresh();const timer=setInterval(refresh,30000);
  return()=>{mounted=false;clearInterval(timer);};
 },[token,forceLogin]);
 useEffect(()=>{
  if(!supabase||!token)return;
  const client=supabase;
  const paths=Array.from(new Set([...entries.flatMap(entryPhotos),...draftPhotos.split("|")].filter(p=>p.startsWith("storage:")).map(p=>p.slice(8))));
  if(!paths.length){setSigned({});return;}
  let live=true;
  client.storage.from("our-photos").createSignedUrls(paths,600).then(({data})=>{
   if(live&&data)setSigned(Object.fromEntries(data.filter(x=>x.signedUrl&&x.path).map(x=>["storage:"+x.path,x.signedUrl!])));
  });
  return()=>{live=false;};
 },[entries,token,draftPhotos]);
 async function upload(files:File[]){
  if(!editor||loadingPhoto)return;
  const id=editor.entry.id;
  const existing=entryPhotos(editor.entry);
  if(existing.length+files.length>MAX_PHOTOS){setError("Puedes guardar hasta cinco fotos por registro.");return;}
  setError("");setLoadingPhoto(true);
  const added:string[]=[];
  try{
   for(const original of files){
    const file=await preparePhoto(original,demoEnabled?350*1024:5*1024*1024);
    if(demoEnabled){const reader=new FileReader();const value=await new Promise<string>((resolve,reject)=>{reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file);});added.push(value);}
    else if(supabase){const path=uid+"/"+crypto.randomUUID()+"."+({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[file.type]||"jpg");const {error}=await supabase.storage.from("our-photos").upload(path,file,{contentType:file.type});if(error)throw Error("No se pudo subir una foto. Revisa la conexión y los permisos de Storage.");added.push("storage:"+path);}
   }
  }catch(e){setError(e instanceof Error?e.message:"No se pudo subir la foto.");}finally{
   setEditor(old=>old&&old.entry.id===id?{...old,entry:{...old.entry,...photoPatch([...existing,...added])}}:old);
   setLoadingPhoto(false);
  }
 }

 function persist(list:Entry[]){
  if(demoEnabled){localStorage.setItem("nuestro2027-v1",JSON.stringify(list));}
  setEntries(list);
 }
 function move(id:string){setGameDestination(null);if(id==="admin"&&role!=="admin")id="home";setSection(id);setMonth(null);setMenu(false);setActive(null);setSearch("");setFilter("all");if(location.hash!=="#"+id)history.pushState(null,"","#"+id);window.scrollTo({top:0,behavior:"smooth"});}
 function newEntry(kind:Kind, preset:Partial<Entry>={}){if(kind==="experience"&&role==="partner")kind="proposal";setError("");setEditor({entry:{...blank(kind),...(kind==="letter"?{shared:false}:{}),...preset,owner:uid}});}
 function editEntry(e:Entry){setError("");const review=canReviewProposal(e,uid);setEditor({entry:e.kind==="proposal"&&!review?normalizePartnerProposal(e):review?{...e,status:proposalReviewStatuses(e,uid)[0],review_note:""}:e,review,response:e.kind==="response"});}

 function change(patch:Partial<Entry>){setEditor(old=>old?{...old,entry:{...old.entry,...patch}}:null);}
 function previewAccess(){setCelebration(null);try{sessionStorage.removeItem(DEMO_SESSION);}catch{}setDemoAccess(true);setPassword("");setError("");}
 async function login(e:FormEvent){
  e.preventDefault();if(busy||!password||retryUntil>Date.now())return;setBusy(true);setError("");
  try{
   if(demoEnabled){
    const selected=demoRoleForPassword(password);
    if(!selected)throw Error("Esa contraseña no es la de la demostración.");
    setRole(selected);setUid("demo-"+selected);try{sessionStorage.setItem(DEMO_SESSION,selected);}catch{}
    setDemoAccess(false);setSection("home");setPassword("");return;
   }
   if(!supabase)return;
   const res=await fetch("/api/access",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password}),cache:"no-store"});
   const data=await res.json();
   if(res.status===429){const seconds=Number(res.headers.get("Retry-After"))||300;setRetryUntil(Date.now()+Math.max(1,Math.min(seconds,900))*1000);}
   if(!res.ok)throw Error(data.error||"No se pudo iniciar sesión.");
   lockedRef.current=true;
   const {data:sessionData,error:sessionError}=await supabase.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
   if(sessionError||!sessionData.session)throw Error("No se pudo establecer la sesión. Vuelve a intentarlo.");
   try{sessionStorage.removeItem(LOGOUT_LOCK);}catch{}
   clearView();userRef.current=sessionData.session.user.id;lockedRef.current=false;setForceLogin(false);
   setSessionToken(sessionData.session.access_token);setSection("home");setPassword("");setRetryUntil(0);
   history.replaceState(null,"",location.pathname+location.search+"#home");
  }catch(e){setError(e instanceof Error?e.message:"No se pudo iniciar sesión.");setPassword("");}finally{setBusy(false);}
 }
 async function logout(){
  if(!await dialogs.confirm({title:"¿Nos vemos luego?",message:"Cerrarás tu sesión en este dispositivo. Tus recuerdos seguirán aquí.",confirmLabel:"Cerrar sesión",cancelLabel:"Quedarme",tone:"love"}))return;
  if(demoEnabled){previewAccess();return;}
  lockedRef.current=true;setForceLogin(true);clearView();userRef.current="";setError("");setPassword("");
  try{sessionStorage.setItem(LOGOUT_LOCK,"1");}catch{}
  setBusy(true);try{if(supabase)await supabase.auth.signOut({scope:"local"});}catch{}finally{setBusy(false);}
 }
 async function save(e:FormEvent){e.preventDefault();if(!editor)return;let entry=editor.entry;setBusy(true);setError("");
  try{
   if(!entry.title.trim())throw Error("Escribe un título.");
   if(entry.kind==="letter"&&!entry.body.trim())throw Error("Escribe tu carta antes de guardarla.");
   if(!validMapsUrl(entry.map_url||""))throw Error("Pega un enlace válido de Google Maps (Compartir → Copiar enlace).");
   if(entry.kind==="response"&&(!entry.status||(entry.status==="place"&&!entry.place.trim())||(entry.status==="date"&&!entry.event_date)))throw Error("Completa tu propuesta.");
   if(entry.kind==="proposal"){
    if(!entry.event_date||!entry.place.trim())throw Error("Indica el lugar y la fecha propuesta.");
    if(!editor.review)entry=normalizePartnerProposal(entry);
    else {const previous=entries.find(x=>x.id===entry.id);if(!previous||!proposalReviewStatuses(previous,uid).includes(entry.status))throw Error("Selecciona una respuesta válida.");}
   }
   if(entry.kind==="letter"&&entry.shared&&!await dialogs.confirm({title:entry.reveal_at&&Date.parse(entry.reveal_at)>now?"¿Sellamos esta carta?":"¿Lista para abrir su corazón?",message:"«"+entry.title+"» "+(entry.reveal_at&&Date.parse(entry.reveal_at)>now?"se abrirá el "+dateLabel(entry.reveal_at)+".":"estará disponible para ella al guardar."),tone:"message",confirmLabel:entry.reveal_at&&Date.parse(entry.reveal_at)>now?"Programar carta":"Publicar carta",cancelLabel:"Seguir escribiendo"}))return;
   const normalized={...entry,...payload(entry),title:entry.title.trim()};
   if(demoEnabled){const previous=entries.find(x=>x.id===entry.id);if(!canWrite(entry.kind,role)||previous&&!(canEdit(previous,role,uid)||editor.review&&proposalReviewStatuses(previous,uid).includes(entry.status)))throw Error("No tienes permiso.");const effective=editor.review&&previous?{...previous,status:entry.status,review_note:entry.review_note}:normalized;persist([{...effective,updated_at:new Date().toISOString(),updated_by:uid},...entries.filter(x=>x.id!==entry.id)]);}
   else {const res=await fetch("/api/records",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(normalized)});const data=await res.json();if(!res.ok)throw Error(data.error);await load(token);}
   setEditor(null);void dialogs.inform({title:entry.kind==="proposal"&&!editor.review?"¡Un nuevo plan juntos!":entry.kind==="letter"?(entry.shared?"Carta preparada con amor":"Carta guardada para ti"):"Guardado con cariño",message:entry.kind==="proposal"?(!editor.review?"Tu propuesta ya está en nuestro espacio.":"Tu respuesta quedó guardada."):entry.kind==="letter"?(entry.shared&&entry.reveal_at&&Date.parse(entry.reveal_at)>now?"Tu carta espera el momento de abrirse.":entry.shared?"Tu carta ya está disponible para ella.":"El borrador sigue siendo privado."):"Los cambios se guardaron correctamente.",tone:"success",confirmLabel:"Qué bonito"});
  }catch(e){setError(e instanceof Error?e.message:"No se pudo guardar.");}finally{setBusy(false);}
 }
 async function remove(entry:Entry){
  if(!await dialogs.confirm({title:"¿Dejamos ir este momento?",message:"Vas a eliminar «"+entry.title+"».",detail:"Esta acción es permanente y no puede deshacerse.",tone:"danger",confirmLabel:"Sí, eliminar",cancelLabel:"Conservar"}))return;
  setError("");try{
   if(demoEnabled) persist(entries.filter(x=>x.id!==entry.id&&x.parent_id!==entry.id));
   else{const res=await fetch("/api/records?id="+encodeURIComponent(entry.id),{method:"DELETE",headers:{Authorization:"Bearer "+token}});if(!res.ok)throw Error("No se pudo eliminar.");await load(token);}
   setActive(null);void dialogs.inform({title:"Eliminado con cuidado",message:"El registro ya no aparece en nuestro espacio.",tone:"success",confirmLabel:"Entendido"});
  }catch(e){setError(e instanceof Error?e.message:"No se pudo eliminar.");}
 }
 const visible=entries.filter(e=>canRead(e,role,now));
 const pendingLetters=(demoEnabled||role==="admin"?scheduledLetters(entries,now):letterSchedule.filter(item=>!entries.some(e=>e.id===item.id&&canRead(e,role,now)))).sort((a,b)=>Date.parse(a.reveal_at)-Date.parse(b.reveal_at));
 const newYearLetters=availableNewYearLetters(visible,now);
 const autoLetter=newYearLetters.find(e=>canAutoCelebrate(e,now));
 const latestOpenLetter=visible.filter(e=>e.kind==="letter"&&e.shared&&(!e.reveal_at||Date.parse(e.reveal_at)<=now)).sort((a,b)=>Date.parse(b.reveal_at||b.created_at)-Date.parse(a.reveal_at||a.created_at))[0];
 const dueLetter=pendingLetters.find(item=>Date.parse(item.reveal_at)<=now);
 useEffect(()=>{
  if(demoEnabled||role!=="partner"||!token||!dueLetter||lastUnlock.current===dueLetter.id+dueLetter.reveal_at)return;
  lastUnlock.current=dueLetter.id+dueLetter.reveal_at;
  void load(token).catch(()=>{});
 },[dueLetter?.id,dueLetter?.reveal_at,role,token]);
 function refreshLetters(){if(token&&!demoEnabled)void load(token).catch(e=>setError(e.message));}
 useEffect(()=>{
  const update=()=>setPageVisible(!document.hidden);update();document.addEventListener("visibilitychange",update);return()=>document.removeEventListener("visibilitychange",update);
 },[]);
 function rememberCelebration(e:Entry){
  const key=celebrationKey(uid,e);seenCelebrations.current.add(key);try{localStorage.setItem(key,"1");}catch{}
 }
 function showLetter(e:Entry){
  if(role==="partner"&&e.kind==="letter"&&newYearOfLetter(e)!==null&&e.shared&&canRead(e,role,now)){rememberCelebration(e);setActive(null);setCelebration({entry:e,preview:false});}
  else setActive(e);
 }
 function previewCelebration(e?:Entry){
  if(role!=="admin")return;
  const sample={...blank("letter"),...makeLetter("newyear",name,now),owner:uid};
  setCelebration({entry:e||sample,preview:true});
 }
 useEffect(()=>{
  if(!ready||role!=="partner"||!(demoEnabled?!demoAccess:authorized&&!forceLogin&&!!token)||!autoLetter||!pageVisible||celebration||editor||active||menu||dialogs.isOpen)return;
  const key=celebrationKey(uid,autoLetter);
  if(seenCelebrations.current.has(key))return;
  try{if(localStorage.getItem(key)==="1"){seenCelebrations.current.add(key);return;}}catch{}
  rememberCelebration(autoLetter);setCelebration({entry:autoLetter,preview:false});
 },[ready,role,demoAccess,authorized,forceLogin,token,autoLetter?.id,autoLetter?.reveal_at,pageVisible,celebration,editor,active,menu,uid,dialogs.isOpen]);


 const released=visible.filter(e=>isPlan(e)&&e.shared&&(!e.reveal_at||Date.parse(e.reveal_at)<=now));
 const upcoming=released.filter(e=>e.event_date&&Date.parse(e.event_date)>=now&&isConfirmedPlan(e)).sort((a,b)=>Date.parse(a.event_date!)-Date.parse(b.event_date!));
 const next=upcoming[0];
 const settings=visible.find(e=>e.kind==="settings");
 const name=settings?.title||"Mi amor";

 const countdown=next?.event_date?Math.max(0,Math.floor((Date.parse(next.event_date)-now)/1000)):0;
 const remaining=[Math.floor(countdown/86400),Math.floor(countdown%86400/3600),Math.floor(countdown%3600/60)];
 const editable=(e:Entry)=>canEdit(e,role,uid);
 const pending=visible.filter(e=>e.kind==="proposal"&&e.owner!==uid&&e.status==="pending").length;
 const notifications=notificationState.uid===uid?notificationState.items:[];
 const unread=notifications.filter(n=>!n.read).length;
 const notifUser=useRef(uid);notifUser.current=uid;
 const notificationSession=demoEnabled?!demoAccess:authorized&&!!token&&!forceLogin;
 async function refreshNotifications(ids?:string[]){
  if(!notificationSession)return;const user=uid,n=++notificationSeq.current;setNotificationBusy(true);
  try{let items:Notice[];
   if(demoEnabled){const key="nuestro2027-notifications-v22:"+user;let reads:string[]=[];try{reads=JSON.parse(localStorage.getItem(key)||"[]");}catch{}if(ids?.length){reads=[...new Set([...reads,...ids])];localStorage.setItem(key,JSON.stringify(reads));}items=demoNotices(entries,demoState(role==="admin"),role,user,now||Date.now(),reads);}
   else{const res=await fetch("/api/notifications",{method:ids?"POST":"GET",headers:{Authorization:"Bearer "+token,...(ids?{"Content-Type":"application/json"}:{})},...(ids?{body:JSON.stringify({ids})}:{}),cache:"no-store"});const body=await res.json();if(!res.ok)throw Error(body.error);items=body;}
   if(notificationSeq.current===n&&notifUser.current===user){setNotificationState({uid:user,items});setNotificationError("");}
  }catch(e){if(notificationSeq.current===n&&notifUser.current===user)setNotificationError(e instanceof Error?e.message:"No se pudieron cargar las novedades.");}
  finally{if(notificationSeq.current===n)setNotificationBusy(false);}
 }
 const noticeRefresh=useRef(refreshNotifications);noticeRefresh.current=refreshNotifications;
 useEffect(()=>{if(!notificationSession)return;void noticeRefresh.current();const timer=setInterval(()=>void noticeRefresh.current(),15000);const focus=()=>void noticeRefresh.current();window.addEventListener("focus",focus);window.addEventListener("our-games-changed",focus);return()=>{notificationSeq.current++;clearInterval(timer);window.removeEventListener("focus",focus);window.removeEventListener("our-games-changed",focus);};},[notificationSession,uid,token]);
 useEffect(()=>{if(notificationSession)void noticeRefresh.current();},[entries,section,notificationSession]);
 function openNotification(n:Notice){if(!n.read)void refreshNotifications([n.id]);if(["games","rewards","requests"].includes(n.section)){move("games");setGameDestination({tab:n.section,target:n.target,key:Date.now()});return;}move(n.section);const e=visible.find(e=>e.id===n.target);if(e&&e.kind!=="response"){showLetter(e);}else if(e?.kind==="response"&&e.parent_id){const parent=visible.find(x=>x.id===e.parent_id);if(parent)setActive(parent);}}
 const currentSection=section==="admin"&&role!=="admin"?"home":section;
 const themeButton=<button className="icon-button theme-toggle" aria-label={dark?"Activar modo claro":"Activar modo oscuro"} title={dark?"Modo claro":"Modo oscuro"} onClick={()=>setTheme(dark?"light":"dark")}>{dark?<Sun size={20}/>:<Moon size={20}/>}</button>;

 function respond(e:Entry){
  const previous=visible.find(x=>x.kind==="response"&&x.parent_id===e.id&&x.owner===uid);
  setEditor({entry:previous||{...blank("response"),title:"Respuesta a "+e.title,parent_id:e.id,owner:uid},response:true});
 }
 function photoSource(path:string) {return signed[path]||((/^https?:\/\//i.test(path)||(/^data:image\/(jpeg|png|webp);base64,/.test(path)&&demoEnabled))?path:"");}
 function picture(entry:Entry) {const photos=entryPhotos(entry);const src=photoSource(photos[0]||"");return src?<button type="button" className="entry-photo-button" aria-label={"Ver fotos de "+entry.title} onClick={()=>setActive(entry)}><img className="entry-image" src={src} alt={entry.title} loading="lazy" referrerPolicy="no-referrer"/>{photos.length>1&&<span className="photo-count"><Images size={14}/> {photos.length} fotos</span>}</button>:null;}
 function gallery(entry:Entry){return <PhotoGallery key={entry.id} title={entry.title} sources={entryPhotos(entry).map(photoSource).filter(Boolean)}/>;}
 function locationFields(){if(!editor)return null;return <div className="location-editor"><h3><MapPin size={18}/> Ubicación</h3><label>Dirección (opcional)<input maxLength={500} placeholder="Calle, zona, ciudad o coordenadas" value={editor.entry.address||""} onChange={e=>change({address:e.target.value})}/></label><label>Enlace de Google Maps (opcional)<input type="url" maxLength={2048} placeholder="https://maps.app.goo.gl/…" value={editor.entry.map_url||""} onChange={e=>change({map_url:e.target.value})}/><small>Abre el lugar en Maps, pulsa Compartir y copia el enlace.</small></label>{validMapsUrl(editor.entry.map_url||"")&&mapLinks(editor.entry).map&&<a className="map-action" href={mapLinks(editor.entry).map} target="_blank" rel="noreferrer"><MapPin size={16}/> Comprobar ubicación</a>}</div>;}

 function itemCard(e:Entry) {
  const locked=!!e.reveal_at&&Date.parse(e.reveal_at)>now;
  const kindLabel=labels[e.kind];
  const reply=visible.find(x=>x.kind==="response"&&x.parent_id===e.id);
  return <article className="entry" key={e.id}>
   {picture(e)}
   <div className="entry-content">
    <div className="entry-meta"><span>{kindLabel}</span>{e.kind==="proposal"&&<><span className={"proposal-status "+e.status}>{proposalStatuses[e.status]||e.status}</span><span>{e.owner===uid?"Mi propuesta":"De mi pareja"}</span></>}{locked&&<span><LockKeyhole size={12}/> Programado</span>}{!e.shared&&<span><LockKeyhole size={12}/> Privado</span>}</div>
    <h3>{e.title}</h3>
    {e.event_date&&<small><CalendarDays size={14}/>{dateLabel(e.event_date)}</small>}
    {e.place&&<small><MapPin size={14}/>{e.place}</small>}{e.address&&<small className="entry-address">{e.address}</small>}<LocationLinks entry={e} compact/>
    {e.body&&e.kind!=="letter"&&<p className="clamp">{e.body}</p>}{e.kind==="proposal"&&e.review_note&&<p className="review-note"><MessageCircle size={14}/> {e.review_note}</p>}
    {e.kind==="budget"&&<strong>{fmtMoney(Number(e.amount))}</strong>}
    {reply&&<small className="reply"><Check size={14}/>{choices.find(c=>c[0]===reply.status)?.[1]||"Respuesta recibida"}</small>}
    <div className="actions">
     <button className="secondary" onClick={()=>showLetter(e)}>Ver detalle <ChevronRight size={16}/></button>{canReviewProposal(e,uid)&&<button className="primary" onClick={()=>editEntry(e)}>{e.status==="confirmed"?"Actualizar cita":"Responder"}</button>}
     {editable(e)&&<><button className="icon-button" aria-label="Editar" onClick={()=>editEntry(e)}><Pencil size={17}/></button><button className="icon-button" aria-label="Eliminar" onClick={()=>remove(e)}><Trash2 size={17}/></button></>}
    </div>
   </div>
  </article>;
 }
 function collection(kind:Kind, list=visible.filter(e=>e.kind===kind)){
  const filtered=list.filter(e=>(!search.trim()||[e.title,e.place,e.body,e.address||""].some(x=>x.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())))&&(filter==="all"||(kind==="proposal"?e.status===filter:filter==="upcoming"?!!e.event_date&&Date.parse(e.event_date)>=now&&isConfirmedPlan(e):filter==="completed"?e.status==="completed":true)));

  return <><div className="section-head"><div><h1>{kind==="budget"?"Preparativos privados":sections.find(s=>s.id===kind)?.label||labels[kind]}</h1><p>{kind==="proposal"&&role==="partner"?"Propón un restaurante, paseo o experiencia y decidan juntos.":descriptions[kind]}</p></div>{(kind==="experience"||canWrite(kind,role))&&<button className="primary" onClick={()=>newEntry(kind)}><Plus size={18}/> {kind==="experience"?(role==="partner"?"Proponer cita":"Nueva cita"):kind==="proposal"?"Proponer cita":kind==="memory"?"Subir recuerdo":"Nuevo"}</button>}</div>
  <div className="collection-tools"><label className="search-box"><Search size={18}/><input aria-label="Buscar" placeholder="Buscar por título o lugar" value={search} onChange={e=>setSearch(e.target.value)}/></label>{(kind==="proposal"||kind==="experience")&&<select aria-label="Filtrar estado" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todos los estados</option>{kind==="proposal"?Object.entries(proposalStatuses).map(([v,l])=><option key={v} value={v}>{l}</option>):<><option value="upcoming">Próximas</option><option value="completed">Realizadas</option></>}</select>}<span className="result-count">{filtered.length} {filtered.length===1?"resultado":"resultados"}</span></div>
  {filtered.length?<div className="cards">{filtered.map(itemCard)}</div>:<div className="empty"><Heart size={34}/><h3>{list.length?"No hay coincidencias":kind==="proposal"?"Aún no hay propuestas":"Aún no hay "+labels[kind].toLowerCase()+"s"}</h3><p>{list.length?"Prueba con otro filtro o cambia tu búsqueda.":kind==="proposal"?"Las nuevas ideas para compartir aparecerán aquí.":"Los mejores recuerdos empiezan con un pequeño plan."}</p></div>}</>;
 }
 if(!ready)return <main className="welcome"><Heart className="pulse"/><h1>Un momento para nosotros…</h1></main>;
 if(!demoEnabled&&!configured)return <main className="welcome"><Heart/><h1>Nuestro 2027</h1><p>Configura Supabase o activa el modo de demostración local según el README.</p></main>;
 if((demoEnabled&&demoAccess)||(!demoEnabled&&(!token||forceLogin)))return <AccessScreen password={password} onPassword={value=>{setPassword(value);if(error)setError("");}} onSubmit={login} busy={busy} error={error} themeButton={themeButton} demo={demoEnabled} retrySeconds={Math.max(0,Math.ceil((retryUntil-now)/1000))}/>;
 if(!demoEnabled&&!authorized)return <main className="welcome"><LockKeyhole/><h1>Acceso privado</h1><p>{error||"Verificando que perteneces a nuestro espacio…"}</p><button className="secondary" onClick={logout}>Volver al inicio de sesión</button></main>;
 return <div className={"app-shell"+(collapsed?" sidebar-collapsed":"")}>
  <header><div className="header-left"><button className="icon-button desktop-toggle" onClick={toggleSidebar} aria-label={collapsed?"Expandir navegación":"Contraer navegación"} title={collapsed?"Expandir menú":"Contraer menú"}>{collapsed?<PanelLeftOpen size={21}/>:<PanelLeftClose size={21}/>}</button><button className="brand" onClick={()=>move("home")}><Heart fill="currentColor" size={21}/><span>Nuestro <em>2027</em></span></button><span className="header-divider"/><span className="crumb">{sections.find(s=>s.id===currentSection)?.label}</span></div><div className="header-right">{demoEnabled&&<select aria-label="Vista de demostración" value={role} onChange={e=>{const r=e.target.value as Role;setRole(r);setCelebration(null);setUid("demo-"+r);try{sessionStorage.setItem(DEMO_SESSION,r);}catch{}setEditor(null);setNotice("");setError("");move("home");}}><option value="admin">Demo · Tú</option><option value="partner">Demo · Ella</option></select>}{themeButton}<button className="icon-button bell-button" aria-label="Notificaciones" onClick={()=>move("notifications")}><Bell size={21}/>{unread>0&&<span className="notification-number">{unread>99?"99+":unread}</span>}</button><button className="icon-button menu-toggle" onClick={()=>setMenu(!menu)} aria-label={menu?"Cerrar menú":"Abrir menú"} aria-expanded={menu}>{menu?<X/>:<Menu/>}</button></div></header>
  {menu&&<button className="drawer-backdrop" aria-label="Cerrar navegación" onClick={()=>setMenu(false)}/>}
  <aside className={menu?"side open":"side"} aria-label="Navegación principal"><div className="side-intro"><div className="avatar"><Heart size={19} fill="currentColor"/></div><div className="side-profile"><strong>{role==="admin"?"Patricio":name}</strong><span>{role==="admin"?"Tu espacio privado":"Nuestro espacio"}</span></div></div>
   <div className="nav-scroll">{navigationGroups.map(group=>{const items=sections.filter(s=>group.ids.includes(s.id)&&(s.id!=="admin"||role==="admin"));return items.length?<div className="nav-group" key={group.name}><span className="nav-group-title">{group.name}</span>{group.ids.map(id=>items.find(s=>s.id===id)).filter((s):s is typeof sections[number]=>!!s).map(s=><button key={s.id} title={s.label} aria-current={currentSection===s.id?"page":undefined} className={currentSection===s.id?"nav active":"nav"} onClick={()=>move(s.id)}><s.icon size={18}/><span className="nav-label">{s.label}</span>{s.id==="proposal"&&pending>0&&<span className="nav-count">{pending}</span>}{s.id==="notifications"&&unread>0&&<span className="nav-count">{unread}</span>}</button>)}</div>:null;})}</div>
   <div className="side-footer"><div className="theme-picker" aria-label="Tema de color">{([["light",Sun,"Claro"],["dark",Moon,"Oscuro"],["system",Monitor,"Sistema"]] as const).map(([value,Icon,label])=><button key={value} title={label} aria-label={"Tema "+label.toLowerCase()} aria-pressed={theme===value} className={theme===value?"selected":""} onClick={()=>setTheme(value)}><Icon size={16}/></button>)}</div>{!demoEnabled&&<button className="nav" title="Cerrar sesión" onClick={logout}><LogOut size={18}/><span className="nav-label">Cerrar sesión</span></button>}<small className="version">Nuestro 2027 · V2.2</small></div>
  </aside>
  <main className="main">
   {demoEnabled&&<div className="demo-note">Vista de demostración local · los cambios se guardan solo en este navegador. <button className="demo-access-link" onClick={previewAccess}><LockKeyhole size={14}/> Probar acceso romántico</button></div>}
   {error&&!editor&&<div className="error" role="alert">{error}<button aria-label="Cerrar error" onClick={()=>setError("")}><X size={16}/></button></div>}
   {notice&&<div className="toast" role="status"><Check size={16}/>{notice}<button aria-label="Cerrar aviso" onClick={()=>setNotice("")}><X size={16}/></button></div>}
   {currentSection==="home"&&<>
    {now>0&&<AnniversaryStory frames={memoryStoryEntries(visible,now).flatMap(entry=>entryPhotos(entry).map(path=>({key:entry.id+":"+path,src:photoSource(path),entry}))).filter(frame=>frame.src).slice(0,30)} now={now} start={settings?.event_date} name={name} onAdd={()=>newEntry("memory")} onAlbum={()=>move("memory")} onOpen={setActive} onSettings={role==="admin"?()=>settings?setEditor({entry:settings}):newEntry("settings",{title:"Mi amor"}):undefined} suspended={!!editor||!!active||!!celebration||menu}/>}
    {pendingLetters.length>0&&<SealedLetter item={pendingLetters[0]} now={now} compact onView={()=>move("letter")} onRefresh={refreshLetters}/>}
    {latestOpenLetter&&<div className="letter-ready"><div className="letter-newyear-icon"><Mail size={28}/></div><div><h3>Una carta está lista para ti</h3><p>{latestOpenLetter.title}</p></div><button className="primary" onClick={()=>showLetter(latestOpenLetter)}>Abrir carta <Heart size={17}/></button></div>}
    {newYearLetters[0]&&role==="partner"&&newYearLetters[0].id!==latestOpenLetter?.id&&<div className="letter-ready"><div className="letter-newyear-icon"><Sparkles size={27}/></div><div><h3>El inicio de nuestro {newYearOfLetter(newYearLetters[0])}</h3><p>Revive nuestra sorpresa de Año Nuevo.</p></div><button className="primary" onClick={()=>showLetter(newYearLetters[0])}>Ver celebración <Heart size={17}/></button></div>}
    <div className="game-home-callout"><div className="game-kind-icon"><Gamepad2 size={30}/></div><div><h3>{role==="admin"?"Prepara los juegos de ella":"¿Un antojito, mi amor?"}</h3><p>{role==="admin"?"Crea retos, vales y sorpréndela.":"Juega, gana corazones o envíame un pedido."}</p></div><button className="primary" onClick={()=>move("games")}>{role==="admin"?"Gestionar juegos":"Jugar"} <ChevronRight size={16}/></button></div>
    <div className="hero home-secondary-hero"><div className="hero-decoration"><Heart size={130} strokeWidth={.5}/><Sparkles size={46}/></div><span className="eyebrow">Un año para nosotros</span><h1>La vida es más bonita<br/> <em>contigo.</em></h1><p>{settings?.body||"Doce meses, mil recuerdos y muchas razones para volver a elegirnos."}</p><div className="hero-actions"><button className="hero-button" onClick={()=>move("calendar")}>Descubre nuestro año <ChevronRight size={18}/></button><button className="hero-outline" onClick={()=>newEntry("experience")}><Plus size={17}/>{role==="partner"?"Proponer una cita":"Crear sorpresa"}</button></div></div>
    <div className="section-head"><div><span className="eyebrow">Lo que viene</span><h2>Nuestra próxima cita</h2></div><button className="text-button" onClick={()=>move("experience")}>Ver citas <ChevronRight size={16}/></button></div>
    {next?<div className="next-card"><div className="next-art">{picture(next)||<div className="art-heart"><CalendarHeart size={54} strokeWidth={1.2}/></div>}</div><div className="next-info"><span className="eyebrow">{next.kind==="proposal"?"Un plan de los dos":"Una sorpresa para ti"}</span><h2>{next.title}</h2><p>{dateLabel(next.event_date)}</p><div className="countdown">{remaining.map((v,i)=><div key={i}><strong>{String(v).padStart(2,"0")}</strong><small>{["Días","Horas","Minutos"][i]}</small></div>)}</div><button className="primary" onClick={()=>setActive(next)}>Descubrir nuestra cita <Heart size={17}/></button><LocationLinks entry={next} compact/></div></div>:<div className="empty"><Gift size={35}/><h3>Pronto, una nueva sorpresa</h3><p>Las sorpresas se revelarán cuando llegue el momento.</p></div>}
    <div className="section-head"><h2>Pequeños universos</h2></div><div className="quick-grid">{sections.filter(x=>["wish","memory","letter","gift"].includes(x.id)).map(s=><button key={s.id} onClick={()=>move(s.id)}><s.icon size={26}/><strong>{s.label}</strong><ChevronRight size={15}/></button>)}</div>
   </>}
   {currentSection==="calendar"&&<><div className="section-head"><div><span className="eyebrow">Doce meses, mil recuerdos</span><h1>Nuestro calendario</h1></div><select aria-label="Año" value={year} onChange={e=>{setYear(Number(e.target.value));setMonth(null);}}>{[2026,2027,2028,2029,2030,...Array.from(new Set(visible.filter(e=>e.event_date).map(e=>monthInBolivia(e.event_date!).year))).filter(y=>y<2026||y>2030)].sort().map(y=><option key={y}>{y}</option>)}</select></div><div className="month-grid">{months.map((m,i)=>{const items=visible.filter(e=>isPlan(e)&&!(e.kind==="proposal"&&["declined","cancelled"].includes(e.status))&&e.event_date&&monthInBolivia(e.event_date).year===year&&monthInBolivia(e.event_date).month===i);return <button key={m} className={"month "+(month===i?"selected":"")} onClick={()=>setMonth(i)}>{items.length?<Gift size={25}/>:<LockKeyhole size={23}/>}<strong>{m}</strong><small>{items.length?items.length+" plan(es)":"Sorpresa"}</small></button>;})}</div>{month!==null&&<><div className="section-head"><h2>{months[month]}</h2><button className="primary" onClick={()=>newEntry("experience",{event_date:new Date(Date.UTC(year,month,15,23)).toISOString()})}><Plus size={16}/> {role==="partner"?"Proponer cita":"Nueva cita"}</button></div><div className="cards">{visible.filter(e=>isPlan(e)&&!(e.kind==="proposal"&&["declined","cancelled"].includes(e.status))&&e.event_date&&monthInBolivia(e.event_date).year===year&&monthInBolivia(e.event_date).month===month).map(itemCard)}</div>{!visible.some(e=>isPlan(e)&&!(e.kind==="proposal"&&["declined","cancelled"].includes(e.status))&&e.event_date&&monthInBolivia(e.event_date).year===year&&monthInBolivia(e.event_date).month===month)&&<div className="empty">Todavía no hay una sorpresa disponible.</div>}</>}</>}
   {["experience","proposal","wish","memory","gift","history","message"].includes(currentSection)&&collection(currentSection as Kind,currentSection==="experience"?visible.filter(e=>e.kind==="experience"||(e.kind==="proposal"&&["confirmed","completed"].includes(e.status))):undefined)}
   {currentSection==="games"&&<GamesHub key={uid} role={role} token={token} demo={demoEnabled} now={now} destination={gameDestination}/>}
   {currentSection==="letter"&&<LetterCollection entries={visible.filter(e=>e.kind==="letter")} schedule={pendingLetters} now={now} admin={role==="admin"} onNew={()=>newEntry("letter",{shared:false})} onNewYear={()=>newEntry("letter",makeLetter("newyear",name,now))} onOpen={showLetter} onEdit={editEntry} onDelete={remove} onRefresh={refreshLetters} onPreviewCelebration={previewCelebration} migrationMissing={!letterScheduleAvailable}/>}
   {currentSection==="notifications"&&<><NotificationCenter items={notifications} error={notificationError} loading={notificationBusy} onRead={ids=>void refreshNotifications(ids)} onOpen={openNotification} onRefresh={()=>void refreshNotifications()}/></>}
   {currentSection==="summary"&&<><div className="section-head"><div><h1>Un año para recordar</h1><p>Todo lo que hemos construido juntos.</p></div><select aria-label="Año del resumen" value={year} onChange={e=>setYear(Number(e.target.value))}>{[2026,2027,2028,2029,2030].map(y=><option key={y}>{y}</option>)}</select></div><div className="quick-grid">{[["experience","Citas realizadas"],["memory","Recuerdos"],["letter","Cartas"],["wish","Deseos"]].map(([k,l])=><div className="stat" key={k}><strong>{visible.filter(e=>(k==="experience"?isPlan(e)&&e.status==="completed":e.kind===k)&&monthInBolivia(e.event_date||e.created_at).year===year).length}</strong><span>{l}</span></div>)}</div><div className="section-head"><h2>Nuestros momentos</h2></div><div className="cards">{visible.filter(e=>(e.kind==="memory"||e.kind==="history")&&monthInBolivia(e.event_date||e.created_at).year===year).map(itemCard)}</div>{!visible.some(e=>(e.kind==="memory"||e.kind==="history")&&monthInBolivia(e.event_date||e.created_at).year===year)&&<div className="empty"><Images size={32}/><h3>Un año por llenar de recuerdos</h3><p>Los momentos que guarden aparecerán aquí.</p><button className="secondary" onClick={()=>newEntry("memory")}><Plus size={16}/> Agregar recuerdo</button></div>}</>}
   {currentSection==="admin"&&role==="admin"&&<><div className="section-head"><div><h1>Preparando sorpresas</h1><p>Tu espacio privado de planificación.</p></div></div><div className="quick-grid">{(["experience","letter","gift","history","budget"] as Kind[]).map(k=><button key={k} onClick={()=>newEntry(k)}><Plus size={23}/><strong>Crear {labels[k].toLowerCase()}</strong></button>)}<button onClick={()=>settings?setEditor({entry:settings}):newEntry("settings")}><Settings size={23}/><strong>Personalizar pareja</strong></button></div><div className="section-head"><h2>Presupuesto privado</h2><strong className="money">{fmtMoney(visible.filter(e=>e.kind==="budget").reduce((s,e)=>s+Number(e.amount),0))}</strong></div><div className="cards">{visible.filter(e=>e.kind==="budget").map(itemCard)}</div><div className="section-head"><h2>Propuestas de tu pareja</h2><button className="text-button" onClick={()=>move("proposal")}>Ver todas <ChevronRight size={16}/></button></div><div className="cards">{visible.filter(e=>e.kind==="proposal"&&e.owner!==uid&&e.status==="pending").map(itemCard)}</div><div className="section-head"><h2>Respuestas y sugerencias</h2></div><div className="cards">{visible.filter(e=>e.kind==="response"||e.kind==="wish").map(itemCard)}</div><div className="section-head"><h2>Próximas publicaciones</h2></div><div className="cards">{visible.filter(e=>e.reveal_at&&Date.parse(e.reveal_at)>now).map(itemCard)}</div></>}
   <footer>Hecho con amor <Heart size={13} fill="currentColor"/></footer>
  </main>
  <nav className="bottom-nav" aria-label="Navegación móvil">{["home","experience","calendar","games"].map(id=>sections.find(s=>s.id===id)!).map(s=><button key={s.id} onClick={()=>move(s.id)} aria-current={currentSection===s.id?"page":undefined} className={currentSection===s.id&&!menu?"active":""}><s.icon size={21}/><span>{s.id==="games"?"Juegos":s.label}</span></button>)}<button onClick={()=>setMenu(!menu)} aria-expanded={menu} className={menu||!["home","experience","calendar","games"].includes(currentSection)?"active":""}><Menu size={21}/><span>Más</span></button></nav>
  {celebration&&<NewYearCelebration key={celebration.entry.id+":"+celebration.preview} entry={celebration.entry} name={name} preview={celebration.preview} onClose={()=>setCelebration(null)}/>}
  {active&&<div className="overlay" onClick={()=>setActive(null)}><section className="modal" role="dialog" aria-modal="true" aria-label="Detalle" onClick={e=>e.stopPropagation()}><button className="close" aria-label="Cerrar" onClick={()=>setActive(null)}><X/></button>{active.kind==="letter"?<LetterPaper entry={active}/>:<>{gallery(active)}<span className="eyebrow">{labels[active.kind]}</span><h2>{active.title}</h2>{active.event_date&&<p>{dateLabel(active.event_date)}</p>}<LocationLinks entry={active}/><p className="preserve">{active.body}</p></>}{active.kind==="proposal"&&<><span className={"status-pill "+active.status}>{proposalStatuses[active.status]}</span>{active.review_note&&<div className="review-note"><strong>Respuesta</strong><p className="preserve">{active.review_note}</p></div>}{(editable(active)||canReviewProposal(active,uid))&&<button className="primary wide" onClick={()=>{editEntry(active);setActive(null);}}>{canReviewProposal(active,uid)?"Responder / actualizar propuesta":"Editar y reenviar propuesta"} <Send size={16}/></button>}</>}{active.kind==="response"&&<p>{choices.find(c=>c[0]===active.status)?.[1]}</p>}{active.kind==="budget"&&<strong>{fmtMoney(active.amount)}</strong>}{active.kind==="experience"&&role==="partner"&&<button className="primary wide" onClick={()=>{respond(active);setActive(null);}}>Responder a esta cita <Heart size={16}/></button>}{active.kind==="experience"&&role==="admin"&&<button className="secondary wide" onClick={()=>{setEditor({entry:{...active,status:"completed"}});setActive(null);}}>Marcar realizada</button>}</section></div>}
  {editor&&<div className="overlay" onClick={()=>{if(!busy&&!loadingPhoto)setEditor(null);}}><section className="modal" role="dialog" aria-modal="true" aria-label="Editar registro" onClick={e=>e.stopPropagation()}><button className="close" aria-label="Cerrar" disabled={busy||loadingPhoto} onClick={()=>setEditor(null)}><X/></button><span className="eyebrow">{editor.response?"Tu opinión importa":editor.review?"Propuesta de pareja":"Nuestro espacio"}</span><h2>{editor.response?"¿Qué te parece este plan?":editor.review?"Responder propuesta":editor.entry.kind==="proposal"?"Propón una cita":labels[editor.entry.kind]}</h2><form onSubmit={save}>
   {editor.entry.kind==="letter"?<LetterComposer entry={editor.entry} now={now} name={name} onChange={change} onPreviewCelebration={()=>previewCelebration(editor.entry)}/>:<>{editor.review?<><div className="review-note"><strong>{editor.entry.title}</strong><p>{dateLabel(editor.entry.event_date)} · {editor.entry.place}</p><p className="preserve">{editor.entry.body}</p>{gallery(editor.entry)}<LocationLinks entry={editor.entry}/></div><label>Tu respuesta<select value={editor.entry.status} onChange={e=>change({status:e.target.value})}>{proposalReviewStatuses(entries.find(x=>x.id===editor.entry.id)||editor.entry,uid).map(v=><option key={v} value={v}>{proposalStatuses[v]}</option>)}</select></label><label>Mensaje / alternativa (opcional)<textarea value={editor.entry.review_note||""} maxLength={2000} rows={4} placeholder="Puedes sugerir otro lugar o fecha..." onChange={e=>change({review_note:e.target.value})}/></label></>:<>{editor.response?<><div className="choice-list">{choices.map(([v,l])=><button type="button" className={editor.entry.status===v?"choice selected":"choice"} key={v} onClick={()=>change({status:v})}>{l}{editor.entry.status===v&&<Check size={18}/>}</button>)}</div>{editor.entry.status==="place"&&<label>Lugar que recomiendas<input required value={editor.entry.place} onChange={e=>change({place:e.target.value})}/></label>}{editor.entry.status==="date"&&<label>Fecha alternativa (Bolivia)<input required type="datetime-local" value={localInput(editor.entry.event_date)} onChange={e=>change({event_date:fromLocalInput(e.target.value)})}/></label>}</>:<label>{editor.entry.kind==="settings"?"Nombre cariñoso de ella":"Título"}<input maxLength={120} required value={editor.entry.title} onChange={e=>change({title:e.target.value})}/></label>}
   {editor.entry.kind==="experience"&&<label>Modo sorpresa<select value={editor.entry.mode} onChange={e=>change({mode:e.target.value as Entry["mode"]})}><option value="full">Mostrar todos los detalles</option><option value="clue">Mostrar una pista</option><option value="date">Solo mostrar fecha</option></select><small>Para detalles secretos usa los preparativos privados.</small></label>}
   {(!editor.response&&["experience","proposal","wish","memory","history","budget"].includes(editor.entry.kind)&&editor.entry.mode==="full")&&<label>Lugar / restaurante / tour<input required={editor.entry.kind==="proposal"} placeholder={editor.entry.kind==="proposal"?"Ej. un restaurante, café o paseo":undefined} value={editor.entry.place} onChange={e=>change({place:e.target.value})}/></label>}
   {((editor.response&&editor.entry.status==="place")||(!editor.response&&["experience","proposal","wish","memory","history","budget"].includes(editor.entry.kind)&&editor.entry.mode==="full"))&&locationFields()}
   {(!editor.response&&["experience","proposal","memory","history","settings","budget"].includes(editor.entry.kind))&&<label>{editor.entry.kind==="settings"?"Fecha en que empezó nuestra historia":"Fecha y hora (Bolivia)"}<input required={editor.entry.kind==="proposal"} type="datetime-local" value={localInput(editor.entry.event_date)} onChange={e=>change({event_date:fromLocalInput(e.target.value)})}/></label>}
   {editor.entry.mode!=="date"&&<label>{editor.entry.kind==="experience"&&editor.entry.mode==="clue"?"Pista":"Mensaje / descripción"}<textarea maxLength={5000} rows={4} value={editor.entry.body} onChange={e=>change({body:e.target.value})}/></label>}
   {!editor.response&&editor.entry.mode==="full"&&["memory","experience","proposal","gift","history","wish"].includes(editor.entry.kind)&&<div className="photo-editor"><h3><Camera size={18}/> {editor.entry.kind==="memory"?"Fotos del recuerdo":"Fotos del lugar"} <small>{entryPhotos(editor.entry).length}/{MAX_PHOTOS}</small></h3><div className="photo-edit-grid">{entryPhotos(editor.entry).map((path,i)=><div className="photo-edit-tile" key={path}><PhotoPreview src={photoSource(path)}/><button type="button" className="photo-remove" aria-label={"Quitar foto "+(i+1)} disabled={loadingPhoto} onClick={()=>change(photoPatch(entryPhotos(editor.entry).filter(p=>p!==path)))}><X size={15}/></button>{i===0?<span className="cover-label">Portada</span>:<button type="button" className="cover-label" disabled={loadingPhoto} onClick={()=>change(photoPatch([path,...entryPhotos(editor.entry).filter(p=>p!==path)]))}>Hacer portada</button>}</div>)}</div>{entryPhotos(editor.entry).length<MAX_PHOTOS&&<label className="photo-upload"><Camera size={22}/><strong>{loadingPhoto?"Subiendo fotos…":"Agregar fotos"}</strong><small>Galería o cámara · JPG, PNG, WebP · {demoEnabled?"350 KB":"5 MB"} por foto · reducción automática si pesa más</small><input type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Agregar fotos" disabled={loadingPhoto||busy} onChange={e=>{const files=Array.from(e.target.files||[]);e.target.value="";if(files.length)void upload(files);}}/></label>}</div>}

   {editor.entry.kind==="budget"&&<label>Importe (Bs)<input type="number" min="0" step=".01" value={editor.entry.amount} onChange={e=>change({amount:Number(e.target.value)})}/></label>}
   {editor.entry.kind==="experience"&&<label>Estado<select value={editor.entry.status} onChange={e=>change({status:e.target.value})}><option value="">Propuesta</option><option value="propuesta">Propuesta</option><option value="reserved">Reservada</option><option value="completed">Realizada</option><option value="cancelled">Cancelada</option></select></label>}
   {role==="admin"&&["experience","letter","gift"].includes(editor.entry.kind)&&<><label>Revelar a partir de (Bolivia)<input type="datetime-local" value={localInput(editor.entry.reveal_at)} onChange={e=>change({reveal_at:fromLocalInput(e.target.value)})}/><small>Sin fecha se comparte inmediatamente.</small></label><label className="check"><input type="checkbox" checked={editor.entry.shared} onChange={e=>change({shared:e.target.checked})}/> Compartir con ella</label></>}
   </>}</>}{error&&<p className="error" role="alert">{error}</p>}<button disabled={busy||loadingPhoto} className="primary wide">{busy?"Guardando…":editor.entry.kind==="proposal"?(editor.review?"Guardar respuesta":"Enviar propuesta"):editor.entry.kind==="letter"?(!editor.entry.shared?"Guardar borrador":editor.entry.reveal_at&&Date.parse(editor.entry.reveal_at)>now?"Programar carta":"Publicar carta"):"Guardar"} <Heart size={17}/></button>
  </form></section></div>}
 </div>;
}
