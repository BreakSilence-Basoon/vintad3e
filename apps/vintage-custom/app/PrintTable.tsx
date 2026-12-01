"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { garmentDimensions, type GarmentKind, type GarmentSize } from "./garmentDimensions";
import { printProfiles, type PrintProfile } from "./garment3d/printProfiles";
import fits from "./photoFits.json";
import type { VintageProduct } from "./VintagePicker";
import InkArtwork from "./InkArtwork";
import type { InkOption } from "./inkOptions";
import { printSide } from "./graphics";
import { torsoClip } from "./torsoClip";

type Fit = { width:number; height:number; chestPx:number; centerX:number; shoulderY:number; hemY:number };
export type PrintSide = "front" | "back";
type Props = {
  garment: GarmentKind; size: GarmentSize; side: PrintSide; enlarged: boolean;
  vintage?: VintageProduct;
  ink?: InkOption;
  profile?: PrintProfile;
  graphic: {id:string; name:string; file:string; series:string} | undefined;
};
type Offset = {x:number; y:number};
export function PrintTable({garment,size,side,graphic,enlarged,vintage,ink,profile:customProfile}:Props) {
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({width:0,height:0});
  const [placements,setPlacements] = useState<Record<string,Offset>>({});
  const drag = useRef<{id:number; startX:number; startY:number; point:Offset} | null>(null);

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

  const fit=(fits as Record<PrintSide,Record<string,Fit>>)[side][garment];
  const dims=garmentDimensions[garment][size];
  if (!fit || !dims) return <div className="print-table" ref={stage}/>;
  // Vintage originals include the floor around the garment. Keep the camera's
  // aspect ratio and use a visual print scale until the piece is measured.
  const width=vintage ? (vintage.photoWidthCm ?? 104) : fit.width * dims.chest / fit.chestPx;
  const lengthPx=fit.hemY-fit.shoulderY;
  const height=vintage ? width * vintage.height / vintage.width : fit.height * dims.length / lengthPx;
  const scale=Math.min(space.width / Math.max(94,width+5), space.height / Math.max(94,height+5))*(enlarged?1.38:1);
  const pressPhoto = !vintage && side === "front" && garment === "short";
  const source = vintage?.image ?? (pressPhoto ? "/reference/press-short.png" : `/reference/${side==="back"?"back":"base"}-${garment}.png`);
  const profile=customProfile ?? (graphic && printProfiles[graphic.id]);
  const graphicSide=printSide(graphic?.id);
  const clip = torsoClip(garment,side,vintage);
  const showPrint=!!profile && !!clip && (Boolean(vintage) || graphicSide===side);
  const key=`${vintage?.id ?? garment}/${graphic?.id}`;
  const artWidth=profile?.width??1;
  const artHeight=artWidth/(profile?.aspect??1);
  const center=vintage ? .5 : fit.centerX/fit.width;
  const shoulder=vintage ? (vintage.fit?.top ?? .17) : fit.shoulderY/fit.height;
  const hem=vintage ? (vintage.fit?.hem ?? .82) : fit.hemY/fit.height;
  const bodyFraction=vintage ? (vintage.fit?.chestCm ? vintage.fit.chestCm/width : .50) : dims.chest/width;
  const leftChest=graphic?.id==="original-logo" || graphic?.id==="steve-lacy";
  const baseY=graphic?.series==="artist" ? hem-artHeight/(2*height) : shoulder+(hem-shoulder)*(leftChest ? .286 : .42);
  const defaultPoint={x:center+(leftChest ? .16*bodyFraction : 0),y:baseY};
  const point=placements[key]??defaultPoint;
  const uv=profile?.uv??[0,0,1,1];
  const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(v,max));
  function place(x:number,y:number) {
    setPlacements(old=>({...old,[key]:{x:clamp(x,0,1),y:clamp(y,0,1)}}));
  }
  function start(e:PointerEvent<HTMLButtonElement>) {
    if(!e.isPrimary || e.button!==0)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={id:e.pointerId,startX:e.clientX,startY:e.clientY,point};
  }
  function move(e:PointerEvent<HTMLButtonElement>) {
    const active=drag.current, box=sheet.current?.getBoundingClientRect();
    if(!active||!box||active.id!==e.pointerId)return;
    place(active.point.x+(e.clientX-active.startX)/box.width,active.point.y+(e.clientY-active.startY)/box.height);
  }
  function end(e:PointerEvent<HTMLButtonElement>) {
    if(drag.current?.id!==e.pointerId)return;
    drag.current=null;
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function nudge(e:KeyboardEvent<HTMLButtonElement>) {
    const vectors:Record<string,Offset>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}};
    const delta=vectors[e.key];if(!delta)return;
    e.preventDefault();
    const step=e.shiftKey?1:.25;
    place(point.x+delta.x*step/width,point.y+delta.y*step/height);
  }
  const mask = `url("${source}?mask=1")`;
  const patchStyle:CSSProperties = {
    left:point.x*100+"%", top:point.y*100+"%",
    width:artWidth/width*100+"%", height:artHeight/height*100+"%",
  };
  return <div ref={stage} className="print-table">
    <div className={vintage ? "flat-garment vintage-photo" : "flat-garment"} ref={sheet} style={{width:width*scale,height:height*scale}}>
      <img className="blank" src={vintage ? source + "?cutout=1" : source} alt={vintage?.name ?? (side==="back"?"베이스 의류 뒷면":"베이스 의류 앞면")} draggable={false}/>
      {showPrint && graphic && <>
        <div className="ink-layer" aria-hidden="true" style={{
          clipPath:clip, maskImage:mask, WebkitMaskImage:mask, maskMode:"alpha", mixBlendMode:ink && !ink.preserveArtwork ? "normal" : "multiply",
        }}>
          <div className="ink-patch" style={patchStyle}>
            <InkArtwork file={graphic.file} ink={ink} style={{
              width:100/(uv[2]-uv[0])+"%",height:100/(uv[3]-uv[1])+"%",
              left:-uv[0]*100/(uv[2]-uv[0])+"%",top:-(1-uv[3])*100/(uv[3]-uv[1])+"%",
            }}/>
          </div>
        </div>
        <button type="button" aria-label={graphic.name+" 위치 조절"} className="ink-handle" style={patchStyle}
          onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={nudge}/>
      </>}
      {!vintage && showPrint && side==="back" && garment.includes("hoodie") &&
        <img className="hood-cover" src={`/reference/hood-cover-${garment}.png`} alt="" draggable={false}/>}
    </div>
  </div>;
}
