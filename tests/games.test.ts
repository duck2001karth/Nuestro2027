import test from "node:test";
import assert from "node:assert/strict";
import {nextAnniversary,templates,gameNames} from "../lib/games.ts";
test("el día 29 empieza a la medianoche de Bolivia",()=>{
 assert.equal(nextAnniversary(Date.parse("2027-01-28T23:00:00-04:00")),"2027-01-29T04:00:00.000Z");
 assert.equal(nextAnniversary(Date.parse("2027-01-29T00:00:00-04:00")),"2027-02-28T04:00:00.000Z");
});
test("el aniversario de febrero respeta el año bisiesto y cambia de año",()=>{
 assert.equal(nextAnniversary(Date.parse("2028-02-10T12:00:00-04:00")),"2028-02-29T04:00:00.000Z");
 assert.equal(nextAnniversary(Date.parse("2027-12-30T00:00:00-04:00")),"2028-01-29T04:00:00.000Z");
});
test("las cinco plantillas contienen opciones y respuesta válida",()=>{
 assert.equal(Object.keys(templates).length,5);
 for(const k of Object.keys(templates) as (keyof typeof templates)[]){const t=templates[k];assert.ok(gameNames[k]);assert.ok(t.options.length>=2&&t.options.length<=6);assert.ok(t.correct_index>=0&&t.correct_index<t.options.length);}
});
