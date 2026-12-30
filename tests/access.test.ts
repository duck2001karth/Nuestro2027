import {test} from "node:test";
import assert from "node:assert/strict";
import {readAccessHash,isAccessCode} from "../lib/access.ts";
import {accessConfig,resolveIdentity} from "../lib/access-server.ts";
const admin="a".repeat(32),partner="b".repeat(32);
const env={ROMANTIC_ADMIN_EMAIL:"admin@example.test",ROMANTIC_PARTNER_EMAIL:"partner@example.test",ROMANTIC_ADMIN_CODE:admin,ROMANTIC_PARTNER_CODE:partner};
test("los enlaces privados se extraen sin aceptar códigos cortos",()=>{
 assert.deepEqual(readAccessHash("#acceso="+admin),{present:true,code:admin});
 assert.deepEqual(readAccessHash("#calendar"),{present:false,code:""});
 assert.deepEqual(readAccessHash("#acceso=123"),{present:true,code:""});
 assert.equal(isAccessCode("x".repeat(129)),false);
 assert.equal(readAccessHash("#acceso=demo-ella").code,"");
 assert.equal(readAccessHash("#acceso=demo-ella",true).code,"demo-ella");
});
test("la configuración exige códigos y cuentas independientes",()=>{
 assert.ok(accessConfig(env));
 assert.equal(accessConfig({...env,ROMANTIC_PARTNER_CODE:admin}),null);
 assert.equal(accessConfig({...env,ROMANTIC_PARTNER_EMAIL:"ADMIN@example.test"}),null);
 assert.equal(accessConfig({...env,ROMANTIC_ADMIN_CODE:"2027"}),null);
 assert.equal(accessConfig({}),null);
});
test("cada código solo autoriza una cuenta, no permite seleccionar rol",()=>{
 const config=accessConfig(env)!;
 assert.deepEqual(resolveIdentity(admin,config),{email:"admin@example.test",role:"admin"});
 assert.deepEqual(resolveIdentity(partner,config),{email:"partner@example.test",role:"partner"});
 assert.equal(resolveIdentity("c".repeat(32),config),null);
 assert.equal(resolveIdentity("demo-ella",config),null);
});
