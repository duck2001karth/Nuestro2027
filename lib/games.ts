export type GameKind="quiz"|"riddle"|"memory"|"wheel"|"box";
export type Category="antojo"|"plan"|"detalle"|"ayuda";
export type Game={id:string;kind:GameKind;title:string;prompt:string;options:string[];correct_index?:number;points:number;max_attempts:number;available_at:string|null;active:boolean;created_at:string};
export type Reward={id:string;title:string;description:string;category:Category;cost:number;active:boolean;created_at:string};
export type Attempt={game_id:string;attempts:number;won:boolean;result:string};
export type Redemption={id:string;reward_id:string|null;title:string;cost:number;note:string;status:"pending"|"approved"|"delivered"|"declined";reply:string;created_at:string;updated_at?:string};
export type Point={id:string;event_kind:"earned"|"spent"|"refund";ref_id:string;title:string;delta:number;created_at:string};
export type GameState={games:Game[];rewards:Reward[];attempts:Attempt[];redemptions:Redemption[];history:Point[];balance:number};
export type GameAction="create_game"|"create_reward"|"toggle_game"|"toggle_reward"|"play"|"redeem"|"request"|"review";
export type ActionData=Record<string,unknown>;
export type ActionResult={message:string;won?:boolean;result?:string};
export const gameNames:Record<GameKind,string>={quiz:"Trivia de pareja",riddle:"Acertijo",memory:"Adivina el recuerdo",wheel:"Ruleta de planes",box:"Caja sorpresa"};
export const statusNames={pending:"Pendiente",approved:"Aceptado",delivered:"Entregado",declined:"No disponible"};
export const templates:Record<GameKind,{title:string;prompt:string;options:string[];correct_index:number}>={
 quiz:{title:"¿Cuánto nos conocemos?",prompt:"¿Cuál sería mi plan ideal contigo? (personaliza la respuesta)",options:["Una cena","Una película","Un paseo"],correct_index:0},
 riddle:{title:"Un acertijo con amor",prompt:"¿Qué crece cuando lo compartimos y no cabe en una caja?",options:["El amor","Una piedra","Un reloj"],correct_index:0},
 memory:{title:"Nuestro primer recuerdo",prompt:"¿Dónde fue nuestra primera cita? (edita las opciones)",options:["Un café","Un parque","Un restaurante"],correct_index:0},
 wheel:{title:"Que decida el destino",prompt:"Gira para descubrir una idea de cita.",options:["Helado juntos","Noche de películas","Paseo al atardecer","Cena especial"],correct_index:0},
 box:{title:"Una cajita para ti",prompt:"Elige una caja y descubre una sorpresa.",options:["Un abrazo largo","Tu película favorita","Una tarde juntos"],correct_index:0}
};
export const emptyState:GameState={games:[],rewards:[],attempts:[],redemptions:[],history:[],balance:0};
export function nextAnniversary(now:number){
 const d=new Date(now-4*3600000);let y=d.getUTCFullYear(),m=d.getUTCMonth();
 for(let i=0;i<14;i++){const last=new Date(Date.UTC(y,m+1,0)).getUTCDate();const at=Date.UTC(y,m,Math.min(29,last),4);if(at>now)return new Date(at).toISOString();m++;if(m===12){m=0;y++;}}
 return "";
}
