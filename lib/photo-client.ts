// Reduce only oversized images locally, before sending them to Storage.
// Keep supported small originals unchanged. No third-party image processing.
export async function preparePhoto(file:File,limit:number):Promise<File>{
 if(!["image/jpeg","image/png","image/webp"].includes(file.type))
  throw Error("Elige una imagen JPG, PNG o WebP. Para HEIC, conviértela a JPG.");
 if(file.size<=limit)return file;
 if(file.size>30*1024*1024)throw Error("La imagen original supera 30 MB. Reduce su tamaño e inténtalo otra vez.");
 const objectUrl=URL.createObjectURL(file);
 try{
  const image=new Image();
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error("No se pudo leer la imagen."));image.src=objectUrl;});
  if(!image.naturalWidth||!image.naturalHeight)throw Error("No se pudo leer la imagen.");
  const canvas=document.createElement("canvas");
  let maxEdge=limit<1024*1024?1280:2400;
  for(let attempt=0;attempt<4;attempt++){
   const scale=Math.min(1,maxEdge/Math.max(image.naturalWidth,image.naturalHeight));
   canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
   const ctx=canvas.getContext("2d");
   if(!ctx)throw Error("Tu navegador no pudo reducir esta foto.");
   ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
   for(const quality of [.87,.72,.55]){
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
    if(blob&&blob.size<=limit)return new File([blob],file.name.replace(/\.[^.]+$/,"")+".jpg",{type:"image/jpeg"});
   }
   maxEdge=Math.floor(maxEdge*.7);
  }
  throw Error("No se pudo reducir la foto al tamaño permitido.");
 }finally{URL.revokeObjectURL(objectUrl);}
}
