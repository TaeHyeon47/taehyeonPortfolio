import { describe, expect, it } from 'vitest';
import { allEntries, interactions, places, profile, villagers } from '../../src/content/resume.ko.ts';
import type { CardId } from '../../src/content/types.ts';
import { cardFromHash, cardToHash } from '../../src/ui/cards.ts';
import { validateContact } from '../../src/ui/contact.ts';
import { esc, renderCard, renderMetaHtml, renderResumeHtml } from '../../src/ui/render-resume.ts';

describe('content', () => {
  it('has unique entry ids', () => {
    const ids = allEntries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every interaction points at a known place, has a marker label and a renderable card', () => {
    for (const [id, it] of Object.entries(interactions)) {
      expect(
        places.some((p) => p.id === it.place),
        `${id} place`,
      ).toBe(true);
      expect(it.label.length, `${id} label`).toBeGreaterThan(0);
      expect(renderCard(it.card), `${id} → ${it.card}`).toBeDefined();
    }
  });

  it("every place's menu target is an interaction in that place", () => {
    for (const p of places) {
      expect(interactions[p.main]?.place, p.id).toBe(p.id);
      expect(p.menuLabel.length).toBeGreaterThan(0);
    }
  });

  it('every villager has lines and a sprite id', () => {
    for (const v of villagers) {
      expect(v.lines.length, v.id).toBeGreaterThan(0);
      expect(v.id).toMatch(/^[a-z]+$/);
    }
  });

  it('every place has at least one interaction (visit checklist is completable)', () => {
    for (const p of places)
      expect(
        Object.values(interactions).some((it) => it.place === p.id),
        p.id,
      ).toBe(true);
  });
});

describe('deep links', () => {
  const ids: CardId[] = [
    'about',
    'career',
    'projects',
    'skills',
    'contact',
    'credits',
    'guide',
    'site',
    'planning',
    ...allEntries.map((e) => `entry:${e.id}` as CardId),
  ];
  it.each(ids)('%s round-trips through the URL hash', (id) => {
    expect(cardFromHash(cardToHash(id))).toBe(id);
  });
  it('rejects unknown ids', () => {
    expect(cardFromHash('#/c/nope')).toBeUndefined();
    expect(cardFromHash('#resume')).toBeUndefined();
  });
});

describe('rendering', () => {
  it('escapes HTML', () => {
    expect(esc(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  });

  it('text resume contains every entry and the contact email', () => {
    const html = renderResumeHtml();
    for (const e of allEntries) expect(html).toContain(esc(e.title));
    expect(html).toContain(profile.email);
  });

  it('meta tags include Korean OG data and JSON-LD', () => {
    const meta = renderMetaHtml();
    expect(meta).toContain('og:locale" content="ko_KR"');
    expect(meta).toContain('application/ld+json');
    expect(meta).not.toMatch(/<\/script>.*<\/script>/s);
  });
});

describe('contact form validation', () => {
  const ok = { name: '홍길동', email: 'a@b.co', subject: '안녕하세요', message: '포트폴리오 잘 봤습니다!' };
  it('accepts valid input', () => {
    expect(validateContact(ok)).toEqual({});
  });
  it('flags empty, short and malformed fields', () => {
    const errors = validateContact({ name: '', email: 'nope', subject: 'a', message: '짧음' });
    expect(Object.keys(errors).sort()).toEqual(['email', 'message', 'name', 'subject']);
  });
});
