import type { GarmentKind } from "./garmentDimensions";

export type InkOption = {
  label: string;
  swatches: string[];
  sourceColors?: string[];
  derivedPlates?: {input:import("./inkPlates").InkPlateInput; visibility:boolean[]};
  layers?: {url:string;color:string; visible:boolean}[];
  // A flattened multicolor reference keeps the original layer assignment.
  preserveArtwork?: boolean;
  previewFile?: string;
};

// Swatches approximate the photographed inks on screen.
const black: InkOption = { label: "Black", swatches: ["#171717"] };
const burntRed: InkOption = { label: "Burnt-Red", swatches: ["#ae3935"] };
const skyBlue: InkOption = { label: "Sky-Blue", swatches: ["#1996b1"] };
const evergreen: InkOption = { label: "Evergreen", swatches: ["#40875c"] };
const amber: InkOption = {
  label: "Amber-Yellow", swatches: ["#cd9a62"], previewFile: "ink-daniel-caesar-amber.png",
};
const overprint: InkOption = {
  label: "Black + Burnt-Red", swatches: [black.swatches[0], burntRed.swatches[0]], preserveArtwork: true,
};
const longOverprint: InkOption = { ...overprint, label: "Black + Red" };
const floorPlan: InkOption = {
  label: "Black + Red + Green", swatches: ["#191817", "#af2328", "#42832a"], preserveArtwork: true,
};

const artistColors: Record<string, { signature: InkOption; garments: GarmentKind[] }> = {
  "sade": { signature: burntRed, garments: ["short","long","women-short","women-long","hoodie","zip-hoodie"] },
  "lauryn-hill": { signature: burntRed, garments: ["short","long","women-short","women-long"] },
  "mac-miller": { signature: skyBlue, garments: ["short","long","women-short","women-long","hoodie","zip-hoodie"] },
  "steve-lacy": { signature: skyBlue, garments: ["short","long","hoodie","zip-hoodie"] },
  "frank-ocean": { signature: evergreen, garments: ["short","long"] },
  "daniel-caesar": { signature: amber, garments: ["short","long"] },
};

const blackOriginals: Record<string, GarmentKind[]> = {
  "original-logo": ["short","long"],
  "doodle-1": ["short"], "doodle-2": ["short"], "doodle-3": ["short"],
  "find-somewhere": ["short","long","women-short","women-long"],
  "play-and-dress": ["short","long"],
  "open-ear": ["short","long","women-short","women-long"],
  "clothes-pile": ["short","long"],
};

export const vintagePalette: InkOption[] = [
  black, { label: "White", swatches: ["#ffffff"] }, burntRed, skyBlue, evergreen, amber,
];

export function retailInkOptions(id: string, garment: GarmentKind): InkOption[] {
  const artist = artistColors[id];
  if (artist) return artist.garments.includes(garment) ? [black, artist.signature] : [];
  const hood = garment === "hoodie" || garment === "zip-hoodie";
  if (id === "eyes") return garment === "women-short" ? [black, burntRed, skyBlue] : [];
  if (id === "loft-floor-plan") return hood ? [floorPlan] : [];
  if (id === "open-ear-2tone") {
    if (hood) return [overprint];
    return garment === "long" ? [longOverprint] : [];
  }
  if ((id === "open-ear" || id === "clothes-pile") && hood) return [black, burntRed];
  return blackOriginals[id]?.includes(garment) ? [black] : [];
}
