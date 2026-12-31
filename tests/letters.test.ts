import {test} from "node:test";
import assert from "node:assert/strict";
import {letterPreset,makeLetter,letterCountdown,scheduledLetters,letterDateLabel} from "../lib/letters.ts";
import {blank,canRead} from "../lib/model.ts";
const now=Date.parse("2026-12-30T14:00:00Z");
test("Año Nuevo desbloquea al inicio del 1 de enero en Bolivia",()=>{
 const target=letterPreset(now,"newyear");
 assert.equal(target,"2027-01-01T04:00:00.000Z");assert.match(letterDateLabel(target),/00:00/);
 assert.deepEqual(letterCountdown(target,Date.parse("2027-01-01T03:59:59Z")),[0,0,0,1]);
 assert.deepEqual(letterCountdown(target,Date.parse(target)),[0,0,0,0]);
 const e={...blank("letter"),...makeLetter("newyear","Mi amor",now)};
 assert.equal(canRead(e,"partner",Date.parse(target)-1),false);assert.equal(canRead(e,"partner",Date.parse(target)),true);
});
test("presets incluyen próxima medianoche y 29 con febrero no bisiesto",()=>{
 assert.equal(letterPreset(now,"midnight"),"2026-12-31T04:00:00.000Z");
 assert.equal(letterPreset(now,"anniversary"),"2027-01-29T04:00:00.000Z");
 assert.equal(letterPreset(Date.parse("2027-02-01T12:00:00Z"),"anniversary"),"2027-02-28T04:00:00.000Z");
});
test("generador de plantilla produce texto editable y programación",()=>{
 const e=makeLetter("newyear","Ana",now);assert.match(e.body,/Ana:/);assert.match(e.body,/Feliz Año Nuevo/);assert.equal(e.shared,true);assert.equal(e.reveal_at,letterPreset(now,"newyear"));
 assert.equal(makeLetter("gratitude","Ana",now).reveal_at,null);
});
test("el sobre no contiene título, mensaje ni imágenes; no publica borradores",()=>{
 const e={...blank("letter"),title:"Título secreto",body:"Mensaje secreto",reveal_at:letterPreset(now,"newyear")};
 const privateDraft={...e,id:"draft",shared:false};
 const expired={...e,id:"expired",reveal_at:"2026-12-20T04:00:00Z"};
 const other={...e,id:"other",kind:"experience" as const};
 assert.deepEqual(scheduledLetters([e,privateDraft,expired,other],now),[{id:e.id,reveal_at:e.reveal_at}]);
});
