import type { Role } from "./model";
export const DEMO_SESSION="nuestro2027-demo-session";
export const LOGOUT_LOCK="nuestro2027-logout-lock";
export const DEMO_ADMIN_PASSWORD="2027";
export const DEMO_PARTNER_PASSWORD="amor2027";
export function demoRoleForPassword(password:string):Role|null{
 if(password===DEMO_ADMIN_PASSWORD)return "admin";
 if(password===DEMO_PARTNER_PASSWORD)return "partner";
 return null;
}
