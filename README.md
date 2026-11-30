# HYAI Website Frontend

HYAI 웹사이트는 React/TypeScript 기반으로 새롭게 구현했으며, 학교 공식 홈페이지들의 톤앤매너를 참고해 학회 콘텐츠 중심으로 재구성했습니다.
## Google 로그인 / FastAPI 연동

백엔드는 `../hyai-website-backend`의 FastAPI입니다. Supabase SQL과 서버 환경변수 설정은 해당 폴더 README를 먼저 따르세요.

- 로컬: `.env`에 `VITE_API_URL=http://localhost:8000` (개발 기본값), `npm run dev -- --port 5173 --strictPort`.
- 배포: GitHub Actions **Variables**에 `VITE_API_URL`을 실제 HTTPS API 주소로 등록합니다. 기본값은 `https://api.hyai.kr`입니다.
- 기존 `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`는 공개 콘텐츠 조회용으로 계속 필요합니다.
- 서버용 Supabase 키, Google Client Secret, JWT 키는 이 프로젝트에 넣지 않습니다.
- 로그인 후 최초 학번/학과/이름 입력 → 기본 상태 학회원. 내 정보에서 상태를 확인할 수 있습니다.
- 학회 소식은 임원진/관리자에게 글 작성, 관리자에게 삭제 버튼을 표시하며 서버에서도 권한을 검사합니다.
- JWT는 API의 HttpOnly 쿠키에 저장되며 프론트에서는 `credentials: include`로 요청합니다.
- 새 게시글은 정적 호스팅 새로고침을 위해 `/activities/news/view?id=...` 주소를 사용합니다.
