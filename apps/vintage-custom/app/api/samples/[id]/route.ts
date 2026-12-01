import { isSafeId, readCatalog, readVintageImage } from '../../vintage/catalog';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request, context: {params: Promise<{id:string}>}) {
  const {id} = await context.params;
  if (!isSafeId(id)) return new Response(null,{status:404});
  try {
    const item = (await readCatalog('orientdress')).find(entry => entry.id === id);
    if (!item) return new Response(null,{status:404});
    const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
    if (new URL(request.url).searchParams.get('thumb') === '1') {
      try {
        const thumb = await readVintageImage(id+'.webp','thumbs','orientdress');
        return new Response(Uint8Array.from(thumb).buffer,{headers:{...headers,'Content-Type':'image/webp'}});
      } catch(error) {
        if (!['ENOENT','ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error;
      }
    }
    const png = await readVintageImage(item.file,undefined,'orientdress');
    return new Response(Uint8Array.from(png).buffer,{headers:{...headers,'Content-Type':'image/png'}});
  } catch(error) {
    const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
    return new Response(null,{status:missing ? 404 : 503,headers:{'Cache-Control':'no-store'}});
  }
}
