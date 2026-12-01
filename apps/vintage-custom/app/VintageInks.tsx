"use client";

import { useState } from "react";
import { vintagePalette, type InkOption } from "./inkOptions";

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
  presets:InkOption[]; preset?:string; onPreset:(name:string)=>void;
  slots: ReturnType<typeof vintageSlots>;
  colors: string[];
  onChange: (index: number, color: string) => void;
};

function HexInput({value,onChange}:{value:string;onChange:(color:string)=>void}) {
  const [draft,setDraft]=useState<string>();
  return <input className="ink-hex" type="text" aria-label="잉크 HEX" value={draft ?? value} maxLength={7}
    spellCheck={false} autoComplete="off" onFocus={e=>e.currentTarget.select()}
    onChange={e=>{
      const text=e.currentTarget.value;
      setDraft(text);
      if (/^#?[0-9a-f]{6}$/i.test(text)) onChange("#"+text.replace("#","").toLowerCase());
    }}
    onBlur={()=>{
      if (draft && /^#?[0-9a-f]{3}$/i.test(draft)) onChange("#"+[...draft.replace("#","")].map(c=>c+c).join("").toLowerCase());
      setDraft(undefined);
    }} onKeyDown={e=>{if(e.key==="Enter") e.currentTarget.blur();}}/>;
}

export function PlateInkPicker({ name, slots, colors, onChange, presets,preset,onPreset }: Props) {
  const [index, setIndex] = useState(0);
  const selectedIndex=index<slots.length ? index : 0;
  const color = colors[selectedIndex];
  return <div className="selected-inks" role="group" aria-label={name+" 잉크 색상"}>
    <div className="ink-heading"><span className="ink-title" title={name}>{name} · 잉크 색상</span>
    {slots.length > 1 && <div className="ink-slots" role="group" aria-label="변경할 도안 영역">
      {slots.map((slot, i) => <button type="button" key={i} title={slot.label} aria-label={`${i+1}도 ${slot.label}`} aria-pressed={i === selectedIndex} onClick={() => setIndex(i)}>
        <i style={{ backgroundColor:colors[i] }}/>{i+1}도
      </button>)}
    </div>}
    {presets.length>0 && <select aria-label="판매 배색 프리셋" title="판매 배색 프리셋" className="ink-presets"
      value={preset ?? ""} onChange={e=>onPreset(e.currentTarget.value)}>
      <option value="" disabled>판매 배색</option>
      {presets.map(ink=><option key={ink.label} value={ink.label}>{ink.label}</option>)}
    </select>}</div>
    <div className="ink-options vintage-swatches" role="group" aria-label="잉크 색 선택">
      {vintagePalette.map(ink => <button type="button" key={ink.label} title={ink.label} aria-label={ink.label}
        aria-pressed={color === ink.swatches[0]} onClick={() => onChange(selectedIndex, ink.swatches[0])}>
        <i style={{backgroundColor:ink.swatches[0]}}/>
      </button>)}
      <label className="custom-ink" title="색상 선택" style={{backgroundColor:color}}><input type="color" aria-label="직접 잉크 색 선택" value={color}
        onChange={e => onChange(selectedIndex, e.currentTarget.value)}/></label>
      <HexInput key={selectedIndex} value={color} onChange={newColor=>onChange(selectedIndex,newColor)}/>
    </div>
  </div>;
}
