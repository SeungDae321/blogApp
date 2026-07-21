# Framecast

숏폼(유튜브 쇼츠 / 인스타 릴스 / 틱톡) 콘텐츠 제작 자동화 프로젝트입니다.

현재 흐름:

1. 주제 키워드 → 주제 후보 제안/선택
2. 스크립트 초안 생성 → **인라인 수정/저장** → 승인
3. 배경 에셋 **Pexels 검색 또는 직접 업로드**
4. 팁형 템플릿 렌더(B-roll + TTS + 자막) → 미리보기/승인

이 제품은 완전 생성형 영상보다 **반자동 편집형**입니다. 품질은 좋은 B-roll과 다듬어진 훅 문구에서 나옵니다.

## 스택

- Frontend: React (Vite)
- Backend: Express.js
- DB: MongoDB (`MONGODB_URI`가 없으면 로컬용 Memory Server 사용)
- Video: OpenAI TTS + FFmpeg (9:16 tip template)
- Assets: Pexels API + local upload

## 실행

사전 요구: FFmpeg, 한글 폰트(시스템에 `wqy-microhei` 등이 있으면 자동 사용)

```bash
npm run install:all
# server/.env
# OPENAI_API_KEY=...
# PEXELS_API_KEY=...   # optional; upload works without it
npm run dev:server   # http://localhost:4000
npm run dev:client   # http://localhost:5173
```

클라이언트는 `/api`와 `/media` 요청을 서버(`4000`)로 프록시합니다.

## 주요 API

- `POST /api/topics/suggest`
- `POST /api/topics/:sessionId/select`
- `POST /api/topics/:sessionId/script`
- `PATCH /api/topics/:sessionId/script` — 초안 수정
- `POST /api/topics/:sessionId/script/approve`
- `GET /api/topics/:sessionId/assets/search?q=`
- `POST /api/topics/:sessionId/assets/upload` — multipart `file`
- `POST /api/topics/:sessionId/assets/select`
- `POST /api/topics/:sessionId/video`
- `POST /api/topics/:sessionId/video/approve`
- `GET /api/topics/:sessionId`

## 참고

- API 키는 `server/.env`에만 넣고 커밋하지 마세요.
- 렌더/업로드 파일은 `server/storage/`에 저장되며 gitignore 대상입니다.
- 기존 블로그 프로토타입은 `legacy-blog/`에 보관되어 있습니다.
