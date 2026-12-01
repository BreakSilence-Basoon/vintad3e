import type { GarmentKind } from "./garmentDimensions";
import type { VintageProduct } from "./VintagePicker";

// Coordinates are percentages of the uncropped photo, including its transparent margin.
type Outline = ReadonlyArray<readonly [number, number]>;

const shortFront: Outline = [[25,17],[73,17],[76,37],[77,96],[17,95],[18,39]];
const shortBack: Outline = [[27,12],[72,12],[79,43],[80,96],[19,96],[20,45]];
const long: Outline = [[25,14],[69,14],[74,43],[79,98],[20,98],[20,44]];
const womenShort: Outline = [[20,13],[80,13],[78,41],[80,98],[20,98],[22,41]];
const womenLong: Outline = [[26,15],[72,15],[72,39],[75,78],[25,78],[26,39]];

const base: Record<GarmentKind, { front: Outline; back: Outline }> = {
  short: { front: shortFront, back: shortBack },
  long: { front: long, back: long },
  "women-short": { front: womenShort, back: womenShort },
  "women-long": { front: womenLong, back: womenLong },
  hoodie: {
    front: [[31,40],[69,40],[72,56],[78,89],[23,89],[27,57]],
    back: [[30,28],[69,28],[75,55],[76,85],[25,85],[25,55]],
  },
  "zip-hoodie": {
    front: [[29,31],[70,31],[79,52],[79,88],[21,88],[22,54]],
    back: [[29,35],[71,35],[79,51],[79,89],[20,89],[21,51]],
  },
};

// The photographed vintage pieces are flat and centered. These narrower pieces
// and cropped jackets need a smaller column than the regular flat lays.
const narrow = new Set(["185176","185177","185184","198932","191348","198939","202002","202003","189471","189474","192104"]);
const hooded = new Set(["182191","182049","184189","184190","182046","204551","210904","204530","204561","184191","207243","210903","210902","184192","208088","208087","184193","206009","181953","184174"]);

function vintageOutline(item: VintageProduct): Outline | undefined {
  if (item.group !== "상의" && item.group !== "아우터") return;
  // Its sleeves cross in front of the zip. Only the exposed chest is printable.
  if (item.id === "184175") return [[30,32],[71,32],[71,45],[50,65],[36,49]];
  const shoulder = (item.fit?.top ?? 0.18) * 100;
  const hem = (item.fit?.hem ?? 0.80) * 100;
  const length = hem - shoulder;
  const upperY = shoulder + length * (hooded.has(item.id) ? 0.35 : 0.23);
  const waistY = shoulder + length * 0.54;
  const lowerY = hem - length * 0.05;
  const left = narrow.has(item.id) ? 36 : 31;
  const right = 100 - left;
  if (["182231","204549","204567"].includes(item.id)) {
    return [[left+2,upperY],[50,shoulder+length*0.51],[right-2,upperY],[right,waistY],[right,lowerY],[left,lowerY],[left,waistY]];
  }
  return [[left+2,upperY],[right-2,upperY],[right,waistY],[right,lowerY],[left,lowerY],[left,waistY]];
}

export function torsoClip(garment: GarmentKind, side: "front" | "back", vintage?: VintageProduct): string | undefined {
  const points = vintage ? vintageOutline(vintage) : base[garment][side];
  return points && "polygon(" + points.map(([x,y]) => `${x}% ${y}%`).join(", ") + ")";
}
