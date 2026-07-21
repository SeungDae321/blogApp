# Framecast

숏폼(유튜브 쇼츠 / 인스타 릴스 / 틱톡) 콘텐츠 제작 자동화 프로젝트입니다.

현재는 아래 단계까지 구현되어 있습니다.

1. 주제 키워드 입력 → 주제 후보 최대 5개 제안 → 사용자 선택
2. 선택 주제 기반 스크립트 초안 생성 → 재생성 → 승인


## 스택

- Frontend: React (Vite)
- Backend: Express.js
- DB: MongoDB (`MONGODB_URI`가 없으면 로컬용 Memory Server 사용)

## 실행

```bash
npm run install:all
npm run dev:server   # http://localhost:4000
npm run dev:client   # http://localhost:5173
```

클라이언트는 `/api` 요청을 서버(`4000`)로 프록시합니다.

## API

### `POST /api/topics/suggest`

```json
{ "seed": "홈트레이닝", "count": 5 }
```

최대 5개의 주제 후보와 `sessionId`를 반환합니다.

### `POST /api/topics/:sessionId/select`

```json
{ "suggestionId": "..." }
```

선택한 주제를 세션에 저장합니다.

### `GET /api/topics/:sessionId`

세션 상태와 선택 결과를 조회합니다.

## 참고

- 기존 블로그 프로토타입은 `legacy-blog/`에 보관되어 있습니다.
- 주제 생성기는 현재 LLM 없이 로컬 휴리스틱으로 동작합니다. 같은 인터페이스로 이후 LLM 연동이 가능합니다.
