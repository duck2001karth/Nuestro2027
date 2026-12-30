import { test } from "node:test";
import assert from "node:assert/strict";
import { canRead, canWrite, blank, payload, monthInBolivia, fromLocalInput, localInput } from "../lib/model.ts";
test("las sorpresas futuras y preparativos no se comparten",()=>{
 const a={...blank("experience"),reveal_at:"2027-01-01T04:00:00Z"};
 assert.equal(canRead(a,"partner",Date.parse("2027-01-01T03:59:59Z")),false);
 assert.equal(canRead(a,"partner",Date.parse("2027-01-01T04:00:00Z")),true);
 assert.equal(canRead({...a,shared:false},"partner",Date.now()),false);
 assert.equal(canRead(a,"admin",0),true);
});
test("permisos de pareja",()=>{assert.equal(canWrite("budget","partner"),false);assert.equal(canWrite("wish","partner"),true);assert.equal(canWrite("experience","admin"),true);});
test("modo sorpresa no persiste datos secretos",()=>{const e={...blank("experience"),mode:"date" as const,body:"Secreto",place:"Restaurante",image:"storage:foto"};const p=payload(e);assert.equal(p.body,"");assert.equal(p.place,"");assert.equal(p.image,"");});
test("zona horaria Bolivia",()=>{const date=fromLocalInput("2027-01-01T00:30");assert.equal(date,"2027-01-01T04:30:00.000Z");assert.equal(localInput(date),"2027-01-01T00:30");assert.deepEqual(monthInBolivia("2027-01-01T03:00:00Z"),{year:2026,month:11});});

import { canEdit, isPlan, isConfirmedPlan, normalizePartnerProposal } from "../lib/model.ts";
test("ella puede proponer una cita sin administrar sorpresas",()=>{
 assert.equal(canWrite("proposal","partner"),true);
 assert.equal(canWrite("experience","partner"),false);
 const draft={...blank("proposal"),owner:"ella",title:"Cena"};
 assert.equal(draft.status,"pending");
 assert.equal(canEdit(draft,"partner","ella"),true);
 assert.equal(canEdit(draft,"partner","otro"),false);
 assert.equal(canEdit({...draft,status:"confirmed"},"partner","ella"),false);
 assert.equal(canEdit({...draft,status:"changes_requested"},"partner","ella"),true);
 assert.equal(canEdit({...draft,status:"confirmed"},"admin","admin"),true);
});
test("propuestas esperan respuesta y no adelantan el contador",()=>{
 const draft=blank("proposal");
 assert.equal(isPlan(draft),true);
 assert.equal(isConfirmedPlan(draft),false);
 assert.equal(isConfirmedPlan({...draft,status:"confirmed"}),true);
 assert.equal(isConfirmedPlan({...draft,status:"declined"}),false);
});
test("una propuesta de ella no puede autoconfirmarse ni ocultarse",()=>{
 const proposal=normalizePartnerProposal({...blank("proposal"),status:"confirmed",review_note:"aprobado",shared:false,reveal_at:"2028-01-01T04:00:00Z",amount:500,mode:"date",parent_id:"otro"});
 assert.equal(proposal.status,"pending");
 assert.equal(proposal.review_note,"");
 assert.equal(proposal.shared,true);
 assert.equal(proposal.mode,"full");
 assert.equal(proposal.reveal_at,null);
 assert.equal(proposal.amount,0);
 assert.equal(proposal.parent_id,null);
});
