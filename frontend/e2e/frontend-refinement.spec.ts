import { test, expect, type Page } from '@playwright/test';
import { studyFixture, noteFixture } from '../src/test/workflow-fixtures';
import manifest from '../src/test/fixtures/josephus-pg2848/manifest.json' with { type: 'json' };
import excerpts from '../src/test/fixtures/josephus-pg2848/excerpts.json' with { type: 'json' };
const { source } = manifest;

// Explicit HTTP doubles test UI behavior and real Chrome layout. They do not
// certify model accuracy, accounts, persistence, or backend integration.
async function prepare(page: Page) {
  const study = studyFixture();
  await page.route('https://accounts.google.com/**', route => route.abort());
  await page.route(url => url.pathname.startsWith('/api/'), async route => {
    const path = new URL(route.request().url()).pathname;
    let body: unknown = { items: [], nextCursor: null };
    if (path.endsWith('/auth/login')) body = { accessToken: 'technical-browser-token', tokenType: 'Bearer', expiresIn: 3600 };
    else if (path.endsWith('/auth/me')) body = { ownerId: 'technical-browser-owner' };
    else if (path.endsWith('/translations')) body = { translations: [{ id: 'porbr2018', name: 'Bíblia Livre' }] };
    else if (path.endsWith('/books')) body = { books: [{ code: 'GEN', name: 'Gênesis', chapterCount: 50, order: 1 }] };
    else if (path.endsWith('/verses')) body = { ...study.passage, translationId: 'porbr2018', bookCode: 'GEN', chapter: 1, previousChapter: null, nextChapter: null };
    else if (path.endsWith('/workspace/studies')) body = { items: [study], nextCursor: null };
    else if (path.endsWith('/notes')) body = { items: [noteFixture({ content: 'Nota técnica para verificar a quebra de texto. '.repeat(12) })], nextCursor: null };
    else if (path.endsWith('/sources')) body = { sources: [source] };
    else if (path.endsWith('/excerpts')) body = { excerpts };
    else if (path.includes(`/studies/${study.id}`)) body = study;
    await route.fulfill({ json: body });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}
async function navigate(page: Page, name: string) {
  if (await page.getByRole('button', { name: 'Abrir Menu', exact: true }).isVisible()) {
    await page.getByRole('button', { name: 'Abrir Menu', exact: true }).click();
  }
  await page.getByRole('button', { name, exact: true }).click();
}

test('opens account access directly from a private-page empty state', async ({ page }) => {
  await prepare(page);
  await navigate(page, 'Estudar');
  await page.getByRole('main').getByRole('button', { name: 'Entrar na conta', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Entrar na conta' })).toBeVisible();
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('button', { name: 'Entrar na conta', exact: true })).toBeFocused();
  await page.getByRole('main').getByRole('button', { name: 'Entrar na conta', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('browser@example.invalid');
  await page.getByLabel('Palavra-passe', { exact: true }).fill('technical password only');
  await page.getByRole('button', { name: 'Entrar com email', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
});

test('keeps all five pages readable across screen sizes and both themes', async ({ page }, info) => {
  test.setTimeout(120000);
  await prepare(page);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width === 768 ? 500 : 900 });
    for (const theme of ['light', 'dark']) {
      await page.evaluate(theme => document.documentElement.classList.toggle('dark', theme === 'dark'), theme);
      for (const name of ['Bíblia', 'Estudar', 'Assistente', 'Fontes históricas', 'Meus estudos']) {
        await navigate(page, name);
        const main = page.getByRole('main');
        await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
        if (name === 'Fontes históricas') await expect(page.getByRole('textbox', { name: 'Pesquisar nos trechos' })).toBeVisible();
        const layout = await main.evaluate(element => ({
          width: element.clientWidth, scrollWidth: element.scrollWidth,
          documentOverflow: document.documentElement.scrollWidth > innerWidth,
          text: (element as HTMLElement).innerText,
        }));
        expect(layout.scrollWidth, `${name} ${width} ${theme}`).toBeLessThanOrEqual(layout.width + 1);
        expect(layout.documentOverflow).toBe(false);
        expect(layout.text).not.toMatch(/Workspace|CAS|NestJS|SHA-256|bytes/);
        await expect(page.getByRole('complementary')).toHaveCount(0);
        if ([390, 1024].includes(width)) await page.screenshot({ path: info.outputPath(`${name}-${width}-${theme}.png`) });
      }
    }
  }
});

test('uses keyboard for source provenance, reading preferences and account entry', async ({ page }) => {
  await prepare(page);
  await navigate(page, 'Fontes históricas');
  const rights = page.getByText(source.rightsStatement);
  await expect(rights).toBeHidden();
  await page.getByText('Direitos e origem', { exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(rights).toBeVisible();
  await page.getByRole('button', { name: `Ler trecho ${excerpts[0].locator}` }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByText(excerpts[0].textSha256)).toBeHidden();
  await page.getByText('Verificação do texto', { exact: true }).click();
  await expect(page.getByRole('dialog').getByText(excerpts[0].textSha256)).toBeVisible();
  await page.keyboard.press('Escape');
  await navigate(page, 'Bíblia');
  await page.getByRole('button', { name: 'Texto grande', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Texto grande', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('textbox', { name: 'Pesquisar passagem' })).toBeVisible();
  const verse = page.getByRole('button', { name: /^Versículo 1\./ });
  await verse.focus(); await page.keyboard.press('Enter');
  await expect(verse).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(verse).toHaveAttribute('aria-pressed', 'false');
  if (await page.getByRole('button', { name: 'Abrir ferramentas do estudo', exact: true }).isVisible()) {
    await page.getByRole('button', { name: 'Abrir ferramentas do estudo', exact: true }).click();
    await expect(page.getByRole('complementary')).toBeVisible();
    await page.getByRole('button', { name: 'Fechar ferramentas do estudo', exact: true }).click();
    await expect(page.getByRole('complementary')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Abrir ferramentas do estudo', exact: true })).toBeFocused();
  }
});

test('keeps the reading-mode exit clear of passage controls at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await prepare(page);
  await page.getByRole('button', { name: 'Modo de leitura', exact: true }).click();
  const exit = page.getByRole('button').filter({ hasText: /Sair do/ });
  const [exitBounds, bookBounds] = await Promise.all([exit.boundingBox(), page.getByRole('combobox', { name: 'Livro', exact: true }).boundingBox()]);
  expect(exitBounds).not.toBeNull(); expect(bookBounds).not.toBeNull();
  expect(exitBounds!.y + exitBounds!.height).toBeLessThanOrEqual(bookBounds!.y);
  await exit.click();
  await expect(page.getByRole('button', { name: 'Modo de leitura', exact: true })).toHaveText('Modo de leitura');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
