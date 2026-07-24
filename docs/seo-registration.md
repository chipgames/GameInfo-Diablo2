# SEO 검색엔진 등록 가이드

공개 URL: `https://chipgames.github.io/GameInfo-Diablo2/`  
사이트맵: `https://chipgames.github.io/GameInfo-Diablo2/sitemap.xml`

소유 확인 코드는 [`config/site.json`](../config/site.json)의 `verification`에 넣는다. `"TBD"`이면 메타 태그를 출력하지 않는다.

```json
"verification": {
  "googleVerification": "검색콘솔에서 받은 content 값",
  "naverVerification": "서치어드바이저에서 받은 content 값"
}
```

반영 후: `npm run build` → `main` 푸시(Pages 자동 배포).

---

## 1. Google Search Console

1. [Search Console](https://search.google.com/search-console) 접속
2. **속성 추가** → **URL 접두어**
3. URL: `https://chipgames.github.io/GameInfo-Diablo2/`
4. 확인 방법: **HTML 태그**
5. 예시: `<meta name="google-site-verification" content="ABCDEF..." />`  
   → `content` 안쪽 문자열만 `googleVerification`에 저장
6. 배포 반영 후 Search Console에서 **확인**
7. **Sitemaps** → `sitemap.xml` 제출  
   (전체 URL도 가능: `https://chipgames.github.io/GameInfo-Diablo2/sitemap.xml`)

## 2. 네이버 서치어드바이저

1. [서치어드바이저](https://searchadvisor.naver.com/) 접속
2. **사이트 등록**  
   - 권장: `https://chipgames.github.io/GameInfo-Diablo2/`  
   - 호스트만 등록하는 경우: `https://chipgames.github.io` (루트 사이트와 공유)
3. 인증: **HTML 메타태그**
4. `content` 값을 `naverVerification`에 저장 → 배포 → **인증 완료**
5. **요청 → 사이트맵 제출**  
   `https://chipgames.github.io/GameInfo-Diablo2/sitemap.xml`

## 3. 배포 후 확인

- 페이지 소스에 `google-site-verification` / `naver-site-verification` 메타 존재
- 각 콘솔에서 소유 확인 성공
- 사이트맵 상태가 성공(또는 수집 대기)

## 4. 참고

- 크롤러가 읽는 루트 robots는 `https://chipgames.github.io/robots.txt`다.  
  D2R sitemap 줄을 루트에 추가하려면 **루트 웹게임 저장소**에서 작업한다.
- 프로젝트 하위 [`public/robots.txt`](../public/robots.txt)에도 동일 Sitemap 줄이 있다.
