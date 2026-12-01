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
  const colorKey=vintageId ? [vintageId,film?.file].join("/") : kind;
  const overrides=(vintageId ? layer.vintageInks : layer.baseInks)?.[colorKey];
  const initialColors=!vintageId && !amber && retailInk?.swatches.length===slots.length ? retailInk.swatches : sourceColors;
  const colors=overrides?.length===slots.length ? overrides : initialColors;
  const custom=!!vintageId || !!overrides || !retailInk;
  const activeInk:InkOption|undefined=custom ? {
    label:"잉크 색상",swatches:colors,sourceColors:slots.length>1 ? sourceColors : undefined,
  } : retailInk;
  const sourceFile=amber && !film ? "ink-daniel-caesar-amber.png" : graphic.file;
  const recordedSize=film ?? spec;
  const aspect=getPrintProfile(graphic)?.aspect ?? graphic.aspect;
  const actualSize:ArtworkSize|undefined=recordedSize ?? (enteredWidth && enteredWidth>0 && aspect ?
    {widthMm:enteredWidth,heightMm:enteredWidth/aspect} : undefined);
  const profile=getPrintProfile(graphic,actualSize);
  const plateKey=[vintageId ?? kind,amber ? "amber" : "default"].join("/");
  const hidden=layer.hiddenPlates[plateKey] ?? [];
  const visibility=slots.map((_,i)=>!hidden.includes(i));
  const plateColors=colors;
  const physical=actualSize && profile ? {
    canvasWidthMm:actualSize.widthMm/(profile.uv[2]-profile.uv[0]),
    canvasHeightMm:actualSize.heightMm/(profile.uv[3]-profile.uv[1]),
  } : {};
  const input:InkPlateInput=graphic.plates?.length ? {plateUrls:graphic.plates.map(p=>"/reference/"+p.file),...physical} :
    {src:"/reference/"+sourceFile,sourceColors:slots.length>1 ? sourceColors : ["#000000"],...physical};
  const masks=film?.plates.map(p=>p.previewFile ?? p.file) ?? graphic.plates?.map(p=>p.file);
  let ink=activeInk;
  if (masks?.length) {
    ink={label:"분판",swatches:plateColors,layers:masks.map((file,i)=>({url:"/reference/"+file,color:plateColors[i],visible:visibility[i]}))};
  } else if (hidden.length || (amber && custom)) {
    ink={label:"분판",swatches:plateColors,derivedPlates:{input,visibility}};
  }
  return {layerId:layer.id,graphic,profile,ink,inks,activeInk,slots,sourceColors,colors,colorKey,preset:overrides ? undefined : retailInk?.label,
    plateKey,hidden,visibility,plateColors,input,actualSize,recordedSize,aspect,film,spec};
}
