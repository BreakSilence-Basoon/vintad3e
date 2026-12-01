"use client";

import { useEffect, useState, type CSSProperties } from "react";

type Props = { src: string; sourceColors: string[]; colors: string[]; style: CSSProperties };
type Color = [number, number, number, number];
type Separation = { width: number; height: number; weights: Uint8Array; alpha: Uint8Array; count: number };

// Bounded cache: separation is independent of the selected replacement inks.
const cache = new Map<string, Promise<Separation>>();
const CACHE_LIMIT = 4;

function parseColor(color: string): Color | null {
  if (!CSS.supports("color", color)) return null;
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!c) return null;
  // Canvas does not resolve currentColor or CSS variables in this context.
  c.fillStyle = "#010203";
  c.fillStyle = color;
  const first = c.fillStyle;
  c.fillStyle = "#040506";
  c.fillStyle = color;
  if (c.fillStyle !== first) return null;
  c.fillRect(0, 0, 1, 1);
  const p = c.getImageData(0, 0, 1, 1).data;
  return [p[0], p[1], p[2], p[3]];
}

// Approximate each pixel as white paper plus non-negative contributions from
// the declared inks. This is a visual approximation of a flattened image.
export function separateSpotPixels(data: Uint8ClampedArray, sources: Color[]): { weights: Uint8Array; alpha: Uint8Array } {
  const count = sources.length, pixels = data.length / 4;
  const weights = new Uint8Array(pixels * count), alpha = new Uint8Array(pixels);
  const v = sources.map(s => [255 - s[0], 255 - s[1], 255 - s[2]]);
  const norms = v.map(a => a[0] ** 2 + a[1] ** 2 + a[2] ** 2);
  const w = new Float64Array(count);
  for (let p = 0; p < pixels; p++) {
    const i = p * 4;
    alpha[p] = data[i + 3];
    if (!alpha[p]) continue;
    const d0 = 255 - data[i], d1 = 255 - data[i + 1], d2 = 255 - data[i + 2];
    if (Math.max(d0, d1, d2) <= 2) continue;
    let best = 0, bestAmount = 0, bestError = Infinity;
    for (let j = 0; j < count; j++) {
      const amount = Math.max(0, Math.min(1, (d0*v[j][0] + d1*v[j][1] + d2*v[j][2]) / norms[j]));
      const error = (d0-amount*v[j][0])**2 + (d1-amount*v[j][1])**2 + (d2-amount*v[j][2])**2;
      if (error < bestError) { best = j; bestAmount = amount; bestError = error; }
      w[j] = 0;
    }
    w[best] = bestAmount;
    let r0 = d0 - bestAmount*v[best][0], r1 = d1 - bestAmount*v[best][1], r2 = d2 - bestAmount*v[best][2];
    // Coordinate descent retains mixtures at JPEG/anti-aliased boundaries.
    for (let pass = 0; pass < 12; pass++) for (let j = 0; j < count; j++) {
      const change = Math.max(-w[j], (r0*v[j][0] + r1*v[j][1] + r2*v[j][2]) / norms[j]);
      w[j] += change;
      r0 -= change*v[j][0]; r1 -= change*v[j][1]; r2 -= change*v[j][2];
    }
    let total = 0;
    for (let j = 0; j < count; j++) total += w[j];
    const scale = total > 1 ? 1 / total : 1;
    for (let j = 0; j < count; j++) weights[p*count+j] = Math.round(255*w[j]*scale);
  }
  return { weights, alpha };
}

export function composeSpotPixels(separation: Separation, inks: Color[]): Uint8ClampedArray {
  const { weights, alpha, count } = separation;
  const output = new Uint8ClampedArray(alpha.length * 4);
  for (let p = 0; p < alpha.length; p++) {
    let total = 0, r = 0, g = 0, b = 0;
    for (let j = 0; j < count; j++) {
      const amount = weights[p*count+j] * inks[j][3] / 255;
      total += amount; r += amount*inks[j][0]; g += amount*inks[j][1]; b += amount*inks[j][2];
    }
    if (!total) continue;
    const i = p*4;
    output[i] = r/total; output[i+1] = g/total; output[i+2] = b/total;
    output[i+3] = alpha[p] * Math.min(255, total) / 255;
  }
  return output;
}

function getSeparation(src: string, sourceColors: string[], sources: Color[]): Promise<Separation> {
  const key = JSON.stringify([src, sourceColors]);
  const hit = cache.get(key);
  if (hit) { cache.delete(key); cache.set(key, hit); return hit; }
  const promise = new Promise<Separation>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context || !canvas.width || !canvas.height) throw new Error("Image unavailable");
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        resolve({ width: canvas.width, height: canvas.height, count: sources.length, ...separateSpotPixels(pixels.data, sources) });
      } catch (error) { reject(error); }
    };
    image.onerror = () => reject(new Error("Image load failed"));
    image.src = src;
  });
  cache.set(key, promise);
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  promise.catch(() => { if (cache.get(key) === promise) cache.delete(key); });
  return promise;
}

export default function SpotInkArtwork({ src, sourceColors, colors, style }: Props) {
  const key = JSON.stringify([src, sourceColors, colors]);
  const [result, setResult] = useState<{ key: string; url: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    const sources = sourceColors.map(parseColor), inks = colors.map(parseColor);
    if (!sources.length || sources.length !== inks.length || sources.length > 3 ||
        sources.some(c => !c || c[3] !== 255 || (255-c[0])**2+(255-c[1])**2+(255-c[2])**2 < 900) ||
        inks.some(c => !c)) {
      setResult({ key, url: src });
      return () => { cancelled = true; };
    }
    getSeparation(src, sourceColors, sources as Color[]).then(separation => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = separation.width; canvas.height = separation.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      const pixels = context.createImageData(canvas.width, canvas.height);
      pixels.data.set(composeSpotPixels(separation, inks as Color[]));
      context.putImageData(pixels, 0, 0);
      if (!cancelled) setResult({ key, url: canvas.toDataURL("image/png") });
    }).catch(() => { if (!cancelled) setResult({ key, url: src }); });
    return () => { cancelled = true; };
  }, [key]);
  return <img src={result?.key === key ? result.url : undefined} alt="" draggable={false} style={style} />;
}
