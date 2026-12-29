// HTML renderers shared by the build (static text resume, SEO) and the runtime cards.
// Pure string functions — no DOM access — so they also run inside the Vite plugin.
import { BASE } from '../base.ts';
import {
  allEntries,
  blog,
  certificates,
  devCareers,
  educations,
  pageHome,
  planningCareers,
  profile,
  sideProjects,
  site,
  skills,
  strengths,
  strengthsLead,
} from '../content/resume.ko.ts';
import type { CardId, Company, Entry } from '../content/types.ts';

/** The page portfolio (Next.js) is the home of the same site; the game is at /game. */
const PAGE_LINK = `<a href="${pageHome}">페이지형 포트폴리오</a>`;
const CREDITS_URL = `${BASE}credits.html`;
/** Link text: same-site paths are shown with the domain, e.g. jotaehyeon.com/resume */
const linkText = (url: string) => (url.startsWith('/') ? `jotaehyeon.com${url}` : url.replace(/^https?:\/\//, '').replace(/\/$/, ''));

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c]);

const ext = (url: string, label: string, cls = '') =>
  `<a${cls ? ` class="${cls}"` : ''} href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;

export function renderEntry(e: Entry, { heading = 'h3', withOrg = true } = {}): string {
  const meta = [withOrg ? e.org : undefined, e.period].filter(Boolean).join(' · ');
  return `<article class="entry" id="${esc(e.id)}">
  ${e.image ? `<img class="entry__img" src="${esc(BASE + e.image.src)}" alt="${esc(e.image.alt)}" loading="lazy" decoding="async" width="640" height="400">` : ''}
  <div class="entry__body">
    <${heading} class="entry__title">${esc(e.title)}</${heading}>
    ${meta ? `<p class="entry__period">${esc(meta)}</p>` : ''}
    <p class="entry__summary">${esc(e.summary)}</p>
    ${e.role ? `<p class="entry__role"><strong>담당</strong> ${esc(e.role)}</p>` : ''}
    <ul class="entry__details">${e.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
    ${e.tech?.length ? `<ul class="tags" aria-label="사용 기술">${e.tech.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${e.links?.length ? `<p class="entry__links">${e.links.map((l) => ext(l.url, l.label, 'btn btn--small')).join(' ')}</p>` : ''}
  </div>
</article>`;
}

/** Entries of each company under a company heading (the company name is not repeated per entry). */
const renderCompanies = (companies: Company[]) =>
  companies
    .map(
      (c) => `<section class="company">
  <h3 class="company__name">${esc(c.name)} <span class="company__meta">${esc(c.role)} · ${esc(c.period)}</span></h3>
  ${c.entries.map((e) => renderEntry(e, { heading: 'h4', withOrg: false })).join('\n')}
</section>`,
    )
    .join('\n');

const renderSkills = () => `<div class="skills">
${skills.map((g) => `<section class="skills__group"><h3>${esc(g.title)}</h3><ul class="tags">${g.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('\n')}
<section class="skills__group"><h3>자격·수상</h3><ul class="certs">${certificates.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></section>
<section class="skills__group"><h3>학력</h3><ul class="certs">${educations.map((e) => `<li>${esc(e.school)} — ${esc(e.detail)} <span class="company__meta">${esc(e.period)}</span></li>`).join('')}</ul></section>
<section class="skills__group"><h3>기술 블로그</h3><p>${ext(blog.url, blog.url.replace(/^https?:\/\/|\/$/g, ''))} — ${esc(blog.note)}</p></section>
</div>`;

const renderContactLinks = () => `<ul class="contact-links">
  <li>이메일 <a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></li>
  ${profile.links.map((l) => `<li>${esc(l.label)} ${ext(l.url, linkText(l.url))}</li>`).join('')}
</ul>`;

export const renderContactForm = () => `<form class="contact-form" novalidate>
  <label>이름<input name="name" autocomplete="name" required minlength="2"></label>
  <label>이메일<input name="email" type="email" autocomplete="email" required></label>
  <label>제목<input name="subject" required minlength="2"></label>
  <label>내용<textarea name="message" rows="5" required minlength="10"></textarea></label>
  <p class="contact-form__status" role="status"></p>
  <button class="btn btn--primary" type="submit">메일 보내기</button>
</form>`;

const renderAbout = () => `<div class="about">
  <p class="about__headline">${esc(profile.headline)}</p>
  <p>${esc(profile.intro)} ${profile.about.map(esc).join(' ')}</p>
  <dl class="stats">${profile.careerSummary.map((c) => `<div><dt>${esc(c.label)}</dt><dd>${esc(c.value)}</dd></div>`).join('')}</dl>
  <h3 class="card__subheading">핵심 역량</h3>
  <p class="about__lead">${esc(strengthsLead)}</p>
  <ul class="strengths">${strengths
    .map(
      (s) =>
        `<li><strong>${esc(s.title)}</strong><ul class="entry__details">${s.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></li>`,
    )
    .join('')}</ul>
  ${renderContactLinks()}
</div>`;

export interface RenderedCard {
  title: string;
  html: string;
}

export function renderCard(id: CardId): RenderedCard | undefined {
  switch (id) {
    case 'about':
      return { title: `${profile.name} · ${profile.role}`, html: renderAbout() };
    case 'career':
      return { title: '개발 경력', html: renderCompanies(devCareers) };
    case 'projects':
      return { title: '사이드·개인 프로젝트', html: sideProjects.map((e) => renderEntry(e)).join('') };
    case 'planning':
      return { title: '서비스 기획 경력', html: renderCompanies(planningCareers) };
    case 'skills':
      return { title: '기술 스택·자격·학력', html: renderSkills() };
    case 'contact':
      return {
        title: '우체국 — 연락처',
        html: `${renderContactLinks()}<h3 class="card__subheading">메일 보내기</h3>${renderContactForm()}`,
      };
    case 'guide':
      return {
        title: '마을 안내판',
        html: `<ul class="guide">
  <li><strong>위 메뉴</strong>(소개·경력·프로젝트·기획·기술·연락처)를 누르면 그 장소로 바로 날아가고 내용이 열려요.</li>
  <li>방향키·WASD로 걷거나, 가고 싶은 곳을 클릭·탭하면 걸어가요. 표지판이나 문 가까이 가면 내용이 자동으로 열리고, 멀어지면 닫혀요.</li>
  <li><strong>지도(M)</strong>에서 전체 마을과 방문한 곳을 볼 수 있어요.</li>
  <li>바쁘시면 <a href="#resume">텍스트 이력서</a>로 한 번에 보세요.</li>
</ul>`,
      };
    case 'site':
      return {
        title: '만든 방법 (Under the Hood)',
        html: `<div class="site-notes">
<p>이 포트폴리오는 <a href="https://peteroravec.com" target="_blank" rel="noopener noreferrer">peteroravec.com</a>에서 영감을 받아 처음부터 다시 만든 게임형 포트폴리오입니다. 프로젝트별 자세한 설명은 ${PAGE_LINK}에 있습니다.</p>
<h3>엔진 · 빌드</h3>
<ul>
  <li><strong>Phaser 4.2.1</strong> + TypeScript + Vite 8. 게임 코드는 PLAY 직전에 따로 내려받아 첫 화면을 가볍게 유지합니다.</li>
  <li>낮은 내부 해상도를 정수 배율로 키우는 픽셀 퍼펙트 렌더링, 한글 IME에서도 동작하는 <code>event.code</code> 기반 입력.</li>
</ul>
<h3>마을 · 캐릭터</h3>
<ul>
  <li>지도는 손으로 그리지 않고 <strong>스크립트로 생성</strong>했습니다. LPC 타일셋의 Tiled Wang 세트로 지형·지붕을 자동 타일링하고, 결과는 일반 Tiled 맵(TMJ)이라 Tiled로 열어 고칠 수 있습니다.</li>
  <li>캐릭터와 주민은 공식 LPC 캐릭터 생성기를 Playwright로 자동 조작해 만들었고, 라이선스(GPL 제외)도 스크립트가 검사합니다.</li>
  <li>주민·동물은 EasyStar 길찾기로 돌아다니고, 자동차는 남쪽 도로를 오갑니다.</li>
</ul>
<h3>콘텐츠 · 품질</h3>
<ul>
  <li>이력서 내용은 파일 하나(<code>resume.ko.ts</code>)에서 게임 카드·텍스트 이력서·SEO 메타 태그로 함께 렌더링됩니다.</li>
  <li>Vitest 단위 테스트(모든 장소에 걸어서 닿을 수 있는지 포함)와 Playwright E2E(데스크톱·모바일), GitHub Actions로 검사합니다. 페이지형 포트폴리오(Next.js)와 같은 사이트의 <code>/game</code>에서 서비스합니다.</li>
</ul>
<p><a href="https://github.com/TaeHyeon47/taehyeonPortfolio" target="_blank" rel="noopener noreferrer">소스 코드</a> · <a href="${CREDITS_URL}">크레딧 (LPC 아트 · 폰트)</a> · ${PAGE_LINK}</p>
</div>`,
      };
    case 'credits':
      return {
        title: '크레딧',
        html: `<p>이 마을의 그래픽은 <strong>Liberated Pixel Cup(LPC)</strong> 오픈소스 아트(CC-BY / OGA-BY 등)로 만들었고, 글꼴은 Neo둥근모(OFL)와 Pretendard(OFL)를 사용했습니다.</p>
<p>작가와 라이선스 전체 목록: <a href="${CREDITS_URL}">크레딧 페이지</a></p>`,
      };
    default: {
      const entry = allEntries.find((e) => `entry:${e.id}` === id);
      return entry
        ? { title: entry.title, html: renderEntry(entry, { heading: 'h3' }).replace(/<h3 class="entry__title">.*?<\/h3>/s, '') }
        : undefined;
    }
  }
}

export function renderLandingHtml(): string {
  return `<header class="landing" id="top">
  <p class="landing__tagline">${esc(profile.role)} · React · Next.js · TypeScript 포트폴리오</p>
  <div class="landing__center">
    <h1 class="landing__logo">${esc(profile.name)}<span class="landing__logo-sub">PORTFOLIO</span></h1>
    <button type="button" class="landing__play" id="play" data-js-only>PLAY</button>
    <p class="landing__progress" id="play-progress" aria-live="polite" data-js-only></p>
  </div>
  <p class="landing__bottom">시간이 없으신가요? <a class="landing__resume" href="#resume">텍스트 이력서</a> ${profile.links
    .filter((l) => l.label === 'GitHub')
    .map((l) => ext(l.url, l.label, 'landing__link'))
    .join('')}</p>
</header>`;
}

export function renderResumeHtml(): string {
  return `<main class="resume" id="resume" tabindex="-1">
  <div class="resume__bar">
    <a class="btn btn--small" href="#/play" data-js-only>← 마을로 돌아가기</a>
    <p class="resume__name">${esc(profile.name)} · ${esc(profile.role)}</p>
  </div>
  <section class="resume__section" aria-labelledby="sec-about">
    <h2 id="sec-about">소개</h2>
    ${renderAbout()}
  </section>
  <section class="resume__section" aria-labelledby="sec-career">
    <h2 id="sec-career">개발 경력</h2>
    ${renderCompanies(devCareers)}
  </section>
  <section class="resume__section" aria-labelledby="sec-projects">
    <h2 id="sec-projects">사이드·개인 프로젝트</h2>
    ${sideProjects.map((e) => renderEntry(e)).join('\n')}
  </section>
  <section class="resume__section" aria-labelledby="sec-planning">
    <h2 id="sec-planning">서비스 기획 경력</h2>
    ${renderCompanies(planningCareers)}
  </section>
  <section class="resume__section" aria-labelledby="sec-skills">
    <h2 id="sec-skills">기술 스택·자격·학력</h2>
    ${renderSkills()}
  </section>
  <footer class="resume__footer">
    <p><a href="${CREDITS_URL}">크레딧 (LPC 아트 · 폰트)</a> · <a href="https://github.com/TaeHyeon47/taehyeonPortfolio" target="_blank" rel="noopener noreferrer">소스 코드</a> · ${PAGE_LINK}</p>
  </footer>
</main>`;
}

export function renderMetaHtml(): string {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    alternateName: profile.nameEn,
    jobTitle: profile.role,
    email: `mailto:${profile.email}`,
    url: new URL(pageHome, site.url).href,
    sameAs: profile.links.map((l) => new URL(l.url, site.url).href),
    knowsAbout: skills.flatMap((g) => g.items),
  };
  return `<title>${esc(site.title)}</title>
  <meta name="description" content="${esc(site.description)}">
  <link rel="canonical" href="${esc(site.url)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ko_KR">
  <meta property="og:title" content="${esc(site.title)}">
  <meta property="og:description" content="${esc(site.description)}">
  <meta property="og:url" content="${esc(site.url)}">
  <meta property="og:image" content="${esc(site.ogImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="600">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`;
}
