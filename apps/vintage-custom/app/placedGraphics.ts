import { type ArtworkSize, type Graphic, type PrintCatalog } from "./graphics";
import { type GarmentKind } from "./garmentDimensions";
import { retailInkOptions, type InkOption } from "./inkOptions";
import { type InkPlateInput } from "./inkPlates";
import { getInkSlots, getPrintProfile } from "./graphicPrint";

export type PlacedGraphic = {
  id:string;
  graphicId:string;
  side:"front" | "back";
  retailInks:Record<string,string>;
  vintageInks:Record<string,string[]>;
  baseInks?:Record<string,string[]>;
  hiddenPlates:Record<string,number[]>;
};

export function resolveLayer(layer:PlacedGraphic, selected:Graphic, catalog:PrintCatalog, kind:GarmentKind,
  vintageId:string|undefined, enteredWidth:number|undefined) {
  const inks=retailInkOptions(selected.id,kind);
  const retailInk=inks.find(option=>option.label===layer.retailInks[kind]) ?? inks[0];
  const amber=selected.id==="daniel-caesar" && (!!vintageId || !!retailInk?.previewFile);
  const spec=catalog.graphics[selected.id];
  const film=catalog.films?.[selected.id]?.[amber ? "amber" : "default"];
  const graphic=film ? {...selected,file:film.file,uv:film.uv,plates:film.plates} :
    spec?.previewFile ? {...selected,file:spec.previewFile,uv:spec.previewUv} : selected;
  const slots=getInkSlots(graphic,amber);
  const sourceColors=slots.map(slot=>slot.color);
  const customColors=!!vintageId || inks.length===0;
  const colorKey=[vintageId ?? kind,film?.file].join("/");
  const colors=(vintageId ? layer.vintageInks : layer.baseInks)?.[colorKey] ?? sourceColors;
  const activeInk:InkOption|undefined=customColors ? {
    label:"잉크 색상",swatches:colors,sourceColors:slots.length>1 ? sourceColors : undefined,
    previewFile:amber ? "ink-daniel-caesar-amber.png" : undefined,
  } : retailInk;
  const recordedSize=film ?? spec;
  const aspect=getPrintProfile(graphic)?.aspect ?? graphic.aspect;
  const actualSize:ArtworkSize|undefined=recordedSize ?? (enteredWidth && enteredWidth>0 && aspect ?
    {widthMm:enteredWidth,heightMm:enteredWidth/aspect} : undefined);
  const profile=getPrintProfile(graphic,actualSize);
  const plateKey=[vintageId ?? kind,activeInk?.previewFile ?? ""].join("/");
  const hidden=layer.hiddenPlates[plateKey] ?? [];
  const visibility=slots.map((_,i)=>!hidden.includes(i));
  const plateColors=customColors ? colors : amber ? sourceColors : activeInk?.swatches ?? sourceColors;
  const physical=actualSize && profile ? {
    canvasWidthMm:actualSize.widthMm/(profile.uv[2]-profile.uv[0]),
    canvasHeightMm:actualSize.heightMm/(profile.uv[3]-profile.uv[1]),
  } : {};
  const input:InkPlateInput=graphic.plates?.length ? {plateUrls:graphic.plates.map(p=>"/reference/"+p.file),...physical} :
    {src:"/reference/"+(activeInk?.previewFile ?? graphic.file),sourceColors:slots.length>1 ? sourceColors : ["#000000"],...physical};
  const masks=film?.plates.map(p=>p.previewFile ?? p.file) ?? graphic.plates?.map(p=>p.file);
  let ink=activeInk;
  if (masks?.length) {
    ink={label:"분판",swatches:plateColors,layers:masks.map((file,i)=>({url:"/reference/"+file,color:plateColors[i],visible:visibility[i]}))};
  } else if (hidden.length || (amber && vintageId)) {
    ink={label:"분판",swatches:plateColors,derivedPlates:{input,visibility}};
  }
  return {layerId:layer.id,graphic,profile,ink,inks,activeInk,slots,sourceColors,colors,colorKey,customColors,
    plateKey,hidden,visibility,plateColors,input,actualSize,recordedSize,aspect,film,spec};
}
