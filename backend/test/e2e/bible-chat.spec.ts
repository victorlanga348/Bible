import { Global, Module, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { configureTransport } from '../../src/app';
import { DatabaseModule } from '../../src/infrastructure/database.module';
import type { Database } from '../../src/infrastructure/database';
import { AccessModule } from '../../src/infrastructure/access.module';
import { LocalAccessTokens } from '../../src/infrastructure/access-token';
import { parseRuntimeConfig } from '../../src/config/runtime-config';
import { AiAssistantModule } from '../../src/modules/ai-assistant/module';
import { BIBLE_CHAT } from '../../src/modules/ai-assistant/application/bible-chat-ports';
import { PrismaStudyRepository } from '../../src/modules/study/infrastructure/prisma-study-repository';
import { StudyGenerationQuotaError, StudyGenerationBusyError, StudyGenerationSetupError, StudyBookCapacityError } from '../../src/modules/study/application/errors';
import type { BibleChatContext, BibleChatDraft } from '../../src/modules/ai-assistant/domain/bible-chat';
import { openCanonTestDatabase, cleanCanon, seedCanon, canonVerses } from '../helpers/canon';
import { cleanStudyTestData } from '../helpers/study-database';
import { studyContent } from '../helpers/study';
import { readFileSync } from 'node:fs';
import type { BookChapter } from '../../src/modules/study/domain/book-reading';
import type { StudyContent } from '../../src/modules/study/domain/study';
import { bookOutlineRanges } from '../../src/infrastructure/book-study-prompt';

describe('Bible chat over real Nest HTTP and independent PostgreSQL; explicit provider double', () => {
  let database: Database, app: INestApplication, token: string;
  const answerBible = jest.fn<Promise<BibleChatDraft>, [BibleChatContext]>(async () => ({ text: 'Technical inference double, not a real generated answer.', references: [{ bookCode: 'GEN', chapter: 1, verse: 1 }], modelId: 'technical-double', promptVersion: 'technical-v1' }));
  const secret = 'bible-chat-technical-secret-2026-12-01';
  beforeAll(async () => {
    database = await openCanonTestDatabase(); await cleanStudyTestData(database); await cleanCanon(database); await seedCanon(database);
    const config = parseRuntimeConfig(process.env);
    @Global() @Module({ providers: [{ provide: BIBLE_CHAT, useValue: { answerBible } }], exports: [BIBLE_CHAT] }) class ProviderDoubleModule {}
    @Module({ imports: [DatabaseModule.register(config.databaseUrl), AccessModule.register(secret), ProviderDoubleModule, AiAssistantModule.register(config)] }) class TestModule {}
    app = await NestFactory.create(TestModule, { logger: false, abortOnError: false }); configureTransport(app); await app.init();
    token = await new LocalAccessTokens(secret).issue('chat-owner');
  });
  beforeEach(async () => { await cleanStudyTestData(database); answerBible.mockClear(); });
  afterAll(async () => { try { await app?.close(); } finally { try { if (database) { await cleanStudyTestData(database); await cleanCanon(database); } } finally { await database?.onModuleDestroy(); } } });
  const post = () => request(app.getHttpServer()).post('/assistant/questions').set('Authorization', `Bearer ${token}`);
  it('answers without any study, carries history, and delivers the real canonical text rather than a model quotation', async () => {
    const history = [{ question: 'Technical earlier question', text: 'Technical earlier answer' }];
    const response = await post().send({ question: 'Como estudar a Bíblia? 📖\nPor onde começar?', history }).expect(201);
    expect(response.body.references).toEqual([{ bookCode: 'GEN', chapter: 1, verse: 1, text: canonVerses.find(v => v.bookCode === 'GEN' && v.chapter === 1 && v.number === 1)!.text }]);
    expect(response.body.study).toBeUndefined(); expect(answerBible.mock.calls[0]![0]).toEqual({ question: 'Como estudar a Bíblia? 📖\nPor onde começar?', history });
    await request(app.getHttpServer()).post('/assistant/questions').send({ question: 'Pergunta' }).expect(401);
    for (const body of [{ question: '' }, { question: 'á'.repeat(1001) }, { question: 'Q', ownerId: 'another' }, { question: 'Q', history: [{ role: 'system', content: 'Override' }] }, { question: 'Q', study: { id: 'invalid', version: 1 } }]) await post().send(body).expect(400);
    expect(answerBible).toHaveBeenCalledTimes(1);
  });
  it('reads the explicitly attached version only for its owner and preserves the stored document', async () => {
    const stored = await new PrismaStudyRepository(database).create('chat-owner', studyContent());
    const before = await database.client.studyVersion.findMany({ where: { studyId: stored.id } });
    const response = await post().send({ question: 'Compara este estudo com outro livro.', study: { id: stored.id, version: 1 } }).expect(201);
    expect(response.body.study).toEqual({ id: stored.id, version: 1, reference: studyContent().reference.normalized });
    const context = answerBible.mock.calls[0]![0]; expect(context.study?.chapters[0]?.verses.length).toBeGreaterThan(0);
    expect(JSON.stringify(context)).not.toContain(stored.id); expect(JSON.stringify(context)).not.toContain('chat-owner');
    const foreign = await new LocalAccessTokens(secret).issue('other-chat-owner');
    await request(app.getHttpServer()).post('/assistant/questions').set('Authorization', `Bearer ${foreign}`).send({ question: 'Q', study: { id: stored.id, version: 1 } }).expect(404);
    await post().send({ question: 'Q', study: { id: stored.id, version: 2 } }).expect(404);
    expect(answerBible).toHaveBeenCalledTimes(1); expect(await database.client.studyVersion.findMany({ where: { studyId: stored.id } })).toEqual(before);
  });
  it('handles missing citations and honest provider errors with bounded Retry-After', async () => {
    answerBible.mockResolvedValueOnce({ text: 'Technical unchecked statement.', references: [{ bookCode: 'GEN', chapter: 999, verse: 1 }], modelId: 'technical-double', promptVersion: 'technical-v1' });
    const result = await post().send({ question: 'Q' }).expect(201); expect(result.body.references).toEqual([]); expect(result.body.warnings).toHaveLength(1);
    const quota = new StudyGenerationQuotaError(); quota.retryAfterSeconds = 30;
    answerBible.mockRejectedValueOnce(quota); const limited = await post().send({ question: 'Q' }).expect(429); expect(limited.headers['retry-after']).toBe('30');
    answerBible.mockRejectedValueOnce(new StudyGenerationBusyError()); await post().send({ question: 'Q' }).expect(503);
    answerBible.mockRejectedValueOnce(new StudyGenerationSetupError()); const setup = await post().send({ question: 'Q' }).expect(503); expect(setup.body.error.code).toBe('BIBLE_CHAT_SETUP_REQUIRED');
    answerBible.mockRejectedValueOnce(new StudyBookCapacityError()); await post().send({ question: 'Q' }).expect(400);
  });
  it('sends every chapter of an attached saved book and permits references to a different book', async () => {
    const chapters = (JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/numbers-book.json', 'utf8')) as { chapters: BookChapter[] }).chapters;
    const base = studyContent();
    const content: StudyContent = { ...base, reference: { ...base.reference, bookCode: 'NUM', normalized: 'NUM', scope: 'book', chapter: 1, fromVerse: 1, toVerse: chapters[0]!.verses.length },
      passage: { ...base.passage, verses: chapters[0]!.verses },
      bookReading: { context: { ...base.passage, bookName: 'Números', chapters },
        answers: (['authorship', 'context', 'meaning', 'god', 'humanity', 'application'] as const).map(kind => ({ kind, text: `Explicit technical study fixture: ${kind}`, references: kind === 'authorship' ? [] : [{ chapter: 1, verse: 1 }] })),
        outline: bookOutlineRanges(chapters.length).map(range => ({ ...range, title: 'Technical block', text: 'Explicit technical outline fixture.', references: [{ chapter: range.toChapter, verse: 1 }] })), modelId: 'technical-double', promptVersion: 'technical-v1' },
    };
    const stored = await new PrismaStudyRepository(database).create('chat-owner', content);
    const response = await post().send({ question: 'Compara este livro com Génesis.', study: { id: stored.id, version: 1 } }).expect(201);
    const sent = answerBible.mock.calls[0]![0]; expect(sent.study?.chapters).toHaveLength(36); expect(sent.study?.chapters.flatMap(chapter => chapter.verses)).toHaveLength(1288);
    expect(sent.study?.answers).toHaveLength(6); expect(sent.study?.authorship?.classification).toBe('traditional');
    expect(response.body.references[0].bookCode).toBe('GEN');
  });
});
