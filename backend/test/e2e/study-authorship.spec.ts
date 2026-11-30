import { readFileSync } from 'node:fs';
import { Global, Module, StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { parseRuntimeConfig } from '../../src/config/runtime-config';
import { DatabaseModule } from '../../src/infrastructure/database.module';
import type { Database } from '../../src/infrastructure/database';
import { AccessModule } from '../../src/infrastructure/access.module';
import { LocalAccessTokens } from '../../src/infrastructure/access-token';
import { StudyModule } from '../../src/modules/study/module';
import { StudyLibrary } from '../../src/modules/study/application/study-library';
import { PrismaStudyRepository } from '../../src/modules/study/infrastructure/prisma-study-repository';
import { CuratedBookAuthorship } from '../../src/modules/study/infrastructure/curated-book-authorship';
import { STUDY_READING, type StudyReadingPort } from '../../src/modules/study/application/ports';
import { ErrorFilter } from '../../src/presentation/error.filter';
import { cleanStudyTestData } from '../helpers/study-database';
import { openSourceTestDatabase } from '../helpers/source-library';
import { studyContent } from '../helpers/study';
import type { StudyContent, StudyReading } from '../../src/modules/study/domain/study';
import type { BookChapter } from '../../src/modules/study/domain/book-reading';
import { bookOutlineRanges } from '../../src/infrastructure/book-study-prompt';

const fixture = JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/numbers-book.json', 'utf8')) as {
  chapters: BookChapter[];
};
const chapters = fixture.chapters;
const kinds = ['authorship', 'context', 'meaning', 'god', 'humanity', 'application'] as const;
const oldAnswer = 'O texto fornecido não identifica explicitamente um autor do conjunto.';
const expected = new CuratedBookAuthorship().find('NUM')!;

function historical(book: boolean): StudyContent {
  const base = studyContent();
  const reading: StudyReading = {
    context: { ...base.passage, verses: [chapters[0]!.verses[0]!] },
    answers: kinds.map(kind => ({ kind, text: kind === 'authorship' ? oldAnswer : `Technical historical answer: ${kind}.`, verseNumbers: kind === 'authorship' ? [] : [1] })),
    modelId: 'technical-history', promptVersion: 'historical-before-authorship-fix',
  };
  return { ...base, evidence: [], interpretations: [], sections: base.sections.map(section => ({ ...section, status: 'insufficient-evidence', evidenceIds: [] })),
    reference: { translationId: 'porbr2018', bookCode: 'NUM', chapter: 1, fromVerse: 1,
      toVerse: book ? chapters[0]!.verses.length : 1, normalized: book ? 'NUM' : 'NUM 1:1', ...(book ? { scope: 'book' as const } : {}) },
    passage: { ...base.passage, verses: book ? chapters[0]!.verses : [chapters[0]!.verses[0]!] },
    ...(book ? { bookReading: {
      context: { ...base.passage, bookName: 'Números', chapters },
      answers: kinds.map(kind => ({ kind, text: kind === 'authorship' ? oldAnswer : `Technical historical answer: ${kind}.`, references: kind === 'authorship' ? [] : [{ chapter: 1, verse: 1 }] })),
      outline: bookOutlineRanges(chapters.length).map(range => ({ ...range, title: 'Technical historical block', text: 'Controlled transport fixture.', references: [{ chapter: range.toChapter, verse: 1 }] })),
      modelId: 'technical-history', promptVersion: 'historical-before-authorship-fix',
    } } : { reading }),
  };
}

describe('Authorship correction through real Nest and PostgreSQL', () => {
  let database: Database;
  let app: INestApplication;
  let token: string;
  const inference = jest.fn(async () => { throw new Error('No inference permitted for authorship reads'); });
  const secret = 'authorship-technical-test-secret-2026';

  beforeAll(async () => {
    database = await openSourceTestDatabase();
    const config = parseRuntimeConfig(process.env);
    @Global()
    @Module({ providers: [{ provide: STUDY_READING, useValue: { generate: inference, generateBook: inference } satisfies StudyReadingPort }], exports: [STUDY_READING] })
    class ReadingDoubleModule {}
    @Module({ imports: [DatabaseModule.register(config.databaseUrl), AccessModule.register(secret), ReadingDoubleModule, StudyModule] })
    class TestModule {}
    app = await NestFactory.create(TestModule, { logger: false, abortOnError: false });
    app.useGlobalFilters(new ErrorFilter()); app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    token = await new LocalAccessTokens(secret).issue('authorship-test-owner');
  });
  beforeEach(async () => { inference.mockClear(); await cleanStudyTestData(database); });
  afterAll(async () => {
    try { await app?.close(); }
    finally { try { if (database) await cleanStudyTestData(database); } finally { await database?.onModuleDestroy(); } }
  });

  it.each([false, true])('corrects the view of a stored Numbers study (whole book=%s) without changing JSONB or generating a reply', async book => {
    const store = new PrismaStudyRepository(database);
    const stored = await store.create('authorship-test-owner', historical(book));
    const where = { studyId_number: { studyId: stored.id, number: 1n } };
    const before = await database.client.studyVersion.findUniqueOrThrow({ where });
    const response = await request(app.getHttpServer()).get(`/studies/${stored.id}?version=1`).set('Authorization', `Bearer ${token}`).expect(200);
    expect(response.body.authorship).toEqual(expected);
    const reading = book ? response.body.bookReading : response.body.reading;
    expect(reading.answers[0].text).toBe(expected.summary);
    expect(reading.answers[0][book ? 'references' : 'verseNumbers']).toEqual([]);
    expect(response.body.version).toBe(1);
    const after = await database.client.studyVersion.findUniqueOrThrow({ where });
    expect(after).toEqual(before);
    expect((after.document as unknown as StudyContent)[book ? 'bookReading' : 'reading']!.answers[0]!.text).toBe(oldAnswer);
    expect(inference).not.toHaveBeenCalled();
    await request(app.getHttpServer()).get(`/studies/${stored.id}`).expect(401);
    const other = await new LocalAccessTokens(secret).issue('authorship-other-owner');
    await request(app.getHttpServer()).get(`/studies/${stored.id}`).set('Authorization', `Bearer ${other}`).expect(404);
  });

  it('keeps corrected authorship when creating a version without losing the historical document', async () => {
    const old = historical(false);
    const store = new PrismaStudyRepository(database);
    const stored = await store.create('authorship-test-owner', old);
    const actual = app.get(StudyLibrary);
    // This technical builder isolates versioning from AI; persistence/delivery
    // use the production module, catalog and actual PostgreSQL repository.
    const library = new StudyLibrary({ execute: async () => old }, store,
      { collect: async () => ({ evidence: [], comparison: '', limitations: [] }), availability: async () => ({}) }, new CuratedBookAuthorship());
    const revised = await library.revise('authorship-test-owner', stored.id, 1, true);
    expect(revised.version).toBe(2);
    const saved = await store.find('authorship-test-owner', stored.id, 2);
    expect(saved!.content.reading!.answers[0]!.text).toBe(expected.summary);
    expect((await store.find('authorship-test-owner', stored.id, 1))!.content.reading!.answers[0]!.text).toBe(oldAnswer);
    expect((await actual.read('authorship-test-owner', stored.id, 1)).reading!.answers[0]!.text).toBe(expected.summary);
    expect(inference).not.toHaveBeenCalled();
  });

  it('adds the editorial question to an actual five-answer historical document without updating its JSONB', async () => {
    const content = historical(false);
    const legacy = { ...content, reading: { ...content.reading!, answers: content.reading!.answers.slice(1) } };
    const store = new PrismaStudyRepository(database);
    const stored = await store.create('authorship-test-owner', legacy);
    const response = await request(app.getHttpServer()).get(`/studies/${stored.id}`).set('Authorization', `Bearer ${token}`).expect(200);
    expect(response.body.reading.answers[0].text).toBe(expected.summary);
    expect(response.body.reading.answers.slice(1)).toEqual(legacy.reading.answers);
    expect((await store.find('authorship-test-owner', stored.id, 1))!.content.reading!.answers).toEqual(legacy.reading.answers);
    expect(inference).not.toHaveBeenCalled();
  });
});
