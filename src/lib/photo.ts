import "server-only";import sharp from "sharp";
export async function validatedImage(file:FormDataEntryValue|null){
 if(!(file instanceof File)||!file.size||file.size>5*1024*1024)throw new Error("Select an image up to 5 MB.");
 const source=Buffer.from(await file.arrayBuffer());const image=sharp(source,{limitInputPixels:24000000});const meta=await image.metadata();
 if(!meta.format||!["png","jpeg","webp"].includes(meta.format))throw new Error("Choose a JPEG, PNG or WebP image.");
 return image.rotate().resize({width:1800,height:1800,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer();
}
