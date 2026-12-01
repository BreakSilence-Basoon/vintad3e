import { readCatalog } from '../vintage/catalog';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const items = await readCatalog('orientdress',true);
    return Response.json(items.map(({id,name,group,pixels,photoWidthCm,fit}) => ({
      id:'orientdress-' + id, name, group, photoWidthCm, fit, width:pixels[0], height:pixels[1], image:`/api/samples/${id}`,
    })), { headers:{'Cache-Control':'no-store'} });
  } catch {
    return Response.json({error:'Sample catalog unavailable'}, {status:503,headers:{'Cache-Control':'no-store'}});
  }
}
