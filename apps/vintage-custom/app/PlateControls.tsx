"use client";

import { useEffect, useState } from "react";
import { downloadInkPlate, generateInkPlates, type InkPlate, type InkPlateInput } from "./inkPlates";
import type { ScreenFrame } from "./graphics";

type ReadyPlate = {plate:InkPlate; url:string};
export function usePlateOutput(input: InkPlateInput | undefined) {
  const key = input ? JSON.stringify(input) : "";
  const [attempt,retry] = useState(0);
  const [result,setResult] = useState<{key:string; items?:ReadyPlate[]; error?:boolean}>();
  useEffect(() => {
    if (!key) return;
    let active = true;
    const urls:string[] = [];
    generateInkPlates(JSON.parse(key)).then(output => {
      if (!active) return;
      const items = output.plates.map(plate => {
        const url=URL.createObjectURL(plate.blob); urls.push(url); return {plate,url};
      });
      setResult({key,items});
    }).catch(() => {if(active) setResult({key,error:true});});
    return () => {active=false; urls.forEach(url=>URL.revokeObjectURL(url));};
  },[key,attempt]);
  return {items:result?.key===key ? result.items : undefined,error:result?.key===key && result.error,
    retry:()=>{setResult(undefined);retry(n=>n+1);}};
}

type Props = {
  name:string; slots:{label:string; color:string}[]; colors:string[]; visibility:boolean[];
  onToggle:(index:number)=>void; onClose:()=>void; output:ReturnType<typeof usePlateOutput>;
  sizeLabel:string; garmentLabel:string; frame?:ScreenFrame; sourceLabel:string; filmLabel?:string; downloads?:string[];
  widthComparison?:number; onSetWidth?: (widthMm:number)=>void;
};
export function PlateControls({name,slots,colors,visibility,onToggle,onClose,output,sizeLabel,garmentLabel,widthComparison,frame,sourceLabel,filmLabel,downloads,onSetWidth}:Props) {
  return <section className="drawer plate-drawer" aria-label="도안 분판">
    <header className="vintage-header"><h2>{name}</h2><button className="close" aria-label="분판 닫기" onClick={onClose}>×</button></header>
    {sizeLabel && <p>{sizeLabel}</p>}
    {filmLabel && <p>{filmLabel}</p>}
    {onSetWidth && <form className="plate-size" onSubmit={e=>{
      e.preventDefault();
      const width=Number(new FormData(e.currentTarget).get("width"));
      if (Number.isFinite(width) && width>0) onSetWidth(width);
    }}>
      <label>실제 도안 폭 (mm)<input required type="number" min="0.1" step="any" name="width"/></label>
      <button type="submit">적용</button>
    </form>}
    {garmentLabel && <p>{garmentLabel}</p>}
    {widthComparison!==undefined && <p>도안 폭은 가슴 단면의 약 {widthComparison}%</p>}
    {frame && <p>프레임 외경 {frame.widthMm} × {frame.heightMm} mm</p>}
    <p>{sourceLabel}</p>
    {slots.map((slot,i) => <div className="plate-row" key={i}>
      <label><input type="checkbox" checked={visibility[i]} onChange={()=>onToggle(i)}/>
        <i style={{backgroundColor:colors[i]}}/>{i+1}도 · {slot.label}</label>
      {downloads?.[i] ? <a href={downloads[i]} download={`${name}-${i+1}도.png`} aria-label={`${i+1}도 분판 PNG 저장`}>PNG 저장</a> :
        <button disabled={!output.items?.[i]} aria-label={`${i+1}도 분판 PNG 저장`}
          onClick={()=>{const item=output.items?.[i];if(item)downloadInkPlate(item.plate,`${name}-${i+1}도`);}}>PNG 저장</button>}
    </div>)}
    {output.error && <p role="alert">분판 이미지를 읽지 못했습니다. <button onClick={output.retry}>다시 시도</button></p>}
  </section>;
}
