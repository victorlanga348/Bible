import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const dependency = createRequire(import.meta.url);
const { startSessionApi } = dependency('./support/session-api.cjs') as {
  startSessionApi: (options: { studyReading: boolean; accounts: boolean; originPort: number; apiPort: number }) => Promise<{ close: () => Promise<void> }>;
};

let api: Awaited<ReturnType<typeof startSessionApi>>;

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(300000); // Geração real do estudo com limite de 300s

test.beforeAll(async () => {
  test.setTimeout(300000);
  api = await startSessionApi({ studyReading: true, accounts: true, originPort: 5174, apiPort: 32123 });
});

test.afterAll(async () => {
  await api?.close();
});

test('real study reading browser flow: register account, generate GEN 1:1 once, verify answers, bible base, no overflow, resize screenshots, and workspace persistence', async ({ page }) => {
  page.setDefaultTimeout(180000);

  // Garantir diretório de screenshots dedicado
  const screenshotDir = resolve(process.cwd(), 'reports/screenshots');
  mkdirSync(screenshotDir, { recursive: true });
  const desktopScreenshot = resolve(screenshotDir, 'study-reading-desktop-1366.png');
  const mobileScreenshot = resolve(screenshotDir, 'study-reading-mobile-375.png');

  // Monitorar requisições POST para /api/studies para assegurar exatamente UMA chamada
  let studyPostCount = 0;
  let capturedToken: string | null = null;
  let createdStudyId: string | null = null;

  page.on('request', request => {
    if (request.url().includes('/api/studies') && request.method() === 'POST') {
      studyPostCount++;
      const auth = request.headers()['authorization'];
      if (auth && auth.startsWith('Bearer ')) {
        capturedToken = auth.slice(7);
      }
    }
  });

  // Isolar de dependências externas como script Google
  await page.route('https://accounts.google.com/**', route => route.abort());

  const email = `reader-${randomUUID()}@example.test`;
  const password = 'Uma palavra-passe de teste segura!';

  // 1. Acesso inicial e registro de conta técnica
  await page.goto('/');
  await page.getByRole('button', { name: /Entrar na conta|Gerir conta/ }).click();
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Palavra-passe', { exact: true }).fill(password);
  await page.getByLabel('Confirmar palavra-passe').fill(password);
  await page.getByRole('button', { name: 'Criar conta e entrar' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();

  // 2. Navegar para Estudo Estruturado e Gerar Estudo Real GEN 1:1
  await page.getByRole('button', { name: 'Estudo Estruturado', exact: true }).click();
  await page.getByLabel('Referência do estudo').fill('GEN 1:1');

  const studyPromise = page.waitForResponse(
    response => response.url().includes('/api/studies') && response.request().method() === 'POST',
    { timeout: 240000 }
  );

  await page.getByRole('button', { name: 'Gerar Estudo' }).click();
  const studyResponse = await studyPromise;
  expect(studyResponse.status()).toBe(201);
  const studyData = await studyResponse.json();
  createdStudyId = studyData.id;
  expect(studyData.version).toBe(1);
  expect(studyData.reading).toBeDefined();
  expect(studyData.reading.answers).toHaveLength(6);

  // 3. Verificar as seis perguntas previstas no contrato atual.
  await expect(page.getByRole('heading', { name: 'Estudo pelas seis perguntas' })).toBeVisible();
  const expectedQuestions = [
    '1. Quem escreveu?',
    '2. Qual é o contexto?',
    '3. O que o texto quer transmitir?',
    '4. O que aprendo sobre Deus?',
    '5. O que aprendo sobre o ser humano?',
    '6. Como posso aplicar na minha vida?',
  ];
  for (const q of expectedQuestions) {
    await expect(page.getByRole('heading', { name: q })).toBeVisible();
  }

  // 4. Abrir base bíblica da primeira resposta e verificar citações
  const baseBiblica = page.locator('summary', { hasText: 'Ler base bíblica: GEN 1:' }).first();
  await expect(baseBiblica).toBeVisible();
  await baseBiblica.click();
  await expect(page.locator('blockquote').first()).toBeVisible();

  // 5. Verificar ausência de overflow horizontal e capturar screenshot desktop 1366x768
  await page.setViewportSize({ width: 1366, height: 768 });
  const hasHorizontalScrollDesktop = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(hasHorizontalScrollDesktop).toBe(false);
  await page.screenshot({ path: desktopScreenshot, fullPage: true });

  // 6. Redimensionar para mobile 375x667 no MESMO estudo (sem 2ª geração), verificar overflow e capturar screenshot mobile
  await page.setViewportSize({ width: 375, height: 667 });
  const hasHorizontalScrollMobile = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(hasHorizontalScrollMobile).toBe(false);
  await page.screenshot({ path: mobileScreenshot, fullPage: true });

  // 7. Reabrir Histórico & Workspace e o estudo guardado
  // No viewport mobile (375px), o menu precisa ser aberto pelo botão "Abrir Menu"
  await page.getByRole('button', { name: 'Abrir Menu' }).click();
  await page.getByRole('button', { name: 'Histórico & Workspace', exact: true }).click();

  // Na aba Estudos Recentes, abrir o estudo recém-criado
  await expect(page.getByText('GEN 1:1', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Abrir', exact: true }).first().click();

  // Confirmar que as respostas persistem após recarregar do workspace
  await expect(page.getByRole('heading', { name: 'Estudo pelas seis perguntas' })).toBeVisible();
  for (const q of expectedQuestions) {
    await expect(page.getByRole('heading', { name: q })).toBeVisible();
  }

  // 8. Opcionalmente consultar versão 1 diretamente via GET com token capturado
  expect(capturedToken).toBeTruthy();
  const getStudyResponse = await page.request.get(`/api/studies/${createdStudyId}?version=1`, {
    headers: { Authorization: `Bearer ${capturedToken}` },
  });
  expect(getStudyResponse.status()).toBe(200);
  const fetchedStudy = await getStudyResponse.json();
  expect(fetchedStudy.id).toBe(createdStudyId);
  expect(fetchedStudy.version).toBe(1);
  expect(fetchedStudy.reading.answers).toHaveLength(6);

  // 9. Assegurar que exatamente 1 POST de geração de estudo ocorreu
  expect(studyPostCount).toBe(1);
});
