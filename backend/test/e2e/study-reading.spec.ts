import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { Global, Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { parseRuntimeConfig } from '../../src/config/runtime-config';
import { LocalAccessTokens } from '../../src/infrastructure/access-token';
import type { Database } from '../../src/infrastructure/database';
import { DatabaseModule } from '../../src/infrastructure/database.module';
import { AccessModule } from '../../src/infrastructure/access.module';
import { BiblicalCanonModule } from '../../src/modules/biblical-canon/module';
import { SourceLibraryModule } from '../../src/modules/source-library/module';
import { StudyModule } from '../../src/modules/study/module';
import { ErrorFilter } from '../../src/presentation/error.filter';
import { STUDY_READING, type StudyReadingPort, type CanonicalStudyContent } from '../../src/modules/study/application/ports';
import {
  StudyGenerationUnavailableError,
  StudyGenerationInputError,
  StudyGenerationSetupError,
  StudyGenerationQuotaError,
  StudyGenerationBusyError,
} from '../../src/modules/study/application/errors';
import type { StudyReading, ReadingAnswer } from '../../src/modules/study/domain/study';
import { cleanCanon, seedCanon } from '../helpers/canon';
import { cleanSourceTestData, openSourceTestDatabase, seedCuratedSource } from '../helpers/source-library';
import { cleanStudyTestData } from '../helpers/study-database';
import { seedPassageLink } from '../helpers/passage-links';

describe('Study reading HTTP e2e via real Nest, Supertest and PostgreSQL test (S10-T008)', () => {
  const secret = 'study-reading-e2e-test-secret-2026';
  let app: INestApplication;
  let database: Database;
  let owner: string;
  let other: string;

  const validSixReading: StudyReading = {
    context: {
      verses: [{ number: 1, text: 'No princípio criou Deus os céus e a terra. ' }],
      attribution: 'Bíblia Livre (BLIVRE), copyright © 2018 Diego Santos, Mario Sérgio e Marco Teles. https://ebible.org/porbr2018/ . CC BY 4.0. Aviso editorial 2022-03-08; snapshot identificado pelo SHA-256 da fonte.',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    },
    answers: [
      { kind: 'authorship' as unknown as ReadingAnswer['kind'], text: 'O livro de Gênesis não contém identificação explícita do autor no texto fornecido.', verseNumbers: [] },
      { kind: 'context', text: 'Contexto histórico e literário de Gênesis.', verseNumbers: [1] },
      { kind: 'meaning', text: 'Significado da criação a partir do nada.', verseNumbers: [1] },
      { kind: 'god', text: 'Deus é o Criador soberano de tudo.', verseNumbers: [1] },
      { kind: 'humanity', text: 'A humanidade é criatura sob o governo de Deus.', verseNumbers: [1] },
      { kind: 'application', text: 'Reconhecer Deus em todas as áreas da vida.', verseNumbers: [1] },
    ] as unknown as ReadingAnswer[],
    modelId: 'test-model-v1',
    promptVersion: 'six-questions-openrouter-v7',
  };

  const validLegacyFiveReading: StudyReading = {
    context: {
      verses: [{ number: 1, text: 'No princípio criou Deus os céus e a terra. ' }],
      attribution: 'Bíblia Livre (BLIVRE), copyright © 2018 Diego Santos, Mario Sérgio e Marco Teles. https://ebible.org/porbr2018/ . CC BY 4.0. Aviso editorial 2022-03-08; snapshot identificado pelo SHA-256 da fonte.',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    },
    answers: [
      { kind: 'context', text: 'Contexto histórico e literário de Gênesis.', verseNumbers: [1] },
      { kind: 'meaning', text: 'Significado da criação a partir do nada.', verseNumbers: [1] },
      { kind: 'god', text: 'Deus é o Criador soberano de tudo.', verseNumbers: [1] },
      { kind: 'humanity', text: 'A humanidade é criatura sob o governo de Deus.', verseNumbers: [1] },
      { kind: 'application', text: 'Reconhecer Deus em todas as áreas da vida.', verseNumbers: [1] },
    ],
    modelId: 'test-model-v1',
    promptVersion: 'five-questions-v1',
  };

  let mockReadingPort: StudyReadingPort = {
    generate: async () => validSixReading,
  };

  beforeAll(async () => {
    database = await openSourceTestDatabase();
    const config = parseRuntimeConfig(process.env);

    @Global()
    @Module({
      providers: [
        {
          provide: STUDY_READING,
          useFactory: () => ({
            generate: (canon: CanonicalStudyContent) => mockReadingPort.generate(canon),
          }),
        },
      ],
      exports: [STUDY_READING],
    })
    class MockStudyReadingModule {}

    @Module({
      imports: [
        DatabaseModule.register(config.databaseUrl),
        AccessModule.register(secret),
        MockStudyReadingModule,
        BiblicalCanonModule,
        SourceLibraryModule,
        StudyModule,
      ],
    })
    class TestAppModule {}

    app = await NestFactory.create(TestAppModule, { logger: false, abortOnError: false });
    app.useGlobalFilters(new ErrorFilter());
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();

    const tokens = new LocalAccessTokens(secret);
    owner = await tokens.issue('owner-reading-a');
    other = await tokens.issue('owner-reading-b');
  });

  beforeEach(async () => {
    await cleanStudyTestData(database);
    await cleanSourceTestData(database);
    await cleanCanon(database);
    await seedCanon(database);
    await seedCuratedSource(database);
    await seedPassageLink(database);
    mockReadingPort = {
      generate: async () => validSixReading,
    };
  });

  afterAll(async () => {
    try {
      if (database) {
        await cleanStudyTestData(database);
        await cleanSourceTestData(database);
        await cleanCanon(database);
      }
    } finally {
      try {
        await app?.close();
      } finally {
        await database?.onModuleDestroy();
      }
    }
  });

  const error = (code: string, message: string) => ({ error: { code, message } });

  it('guided: true creates, persists and reads study with 6 answers reading, preserving legacy versions', async () => {
    // 1. Create with guided: true
    const createRes = await request(app.getHttpServer())
      .post('/studies')
      .auth(owner, { type: 'bearer' })
      .send({ translationId: 'porbr2018', reference: 'GEN 1:1', guided: true })
      .expect(201);

    expect(createRes.body).toHaveProperty('id');
    expect(createRes.body.version).toBe(1);
    expect(createRes.body.reading).toBeDefined();
    expect(createRes.body.reading.answers).toHaveLength(6);
    expect(createRes.body.reading.answers[0].kind).toBe('authorship');
    expect(createRes.body.reading.answers[0].verseNumbers).toEqual([]);
    expect(createRes.body.reading.answers[1].kind).toBe('context');
    expect(createRes.body.reading.answers[5].kind).toBe('application');
    expect(createRes.body.reading.modelId).toBe('test-model-v1');
    expect(createRes.body.reading.promptVersion).toBe('six-questions-openrouter-v7');

    const studyId = createRes.body.id;

    // 2. Read study back via GET /studies/:id
    const readRes = await request(app.getHttpServer())
      .get(`/studies/${studyId}`)
      .auth(owner, { type: 'bearer' })
      .expect(200);

    expect(readRes.body).toEqual(createRes.body);

    // 3. Revise with guided: false (legacy version preservation)
    const reviseRes = await request(app.getHttpServer())
      .post(`/studies/${studyId}/versions`)
      .auth(owner, { type: 'bearer' })
      .send({ expectedVersion: 1, guided: false })
      .expect(201);

    expect(reviseRes.body.version).toBe(2);
    expect(reviseRes.body.reading).toBeUndefined();

    // 4. Read version 1 (has 6 answers reading) and version 2 (no reading)
    const v1Res = await request(app.getHttpServer())
      .get(`/studies/${studyId}?version=1`)
      .auth(owner, { type: 'bearer' })
      .expect(200);
    expect(v1Res.body.reading).toBeDefined();
    expect(v1Res.body.reading.answers).toHaveLength(6);

    const v2Res = await request(app.getHttpServer())
      .get(`/studies/${studyId}?version=2`)
      .auth(owner, { type: 'bearer' })
      .expect(200);
    expect(v2Res.body.reading).toBeUndefined();

    // 5. Revise again with guided: true
    const reviseV3 = await request(app.getHttpServer())
      .post(`/studies/${studyId}/versions`)
      .auth(owner, { type: 'bearer' })
      .send({ expectedVersion: 2, guided: true })
      .expect(201);
    expect(reviseV3.body.version).toBe(3);
    expect(reviseV3.body.reading).toBeDefined();
    expect(reviseV3.body.reading.answers).toHaveLength(6);
  });

  it('adds curated authorship to the five legacy answers while preserving their content', async () => {
    mockReadingPort = {
      generate: async () => validLegacyFiveReading,
    };

    const createRes = await request(app.getHttpServer())
      .post('/studies')
      .auth(owner, { type: 'bearer' })
      .send({ translationId: 'porbr2018', reference: 'GEN 1:1', guided: true })
      .expect(201);

    expect(createRes.body.reading).toBeDefined();
    expect(createRes.body.reading.answers).toHaveLength(6);
    expect(createRes.body.reading.answers[0].kind).toBe('authorship');
    expect(createRes.body.reading.answers[0].text).toMatch(/^Moisés/);
    expect(createRes.body.reading.answers.slice(1)).toEqual(validLegacyFiveReading.answers);

    const readRes = await request(app.getHttpServer())
      .get(`/studies/${createRes.body.id}`)
      .auth(owner, { type: 'bearer' })
      .expect(200);

    expect(readRes.body.reading.answers).toHaveLength(6);
    expect(readRes.body.reading.answers.slice(1)).toEqual(validLegacyFiveReading.answers);
  });

  it('returns 503 and rolls back without saving record when study reading model is unavailable or invalid', async () => {
    mockReadingPort = {
      generate: async () => {
        throw new StudyGenerationUnavailableError();
      },
    };

    const res = await request(app.getHttpServer())
      .post('/studies')
      .auth(owner, { type: 'bearer' })
      .send({ translationId: 'porbr2018', reference: 'GEN 1:1', guided: true })
      .expect(503);

    expect(res.body).toEqual(
      error('STUDY_GENERATION_UNAVAILABLE', 'Não foi possível gerar as seis respostas. O serviço de estudo está indisponível; tenta novamente.')
    );

    // Verify nothing saved in DB
    const count = await database.client.studyRecord.count();
    expect(count).toBe(0);
  });

  it('maps StudyGenerationSetupError to 503 STUDY_SETUP_REQUIRED preserving auth session and without persisting partial study', async () => {
    mockReadingPort = {
      generate: async () => {
        throw new StudyGenerationSetupError();
      },
    };

    const res = await request(app.getHttpServer())
      .post('/studies')
      .auth(owner, { type: 'bearer' })
      .send({ translationId: 'porbr2018', reference: 'GEN 1:1', guided: true })
      .expect(503);

    expect(res.body).toEqual(
      error('STUDY_SETUP_REQUIRED', 'Configura a chave gratuita do OpenRouter neste computador para gerar o estudo.')
    );

    expect(await database.client.studyRecord.count()).toBe(0);

    await request(app.getHttpServer())
      .post('/studies')
      .auth(owner, { type: 'bearer' })
      .send({})
      .expect(400);
  });

  it('maps StudyGenerationQuotaError to 429 STUDY_FREE_QUOTA preserving auth session and without persisting partial study', async () => {
    mockReadingPort = {
      generate: async () => {
        throw new StudyGenerationQuotaError();
      },
    };

    const res = await request(app.getHttpServer())
      .post('/studies')
      .auth(owner, { type: 'bearer' })
      .send({ translationId: 'porbr2018', reference: 'GEN 1:1', guided: true })
      .expect(429);

    expect(res.body).toEqual(
      error('STUDY_FREE_QUOTA', 'O serviço gratuito atingiu o limite temporário. Tenta mais tarde; não será usado um modelo pago.')
    );

    expect(await database.client.studyRecord.count()).toBe(0);

    await request(app.getHttpServer())
      .post('/studies')
      .auth(owner, { type: 'bearer' })
      .send({})
      .expect(400);
  });

  it.each([
    { kind: 'provider', status: 503, code: 'STUDY_PROVIDER_BUSY' },
    { kind: 'quota', status: 429, code: 'STUDY_FREE_QUOTA' },
  ])('preserves a safe Retry-After for $kind failures through the real HTTP pipeline', async ({ kind, status, code }) => {
    mockReadingPort = { generate: async () => {
      const failure = kind === 'provider' ? new StudyGenerationBusyError('PRIVATE_PROVIDER_MESSAGE') : new StudyGenerationQuotaError('PRIVATE_PROVIDER_MESSAGE');
      failure.retryAfterSeconds = 30; throw failure;
    } };
    const response = await request(app.getHttpServer()).post('/studies').auth(owner, { type: 'bearer' })
      .send({ translationId: 'porbr2018', reference: 'GEN 1:1', guided: true }).expect(status);
    expect(response.headers['retry-after']).toBe('30');
    expect(response.body.error.code).toBe(code);
    expect(JSON.stringify(response.body)).not.toContain('PRIVATE_PROVIDER_MESSAGE');
    expect(await database.client.studyRecord.count()).toBe(0);
    await request(app.getHttpServer()).post('/studies').auth(owner, { type: 'bearer' }).send({}).expect(400);
  });

  it('returns 400 when input passage is too long for study generation', async () => {
    mockReadingPort = {
      generate: async () => {
        throw new StudyGenerationInputError();
      },
    };

    const res = await request(app.getHttpServer())
      .post('/studies')
      .auth(owner, { type: 'bearer' })
      .send({ translationId: 'porbr2018', reference: 'GEN 1:1', guided: true })
      .expect(400);

    expect(res.body).toEqual(
      error('STUDY_GENERATION_INPUT', 'A passagem é demasiado longa para o estudo local. Seleciona um versículo ou um trecho mais curto.')
    );
    expect(await database.client.studyRecord.count()).toBe(0);
  });

  it('isolates study reading access strictly by owner (404 for other owner)', async () => {
    const created = (
      await request(app.getHttpServer())
        .post('/studies')
        .auth(owner, { type: 'bearer' })
        .send({ translationId: 'porbr2018', reference: 'GEN 1:1', guided: true })
        .expect(201)
    ).body;

    await request(app.getHttpServer())
      .get(`/studies/${created.id}`)
      .auth(other, { type: 'bearer' })
      .expect(404);

    await request(app.getHttpServer())
      .post(`/studies/${created.id}/versions`)
      .auth(other, { type: 'bearer' })
      .send({ expectedVersion: 1, guided: true })
      .expect(404);
  });
});
