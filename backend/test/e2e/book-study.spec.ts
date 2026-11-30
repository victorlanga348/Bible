import { readFileSync } from 'node:fs';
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
import {
  STUDY_READING,
  type StudyReadingPort,
  type CanonicalStudyContent,
} from '../../src/modules/study/application/ports';
import { StudyGenerationUnavailableError } from '../../src/modules/study/application/errors';
import { cleanCanon, seedCanon, canonSnapshot } from '../helpers/canon';
import { Book } from '../../src/modules/biblical-canon/domain/book';
import { Chapter } from '../../src/modules/biblical-canon/domain/chapter';
import type { CanonSnapshot, VerseRow } from '../../src/modules/biblical-canon/application/ports';
import { cleanSourceTestData, openSourceTestDatabase, seedCuratedSource } from '../helpers/source-library';
import { cleanStudyTestData } from '../helpers/study-database';
import { seedPassageLink } from '../helpers/passage-links';
import type {
  BookStudyReading,
  BookStudyReference,
  CanonicalBookStudyContent,
} from '../unit/book-study.spec';

const jonahFixture = JSON.parse(
  readFileSync('test/fixtures/biblical-canon/porbr2018/jonah-book.json', 'utf8')
) as {
  translationId: string;
  bookCode: string;
  bookName: string;
  chapters: Array<{ number: number; verses: Array<{ number: number; text: string }> }>;
  attribution: string;
  licenseUrl: string;
};

const mockJonahReading: BookStudyReading = {
  context: {
    bookName: jonahFixture.bookName,
    chapters: jonahFixture.chapters.map(c => ({
      number: c.number,
      verses: c.verses.map(v => ({ number: v.number, text: v.text })),
    })),
    attribution: jonahFixture.attribution,
    licenseUrl: jonahFixture.licenseUrl,
  },
  answers: [
    {
      kind: 'authorship',
      text: 'O livro de Jonas não identifica explicitamente o autor humano no texto preservado.',
      references: [],
    },
    {
      kind: 'context',
      text: 'Jonas viveu sob Jeroboão II e foi enviado à capital da Assíria, Nínive.',
      references: [
        { chapter: 1, verse: 1 },
        { chapter: 1, verse: 2 },
      ],
    },
    {
      kind: 'meaning',
      text: 'A graça de Deus alcança até os povos mais distantes e violentos quando há arrependimento.',
      references: [
        { chapter: 4, verse: 2 },
        { chapter: 4, verse: 11 },
      ],
    },
    {
      kind: 'god',
      text: 'Deus é soberano sobre mares, peixes e plantas, e tem compaixão de todas as criaturas.',
      references: [
        { chapter: 4, verse: 2 },
        { chapter: 4, verse: 11 },
      ],
    },
    {
      kind: 'humanity',
      text: 'O ser humano pode experimentar o livramento divino e ainda assim resistir à misericórdia com o próximo.',
      references: [{ chapter: 4, verse: 1 }],
    },
    {
      kind: 'application',
      text: 'Não reter o anúncio do perdão nem limitar a compaixão aos nossos semelhantes.',
      references: [
        { chapter: 3, verse: 5 },
        { chapter: 4, verse: 11 },
      ],
    },
  ],
  outline: [
    {
      fromChapter: 1,
      toChapter: 2,
      title: 'A desobediência e a oração do profeta',
      text: 'Jonas foge para Társis, enfrenta o temporal no mar e ora nas entranhas do peixe.',
      references: [
        { chapter: 1, verse: 1 },
        { chapter: 2, verse: 10 },
      ],
    },
    {
      fromChapter: 3,
      toChapter: 4,
      title: 'A proclamação em Nínive e a repreensão de Deus',
      text: 'Nínive arrepende-se, Jonas se revolta com o perdão concedido e Deus questiona a sua falta de misericórdia.',
      references: [
        { chapter: 3, verse: 4 },
        { chapter: 4, verse: 11 },
      ],
    },
  ],
  modelId: 'baidu/ernie-5.5-flash-preview:free',
  promptVersion: 'book-study-v1',
};

function jonahSnapshot(): CanonSnapshot {
  const baseSnap = canonSnapshot();
  const jonahBook = new Book({
    code: 'JON',
    name: 'Jonas',
    order: 32,
    translationId: 'porbr2018',
  });
  const jonahChapters = [1, 2, 3, 4].map(n => {
    return new Chapter({
      bookCode: 'JON',
      number: n,
      translationId: 'porbr2018',
    });
  });
  const jonahVerses: VerseRow[] = [];
  for (const ch of jonahFixture.chapters) {
    for (const v of ch.verses) {
      jonahVerses.push({
        bookCode: 'JON',
        chapter: ch.number,
        number: v.number,
        text: v.text,
      });
    }
  }
  return {
    translation: baseSnap.translation,
    books: [...baseSnap.books, jonahBook],
    chapters: [...baseSnap.chapters, ...jonahChapters],
    verses: [...baseSnap.verses, ...jonahVerses],
  };
}

describe('Book Study HTTP e2e via real Nest, Supertest and PostgreSQL test (S10-T009)', () => {
  const secret = 'book-study-e2e-test-secret-2026-s10-t009';
  let app: INestApplication;
  let database: Database;
  let owner: string;
  let other: string;

  let mockReadingPort: StudyReadingPort & {
    generateBook?: (canon: CanonicalBookStudyContent) => Promise<BookStudyReading>;
  } = {
    generate: async () => {
      throw new Error('generate should not be called for book studies');
    },
    generateBook: async () => mockJonahReading,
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
            generateBook: (canon: CanonicalBookStudyContent) =>
              mockReadingPort.generateBook ? mockReadingPort.generateBook(canon) : Promise.reject(new StudyGenerationUnavailableError()),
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
    owner = await tokens.issue('owner-a');
    other = await tokens.issue('owner-b');
  });

  beforeEach(async () => {
    await cleanStudyTestData(database);
    await cleanSourceTestData(database);
    await cleanCanon(database);
    await seedCanon(database, jonahSnapshot());
    await seedCuratedSource(database);
    await seedPassageLink(database);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) {
      try {
        await cleanStudyTestData(database);
        await cleanSourceTestData(database);
        await cleanCanon(database);
      } finally {
        await database.onModuleDestroy();
      }
    }
  });

  it('POST /studies with reference "JON" and guided: true creates a book study with 201', async () => {
    const response = await request(app.getHttpServer())
      .post('/studies')
      .set('Authorization', `Bearer ${owner}`)
      .send({
        translationId: 'porbr2018',
        reference: 'JON',
        guided: true,
      });

    expect(response.status).toBe(201);
    const body = response.body as {
      id: string;
      version: number;
      reference: BookStudyReference;
      bookReading?: BookStudyReading;
    };

    expect(body.reference.scope).toBe('book');
    expect(body.reference.bookCode).toBe('JON');
    expect(body.reference.normalized).toBe('JON');
    expect(body.reference.chapter).toBe(1);
    expect(body.reference.fromVerse).toBe(1);
    expect(body.reference.toVerse).toBe(17);

    expect(body.bookReading).toBeDefined();
    expect(body.bookReading?.context.bookName).toBe('Jonas');
    expect(body.bookReading?.context.chapters).toHaveLength(4);
    expect(body.bookReading?.answers).toHaveLength(6);
    expect(body.bookReading?.outline).toHaveLength(2);

    // Outline covers 1..4 without gaps
    expect(body.bookReading?.outline[0]?.fromChapter).toBe(1);
    expect(body.bookReading?.outline[0]?.toChapter).toBe(2);
    expect(body.bookReading?.outline[1]?.fromChapter).toBe(3);
    expect(body.bookReading?.outline[1]?.toChapter).toBe(4);
  });

  it('GET /studies/:id returns the persisted book study with bookReading and outline', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/studies')
      .set('Authorization', `Bearer ${owner}`)
      .send({
        translationId: 'porbr2018',
        reference: 'JON',
        guided: true,
      });

    expect(createRes.status).toBe(201);
    const studyId = (createRes.body as { id: string }).id;

    const getRes = await request(app.getHttpServer())
      .get(`/studies/${studyId}`)
      .set('Authorization', `Bearer ${owner}`);

    expect(getRes.status).toBe(200);
    const body = getRes.body as {
      reference: BookStudyReference;
      bookReading?: BookStudyReading;
    };

    expect(body.reference.scope).toBe('book');
    expect(body.reference.normalized).toBe('JON');
    expect(body.bookReading?.context.chapters).toHaveLength(4);
    expect(body.bookReading?.answers).toHaveLength(6);
    expect(body.bookReading?.outline).toHaveLength(2);
  });

  it('POST /studies/:id/versions revises the book study to version 2 maintaining scope "book"', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/studies')
      .set('Authorization', `Bearer ${owner}`)
      .send({
        translationId: 'porbr2018',
        reference: 'JON',
        guided: true,
      });

    const studyId = (createRes.body as { id: string }).id;

    const reviseRes = await request(app.getHttpServer())
      .post(`/studies/${studyId}/versions`)
      .set('Authorization', `Bearer ${owner}`)
      .send({
        expectedVersion: 1,
        guided: true,
      });

    expect(reviseRes.status).toBe(201);
    const body = reviseRes.body as {
      version: number;
      reference: BookStudyReference;
      bookReading?: BookStudyReading;
    };

    expect(body.version).toBe(2);
    expect(body.reference.scope).toBe('book');
    expect(body.reference.normalized).toBe('JON');
    expect(body.bookReading?.context.chapters).toHaveLength(4);
  });

  it('returns 503 STUDY_GENERATION_UNAVAILABLE when reading generation fails and rolls back', async () => {
    const failingPort: StudyReadingPort & { generateBook?: () => Promise<never> } = {
      generate: async () => { throw new Error(); },
      generateBook: async () => {
        throw new StudyGenerationUnavailableError();
      },
    };
    mockReadingPort = failingPort;

    const response = await request(app.getHttpServer())
      .post('/studies')
      .set('Authorization', `Bearer ${owner}`)
      .send({
        translationId: 'porbr2018',
        reference: 'JON',
        guided: true,
      });

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      error: {
        code: 'STUDY_GENERATION_UNAVAILABLE',
        message: 'Não foi possível gerar as seis respostas. O serviço de estudo está indisponível; tenta novamente.',
      },
    });

    // Restore mock port for other tests
    mockReadingPort = {
      generate: async () => { throw new Error(); },
      generateBook: async () => mockJonahReading,
    };
  });

  it('rejects unauthorized access: user without token gets 401, other user gets 404', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/studies')
      .set('Authorization', `Bearer ${owner}`)
      .send({
        translationId: 'porbr2018',
        reference: 'JON',
        guided: true,
      });

    const studyId = (createRes.body as { id: string }).id;

    // Unauthenticated
    const noAuth = await request(app.getHttpServer()).get(`/studies/${studyId}`);
    expect(noAuth.status).toBe(401);

    // Other user
    const otherAuth = await request(app.getHttpServer())
      .get(`/studies/${studyId}`)
      .set('Authorization', `Bearer ${other}`);
    expect(otherAuth.status).toBe(404);
  });
});
