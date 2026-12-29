import { expect, test, type Page } from '@playwright/test';

// Minimal view of the game objects the tests poke at (window.__GAME__ exists in e2e builds only).
interface WorldLike {
  mode: string;
  player: { feet: { x: number; y: number } };
  cameras: { main: { worldView: { x: number; y: number } } };
  villagers: { npcs: { walker: { sprite: { x: number; y: number } } }[] };
  animals: { animals: unknown[] };
  traffic: { count: number };
}
interface GameLike {
  scene: { getScene(key: string): WorldLike | null };
  scale: { zoom: number };
  canvas: HTMLCanvasElement;
}
declare global {
  interface Window {
    __GAME__?: GameLike;
  }
}

const world = (page: Page) => page.evaluate(() => window.__GAME__?.scene.getScene('World')?.mode ?? null);
const feet = (page: Page) => page.evaluate(() => window.__GAME__!.scene.getScene('World')!.player.feet);
const card = (page: Page) => page.locator('#card');

async function play(page: Page) {
  await page.goto('./');
  await expect(page.locator('body')).toHaveClass(/is-game-ready/, { timeout: 30_000 });
  await page.getByRole('button', { name: 'PLAY' }).click();
  await expect.poll(() => world(page), { timeout: 10_000 }).toBe('play');
}

/** Click a top-menu button and wait until the player has landed (flight finished). */
async function travel(page: Page, label: string) {
  await page.getByRole('navigation', { name: '바로 가기' }).getByRole('button', { name: label }).click();
  await expect.poll(() => world(page), { timeout: 5000 }).toBe('play');
}

/** Client coordinates of a world point (accounts for camera scroll and the integer CSS zoom). */
const toScreen = (page: Page, wx: number, wy: number) =>
  page.evaluate(
    ([x, y]) => {
      const g = window.__GAME__!;
      const cam = g.scene.getScene('World')!.cameras.main;
      const rect = g.canvas.getBoundingClientRect();
      return { x: rect.left + (x - cam.worldView.x) * g.scale.zoom, y: rect.top + (y - cam.worldView.y) * g.scale.zoom };
    },
    [wx, wy] as const,
  );

test('landing shows only PLAY over the live village; the text resume is one link away', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle(/조태현 \| 프론트엔드 개발자 포트폴리오/);
  await expect(page.getByRole('button', { name: 'PLAY' })).toBeVisible();
  await expect(page.locator('#resume')).toBeHidden();
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'ko_KR');
  await expect.poll(() => world(page), { timeout: 30_000 }).toBe('attract');

  await page.locator('.landing').getByRole('link', { name: '텍스트 이력서' }).click();
  await expect(page.locator('#resume')).toBeVisible();
  await expect(page.locator('#resume')).toContainText('서울아산병원 차세대 유전체 시스템 N-GLIS 프론트엔드 개발');
  await expect(page).toHaveURL(/#resume$/);
  await page.getByRole('link', { name: '← 마을로 돌아가기' }).click();
  await expect(page.getByRole('button', { name: 'PLAY' })).toBeVisible();
});

test('the text resume links to the page portfolio at the site root', async ({ page }) => {
  await page.goto('./#resume');
  const link = page.locator('#resume .resume__footer').getByRole('link', { name: '페이지형 포트폴리오' });
  await expect(link).toHaveAttribute('href', '/');
  await expect(page.locator('#resume').getByRole('link', { name: 'jotaehyeon.com/resume' })).toHaveAttribute('href', '/resume');
});

test('works without JavaScript (text resume only)', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('./');
  await expect(page.locator('#resume')).toBeVisible();
  await expect(page.locator('#resume')).toContainText('엑셀주식');
  await expect(page.locator('#play')).toBeHidden();
  await context.close();
});

test('deep link opens a modal card over the text resume', async ({ page }) => {
  await page.goto('./#/c/career.nglis');
  await expect(card(page)).toBeVisible();
  await expect(card(page).locator('#card-title')).toHaveText('서울아산병원 차세대 유전체 시스템 N-GLIS 프론트엔드 개발');
  await page.keyboard.press('Escape');
  await expect(card(page)).toBeHidden();
  await expect(page.locator('#resume')).toBeVisible();
});

test('contact form validates locally and never sends invalid input', async ({ page }) => {
  let sent = false;
  await page.route('**/api.emailjs.com/**', (route) => {
    sent = true;
    return route.abort();
  });
  await page.goto('./#/c/contact');
  await card(page).getByRole('button', { name: '메일 보내기' }).click();
  await expect(card(page).locator('.contact-form__status')).toContainText('입력해 주세요');
  await card(page).getByLabel('제목').fill('안녕 하세요');
  await expect(card(page).getByLabel('제목')).toHaveValue('안녕 하세요');
  expect(sent).toBe(false);
});

test.describe('game (desktop)', () => {
  test.skip(({ isMobile }) => isMobile, 'keyboard scenarios run on desktop');

  test('the village is alive: villagers, animals and cars move', async ({ page }) => {
    await page.goto('./');
    // `mode` is already 'attract' before create() has run, so wait for the ready signal first.
    await expect(page.locator('body')).toHaveClass(/is-game-ready/, { timeout: 30_000 });
    await expect.poll(() => world(page), { timeout: 30_000 }).toBe('attract');
    const counts = await page.evaluate(() => {
      const w = window.__GAME__!.scene.getScene('World')!;
      return { npcs: w.villagers.npcs.length, animals: w.animals.animals.length, cars: w.traffic.count };
    });
    expect(counts.npcs).toBeGreaterThanOrEqual(6);
    expect(counts.animals).toBeGreaterThanOrEqual(6);
    expect(counts.cars).toBeGreaterThan(0);
    const snapshot = () =>
      page.evaluate(() =>
        window
          .__GAME__!.scene.getScene('World')!
          .villagers.npcs.map((n) => `${Math.round(n.walker.sprite.x)},${Math.round(n.walker.sprite.y)}`)
          .join('|'),
      );
    const before = await snapshot();
    await expect.poll(snapshot, { timeout: 12_000 }).not.toBe(before);
  });

  test('top menu flies to the lab and the career card opens; walking away closes it', async ({ page }) => {
    await play(page);
    await travel(page, '경력');
    await expect(card(page)).toBeVisible();
    await expect(card(page)).toHaveClass(/card--panel/);
    await expect(card(page).locator('#card-title')).toHaveText('개발 경력');
    await expect(page.locator('.hud-menu__btn[data-place="lab"]')).toHaveClass(/is-visited/);

    await page.keyboard.down('ArrowDown');
    await expect(card(page)).toBeHidden({ timeout: 4000 });
    await page.keyboard.up('ArrowDown');
  });

  test('× keeps a spot quiet until the player leaves; "다시 보기" / Space reopens it', async ({ page }) => {
    await play(page);
    await travel(page, '기술');
    await expect(card(page).locator('#card-title')).toHaveText('기술 스택·자격·학력');
    await page.keyboard.press('Escape');
    await expect(card(page)).toBeHidden();
    await page.waitForTimeout(600);
    await expect(card(page)).toBeHidden();
    await expect(page.getByRole('button', { name: /다시 보기/ })).toBeVisible();
    await page.keyboard.press('Space');
    await expect(card(page)).toBeVisible();
  });

  test('arrow keys and WASD move the player', async ({ page }) => {
    await play(page);
    await page.waitForTimeout(1000);
    const before = await feet(page);
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(500);
    await page.keyboard.up('ArrowLeft');
    const after = await feet(page);
    expect(after.x).toBeLessThan(before.x - 20);
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(400);
    await page.keyboard.up('KeyD');
    expect((await feet(page)).x).toBeGreaterThan(after.x + 15);
  });

  test('CRT map: M opens it, a marker flies there and opens the contact card', async ({ page }) => {
    await play(page);
    await page.keyboard.press('KeyM');
    const map = page.locator('#map');
    await expect(map).toBeVisible();
    await expect(map.locator('[data-map-progress]')).toContainText('방문');
    await map.locator('[data-place="post"]').click();
    await expect(map).toBeHidden();
    await expect(card(page).locator('#card-title')).toHaveText('우체국 — 연락처', { timeout: 5000 });
  });

  test('"만든 방법" opens the Under the Hood card', async ({ page }) => {
    await play(page);
    await page.getByRole('button', { name: '만든 방법' }).click();
    await expect(card(page).locator('#card-title')).toContainText('만든 방법');
    await page.keyboard.press('Escape');
    await expect(card(page)).toBeHidden();
  });
});

test.describe('mobile', () => {
  test.skip(({ isMobile }) => !isMobile, 'touch scenarios');

  test('menu opens a bottom sheet and tapping the ground walks there', async ({ page }) => {
    await play(page);
    await page.getByRole('navigation', { name: '바로 가기' }).getByRole('button', { name: '기술' }).tap();
    await expect(card(page)).toBeVisible({ timeout: 5000 });
    await expect(card(page)).toHaveClass(/card--panel/);
    await page.locator('.card__close').tap();
    await expect(card(page)).toBeHidden();
    await page.waitForTimeout(300); // camera re-centres after the bottom sheet closes

    const before = await feet(page);
    const pt = await toScreen(page, before.x, before.y + 3 * 32);
    await page.touchscreen.tap(pt.x, pt.y);
    await expect.poll(async () => (await feet(page)).y, { timeout: 5000 }).toBeGreaterThan(before.y + 60);
  });
});
