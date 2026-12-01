"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { garmentDimensions, type GarmentKind, type GarmentSize } from "./garmentDimensions";
import { printProfiles, type PrintProfile } from "./garment3d/printProfiles";
import fits from "./photoFits.json";
import type { VintageProduct } from "./VintagePicker";
import InkArtwork from "./InkArtwork";
import type { InkOption } from "./inkOptions";
import { printSide } from "./graphics";
import { torsoClip } from "./torsoClip";
import { hitSources, isInkAt, syncHitCache, type HitCache } from "./inkHitTest";

type Fit = { width:number; height:number; chestPx:number; centerX:number; shoulderY:number; hemY:number };
type Graphic = {id:string; name:string; file:string; series:string};
export type PrintSide = "front" | "back";
export type PrintLayer = { layerId:string; graphic:Graphic; ink?:InkOption; profile?:PrintProfile };
type Props = {
  garment: GarmentKind; size: GarmentSize; side: PrintSide; enlarged: boolean;
  vintage?: VintageProduct;
  ink?: InkOption;
  profile?: PrintProfile;
  graphic?: Graphic;
  layers?: readonly PrintLayer[];
  selectedLayerId?: string;
  onSelectLayer?: (id:string)=>void;
};
type Offset = {x:number; y:number};
type LayerLayout = PrintLayer & {
  key:string; profile:PrintProfile; point:Offset; w:number; h:number; style:CSSProperties;
};
const clamp=(v:number)=>Math.max(0,Math.min(v,1));

export function PrintTable({garment,size,side,graphic,enlarged,vintage,ink,profile,layers,selectedLayerId,onSelectLayer}:Props) {
  const stage=useRef<HTMLDivElement>(null);
  const sheet=useRef<HTMLDivElement>(null);
  const buttons=useRef(new Map<string,HTMLButtonElement>());
  const hitCache=useRef<HitCache>(new Map());
  const [space,setSpace]=useState({width:0,height:0});
  const [placements,setPlacements]=useState<Record<string,Offset>>({});
  const drag=useRef<{id:number; key:string; startX:number; startY:number; point:Offset} | null>(null);

  useEffect(()=>{
    const element=stage.current;
    if (!element) return;
    const resize=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      setSpace({width,height});
    });
    resize.observe(element);
    return ()=>resize.disconnect();
  },[]);
  useEffect(()=>{
    const overlapping=layers && layers.length>1 ? layers : [];
    const urls=overlapping.flatMap(layer=>hitSources(layer.graphic.file,layer.ink).map(source=>source.url));
    syncHitCache(hitCache.current,new Set(urls));
  },[layers]);

  const fit=(fits as Record<PrintSide,Record<string,Fit>>)[side][garment];
  const dims=garmentDimensions[garment][size];
  if (!fit || !dims) return <div className="print-table" ref={stage}/>;
  const width=vintage ? (vintage.photoWidthCm ?? 104) : fit.width*dims.chest/fit.chestPx;
  const height=vintage ? width*vintage.height/vintage.width : fit.height*dims.length/(fit.hemY-fit.shoulderY);
  const scale=Math.min(space.width/Math.max(94,width+5),space.height/Math.max(94,height+5))*(enlarged?1.38:1);
  const pressPhoto=!vintage && side==="front" && garment==="short";
  const source=vintage?.image ?? (pressPhoto ? "/reference/press-short.png" : `/reference/${side==="back"?"back":"base"}-${garment}.png`);
  const mask=`url("${source}?mask=1")`;
  const clip=torsoClip(garment,side,vintage);
  const center=vintage ? .5 : fit.centerX/fit.width;
  const shoulder=vintage ? (vintage.fit?.top ?? .17) : fit.shoulderY/fit.height;
  const hem=vintage ? (vintage.fit?.hem ?? .82) : fit.hemY/fit.height;
  const bodyFraction=vintage ? (vintage.fit?.chestCm ? vintage.fit.chestCm/width : .50) : dims.chest/width;

  const single=graphic && (vintage || printSide(graphic.id)===side) ? [{layerId:graphic.id,graphic,ink,profile}] : [];
  const visible:LayerLayout[]=[];
  for (const layer of layers ?? single) {
    const spec=layer.profile ?? printProfiles[layer.graphic.id];
    if (!clip || !spec) continue;
    const w=spec.width/width, h=spec.width/spec.aspect/height;
    const leftChest=layer.graphic.id==="original-logo" || layer.graphic.id==="steve-lacy";
    const key=JSON.stringify([vintage?.id ?? garment,side,layer.layerId]);
    const point=placements[key] ?? {
      x:center+(leftChest ? .16*bodyFraction : 0),
      y:layer.graphic.series==="artist" ? hem-h/2 : shoulder+(hem-shoulder)*(leftChest ? .286 : .42),
    };
    visible.push({...layer,key,profile:spec,point,w,h,style:{
      left:point.x*100+"%",top:point.y*100+"%",width:w*100+"%",height:h*100+"%",
    }});
  }
  function place(key:string,x:number,y:number) {
    setPlacements(old=>({...old,[key]:{x:clamp(x),y:clamp(y)}}));
  }
  function start(e:PointerEvent<HTMLButtonElement>,fallback:LayerLayout) {
    const box=sheet.current?.getBoundingClientRect();
    if (!e.isPrimary || e.button!==0 || !box?.width || !box.height) return;
    const x=(e.clientX-box.left)/box.width, y=(e.clientY-box.top)/box.height;
    const overlaps=[...visible].reverse().filter(layer=>
      Math.abs(x-layer.point.x)<=layer.w/2 && Math.abs(y-layer.point.y)<=layer.h/2);
    const active=overlaps.find(layer=>layer.layerId===selectedLayerId);
    // A selected lower layer stays draggable through coincident ink. A blank
    // area of its source still lets the user grab visible ink underneath.
    const priority=active ? [active,...overlaps.filter(layer=>layer!==active)] : overlaps;
    const target=priority.find(layer=>{
      const [u0,v0,u1,v1]=layer.profile.uv;
      const u=u0+((x-layer.point.x)/layer.w+.5)*(u1-u0);
      const v=1-v1+((y-layer.point.y)/layer.h+.5)*(v1-v0);
      return isInkAt(hitCache.current,hitSources(layer.graphic.file,layer.ink),u,v);
    }) ?? active ?? fallback;
    e.preventDefault();
    const handle=buttons.current.get(target.layerId) ?? e.currentTarget;
    handle.focus({preventScroll:true});
    handle.setPointerCapture(e.pointerId);
    onSelectLayer?.(target.layerId);
    drag.current={id:e.pointerId,key:target.key,startX:e.clientX,startY:e.clientY,point:target.point};
  }
  function move(e:PointerEvent<HTMLButtonElement>) {
    const active=drag.current, box=sheet.current?.getBoundingClientRect();
    if(!active || !box?.width || !box.height || active.id!==e.pointerId)return;
    place(active.key,active.point.x+(e.clientX-active.startX)/box.width,active.point.y+(e.clientY-active.startY)/box.height);
  }
  function end(e:PointerEvent<HTMLButtonElement>) {
    if(drag.current?.id!==e.pointerId)return;
    drag.current=null;
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function nudge(e:KeyboardEvent<HTMLButtonElement>,layer:LayerLayout) {
    const vectors:Record<string,Offset>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}};
    const delta=vectors[e.key];if(!delta)return;
    e.preventDefault();
    onSelectLayer?.(layer.layerId);
    const step=e.shiftKey?1:.25;
    place(layer.key,layer.point.x+delta.x*step/width,layer.point.y+delta.y*step/height);
  }

  return <div ref={stage} className="print-table">
    <div className={vintage ? "flat-garment vintage-photo" : "flat-garment"} ref={sheet} style={{width:width*scale,height:height*scale}}>
      <img className="blank" src={vintage ? source+"?cutout=1" : source} alt={vintage?.name ?? (side==="back"?"베이스 의류 뒷면":"베이스 의류 앞면")} draggable={false}/>
      {visible.map((layer,index)=>{
        const uv=layer.profile.uv;
        return <Fragment key={layer.layerId}>
          <div className="ink-layer" aria-hidden="true" style={{
            clipPath:clip,maskImage:mask,WebkitMaskImage:mask,maskMode:"alpha",
            mixBlendMode:layer.ink && !layer.ink.preserveArtwork ? "normal" : "multiply",
          }}>
            <div className="ink-patch" style={layer.style}>
              <InkArtwork file={layer.graphic.file} ink={layer.ink} style={{
                width:100/(uv[2]-uv[0])+"%",height:100/(uv[3]-uv[1])+"%",
                left:-uv[0]*100/(uv[2]-uv[0])+"%",top:-(1-uv[3])*100/(uv[3]-uv[1])+"%",
              }}/>
            </div>
          </div>
          <button type="button" className="ink-handle" style={layer.style}
            aria-label={layer.graphic.name+(visible.length>1 ? ` (${index+1})` : "")+" 위치 조절"}
            aria-pressed={layers ? layer.layerId===selectedLayerId : undefined}
            ref={element=>{if(element)buttons.current.set(layer.layerId,element);else buttons.current.delete(layer.layerId);}}
            onFocus={()=>onSelectLayer?.(layer.layerId)}
            onPointerDown={event=>start(event,layer)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
            onLostPointerCapture={end} onKeyDown={event=>nudge(event,layer)}/>
        </Fragment>;
      })}
      {!vintage && visible.length>0 && side==="back" && garment.includes("hoodie") &&
        <img className="hood-cover" src={`/reference/hood-cover-${garment}.png`} alt="" draggable={false}/>}
    </div>
  </div>;
}
