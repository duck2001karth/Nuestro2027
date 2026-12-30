import {test} from "node:test";
import assert from "node:assert/strict";
import {anniversaryState} from "../lib/anniversary.ts";
import {blank,memoryStoryEntries} from "../lib/model.ts";
const at=(date:string)=>Date.parse(date);
test("la celebración mensual empieza a medianoche de Bolivia y dura todo el 29",()=>{
 const before=anniversaryState(at("2027-01-29T03:59:59Z"),null);
 assert.equal(before.celebrating,false);assert.deepEqual(before.parts,[0,0,0,1]);
 const start=anniversaryState(at("2027-01-29T04:00:00Z"),null);
 assert.equal(start.celebrating,true);assert.deepEqual(start.parts,[0,0,0,0]);
 assert.equal(anniversaryState(at("2027-01-30T03:59:59Z"),null).celebrating,true);
 const after=anniversaryState(at("2027-01-30T04:00:00Z"),null);
 assert.equal(after.celebrating,false);assert.equal(after.next,at("2027-02-28T04:00:00Z"));
});
test("febrero se celebra el último día si no tiene 29 y vuelve al 29 en marzo",()=>{
 assert.equal(anniversaryState(at("2027-02-28T17:00:00Z"),null).celebrating,true);
 assert.equal(anniversaryState(at("2027-03-01T04:00:00Z"),null).next,at("2027-03-29T04:00:00Z"));
 assert.equal(anniversaryState(at("2028-02-28T10:00:00Z"),null).next,at("2028-02-29T04:00:00Z"));
 assert.equal(anniversaryState(at("2028-02-29T10:00:00Z"),null).celebrating,true);
 assert.equal(anniversaryState(at("2027-12-30T04:00:00Z"),null).next,at("2028-01-29T04:00:00Z"));
});
test("meses y días reales solo con fecha de inicio válida, incluyendo febrero",()=>{
 const started="2026-12-29T04:00:00Z";
 const feb=anniversaryState(at("2027-02-28T12:00:00Z"),started);
 assert.equal(feb.completedMonths,2);assert.equal(feb.elapsedDays,61);
 assert.equal(anniversaryState(at("2027-02-27T23:00:00Z"),started).completedMonths,1);
 assert.equal(anniversaryState(at("2027-03-28T12:00:00Z"),started).completedMonths,2);
 assert.equal(anniversaryState(at("2027-03-29T12:00:00Z"),started).completedMonths,3);
 assert.equal(anniversaryState(at("2027-01-01T12:00:00Z"),null).elapsedDays,null);
 assert.equal(anniversaryState(at("2027-01-01T12:00:00Z"),"invalid").completedMonths,null);
 assert.equal(anniversaryState(at("2026-12-28T12:00:00Z"),started).elapsedDays,null);
});
test("inicio muestra fotos de recuerdos compartidos y no sorpresas ni privados",()=>{
 const now=at("2027-04-01T12:00:00Z");
 const base={...blank("memory"),image:"storage:foto",created_at:"2027-01-01T00:00:00Z"};
 const recent={...base,id:"recent",event_date:"2027-03-01T00:00:00Z"};
 const result=memoryStoryEntries([base,recent,{...base,id:"private",shared:false},{...base,id:"future",reveal_at:"2027-04-02T12:00:00Z"},{...base,id:"plan",kind:"experience"},{...base,id:"empty",image:""}],now);
 assert.deepEqual(result.map(e=>e.id),["recent",base.id]);
});
