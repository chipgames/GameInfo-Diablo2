# SEO 체크리스트

## 1. 목표

GitHub Pages 프로젝트 사이트(` /GameInfo-Diablo2/ `)에서 Google·네이버가 이해할 수 있는 정적 HTML과 메타데이터를 제공한다.

## 2. 모든 색인 페이지 필수

- [ ] `lang="ko"`
- [ ] 고유 `<title>` (페이지 주제 + 브랜드)
- [ ] 고유 meta description
- [ ] canonical 절대 URL (`https://chipgames.github.io/GameInfo-Diablo2/...`)
- [ ] Open Graph: title, description, url, image, type
- [ ] Twitter Card (요약형)
- [ ] 올바른 heading 계층 (h1 1개)
- [ ] 실제 UI와 일치하는 breadcrumb
- [ ] favicon / apple-touch-icon / manifest
- [ ] `theme-color` (라이트·다크 고려)

## 3. 구조화 데이터 (JSON-LD)

페이지에 맞는 것만 사용한다. 허위·숨김 데이터 금지.

| 페이지 | 후보 |
|---|---|
| 홈 | `WebSite`, `Organization` |
| 목록/허브 | `CollectionPage`, `ItemList`, `BreadcrumbList` |
| 상세 (검수 완료) | `BreadcrumbList` (+ 필요 시 `Article`/`HowTo`는 자체 가이드만) |
| 공식 영상 Embed | `VideoObject` (실제 Embed·공개 영상일 때만) |

## 4. 사이트맵·robots

- [ ] `sitemap.xml`에 200 응답·canonical·색인 가치 페이지만 포함
- [ ] 빈 카테고리·초안·얇은 페이지 제외
- [ ] 루트 저장소 robots.txt에 D2R sitemap 줄 추가 (배포 후 운영 작업)
- [ ] 페이지 `meta robots`로 noindex가 필요한 초안 처리

## 5. base path

- [ ] 내부 링크·CSS·JS·이미지·JSON fetch가 `/GameInfo-Diablo2/`를 반영
- [ ] OG image·canonical이 절대 URL
- [ ] `/`만으로 시작하는 자산 경로를 쓰지 않음

## 6. 콘텐츠 SEO

- [ ] 검수된 기준정보와 자체 설명이 있는 페이지만 색인
- [ ] 공식 기사 원문 복제 페이지를 대량 생성하지 않음
- [ ] 한국어·영문·별칭 검색은 사이트 내 검색으로 지원, 메타는 자연어
- [ ] 업데이트·검수일을 사용자에게 표시

## 7. 소유확인 (배포 후)

- [ ] Google: `https://chipgames.github.io/GameInfo-Diablo2/` URL 접두어 + 메타태그 (`config/site.json` → `verification.googleVerification`)
- [ ] 네이버: 메타태그 인증 (`verification.naverVerification`) 후 사이트맵 제출
- [ ] 확인 코드가 `"TBD"`이면 메타 태그 미출력
- [ ] 절차 상세: [`docs/seo-registration.md`](seo-registration.md)

## 8. 배포 후 수동 검증

- [ ] Google Rich Results Test
- [ ] Lighthouse SEO / 접근성 / 성능
- [ ] Search Console 사이트맵·커버리지
- [ ] 네이버 서치어드바이저 수집·색인
- [ ] 모바일·라이트·다크에서 메타·레이아웃 확인

## 9. ChipGames 서비스 링크

- [ ] 푸터 링크가 광고로 오인되지 않음
- [ ] `target="_blank"` + `rel="noopener noreferrer"`
- [ ] 로또 서비스 참고용 고지
- [ ] 과도한 상호 링크·키워드 스팸 없음
