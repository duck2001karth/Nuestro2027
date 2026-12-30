import { createClient } from "@supabase/supabase-js";
export const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
export const configured = Boolean(url && key);
export const demoEnabled = process.env.NEXT_PUBLIC_DEMO_MODE === "true" && !configured;
export const supabase = configured ? createClient(url,key,{auth:{detectSessionInUrl:false}}) : null;
