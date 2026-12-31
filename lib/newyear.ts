import type { Entry } from "./model";
const OFFSET=4*3600000;
const DAY=86400000;
// El horario local se obtiene de Bolivia, no del huso del dispositivo.
export function newYearOfLetter(entry:Pick<Entry,"kind"|"reveal_at">):number|null {
 if(entry.kind!=="letter"||!entry.reveal_at)return null;
 const time=Date.parse(entry.reveal_at);
 if(!Number.isFinite(time))return null;
 const local=new Date(time-OFFSET);
 return local.getUTCMonth()===0&&local.getUTCDate()===1&&local.getUTCHours()===0&&local.getUTCMinutes()===0&&local.getUTCSeconds()===0&&local.getUTCMilliseconds()===0?local.getUTCFullYear():null;
}
export function availableNewYearLetters(entries:Entry[],now:number):Entry[]{
 return entries.filter(e=>e.shared&&newYearOfLetter(e)!==null&&Date.parse(e.reveal_at!)<=now).sort((a,b)=>Date.parse(b.reveal_at!)-Date.parse(a.reveal_at!));
}
export function canAutoCelebrate(entry:Entry,now:number){
 if(!entry.shared||newYearOfLetter(entry)===null)return false;
 const unlock=Date.parse(entry.reveal_at!);
 return now>=unlock&&now<unlock+7*DAY;
}
export function celebrationKey(uid:string,entry:Pick<Entry,"id"|"reveal_at">){
 return "nuestro2027-celebrated:"+uid+":"+entry.id+":"+entry.reveal_at;
}
