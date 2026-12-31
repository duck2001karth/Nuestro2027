import {test} from "node:test";
import assert from "node:assert/strict";
import {blank,canEdit,canReviewProposal,proposalReviewStatuses} from "../lib/model.ts";
import {demoNotices} from "../lib/notifications.ts";
import {emptyState,type Game} from "../lib/games.ts";
const now=Date.parse("2027-01-01T04:00:00Z");
test("autor y receptor tienen permisos simétricos y no pueden autoaceptar",()=>{
 for(const [author,recipient] of [["admin","partner"],["partner","admin"]]){
 const p={...blank("proposal"),owner:author,status:"pending"};
 assert.equal(canEdit(p,author as "admin"|"partner",author),true);
 assert.equal(canEdit(p,recipient as "admin"|"partner",recipient),false);
 assert.equal(canReviewProposal(p,author),false);
 assert.deepEqual(proposalReviewStatuses(p,recipient),["confirmed","changes_requested","declined"]);
 assert.deepEqual(proposalReviewStatuses({...p,status:"confirmed"},author),["completed","cancelled"]);
 }
});
test("novedades de propuestas se dirigen a la otra cuenta, lectura individual",()=>{
 const p={...blank("proposal"),owner:"a",title:"Cena",created_at:"2026-12-30T12:00:00Z",updated_at:"2026-12-30T12:00:00Z"};
 const a=demoNotices([p],emptyState,"admin","a",now,[]);
 const b=demoNotices([p],emptyState,"partner","b",now,[]);
 assert.equal(a.some(x=>x.category==="proposal"),false);
 const n=b.find(x=>x.category==="proposal")!;
 assert.equal(n.read,false);assert.equal(demoNotices([p],emptyState,"partner","b",now,[n.id]).find(x=>x.id===n.id)?.read,true);
 const accepted={...p,status:"confirmed",updated_by:"b",updated_at:"2027-01-01T04:00:00Z"};
 assert.ok(demoNotices([accepted],emptyState,"admin","a",now,[]).some(x=>x.title==="¡Una cita aceptada!"));
 assert.equal(demoNotices([accepted],emptyState,"partner","b",now,[]).some(x=>x.category==="proposal"),false);
});
test("cartas futuras solo muestran sobre, juegos futuros y borradores ocultos",()=>{
 const letter={...blank("letter"),title:"Secreto",owner:"a",body:"No mostrar",reveal_at:"2027-01-02T04:00:00Z"};
 const draft={...letter,id:"draft",title:"Privada",shared:false};
 const game:Game={id:"g",kind:"riddle",title:"Secreto juego",prompt:"Pregunta",options:["Respuesta"],correct_index:0,points:10,max_attempts:3,active:true,created_at:"2026-12-30T04:00:00Z",available_at:"2027-01-02T04:00:00Z"};
 const list=demoNotices([letter,draft],{...emptyState,games:[game]},"partner","b",now,[]);
 assert.equal(list.some(n=>n.message.includes("Secreto")||n.message.includes("Privada")||n.message.includes("No mostrar")),false);
 assert.equal(list.filter(n=>n.category==="letter").length,1);
 assert.ok(list.some(n=>n.id.startsWith("newyear:")));
 assert.ok(demoNotices([letter],{...emptyState,games:[game]},"partner","b",Date.parse("2027-01-02T04:00:00Z"),[]).some(n=>n.category==="game"));
});
