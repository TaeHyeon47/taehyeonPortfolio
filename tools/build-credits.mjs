// Merges tools/credits.sources.json and tools/character/credits.csv into
//   CREDITS.csv          (repository, machine readable)
//   public/credits.html  (linked from the site)
// Usage: node tools/build-credits.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { csvField, parseCsv } from './lib/csv.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sources = JSON.parse(readFileSync(join(ROOT, 'tools/credits.sources.json'), 'utf8'));

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Prefer attribution-only licences; never pick GPL when another option exists.
const PREFERENCE = ['CC0', 'OGA-BY 3.0', 'CC-BY 4.0', 'CC-BY 3.0', 'CC-BY-SA 4.0', 'CC-BY-SA 3.0'];
const pickLicense = (list) => PREFERENCE.find((l) => list.includes(l)) ?? list[0];

const [header, ...charRows] = parseCsv(readFileSync(join(ROOT, 'tools/character/credits.csv'), 'utf8'));
const col = (name) => header.indexOf(name);
const character = charRows.map((r) => {
  const licenses = r[col('licenses')].split(',').map((s) => s.trim());
  return {
    title: `LPC character layer: ${r[col('filename')]}`,
    files: sources.character.files,
    authors: r[col('authors')],
    license: pickLicense(licenses),
    available: licenses.join(', '),
    url: r[col('urls')],
    changes: sources.character.changes,
    notes: r[col('notes')],
  };
});

const all = [...sources.entries.map((e) => ({ ...e, available: e.license })), ...character];

const csv =
  [
    ['title', 'files', 'authors', 'license_used', 'licenses_available', 'source', 'changes'],
    ...all.map((e) => [e.title, e.files.join(' '), e.authors, e.license, e.available, e.url, e.changes]),
  ]
    .map((r) => r.map((v) => csvField(String(v ?? ''))).join(','))
    .join('\n') + '\n';
writeFileSync(join(ROOT, 'CREDITS.csv'), csv);

const links = (urls) =>
  urls
    .split(/,\s*/)
    .filter(Boolean)
    .map((u) => `<a href="${esc(u)}" rel="noopener noreferrer">${esc(u.replace(/^https?:\/\//, ''))}</a>`)
    .join('<br>');
const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>크레딧 | 조태현 포트폴리오</title>
<meta name="robots" content="noindex">
<link rel="icon" type="image/png" href="favicon.png">
<style>
  :root { color-scheme: light; }
  body { margin: 0; padding: 32px 16px; background: #fbf6ea; color: #2d2117; font: 15px/1.6 system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; }
  main { max-width: 1040px; margin: 0 auto; }
  h1 { font-size: 26px; margin: 0 0 8px; }
  p { max-width: 70ch; }
  .table { overflow-x: auto; border: 2px solid #2d2117; background: #fff; }
  table { border-collapse: collapse; width: 100%; min-width: 760px; }
  th, td { text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid #e5dbc6; }
  th { background: #efe1bf; position: sticky; top: 0; }
  td small { color: #6a5641; }
  a { color: #2554c7; word-break: break-all; }
</style>
</head>
<body>
<main>
<h1>크레딧 · Credits</h1>
<p>이 포트폴리오의 픽셀 그래픽은 Liberated Pixel Cup(LPC) 커뮤니티의 오픈소스 아트입니다. 아래 작가분들께 감사드립니다.
여러 라이선스가 제공된 경우 굵게 표시한 라이선스를 따릅니다(GPL은 선택하지 않음). 코드는 MIT 라이선스입니다.</p>
<p><a href="./">← 포트폴리오로 돌아가기</a> · <a href="https://github.com/TaeHyeon47/taehyeonPortfolio/blob/main/CREDITS.csv" rel="noopener noreferrer">CREDITS.csv</a></p>
<div class="table">
<table>
<thead><tr><th scope="col">에셋</th><th scope="col">작가</th><th scope="col">라이선스</th><th scope="col">출처</th><th scope="col">변경 사항</th></tr></thead>
<tbody>
${all.map((e) => `<tr><td>${esc(e.title)}${e.notes ? `<br><small>${esc(e.notes)}</small>` : ''}</td><td>${esc(e.authors)}</td><td><strong>${esc(e.license)}</strong>${e.available !== e.license ? `<br><small>(제공: ${esc(e.available)})</small>` : ''}${e.licenseUrl ? `<br><a href="${esc(e.licenseUrl)}">전문</a>` : ''}</td><td>${links(e.url)}</td><td>${esc(e.changes ?? '')}</td></tr>`).join('\n')}
</tbody>
</table>
</div>
</main>
</body>
</html>
`;
writeFileSync(join(ROOT, 'public/credits.html'), html);
console.log(`credits: ${all.length} entries → CREDITS.csv, public/credits.html`);
