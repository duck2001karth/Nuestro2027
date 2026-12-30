// Las celebraciones son fechas de calendario de Bolivia (UTC-4, sin horario de verano).
const DAY=86400000;
const OFFSET=4*3600000;
export const ANNIVERSARY_DAY=29;
type CalendarDate={year:number;month:number;day:number};
function boliviaDate(ms:number):CalendarDate {
 const local=new Date(ms-OFFSET);
 return {year:local.getUTCFullYear(),month:local.getUTCMonth(),day:local.getUTCDate()};
}
function monthDay(year:number,month:number,day:number) {
 const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 return Math.min(day,last);
}
function localMidnight(year:number,month:number,day:number) {
 return Date.UTC(year,month,day)+OFFSET;
}
function anniversaryAt(year:number,month:number,day=ANNIVERSARY_DAY){
 return localMidnight(year,month,monthDay(year,month,day));
}
export function anniversaryState(now:number,start:string|null|undefined) {
 const current=boliviaDate(now);
 const today=localMidnight(current.year,current.month,current.day);
 const thisMonth=anniversaryAt(current.year,current.month);
 const celebrating=today===thisMonth;
 const next=today<=thisMonth?thisMonth:anniversaryAt(current.year,current.month+1);
 const seconds=Math.max(0,Math.ceil((next-now)/1000));
 let elapsedDays:number|null=null,completedMonths:number|null=null;
 const startMs=start?Date.parse(start):NaN;
 if(Number.isFinite(startMs)&&startMs<=now){
  const s=boliviaDate(startMs);
  const startDay=localMidnight(s.year,s.month,s.day);
  elapsedDays=Math.floor((today-startDay)/DAY);
  const months=(current.year-s.year)*12+current.month-s.month;
  // El tiempo real juntos se cuenta desde el día de inicio configurado.
  completedMonths=Math.max(0,months-(current.day<monthDay(current.year,current.month,s.day)?1:0));
 }
 return {celebrating,next,elapsedDays,completedMonths,parts:[Math.floor(seconds/86400),Math.floor(seconds%86400/3600),Math.floor(seconds%3600/60),seconds%60]};
}
export function anniversaryDateLabel(timestamp:number){
 return new Intl.DateTimeFormat("es-BO",{day:"numeric",month:"long",year:"numeric",timeZone:"America/La_Paz"}).format(timestamp);
}
