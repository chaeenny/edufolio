import { CategoryItem, EduRecord, ExternalLinkItem } from '../types/edufolio';
import { detectDomainType, emptyPayload } from './sampleData';

/**
 * 노션 「2026학년도 연구회 및 교학공」 페이지의 내용을 EduFolio 기록으로 옮긴 데이터.
 * 원본: https://material-receipt-3a3.notion.site/2026-335fca9e27b6808bbd9bcfca0998ad8f
 *
 * id는 노션 페이지 id를 그대로 써서 고정되어 있으므로, 여러 번 가져와도 중복되지 않습니다.
 * 노션에 올린 첨부파일(사진·PDF·HTML 등)은 각 기록의 「노션 원본」 링크에서 열 수 있습니다.
 */

export const NOTION_2026_IMPORT_KEY = 'notion2026_v1';
export const NOTION_2026_PAGE_URL =
  'https://material-receipt-3a3.notion.site/2026-335fca9e27b6808bbd9bcfca0998ad8f';

export const SINGWARAM = '신과람 (신나는 과학을 만드는 사람들)';
export const PICO_GROUP = '피코유랑단';
export const SCHOOL_PLC = 'AI 학교 간 교학공';
export const NOTION_PLC_GROUPS = [SINGWARAM, SCHOOL_PLC, PICO_GROUP];

export const WEBAPP_CATEGORY: CategoryItem = {
  id: 'webapps',
  name: '수업 웹앱 · 교실 관리',
  icon: 'Laptop',
  color: 'sky',
  description: '직접 만든 수업용 웹앱(게임·독서 기록)과 교실·실험실 관리 도구 모음',
  isDefault: false,
  templateType: 'custom',
  sortOrder: 5,
};

const notionUrl = (pageId: string) =>
  `https://material-receipt-3a3.notion.site/${pageId.replace(/-/g, '')}`;

let linkSeq = 0;
function link(title: string, url: string): ExternalLinkItem {
  linkSeq += 1;
  return { id: `nlink_${linkSeq}`, title, url, domainType: detectDomainType(url) };
}

interface Base {
  pageId: string;
  categoryId: string;
  title: string;
  date: string;
  tags: string[];
  summary: string;
  links?: ExternalLinkItem[];
  pinned?: boolean;
  payload: Partial<EduRecord['payload']>;
  /** false면 노션 원본 링크를 붙이지 않음 (노션 본문이 비어 있을 때 등) */
  notionLink?: boolean;
}

function rec(b: Base): EduRecord {
  const ts = `${b.date}T09:00:00.000Z`;
  const links = [...(b.links || [])];
  if (b.notionLink !== false) links.push(link('노션 원본 (사진·첨부파일)', notionUrl(b.pageId)));
  return {
    id: `notion_${b.pageId.replace(/-/g, '')}`,
    categoryId: b.categoryId,
    title: b.title,
    date: b.date,
    year: Number(b.date.slice(0, 4)),
    tags: b.tags,
    summary: b.summary,
    pinned: Boolean(b.pinned),
    payload: { ...emptyPayload(), ...b.payload },
    attachments: [],
    links,
    versionHistory: [],
    createdAt: ts,
    updatedAt: ts,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 연구회 · 교학공
// ─────────────────────────────────────────────────────────────────────────────
const plc = (
  b: Omit<Base, 'categoryId' | 'payload'> & {
    group: string;
    participants: string;
    topic?: string;
    shared: string;
    minutes?: string;
  }
): EduRecord =>
  rec({
    ...b,
    categoryId: 'plc',
    payload: {
      groupName: b.group,
      participants: b.participants,
      topic: b.topic || b.title,
      sharedContent: b.shared,
      meetingMinutes: b.minutes || '',
    },
  });

const PLC_RECORDS: EduRecord[] = [
  plc({
    pageId: '335fca9e-27b6-8031-be2a-fcb5fcf2b963',
    title: 'AI 학교 간 교학공 · AX시대 과학교사 모임 운영',
    date: '2026-04-02',
    pinned: true,
    group: SCHOOL_PLC,
    participants: 'AX시대 과학교사 모임',
    topic: '2026학년도 학교 간 교학공 운영 링크 모음',
    tags: ['학교 간 교학공', '2026'],
    summary: '학교 간 교학공 출석체크·회의록 앱과 모임 패들렛 링크 모음',
    shared:
      '• 과학교사 모임 앱: 출석체크, 회의록 작성\n• AX시대 과학교사 모임 패들렛: 자료·아이디어 공유',
    links: [
      link(
        '과학교사 모임 앱 (출석체크, 회의록)',
        'https://script.google.com/macros/s/AKfycbwbapWs4JqEzonc7bknuyDWRvWwDp1VIcZKVLoqCo2myE9UpYcrUDYW06uxJLn3NyzKLw/exec'
      ),
      link('AX시대 과학교사 모임 패들렛', 'https://padlet.com/chlgytjr111/ax-9rj4m4zdmvhsfsz9'),
    ],
    notionLink: false,
  }),
  plc({
    pageId: '335fca9e-27b6-806a-bce3-f775ed9bfa99',
    title: '개념 복습용 라이어 게임, 학습 시뮬레이션, 비문학 수업',
    date: '2026-04-01',
    group: SCHOOL_PLC,
    participants: '조승재(해누리중), 이원제(강동고), 박지선(가락고)',
    tags: ['학교 간 교학공', '수업나눔', '라이어게임', '시뮬레이션', '비문학'],
    summary: '3월 수업일기 나눔 및 과학 해커톤 논의 — 라이어 게임·학습 시뮬레이션·비문학 수업 사례',
    shared: [
      '■ 개념 복습용 라이어 게임 (조승재, 해누리중)',
      '• 한 명만 라이어, 나머지는 과학자. 과학자는 제시어(개념)와 설명을 보고, 라이어는 제시어를 모른 채 토론에 참여',
      '• 토론 후 가장 수상한 사람을 지목해 라이어 찾기',
      '• "바보 라이어 모드": 라이어가 비슷한 다른 개념을 받아 서로 다른 걸 설명하게 됨',
      '• 인원 설정(3~10명), 타이머, 카테고리 선택, 점수 누적 / 모바일 우선·어두운 테마 / 인트로 화면 → "게임 시작하기" → 설정 화면',
      '',
      '[게임 제작 프롬프트]',
      '아래 개념 목록으로 "과학 라이어 게임" HTML 파일을 만들어줘. (위 규칙 설명)',
      '✏️ 과목명/단원: [예: 중2 생명과학 · 세포와 생명활동]',
      '✏️ 개념 목록 (카테고리별로 정리): [개념과 설명 붙여넣기]',
      '위 개념들로 게임 카드 데이터를 구성해줘. 바보 라이어 모드용 짝꿍 개념은 내가 제공한 개념 목록 안에서 서로 비슷하거나 헷갈릴 만한 것끼리 자동으로 짝지어줘. 완성된 HTML 파일 하나로 만들어줘.',
      '',
      '■ 학습 시뮬레이션 (이원제, 강동고)',
      '• 화학: 분자 시뮬레이터, MolSim3D, 농도 변환 계산기, 멜라닌 전기전도성 시뮬레이터, 분자구조 프로그램, 실험기구 사용방법, 역사를 꿰뚫는 화학(Lab Edition), 오비탈 시뮬레이터, 전기화학 시뮬레이터(통합판), 주기율표 시뮬레이션, 화학2 1단원 시뮬레이션, 분자모형 시뮬레이션 v1.07',
      '• 지구과학: 빅뱅 시뮬레이터 v4, 초신성 폭발',
      '',
      '■ 비문학 수업 (박지선, 가락고)',
      '• 읽기 자료: 「01 우주 정거장의 폐수 처리장」',
    ].join('\n'),
    minutes: '3월 수업일기 공유, 과학 해커톤 논의',
    links: [
      link('라이어 게임 (노션)', notionUrl('335fca9e-27b6-8091-af61-da2b92774ebf')),
      link('학습 시뮬레이션 HTML 파일 (노션)', notionUrl('335fca9e-27b6-8028-8f23-f3bc6c08675c')),
      link('비문학 수업 자료 (노션)', notionUrl('335fca9e-27b6-80dd-a641-f19958295c0d')),
    ],
  }),
  plc({
    pageId: '35dfca9e-27b6-80a7-8def-f4d3a9da64fd',
    title: '3~4월 수업나눔',
    date: '2026-05-11',
    group: SCHOOL_PLC,
    participants: '최효석, 이승윤, 김도영, 이원제 선생님 외',
    tags: ['학교 간 교학공', '수업나눔', '웹앱', 'AI'],
    summary: 'AI 실험 시뮬레이션, 동료평가 시스템, 챗봇 토론 등 3~4월 수업 사례 나눔',
    shared: [
      '■ 최효석 선생님',
      '• AI 실험 시뮬레이션 제작 웹앱 + 교사용 제출 확인 페이지',
      '• 쿼카쌤의 과학적 글쓰기 연습',
      '',
      '■ 이승윤 선생님',
      '• 수업 보조 시스템 Singularix',
      '• 학생들이 동료평가로 피드백을 받을 수 있게 함 (미흡작은 익명으로 배포)',
      '',
      '■ 김도영 선생님 — 동물 실험 토론',
      '• 챗봇을 활용해서 토론을 하게 함',
      '• 토론 내용이 docx로 정리되어 Brisk Teaching으로 생기부 작성',
      '• 토론 후에 다시 찬반 선택하게',
      '• 패들렛 샌드박스 사용',
      '',
      '■ 과학과제연구 담당 선생님',
      '• 과학과제연구 수업(논문) 운영, 한화 사이언스 챌린지 안내',
      '',
      '■ 이원제 선생님',
      '• 시뮬레이션 사용 방법 안내',
      '• 진로·학업 설계: 꿈을 입력하고 과목을 선택해 수업을 설계하도록 (성취기준과 학교 교육과정 연계)',
      '• ChatGPT로 기획 → Claude로 제작 → ChatGPT로 검수',
    ].join('\n'),
    links: [
      link(
        'AI 실험 시뮬레이션 제작 (최효석)',
        'https://script.google.com/macros/s/AKfycbzGvfiHwNlqWKTnHFHwXuTtAzprfgdI5fNJPMOWGj3LqIXrbk7Zgx7rmcXjnNoShUG7/exec'
      ),
      link(
        '교사용 제출 확인 (최효석)',
        'https://script.google.com/macros/s/AKfycbzGvfiHwNlqWKTnHFHwXuTtAzprfgdI5fNJPMOWGj3LqIXrbk7Zgx7rmcXjnNoShUG7/exec?page=teacher'
      ),
      link(
        '쿼카쌤의 과학적 글쓰기 연습 (최효석)',
        'https://script.google.com/macros/s/AKfycbwh5rICgEGSuhcJrD1P2wezQpUYx0IktRJlpwuaVKfJtdDxTbxkrtaRysL4W0v7pwMeyQ/exec'
      ),
      link(
        '수업 보조 시스템 Singularix (이승윤)',
        'https://script.google.com/a/macros/sonline20.sen.go.kr/s/AKfycbx7HvQTn7jFuMBrplVdvL_QfynrLujUC1LkTGb4imOTwtd4Qsla6nCLNhzgyUDX2IVE6g/exec'
      ),
      link('한화 사이언스 챌린지', 'https://www.sciencechallenge.or.kr/'),
    ],
  }),
  plc({
    pageId: '3f2fca9e-27b6-8068-8ed0-e8a28a8842f0',
    title: '과학 해커톤',
    date: '2026-10-07',
    group: SCHOOL_PLC,
    participants: '학교 간 교학공',
    tags: ['학교 간 교학공', '해커톤'],
    summary: '학교 간 교학공 과학 해커톤 (노션에 날짜 없음 — 페이지 생성일 기준, 내용 추가 필요)',
    shared: '',
    notionLink: false,
  }),
  plc({
    pageId: '342fca9e-27b6-801d-981a-c96e8b14105f',
    title: '인슐린과 당뇨 보드게임, 폴돌로지 종이접기',
    date: '2026-04-07',
    group: SINGWARAM,
    participants: '이금오 선생님',
    tags: ['신과람', '보드게임', '종이접기', '생명과학'],
    summary: '당뇨병과 혈당조절 보드게임과 폴돌로지(Foldology) 종이접기 활동 연수',
    shared: [
      '• 당뇨병과 혈당조절 보드게임, 종이접기 (이금오) — PDF 자료',
      '• Foldology-1(A), 2(B), 3(C) 도안 (zip)',
      '• 교구 구입처: 팝콘에듀, 쿠팡',
    ].join('\n'),
    links: [
      link('팝콘에듀', 'https://www.popcone.co.kr/'),
      link('교구 구입 (쿠팡)', 'https://www.coupang.com/vp/products/8646102163?itemId=25094391121&vendorItemId=92098051754'),
    ],
  }),
  plc({
    pageId: '35efca9e-27b6-80e3-a762-dd25894cd793',
    title: '토의 토론으로 배우는 생명과학',
    date: '2026-05-12',
    group: SINGWARAM,
    participants: '서문여중 김경민 선생님',
    tags: ['신과람', '토론', '생명과학'],
    summary: '토론배틀 방식의 생명과학 토의·토론 수업 연수',
    shared: [
      '■ 토론배틀 진행',
      '• 조사할 시간 주기',
      '• 2분씩 설득 (주제에 따라 더 줄 수도 있음)',
      '',
      '📎 「2026.05.12. 토의토론으로 배우는 생명과학」 PDF, 현장 사진 2장 (노션 원본)',
    ].join('\n'),
  }),
  plc({
    pageId: '366fca9e-27b6-8068-87d3-f081b3db6082',
    title: '탄소의 양자점',
    date: '2026-05-19',
    group: SINGWARAM,
    participants: '어진영 선생님 (양재고)',
    tags: ['신과람', '양자점', '화학', '실험'],
    summary: '탄소 양자점 만들기 실험 연수',
    shared: '📎 「2026.05.19. 1교시 탄소 양자점 만들기」 활동지 (hwp, 노션 원본)',
  }),
  plc({
    pageId: '374fca9e-27b6-80da-a2b1-e9abf660292a',
    title: '라즈베리 파이 피코 (직무연수 1회)',
    date: '2026-06-02',
    group: SINGWARAM,
    participants: '박명순 선생님, 안종제 선생님',
    tags: ['신과람', '직무연수', '라즈베리파이 피코', '피지컬컴퓨팅'],
    summary: '신과람 직무연수 1회 — 라즈베리 파이 피코 활용 실험',
    shared: '📎 연수 현장 사진 5장, 녹음 기록 (노션 원본)',
  }),
  plc({
    pageId: '38cfca9e-27b6-80dd-b17b-fedde46b5ab5',
    title: '비누막을 이용한 페르마의 점, 보드게임 (직무연수 2회)',
    date: '2026-06-09',
    group: SINGWARAM,
    participants: '노기종 선생님, 최원준 선생님',
    tags: ['신과람', '직무연수', '비누막', '보드게임'],
    summary: '신과람 직무연수 2회 — 비누막을 이용한 페르마의 점, 과학 보드게임',
    shared: '',
    notionLink: false,
  }),
  plc({
    pageId: '38cfca9e-27b6-8025-b33c-d41fcd4aaadc',
    title: '지시약으로 스파이 찾기, 천문학자의 영화 (직무연수 3회)',
    date: '2026-06-16',
    group: SINGWARAM,
    participants: '반포고 김은혜 선생님, 김기현 감독님',
    tags: ['신과람', '직무연수', '지시약', '천문'],
    summary: '신과람 직무연수 3회 — 지시약으로 스파이 찾기, 천문학자의 영화',
    shared: '',
    notionLink: false,
  }),
  plc({
    pageId: '38cfca9e-27b6-8068-a952-f7cc38a3cca3',
    title: '돌담 읽고 플라스틱 탐구하기, AI가 도와주는 과학 수업 (직무연수 4회)',
    date: '2026-06-22',
    group: SINGWARAM,
    participants: '자양고 강수연 선생님, 손미현 교수님',
    tags: ['신과람', '직무연수', '플라스틱', '독서', 'AI'],
    summary: '신과람 직무연수 4회 — 「돌담」 읽고 플라스틱 탐구하기, AI가 도와주는 과학 수업',
    shared: '',
    notionLink: false,
  }),
  plc({
    pageId: '36cfca9e-27b6-80ea-8e70-cf1df55ae916',
    title: '지진계, 빛의 속도 측정기, 보일 법칙',
    date: '2026-05-26',
    group: PICO_GROUP,
    participants: '안종제 선생님',
    tags: ['피코유랑단', '라즈베리파이 피코', '센서', '실험'],
    summary: 'Pico로 만드는 지진계·빛의 속도 측정기·보일 법칙 실험 — 반응 속도 측정 실험 자료 개발로 연결',
    shared: [
      '• Pico 기반 지진계, 빛의 속도 측정기, 보일 법칙 실험 장치 실습',
      '• 후속 과제: Pico를 이용한 반응 속도 측정 실험(황 생성) 수업자료 개발 → 「교육자료 개발」 기록 참고',
      '📎 실습 사진 (노션 원본)',
    ].join('\n'),
    links: [link('안종제 선생님 블로그', 'https://blog.naver.com/phy2sci')],
  }),
];

// ─────────────────────────────────────────────────────────────────────────────
// 직무·자율 연수
// ─────────────────────────────────────────────────────────────────────────────
const training = (
  b: Omit<Base, 'categoryId' | 'payload'> & {
    division: '직무연수' | '자율연수';
    institution: string;
    learnings: string;
    ideas?: string;
  }
): EduRecord =>
  rec({
    ...b,
    categoryId: 'training',
    payload: {
      trainingDivision: b.division,
      institution: b.institution,
      hours: 0,
      trainingType: '집합',
      keyLearnings: b.learnings,
      classroomIdeas: b.ideas || '',
    },
  });

const LEADER = 'AI 과학교육 선도교사 직무연수';
const CONFESTA = '러닝 콘페스타';
const LEVELUP = 'AI 디지털 기반 바로 쓰는 수업평가 레벨업';

const TRAINING_RECORDS: EduRecord[] = [
  // AI 과학교육 선도교사 직무연수
  training({
    pageId: '38cfca9e-27b6-80ee-b298-c0deacbda775',
    title: '인공지능 시대를 살아가는 교사를 위한 과학 탐구 가이드',
    date: '2026-06-25',
    division: '직무연수',
    institution: `${LEADER} · 단국대학교 과학교육과 조한국 교수님`,
    tags: [LEADER, 'AI', '과학탐구'],
    summary: `${LEADER} — 인공지능 시대 교사를 위한 과학 탐구 가이드`,
    learnings: '',
    notionLink: false,
  }),
  training({
    pageId: '35efca9e-27b6-80a6-a9b9-cc3307a4342e',
    title: '버니어 실험',
    date: '2026-06-26',
    division: '직무연수',
    institution: `${LEADER} · 인창고등학교 노동규 선생님`,
    tags: [LEADER, '버니어', 'MBL', '센서'],
    summary: `${LEADER} — 버니어 센서를 활용한 발열반응·중화반응 실험`,
    learnings: [
      '• 센서 사용 전 주의사항을 선생님들·학생들에게 먼저 연수',
      '1. 발열반응 실험 — 바로쿡 용기(개당 약 3만 원), 발열팩 활용',
      '2. 중화 반응 실험',
      '• 대안: Javalab MBL (마이크로비트 무선 MBL 시스템)',
    ].join('\n'),
    links: [link('Javalab MBL (마이크로비트 무선 MBL) + 부품 목록', 'https://javalab.org/ko/mbl/')],
    notionLink: false,
  }),
  training({
    pageId: '38cfca9e-27b6-80d4-8492-d89d8e015679',
    title: '삼투압 측정 실험 (감자)',
    date: '2026-06-27',
    division: '직무연수',
    institution: `${LEADER} · 한성과학고등학교 임현구 선생님`,
    tags: [LEADER, '삼투압', '생명과학', '실험'],
    summary: `${LEADER} — 감자를 이용한 삼투압 측정 실험`,
    learnings: '',
    notionLink: false,
  }),
  training({
    pageId: '38cfca9e-27b6-8053-a35f-c582b28e8c3d',
    title: '알파폴드 실습',
    date: '2026-06-27',
    division: '직무연수',
    institution: `${LEADER} · 현대고등학교 최호진/박수지 선생님`,
    tags: [LEADER, '알파폴드', 'AI', '단백질구조'],
    summary: `${LEADER} — 알파폴드(AlphaFold) 단백질 구조 예측 실습`,
    learnings: '',
    links: [link('연수 패들렛', 'https://padlet.com/biology8/2026-ai-w4mtevyfdzh7su4z')],
    notionLink: false,
  }),

  // 러닝 콘페스타
  training({
    pageId: '3a7fca9e-27b6-80b8-95b8-de52fb4c0fa9',
    title: '제미나이, 바이브코딩으로 수업 디자인하기',
    date: '2026-07-24',
    division: '자율연수',
    institution: `${CONFESTA} · 휘문중학교 선생님`,
    tags: [CONFESTA, '제미나이', '바이브코딩', '웹앱'],
    summary: `${CONFESTA} — 제미나이·바이브코딩으로 학교 업무용/수업용 웹앱 만들기`,
    learnings: [
      '• 제미나이: 1명이 구매하면 5명까지 사용 가능',
      '• 바이브코딩 예시: 행사 출석, 분실물 관리, 모둠편성기',
    ].join('\n'),
    ideas:
      '2학기 수행평가: 바이브코딩으로 만드는 화학 탐구 프로젝트 — 주제 택1 후 웹앱 개발 (2인 1조?)',
    links: [link('실습 자료 (구글 사이트)', 'https://sites.google.com/view/vibecodingclass/홈/실습-자료')],
    notionLink: false,
  }),
  training({
    pageId: '3a7fca9e-27b6-80f6-9f58-f0b1a3590ffa',
    title: 'AI에듀테크를 활용한 참교육',
    date: '2026-07-24',
    division: '자율연수',
    institution: `${CONFESTA} · 잠신중학교 박은영 선생님`,
    tags: [CONFESTA, '에듀테크', '데스모스', '북크리에이터'],
    summary: `${CONFESTA} — 데스모스·북크리에이터 등 AI 에듀테크 활용 수업`,
    learnings: '• 데스모스: 학생들의 답을 바로 보여줌\n• 북크리에이터',
    notionLink: false,
  }),
  training({
    pageId: '3a7fca9e-27b6-803b-b1ea-ecfcbbeef130',
    title: '환경 감옥에 갇히고 토론과 논술로 탈출하라',
    date: '2026-07-24',
    division: '자율연수',
    institution: `${CONFESTA} · 대신중학교 박환석 선생님`,
    tags: [CONFESTA, '환경', '토론', '논술', '방탈출'],
    summary: `${CONFESTA} — 환경 주제 방탈출형 토론·논술 수업`,
    learnings: '',
    links: [link('수업 사이트', 'https://pmy0510.cafe24.com/')],
    notionLink: false,
  }),
  training({
    pageId: '3a8fca9e-27b6-80d0-8b0a-e5800c4c17e8',
    title: '게이미피케이션 야호',
    date: '2026-07-25',
    division: '자율연수',
    institution: CONFESTA,
    tags: [CONFESTA, '게이미피케이션', 'Google AI Studio'],
    summary: `${CONFESTA} — Google AI Studio를 활용한 게이미피케이션 수업`,
    learnings: '• Google AI Studio 활용하기',
    links: [link('강의 자료 (노션)', 'https://app.notion.com/p/V-394a7e5d808e8056bc88d55405031b2e')],
    notionLink: false,
  }),
  training({
    pageId: '3a8fca9e-27b6-803f-8a85-d7c21b49ca13',
    title: '성취평가제',
    date: '2026-07-25',
    division: '자율연수',
    institution: CONFESTA,
    tags: [CONFESTA, '성취평가제', '모둠구성', '구글클래스룸'],
    summary: `${CONFESTA} — 성취평가제와 AI 활용 수업 운영`,
    learnings: [
      '• 모둠 짤 때 MBTI, 남녀 성비, 성적을 고려해서 구성 (AI에게 부탁하기)',
      '• 1차시: 성취기준 읽고 변인 안내, 알기·하기로 지식이해·과정기능 정리 (구글 클래스룸 사용)',
      '• Lovable (크레딧이 있어야 함)',
    ].join('\n'),
    links: [
      link(
        '강의 슬라이드',
        'https://docs.google.com/presentation/d/1eSarF0TMJuufA-EIWk0qz2DhHuXexeqU2jwSqfHQET8/edit'
      ),
    ],
    notionLink: false,
  }),
  training({
    pageId: '3a8fca9e-27b6-80ba-a7bf-d55a4ca70885',
    title: 'AI로 서논술형 평가하기',
    date: '2026-07-25',
    division: '자율연수',
    institution: CONFESTA,
    tags: [CONFESTA, 'AI', '서논술형평가'],
    summary: `${CONFESTA} — AI를 활용한 서·논술형 평가`,
    learnings: '',
    links: [link('연수 패들렛', 'https://padlet.com/dbswl0806_1/padlet-rsa9t7mzowtn4ayc')],
    notionLink: false,
  }),
  training({
    pageId: '3a8fca9e-27b6-8036-bb49-f106d67ead47',
    title: 'Gimkit 활용 수업',
    date: '2026-07-25',
    division: '자율연수',
    institution: CONFESTA,
    tags: [CONFESTA, 'Gimkit', '게임기반학습'],
    summary: `${CONFESTA} — Gimkit 게임 기반 퀴즈 (노션에 제목 없이 링크만 기록됨)`,
    learnings: '',
    links: [link('Gimkit 참여', 'https://www.gimkit.com/join')],
    notionLink: false,
  }),

  // AI 디지털 기반 바로 쓰는 수업평가 레벨업
  training({
    pageId: '3d1fca9e-27b6-80a1-be56-eaa1216e2ffb',
    title: '2022 개정교육과정의 이해',
    date: '2026-09-04',
    division: '직무연수',
    institution: `${LEVELUP} · 가락고등학교 박지선 선생님`,
    tags: [LEVELUP, '2022 개정교육과정'],
    summary: `${LEVELUP} — 2022 개정 교육과정의 이해`,
    learnings: '',
    links: [
      link(
        '강의 자료 (노션)',
        'https://warp-potential-fd7.notion.site/20260904-3d1a4eaa7511806f943dfde2d6bd3384'
      ),
    ],
    notionLink: false,
  }),
  training({
    pageId: '3d2fca9e-27b6-80b1-8486-e2106821235e',
    title: '탐구 질문 중심 수업평가 설계',
    date: '2026-09-05',
    division: '직무연수',
    institution: `${LEVELUP} · 송림고등학교 김형수 선생님`,
    tags: [LEVELUP, '탐구질문', '수업평가', 'Snorkl'],
    summary: `${LEVELUP} — 탐구 질문 중심 수업평가 설계`,
    learnings: '• 스노클(Snorkl), 윈도우토이즈',
    ideas: '공개수업 참관록 작성할 때 참고하면 좋을 듯',
    links: [
      link('강의 자료', 'https://joo.is/0905AI'),
      link('Snorkl', 'https://snorkl.app/'),
    ],
    notionLink: false,
  }),
  training({
    pageId: '3d2fca9e-27b6-8053-88b2-ebf60d86b2ce',
    title: 'AI 도구 활용 수업',
    date: '2026-09-05',
    division: '직무연수',
    institution: `${LEVELUP} · 서울온라인고등학교 강현욱 선생님`,
    tags: [LEVELUP, 'AI', '빅데이터', 'SEN GPT'],
    summary: `${LEVELUP} — AI 도구 활용 수업 사례`,
    learnings: [
      '1. 인공지능에게 과학실험 관련 MBTI를 조사하게 해서 조 짜기',
      '2. 빅데이터 수업: 전교생 대상 설문조사로 관계 도출하기',
      '3. SEN GPT에서 토큰을 많이 안 잡아먹고 괜찮은 것들 (캡처 이미지는 노션 원본)',
    ].join('\n'),
    links: [link('강의 자료 (노션)', 'https://senedu.notion.site/')],
  }),
];

// ─────────────────────────────────────────────────────────────────────────────
// 교육자료 개발 (실험 중심)
// ─────────────────────────────────────────────────────────────────────────────
const LAB_RECORDS: EduRecord[] = [
  rec({
    pageId: '36cfca9e-27b6-80ea-8e70-cf1df55ae916-lab',
    categoryId: 'lab',
    title: 'Pico를 이용한 반응 속도 측정 실험 (황 생성)',
    date: '2026-06-01',
    tags: ['피코유랑단', '라즈베리파이 피코', '반응속도', '티오황산나트륨'],
    summary:
      '티오황산나트륨 + 염산 반응에서 생기는 황 앙금으로 빛 투과량이 줄어드는 시간을 Pico 수광 센서로 측정',
    links: [
      link('안종제 선생님 블로그 글', 'https://blog.naver.com/phy2sci/224292390859'),
      link('노션 원본 (CSV 데이터·그래프)', notionUrl('36cfca9e-27b6-80ea-8e70-cf1df55ae916')),
    ],
    notionLink: false,
    payload: {
      gradeSubject: '화학 반응의 세계',
      unitName: '반응 속도',
      stage: '예비실험',
      hypothesis:
        'Na₂S₂O₃ + 2HCl → 2NaCl + SO₂ + S↓ + H₂O\n반응이 진행될수록 황 앙금이 생겨 용액이 탁해지고 빛의 투과량이 줄어든다.',
      procedure: [
        '1. 레이저(광원)와 수광 센서 사이에 반응 용기를 놓는다 (광로 7cm).',
        '2. 티오황산나트륨 용액에 염산을 넣고 Pico로 수광 센서 값을 기록한다.',
        '3. 처음: 빛이 잘 통과 → 반응 진행: 빛이 덜 통과 → 일정 시점: 수광 센서 값이 기준 이하로 떨어짐',
        '4. I(t)가 일정 비율 이하로 감소하는 데 걸리는 시간을 농도별로 비교해 반응 속도를 정량적으로 다룬다.',
        '※ 측정하는 것은 빛의 속도가 아니라 빛의 세기(투과량) 변화임.',
      ].join('\n'),
      trialLogs: [
        {
          id: 'trial_pico_1',
          label: '1차 예비실험 (채은 실험)',
          date: '2026-06-01',
          content:
            '빈 통(7cm), 0.05M 티오황산나트륨(7cm), 0.10M 티오황산나트륨(7cm) 조건으로 측정 → CSV 3개와 그래프 저장 (노션 원본)',
        },
      ],
      observationsData: '',
      improvementTips:
        '참고 논문: 「고등학교 과학 교과서에 제시된 화학반응속도 측정에 대한 실험 분석 및 Small-Scale Chemistry에 기초한 실험 개선」 (노지현)',
      safetyNotes: [
        '1. 센서가 완전히 잠기게 하기',
        '2. 충전 케이블이 단순 충전용이면 안 됨! 데이터 전송 기능이 있어야 함',
        '3. 공장 초기화 버튼을 눌렀어도 뽑았다가 다시 꽂으면 사용 가능 (초기화는 처음에만, 프로그램 변경 시에는 그냥 꽂기만 하면 됨)',
      ].join('\n'),
      materialsChecklist: [
        { id: 'm_pico_1', text: '라즈베리 파이 피코 + 데이터 전송용 케이블', checked: false },
        { id: 'm_pico_2', text: '레이저 광원 · 수광 센서', checked: false },
        { id: 'm_pico_3', text: '티오황산나트륨 (0.05M, 0.10M)', checked: false },
        { id: 'm_pico_4', text: '염산', checked: false },
        { id: 'm_pico_5', text: '반응 용기 (광로 7cm)', checked: false },
      ],
    },
  }),
];

// ─────────────────────────────────────────────────────────────────────────────
// 수업 웹앱 · 교실 관리 (채은's 웹앱)
// ─────────────────────────────────────────────────────────────────────────────
const webapp = (
  b: Omit<Base, 'categoryId' | 'payload'> & { role: string; points: string }
): EduRecord =>
  rec({
    ...b,
    categoryId: WEBAPP_CATEGORY.id,
    notionLink: false,
    payload: {
      organizationOrRole: b.role,
      status: '완성/수업적용',
      keyPoints: b.points,
      outcomes: '',
    },
  });

const WEBAPP_RECORDS: EduRecord[] = [
  webapp({
    pageId: '38cfca9e-27b6-804a-a7f1-f77ba9dc5964',
    title: '화학 평형과 반응지수 게임',
    date: '2026-06-27',
    role: '수업 · 화학',
    tags: ['웹앱', '수업', '화학평형', '게임'],
    summary: '평형상수(K)·반응지수(Q) 게임 웹앱과 학생 기록 스프레드시트',
    points: '• 평형상수(K)·반응지수(Q) 게임 웹앱\n• 학생 기록은 구글 스프레드시트로 자동 수집',
    links: [
      link(
        '평형상수(K)·반응지수(Q) 게임',
        'https://script.google.com/macros/s/AKfycbxbJzmkyj_Clg2pErDkZJ0bsCGla9vIf6BVhWOsi45ZYQiyFhOZR_oQ504SL3XZFeam/exec'
      ),
      link(
        '평형상수 반응지수 게임 학생 기록',
        'https://docs.google.com/spreadsheets/d/1mKBnW39DXT7MDMifGRHIlIWAYdyU8MB9vztQv3-6QDc/edit?gid=981917061#gid=981917061'
      ),
    ],
  }),
  webapp({
    pageId: '38cfca9e-27b6-805c-be11-f6e8575471e5',
    title: '독서수업 — 화학 독서 기록 시스템',
    date: '2026-06-27',
    role: '수업 · 독서',
    tags: ['웹앱', '수업', '독서'],
    summary: '학생 화학 독서 기록 웹앱과 기록 스프레드시트',
    points: '• 화학 독서 기록 시스템 웹앱\n• 독서 기록 스프레드시트',
    links: [
      link(
        '화학 독서 기록 시스템',
        'https://script.google.com/macros/s/AKfycbw-50xn5eVM8vnUogwKMpjUzCNTCc3ee2xAfWE_d42t_eg7MjqmGgjtpNkYYy3xHOnB/exec'
      ),
      link(
        '독서 기록 스프레드시트',
        'https://docs.google.com/spreadsheets/d/16X97LcZBIDgAkpQSMM9N4IEcloX74Wj-1_D9sK1mgM4/edit?gid=0#gid=0'
      ),
    ],
  }),
  webapp({
    pageId: '38cfca9e-27b6-80fe-9b1f-dfdf575339c1',
    title: '메이커스페이스실 관리',
    date: '2026-06-27',
    role: '교실 관리 · 메이커스페이스실',
    tags: ['웹앱', '교실관리', '메이커스페이스'],
    summary: '메이커스페이스실 출입대장 웹앱과 관리 스프레드시트',
    points: '• 🧾 출입대장 웹앱 (학생 입력)\n• 👩‍🏫 출입대장 관리 스프레드시트 (교사용)',
    links: [
      link(
        '출입대장',
        'https://script.google.com/macros/s/AKfycbz2PHWHK2k-TgTqwOsKORff3BlHKBEaH52_kN2fhE_CpLqvg0VIAa6jIicAQFQigtec0Q/exec'
      ),
      link(
        '출입대장 관리 스프레드시트',
        'https://docs.google.com/spreadsheets/d/1jCfzf3EmU2vmLkEgvaxKrFoKBQ2YU1H5SZ-tVmIRPho/edit?gid=0#gid=0'
      ),
    ],
  }),
  webapp({
    pageId: '38cfca9e-27b6-80c8-851e-e27fd7edc8c0',
    title: '과학실험도우미 출석부',
    date: '2026-06-27',
    role: '교실 관리 · 과학실험도우미',
    tags: ['웹앱', '교실관리', '출석부'],
    summary: '과학실험도우미 출석부 (노션에 링크 미등록 — 추가 필요)',
    points: '',
  }),
];

export const NOTION_2026_RECORDS: EduRecord[] = [
  ...PLC_RECORDS,
  ...TRAINING_RECORDS,
  ...LAB_RECORDS,
  ...WEBAPP_RECORDS,
];
