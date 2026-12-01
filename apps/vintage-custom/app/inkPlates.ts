"use client";

import { separateSpotPixels } from "./SpotInkArtwork";

type Color = [number, number, number, number];
type Preview = { colors?: string[]; visible?: boolean[]; canvasWidthMm?: number; canvasHeightMm?: number };
export type InkPlateInput = Preview & (
  | { src: string; sourceColors?: string[]; background?: "white" | "transparent" }
  | { plateUrls: string[] }
);
export type InkPlate = { index: number; blob: Blob; color?: string; visible: boolean };
export type InkPlateResult = { width: number; height: number; plates: InkPlate[] };

function color(value: string): Color {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx || !CSS.supports("color", value)) throw new Error(`Invalid source color: ${value}`);
  ctx.fillStyle = "#010203"; ctx.fillStyle = value; const a = ctx.fillStyle;
  ctx.fillStyle = "#040506"; ctx.fillStyle = value;
  if (ctx.fillStyle !== a) throw new Error(`Unresolved source color: ${value}`);
  ctx.fillRect(0, 0, 1, 1);
  const p = ctx.getImageData(0, 0, 1, 1).data;
  if (p[3] !== 255) throw new Error("Source colors must be opaque");
  return [p[0], p[1], p[2], p[3]];
}

// RGBA on a transparent source represents a mixture of the specified inks,
// not an ink mixed with white paper. Project onto the source-color triangle.
export function separateTransparentPixels(data: Uint8ClampedArray, sources: Color[]): Uint8Array[] {
  if (sources.length < 1 || sources.length > 3) throw new Error("Expected one to three source inks");
  const result = sources.map(() => new Uint8Array(data.length / 4));
  for (let p = 0; p < data.length / 4; p++) {
    const pos = p * 4, alpha = data[pos + 3];
    if (!alpha) continue;
    if (sources.length === 1) { result[0][p] = alpha; continue; }
    const rgb = [data[pos], data[pos + 1], data[pos + 2]];
    let bestError = Infinity, best = sources.map(() => 0);
    const consider = (weights: number[]) => {
      const c = [0, 0, 0];
      for (let i = 0; i < sources.length; i++) for (let j = 0; j < 3; j++) c[j] += weights[i] * sources[i][j];
      const error = (rgb[0]-c[0])**2 + (rgb[1]-c[1])**2 + (rgb[2]-c[2])**2;
      if (error < bestError) { bestError = error; best = weights; }
    };
    for (let i = 0; i < sources.length; i++) for (let j = i + 1; j < sources.length; j++) {
      const v = sources[j].slice(0, 3).map((x, k) => x - sources[i][k]);
      const norm = v.reduce((sum, x) => sum + x*x, 0);
      if (!norm) throw new Error("Source colors must be distinct");
      const t = Math.max(0, Math.min(1, v.reduce((sum, x, k) => sum + x * (rgb[k] - sources[i][k]), 0) / norm));
      const w = sources.map(() => 0); w[i] = 1-t; w[j] = t; consider(w);
    }
    if (sources.length === 3) {
      const a = sources[0], u = sources[1].slice(0,3).map((x,k) => x-a[k]), v = sources[2].slice(0,3).map((x,k) => x-a[k]);
      const dot = (x: number[], y: number[]) => x.reduce((sum, n, k) => sum+n*y[k], 0);
      const d = rgb.map((x,k) => x-a[k]), uu=dot(u,u), uv=dot(u,v), vv=dot(v,v), det=uu*vv-uv*uv;
      if (det > 1e-6) {
        const x=(dot(d,u)*vv-dot(d,v)*uv)/det, y=(dot(d,v)*uu-dot(d,u)*uv)/det;
        if (x>=0 && y>=0 && x+y<=1) consider([1-x-y,x,y]);
      }
    }
    for (let i = 0; i < sources.length; i++) result[i][p] = Math.round(alpha * best[i]);
  }
  return result;
}

// Convert opaque white-paper artwork into spot coverages using the same
// source-color separation used by the existing preview. Preview colors never
// enter this calculation.
export function separateWhitePixels(data: Uint8ClampedArray, sources: Color[]): Uint8Array[] {
  if (sources.length < 1 || sources.length > 3) throw new Error("Expected one to three source inks");
  if (sources.some(s => (255-s[0])**2+(255-s[1])**2+(255-s[2])**2 < 900)) throw new Error("A source ink is too close to white paper");
  const { weights, alpha } = separateSpotPixels(data, sources);
  return sources.map((_, i) => Uint8Array.from(alpha, (a, p) => Math.round(a * weights[p*sources.length+i] / 255)));
}

async function readImage(src: string): Promise<ImageData> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve(); image.onerror = () => reject(new Error(`Unable to load artwork: ${src}`)); image.src = src;
  });
  const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !canvas.width || !canvas.height) throw new Error("Cannot read artwork canvas");
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Remove browser-default pHYs and add verified whole-canvas dimensions if provided. */
export function setPngPhysicalSize(bytes: Uint8Array, width: number, height: number, widthMm?: number, heightMm?: number): Uint8Array {
  if ((widthMm === undefined) !== (heightMm === undefined)) throw new Error("Provide both canvas dimensions in mm");
  let ppmX = 0, ppmY = 0;
  if (widthMm !== undefined && heightMm !== undefined) {
    if (![widthMm, heightMm, width, height].every(n => Number.isFinite(n) && n > 0)) throw new Error("Canvas dimensions must be positive");
    ppmX = Math.round(width * 1000 / widthMm); ppmY = Math.round(height * 1000 / heightMm);
    if (ppmX < 1 || ppmY < 1 || ppmX > 0xffffffff || ppmY > 0xffffffff) throw new Error("Canvas resolution is out of PNG range");
  }
  const signature = [137,80,78,71,13,10,26,10];
  if (bytes.length < 33 || signature.some((n,i) => bytes[i] !== n)) throw new Error("Invalid PNG");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts: Uint8Array[] = [bytes.subarray(0,8)];
  let offset = 8, seenHeader = false, seenEnd = false;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset), end = offset + 12 + length;
    if (end > bytes.length) throw new Error("Invalid PNG chunk");
    const type = String.fromCharCode(...bytes.subarray(offset+4, offset+8));
    if (!seenHeader && (type !== "IHDR" || length !== 13)) throw new Error("Invalid PNG header");
    if (type !== "pHYs") parts.push(bytes.subarray(offset, end));
    if (type === "IHDR") {
      if (seenHeader || view.getUint32(offset+8) !== width || view.getUint32(offset+12) !== height) throw new Error("PNG dimensions differ from canvas");
      seenHeader = true;
      if (ppmX) {
        const chunk = new Uint8Array(21), cv = new DataView(chunk.buffer);
        cv.setUint32(0,9); chunk.set([112,72,89,115],4); cv.setUint32(8,ppmX); cv.setUint32(12,ppmY); chunk[16]=1;
        cv.setUint32(17,crc32(chunk.subarray(4,17))); parts.push(chunk);
      }
    }
    offset=end;
    if (type === "IEND") { seenEnd=true; break; }
  }
  if (!seenEnd || offset !== bytes.length) throw new Error("Invalid PNG ending");
  const out = new Uint8Array(parts.reduce((n,p) => n+p.length,0));
  let cursor=0; for (const part of parts) { out.set(part,cursor); cursor+=part.length; }
  return out;
}

async function png(width: number, height: number, alpha: Uint8Array, widthMm?: number, heightMm?: number): Promise<Blob> {
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Cannot create plate canvas");
  const pixels = ctx.createImageData(width, height);
  for (let i = 0; i < alpha.length; i++) pixels.data[i*4+3] = alpha[i];
  ctx.putImageData(pixels, 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("PNG encoding failed")), "image/png"));
  const output = setPngPhysicalSize(new Uint8Array(await blob.arrayBuffer()), width, height, widthMm, heightMm);
  return new Blob([output.buffer as ArrayBuffer], { type: "image/png" });
}

/** Returns one full-canvas black PNG per source plate. Preview visibility is metadata only. */
export async function generateInkPlates(input: InkPlateInput): Promise<InkPlateResult> {
  let width: number, height: number, layers: Uint8Array[];
  if ("plateUrls" in input) {
    if (!input.plateUrls.length) throw new Error("Provide at least one plate URL");
    const images = await Promise.all(input.plateUrls.map(readImage));
    width = images[0].width; height = images[0].height;
    if (images.some(im => im.width !== width || im.height !== height)) throw new Error("Plate dimensions do not match");
    layers = images.map(im => Uint8Array.from({ length: width*height }, (_, p) => im.data[p*4+3]));
  } else {
    const image = await readImage(input.src); width = image.width; height = image.height;
    const sources = (input.sourceColors?.length ? input.sourceColors : ["#000000"]).map(color);
    if (sources.length > 3 || new Set(sources.map(s => s.slice(0,3).join(","))).size !== sources.length) throw new Error("Use one to three distinct source colors");
    const transparent = input.background ? input.background === "transparent" : image.data.some((value, i) => i%4===3 && value<255);
    layers = transparent ? separateTransparentPixels(image.data, sources) : separateWhitePixels(image.data, sources);
  }
  const plates = await Promise.all(layers.map(async (layer, index) => ({ index, blob: await png(width, height, layer, input.canvasWidthMm, input.canvasHeightMm), color: input.colors?.[index], visible: input.visible?.[index] ?? true })));
  return { width, height, plates };
}

/** Download a generated plate in response to a user gesture. */
export function downloadInkPlate(plate: InkPlate, filename: string): void {
  const url = URL.createObjectURL(plate.blob), link = document.createElement("a");
  link.href = url; link.download = (filename.replace(/[\\/:*?"<>|]/g, "_").replace(/\.png$/i, "") || `plate-${plate.index+1}`) + ".png";
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
