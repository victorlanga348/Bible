import { readFileSync } from 'node:fs';
import { Global, Module, StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { DatabaseModule } from '../../src/infrastructure/database.module';
import type { Database } from '../../src/infrastructure/database';
import { AccessModule } from '../../src/infrastructure/access.module';
import { LocalAccessTokens } from '../../src/infrastructure/access-token';
import { parseRuntimeConfig } from '../../src/config/runtime-config';
import { StudyModule } from '../../src/modules/study/module';
import { PrismaStudyRepository } from '../../src/modules/study/infrastructure/prisma-study-repository';
import { STUDY_QUESTIONS } from '../../src/modules/study/application/ports';
import { StudyGenerationQuotaError } from '../../src/modules/study/application/errors';
import { ErrorFilter } from '../../src/presentation/error.filter';
import { openSourceTestDatabase } from '../helpers/source-library';
import { cleanStudyTestData } from '../helpers/study-database';
import { studyContent } from '../helpers/study';
import { bookOutlineRanges } from '../../src/infrastructure/book-study-prompt';
import type { BookChapter } from '../../src/modules/study/domain/book-reading';
import type { StudyContent } from '../../src/modules/study/domain/study';

const chapters = (JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/numbers-book.json', 'utf8')) as { chapters: BookChapter[] }).chapters;
const base = studyContent();
const content: StudyContent = { ...base, reference: { ...base.reference, bookCode: 'NUM', normalized: 'NUM', scope: 'book', chapter: 1, fromVerse: 1, toVerse: chapters[0]!.verses.length },
  passage: { ...base.passage, verses: chapters[0]!.verses }, evidence: [], interpretations: [], sections: base.sections.map(section => ({ ...section, status: 'insufficient-evidence', evidenceIds: [] })),
  bookReading: { context: { ...base.passage, bookName: 'Números', chapters },
    answers: (['authorship', 'context', 'meaning', 'god', 'humanity', 'application'] as const).map(kind => ({ kind, text: `Technical fixture: ${kind}`, references: kind === 'authorship' ? [] : [{ chapter: 1, verse: 1 }] })),
    outline: bookOutlineRanges(chapters.length).map(range => ({ ...range, title: 'Technical block', text: 'Transport fixture.', references: [{ chapter: range.toChapter, verse: 1 }] })), modelId: 'technical-double', promptVersion: 'technical-v1' },
};

describe('Whole-book questions over real HTTP and PostgreSQL', () => {
  let database: Database, app: INestApplication, token: string;
  const answer = jest.fn(async () => ({ text: 'Technical provider answer, not a real inference.', basis: 'scripture', references: [{ chapter: 36, verse: 13 }], modelId: 'technical-double', promptVersion: 'question-v1' }));
  const secret = 'study-questions-technical-secret-2026';
  beforeAll(async () => {
    database = await openSourceTestDatabase();
    const config = parseRuntimeConfig(process.env);
    @Global() @Module({ providers: [{ provide: STUDY_QUESTIONS, useValue: { answer } }], exports: [STUDY_QUESTIONS] }) class QuestionDoubleModule {}
    @Module({ imports: [DatabaseModule.register(config.databaseUrl), AccessModule.register(secret), QuestionDoubleModule, StudyModule] }) class TestModule {}
    app = await NestFactory.create(TestModule, { logger: false, abortOnError: false });
    app.useGlobalFilters(new ErrorFilter()); app.useGlobalPipes(new StandardSchemaValidationPipe()); await app.init();
    token = await new LocalAccessTokens(secret).issue('question-test-owner');
  });
  beforeEach(async () => { await cleanStudyTestData(database); answer.mockClear(); });
  afterAll(async () => { try { await app?.close(); } finally { try { if (database) await cleanStudyTestData(database); } finally { await database?.onModuleDestroy(); } } });

  it('answers from Numbers36/1288 while preserving the study document/version and ownership', async () => {
    const stored = await new PrismaStudyRepository(database).create('question-test-owner', content);
    const where = { studyId_number: { studyId: stored.id, number: 1n } };
    const before = await database.client.studyVersion.findUniqueOrThrow({ where });
    const response = await request(app.getHttpServer()).post(`/studies/${stored.id}/questions`).set('Authorization', `Bearer ${token}`).send({ studyVersion: 1, question: 'O que acontece no final?' }).expect(201);
    expect(response.body.references).toEqual([{ chapter: 36, verse: 13, text: chapters[35]!.verses.at(-1)!.text }]);
    expect((answer.mock.calls[0] as unknown as [{ chapters: BookChapter[] }])[0].chapters.flatMap(chapter => chapter.verses)).toHaveLength(1288);
    expect(await database.client.studyVersion.findUniqueOrThrow({ where })).toEqual(before);
    await request(app.getHttpServer()).post(`/studies/${stored.id}/questions`).send({ studyVersion: 1, question: 'Pergunta?' }).expect(401);
    const other = await new LocalAccessTokens(secret).issue('other-question-owner');
    await request(app.getHttpServer()).post(`/studies/${stored.id}/questions`).set('Authorization', `Bearer ${other}`).send({ studyVersion: 1, question: 'Pergunta?' }).expect(404);
    await request(app.getHttpServer()).post(`/studies/${stored.id}/questions`).set('Authorization', `Bearer ${token}`).send({ studyVersion: 2, question: 'Pergunta?' }).expect(404);
    expect(answer).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid input and reports quota errors without losing or regenerating the study', async () => {
    const stored = await new PrismaStudyRepository(database).create('question-test-owner', content);
    for (const body of [{ studyVersion: 0, question: 'Pergunta?' }, { studyVersion: 1, question: 'á'.repeat(251) }, { studyVersion: 1, question: 'Pergunta?', ownerId: 'other-owner' }]) {
      await request(app.getHttpServer()).post(`/studies/${stored.id}/questions`).set('Authorization', `Bearer ${token}`).send(body).expect(400);
    }
    expect(answer).not.toHaveBeenCalled();
    answer.mockRejectedValueOnce(new StudyGenerationQuotaError());
    await request(app.getHttpServer()).post(`/studies/${stored.id}/questions`).set('Authorization', `Bearer ${token}`).send({ studyVersion: 1, question: 'Pergunta?' }).expect(429);
    expect(await database.client.studyVersion.count({ where: { studyId: stored.id } })).toBe(1);
  });
});
