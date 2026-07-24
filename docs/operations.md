# 운영·배포·GitHub Actions

## 1. 문서 정보

- 상태: 초안 (사용자 확인 대기)
- 배포: `https://chipgames.github.io/GameInfo-Diablo2/`
- 저장소: `chipgames/GameInfo-Diablo2`
- Pages 유형: 사용자 사이트 하위 프로젝트 사이트

## 2. 환경·설정

| 키 | 위치 | 값 |
|---|---|---|
| siteUrl | `config/site.json` | `https://chipgames.github.io/GameInfo-Diablo2` |
| basePath | `config/site.json` | `/GameInfo-Diablo2` |
| contactEmail | `config/site.json` | `chipwebgames@gmail.com` |
| adsPublisherId | `config/ads.json` | `ca-pub-2533613198240039` |
| googleVerification | `config/site.json` | 설정됨 (HTML 메타) |
| naverVerification | `config/site.json` | `TBD` (발급 후 기입 → 메타 출력) |
| ads.enabled | `config/ads.json` | `true` (루트와 동일 publisher, 페이지 단위 광고) |

SEO 소유 확인·사이트맵 제출 절차: [`docs/seo-registration.md`](seo-registration.md)

비밀값이 필요한 경우에만 GitHub Actions Secrets를 사용한다. 현재 필수 비밀값은 없다.

## 3. 로컬 명령

```bash
npm ci
npm run sync:news   # 공식 뉴스만
npm run validate
npm run build
npm test
```

로컬 미리보기는 `public/`을 base path를 고려해 서빙한다. (예: 정적 서버에서 `/GameInfo-Diablo2/` 경로로 접근 가능하게 구성)

## 4. 워크플로

### 4.1 `ci.yml`

- 트리거: pull_request, push (기본 브랜치)
- 작업: `npm ci` → `validate` → `build` → `test`
- 배포하지 않음
- 권한: `contents: read`

### 4.2 `sync-news.yml`

- 트리거: `schedule` (하루 1회, UTC 명시), `workflow_dispatch`
- 작업: `sync:news` → `validate` → (변경 있으면 시) 커밋 또는 artifact
- 피드 실패 시 기존 `news.json` 유지, job 실패 또는 명확한 경고
- concurrency로 중복 실행 방지
- 자동 커밋 시 `contents: write`만 필요 작업에 부여, 무한 재실행 방지

### 4.3 `deploy-pages.yml`

- 트리거: 기본 브랜치 push 또는 `workflow_run` / 수동
- 작업: `validate` → `build` → `test` → Pages 배포
- 공식 Pages Actions 사용
- 권한: `pages: write`, `id-token: write` (필요 최소)
- PR에서는 배포하지 않음

## 5. 콘텐츠 배포 절차 (수동 항목)

1. JSON/가이드 초안 작성
2. 교차 검수 → `verified: true`
3. `npm run validate && npm run build && npm test`
4. PR 또는 기본 브랜치 반영
5. Pages 배포 확인
6. 패치 후 재검수

## 6. robots.txt와 sitemap

- 이 저장소는 `public/sitemap.xml`을 생성한다:  
  `https://chipgames.github.io/GameInfo-Diablo2/sitemap.xml`
- 도메인 루트 robots.txt는 **루트 웹게임 저장소**가 소유한다.
- 배포 후 루트 `robots.txt`에 다음을 추가하도록 운영한다:

```text
Sitemap: https://chipgames.github.io/sitemap.xml
Sitemap: https://chipgames.github.io/GameInfo-Diablo2/sitemap.xml
```

- 프로젝트 경로의 robots.txt는 참고용·자산으로 둘 수 있으나, 크롤러의 규칙 소스로 의존하지 않는다.
- 색인 제어는 페이지 `meta robots`와 canonical로 보강한다.

## 7. 검색엔진 등록 (배포 후)

### Google

1. URL 접두어: `https://chipgames.github.io/GameInfo-Diablo2/`
2. HTML 메타태그 확인 → `config/site.json`에 저장 → 재배포
3. 사이트맵 제출

또는 루트 `https://chipgames.github.io/` 속성으로 하위 경로를 함께 관리한다.

### 네이버

1. 호스트 `https://chipgames.github.io/` 속성에서 관리
2. D2R 사이트맵 제출
3. 확인 메타가 필요하면 루트 또는 본 사이트 head에 주입 (`TBD`)

## 8. 장애 대응

| 상황 | 조치 |
|---|---|
| 피드 중단 | 동기화 스킵, 수동 뉴스 링크 등록 |
| 잘못된 기준정보 배포 | `verified` 롤백 또는 항목 제거 후 재배포 |
| 깨진 외부 링크 | 큐레이션 항목 비활성·삭제 |
| base path 오류 | `site.json`과 빌드 산출물의 절대/상대 경로 점검 |
| 광고 미표시 | 승인 상태·`ads.txt`·도메인 등록 확인 |

## 9. 모니터링 후보

- GitHub Actions 성공/실패
- Search Console 색인·커버리지 (배포 후)
- 깨진 링크 수
- `verified` 콘텐츠 수
- Lighthouse / Core Web Vitals 샘플

## 10. 다음 단계

사용자 확인 후 워크플로 YAML과 `package.json` 골격을 구현한다.
