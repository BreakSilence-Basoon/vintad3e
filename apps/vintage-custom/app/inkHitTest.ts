import type { InkOption } from "./inkOptions";

type Source = {url:string; alphaOnly:boolean};
type Raster = {width:number; height:number; pixels:Uint8ClampedArray};
export type HitCache = Map<string, {raster?:Raster}>;

export function hitSources(file:string, ink?:InkOption): Source[] {
  if (ink?.layers) return ink.layers.filter(p=>p.visible).map(p=>({url:p.url,alphaOnly:true}));
  return [{url:"/reference/"+(ink?.previewFile ?? file),alphaOnly:!!ink?.previewFile && !ink.sourceColors}];
}

// CSS masks do not change which element receives a pointer. Sample a small
// copy of each source so holes in a top print can expose the layer below it.
export function syncHitCache(cache:HitCache, urls:Set<string>) {
  for (const key of cache.keys()) if (!urls.has(key)) cache.delete(key);
  for (const url of urls) {
    if (cache.has(url)) continue;
    const entry:{raster?:Raster}={};
    cache.set(url,entry);
    const image=new Image();
    image.onload=()=>{
      if (cache.get(url)!==entry) return;
      const ratio=Math.min(1,384/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
      const context=canvas.getContext("2d");
      if (!context) return;
      try {
        context.drawImage(image,0,0,canvas.width,canvas.height);
        entry.raster={width:canvas.width,height:canvas.height,pixels:context.getImageData(0,0,canvas.width,canvas.height).data};
      } catch { /* Fall back to the draggable box if a source cannot be sampled. */ }
    };
    image.src=url;
  }
}

export function isInkAt(cache:HitCache, sources:Source[], u:number, v:number) {
  return sources.some(({url,alphaOnly})=>{
    const raster=cache.get(url)?.raster;
    if (!raster) return false;
    const x=Math.max(0,Math.min(raster.width-1,Math.floor(u*raster.width)));
    const y=Math.max(0,Math.min(raster.height-1,Math.floor(v*raster.height)));
    const offset=(y*raster.width+x)*4;
    const p=raster.pixels;
    const coverage=alphaOnly ? 1 : 1-(0.2126*p[offset]+0.7152*p[offset+1]+0.0722*p[offset+2])/255;
    return p[offset+3]*coverage>8;
  });
}
