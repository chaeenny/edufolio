# EduFolio — AI 작업 안내 (먼저 읽기)

교사(과학·화학)의 연수·연구회·실험 자료 개발·대학원 기록을 모아 두는 포트폴리오 웹앱.
React 18 + TypeScript + Vite + Tailwind. 저장은 IndexedDB(로컬) + Firebase(Firestore, Google 로그인) 동기화.
UI 문구·주석은 한국어로 쓴다.

## 읽기 규칙 (토큰 절약)

- **필요한 파일만, 필요한 부분만 읽는다.** 큰 파일은 아래 "줄 위치"를 보고 `offset/limit` 또는 `grep -n` 으로 해당 구역만 연다.
- **아래 데이터 파일은 통째로 읽지 않는다** (내용 자체가 데이터라 코드 이해에 필요 없음):
  - `src/data/achievementStandards.ts` (44KB) — 2022 개정 성취기준 원문. 자동 생성 파일, 직접 수정 금지.
  - `src/data/notion2026.ts` (33KB) — 노션에서 옮긴 2026 연구회·교학공 기록 데이터.
  - `src/data/sampleData.ts` (32KB) — 기본 카테고리 + 샘플 기록. 함수/상수만 필요하면 `grep -n "^export"`.
  - `DESIGN.md` (30KB) — 디자인 토큰 참고 문서. 색·글꼴 값이 필요할 때만 검색.
  - `supabase_schema.sql` — 예전 Supabase용 스키마. **현재 코드에서 쓰지 않음** (Firebase로 대체됨).
  - `package-lock.json`
- 기록 데이터 구조는 `src/types/edufolio.ts` 하나만 보면 된다.

## 파일 지도

| 파일 | 역할 |
|---|---|
| `src/App.tsx` (54KB) | 앱 전체 상태·필터·화면 전환·모달 열기. 하단에 `CategoryBand`, `EmptyState`, `RecordTable` 보조 컴포넌트 |
| `src/types/edufolio.ts` | 모든 타입: `EduRecord`, `CategoryItem`, 템플릿별 Payload, `AttachmentItem`, `CloudConfig` |
| `src/services/storageManager.ts` (34KB) | IndexedDB 저장, Firestore 동기화·실시간 구독, Google 로그인, 첨부파일 업로드(분할 base64), 가져오기 번들 |
| `src/firebaseConfig.ts` | Firebase 웹 설정 |
| `src/components/RecordEditorModal.tsx` (56KB) | 기록 작성/수정 폼 (템플릿별 입력 구역) |
| `src/components/RecordDetailModal.tsx` (39KB) | 기록 상세 보기 |
| `src/components/HomeDashboard.tsx` | 홈 화면 + 공용 헬퍼(`divisionOf`, `byLatest`, `plcGroupOf`, `plcGroupsOf`, `sumHours`, 탭 컴포넌트) |
| `src/components/RecordCard.tsx` | 갤러리 카드 |
| `src/components/SmartDropzone.tsx` | 파일 끌어놓기 업로드 |
| `src/components/StandardsPicker.tsx` | 교과 → 성취기준 선택 |
| `src/components/CloudSettingsModal.tsx` | 클라우드 연동·로그인 설정 |
| `src/components/CategoryManagerModal.tsx` | 카테고리 추가/수정 |
| `src/components/MediaViewerModal.tsx` | 이미지·PDF 등 첨부 보기 |
| `src/components/MultiLinkManager.tsx` | 외부 링크 목록/편집, 도메인 배지 |
| `src/components/QuickUpdateModal.tsx` | 버전(진행 단계) 빠른 추가 |
| `src/components/ExportBackupBar.tsx` | 내보내기/백업 |
| `src/utils/uiTheme.tsx` | 아이콘 목록, 카테고리 색상 클래스 |

## 큰 파일 줄 위치 (대략, 바뀌면 `grep -n "───"` 로 다시 찾기)

`src/App.tsx`
- 97 `App()` 시작 / 98–147 상태(state) 선언
- 159 데이터 불러오기 · 201 노션 기록 1회 가져오기 · 227 Google 로그인 → 기기 연결
- 306 추가·수정·삭제(Mutations) · 363 화면 이동 · 400 빠른 파일 추가
- 471 파생 데이터(필터링) · 572 렌더 시작 · 622 헤더 · 800 본문 · 1091 모달들

`src/components/RecordEditorModal.tsx`
- 73 연수 · 93 연구회(PLC) · 110 실험(Lab) · 160 자유 · 174 대학원 — 상태 초기화
- 270 `handleSubmit` (저장)
- 폼 JSX: 425 공통 상단 · 529 연수 · 636 연구회 · 806 실험 · 1045/1114 자유·대학원 · 1236 파일·링크 · 1281 저장 버튼

## 도메인 요약

- 카테고리 `templateType`: `training`(직무·자율 연수) / `plc`(연구회·교학공) / `lab`(실험 자료 개발) / `grad`(대학원) / `custom`.
- 모든 기록의 `payload` 는 5개 템플릿 필드를 모두 가진 합집합 (`emptyPayload()` 참고) → 템플릿을 바꿔도 안전.
- Firestore 경로: `edufolio_vaults/{uid}/records|categories|files|meta`. 규칙은 `firestore.rules` (본인 uid만 접근).
- 노션 가져오기는 `NOTION_2026_IMPORT_KEY` 로 한 번만 실행되고, 노션 페이지 id를 기록 id로 써서 중복되지 않음.

## 명령

```bash
npm install
npm run dev      # 개발 서버
npm run build    # tsc 타입 검사 + 빌드 (변경 후 이것으로 확인)
```

테스트 코드는 없다. 변경 후에는 `npm run build` 가 통과하는지 확인한다.
