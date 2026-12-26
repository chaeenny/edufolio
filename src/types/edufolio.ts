export type SyncStatus = 'local' | 'syncing' | 'cloud' | 'error';

export type CategoryColor =
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'violet'
  | 'teal'
  | 'orange';

export interface CategoryItem {
  id: string;
  name: string;
  icon: string; // Lucide icon name
  color: CategoryColor;
  description: string;
  isDefault?: boolean;
  templateType: 'training' | 'plc' | 'lab' | 'grad' | 'custom';
  sortOrder: number;
}

export type LabStage = '아이디어' | '예비실험' | '수정보완' | '완성/수업적용';

export type TrainingDivision = '직무연수' | '자율연수';

export type TrainingType = '집합' | '원격' | '혼합';
export const TRAINING_TYPES: TrainingType[] = ['집합', '원격', '혼합'];

/** 없어진 '실습' 형태로 저장된 예전 기록은 집합연수로 본다. */
export function normalizeTrainingType(type?: TrainingType | '실습'): TrainingType {
  if (type === '실습') return '집합';
  return type || '원격';
}

// 2022 개정 교육과정 과학(화학 중심 + 공통/교양) 교과 목록
export const CURRICULUM_2022_SUBJECTS = [
  '통합과학1',
  '통합과학2',
  '과학탐구실험1',
  '과학탐구실험2',
  '화학',
  '물질과 에너지',
  '화학 반응의 세계',
  '융합과학 탐구',
  '과학과제 연구',
  '화학 실험',
  '고급 화학',
] as const;

export interface AttachmentItem {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  storageMode: 'indexeddb' | 'firestore' | 'dataurl';
  localKey?: string;
  cloudUrl?: string;
  cloudDocId?: string;
  previewDataUrl?: string;
  tag?: '실험성공' | '실험실패' | '이수증' | '활동지' | '일반';
  uploadedAt: string;
  lectureId?: string; // 연수 안의 특정 강의에 속한 파일 (없으면 공통)
}

export interface ExternalLinkItem {
  id: string;
  title: string;
  url: string;
  domainType: 'gdrive' | 'notion' | 'canva' | 'youtube' | 'padlet' | 'github' | 'general';
  lectureId?: string; // 연수 안의 특정 강의에 속한 링크 (없으면 공통)
}

export interface VersionEntry {
  id: string;
  version: string; // e.g., v1.0, v1.1, v2.0
  date: string;
  note: string;
  attachments: AttachmentItem[];
  links: ExternalLinkItem[];
}

export interface SelectedStandard {
  code: string; // 예: [12화학01-01]
  content: string; // 성취기준 원문
}

export interface TrialLog {
  id: string;
  label: string; // 예: 1차 예비실험
  date: string;
  content: string; // 그때의 조건·데이터·결과
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

// 하나의 연수 안에서 골라 들은 개별 강의
export interface TrainingLecture {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD, 모르면 빈 값
  instructor: string;
  notes: string;
}

/** 해당 강의(lectureId 생략 시 공통)에 속한 파일·링크만 고른다. 사라진 강의의 항목은 공통으로 본다. */
export function itemsInLecture<T extends { lectureId?: string }>(
  items: T[],
  lectures: TrainingLecture[],
  lectureId?: string
): T[] {
  if (lectureId) return items.filter((i) => i.lectureId === lectureId);
  return items.filter((i) => !lectures.some((l) => l.id === i.lectureId));
}

/** 해당 강의(또는 공통)의 항목만 next로 바꾸고 나머지는 그대로 둔다. */
export function replaceInLecture<T extends { id: string; lectureId?: string }>(
  items: T[],
  lectures: TrainingLecture[],
  lectureId: string | undefined,
  next: T[]
): T[] {
  const current = new Set(itemsInLecture(items, lectures, lectureId));
  const nextIds = new Set(next.map((i) => i.id));
  return [
    ...items.filter((i) => !current.has(i) && !nextIds.has(i.id)),
    ...(lectureId ? next.map((i) => ({ ...i, lectureId })) : next),
  ];
}

// 1. 직무·자율 연수 (Training)
export interface TrainingPayload {
  trainingDivision?: TrainingDivision; // '직무연수' | '자율연수' (직무연수 별도 통계용)
  institution: string; // 연수 기관
  hours: number; // 이수 시간
  trainingType: TrainingType | '실습'; // 연수 형태 ('실습'은 구버전 값)
  keyLearnings: string; // 핵심 배움 요약
  classroomIdeas: string; // 수업 적용 아이디어
  certificateAttached?: boolean;
  lectures?: TrainingLecture[]; // 이 연수에서 들은 강의 목록
}

// 2. 연구회 · 교학공 (PLC / Community - 신과람 & 교학공)
export interface PlcPayload {
  groupName: string; // 모임명 (예: 신과람, 교학공 이름 선택)
  participants: string; // 참여 교사
  topic: string; // 주제
  sharedContent: string; // 공동 연구/나눔 내용
  meetingMinutes: string; // 회의록
}

// 3. 교육자료 개발 - 실험 중심 (Lab & Material Dev)
export interface LabPayload {
  gradeSubject: string; // 2022 개정 교육과정 교과명
  unitName: string; // 단원명
  stage: LabStage; // 개발 단계: 아이디어 -> 예비실험 -> 수정보완 -> 완성/수업적용
  hypothesis: string; // (구버전) 실험 목표/가설
  achievementStandards?: SelectedStandard[]; // 선택한 2022 개정 성취기준
  trialLogs?: TrialLog[]; // 성공 이전의 시도 기록
  materialsChecklist: ChecklistItem[]; // 준비물·시약·교구 체크리스트
  procedure: string; // 실험 절차
  observationsData: string; // 성공한 실험 결과·데이터
  trialAndErrorNotes: string; // (구버전) 시행착오 노트
  improvementTips: string; // 개선 노하우 (Tip)
  safetyNotes: string; // 안전 주의사항
}

// 4. 대학원 학습 (Graduate Study)
export type GradRecordType = '수업' | '세미나' | '과제·발표' | '논문·연구';
export const GRAD_RECORD_TYPES: GradRecordType[] = ['수업', '세미나', '과제·발표', '논문·연구'];

export interface GradPayload {
  gradSchool?: string; // 대학원명
  gradMajor?: string; // 전공/과정
  gradSemester?: string; // 학기 (예: 2026-1학기)
  gradType?: GradRecordType; // 기록 유형
  courseName?: string; // 과목명 / 세미나명 / 논문 주제
  professor?: string; // 담당 교수
  credits?: number; // 학점
  studyNotes?: string; // 공부한 내용
  applicationNotes?: string; // 수업·현장 적용 및 성찰
}

// 5. 자유 확장 영역 (Custom Category)
export interface CustomPayload {
  organizationOrRole: string; // 소속/역할/대상
  status: LabStage; // 진행 상태 호환
  keyPoints: string; // 주요 활동 내용
  outcomes: string; // 성과 및 성찰
}

export interface EduRecord {
  id: string;
  categoryId: string; // 'training' | 'plc' | 'lab' | custom id
  title: string;
  date: string; // YYYY-MM-DD
  year: number;
  tags: string[];
  summary: string;
  pinned: boolean;
  payload: TrainingPayload & PlcPayload & LabPayload & CustomPayload & GradPayload;
  attachments: AttachmentItem[];
  links: ExternalLinkItem[];
  versionHistory: VersionEntry[];
  createdAt: string;
  updatedAt: string;
}

export type ViewMode = 'dashboard' | 'gallery' | 'table' | 'kanban';

export interface CloudConfig {
  apiKey: string;
  projectId: string;
  secretKey: string;
  appId?: string;
  authDomain?: string;
  enabled: boolean;
  lastSyncedAt?: string;
}
