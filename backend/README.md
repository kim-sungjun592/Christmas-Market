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

프론트(Vite)는 `/api` 를 `http://localhost:8080` 으로 프록시하면 돼요.
