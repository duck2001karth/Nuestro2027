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

import { canEdit, canReviewProposal, proposalReviewStatuses, isPlan, isConfirmedPlan, normalizePartnerProposal } from "../lib/model.ts";
test("ella puede proponer una cita sin administrar sorpresas",()=>{
 assert.equal(canWrite("proposal","partner"),true);
 assert.equal(canWrite("experience","partner"),false);
 const draft={...blank("proposal"),owner:"ella",title:"Cena"};
 assert.equal(draft.status,"pending");
 assert.equal(canEdit(draft,"partner","ella"),true);
 assert.equal(canEdit(draft,"partner","otro"),false);
 assert.equal(canEdit({...draft,status:"confirmed"},"partner","ella"),false);
 assert.equal(canEdit({...draft,status:"changes_requested"},"partner","ella"),true);
 assert.equal(canEdit({...draft,status:"confirmed"},"admin","admin"),false);
 assert.equal(canReviewProposal({...draft,status:"confirmed"},"admin"),true);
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

import { entryPhotos, photoPatch, mapLinks, validMapsUrl, validPhotoFields } from "../lib/model.ts";
test("conserva las portadas antiguas y permite reordenar hasta cinco fotos",()=>{
 const old={image:"storage:old"};
 assert.deepEqual(entryPhotos(old),["storage:old"]);
 assert.deepEqual(photoPatch(["b","a","b","c","d","e","f"]),{image:"b",photos:["a","c","d","e"]});
 assert.deepEqual(photoPatch([]),{image:"",photos:[]});
});
test("mapa exacto compartido y ruta a la dirección, con búsqueda alternativa",()=>{
 const e={...blank("experience"),place:"Café Jardín",address:"Av. Norte, Santa Cruz",map_url:"https://maps.app.goo.gl/abcXYZ123"};
 assert.equal(mapLinks(e).map,e.map_url);
 assert.equal(new URL(mapLinks(e).directions).searchParams.get("destination"),e.address);
 const search=mapLinks({...e,map_url:""}).map;
 assert.equal(new URL(search).searchParams.get("query"),"Café Jardín, Av. Norte, Santa Cruz");
 assert.equal(mapLinks({...e,address:""}).directions,"");
});
test("solo enlaces HTTPS de Google Maps, nunca URLs arbitrarias",()=>{
 for(const url of ["https://maps.app.goo.gl/xYz","https://goo.gl/maps/abc123","https://www.google.com/maps/place/Cafe","https://maps.google.com/?q=12,34",""])assert.equal(validMapsUrl(url),true,url);
 for(const url of ["javascript:alert(1)","https://maps.app.goo.gl.evil.test/x","http://maps.app.goo.gl/abc","https://google.com@evil.test/maps","https://www.google.com/url?q=evil","https://u@maps.google.com/maps"])assert.equal(validMapsUrl(url),false,url);
});
test("los modos de sorpresa no persisten la ubicación ni ninguna foto",()=>{
 for(const mode of ["date","clue"] as const){
  const e={...blank("experience"),mode,place:"Secreto",address:"Calle 1",map_url:"https://maps.app.goo.gl/ABC",image:"storage:cover",photos:["storage:other"]};
  const p=payload(e);
  assert.deepEqual([p.place,p.address,p.map_url,p.image,p.photos],["","","","",[]]);
  assert.deepEqual(mapLinks(e),{map:"",directions:""});
 }
});
test("cambiar de opinión elimina la ubicación alternativa",()=>{
 const e={...blank("response"),status:"accepted",place:"Café",address:"Calle 1",map_url:"https://maps.app.goo.gl/ABC"};
 assert.equal(payload(e).map_url,"");assert.equal(payload(e).address,"");assert.equal(mapLinks(e).map,"");
});
test("API limita las fotografías adicionales a archivos de Storage",()=>{
 const path="storage:123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-426614174001.jpg";
 assert.equal(validPhotoFields({...blank("experience"),image:path,photos:[path]}),true);
 assert.equal(validPhotoFields({...blank("experience"),photos:[path]}),false);
 assert.equal(validPhotoFields({...blank("experience"),image:path,photos:Array(5).fill(path)}),false);
 assert.equal(validPhotoFields({...blank("experience"),image:path,photos:["https://example.com/photo.jpg"]}),false);
});
