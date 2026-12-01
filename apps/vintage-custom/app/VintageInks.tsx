"use client";

import { useState } from "react";
import { vintagePalette } from "./inkOptions";

export function vintageSlots(id: string) {
  if (id === "open-ear-2tone") return [
    { label: "그림", color: "#020101" }, { label: "레터링", color: "#b73535" },
  ];
  if (id === "loft-floor-plan") return [
    { label: "검정 영역", color: "#000000" }, { label: "빨강 영역", color: "#ac201f" },
    { label: "초록 영역", color: "#0fa320" },
  ];
  return [{ label: "도안", color: vintagePalette[0].swatches[0] }];
}

type Props = {
  name:string;
  slots: ReturnType<typeof vintageSlots>;
  colors: string[];
  onChange: (index: number, color: string) => void;
};

export function PlateInkPicker({ name, slots, colors, onChange }: Props) {
  const [index, setIndex] = useState(0);
  const color = colors[index];
  return <div className="selected-inks" role="group" aria-label={name+" 잉크 색상"}>
    <div className="ink-heading"><span className="ink-title" title={name}>{name} · 잉크 색상</span>
    {slots.length > 1 && <div className="ink-slots" role="group" aria-label="변경할 도안 영역">
      {slots.map((slot, i) => <button type="button" key={i} title={slot.label} aria-label={`${i+1}도 ${slot.label}`} aria-pressed={i === index} onClick={() => setIndex(i)}>
        <i style={{ backgroundColor:colors[i] }}/>{i+1}도
      </button>)}
    </div>}</div>
    <div className="ink-options vintage-swatches" role="group" aria-label="잉크 색 선택">
      {vintagePalette.map(ink => <button type="button" key={ink.label} title={ink.label} aria-label={ink.label}
        aria-pressed={color === ink.swatches[0]} onClick={() => onChange(index, ink.swatches[0])}>
        <i style={{backgroundColor:ink.swatches[0]}}/>
      </button>)}
      <label className="custom-ink">직접 선택<input type="color" aria-label="직접 잉크 색 선택" value={color}
        onChange={e => onChange(index, e.currentTarget.value)}/></label>
    </div>
  </div>;
}
