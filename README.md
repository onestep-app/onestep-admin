# onestep-admin

OneStep 서버 설정을 보고 바꾸는 오너 전용 페이지. GitHub Pages로 게시한다: https://onestep-app.github.io/onestep-admin/

- **이 저장소의 모든 것은 공개다.** 비밀번호와 그 해시, 토큰, 서버 키, 설정값, 회원 정보를 코드에도 커밋에도 넣지 않는다.
- 로그인과 모든 검사는 서버(`onestep-api`의 `admin.mjs`, Edge 함수 `onestep-admin`)와 DB가 한다. 이 페이지는 결과를 보여 주기만 한다.
- 로그인 토큰은 메모리에만 둔다. 새로 고치면 다시 로그인한다.
- 외부 스크립트, 분석 도구, 인라인 스크립트와 스타일을 넣지 않는다. `index.html`의 CSP가 막는다.
- `main`에 푸시하면 바로 게시된다.

## 도메인을 연결할 때

1. `onestep-api`의 `admin.mjs`에 있는 `pageOrigins`에 새 주소를 추가하고 `onestep-admin`을 배포한다.
2. 도메인을 연결하고 로그인과 저장을 확인한다.
3. `pageOrigins`에서 `https://onestep-app.github.io`를 지우고 다시 배포한다.

## 로컬에서 보기

`python -m http.server 8080 --bind localhost`로 열고 `http://localhost:8080/`에 접속한다. 개발 서버만 localhost를 허용한다.

글꼴: Pretendard, Black Han Sans (SIL OFL 1.1, `assets/*-OFL.txt`). Black Han Sans는 페이지에 쓰는 글자만 담았다.
