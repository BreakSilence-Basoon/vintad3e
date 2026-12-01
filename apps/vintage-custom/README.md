# 빈티지 커스텀 실험

Node.js 24와 Corepack이 필요합니다. 저장소 루트에서 실행합니다.

팀 공유본은 첫 실행 전에 Python 3으로 의류 누끼와 도안을 설치합니다. 아래 명령은 저장소 루트 기준입니다. 에셋 파일과 설치 안내는 `apps/vintage-custom/team-assets/`에 있습니다.

```sh
python apps/vintage-custom/scripts/install_team_assets.py apps/vintage-custom/team-assets
```

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
corepack pnpm --filter @vintad3e/vintage-custom dev
```

브라우저에서 http://localhost:3230 을 엽니다. 첫 화면에서 의류 제형과 사이즈를 선택하고 그래픽을 배치할 수 있습니다. 서버는 터미널에서 Ctrl+C로 종료합니다. 앱 실행에 환경 변수는 필요하지 않습니다. 실행 전 [인계](HANDOFF.md)와 [작업 규칙](AGENTS.md)을 읽어 주세요.

화면 레퍼런스와 팀 피드백, 도안 크기와 색을 정한 근거는 [편집 화면 작업 기록](DESIGN-NOTES.md)에 정리했습니다.

개인적으로 보유한 참고 이미지는 `reference-private/`에만 넣습니다. 이 폴더는 Git에서 무시합니다. 앱의 `/reference/파일명.jpg`로 읽을 수 있으며, 파일이 없으면 회색 상자에 파일명을 보여줍니다. 이 경로는 로컬 실험용이며 공개 배포용 기능이 아닙니다. 이미지 출처와 사용 허용 범위를 확인한 뒤에만 넣으세요.

새 빈티지 사진은 앱 폴더에서 로컬 등록합니다. 원본 파일을 그대로 보존하며, 촬영 방향에 맞춘 마스크와 배경이 투명한 이미지 및 목록을 함께 만듭니다. 기존 투명 사진의 알파도 보존합니다. Python 3.12와 Pillow, NumPy, opencv-python-headless가 설치된 환경에서 아래처럼 등록합니다.

```sh
python scripts/register_vintage.py --photo "상의.jpg" --id 123456 --name "상품명" --group "상의"
```
자동 분할 결과는 미리보기에 사용하기 전에 원본과 비교해 외곽과 소매·바지 사이 틈을 확인하세요.

수동 보정한 마스크는 표시 방향의 사진과 같은 크기로 만든 RGBA PNG를 `reference-private/vintage-original/mask-overrides/상품번호.png`에 저장하고 `python scripts/generate_vintage_masks.py --ids 상품번호`를 실행합니다. 배경은 투명하게, 원단은 불투명하게 표시합니다. 변경된 마스크를 투명 이미지에 반영하려면 `python scripts/register_vintage.py --build-cutouts`를 실행합니다. 등록과 누끼 재생성은 서로 잠금으로 보호되지만, 마스크를 별도 편집할 때는 동시에 실행하지 않습니다. 작업이 예기치 않게 중단되어 `.registration.lock`이 남았다면 다른 등록 작업이 실행 중이지 않은지 확인하고 잠금 파일을 정리하세요.
