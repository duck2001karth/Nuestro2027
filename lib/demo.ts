import { blank, type Entry } from "./model";
const ideas = ["Una noche bajo las estrellas","Nuestro San Valentín","Una aventura juntos","Nuestra película","Desayuno para dos","Una escapada romántica","Creando recuerdos","Nuevos sabores","Nuestra primavera","Un misterio por resolver","Tiempo para nosotros","Volvería a elegirte"];
const ids = Array.from({length:12},(_,i)=>"20270000-0000-4000-8000-"+String(i+1).padStart(12,"0"));
export function seed(): Entry[] {
 return ideas.map((title,i)=>({...blank("experience"),id:ids[i],title,body:i===0?"Quiero empezar este año creando un recuerdo bonito contigo.": "Una sorpresa que iremos preparando juntos.",place:i===0?"Restaurante por elegir":"",event_date:new Date(Date.UTC(2027,i,20,23)).toISOString(),reveal_at:i===0?"2026-12-25T04:00:00Z":new Date(Date.UTC(2027,i,1,4)).toISOString(),owner:"demo-admin",status:"propuesta"}));
}
