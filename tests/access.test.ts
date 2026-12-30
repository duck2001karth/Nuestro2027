import {test} from "node:test";
import assert from "node:assert/strict";
import {demoRoleForPassword} from "../lib/access.ts";
import {accessConfig, identities, decideAccess, AccessLimiter, rateKey} from "../lib/access-server.ts";
const env={ROMANTIC_ADMIN_EMAIL:"admin@example.test",ROMANTIC_PARTNER_EMAIL:"partner@example.test"};
test("la configuración solo necesita los dos correos internos, independientes",()=>{
 const config=accessConfig(env)!;
 assert.deepEqual(identities(config),[{email:"admin@example.test",role:"admin"},{email:"partner@example.test",role:"partner"}]);
 assert.equal(accessConfig({...env,ROMANTIC_PARTNER_EMAIL:"ADMIN@example.test"}),null);
 assert.equal(accessConfig({}),null);
});
test("una contraseña debe coincidir con una sola cuenta",()=>{
 assert.deepEqual(decideAccess(["valid","invalid"]),{status:200,index:0});
 assert.deepEqual(decideAccess(["invalid","valid"]),{status:200,index:1});
 assert.equal(decideAccess(["invalid","invalid"]).status,401);
 assert.equal(decideAccess(["valid","valid"]).status,401);
});
test("no se concede acceso si una cuenta no pudo verificarse",()=>{
 assert.equal(decideAccess(["valid","unavailable"]).status,503);
 assert.equal(decideAccess(["valid","limited"]).status,429);
});
test("el límite bloquea intentos repetidos y se restablece al vencer",()=>{
 const limit=new AccessLimiter(2,1000,2);
 assert.equal(limit.take("a",0).allowed,true);
 assert.equal(limit.take("a",100).allowed,true);
 assert.deepEqual(limit.take("a",200),{allowed:false,retryAfter:1});
 assert.equal(limit.take("b",200).allowed,true);
 assert.equal(limit.take("c",200).allowed,false);
 assert.equal(limit.take("a",1000).allowed,true);
});
test("en local no se confía en una IP declarada por el visitante",()=>{
 const one=new Headers({"x-vercel-forwarded-for":"1.2.3.4"}),two=new Headers({"x-vercel-forwarded-for":"5.6.7.8"});
 assert.equal(rateKey(one,undefined),rateKey(two,undefined));
 assert.notEqual(rateKey(one,"1"),rateKey(two,"1"));
});
test("las dos claves de demo usan el mismo formulario",()=>{
 assert.equal(demoRoleForPassword("2027"),"admin");
 assert.equal(demoRoleForPassword("amor2027"),"partner");
 assert.equal(demoRoleForPassword("otra"),null);
});
