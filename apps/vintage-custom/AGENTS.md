# 작업 규칙

- UI와 기능은 브랜드 담당자의 지시대로만 만든다. 지시하지 않은 화면 요소·문구를 추가하지 않는다.
- UI에 아이브로우(제목 위에 작게 붙이는 보조 라벨)를 넣지 않는다.
- 모든 베이스, 그래픽, 레이어에서 판별 잉크를 팔레트·색상 선택기·HEX로 자유롭게 고른다. 자사몰에서 확인한 무지 제품 배색은 기본값과 프리셋으로 제공한다. 같은 도안도 레이어별로 색과 판 표시를 보존하고, 편집 중 고른 색과 실제 판매 SKU를 구분한다.
- 그래픽을 옷 가장자리로 옮기면 프레임의 인쇄 크기를 유지한 채 몸판 밖의 부분을 가린다. 목, 소매와 팔에는 인쇄하지 않는다. 다시 안으로 옮기면 도안 전체가 복원되어야 한다.
- 편집기는 브랜드 실크스크린 영상처럼 작업대를 수직으로 내려다보는 구도로 구성한다. 제형별 실물 사진을 평평하게 펼친 모습으로 쓰고, 보정할 때 목둘레와 소매 봉제선, 밑단과 원단 명암을 보존한다.
- 의류 치수의 기준은 실제 주문 내역에서 연결되는 공급사 상품의 사이즈표다. 자사몰 사이즈와 대조한 행을 모델에 사용한다. 공급사 숫자표나 주문 옵션이 불명확하면 자사몰 실측과 그 사유를 기록한다. 모델의 형태는 해당 베이스의 판매자 상세 사진과 자사몰 제품 사진을 따른다.
- 그래픽은 자사몰의 실크스크린 인쇄 사진에서 보이는 크기로 맞추고, 옷 사이즈 변경 시 도안을 같은 폭으로 유지한다. 화면에서 추정한 폭과 확인된 제작용 판 치수를 구분한다. 그래픽 선택기는 화면 하단에 두고 시리즈명을 반복하지 않는다.
- 사용자 화면에 '프로토타입', '테스트용', '임시' 등 개발·작업 상태를 설명하는 문구를 넣지 않는다. 사용자가 명시적으로 요청하지 않은 제목이나 안내 문구도 추가하지 않는다.
- 이 폴더 밖의 코드와 문서는 수정하지 않는다. 저장소 공통 규칙도 따른다.
- 이 저장소는 공개된다. 비밀값·개인정보·고객 정보·비공개 그래픽과 내부 자료는 커밋하거나 푸시하지 않는다. `reference-private/`는 로컬에서만 사용한다. 기존 비밀 검사와 커밋 검사를 끄거나 우회하지 않는다.
- 컴퓨터는 검사기로도 쓰이므로 무거운 빌드를 오래 돌리지 않는다. 검사기 설치 시험 중에는 개발 서버를 내린다.
- 변경은 작은 단위로 커밋한다. 기존 브랜치 보호를 지키며 보고는 한국어로 짧게 결론부터 한다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
