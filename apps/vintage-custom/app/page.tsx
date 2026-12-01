"use client";

import { useEffect, useRef, useState } from "react";
import { graphics, printSide, type Graphic, type PrintCatalog } from "./graphics";
import { PrintTable, type PrintSide } from "./PrintTable";
import { VintagePicker, type VintageProduct } from "./VintagePicker";
import { ProductGallery } from "./ProductGallery";
import { resolveLayer, type PlacedGraphic } from "./placedGraphics";
import { PlateInkPicker } from "./VintageInks";
import { PlateControls, usePlateOutput } from "./PlateControls";
import { getPrintProfile } from "./graphicPrint";
import { garmentDimensions, type GarmentKind, type GarmentSize } from "./garmentDimensions";
import "./style.css";

const garments: {id:GarmentKind; label:string; sizes:GarmentSize[]}[] = [
  {id:"short", label:"반팔", sizes:["M","L","XL"]},
  {id:"long", label:"롱슬리브", sizes:["M","L","XL"]},
  {id:"women-short", label:"여성 반팔", sizes:["F"]},
  {id:"women-long", label:"여성 롱슬리브", sizes:["F"]},
  {id:"hoodie", label:"후드", sizes:["F"]},
  {id:"zip-hoodie", label:"후드 집업", sizes:["F"]},
];

type Panel = "garment" | "vintage" | "size" | "plates" | "layers" | null;
export default function Home() {
  const [series,setSeries] = useState<Graphic["series"]>("original");
  const [placed,setPlaced] = useState<PlacedGraphic[]>([]);
  const [selectedId,setSelectedId] = useState<string>();
  const serial = useRef(0);
  const [kind,setKind] = useState<GarmentKind>("short");
  const [vintage,setVintage] = useState<VintageProduct>();
  const [size,setSize] = useState<GarmentSize>("M");
  const [panel,setPanel] = useState<Panel>(null);
  const [side,setSide] = useState<PrintSide>("front");
  const [enlarged,setEnlarged] = useState(false);
  const [gallery,setGallery] = useState(false);
  const [catalog,setCatalog] = useState<PrintCatalog>({graphics:{},frames:[],seasonTwo:[],films:{}});
  const [enteredWidths,setEnteredWidths] = useState<Record<string,number>>({});
  useEffect(()=>{
    try {setEnteredWidths(JSON.parse(localStorage.getItem("garment-print-widths-mm") ?? "{}") ?? {});} catch {}
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    const refresh=()=>fetch("/api/print-catalog",{cache:"no-store",signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json();})
      .then(data=>{if(!controller.signal.aborted)setCatalog(data);}).catch(()=>{});
    void refresh();
    window.addEventListener("focus",refresh);
    return ()=>{controller.abort();window.removeEventListener("focus",refresh);};
  },[panel==="plates"]);
  const garment = garments.find(g=>g.id===kind)!;
  const availableGarments = garments.filter(g=>!catalog.basePhotos || catalog.basePhotos.some(p=>p.id===g.id && p.front));
  const hasBack = catalog.basePhotos?.some(p=>p.id===kind && p.back) ?? true;
  const allGraphics = [...graphics,...catalog.seasonTwo];
  const visibleSeries = series==="original-2" && !catalog.seasonTwo.length ? "original" : series;
  const face = vintage ? "front" : side;
  const visibleLayers = placed.filter(layer=>layer.side===face).flatMap(layer=>{
    const source=allGraphics.find(g=>g.id===layer.graphicId);
    return source ? [resolveLayer(layer,source,catalog,kind,vintage?.id,enteredWidths[source.id])] : [];
  });
  const active=visibleLayers.find(l=>l.layerId===selectedId) ?? visibleLayers[visibleLayers.length-1];
  const activeId=active?.layerId;
  const graphic=active?.graphic;
  const profile=active?.profile;
  const output=usePlateOutput(panel==="plates" && active && !active.film ? active.input : undefined);
  const frame=active?.recordedSize?.frameId ? catalog.frames.find(f=>f.id===active.recordedSize?.frameId) : undefined;
  const sizeText=active?.actualSize ? `${active.recordedSize ? "인쇄 도안" : "직접 입력한 도안"} ${+active.actualSize.widthMm.toFixed(1)} × ${+active.actualSize.heightMm.toFixed(1)} mm` :
    profile ? `사진 추정 ${profile.width} × ${+(profile.width/profile.aspect).toFixed(1)} cm` : "인쇄 크기 미확인";
  const activeIndex=visibleLayers.findIndex(l=>l.layerId===activeId);
  function editActive(update:(layer:PlacedGraphic)=>PlacedGraphic) {
    setPlaced(current=>current.map(layer=>layer.id===activeId ? update(layer) : layer));
  }
  function addGraphic(g:Graphic) {
    const nextSide=!vintage && printSide(g.id)==="back" ? "back" : face;
    const id=`layer-${++serial.current}`;
    setPlaced(current=>[...current,{id,graphicId:g.id,side:nextSide,retailInks:{},vintageInks:{},hiddenPlates:{}}]);
    setSelectedId(id);
    setSide(nextSide);
    setPanel(getPrintProfile(g,catalog.graphics[g.id]) || enteredWidths[g.id] ? null : "plates");
  }
  function moveActive(direction:-1|1) {
    const neighbor=visibleLayers[activeIndex+direction];
    if (!activeId || !neighbor) return;
    setPlaced(current=>{
      const next=[...current];
      const from=next.findIndex(l=>l.id===activeId), to=next.findIndex(l=>l.id===neighbor.layerId);
      if (from<0 || to<0) return current;
      [next[from],next[to]]=[next[to],next[from]];
      return next;
    });
    setSelectedId(activeId);
  }
  function removeActive() {
    if (!activeId) return;
    setPlaced(current=>current.filter(l=>l.id!==activeId));
    setSelectedId((visibleLayers[activeIndex-1] ?? visibleLayers[activeIndex+1])?.layerId);
    if (visibleLayers.length===1) setPanel(null);
  }
  const garmentFit = vintage ? vintage.fit : undefined;
  const dimensions = garmentDimensions[kind][size];
  const length = vintage ? garmentFit?.lengthCm : dimensions?.length;
  const chest = vintage ? garmentFit?.chestCm : dimensions?.chest;
  const widthComparison = chest && profile ? Math.round(100*profile.width/chest) : undefined;
  const garmentLabel = [chest && `가슴 단면 ${chest} cm`,length && `총장 ${length} cm`].filter(Boolean).join(" · ") ||
    (vintage && !vintage.photoWidthCm ? "의류 사진의 실측 배율 미확인" : "");
  const toggle = (next:Panel)=>setPanel(old=>old===next?null:next);
  return <main className={gallery ? "studio gallery-view" : "studio"} onKeyDown={e=>{if(e.key==="Escape")setPanel(null)}}>
    <nav className="switch" aria-label="작업 보기">
      <button aria-pressed={!gallery} onClick={()=>{setPanel(null);setGallery(false)}}>꾸미기</button>
      <button aria-pressed={gallery} onClick={()=>{setPanel(null);setGallery(true)}}>갤러리</button>
    </nav>
    <div hidden={gallery}>
    <section className="stage" aria-label="실크스크린 작업대" onPointerDown={()=>setPanel(null)}>
      <PrintTable garment={kind} size={size} side={face} layers={visibleLayers} selectedLayerId={activeId} onSelectLayer={setSelectedId} enlarged={enlarged} vintage={vintage}/>
    </section>
    <button className="back" type="button" aria-label={enlarged?"전체 작업대 보기":"의류 확대"} aria-pressed={enlarged} onClick={()=>setEnlarged(v=>!v)}>
      <span aria-hidden="true">{enlarged?"−":"＋"}</span>
    </button>
    {visibleLayers.length>0 && <button className="layer-toggle" type="button" aria-label="배치한 그래픽" aria-expanded={panel==="layers"} onClick={()=>toggle("layers")}>
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        <path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>
      </svg>{visibleLayers.length}
    </button>}
    <aside className="tools" aria-label="의류 편집 도구">
      <button aria-label="의류 종류 선택" aria-expanded={panel==="garment"} onClick={()=>toggle("garment")}>
        <img className="product-icon" src={kind==="short" ? "/reference/press-short.png" : `/reference/base-${kind}.png`} alt=""/>
      </button>
      <button className="vintage-tool" aria-label="빈티지 제품 선택" aria-expanded={panel==="vintage"} onClick={()=>toggle("vintage")}>빈티지</button>
      {graphic && <button className="side-tool" aria-label="도안 분판" aria-expanded={panel==="plates"} onClick={()=>toggle("plates")}>분판</button>}
      {!vintage && <>
        <button className="size-icon" aria-label="사이즈 선택" aria-expanded={panel==="size"} onClick={()=>toggle("size")}>{size}</button>
        {hasBack && <button className="side-tool" aria-label={side==="front"?"뒷면 보기":"앞면 보기"} onClick={()=>{setSide(s=>s==="front"?"back":"front");setPanel(null)}}>{side==="front"?"앞면":"뒷면"}</button>}
      </>}
    </aside>
    <section className="palette" aria-label="그래픽 선택">
      <div className="series" role="group" aria-label="시리즈">
        <button aria-pressed={visibleSeries==="original"} onClick={()=>setSeries("original")}>오리지널 시리즈</button>
        {catalog.seasonTwo.length>0 && <button aria-pressed={series==="original-2"} onClick={()=>setSeries("original-2")}>오리지널 시즌 2</button>}
        <button aria-pressed={series==="artist"} onClick={()=>setSeries("artist")}>아티스트 시리즈</button>
      </div>
      <div className="art-list">
        {allGraphics.filter(g=>g.series===visibleSeries && (vintage || hasBack || printSide(g.id)==="front")).map(g=><button key={g.id} aria-label={g.name} title={g.name+" 추가"} onClick={()=>addGraphic(g)}>
          <img src={`/reference/${g.file}`} alt=""/></button>)}
      </div>
      {active && active.customColors && <PlateInkPicker key={active.layerId+active.colorKey} name={active.graphic.name} slots={active.slots} colors={active.colors} onChange={(index, color) => {
        const field=vintage ? "vintageInks" : "baseInks";
        editActive(layer=>{
          const existing=layer[field] ?? {};
          const colors=(existing[active.colorKey] ?? active.sourceColors).map((old,i)=>i===index ? color : old);
          return {...layer,[field]:{...existing,[active.colorKey]:colors}};
        });
      }}/>}
      {active && !active.customColors && <div className="selected-inks" role="group" aria-label={active.graphic.name+" 잉크 색상"}>
        <span className="ink-title" title={active.graphic.name}>{active.graphic.name} · 잉크 색상</span>
        <div className="ink-options">
        {active.inks.map(ink=><button key={ink.label} type="button" aria-pressed={active.activeInk===ink}
          onClick={()=>editActive(layer=>({...layer,retailInks:{...layer.retailInks,[kind]:ink.label}}))}>
          <span className="ink-swatch" aria-hidden="true">{ink.swatches.map((color,i)=><i key={i} style={{backgroundColor:color}}/>)}</span>
          {ink.label}
        </button>)}
        </div>
      </div>}
    </section>
    {panel==="layers" && active && <section className="layer-drawer" aria-label="배치한 그래픽">
      <header className="vintage-header"><h2>배치한 그래픽</h2><button type="button" className="close" aria-label="배치 목록 닫기" onClick={()=>setPanel(null)}>×</button></header>
      <ol className="layer-list" aria-label="배치 순서">{visibleLayers.map((layer,i)=><li key={layer.layerId}>
        <button type="button" aria-pressed={activeId===layer.layerId} onClick={()=>setSelectedId(layer.layerId)}>
          <img src={"/reference/"+layer.graphic.file} alt=""/><span>{i+1}. {layer.graphic.name}</span>
        </button></li>).reverse()}</ol>
      <div className="layer-actions">
        <button type="button" disabled={activeIndex===visibleLayers.length-1} onClick={()=>moveActive(1)}>한 칸 위로</button>
        <button type="button" disabled={activeIndex===0} onClick={()=>moveActive(-1)}>한 칸 아래로</button>
        <button type="button" onClick={removeActive}>선택한 그래픽 제거</button>
      </div>
    </section>}
    {panel==="plates" && active && graphic && <PlateControls key={active.layerId} name={graphic.name} slots={active.slots} colors={active.plateColors} visibility={active.visibility}
      onSetWidth={!active.recordedSize && active.aspect ? width=>{
        const updated={...enteredWidths,[graphic.id]:width};setEnteredWidths(updated);
        try {localStorage.setItem("garment-print-widths-mm",JSON.stringify(updated));} catch {}
      } : undefined}
      onToggle={i=>editActive(layer=>{
        const current=layer.hiddenPlates[active.plateKey] ?? [];
        return {...layer,hiddenPlates:{...layer.hiddenPlates,[active.plateKey]:current.includes(i)?current.filter(n=>n!==i):[...current,i]}};
      })}
      onClose={()=>setPanel(null)} output={output} sizeLabel={sizeText} garmentLabel={garmentLabel} widthComparison={widthComparison} frame={frame}
      filmLabel={active.recordedSize?.canvasWidthMm && active.recordedSize.canvasHeightMm ?
        `${active.spec?.stage==="first_submission"?"1차 제출 필름":"필름"} ${+active.recordedSize.canvasWidthMm.toFixed(1)} × ${+active.recordedSize.canvasHeightMm.toFixed(1)} mm · 100% 출력 기준` : undefined}
      sourceLabel={active.film ? "필름 원본 분판" : graphic.plates?.length && graphic.series==="original-2" ? "도안 시트에서 복원한 분판" : graphic.plates?.length ? "단색 원본" : "이미지에서 분리한 판"}
      downloads={active.film?.plates.map(p=>"/reference/"+p.file)}/>}
    {panel==="vintage" && <VintagePicker selected={vintage} hasSamples={!!catalog.hasSamples} onClose={()=>setPanel(null)}
      onSelect={product=>{setVintage(product);setSide("front");setPanel(null)}}/>}
    {(panel==="garment" || panel==="size") && <section className="drawer" aria-label={panel==="size"?"사이즈":"의류 종류"}>
      <button className="close" aria-label="닫기" onClick={()=>setPanel(null)}>×</button>
      <div className="choices">{panel==="garment"?availableGarments.map(g=><button key={g.id} aria-pressed={!vintage && g.id===kind} onClick={()=>{
        if(side==="back" && catalog.basePhotos && !catalog.basePhotos.some(p=>p.id===g.id && p.back)) {
          setSide("front");
        }
        setVintage(undefined);setKind(g.id);setSize(g.sizes.includes(size)?size:g.sizes[0]);setPanel(null);
      }}>{g.label}</button>):garment.sizes.map(s=><button key={s} aria-pressed={s===size} onClick={()=>{setSize(s);setPanel(null)}}>{s}</button>)}</div>
    </section>}
    </div>
    {gallery && <ProductGallery/>}
  </main>;
}
