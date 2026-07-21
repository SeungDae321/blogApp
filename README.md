# Framecast

숏폼(유튜브 쇼츠 / 인스타 릴스 / 틱톡) 콘텐츠 제작 자동화 프로젝트입니다.

현재는 아래 단계까지 구현되어 있습니다.

1. 주제 키워드 입력 → 주제 후보 최대 5개 제안 → 사용자 선택
2. 선택 주제 기반 스크립트 초안 생성 → 재생성 → 승인
3. 승인 스크립트 기반 템플릿 영상 생성(TTS + 자막) → 미리보기 → 승인

## 스택

- Frontend: React (Vite)
- Backend: Express.js
- DB: MongoDB (`MONGODB_URI`가 없으면 로컬용 Memory Server 사용)
- Video: OpenAI TTS + FFmpeg (9:16)

## 실행

사전 요구: FFmpeg, 한글 폰트(시스템에 `wqy-microhei` 등이 있으면 자동 사용)

```bash
npm run install:all
# server/.env 에 OPENAI_API_KEY 설정
npm run dev:server   # http://localhost:4000
npm run dev:client   # http://localhost:5173
```

클라이언트는 `/api`와 `/media` 요청을 서버(`4000`)로 프록시합니다.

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

### `POST /api/topics/:sessionId/script`

선택된 주제로 스크립트 초안을 생성합니다. 다시 호출하면 버전을 올려 재생성합니다.

### `POST /api/topics/:sessionId/script/approve`

스크립트 초안을 승인합니다. 승인 후에는 재생성이 차단됩니다.

### `POST /api/topics/:sessionId/video`

승인된 스크립트로 TTS+자막 MP4를 렌더합니다. 다시 호출하면 버전을 올려 재생성합니다.

### `POST /api/topics/:sessionId/video/approve`

영상 초안을 승인합니다. 승인 후에는 재생성이 차단됩니다.

### `GET /api/topics/:sessionId`

세션 상태와 선택/스크립트/영상 결과를 조회합니다.

## 참고

- 기존 블로그 프로토타입은 `legacy-blog/`에 보관되어 있습니다.
- 주제 제안기는 `OPENAI_API_KEY`가 있으면 OpenAI(`gpt-4.1-mini`)를 사용하고, 없거나 실패하면 로컬 휴리스틱으로 fallback합니다.
- 스크립트 생성기는 아직 로컬 휴리스틱입니다.
- 영상 렌더는 OpenAI TTS + FFmpeg 템플릿입니다.
- API 키는 `server/.env`에만 넣고 커밋하지 마세요.
- 렌더된 영상 파일은 `server/storage/videos/`에 저장되며 gitignore 대상입니다.
