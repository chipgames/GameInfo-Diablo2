# 기술 설계 — 아키텍처

## 1. 문서 정보

- 상태: 초안 (사용자 확인 대기)
- 작성일: 2026-07-21
- 근거 문서: `docs/PRD.md` (승인)
- 배포 URL: `https://chipgames.github.io/GameInfo-Diablo2/`
- base path: `/GameInfo-Diablo2/`

## 2. 설계 원칙

1. 정적 우선: 검색엔진과 사용자가 읽을 핵심 내용을 HTML로 미리 생성한다.
2. 검수 우선: `verified: true` 데이터만 기본 공개 대상으로 한다.
3. 결합도 최소화: 게임·사이트·광고·서비스 링크를 설정 파일로 분리한다.
4. 실패 안전: 뉴스 동기화나 일부 데이터 오류가 전체 배포를 조용히 오염시키지 않게 한다.
5. base path 안전: `/`로 시작하는 자산·데이터 경로를 쓰지 않는다.
6. 재사용: 다른 게임 프로젝트로 복사할 때 설정과 콘텐츠만 교체한다. 불필요한 다중 게임 추상화는 만들지 않는다.

## 3. 시스템 구성

```text
[작성·검수]
  data/*.json (수동)
  images/ → src/assets/

[공식 뉴스]
  Blizzard feed → scripts/sync-news.js → data/news.json

[빌드]
  validate → build-search-index → build-pages → build-sitemap
  → public/

[배포]
  GitHub Actions → GitHub Pages
```

역할 분리:

| 영역 | 책임 |
|---|---|
| `config/` | 게임·사이트·출처·광고·연계 서비스 |
| `data/` | 원본 JSON (직접 편집 또는 공식 뉴스 동기화) |
| `scripts/` | 동기화·검증·빌드 |
| `src/` | 템플릿·정적 자산·정책 페이지 원본 |
| `public/` | Pages에 배포되는 완성물 |
| `docs/` | PRD·설계·운영 문서 |

## 4. 권장 디렉터리 트리

```text
.
├─ .github/workflows/
│  ├─ sync-news.yml
│  ├─ ci.yml
│  └─ deploy-pages.yml
├─ config/
│  ├─ game.json
│  ├─ site.json
│  ├─ sources.json
│  └─ ads.json
├─ data/
│  ├─ news.json
│  ├─ runes.json
│  ├─ runewords.json
│  ├─ recipes.json
│  ├─ items.json
│  ├─ guides.json
│  ├─ videos.json
│  ├─ search-index.json          # 빌드 생성물
│  └─ schema/
├─ docs/
├─ scripts/
│  ├─ sync-news.js
│  ├─ normalize.js
│  ├─ validate.js
│  ├─ deduplicate.js
│  ├─ build-data.js
│  ├─ build-search-index.js
│  ├─ build-pages.js
│  ├─ build-sitemap.js
│  └─ utils/
├─ src/
│  ├─ index.html
│  ├─ assets/{css,js,images,icons}/
│  ├─ runes/ · runewords/ · recipes/ · items/ · guides/ · videos/
│  ├─ about/ · contact/ · privacy/ · copyright/ · terms/
│  ├─ robots.txt · ads.txt · manifest.webmanifest · 404.html
├─ public/                       # 배포 산출물
├─ tests/
├─ package.json
└─ README.md
```

설계 이유:

- `config/site.json`에 `siteUrl`, `basePath`, `relatedServices`를 모아 경로·푸터 링크를 한곳에서 관리한다.
- `search-index.json`은 직접 편집하지 않는 생성물로 취급한다.
- `public/`은 빌드 결과만 담아 원본과 산출물을 분리한다.

## 5. 데이터 흐름

```text
1. 기준정보 작성·검수 (runes, runewords, recipes, items, guides, videos)
2. (선택) npm run sync:news  → 공식 피드 → news.json 원자적 교체
3. npm run validate          → Schema·필수 필드·URL·중복 ID
4. npm run build
   - search-index.json 생성 (verified 항목만 기본 포함)
   - 정적 HTML 생성 (base path 반영)
   - sitemap.xml 생성
   - assets·ads.txt·manifest 복사
5. npm test
6. public/ 배포
```

원자적 교체:

- 뉴스 동기화는 임시 파일에 쓴 뒤 검증 성공 시에만 `news.json`을 교체한다.
- 검증 실패 시 기존 파일을 유지하고 실패 코드로 종료한다.

## 6. 원본과 생성물 경계

| 원본 (Git 추적·수동/동기화) | 생성물 (빌드) |
|---|---|
| `config/*` | `public/**` |
| `data/{news,runes,...}.json` | `data/search-index.json` (또는 `public/data/`) |
| `src/**` | 생성된 목록·상세 HTML |
| `images/` | `public/assets/...` 복사본 |
| `docs/**` | — |

규칙:

- 생성물 상단에 “자동 생성, 수동 편집 금지” 주석 또는 문서화
- `verified: false` 항목은 기본 공개에서 제외하거나 초안 표시를 강제

## 7. JSON 스키마 개요

공통 필드 권장:

- `id` (안정적)
- `gameId` = `diablo-2-resurrected`
- `name` / `nameEn` / `aliases`
- `verified` / `verifiedAt` / `gameVersion`
- `source` (`method`, `name`, `url`)

유형별 파일:

| 파일 | 핵심 필드 |
|---|---|
| `news.json` | title, url, publishedAt, source |
| `runes.json` | number, effects(weapon/armorHelm/shield), tier |
| `runewords.json` | runes[], sockets, bases[], effects, reqLevel |
| `recipes.json` | ingredients[], result, notes |
| `items.json` | type, options, requirements |
| `guides.json` | slug, summary, bodyRef, reviewedAt |
| `videos.json` | channelType, displayMode, url |

상세 Schema 파일은 구현 2단계에서 `data/schema/`에 둔다.

## 8. 프론트엔드 전략

- 템플릿 + 빌드 타임 데이터 주입으로 핵심 목록을 HTML에 포함
- 클라이언트 JS는 검색·필터·테마·지연 로딩 Embed를 담당
- CSS 변수 + `data-theme`로 라이트/다크
- 공통 본문 컨테이너는 `width: 100%`, `max-width: 1280px`, 자동 좌우 마진을 적용하고 반응형 좌우 패딩을 둠
- `<head>` 인라인 테마 스크립트로 FOUC 방지
- 푸터 `relatedServices`: 게임 쉼터·대박 나기 (새 탭 + `noopener noreferrer`)

## 9. SEO 페이지 생성 전략

색인 대상 후보:

- 홈
- 카테고리 허브 (룬, 룬워드, 조합법 등) — 검수된 항목이 1개 이상일 때
- 검수 완료 상세 페이지 (충분한 설명·상호 링크가 있을 때)

색인하지 않음:

- 빈 카테고리
- `verified: false` 초안
- 얇은 수치만 있는 페이지

자세한 체크리스트는 `docs/seo-checklist.md`.

## 10. 애드센스 배치 원칙

- Publisher ID는 `config/ads.json`에서 관리
- 승인 전에는 스크립트 비활성
- 권장 위치: 첫 섹션 뒤 1, 긴 목록 중간 1, 푸터 전 1 (최대 3)
- ChipGames 서비스 링크와 광고 슬롯을 시각·공간적으로 분리
- 슬롯 높이 예약으로 CLS 최소화

## 11. 오류·보존 전략

| 실패 | 동작 |
|---|---|
| 뉴스 피드 실패 | 기존 `news.json` 유지, 워크플로 실패 또는 경고 |
| Schema 검증 실패 | 배포 중단 |
| 특정 유형 JSON 손상 | 해당 유형만 실패 처리, 다른 검증된 데이터 삭제 금지 |
| 빌드 실패 | 이전 Pages 배포물 유지 |

## 12. 패키지 스크립트

- `npm run sync:news`
- `npm run validate`
- `npm run build`
- `npm test`
- `npm run build:all` = validate + build + test (권장)

## 13. 다음 단계

사용자 확인 후 2단계 폴더 구조·설정 파일·스크립트 골격을 생성한다.
