export type Graphic = {
  id: string;
  name: string;
  file: string;
  series: 'original' | 'original-2' | 'artist';
  plates?: {name:string; color:string; file:string}[];
  sourceColors?: string[];
  aspect?: number;
  width?: number;
  uv?: [number,number,number,number];
};

export type ArtworkSize = {
  widthMm:number; heightMm:number; frameId?:string;
  canvasWidthMm?:number; canvasHeightMm?:number;
  previewFile?:string; previewUv?:[number,number,number,number]; stage?:string;
};
export type Film = ArtworkSize & {
  file:string;
  plates:{name:string; color:string; file:string; previewFile?:string}[];
  uv:[number,number,number,number];
};
export type ScreenFrame = {id:string; widthMm:number; heightMm:number};
export type PrintCatalog = {graphics:Record<string,ArtworkSize>; frames:ScreenFrame[]; seasonTwo:Graphic[];
  basePhotos?:{id:string;front:boolean;back:boolean}[]; hasSamples?:boolean;
  films:Record<string,Partial<Record<'default'|'amber',Film>>>};

export function printSide(id?:string) {
  return id==="loft-floor-plan" || id==="open-ear" ? "back" : "front";
}

export const graphics: Graphic[] = [
  { id: 'open-ear-2tone', name: 'OPEN EAR 2Tone', file: 'prod-1-open-ear-2tone.jpg', series: 'original' },
  { id: 'original-logo', name: 'Original logo', file: 'prod-2-original-logo.jpg', series: 'original' },
  { id: 'doodle-1', name: 'Doodle #1', file: 'prod-3-doodle-1.jpg', series: 'original' },
  { id: 'doodle-2', name: 'Doodle #2', file: 'prod-12-doodle-2.jpg', series: 'original' },
  { id: 'doodle-3', name: 'Doodle #3', file: 'prod-7-doodle-3.jpg', series: 'original' },
  { id: 'loft-floor-plan', name: 'Loft Floor Plan', file: 'prod-4-loft-floor-plan.jpg', series: 'original' },
  { id: 'find-somewhere', name: 'FIND SOMEWHERE', file: 'prod-5-find-somewhere.jpg', series: 'original' },
  { id: 'open-ear', name: 'OPEN EAR', file: 'prod-8-open-ear.jpg', series: 'original' },
  { id: 'clothes-pile', name: 'CLOTHES PILE', file: 'prod-10-clothes-pile.jpg', series: 'original' },
  { id: 'play-and-dress', name: 'PLAY AND DRESS', file: 'prod-16-play-and-dress.jpg', series: 'original' },
  { id: 'eyes', name: 'EYES', file: 'prod-18-eyes.png', series: 'original' },
  { id: 'lauryn-hill', name: 'Lauryn Hill', file: 'prod-6-lauryn-hill.jpg', series: 'artist' },
  { id: 'sade', name: 'Sade', file: 'prod-9-sade.jpg', series: 'artist' },
  { id: 'daniel-caesar', name: 'Daniel Caesar', file: 'prod-11-daniel-caesar.jpg', series: 'artist' },
  { id: 'mac-miller', name: 'Mac Miller', file: 'prod-13-mac-miller.jpg', series: 'artist' },
  { id: 'frank-ocean', name: 'Frank Ocean', file: 'prod-14-frank-ocean.jpg', series: 'artist' },
  { id: 'steve-lacy', name: 'Steve Lacy', file: 'prod-15-steve-lacy.jpg', series: 'artist' },
];
