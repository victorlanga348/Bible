import { test, expect, type Page } from '@playwright/test';
import { studyFixture } from '../src/test/workflow-fixtures';

// Identified HTTP doubles exercise browser layout/navigation, not model accuracy
// or backend integration. No real account, provider call or database write.
test('reads a long conversation on its own page and retains a saved study across navigation', async ({ page }, info) => {
  test.setTimeout(60000);
  const calls: { question: string; history: unknown[]; study?: { id: string; version: number } }[] = [];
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
    else if (path.endsWith('/assistant/questions')) {
      const request = route.request().postDataJSON(); calls.push(request);
      body = { question: request.question, text: `Resposta técnica ${calls.length}.\n${'Texto extenso para verificar a rolagem e a leitura. '.repeat(60)}`,
        references: [], warnings: [], modelId: 'technical-browser-double', promptVersion: 'technical-v1',
        ...(request.study ? { study: { ...request.study, reference: study.reference.normalized } } : {}) };
    }
    await route.fulfill({ json: body, status: path.endsWith('/assistant/questions') ? 201 : 200 });
  });
  await page.goto('/');
  const mobile = info.project.name === 'Mobile Chrome';
  if (mobile) {
    await page.getByRole('button', { name: 'Abrir Menu' }).click();
    await page.getByRole('button', { name: 'Conta e acesso' }).click();
  } else await page.getByRole('button', { name: 'Entrar na conta' }).click();
  await page.getByLabel('Email', { exact: true }).fill('browser@example.invalid');
  await page.getByLabel('Palavra-passe', { exact: true }).fill('technical password only');
  await page.getByRole('button', { name: 'Entrar com email', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  const navigate = async (label: string) => {
    if (mobile) await page.getByRole('button', { name: 'Abrir Menu' }).click();
    await page.getByRole('button', { name: label, exact: true }).click();
  };
  await navigate('Assistente');
  await expect(page.getByRole('heading', { name: 'Assistente', exact: true })).toBeVisible();
  await expect(page.getByRole('complementary')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Anexar estudo', exact: true }).click();
  await page.getByLabel('Estudo para anexar').selectOption(study.id);
  for (let i = 1; i <= 8; i++) {
    await page.getByLabel('Pergunta bíblica', { exact: true }).fill(`Pergunta técnica ${i}`);
    await page.getByRole('button', { name: 'Enviar pergunta bíblica' }).click();
    await expect(page.getByLabel('Pergunta bíblica', { exact: true })).toHaveValue('');
  }
  const messages = page.getByRole('region', { name: 'Mensagens da conversa' });
  await expect(messages.locator('details')).toHaveCount(6);
  await expect(messages.locator('details[open]')).toHaveCount(1);
  await expect(messages.getByText('Pergunta técnica 1', { exact: true })).toHaveCount(0);
  expect(calls.at(-1)?.history).toHaveLength(4);
  expect(calls.at(-1)?.study).toEqual({ id: study.id, version: study.version });
  await assertLayout(page);
  await messages.getByRole('button', { name: 'Mostrar mensagens anteriores (2)' }).click();
  await expect(messages.getByText('Pergunta técnica 1', { exact: true })).toBeVisible();
  const oldest = messages.locator('details').first();
  await oldest.locator('summary').focus(); await page.keyboard.press('Enter');
  await expect(oldest).toHaveAttribute('open', '');
  await messages.getByRole('button', { name: 'Mostrar só as recentes' }).click();
  await page.getByLabel('Pergunta bíblica', { exact: true }).fill('Rascunho preservado');
  await navigate('Meus estudos'); await navigate('Assistente');
  await expect(page.getByLabel('Pergunta bíblica', { exact: true })).toHaveValue('Rascunho preservado');
  await expect(page.getByRole('button', { name: 'Remover estudo anexado' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Mensagens da conversa' }).locator('details')).toHaveCount(6);
  await page.screenshot({ path: info.outputPath('assistant-conversation.png') });
  for (const viewport of [{ width: 320, height: 640 }, { width: 900, height: 900 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport); await assertLayout(page);
  }
  await page.getByRole('button', { name: 'Nova conversa' }).click();
  await expect(page.getByRole('region', { name: 'Mensagens da conversa' }).locator('details')).toHaveCount(0);
  await expect(page.getByLabel('Pergunta bíblica', { exact: true })).toHaveValue('');
});

async function assertLayout(page: Page) {
  const measured = await page.getByRole('main').evaluate(main => {
    const messages = main.querySelector<HTMLElement>('[aria-label="Mensagens da conversa"]')!;
    const input = main.querySelector('textarea')!;
    const composer = input.parentElement!.parentElement!;
    const bounds = input.getBoundingClientRect();
    return { mainHeight: main.clientHeight, mainScroll: main.scrollHeight,
      width: main.clientWidth, scrollWidth: main.scrollWidth,
      messagesHeight: messages.clientHeight, messagesScroll: messages.scrollHeight,
      overflow: getComputedStyle(messages).overflowY,
      inputBottom: bounds.bottom, inputTop: bounds.top,
      composerTop: composer.getBoundingClientRect().top, viewport: window.innerHeight };
  });
  expect(measured.scrollWidth).toBeLessThanOrEqual(measured.width + 1);
  expect(measured.mainScroll).toBeLessThanOrEqual(measured.mainHeight + 1);
  expect(measured.overflow).toBe('auto');
  expect(measured.messagesScroll).toBeGreaterThan(measured.messagesHeight);
  expect(measured.inputBottom).toBeLessThanOrEqual(measured.viewport);
  expect(measured.inputTop).toBeGreaterThanOrEqual(measured.composerTop);
  await expect(page.getByRole('button', { name: 'Enviar pergunta bíblica' })).toBeInViewport();
}
