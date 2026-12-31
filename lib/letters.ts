import type { Entry } from "./model";
export type LetterSchedule={id:string;reveal_at:string};
export type LetterTemplate="newyear"|"anniversary"|"gratitude"|"surprise";
export type LetterPreset="newyear"|"midnight"|"anniversary";
export const letterTemplates:[LetterTemplate,string][]=[["newyear","Año Nuevo"],["anniversary","Nuestro día 29"],["gratitude","Gracias por ti"],["surprise","Una sorpresa"]];
const OFFSET=4*3600000;
export function letterPreset(now:number,preset:LetterPreset):string{
 const local=new Date(now-OFFSET);
 const year=local.getUTCFullYear(),month=local.getUTCMonth(),day=local.getUTCDate();
 if(preset==="newyear")return new Date(Date.UTC(year+1,0,1)+OFFSET).toISOString();
 if(preset==="midnight")return new Date(Date.UTC(year,month,day+1)+OFFSET).toISOString();
 const last=(y:number,m:number)=>new Date(Date.UTC(y,m+1,0)).getUTCDate();
 const thisMonth=Date.UTC(year,month,Math.min(29,last(year,month)))+OFFSET;
 return new Date(thisMonth>now?thisMonth:Date.UTC(year,month+1,Math.min(29,last(year,month+1)))+OFFSET).toISOString();
}
export function makeLetter(template:LetterTemplate,name:string,now:number):Pick<Entry,"title"|"body"|"reveal_at"|"shared">{
 const n=name.trim();const greeting=!n||n.toLowerCase()==="mi amor"?"Mi amor:":`${n}:`;
 const greetings:Record<LetterTemplate,{title:string;body:string;reveal_at:string|null}>={
  newyear:{title:"El primer minuto de nuestro año",body:`${greeting}\n\nSon las doce y comienza una nueva página de nuestra historia. Quiero que este primer minuto del año sea para ti, para agradecerte por todo lo que compartimos y por cada pequeña alegría que has traído a mi vida.\n\nDeseo que este año sea de aventuras, abrazos, conversaciones y recuerdos que nos hagan sonreír. No necesito que todo sea perfecto; me basta con seguir construyendo algo bonito contigo.\n\nFeliz Año Nuevo. Te vuelvo a elegir, hoy y cada día.\n\nCon todo mi amor,\nPatricio`,reveal_at:letterPreset(now,"newyear")},
  anniversary:{title:"Otro 29 a tu lado",body:`${greeting}\n\nHoy celebramos otro mes de nuestra historia. Gracias por tus sonrisas, por tu paciencia y por esos pequeños momentos que se convierten en mis favoritos.\n\nQuiero seguir descubriendo el mundo contigo y haciendo de cada 29 una razón más para celebrar lo nuestro.\n\nCon cariño,\nPatricio`,reveal_at:letterPreset(now,"anniversary")},
  gratitude:{title:"Gracias por ser tú",body:`${greeting}\n\nHay días en los que solo quiero detenerme y decirte gracias. Gracias por ser tú, por compartir tu tiempo conmigo y por todas las maneras en que haces especial lo cotidiano.\n\nEspero que estas palabras te recuerden lo mucho que te quiero.\n\nCon cariño,\nPatricio`,reveal_at:null},
  surprise:{title:"Una pequeña sorpresa",body:`${greeting}\n\nSi estás leyendo esto, ha llegado el momento de abrir una pequeña sorpresa que preparé pensando en ti.\n\nQuiero que hoy tengas un motivo más para sonreír y recordar que los pequeños detalles también cuentan nuestra historia.\n\nCon cariño,\nPatricio`,reveal_at:letterPreset(now,"midnight")}
 };
 return {...greetings[template],shared:true};
}
export function scheduledLetters(entries:Entry[],now:number):LetterSchedule[]{
 return entries.filter(e=>e.kind==="letter"&&e.shared&&!!e.reveal_at&&Date.parse(e.reveal_at)>now).map(e=>({id:e.id,reveal_at:e.reveal_at!})).sort((a,b)=>Date.parse(a.reveal_at)-Date.parse(b.reveal_at));
}
export function letterCountdown(revealAt:string,now:number){
 const seconds=Math.max(0,Math.ceil((Date.parse(revealAt)-now)/1000));
 return [Math.floor(seconds/86400),Math.floor(seconds%86400/3600),Math.floor(seconds%3600/60),seconds%60];
}

export function letterDateLabel(value:string){
 return new Intl.DateTimeFormat("es-BO",{dateStyle:"long",timeStyle:"short",hourCycle:"h23",timeZone:"America/La_Paz"}).format(new Date(value));
}
