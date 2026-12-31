import {test} from "node:test";
import assert from "node:assert/strict";
import {blank} from "../lib/model.ts";
import {newYearOfLetter,availableNewYearLetters,canAutoCelebrate,celebrationKey} from "../lib/newyear.ts";
const midnight=Date.parse("2027-01-01T04:00:00.000Z");
const letter={...blank("letter"),reveal_at:new Date(midnight).toISOString()};
test("reconoce exclusivamente medianoche del 1 de enero de Bolivia",()=>{
 assert.equal(newYearOfLetter(letter),2027);
 assert.equal(newYearOfLetter({...letter,reveal_at:"2027-01-01T00:00:00.000Z"}),null);
 assert.equal(newYearOfLetter({...letter,reveal_at:"2027-01-01T04:00:01.000Z"}),null);
 assert.equal(newYearOfLetter({...letter,reveal_at:"2028-01-01T04:00:00.000Z"}),2028);
 assert.equal(newYearOfLetter({...letter,kind:"experience"}),null);
});
test("solo se celebra una carta publicada y disponible desde medianoche",()=>{
 assert.deepEqual(availableNewYearLetters([letter],midnight-1),[]);
 assert.deepEqual(availableNewYearLetters([letter],midnight),[letter]);
 assert.equal(canAutoCelebrate(letter,midnight-1),false);
 assert.equal(canAutoCelebrate(letter,midnight),true);
 const draft={...letter,shared:false};assert.equal(canAutoCelebrate(draft,midnight),false);assert.deepEqual(availableNewYearLetters([draft],midnight),[]);
});
test("primera semana automática y después solo reproducción manual",()=>{
 assert.equal(canAutoCelebrate(letter,midnight+7*86400000-1),true);
 assert.equal(canAutoCelebrate(letter,midnight+7*86400000),false);
 assert.deepEqual(availableNewYearLetters([letter],midnight+40*86400000),[letter]);
});
test("la marca de celebración separa usuario, carta y programación",()=>{
 assert.notEqual(celebrationKey("ella",letter),celebrationKey("otro",letter));
 assert.notEqual(celebrationKey("ella",letter),celebrationKey("ella",{...letter,id:"another"}));
 assert.notEqual(celebrationKey("ella",letter),celebrationKey("ella",{...letter,reveal_at:"2028-01-01T04:00:00.000Z"}));
});
