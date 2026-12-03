# christmas-market backend (Spring Boot)

회원가입 / 로그인 / 로그아웃 / 내 정보 / 정보수정 / 비밀번호 변경 API.
비밀번호는 BCrypt 해시로만 저장하고, 로그인 상태는 HttpOnly 세션 쿠키로 유지해요.

## 실행
- IntelliJ 에서 이 폴더(backend)를 Gradle 프로젝트로 열고 `ChristmasMarketApplication` 실행
- 또는 터미널: `gradle bootRun` (Gradle 설치 시)
- 포트 8080, DB 파일은 `./data/` 에 생성돼요 (껐다 켜도 회원정보 유지)

## API
| Method | Path | 설명 |
|---|---|---|
| POST | /api/auth/signup | {name, email, password} → 가입 + 로그인 |
| POST | /api/auth/login | {email, password} |
| POST | /api/auth/logout | |
| GET | /api/auth/me | 로그인 상태 확인 (없으면 401) |
| PUT | /api/users/me | {name, phone} |
| PUT | /api/users/me/password | {current, next} |
| GET | /api/auth/kakao/login | 카카오 로그인 화면으로 이동 (브라우저 이동용) |
| GET | /api/auth/kakao/callback | 카카오가 돌아오는 주소 (Redirect URI) |
| GET | /api/users/me/data | 내 찜·장바구니·주문 등 전체 (로그인 필요) |
| PUT | /api/users/me/data/{key} | {value: ...} 항목 하나 저장. key: cm_wish, cm_cart, cm_orders, cm_addresses, cm_coupons, cm_gift, cm_subs, cm_reviews, cm_inq, cm_refund, cm_recent |

프론트(Vite)는 `/api` 를 `http://localhost:8080` 으로 프록시하면 돼요.

## 카카오 로그인 설정
1. https://developers.kakao.com 에서 앱을 만들고 [앱] > [플랫폼 키] > [REST API 키] 를 복사
2. 카카오 로그인 활성화 ON, Redirect URI 에 `http://localhost:5173/api/auth/kakao/callback` 등록
3. 동의항목에서 닉네임 설정, 클라이언트 시크릿 사용 시 값 복사
4. `src/main/resources/kakao-local.yml.example` 을 `kakao-local.yml` 로 복사해서 값 입력 후 서버 재시작

## 배포 (Docker)
- 이 폴더(backend)를 GitHub 저장소로 올리고, Render / Railway / Fly.io 같은 곳에서 Dockerfile 로 배포해요.
- 외부 DB(MySQL 또는 PostgreSQL)를 만들고 아래 환경변수를 호스팅 서비스에 넣어요.

| 환경변수 | 값 |
|---|---|
| SPRING_DATASOURCE_URL | `jdbc:mysql://HOST:3306/DB명?serverTimezone=Asia/Seoul` 또는 `jdbc:postgresql://HOST:5432/DB명?sslmode=require` |
| SPRING_DATASOURCE_USERNAME | DB 아이디 |
| SPRING_DATASOURCE_PASSWORD | DB 비밀번호 |
| KAKAO_CLIENT_ID / KAKAO_CLIENT_SECRET | 카카오 REST API 키 / 클라이언트 시크릿 |
| KAKAO_REDIRECT_URI | `https://프론트도메인/api/auth/kakao/callback` |
| FRONTEND_URL | `https://프론트도메인` |
| SERVER_SERVLET_SESSION_COOKIE_SECURE | `true` |
| SERVER_FORWARD_HEADERS_STRATEGY | `framework` |

※ 테이블은 처음 실행할 때 자동으로 만들어져요. (SPRING_DATASOURCE_USERNAME/PASSWORD 는 URL 과 따로 넣어요)
