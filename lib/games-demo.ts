import {emptyState,templates,type GameState,type Game,type Reward,type GameAction,type ActionData,type ActionResult,type Redemption,type Point} from "./games";
const KEY="nuestro2027-games-v2";
const id=()=>crypto.randomUUID(), timestamp=()=>new Date().toISOString();
function initialize():GameState{
 const games=(["riddle","wheel","box"] as const).map(kind=>({id:id(),kind,...templates[kind],points:10,max_attempts:3,active:true,available_at:null,created_at:timestamp()}));
 const rewards:Reward[]=[{id:id(),title:"Un dulce favorito",description:"Un pequeño antojo para compartir.",category:"antojo",cost:10,active:true,created_at:timestamp()},{id:id(),title:"Una cita sorpresa",description:"Planeamos una salida juntos.",category:"plan",cost:20,active:true,created_at:timestamp()}];
 return {...emptyState,games,rewards};
}
function load():GameState{try{const saved=localStorage.getItem(KEY);if(saved)return JSON.parse(saved);}catch{}const s=initialize();localStorage.setItem(KEY,JSON.stringify(s));return s;}
export function demoState(admin:boolean):GameState{
 const s=load();if(admin)return s;
 return {...s,games:s.games.filter(g=>g.active&&(!g.available_at||Date.parse(g.available_at)<=Date.now())).map(g=>{const {correct_index,...rest}=g;return {...rest,options:g.kind==="box"?g.options.map(()=>""):g.options};}),rewards:s.rewards.filter(r=>r.active)};
}
export function demoAction(admin:boolean,action:GameAction,data:ActionData):ActionResult{
 const s=load();const get=(key:string)=>String(data[key]??"");const num=(key:string)=>Number(data[key]);let result:ActionResult={message:"Guardado con amor."};
 const isAdmin=["create_game","create_reward","toggle_game","toggle_reward","review"].includes(action);
 if(isAdmin!==admin)throw Error("Esta acción no está disponible para tu cuenta.");
 function points(event_kind:Point["event_kind"],ref_id:string,title:string,delta:number){if(s.history.some(p=>p.event_kind===event_kind&&p.ref_id===ref_id))return;s.history.unshift({id:id(),event_kind,ref_id,title,delta,created_at:timestamp()});s.balance+=delta;}
 if(action==="create_game"){s.games.unshift({...data,id:id(),active:true,created_at:timestamp()} as Game);}
 else if(action==="create_reward"){s.rewards.unshift({...data,id:id(),active:true,created_at:timestamp()} as Reward);}
 else if(action==="toggle_game"||action==="toggle_reward"){const item=(action==="toggle_game"?s.games:s.rewards).find(x=>x.id===data.id);if(item)item.active=!item.active;}
 else if(action==="play"){
  const g=s.games.find(x=>x.id===data.id&&x.active&&(!x.available_at||Date.parse(x.available_at)<=Date.now()));if(!g)throw Error("Este juego no está disponible.");
  let a=s.attempts.find(x=>x.game_id===g.id);if(a?.won)return {message:"Ya ganaste los corazones de este juego.",won:true,result:a.result};
  if(a&&a.attempts>=g.max_attempts)throw Error("Ya usaste tus intentos.");
  const ix=g.kind==="wheel"?Math.floor(Math.random()*g.options.length):num("choice");if(!Number.isInteger(ix)||ix<0||ix>=g.options.length)throw Error("Elige una opción.");
  const won=g.kind==="box"||g.kind==="wheel"||ix===g.correct_index;
  if(!a){a={game_id:g.id,attempts:0,won:false,result:""};s.attempts.push(a);}
  a.attempts++;a.won=won;a.result=won?g.options[ix]:"";if(won)points("earned",g.id,g.title,g.points);
  result={message:won?"¡Ganaste "+g.points+" corazones!":"Casi, mi amor. Intentos restantes: "+(g.max_attempts-a.attempts),won,result:a.result};
 }else if(action==="redeem"||action==="request"){
  const rid=get("request_id");if(s.redemptions.some(r=>r.id===rid))return {message:"Tu solicitud ya fue recibida."};
  const w=action==="redeem"?s.rewards.find(r=>r.id===data.id&&r.active):undefined;
  if(action==="redeem"&&!w)throw Error("Este vale no está disponible.");if(w&&s.balance<w.cost)throw Error("Aún faltan corazones.");
  const d:Redemption={id:rid,reward_id:w?.id||null,title:w?.title||get("title"),cost:w?.cost||0,note:get("note"),status:"pending",reply:"",created_at:timestamp()};
  s.redemptions.unshift(d);if(d.cost)points("spent",d.id,d.title,-d.cost);result={message:"Tu pedido fue enviado con amor."};
 }else if(action==="review"){
  const d=s.redemptions.find(r=>r.id===data.id);const status=get("status") as Redemption["status"];
  if(!d||!((d.status==="pending"&&["approved","declined"].includes(status))||(d.status==="approved"&&["delivered","declined"].includes(status))))throw Error("Este cambio de estado no está disponible.");
  d.status=status;d.reply=get("reply");d.updated_at=timestamp();if(status==="declined"&&d.cost)points("refund",d.id,d.title,d.cost);result={message:"Pedido actualizado."};
 }
 localStorage.setItem(KEY,JSON.stringify(s));return result;
}
