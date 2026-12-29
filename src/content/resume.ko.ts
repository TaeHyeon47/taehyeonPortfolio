// ★ 이력서 콘텐츠의 단일 소스입니다.
// 이 파일만 고치면 게임(마커·카드·말풍선), 텍스트 이력서, 메타 태그가 함께 바뀝니다.
// 맵의 Interact 오브젝트는 `interactions`의 키(contentId)를 참조합니다 (npm run validate:maps 로 검사).
// 내용은 jotaehyeon.com(2026-12 기준)의 포트폴리오에서 옮겼습니다. 자세한 케이스 스터디는 그쪽 상세 페이지로 링크합니다.
import type {
  Company,
  Education,
  EmailJsConfig,
  Entry,
  Interaction,
  Place,
  PlaceId,
  Profile,
  SkillGroup,
  Strength,
  Villager,
} from './types.ts';

// 페이지형 포트폴리오(Next.js)가 jotaehyeon.com 의 홈이고, 이력서(/resume)와 프로젝트 상세(/projects/…)도 그쪽 페이지입니다. 이 게임은 /game 에 있습니다.
/** 페이지형 포트폴리오 홈 */
export const pageHome = '/';
const detail = (slug: string) => ({ label: '자세히 보기', url: `/projects/${slug}` });

export const profile: Profile = {
  name: '조태현',
  nameEn: 'TAEHYEON JO',
  role: '프론트엔드 개발자',
  headline: '상태 관리는 있어야 할 자리에, 렌더링은 필요한 만큼만.',
  intro: '4년 차 프론트엔드 개발자 조태현입니다.',
  careerSummary: [
    { label: '총 경력', value: '6년' },
    { label: '프론트엔드', value: '3년 7개월' },
    { label: '기획', value: '2년 5개월' },
  ],
  about: ['기획자에서 개발자로, 5개 회사에서 경험을 쌓았습니다.', '경영학을 전공하고, 개발은 실무에서 익혔습니다.'],
  email: 'hillskuti@naver.com',
  links: [
    { label: 'GitHub', url: 'https://github.com/TaeHyeon47' },
    { label: '기술 블로그', url: 'https://codesmoothie.tistory.com/' },
    { label: '웹 이력서', url: '/resume' },
  ],
};

export const strengthsLead = '구조는 확장되게, 성능은 측정해서, 협업은 직군을 넘어.';

export const strengths: Strength[] = [
  {
    title: '성능 개선',
    points: [
      '초기 번들 420KB → 179KB (57% 감소) → 모바일 결제 전환율 1.32% → 1.43% (0.11%p 증가)',
      'QScore heatmap의 품질 점수 42단계를 Illumina 표준 7개 구간으로 통합 → 렌더링 1.2초 → 0.04초 (97% 단축)',
      '셀 1,400개 인라인 스타일을 공통 CSS로 통합 → HTML 응답 시간 37% 단축',
    ],
  },
  {
    title: '사용성 개선',
    points: [
      'ADMIN 메뉴 관리에 트리 구조 + GNB 미리보기 UI 제안 → 사용법 파악 시간 30분 → 3분 (90% 단축)',
      '사용자 90%가 쓰는 핵심 기능 3개에 집중 → 사이드 프로젝트 체류시간 29초 → 2분 56초 (약 6배 증가)',
    ],
  },
  {
    title: 'SEO 최적화',
    points: [
      '사이드 프로젝트 월 방문 14만 회 달성 (Similarweb 기준)',
      'FCP 1초 이내 달성 (Lighthouse 기준)',
      '사이트 이름 구글 검색 1위 노출',
    ],
  },
  {
    title: '프론트엔드 구조 설계',
    points: ['Module Federation 기반 마이크로 프론트엔드 설계', 'Redux Toolkit·Persist 기반 공통 Store 설계'],
  },
  {
    title: 'AI 파이프라인',
    points: ['시세·재무·지표·뉴스를 근거로 주입하는 RAG 설계 → 환각 없는 AI 종목 분석'],
  },
  {
    title: '시너지 극대화를 위한 촉매제 역할',
    points: [
      '기술적 제약과 비즈니스 관점을 근거로 설명하며 작업 범위와 책임 경계를 조율해 왔습니다.',
      '복잡한 기술 구조를 비개발 직군의 눈높이에 맞춰 설명해, 회의와 재논의를 줄이고 커뮤니케이션 비용을 낮춰왔습니다.',
    ],
  },
];

/** 개발 경력 (회사별) */
export const devCareers: Company[] = [
  {
    name: '에스티컴',
    role: '프론트엔드',
    period: '2026.11 — 재직 중',
    entries: [
      {
        id: 'career.coupon',
        org: '에스티컴 · 스케쳐스 공식몰',
        title: '쿠폰 남은 기간 표시 오류 개선',
        summary: '월 65만 명 이상 방문하는 스케쳐스 공식몰 운영',
        details: [
          '문제: 쿠폰 다운로드 후 유효기간이 아닌 공통 유효기간으로 계산 → 남은 기간 오표시. 3일만 쓸 수 있는 쿠폰이 "20일 남음"으로, 내일까지 쓸 수 있는 쿠폰이 "당일소멸"로 표시',
          '분석: 남은 기간 로직이 공통 함수 없이 6곳에 산재 → 날짜 계산 기준 표준화 필요성 인지',
          '실행: 공통 함수로 통합 + Dead Code 제거 → 날짜 계산 로직 표준화',
          '결과: 날짜 경계 14개 케이스 오차 0건, 남은 기간 오표시 해소. 산재 로직 6곳 → 1곳 통합, 유지보수성 향상',
        ],
        tech: ['Thymeleaf', 'JavaScript', 'jQuery', 'Moment.js'],
      },
      {
        id: 'career.adminimage',
        org: '에스티컴 · 스케쳐스 공식몰',
        title: '이미지 요청 최적화로 ADMIN 서버 CPU 사용률 안정화',
        summary: '월 65만 명 이상 방문하는 스케쳐스 공식몰 운영',
        details: [
          '문제: 관리자 사이트에서 이미지 요청이 폭증하며 서버 CPU 사용률 급증',
          '분석: CloudFront 캐시 확인 → 처음 요청되는 이미지가 몰린 게 원인. 썸네일에 마우스 호버 시 이미지(약 1MB)를 즉시 요청해 휠로 내리면 첫 요청이 연속 발생',
          '실행: 이미지 요청을 호버가 아닌 클릭으로 변경 + WebP로 용량 최적화, loading="lazy" 적용 → 첫 진입 썸네일 요청 100건 → 약 7건',
          '결과: 이미지 요청 CPU 급증 해소 (재발 0건)',
        ],
        tech: ['React', 'JavaScript', 'Material UI', 'Material React Table', 'React Query'],
      },
      {
        id: 'career.adminmenu',
        org: '에스티컴 · 스케쳐스 공식몰',
        title: '메뉴 관리 UI 개선으로 ADMIN 사용법 파악 시간 90% 단축',
        period: '2026.11 — 진행 중',
        summary: '사용법이 복잡했던 GNB 메뉴 관리를 뎁스가 보이는 트리 구조로 개선',
        details: [
          '문제: ADMIN의 GNB 메뉴 관리는 사용법이 복잡해 파악에만 30분 소요',
          '분석: 가이드 문서를 작성하며 분석 → 계층형 GNB와 달리 ADMIN은 뎁스 구분 불가',
          '실행: 뎁스가 보이는 트리 구조 + GNB 미리보기 UI 제안',
          '결과: 메뉴 관리 사용법 파악 시간 30분 → 3분, 90% 단축 → CTO·스케쳐스 현업 승인',
        ],
        tech: ['Thymeleaf', 'JavaScript', 'jQuery', 'SCSS'],
      },
    ],
  },
  {
    name: '빌트온',
    role: '프론트엔드/백엔드',
    period: '2024.03 — 2025.12',
    entries: [
      {
        id: 'career.checkout',
        org: '빌트온 · 트렌드뷰',
        title: '초기 번들 57% 감소로 결제 전환율 0.11%p 증가',
        period: '2024.03 — 2025.06',
        summary: '다나와·에누리 데이터 기반 셀러용 트렌드 분석 서비스',
        details: [
          '문제: PostHog 분석 → 모바일 결제 페이지 중간 이탈률 높음',
          '분석: 저속 네트워크에서 초기 JS 번들이 커 빈 화면이 길어짐 → 번들 축소 목표',
          '실행: Pages Router → App Router 점진적 전환 + 정적 UI를 Server Component로 분리, Dynamic import로 초기 청크 분리 + Streaming SSR · Skeleton UI 적용',
          '결과: 초기 번들 420KB → 179KB (57% 감소), 모바일 결제 전환율 1.32% → 1.43% (0.11%p 증가)',
        ],
        tech: ['Next.js', 'React', 'TypeScript', 'Material UI', 'Redux Toolkit', 'Axios', 'PostHog'],
        links: [detail('trendview')],
      },
      {
        id: 'career.dashboard',
        org: '빌트온 · 트렌드뷰',
        title: '이커머스 데이터 분석 대시보드 구축',
        period: '2024.03 — 2024.12',
        summary: '브랜드 MD가 자사·경쟁 상품의 데이터와 리뷰를 비교하는 분석 대시보드',
        role: '프론트엔드 개발 및 퍼블리싱 (1인)',
        details: [
          '대시보드를 1시간 켜뒀을 때 메모리 사용량 70% 감소 (400MB → 120MB) — 화면 밖 스크롤 타이머를 IntersectionObserver로 멈추고 언마운트 시 정리',
          '대시보드 첫 화면 LCP 48% 단축 (3.1초 → 1.6초) — 첫 화면에 필요 없는 ECharts와 D3.js를 dynamic import로 분리해 초기 JS 청크에서 제외',
          '비교 상품을 바꿀 때 리뷰 추이 차트 렌더링 시간 73% 단축 (300ms → 80ms) — 월별 긍정·부정 리뷰 집계 로직을 selector로 메모이제이션',
        ],
        tech: ['Next.js', 'TypeScript', 'React', 'MUI', 'Redux Toolkit', 'ECharts', 'D3.js', 'Axios'],
        links: [detail('trendview')],
        image: { src: 'assets/projects/dashboard.webp', alt: '이커머스 데이터 분석 대시보드 화면' },
      },
      {
        id: 'career.salesinsight',
        org: '빌트온 · 플레이오토 B2B API',
        title: '리뷰 1만 건을 9분 27초에 분석하는 AI 비동기 파이프라인 설계',
        period: '2024.10 — 2025.12',
        summary: '세일즈인사이트 — 판매 관리 솔루션 플레이오토의 리뷰 요약 기능을 지원하는 B2B API',
        role: '백엔드 개발 및 DB 설계 (1인)',
        details: [
          '리뷰 1만 건 AI 태깅 9분 27초 — Kafka 비동기 파이프라인으로 긍·부정 저장의 6단계 배치 흐름 설계',
          '1만 건 부하 테스트 API 실패 0건 — 수집 상태와 재시도 건수를 기록해 실패 원인을 분리하고 3단계 재시도',
          '8개 쇼핑몰(쿠팡·스마트스토어·11번가·지마켓·옥션·롯데온·SSG·GS샵)의 상품 URL 정규화 규칙 설계',
          '상품 n개를 n번 호출하지 않도록 다건 조회·삭제 API 설계 — 일부 실패를 구분해 응답하고 목록 조회에 페이지 상한',
        ],
        tech: ['Node.js', 'TypeScript', 'MariaDB', 'Kafka', 'Swagger', 'REST API'],
        links: [detail('sales-insight')],
        image: { src: 'assets/projects/salesinsight.webp', alt: '세일즈인사이트 API 시스템 연계 흐름' },
      },
      {
        id: 'career.crawling',
        org: '빌트온',
        title: '쇼핑몰 데이터 크롤링',
        period: '2024.03 — 2025.12',
        summary: '네이버, 쿠팡 등 쇼핑몰의 상품 및 리뷰 데이터 수집',
        role: '2개 쇼핑몰 크롤링 및 Slack 알림 구축',
        details: [
          '봇 차단 회피 기술 연구로 안정적인 수집 지원 — 브라우저 지문 위조로 6개월 이상 크롤링 차단 없이 수집',
          '매일 오전 8시 발송되는 수집 결과 Slack 알림 구축 — 지마켓·옥션 전날 수집 결과를 성공·실패 건수로 집계',
        ],
        tech: ['Node.js', 'Playwright', 'Cheerio'],
      },
    ],
  },
  {
    name: '엔젠바이오',
    role: '프론트엔드',
    period: '2022.08 — 2024.02',
    entries: [
      {
        id: 'career.nglis',
        org: '엔젠바이오',
        title: '서울아산병원 차세대 유전체 시스템 N-GLIS 프론트엔드 개발',
        period: '2023.03 — 2024.01',
        summary: '유전체 결과를 관리하고 시각화하는 의료 시스템',
        role: '프론트엔드 개발',
        details: [
          '세계 1위 유전체 장비 기업 Illumina 분석 차트 5종 구현 — Illumina Sequencing Chart와 동일한 차트를 D3.js로 개발',
          'QScore heatmap 렌더링 시간 97% 단축 (1.2초 → 0.04초) — Q30 기준을 살려 Q-score 42단계를 7구간으로 묶어 SVG 노드 22만 개 → 2,226개',
          '새로고침해도 작업 맥락이 남는 상태 설계 — API 응답은 React Query, UI 상태는 Redux로 분리',
          '검사 결과 판독 흐름 e2e 테스트 30개 작성 — Cypress로 샘플 조회부터 판독 저장까지 주요 시나리오 자동화',
        ],
        tech: [
          'Next.js',
          'React',
          'TypeScript',
          'Material UI',
          'MUI DataGrid',
          'Redux Toolkit',
          'Redux Persist',
          'React Query',
          'D3.js',
          'Cypress',
          'MSW',
        ],
        links: [detail('nglis')],
        image: { src: 'assets/projects/nglis.webp', alt: 'N-GLIS 유전체 분석 화면' },
      },
      {
        id: 'career.hla',
        org: '엔젠바이오',
        title: '조직적합성(HLA) 변이 분석 시스템 프론트엔드 개발',
        period: '2022.08 — 2023.02',
        summary: '회사 최초 프론트엔드 개발자로 기술 선정부터 UI 기획·전체 화면 개발까지',
        role: '기획 및 프론트엔드 개발',
        details: [
          'Module Federation 기반 마이크로 프론트엔드 구조 설계 — 하위 앱과 컨테이너의 연결 지점을 mount(el) 함수 하나로 제한',
          '하위 앱 독립 실행과 공통 의존성 단일 로드 — 공통 패키지는 shared로 공유, 하위 앱은 단독 실행 가능',
          '회사 최초 프론트엔드 개발 환경을 처음부터 구축 — ESLint·Prettier 규칙과 버튼·테이블·모달 등 공통 컴포넌트 20여 개',
          '백엔드 API가 나오기 전에도 화면을 먼저 개발하는 MSW Mock 환경 구성 — 완성 뒤 바로 연동',
        ],
        tech: ['Next.js', 'React', 'TypeScript', 'Module Federation', 'Redux Toolkit', 'Material UI', 'Cypress', 'MSW'],
        links: [detail('hla-platform')],
        image: { src: 'assets/projects/hla.webp', alt: 'HLA 변이 분석 시스템 화면' },
      },
    ],
  },
];

/** 사이드·개인 프로젝트 */
export const sideProjects: Entry[] = [
  {
    id: 'projects.excelstock',
    org: '사이드 프로젝트',
    title: '엑셀주식 (AI 활용)',
    period: '2026.07 — 운영 중',
    summary: '익숙한 엑셀 화면으로 만나는 실시간 주식 정보',
    details: [
      '핵심 기능 3개에 집중해 체류시간 29초 → 2분 56초 (약 6배 증가)',
      'DAU 약 700명 · FCP 1초 이내 · 사이트 이름 구글 검색 1위',
      '셀 1,400개 인라인 스타일을 공통 CSS로 통합 → HTML 응답 시간 37% 단축',
      '시세·재무·지표·뉴스를 근거로 주입하는 RAG 파이프라인으로 환각 없는 종목별 AI 분석',
      '저사양 미니PC 한 대로 하루 1,000만 건 처리 · DB 메모리 사용량 5GB → 1.5GB',
    ],
    tech: ['Next.js', 'React', 'TypeScript', 'Node.js', 'MySQL', 'Docker'],
    links: [{ label: 'Web Site', url: 'https://excelstock.kr/' }, detail('excel-stock')],
    image: { src: 'assets/projects/excelstock.webp', alt: '엑셀주식 화면' },
  },
  {
    id: 'projects.eluvit',
    org: '개인 프로젝트 · 운영 중지',
    title: '엘루빗 (Eluvit)',
    period: '2026.01 — 2026.07',
    summary: '여러 AI 모델을 한 화면에서 동시에 쓰고 비교하는 AI 워크스페이스',
    details: ['이미지 장당 1.4MB → 30~80KB (썸네일 + 바이너리 URL)', '대화 맥락 토큰 최악의 경우 약 60% 절감'],
    tech: ['Next.js', 'React', 'TypeScript', 'Express', 'MySQL', 'SSE'],
    links: [{ label: 'Web Site', url: 'https://eluvit.ai/' }, detail('eluvit')],
    image: { src: 'assets/projects/eluvit.webp', alt: '엘루빗 AI 워크스페이스 화면' },
  },
  {
    id: 'projects.munccode',
    org: '개인 프로젝트',
    title: 'muncCode',
    period: '2023.04 — 2024.01',
    summary: '서버 통신 없이 브라우저 안에서 코드를 번들링·실행하는 플레이그라운드',
    details: ['ESBuild(wasm)로 브라우저 안에서 즉시 번들링', 'npm 패키지를 CDN에서 받아 IndexedDB에 캐싱'],
    tech: ['React', 'TypeScript', 'Redux', 'ESBuild(wasm)', 'Localforage'],
    links: [
      { label: 'GitHub', url: 'https://github.com/TaeHyeon47/muncCode' },
      { label: '블로그', url: 'https://codesmoothie.tistory.com/15' },
      detail('munccode'),
    ],
    image: { src: 'assets/projects/munccode.webp', alt: 'muncCode 화면' },
  },
  {
    id: 'projects.muncshop',
    org: '개인 프로젝트',
    title: 'muncShop',
    period: '2022.01 — 2022.09',
    summary: 'MERN 스택으로 구현한 색조 화장품 쇼핑몰',
    details: ['React·Redux Toolkit 상품·장바구니·주문 상태 관리', 'Express·MongoDB 상품·주문 API와 관리자 흐름'],
    tech: ['React', 'Redux Toolkit', 'Node.js(Express)', 'MongoDB'],
    links: [
      { label: 'GitHub', url: 'https://github.com/TaeHyeon47/muncShop' },
      { label: '라이브 데모', url: 'https://muncshop.onrender.com/' },
      detail('muncshop'),
    ],
    image: { src: 'assets/projects/muncshop.webp', alt: 'muncShop 화면' },
  },
  {
    id: 'projects.pokemon',
    org: '개인 프로젝트',
    title: '포켓몬 같은그림 찾기',
    period: '2022.06',
    summary: '카드를 뒤집어 같은 포켓몬 쌍을 찾는 매칭 게임',
    details: ['뒤집기 → 비교 → 일치 판정의 게임 상태 전이', '입력 잠금으로 빠른 연타 시 오동작 방지'],
    tech: ['React', 'CSS 전환'],
    links: [
      { label: 'GitHub', url: 'https://github.com/TaeHyeon47/pokemon-game' },
      { label: '라이브 데모', url: 'https://rad-snickerdoodle-8efa5c.netlify.app/' },
      detail('pokemon-game'),
    ],
    image: { src: 'assets/projects/pokemon.webp', alt: '포켓몬 같은그림 찾기 화면' },
  },
];

/** 서비스 기획 경력 (회사별) */
export const planningCareers: Company[] = [
  {
    name: '유젠',
    role: '서비스기획',
    period: '2020.02 — 2021.05',
    entries: [
      {
        id: 'planning.solution',
        org: '유젠',
        title: '쇼핑몰 솔루션 구축 기획',
        period: '2021.01 — 2021.05',
        summary: '고객사 공용 쇼핑몰 솔루션 기획',
        role: '정책서·화면설계·프로세스·테스트',
        details: [
          '테스트 시나리오 1,000건 이상 작성으로 구축 검증 기준 수립 — 개발과 QA가 같은 기준으로 검증',
          '이커머스 서비스 정책서(상품·배송) 검토 및 수정',
          "'상품부가속성관리', 'CS보상지급' 등 4개 파트 Front·BackOffice 화면 설계",
          'BPMN 기반 서비스 프로세스 정의로 정책서와 화면설계서의 기준 통일',
        ],
        tech: ['Axure', 'BPMN', '화면설계', '테스트 시나리오'],
      },
      {
        id: 'planning.amore',
        org: '유젠',
        title: '아모레퍼시픽몰 Front·BackOffice 운영 기획',
        period: '2020.06 — 2020.12',
        summary: '리뷰·라이브커머스·업체 공지·상품 부가속성 영역의 Front·BackOffice 운영 기획',
        role: 'BO/API 기획서 작성',
        details: [
          '입점 업체 공지 기능으로 명절 택배 문의 3% 감소 — 아모레몰·에뛰드몰의 업체 공지를 한 기능으로 기획',
          '이탈 고객 쿠폰 이벤트 불만 접수 3건 이하 — 보상 기준을 "구매확정"으로 정의해 취소·반품 건 쿠폰 지급을 사전 차단',
          '피부속성 DB 연동, 한달 사용 리뷰 API — BO/API 기획서 작성, 외부 업체와 리뷰 API 스펙 협의',
          'PIMS 상품 부가속성 연동, Grip-mini 라이브커머스 연동(라이브 영역·연관 상품·시청 쿠폰·구독현황 BO/API)',
        ],
        tech: ['Axure', '화면설계', '정책 기획', 'API 스펙'],
        links: [{ label: '사이트', url: 'https://www.amoremall.com/kr/ko/main' }, detail('amoremall')],
        image: { src: 'assets/projects/amore.webp', alt: '아모레퍼시픽몰 화면' },
      },
      {
        id: 'planning.etude',
        org: '유젠',
        title: '에뛰드하우스몰 운영 기획',
        period: '2020.02 — 2020.05',
        summary: '상품 상세 리뷰탭과 핫딜 코너의 화면(UI) 기획',
        role: '화면 기획·협의·테스트',
        details: [
          '리뷰탭 개선으로 리뷰 페이지 체류시간 3.5% 증가 — 영상리뷰·사진 모아보기와 포토 상세 페이지 신규 기획',
          '핫딜 코너 셀렉샵 상품 노출 FO·BO/API 기획',
          'UI 관련 QA 업무 50건 이상 처리',
        ],
        tech: ['Axure', '화면설계', '테스트'],
        links: [{ label: '사이트', url: 'https://www.etude.com/' }, detail('etudehouse')],
        image: { src: 'assets/projects/etude.webp', alt: '에뛰드하우스몰 화면' },
      },
    ],
  },
  {
    name: '에이트원',
    role: '서비스기획',
    period: '2018.09 — 2019.09',
    entries: [
      {
        id: 'planning.kosha',
        org: '에이트원',
        title: '안전보건공단 교육·서비스 UI 기획',
        period: '2018.09 — 2019.09',
        summary: '안전보건앱·미디어 현장배송·VR전용관 운영 기획과 통합 플랫폼 S/W 감리',
        role: 'UX 개선·테스트·정책·화면 설계·감리 산출물',
        details: [
          '10분 안전교육 개선으로 VOC 30% 감소 — 사용자 행동 분석과 페르소나·Journey Map 기반 개선안',
          '사용성 테스트 2회 진행 (30명 이상 참여), ICT 콘텐츠 유지·보수 제안서 단독 작성',
          '안전 포인트제 도입 — 정책·Flow-Chart·주문 화면 설계, 사업장별 주문 제한·배송 통계 Admin 설계',
          'VR전용관 UI 스토리보드(업종별 콘텐츠 분류, 제작 신청·공지·고객의 소리) 작성',
          '통합 플랫폼 S/W 감리 — 산출물 107개 중 70% 작성, 분석 → 설계 → 구현 단계별 감리 통과',
        ],
        tech: ['Axure', '사용성 테스트', '감리 산출물', '제안서', 'Journey Map'],
        links: [{ label: '사이트', url: 'https://360vr.kosha.or.kr/main' }, detail('kosha')],
        image: { src: 'assets/projects/kosha.webp', alt: '안전보건공단 서비스 화면' },
      },
      {
        id: 'planning.spm',
        org: '에이트원',
        title: '솔트웍스 프로젝트 관리 툴 고도화 기획',
        period: '2019.03 — 2019.05',
        summary: '사내 관리 툴 SPM 고도화',
        role: '요구사항 정의·화면 설계',
        details: [
          '거래처 관리·집계·투입공수 산정 화면 설계 — 회계감사용 업무별·인원별 통계와 엑셀 다운로드 포함',
          '프로젝트 관리 리뉴얼로 투입공수 산정 체계화',
        ],
        tech: ['Axure', '화면설계', '통계 UI'],
      },
      {
        id: 'planning.rnd',
        org: '에이트원',
        title: '산업통상자원부 플랜트 설계 교육시스템 완료보고서 작성',
        period: '2018.09 — 2019.09',
        summary: '국가 R&D 2년차 완료보고서',
        role: '시스템·VR·UI 구성 작성',
        details: [
          '목표·내용·결과까지 보고서 전체 작성',
          '웹 교육 모듈과 통합설계 프레임워크 구조도·아키텍처 정리, VR S/W 구조도와 인터랙션 정의',
        ],
        tech: ['완료보고서', '시스템 구조도', 'VR 인터랙션'],
      },
    ],
  },
];

export const skills: SkillGroup[] = [
  {
    title: 'Frontend',
    items: ['React', 'Next.js', 'TypeScript', 'JavaScript', 'Redux Toolkit', 'D3.js', 'ECharts', 'Material UI', 'HTML/CSS'],
  },
  { title: 'Backend · Data', items: ['Node.js', 'MySQL', 'MariaDB', 'Kafka', 'REST API'] },
  { title: '협업 · 도구', items: ['Git · GitHub', 'Jira', 'Redmine', 'Axure', 'Swagger', 'Cypress', 'MSW'] },
];

export const certificates: string[] = ['정보처리기사', '제2회 고려대학교 PT 경진대회 최우수상', 'Social Innovation idea 공모전 우수상'];

export const educations: Education[] = [
  { school: '고려대학교(세종) 경영학과', detail: '편입 · 졸업 (3.93/4.5)', period: '2014.03 — 2016.02' },
  { school: '동의대학교 경영학과', detail: '수료 (4.34/4.5)', period: '2010.03 — 2014.02' },
];

export const blog = {
  url: 'https://codesmoothie.tistory.com/',
  note: '브라우저 번들링, 상태 관리, 성능 개선 같은 주제를 글로 남깁니다.',
};

export const places: Place[] = [
  { id: 'plaza', name: '마을 광장', menuLabel: '소개', description: '자기소개와 마을 안내', main: 'about' },
  { id: 'lab', name: '개발 연구소', menuLabel: '경력', description: '개발 경력 (에스티컴·빌트온·엔젠바이오)', main: 'career' },
  { id: 'workshop', name: '공방', menuLabel: '프로젝트', description: '사이드·개인 프로젝트', main: 'projects' },
  { id: 'market', name: '상점가', menuLabel: '기획', description: '서비스 기획 경력 (유젠·에이트원)', main: 'planning' },
  { id: 'library', name: '도서관', menuLabel: '기술', description: '기술 스택·자격·학력', main: 'skills' },
  { id: 'post', name: '우체국', menuLabel: '연락처', description: '연락처와 메일 보내기', main: 'contact' },
];

/** contentId (map Interact objects) → floating marker label + card that opens when the player walks up. */
export const interactions: Record<string, Interaction> = {
  about: { place: 'plaza', label: '소개', card: 'about' },
  guide: { place: 'plaza', label: '안내판', card: 'guide' },
  credits: { place: 'plaza', label: '크레딧', card: 'credits' },
  career: { place: 'lab', label: '경력', card: 'career' },
  'career.dashboard': { place: 'lab', label: '데이터 대시보드', card: 'entry:career.dashboard' },
  'career.salesinsight': { place: 'lab', label: '데이터 API', card: 'entry:career.salesinsight' },
  'career.nglis': { place: 'lab', label: 'N-GLIS', card: 'entry:career.nglis' },
  'career.hla': { place: 'lab', label: 'HLA', card: 'entry:career.hla' },
  skills: { place: 'library', label: '기술', card: 'skills' },
  contact: { place: 'post', label: '연락처', card: 'contact' },
  projects: { place: 'workshop', label: '프로젝트', card: 'projects' },
  'projects.excelstock': { place: 'workshop', label: '엑셀주식', card: 'entry:projects.excelstock' },
  'projects.eluvit': { place: 'workshop', label: '엘루빗', card: 'entry:projects.eluvit' },
  'projects.munccode': { place: 'workshop', label: 'muncCode', card: 'entry:projects.munccode' },
  'projects.muncshop': { place: 'workshop', label: 'muncShop', card: 'entry:projects.muncshop' },
  'projects.pokemon': { place: 'workshop', label: '포켓몬 게임', card: 'entry:projects.pokemon' },
  planning: { place: 'market', label: '기획', card: 'planning' },
  'planning.amore': { place: 'market', label: '아모레몰', card: 'entry:planning.amore' },
  'planning.etude': { place: 'market', label: '에뛰드몰', card: 'entry:planning.etude' },
  'planning.kosha': { place: 'market', label: '안전보건공단', card: 'entry:planning.kosha' },
};

/** Speech bubbles above the player right after PLAY. */
export const intro: string[] = [
  `안녕하세요! ${profile.intro}`,
  '위 메뉴를 누르면 그 장소로 바로 날아가요.',
  '길을 잃으면 지도(M)를 열어 보세요!',
];

/** Villagers' "did you know" lines (Peter Oravec style speech bubbles). */
export const villagers: Villager[] = [
  {
    id: 'researcher',
    name: '연구원',
    lines: [
      'QScore heatmap 렌더링을 1.2초에서 0.04초로 줄였대요!',
      '지금은 월 65만 명 이상 방문하는 스케쳐스 공식몰을 운영 개발하고 있대요.',
      '연구소 앞 표지판마다 빌트온과 엔젠바이오 이야기가 있어요.',
    ],
  },
  { id: 'elder', name: '사서', lines: ['도서관에 기술 스택과 자격·학력이 정리돼 있단다.', '정보처리기사 자격증도 있다더구나.'] },
  { id: 'mailcarrier', name: '우체부', lines: ['우체국에서 바로 메일을 보낼 수 있어요!', '연락은 언제든 환영이래요.'] },
  {
    id: 'shopkeeper',
    name: '상점 주인',
    lines: ['우리 상점가는 태현 씨가 기획자 시절 맡았던 곳이에요.', '안전교육 앱을 고쳐서 고객 불만(VOC)을 30% 줄였대요.'],
  },
  {
    id: 'student',
    name: '학생',
    lines: ['공방의 엑셀주식은 하루에 약 700명이 쓴대요!', '위 메뉴를 누르면 순간이동할 수 있어요.'],
  },
  { id: 'walker', name: '산책하는 사람', lines: ['오늘 날씨 좋죠? 연못 쪽에 토끼가 살아요.', '자동차 조심하세요!'] },
];

export const allEntries: Entry[] = [...devCareers.flatMap((c) => c.entries), ...sideProjects, ...planningCareers.flatMap((c) => c.entries)];

export const placeName = (id: PlaceId): string => places.find((p) => p.id === id)?.name ?? id;

// 연락 폼(EmailJS). public key는 브라우저에 노출되는 용도의 공개 키입니다.
export const emailjs: EmailJsConfig = {
  publicKey: '6KKCgI7PUt4VgBw8A',
  serviceId: 'service_jj92e66',
  templateId: 'template_du1uk47',
};

export const site = {
  title: `${profile.name} | ${profile.role} 포트폴리오`,
  description: `${profile.role} ${profile.name}의 게임형 포트폴리오. 픽셀 마을을 걸으며 경력(스케쳐스 공식몰, 이커머스 데이터 대시보드, 서울아산병원 N-GLIS)과 프로젝트(엑셀주식)를 둘러보세요.`,
  url: 'https://jotaehyeon.com/game',
  ogImage: 'https://jotaehyeon.com/game/og-image.png',
};
