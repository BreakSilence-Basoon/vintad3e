"use client";

import { useId, type CSSProperties } from "react";
import type { InkOption } from "./inkOptions";
import { usePlateOutput } from "./PlateControls";
import SpotInkArtwork from "./SpotInkArtwork";

type Props = { file: string; ink?: InkOption; style: CSSProperties };

function Masks({layers,style}:{layers:NonNullable<InkOption["layers"]>;style:CSSProperties}) {
  return <>{layers.map(layer => layer.visible &&
    <span key={layer.url} style={{...style,position:"absolute",backgroundColor:layer.color,
      maskImage:`url("${layer.url}")`,maskSize:"100% 100%",maskRepeat:"no-repeat"}}/>)}</>;
}

function DerivedArtwork({plates,colors,style}:{plates:NonNullable<InkOption["derivedPlates"]>;colors:string[];style:CSSProperties}) {
  const output=usePlateOutput(plates.input);
  return <Masks layers={(output.items ?? []).map((p,i)=>({url:p.url,color:colors[i],visible:plates.visibility[i]}))} style={style}/>;
}

export default function InkArtwork({ file, ink, style }: Props) {
  const filterId = "ink-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const src = "/reference/" + (ink?.previewFile ?? file);
  if (ink?.derivedPlates) return <DerivedArtwork plates={ink.derivedPlates} colors={ink.swatches} style={style}/>;
  if (ink?.layers) return <Masks layers={ink.layers} style={style}/>;
  if (ink?.sourceColors) return <SpotInkArtwork src={src} sourceColors={ink.sourceColors} colors={ink.swatches} style={style}/>;
  if (!ink || ink.preserveArtwork || ink.previewFile) {
    return <img src={src} alt="" draggable={false} style={style}/>;
  }
  // Convert darkness on the white reference sheet to ink coverage, retaining
  // halftones and the source alpha. The garment stays visible through paper.
  return <>
    <svg width="0" height="0" aria-hidden="true" style={{position:"absolute"}}>
      <defs><filter id={filterId} colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.2126 -0.7152 -0.0722 0 1" result="coverage"/>
        <feFlood floodColor={ink.swatches[0]} result="pigment"/>
        <feComposite in="pigment" in2="coverage" operator="in"/>
        <feComposite in2="SourceGraphic" operator="in"/>
      </filter></defs>
    </svg>
    <img src={src} alt="" draggable={false} style={{...style,filter:`url(#${filterId})`}}/>
  </>;
}
