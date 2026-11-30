# 빈티지 커스텀 실험

Node.js 24와 Corepack이 필요합니다. 저장소 루트에서 실행합니다.

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
corepack pnpm --filter @vintad3e/vintage-custom dev
```

브라우저에서 http://localhost:3230 을 엽니다. 첫 화면은 의도적으로 비어 있습니다. 서버는 터미널에서 Ctrl+C로 종료합니다. 앱 실행에 환경 변수는 필요하지 않습니다. 실행 전 [인계](HANDOFF.md)와 [작업 규칙](AGENTS.md)을 읽어 주세요.

개인적으로 보유한 참고 이미지는 `reference-private/`에만 넣습니다. 이 폴더는 Git에서 무시합니다. 앱의 `/reference/파일명.jpg`로 읽을 수 있으며, 파일이 없으면 회색 상자에 파일명을 보여줍니다. 이 경로는 로컬 실험용이며 공개 배포용 기능이 아닙니다. 이미지 출처와 사용 허용 범위를 확인한 뒤에만 넣으세요.
