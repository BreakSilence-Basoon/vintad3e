import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import type { ArtworkSize, Graphic, PrintCatalog, ScreenFrame, Film } from '../../graphics';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function localFile(name:string) {
  try {return JSON.parse(await readFile(path.join(process.cwd(),'reference-private',name),'utf8'));}
  catch (error) {if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined; throw error;}
}
const positive = (value:unknown):value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;
const filename = (value:unknown):value is string => typeof value === 'string' && /^[A-Za-z0-9_-]+\.(?:png|jpe?g|webp)$/i.test(value);

export async function GET() {
  const [specs, collection, originals, openEar] = await Promise.all([
    localFile('print-specs.json'),localFile('original-season-two.json'),localFile('native-plates.json'),localFile('native-plates-open-ear.json')
  ]);
  const frames:ScreenFrame[] = (specs?.frames ?? []).filter((f:ScreenFrame) => typeof f.id === 'string' && positive(f.widthMm) && positive(f.heightMm))
    .map(({id,widthMm,heightMm}:ScreenFrame) => ({id,widthMm,heightMm}));
  const graphics:Record<string,ArtworkSize> = {};
  for (const [id,val] of Object.entries(specs?.graphics ?? {})) {
    const v=val as ArtworkSize & {documentPixels?:number[];documentPpi?:number};
    if (!positive(v.widthMm) || !positive(v.heightMm)) continue;
    const canvas=v.documentPixels?.length===2 && v.documentPixels.every(positive) && positive(v.documentPpi) ?
      v.documentPixels.map(px=>Math.round(px/v.documentPpi!*254)/10) : [];
    graphics[id]={widthMm:v.widthMm,heightMm:v.heightMm,frameId:v.frameId,canvasWidthMm:canvas[0],canvasHeightMm:canvas[1],
      previewFile:filename(v.previewFile)?v.previewFile:undefined,previewUv:v.previewUv,stage:v.stage};
  }
  const seasonTwo:Graphic[] = (Array.isArray(collection) ? collection : collection?.graphics ?? [])
    .filter((g:Graphic) => typeof g.id === 'string' && typeof g.name === 'string' && filename(g.file))
    .map((g:Graphic) => ({id:g.id,name:g.name,file:g.file,series:'original-2',aspect:g.aspect,width:g.width,uv:g.uv,
      sourceColors:g.sourceColors, plates:g.plates?.filter(p => filename(p.file)).map(p => ({name:p.name,color:p.color,file:p.file}))}));
  const films:PrintCatalog['films']={};
  for(const [id,variants] of Object.entries({...originals,...openEar})) {
    for(const variant of ['default','amber'] as const) {
      const v=(variants as Partial<Record<'default'|'amber',Film>>)?.[variant];
      if(!v || !positive(v.widthMm) || !positive(v.heightMm) || !filename(v.file) ||
        !Array.isArray(v.uv) || v.uv.length!==4 || !v.uv.every(n=>Number.isFinite(n)&&n>=0&&n<=1) ||
        v.uv[2]<=v.uv[0] || v.uv[3]<=v.uv[1] || !Array.isArray(v.plates) || !v.plates.length ||
        !v.plates.every(p=>filename(p.file)&&filename(p.previewFile))) continue;
      (films[id]??={})[variant]={file:v.file,uv:v.uv,widthMm:v.widthMm,heightMm:v.heightMm,
        canvasWidthMm:v.canvasWidthMm,canvasHeightMm:v.canvasHeightMm,
        plates:v.plates.map(p=>({name:p.name,color:p.color,file:p.file,previewFile:p.previewFile}))};
    }
  }
  const files = new Set(await readdir(path.join(process.cwd(), 'reference-private')).catch((): string[] => []));
  const basePhotos = ['short','long','women-short','women-long','hoodie','zip-hoodie'].map(id => ({
    id, front: files.has(id === 'short' ? 'press-short.png' : `base-${id}.png`), back: files.has(`back-${id}.png`)
  }));
  return Response.json({frames,graphics,seasonTwo,films,basePhotos,hasSamples:files.has('orientdress')},{headers:{'Cache-Control':'no-store'}});
}
