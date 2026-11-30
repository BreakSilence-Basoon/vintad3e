# 작업 규칙

- UI와 기능은 브랜드 담당자의 지시대로만 만든다. 지시하지 않은 화면 요소·문구를 추가하지 않는다.
- 이 폴더 밖의 코드와 문서는 수정하지 않는다. 저장소 공통 규칙도 따른다.
- 이 저장소는 공개된다. 비밀값·개인정보·고객 정보·비공개 그래픽과 내부 자료는 커밋하거나 푸시하지 않는다. `reference-private/`는 로컬에서만 사용한다. 기존 비밀 검사와 커밋 검사를 끄거나 우회하지 않는다.
- 컴퓨터는 검사기로도 쓰이므로 무거운 빌드를 오래 돌리지 않는다. 검사기 설치 시험 중에는 개발 서버를 내린다.
- 변경은 작은 단위로 커밋한다. 기존 브랜치 보호를 지키며 보고는 한국어로 짧게 결론부터 한다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
