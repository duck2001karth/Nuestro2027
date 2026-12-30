import { createHash } from "node:crypto";

type AccessRole = "admin"|"partner";
export type AccessConfig = {adminEmail:string;partnerEmail:string};
export type Identity = {role:AccessRole;email:string};
export type AttemptKind = "valid"|"invalid"|"limited"|"unavailable";
const validEmail=(value:string)=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export function accessConfig(env:Record<string,string|undefined>):AccessConfig|null {
 const settings={adminEmail:(env.ROMANTIC_ADMIN_EMAIL||"").trim(),partnerEmail:(env.ROMANTIC_PARTNER_EMAIL||"").trim()};
 if(!validEmail(settings.adminEmail)||!validEmail(settings.partnerEmail)||settings.adminEmail.toLowerCase()===settings.partnerEmail.toLowerCase())return null;
 return settings;
}
export function identities(config:AccessConfig):Identity[]{
 return [{email:config.adminEmail,role:"admin"},{email:config.partnerEmail,role:"partner"}];
}
export function decideAccess(results:AttemptKind[]):{status:200|401|429|503;index:number}{
 if(results.includes("limited"))return {status:429,index:-1};
 if(results.includes("unavailable"))return {status:503,index:-1};
 const matches=results.map((r,i)=>r==="valid"?i:-1).filter(i=>i>=0);
 return matches.length===1?{status:200,index:matches[0]}:{status:401,index:-1};
}
// Límite por instancia (capa adicional a los límites de Supabase Auth).
export class AccessLimiter {
 private buckets = new Map<string,{count:number;until:number}>();
 private maxAttempts:number;private windowMs:number;private capacity:number;
 constructor(maxAttempts=8,windowMs=5*60_000,capacity=2048){this.maxAttempts=maxAttempts;this.windowMs=windowMs;this.capacity=capacity;}
 take(key:string,now=Date.now()):{allowed:boolean;retryAfter:number}{
  for(const [id,bucket] of this.buckets)if(bucket.until<=now)this.buckets.delete(id);
  const existing=this.buckets.get(key);
  if(!existing&&this.buckets.size>=this.capacity)return {allowed:false,retryAfter:Math.ceil(this.windowMs/1000)};
  const bucket=existing||{count:0,until:now+this.windowMs};
  if(bucket.count>=this.maxAttempts)return {allowed:false,retryAfter:Math.max(1,Math.ceil((bucket.until-now)/1000))};
  bucket.count++;this.buckets.set(key,bucket);return {allowed:true,retryAfter:0};
 }
}
export function rateKey(headers:Headers,platform:string|undefined){
 // Vercel sobrescribe esta cabecera. En local no se confía en IP proporcionada por el cliente.
 const ip=platform==="1"?(headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()||"unknown"):"local";
 return createHash("sha256").update(ip.slice(0,128)).digest("hex");
}
