# 조태현의 마을 — 게임형 포트폴리오

픽셀 마을을 걸어 다니며 경력과 프로젝트를 둘러보는 포트폴리오입니다.
[peteroravec.com](https://peteroravec.com)의 2019년 버전처럼 **Phaser + Tiled + LPC(Liberated Pixel Cup) 오픈소스 그래픽**으로 만들었습니다.

이전 포트폴리오(Next.js, 별도 프로젝트 `~/Downloads/taehyeon-portfolio`)와 **같은 사이트에서 주소만 나눠** 씁니다.

| 주소                                                                          | 화면                        | 담당                                                 |
| ----------------------------------------------------------------------------- | --------------------------- | ---------------------------------------------------- |
| `jotaehyeon.com/`                                                             | 이 게임 포트폴리오          | 이 저장소 (`npm run build` 결과물 `dist/`)           |
| `jotaehyeon.com/v2`                                                           | 이전 포트폴리오 첫 화면     | Next.js (`next.config.ts`의 rewrite가 `/`를 보여 줌) |
| `/resume`, `/resume/<회사>`, `/projects/…`, `/admin`, `/api/…`, `/_next/…` 등 | 이력서·프로젝트 상세·관리자 | Next.js                                              |

- 게임 카드의 "자세히 보기"는 `/projects/<slug>`, 연락처의 "웹 이력서"는 `/resume`으로 같은 사이트 안에서 열립니다.
- 텍스트 이력서 아래쪽과 "만든 방법" 카드에서 `/v2`로 링크합니다.
- Next.js 쪽 링크(헤더 로고, "프로젝트 목록")는 `/` 대신 `/v2`를 가리킵니다(`lib/home-path.ts`).
- 2024년의 vanilla HTML/CSS/JS 버전은 git 태그 `v2.0.0`에만 남아 있습니다.

## 구성 (피터 사이트와 같은 흐름)

| 화면          | 내용                                                                                                                                                                                                                                                 |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 첫 화면       | 살아 있는 마을 위에 카메라가 천천히 돌아다니고 **PLAY**만 보입니다. 아래쪽 "시간이 없으신가요? 텍스트 이력서"로 이력서 화면(`#resume`)에 바로 갈 수 있습니다.                                                                                        |
| 플레이        | 위 메뉴(소개·경력·프로젝트·기획·기술·연락처)를 누르면 캐릭터가 빛 입자로 그 장소까지 날아가고 내용이 열립니다. 걸어서 표지판·문 가까이 가면 카드가 자동으로 열리고, 멀어지면 닫힙니다(×로 닫으면 벗어날 때까지 다시 열리지 않음, Space로 다시 보기). |
| 지도          | 왼쪽 아래 미니맵과 CRT TV 모양의 큰 지도(M). 방문한 곳은 흰색으로 바뀌고, 마커를 누르면 그곳으로 날아갑니다.                                                                                                                                         |
| 마을          | 주민 6명(말을 걸면 "알고 있나요?" 말풍선), 토끼·쥐·고양이·개, 남쪽 도로를 오가는 자동차(가끔 경찰차).                                                                                                                                                |
| 텍스트 이력서 | 빌드할 때 `src/content/resume.ko.ts`로 HTML을 미리 렌더링합니다. JS 없이도 읽히고 SEO와 카카오톡 미리보기(OG)를 지원합니다.                                                                                                                          |
| 기타          | 전체화면, "만든 방법"(Under the Hood) 카드, 딥링크 `#/c/career.nglis`, `#/play`, 한글 입력 상태에서도 동작하는 방향키/WASD, 클릭·탭 이동.                                                                                                            |

```
src/content/resume.ko.ts   ★ 이력서·장소·주민 대사의 단일 소스 (게임 · 텍스트 이력서 · 메타 태그 공용)
src/main.ts                화면 전환(첫 화면 / 플레이 / 텍스트 이력서)
src/ui/                    카드(패널·모달), HUD(메뉴·도구), 지도(미니맵·CRT), 연락 폼(EmailJS), 이벤트 버스
src/game/                  Phaser 씬, 근접 판정, 플레이어·주민·동물·자동차·비행 이동·카메라 투어
tools/                     에셋 파이프라인 (아래 참고)
public/assets/             빌드 결과물: 맵(TMJ), 타일셋, 캐릭터, 스프라이트, 폰트, 이미지
```

## 개발

```bash
nvm use              # Node 24
npm ci
npm run dev          # 게임 http://localhost:5173/  ·  이전 포트폴리오 http://localhost:5173/v2
npm run dev:game     # 게임만 (이전 포트폴리오를 켜지 않음)
npm run check        # 타입 체크 + ESLint + 단위 테스트 + 맵 검증
npm run e2e          # Playwright (데스크톱 + 모바일). 처음 한 번: npx playwright install chromium
npm run build && npm run preview   # 배포 결과물 확인 http://localhost:4173/
```

- 게임 개발 서버(`vite`)를 켜면 이전 포트폴리오 폴더(`~/Downloads/taehyeon-portfolio`, 다른 곳이면 `PREVIOUS_PORTFOLIO_DIR=…`)의 `next dev`(포트 3000)도 자동으로 켜지고, Vite가 위 표의 Next.js 주소를 그쪽으로 넘깁니다(`vite.config.ts`의 `PREVIOUS_PATHS`, `src/build/previous-portfolio-plugin.ts`). 서버 구성과 같은 모양입니다.
- 터미널의 `[v2]` 줄이 이전 포트폴리오 쪽 로그입니다. 이미 3000번 포트에 켜 둔 Next.js가 있으면 그것을 씁니다.

## 내용 고치기

- **이력서 문구:** `src/content/resume.ko.ts`만 수정하면 됩니다. 지금 내용은 이전 포트폴리오(2026-12 기준)에서 옮겼고, 자동으로 동기화되지는 않습니다.
- **새 경력·프로젝트를 맵에 배치하기:**
  1. `interactions`에 `contentId`를 추가합니다.
  2. `tools/map/village.layout.mjs`의 `interactables`에 같은 `contentId`로 문·표지판·작업대를 추가합니다.
  3. `npm run map:build`를 실행합니다.
  4. `npm run validate:maps`와 `npm test`로 양쪽이 일치하는지, 걸어서 닿을 수 있는지 확인합니다.

## 에셋 파이프라인

모든 그래픽은 스크립트로 다시 만들 수 있습니다. 다운로드한 원본은 `tools/.cache/`(git 제외)에 저장되고 SHA-256으로 고정됩니다(`tools/assets.lock.json`).

```bash
npm run assets:fetch       # LPC 타일셋·문·표지판, 동물·자동차·도로, Neo둥근모 폰트 다운로드
npm run map:build          # tools/map/village.layout.mjs → public/assets/maps/village.tmj
npm run map:preview        # 맵을 PNG로 렌더링 (tools/.cache/preview/village.png, --debug: 충돌·오브젝트 표시)
npm run assets:character   # 공식 LPC 캐릭터 생성기를 Playwright로 구동 → player + 주민 6명 + 크레딧
npm run assets:sprites     # 자동차 시트(옆모습) 정리, 동물 시트 복사
npm run assets:images      # tools/source-images/projects → webp, 마을 전경(첫 화면·지도), 파비콘
npm run assets:og          # og-image.png (1200×600)
npm run credits            # CREDITS.csv + public/credits.html
```

- **맵:** `build-village.mjs`가 타일셋의 Tiled Wang 세트(지형, 지붕)로 자동 타일링하고, 문·창문·나무·소품을 배치합니다. 충돌(`Collision` 레이어)과 오브젝트(`Spawn`, `Interact`, `Place`)도 함께 생성합니다. 결과물은 일반 Tiled 맵이라 [Tiled](https://www.mapeditor.org)로 열 수 있습니다.
  - ⚠️ Tiled에서 직접 고친 뒤 `map:build`를 다시 실행하면 수정 사항이 덮어써집니다. 계속 Tiled로 편집할 거라면 그때부터는 생성 스크립트를 실행하지 마세요.
  - Tiled에서 내보낼 때는 _Embed tilesets_, _Detach templates_, *Resolve object types and properties*를 켜고 레이어 형식은 CSV로 둡니다.
- **캐릭터·주민:** 생성기에서 직접 꾸민 뒤 주소창 `#` 뒷부분을 `tools/character/character.config.json`의 해당 `hash`에 붙여 넣고 `npm run assets:character -- player`처럼 실행합니다. 레이어 라이선스에 GPL만 있는 경우 스크립트가 실패합니다.
- **주민·동물·도로 배치:** `tools/map/village.layout.mjs`의 `npcs`, `animals`, `road`를 고치고 `npm run map:build`를 실행합니다. 주민 대사는 `resume.ko.ts`의 `villagers`에 있습니다.

## 배포 (jotaehyeon.com 서버)

jotaehyeon.com은 집에 있는 서버(미니PC)의 Caddy가 받아 Next.js로 넘기고 있습니다. 게임을 함께 올리려면:

1. 이전 포트폴리오(Next.js)의 이번 변경(`/v2` rewrite, `lib/home-path.ts`)을 서버에 반영하고 다시 빌드·실행합니다.
2. 이 저장소에서 `npm run build` 후 `dist/` 안의 파일을 서버의 한 폴더(예: `/srv/jotaehyeon-game`)에 복사합니다.
3. Caddyfile에서 Next.js 주소만 Next.js로 보내고 나머지는 게임 파일로 서비스합니다. `reverse_proxy` 주소는 지금 Caddyfile에 있는 값을 그대로 씁니다.

```caddyfile
jotaehyeon.com {
	encode zstd gzip
	# 이전 포트폴리오(Next.js). vite.config.ts의 PREVIOUS_PATHS와 같은 목록
	@previous path /v2 /v2/* /resume /resume/* /projects /projects/* /admin /admin/* /api/* /_next/* /__nextjs* /images/* /videos/* /planning/* /legacy/* /favicon.ico /icon.svg /apple-icon.png
	handle @previous {
		reverse_proxy localhost:3000
	}
	# 나머지는 게임 포트폴리오
	handle {
		root * /srv/jotaehyeon-game
		file_server
	}
}
```

GitHub Actions(`.github/workflows/ci.yml`)는 push·PR마다 검사만 합니다.

## 라이선스와 크레딧

- 코드: [MIT](LICENSE)
- 그래픽: LPC 커뮤니티 작가들의 오픈소스 아트(OGA-BY 3.0 / CC-BY 3.0 / CC0, 자동차 시트만 CC-BY-SA 3.0). 에셋별 작가와 라이선스는 [CREDITS.csv](CREDITS.csv)와 사이트의 `credits.html`에 있습니다. 자세한 내용은 [LICENSE-ART.md](LICENSE-ART.md)를 보세요.
- 폰트: Neo둥근모, Pretendard (SIL OFL 1.1)

## 다음 단계 (2단계)

- **청크 스트리밍 (피터 방식):** 맵이 약 150×150 타일을 넘으면 `tools/map/split-map.mjs`로 맵을 청크로 나눕니다(Jerenaux/chunks_tutorial 방식). 런타임에서는 레이어마다 맵 전체 크기의 빈 레이어 하나에 `putTilesAt`으로 채우고 비웁니다. 이렇게 하면 청크 경계 이음새와 청크별 collider 문제가 없습니다. 지금 맵(60×54)은 gzip 수십 KB라 필요하지 않습니다.
- 건물 내부 맵, #메모 수집 카드, 가상 조이스틱, 영어 버전
