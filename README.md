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

## 게시글 페이지 나누기 / 이미지 압축

- 12개 게시판은 `react-paginate`로 한 페이지에 6개씩 표시합니다. 7개부터 페이지 이동이 나타나며, 모각코는 선택한 학기 안에서 나눕니다.
- `?page=2`처럼 주소에 페이지를 보관하여 새로고침, 상세 보기·수정 후 목록 복귀에도 유지합니다. 삭제로 마지막 페이지가 사라지면 남은 마지막 페이지로 이동합니다.
- 글 작성·수정 및 소개 캐릭터·구성원 사진은 업로드 전에 `browser-image-compression`으로 압축합니다. 원본 파일은 변경하지 않습니다.
- 압축 목표는 파일당 1MB, 긴 변 최대 2,560px입니다. JPG·PNG·WebP를 지원하며 압축 결과에 기존 서버 제한(파일당 6MB, 전체 25MB, 최대 20장)을 적용합니다.
- 여러 장은 순서대로 압축하고 진행률을 표시합니다. 처리 중에는 저장을 막고, 화면을 나가면 압축을 중단합니다. 압축 라이브러리와 Worker는 사이트에 함께 배포하며 외부 CDN을 사용하지 않습니다.
- 두 기능은 프론트엔드 배포만 필요하며 추가 DB 마이그레이션은 없습니다. `npm run build`로 타입 검사와 정적 페이지 생성을 확인합니다.
