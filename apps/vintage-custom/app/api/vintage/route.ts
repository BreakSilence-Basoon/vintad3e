import { readCatalog } from './catalog';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(): Promise<Response> {
  try {
    const items = await readCatalog('vintage',true);
    return Response.json(items.map(({ id, name, group, pixels, photoWidthCm, fit }) => ({
      id, name, group, photoWidthCm, fit, width: pixels[0], height: pixels[1], image: `/api/vintage/${id}`,
    })), { headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return Response.json({ error: 'Vintage catalog unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
