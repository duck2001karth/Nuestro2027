export const ACCESS_STORAGE = "nuestro2027-personal-link";
export const ACCESS_PENDING = "nuestro2027-pending-link";
export const DEMO_PASSWORD = "2027";
export function isAccessCode(value: unknown): value is string {
 return typeof value === "string" && /^[A-Za-z0-9_-]{24,128}$/.test(value);
}
export function readAccessHash(hash: string, demo = false): {present:boolean; code:string} {
 if(!hash.startsWith("#acceso="))return {present:false,code:""};
 const value=new URLSearchParams(hash.slice(1)).get("acceso")||"";
 return {present:true,code:isAccessCode(value)||(demo&&["demo-tu","demo-ella"].includes(value))?value:""};
}
