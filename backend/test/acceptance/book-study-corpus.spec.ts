import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import type { Database } from '../../src/infrastructure/database';
import { readCanonSnapshot } from '../../src/modules/biblical-canon/infrastructure/admitted-canon';
import type { CanonSnapshot } from '../../src/modules/biblical-canon/application/ports';
import { cleanCanon, openCanonTestDatabase } from '../helpers/canon';
import { createStudyTestServices } from '../helpers/study-runtime';
import { GenerateStructuredStudy } from '../../src/modules/study/application/generate-structured-study';
import { StudyLibrary } from '../../src/modules/study/application/study-library';
import { FreeStudyReading, FREE_STUDY_MODEL } from '../../src/infrastructure/free-study-reading';
import { bookOutlineRanges } from '../../src/infrastructure/book-study-prompt';
import type { BookChapter } from '../../src/modules/study/domain/book-reading';
import { studyView } from '../../src/modules/study/presentation/schemas';

const files = {
  archive: 'data/biblical-canon/porbr2018/source.zip',
  snapshot: 'data/biblical-canon/porbr2018/snapshot.json',
  manifest: 'test/fixtures/biblical-canon/porbr2018/manifest.json',
};
const catalog = (JSON.parse(readFileSync(files.manifest, 'utf8')) as {
  catalog: { code: string; name: string }[];
}).catalog;
const kinds = ['authorship', 'context', 'meaning', 'god', 'humanity', 'application'];

// Actual admitted corpus, CanonLibrary, PostgreSQL and study persistence.
// The HTTP/model double below tests transport completeness and capacity guards;
// its explicitly technical answers are not biblical interpretation or real AI.
describe('Whole-book studies for every admitted book (S10-T009)', () => {
  let database: Database;
  let services: ReturnType<typeof createStudyTestServices>;
  let snapshot: CanonSnapshot;
  const owner = `book-corpus-${randomUUID()}`;
  const storedIds: string[] = [];

  beforeAll(async () => {
    database = await openCanonTestDatabase();
    snapshot = await readCanonSnapshot(files);
    expect(catalog).toHaveLength(66);
    expect(snapshot.books.map(book => book.code)).toEqual(catalog.map(book => book.code));
    expect(snapshot.chapters).toHaveLength(1189);
    expect(snapshot.verses).toHaveLength(31102);
    await cleanCanon(database);
    services = createStudyTestServices(database);
    await services.canonical.importSnapshot(snapshot);
  }, 60000);

  afterAll(async () => {
    if (!database) return;
    try {
      for (const id of storedIds) {
        await services.store.beginDelete(owner, id);
        await services.store.finishDelete(owner, id);
      }
    } finally {
      try { await cleanCanon(database); }
      finally { await database.onModuleDestroy(); }
    }
  }, 30000);

  it.each(catalog)('$code ($name): sends the entire book and preserves it across reads and versions', async book => {
    const verses = snapshot.verses.filter(verse => verse.bookCode === book.code);
    const chapters: BookChapter[] = snapshot.chapters.filter(chapter => chapter.bookCode === book.code)
      .map(chapter => ({ number: chapter.number, verses: verses.filter(verse => verse.chapter === chapter.number)
        .map(verse => ({ number: verse.number, text: verse.text })) }));
    const lastChapter = chapters.at(-1)!;
    const finalReference = { chapter: lastChapter.number, verse: lastChapter.verses.at(-1)!.number };
    let completions = 0;
    const send: typeof fetch = jest.fn(async (url, options) => {
      if (String(url).endsWith('/models')) return Response.json({ data: [{
        id: FREE_STUDY_MODEL, pricing: { prompt: '0', completion: '0', request: '0' },
        supported_parameters: ['response_format', 'structured_outputs'], context_length: 1024000,
      }] });
      expect(String(url)).toBe('https://openrouter.ai/api/v1/chat/completions');
      const body = JSON.parse(options?.body as string) as {
        model: string; messages: { role: string; content: string }[];
        provider: { max_price: { prompt: number; completion: number; request: number }; allow_fallbacks: boolean };
      };
      const input = JSON.parse(body.messages.find(message => message.role === 'user')!.content) as {
        livro: string; totalCapitulos: number; capitulos: BookChapter[];
      };
      expect(input.livro).toBe(book.code);
      expect(input.totalCapitulos).toBe(chapters.length);
      expect(input.capitulos).toEqual(chapters);
      expect(input.capitulos.at(-1)!.verses.at(-1)).toEqual(lastChapter.verses.at(-1));
      expect(Buffer.byteLength(options?.body as string, 'utf8') + 16384).toBeLessThanOrEqual(1024000);
      expect(body.model).toBe(FREE_STUDY_MODEL);
      expect(body.provider.max_price).toEqual({ prompt: 0, completion: 0, request: 0 });
      expect(body.provider.allow_fallbacks).toBe(false);
      completions++;
      return Response.json({ model: FREE_STUDY_MODEL, usage: { cost: 0 }, choices: [{
        index: 0, finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify({
          answers: kinds.map(kind => ({ kind, text: `Technical contract response: ${kind}, ${book.code}.`,
            references: kind === 'authorship' ? [] : [finalReference] })),
          outline: bookOutlineRanges(chapters.length).map(range => ({ ...range,
            title: `Technical reading block ${range.fromChapter}`, text: 'Transport double, not a semantic evaluation.',
            references: [{ chapter: range.toChapter, verse: chapters[range.toChapter - 1]!.verses.at(-1)!.number }],
          })),
        }) },
      }] });
    });
    const reading = new FreeStudyReading('technical-corpus-key-01234567890123456789', send);
    const builder = new GenerateStructuredStudy(services.canonPort, services.sourcePort, reading);
    const library = new StudyLibrary(builder, services.store, services.sourcePort);
    const created = await library.create(owner, snapshot.translation.id, book.code.toLowerCase(), true);
    storedIds.push(created.id);
    expect(created.reference).toMatchObject({ scope: 'book', bookCode: book.code, normalized: book.code });
    expect(created.bookReading!.context.chapters).toEqual(chapters);
    expect(created.bookReading!.context.chapters.reduce((total, chapter) => total + chapter.verses.length, 0)).toBe(verses.length);
    expect(created.bookReading!.answers).toHaveLength(6);
    expect(studyView.parse(created).bookReading!.context.chapters).toEqual(chapters);
    expect((await library.read(owner, created.id, 1)).bookReading).toEqual(created.bookReading);

    const revised = await library.revise(owner, created.id, 1, true);
    expect(revised.version).toBe(2);
    expect(revised.reference).toEqual(created.reference);
    expect(revised.bookReading!.context.chapters).toEqual(chapters);
    expect((await library.read(owner, created.id, 1)).bookReading).toEqual(created.bookReading);
    expect((await library.read(owner, created.id, 2)).bookReading).toEqual(revised.bookReading);
    expect(completions).toBe(2);
  }, 60000);
});
