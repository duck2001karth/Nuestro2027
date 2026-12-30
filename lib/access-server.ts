import { createHash, timingSafeEqual } from "node:crypto";

type AccessRole = "admin"|"partner";
export type AccessConfig = {adminEmail:string; partnerEmail:string; adminCode:string; partnerCode:string};
export type Identity = {role:AccessRole;email:string};
const validCode=(value:string)=>/^[A-Za-z0-9_-]{24,128}$/.test(value);
const validEmail=(value:string)=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export function accessConfig(env:Record<string,string|undefined>):AccessConfig|null {
 const settings={adminEmail:(env.ROMANTIC_ADMIN_EMAIL||"").trim(),partnerEmail:(env.ROMANTIC_PARTNER_EMAIL||"").trim(),adminCode:(env.ROMANTIC_ADMIN_CODE||"").trim(),partnerCode:(env.ROMANTIC_PARTNER_CODE||"").trim()};
 if(!validEmail(settings.adminEmail)||!validEmail(settings.partnerEmail)||settings.adminEmail.toLowerCase()===settings.partnerEmail.toLowerCase()||!validCode(settings.adminCode)||!validCode(settings.partnerCode)||settings.adminCode===settings.partnerCode)return null;
 return settings;
}
export function resolveIdentity(code:string,config:AccessConfig):Identity|null {
 if(!validCode(code))return null;
 const hash=(value:string)=>createHash("sha256").update(value).digest();
 const input=hash(code);
 const admin=timingSafeEqual(input,hash(config.adminCode));
 const partner=timingSafeEqual(input,hash(config.partnerCode));
 if(admin&&!partner)return {email:config.adminEmail,role:"admin"};
 if(partner&&!admin)return {email:config.partnerEmail,role:"partner"};
 return null;
}
