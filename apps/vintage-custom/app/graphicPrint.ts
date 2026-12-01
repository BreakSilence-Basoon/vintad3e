import type { ArtworkSize, Graphic } from "./graphics";
import { printProfiles, type PrintProfile } from "./garment3d/printProfiles";
import { vintageSlots } from "./VintageInks";

export function getPrintProfile(graphic:Graphic | undefined, size?:ArtworkSize):PrintProfile | undefined {
  if (!graphic) return;
  const estimated = printProfiles[graphic.id];
  const uv = graphic.uv ?? estimated?.uv ?? [0,0,1,1];
  if (size) return {width:size.widthMm/10,aspect:size.widthMm/size.heightMm,uv};
  if (estimated) return estimated;
  if (graphic.width && graphic.aspect) return {width:graphic.width,aspect:graphic.aspect,uv};
}

export function getInkSlots(graphic:Graphic | undefined, amber:boolean) {
  if (graphic?.plates?.length) return graphic.plates.map(p=>({label:p.name,color:p.color}));
  if (graphic?.sourceColors?.length) return graphic.sourceColors.map((color,i)=>({label:`잉크 ${i+1}`,color}));
  if (amber) return [{label:"명암",color:"#34342d"},{label:"앰버",color:"#cd9a62"}];
  return vintageSlots(graphic?.id ?? "");
}
