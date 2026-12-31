import test from "node:test";
import assert from "node:assert/strict";
import {gameTemplates,rewardTemplates,isChoiceGame,templateText} from "../lib/game-templates.ts";
test("biblioteca de 41 juegos, cinco categorías y títulos únicos",()=>{
 assert.equal(gameTemplates.length,41);
 assert.equal(new Set(gameTemplates.map(t=>t.id)).size,gameTemplates.length);
 assert.equal(new Set(gameTemplates.map(t=>t.kind)).size,5);
 assert.equal(gameTemplates.filter(t=>t.kind==="riddle").length,14);
 for(const t of gameTemplates){assert.ok(t.title.trim().length>0&&t.title.length<=120);assert.ok(t.prompt.trim().length>0&&t.prompt.length<=1000);assert.ok(t.options.length>=2&&t.options.length<=6);assert.ok(t.options.every(o=>o.trim()&&o.length<=150));assert.ok(t.correct_index>=0&&t.correct_index<t.options.length);assert.ok(t.points>=1&&t.points<=100);assert.ok(t.max_attempts>=1&&t.max_attempts<=10);assert.equal(new Set(t.options).size,t.options.length);}
});
test("respuestas personales requieren revisión y los juegos de azar no tienen respuesta correcta",()=>{
 assert.ok(gameTemplates.filter(t=>t.kind==="memory").every(t=>t.personalize));
 assert.ok(gameTemplates.filter(t=>t.kind==="riddle").every(t=>!t.personalize));
 for(const t of gameTemplates){assert.equal(templateText(t).includes("Respuesta correcta"),isChoiceGame(t.kind));if(t.personalize)assert.match(templateText(t),/Personaliza/);}
});
test("ocho vales válidos y simbólicos",()=>{
 assert.equal(rewardTemplates.length,8);
 for(const t of rewardTemplates){assert.ok(t.cost>=1&&t.cost<=1000);assert.ok(t.title.length>0&&t.title.length<=120);assert.ok(t.description.length<=1000);}
});
