import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';

export type VintageItem = {
  id: string;
  name: string;
  group: string;
  file: string;
  pixels: [number, number];
  photoWidthCm?: number;
  fit?: {top:number; hem:number; lengthCm?:number; chestCm?:number};
};

export const vintageDirectory = path.join(process.cwd(), 'reference-private', 'vintage-original');
const sampleDirectory = path.join(process.cwd(), 'reference-private', 'orientdress');
type Collection = 'vintage' | 'orientdress';
const safeId = /^\d+$/;
const safeFile = /^[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i;

export function isSafeId(id: string): boolean {
  return safeId.test(id);
}

export async function readCatalog(collection: Collection = 'vintage', includeFit = false): Promise<VintageItem[]> {
  const directory = collection === 'orientdress' ? sampleDirectory : vintageDirectory;
  const input: unknown = JSON.parse(await readFile(path.join(directory, 'catalog.json'), 'utf8'));
  let fits:Record<string,NonNullable<VintageItem['fit']>>={};
  if (includeFit) {
    try {fits=JSON.parse(await readFile(path.join(directory,'photo-fit.json'),'utf8'));}
    catch(error) {if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;}
  }
  if (!Array.isArray(input)) throw new Error('Invalid vintage catalog');
  const ids = new Set<string>();
  return input.map((item: unknown) => {
    if (!item || typeof item !== 'object') throw new Error('Invalid vintage catalog entry');
    const entry = item as Record<string, unknown>;
    const { id, name, file, pixels } = entry;
    const group = collection === 'orientdress' ? '상의' : entry.group;
    if (typeof id !== 'string' || !safeId.test(id) || ids.has(id) ||
        typeof name !== 'string' || !name || typeof group !== 'string' || !group ||
        typeof file !== 'string' || !safeFile.test(file) || path.basename(file) !== file ||
        !Array.isArray(pixels) || pixels.length !== 2 ||
        !pixels.every(value => typeof value === 'number' && Number.isFinite(value) && value > 0)) {
      throw new Error('Invalid vintage catalog entry');
    }
    ids.add(id);
    const photoWidthCm = typeof entry.photoWidthCm === 'number' && Number.isFinite(entry.photoWidthCm) && entry.photoWidthCm > 0 ? entry.photoWidthCm : undefined;
    const candidate=fits[id];
    const fit=candidate && candidate.top>=0 && candidate.hem<=1 && candidate.hem>candidate.top ? candidate : undefined;
    const calibratedWidth=fit?.lengthCm && fit.lengthCm>0 ? fit.lengthCm*pixels[0]/((fit.hem-fit.top)*pixels[1]) : photoWidthCm;
    return { id, name, group, file, photoWidthCm:calibratedWidth, fit, pixels: [pixels[0], pixels[1]] as [number, number] };
  });
}

export async function readVintageImage(file: string, folder?: 'thumbs' | 'masks' | 'cutouts', collection: Collection = 'vintage'): Promise<Buffer> {
  if (!safeFile.test(file) || path.basename(file) !== file) throw new Error('Invalid vintage filename');
  const root = await realpath(collection === 'orientdress' ? sampleDirectory : vintageDirectory);
  const normalize = (value: string) => process.platform === 'win32' ? value.toLowerCase() : value;
  const parent = folder ? await realpath(path.join(root, folder)) : root;
  if (folder && normalize(path.dirname(parent)) !== normalize(root)) throw new Error('Invalid vintage asset path');
  const target = await realpath(path.join(parent, file));
  if (normalize(path.dirname(target)) !== normalize(parent)) throw new Error('Invalid vintage path');
  return readFile(target);
}
