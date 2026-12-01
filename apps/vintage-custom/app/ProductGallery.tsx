"use client";

import { useEffect, useRef, useState } from "react";

type Group = "그래픽 제품" | "빈티지 커스텀";
type Product = {id: number; name: string; group: Group};
const brand: Group = "그래픽 제품";
const vintage: Group = "빈티지 커스텀";
const products: Product[] = [
  {id:181957, name:"Play Loud Dress Bold MA-1", group:vintage},
  {id:209879, name:"OPEN EAR 2Tone 롱슬리브", group:brand},
  {id:205997, name:"Jerzees 그래픽 스웨트셔츠", group:vintage},
  {id:201633, name:"Sade 반팔 티셔츠", group:brand},
  {id:195300, name:"Cintas 빈티지 워크 셔츠", group:vintage},
  {id:210318, name:"Loft Floor Plan 크림 후드", group:brand},
  {id:202022, name:"MPS 프린트 셔츠", group:vintage},
  {id:218356, name:"EYES 여성 반팔 티셔츠", group:brand},
  {id:205999, name:"Gildan 그래픽 후드", group:vintage},
  {id:196368, name:"Frank Ocean 반팔 티셔츠", group:brand},
  {id:181938, name:"Play Loud Field 재킷", group:vintage},
  {id:201631, name:"Daniel Caesar 반팔 티셔츠", group:brand},
  {id:204597, name:"Hanes 프린트 스웨트셔츠", group:vintage},
  {id:201628, name:"Doodle #1 반팔 티셔츠", group:brand},
  {id:195288, name:"Quiksilver 그래픽 반팔 티셔츠", group:vintage},
  {id:201632, name:"Steve Lacy 반팔 티셔츠", group:brand},
  {id:202020, name:"Ralph Lauren 프린트 셔츠", group:vintage},
  {id:197413, name:"Original logo 반팔 티셔츠", group:brand},
  {id:202023, name:"프린트 워크 셔츠", group:vintage},
  {id:197412, name:"OPEN EAR 반팔 티셔츠", group:brand},
  {id:195299, name:"Cintas 그래픽 워크 셔츠", group:vintage},
  {id:197411, name:"CLOTHES PILE 반팔 티셔츠", group:brand},
  {id:181955, name:"Play Loud Dress Bold MA-1", group:vintage},
  {id:197414, name:"FIND SOMEWHERE 반팔 티셔츠", group:brand},
  {id:197415, name:"PLAY AND DRESS 반팔 티셔츠", group:brand},
  {id:201629, name:"Doodle #2 반팔 티셔츠", group:brand},
  {id:201630, name:"Doodle #3 반팔 티셔츠", group:brand},
  {id:196366, name:"Mac Miller 반팔 티셔츠", group:brand},
  {id:196367, name:"Lauryn Hill 반팔 티셔츠", group:brand},
];

function photo(id: number) { return `/reference/gallery-${id}.webp`; }

export function ProductGallery() {
  const [filter,setFilter] = useState<"전체" | Group>("전체");
  const [selected,setSelected] = useState<Product>();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {if (selected && !dialog.current?.open) dialog.current?.showModal();}, [selected]);
  const visible = products.filter(p => filter === "전체" || p.group === filter);
  return <section className="product-gallery" aria-label="완성 제품 갤러리">
    <div className="gallery-content">
      <div className="gallery-filters" role="group" aria-label="갤러리 분류">
        {(["전체",brand,vintage] as const).map(label =>
          <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>{label}</button>)}
      </div>
      <div className="gallery-grid">
        {visible.map((product,i) => <button type="button" className="gallery-card" key={product.id}
          aria-haspopup="dialog" onClick={() => setSelected(product)}>
          <img src={product.group === vintage ? `/reference/gallery-cutout-${product.id}.png` : photo(product.id)} alt="" loading={i < 4 ? "eager" : "lazy"} decoding="async"/>
          <span>{product.name}</span>
        </button>)}
      </div>
    </div>
    <dialog className="gallery-detail" ref={dialog} aria-labelledby="gallery-product-name" onClose={() => setSelected(undefined)}
      onClick={e => {if(e.target === e.currentTarget) e.currentTarget.close();}}>
      {selected && <article>
        <button type="button" className="gallery-close" aria-label="사진 닫기" onClick={() => dialog.current?.close()}>×</button>
        <img src={photo(selected.id)} alt={selected.name}/>
        <footer><h2 id="gallery-product-name">{selected.name}</h2>
          <a href={`https://break-silence.com/product/${selected.id}`} target="_blank" rel="noopener noreferrer">상품 보기 ↗</a>
        </footer>
      </article>}
    </dialog>
  </section>;
}
