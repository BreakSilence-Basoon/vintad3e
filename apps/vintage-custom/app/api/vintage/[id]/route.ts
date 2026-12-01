import path from 'node:path';
import { isSafeId, readCatalog, readVintageImage } from '../catalog';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await context.params;
  if (!isSafeId(id)) return new Response(null, { status: 404 });
  let item;
  try {
    item = (await readCatalog()).find(entry => entry.id === id);
  } catch {
    return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!item) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  try {
    const query = new URL(request.url).searchParams;
    const variant = query.get('mask') === '1' ? 'masks' : query.get('cutout') === '1' ? 'cutouts' : undefined;
    if (variant) {
      const png = await readVintageImage(`${id}.png`, variant);
      return new Response(Uint8Array.from(png).buffer, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
    }
    if (query.get('thumb') === '1') {
      try {
        const thumbnail = await readVintageImage(`${id}.webp`, 'thumbs');
        return new Response(Uint8Array.from(thumbnail).buffer, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code !== 'ENOENT' && code !== 'ENOTDIR') throw error;
      }
    }
    const data = await readVintageImage(item.file);
    const ext = path.extname(item.file).toLowerCase();
    const type = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    return new Response(Uint8Array.from(data).buffer, { headers: { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return new Response(null, { status: code === 'ENOENT' || code === 'ENOTDIR' ? 404 : 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
