# 로드맵

체크하면서 진행한다. 각 항목은 GitHub 이슈로 등록한다.

## 0. 기획
- [x] 서비스 이름 확정 (두독 / DooDok)
- [x] 모노레포 초기 세팅
- [x] ERD 설계 → `docs/04-erd.md`
- [x] API 명세 초안 → `docs/06-api-spec.md`

## 1. Spring 기반
- [x] 공통 응답·예외 처리 구조
- [x] DB 마이그레이션(Flyway) + Testcontainers 테스트 환경
- [x] 회원가입 (users 테이블, BCrypt, 중복·동시 가입 방지)
- [x] 가입 전 이메일 인증 (Redis, Mailpit, IP·이메일별 요청 제한)
- [x] 로그인 (JWT Access Token + Refresh Token 쿠키, 로그인 시도 제한)
- [ ] 소셜 로그인: 구글(공통 기반·계정 연결)·카카오·비밀번호 설정·변경 완료, 남은 프로필 정리(연결 계정 목록·소셜 계정 연결하기, 탈퇴). 애플은 iOS 앱 때
- [x] 외부 도서 API 연동, ISBN 기준 Book 저장 ([ADR 0005](adr/0005-book-data-source.md))
- [x] 국립중앙도서관 인증키 발급 → 실제 응답 확인 → 검색은 카카오, 등록 정보는 국립중앙도서관과 카카오를 합침 (카카오는 유지)
- [x] 매물 CRUD + 검색 (JPQL 동적 쿼리, 조건이 늘면 QueryDSL), 거래 방법 선택
- [x] 독후감 CRUD
- [x] 내 서재 (읽고 싶은 책 / 읽은 책). 입고 알림은 알림 기능에서
- [x] 테스트 원칙 정리: 도메인 규칙·외부 API 변환은 단위 테스트, API 동작은 통합 테스트 ([컨벤션](05-conventions.md#테스트-backend))

## 1-1. 프런트 연동 시작 (로그인 이후)
- [x] 백엔드: CORS 설정, OpenAPI(Swagger) 문서 생성
- [x] OpenAPI → TS 타입 자동 생성 (`npm run gen:api`)
- [x] API 클라이언트: 공통 에러 처리, 토큰 재발급(중복 재발급 방지), 로그인 상태(`AuthProvider`)
- [x] 인증 화면: 회원가입(이메일 인증), 로그인, 로그아웃
- 이후 기능은 백엔드 → 해당 화면 순서로 함께 진행한다.

## 2. 배포 파이프라인
- [x] CI (GitHub Actions, paths 필터)
- [ ] 도메인 구매, 프런트 `doodok.xyz` / API `api.doodok.xyz` HTTPS 구성 (Refresh 쿠키가 같은 사이트에서만 전달됨, [ADR 0004](adr/0004-direct-api-calls.md))
- [ ] backend Dockerfile
- [ ] EC2 배포 (CD)
- [ ] S3 이미지 업로드
- [ ] 운영 메일 발송 (AWS SES 설정, 샌드박스 해제 신청)
- [ ] 배포 프록시에 실제 클라이언트 IP 전달 설정 적용 및 IP별 로그인 제한 확인 ([배포 설정](../README.md#2-백엔드-httplocalhost8080))

## 3. 거래 · 채팅 · 알림
- [ ] 1:1 채팅 (REST 이력 + WebSocket/STOMP 실시간)
- [ ] 거래 상태 흐름 (판매자가 채팅 상대 중 예약 → 완료/취소)
- [ ] 동시 예약 동시성 처리 + Testcontainers 동시성 테스트
- [ ] 거래 후기
- [ ] 알림 (목록 + SSE 실시간), 입고 알림

## 4. 캐시와 성능
- [ ] Redis 캐시 (도서 정보, 매물 목록)
- [ ] 도서 시세 (거래가 집계 + 캐시)
- [ ] 인기 매물·도서 순위 (Redis Sorted Set)
- [ ] 채팅 서버 확장 대비 Redis Pub/Sub
- [ ] 적용 전후 응답 시간 측정 (k6)

## 5. AI: 도서 추천
- [ ] 함께 거래된 책 집계 추천 (기준선)
- [ ] 도서·독후감 임베딩 → pgvector (비동기, 모델 버전 기록)
- [ ] 독후감 기반 취향 벡터 + 하이브리드 점수 + 판매 중 매물 재정렬
- [ ] 대화형 추천 (Tool Calling + SSE)
- [ ] 오프라인 평가 (Precision@K, 기준선 대비)

## 6. AI: 독서 리포트
- [ ] 통계 SQL 계산 + LLM 해석 문장
- [ ] Structured Output 검증, 재시도/폴백
- [ ] 월 1회 배치 생성
- [ ] 프롬프트 인젝션 테스트 케이스

## 7. 커뮤니티 · 운영 (여유가 있을 때)
- [ ] 독후감 공감
- [ ] 신고·차단, 관리자 신고 처리

## 8. 마무리
- [ ] 프런트 화면 다듬기 (디자인, 반응형)
- [ ] 모니터링 (Actuator), AI 호출 비용·지연 로그
- [ ] README 아키텍처 다이어그램, 측정 결과
- [ ] 블로그 정리
