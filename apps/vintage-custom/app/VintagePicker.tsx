"use client";

import { useEffect, useState } from "react";

export type VintageProduct = {
  id: string; name: string; group: string; image: string; width: number; height: number; photoWidthCm?: number;
  fit?: {top:number;hem:number;lengthCm?:number;chestCm?:number};
};

type Props = {
  hasSamples:boolean;
  selected?: VintageProduct;
  onSelect: (product: VintageProduct) => void;
  onClose: () => void;
};

export function VintagePicker({ selected, onSelect, onClose, hasSamples }: Props) {
  const [source,setSource] = useState(selected?.id.startsWith("orientdress-") ? "orientdress" : "vintage");
  return <section className="drawer vintage-drawer" aria-label="빈티지 제품 선택">
    <header className="vintage-header">
      <h2>빈티지</h2>
      <button type="button" className="close" aria-label="닫기" onClick={onClose}>×</button>
    </header>
    {hasSamples && <div className="vintage-sources" role="group" aria-label="사진 출처">
      <button aria-pressed={source==="vintage"} onClick={()=>setSource("vintage")}>브레이크사일런스</button>
      <button aria-pressed={source==="orientdress"} onClick={()=>setSource("orientdress")}>Orientdress</button>
    </div>}
    <ProductList key={source} source={source} selected={selected} onSelect={onSelect}/>
  </section>;
}

function ProductList({ source, selected, onSelect }: Pick<Props,"selected"|"onSelect"> & {source:string}) {
  const [products, setProducts] = useState<VintageProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("전체");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError(false);
      try {
        const response = await fetch(source === "vintage" ? "/api/vintage" : "/api/samples", { signal: controller.signal });
        if (!response.ok) throw new Error("Catalog unavailable");
        const items: VintageProduct[] = await response.json();
        if (!controller.signal.aborted) setProducts(items);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt,source]);

  const term = query.trim().toLowerCase();
  const groups = ["전체", ...new Set(products.map(product => product.group))];
  const visible = products.filter(product =>
    (group === "전체" || product.group === group) && product.name.toLowerCase().includes(term)
  );

  return <>
    <input className="vintage-search" type="search" aria-label="상품명 검색" placeholder="상품명 검색"
      value={query} onChange={e => setQuery(e.target.value)}/>
    {groups.length > 2 && <div className="vintage-filters" role="group" aria-label="상품 분류">{groups.map(value =>
      <button key={value} aria-pressed={group === value} onClick={() => setGroup(value)}>{value}</button>
    )}</div>}
    {loading ? <p role="status">사진을 불러오는 중…</p> : error ?
      <p role="alert">사진을 불러오지 못했습니다. <button onClick={() => setAttempt(n => n + 1)}>다시 시도</button></p> :
      !visible.length ? <p role="status">해당하는 상품이 없습니다.</p> :
      <div className="vintage-grid" key={group + "/" + term}>{visible.map(product =>
        <button className="vintage-card" key={product.id} aria-pressed={selected?.id === product.id}
          onClick={() => onSelect(product)}>
          <img src={product.image + "?thumb=1"} alt="" loading="lazy" decoding="async"/>
          <span>{product.name}</span>
        </button>)}
      </div>}
  </>;
}
