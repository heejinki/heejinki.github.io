# heejinki.github.io

김희진 · Heejin Kim — Space & Brand Experience PM의 웹 포트폴리오.

- Home `01/04` — `/`
- Résumé `02/04` — `/resume.html`
- Career `03/04` — `/career.html`
- Portfolio `04/04` — `/portfolio.html`
- 관리자 — `/admin.html` (GitHub 토큰 필요, 검색 노출 없음)

## 구조

- `assets/data/content.json` — 모든 문구(KO/EN)와 이미지 경로, 테마(`meta.theme`), 레이아웃(`meta.layout`)
- `assets/js/render.js` — content.json으로 페이지 렌더 (공개 모드 / 편집 모드)
- `assets/js/admin.js` — 화면 위에서 바로 고치는 인라인 편집기 (GitHub Contents API로 커밋)
- `assets/css/` — 페이지별 매거진 스타일 + `extra.css`(테마 토큰·보강) + `layouts.css`(레이아웃 3종)
- `assets/img/` — 사진. 관리자에서 올린 사진은 `assets/img/uploads/`에 저장

테마 5종: Noir Amber · Editorial Cream · Midnight Gold · Deep Forest · Charcoal Cobalt
레이아웃 3종: A Circle Studio(원형 히어로·필 내비·라운드 카드) · B Split Studio · C Showcase Grid
