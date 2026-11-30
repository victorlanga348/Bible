import { readFileSync } from 'node:fs';
import type { Database } from '../../src/infrastructure/database';
import { StudyLibrary } from '../../src/modules/study/application/study-library';
import { StudyGenerationUnavailableError } from '../../src/modules/study/application/errors';
import type { StudyReadingPort, StudyCanonPort } from '../../src/modules/study/application/ports';
import { cleanCanon, seedCanon } from '../helpers/canon';
import { cleanSourceTestData, openSourceTestDatabase, seedCuratedSource } from '../helpers/source-library';
import { cleanStudyTestData } from '../helpers/study-database';
import { seedPassageLink } from '../helpers/passage-links';
import { createStudyTestServices } from '../helpers/study-runtime';
import { GenerateStructuredStudy } from '../../src/modules/study/application/generate-structured-study';
import { studyContent } from '../helpers/study';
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

function validJonahReading(): BookStudyReading {
  return {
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
        text: 'O texto de Jonas não identifica explicitamente o seu autor.',
        references: [],
      },
      {
        kind: 'context',
        text: 'Contexto histórico e profético de Jonas no reinado de Jeroboão II.',
        references: [{ chapter: 1, verse: 1 }, { chapter: 1, verse: 2 }],
      },
      {
        kind: 'meaning',
        text: 'A universalidade da misericórdia divina que alcança até os ninivitas.',
        references: [{ chapter: 4, verse: 2 }, { chapter: 4, verse: 11 }],
      },
      {
        kind: 'god',
        text: 'Deus é soberano sobre a criação e compassivo para com os que se arrependem.',
        references: [{ chapter: 4, verse: 2 }, { chapter: 4, verse: 11 }],
      },
      {
        kind: 'humanity',
        text: 'A tendência humana ao rancor e à rejeição da graça para os outros.',
        references: [{ chapter: 4, verse: 1 }],
      },
      {
        kind: 'application',
        text: 'Viver com compaixão e fidelidade ao chamado de Deus.',
        references: [{ chapter: 3, verse: 5 }, { chapter: 4, verse: 11 }],
      },
    ],
    outline: [
      {
        fromChapter: 1,
        toChapter: 2,
        title: 'Fuga, tempestade e oração',
        text: 'O profeta foge para Társis, é lançado ao mar e clama do ventre do peixe.',
        references: [{ chapter: 1, verse: 1 }, { chapter: 2, verse: 10 }],
      },
      {
        fromChapter: 3,
        toChapter: 4,
        title: 'Arrependimento em Nínive e a lição da misericórdia',
        text: 'A pregação, o arrependimento da cidade e a resposta de Deus a Jonas.',
        references: [{ chapter: 3, verse: 4 }, { chapter: 4, verse: 11 }],
      },
    ],
    modelId: 'baidu/ernie-5.5-flash-preview:free',
    promptVersion: 'book-study-v1',
  };
}

describe('Book Study integration with real PostgreSQL persistence (S10-T009)', () => {
  let database: Database;
  let services: ReturnType<typeof createStudyTestServices>;
  let library: StudyLibrary;

  beforeAll(async () => {
    database = await openSourceTestDatabase();
  });

  beforeEach(async () => {
    await cleanStudyTestData(database);
    await cleanSourceTestData(database);
    await cleanCanon(database);
    await seedCanon(database);
    await seedCuratedSource(database);
    await seedPassageLink(database);
    services = createStudyTestServices(database);
  });

  afterAll(async () => {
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

  it('persists and restores book study in PostgreSQL JSONB with scope "book", normalized "JON", and complete bookReading', async () => {
    const mockReading = validJonahReading();

    const mockCanonBook: CanonicalBookStudyContent = {
      translationId: 'porbr2018',
      bookCode: 'JON',
      bookName: 'Jonas',
      chapters: jonahFixture.chapters,
      attribution: jonahFixture.attribution,
      licenseUrl: jonahFixture.licenseUrl,
    };

    const readingPort: StudyReadingPort = {
      generate: jest.fn(),
      ...({ generateBook: jest.fn().mockResolvedValue(mockReading) } as unknown as Record<string, unknown>),
    };

    const canonPort: StudyCanonPort = {
      load: jest.fn(),
      ...({ loadBook: jest.fn().mockResolvedValue(mockCanonBook) } as unknown as Record<string, unknown>),
    };

    const guidedBuilder = new GenerateStructuredStudy(canonPort, services.sourcePort, readingPort);
    library = new StudyLibrary(guidedBuilder, services.store, services.sourcePort);

    // Create book study
    const created = await library.create('owner-a', 'porbr2018', 'JON', true);

    const ref = created.reference as unknown as BookStudyReference;
    expect(ref.scope).toBe('book');
    expect(ref.normalized).toBe('JON');
    expect(ref.bookCode).toBe('JON');

    const bookReading = (created as unknown as { bookReading: BookStudyReading }).bookReading;
    expect(bookReading).toBeDefined();
    expect(bookReading.context.chapters).toHaveLength(4);
    expect(bookReading.answers).toHaveLength(6);
    expect(bookReading.outline).toHaveLength(2);

    // Read back from real PostgreSQL persistence
    const reloaded = await library.read('owner-a', created.id);
    const reloadedRef = reloaded.reference as unknown as BookStudyReference;
    expect(reloadedRef.scope).toBe('book');
    expect(reloadedRef.normalized).toBe('JON');

    const reloadedReading = (reloaded as unknown as { bookReading: BookStudyReading }).bookReading;
    expect(reloadedReading).toBeDefined();
    expect(reloadedReading.context.bookName).toBe('Jonas');
    expect(reloadedReading.context.chapters).toHaveLength(4);
    // Verifies last verse of last chapter is preserved
    const lastChapter = reloadedReading.context.chapters[3];
    expect(lastChapter?.number).toBe(4);
    expect(lastChapter?.verses[lastChapter.verses.length - 1]?.number).toBe(11);
    expect(reloadedReading.answers[2]?.references).toEqual([
      { chapter: 4, verse: 2 },
      { chapter: 4, verse: 11 },
    ]);
  });

  it('revises book study to version 2 maintaining scope "book" and normalized "JON"', async () => {
    const mockReading = validJonahReading();

    const mockCanonBook: CanonicalBookStudyContent = {
      translationId: 'porbr2018',
      bookCode: 'JON',
      bookName: 'Jonas',
      chapters: jonahFixture.chapters,
      attribution: jonahFixture.attribution,
      licenseUrl: jonahFixture.licenseUrl,
    };

    const readingPort: StudyReadingPort = {
      generate: jest.fn(),
      ...({ generateBook: jest.fn().mockResolvedValue(mockReading) } as unknown as Record<string, unknown>),
    };

    const canonPort: StudyCanonPort = {
      load: jest.fn(),
      ...({ loadBook: jest.fn().mockResolvedValue(mockCanonBook) } as unknown as Record<string, unknown>),
    };

    const guidedBuilder = new GenerateStructuredStudy(canonPort, services.sourcePort, readingPort);
    library = new StudyLibrary(guidedBuilder, services.store, services.sourcePort);

    const v1 = await library.create('owner-a', 'porbr2018', 'JON', true);
    expect(v1.version).toBe(1);

    const v2 = await library.revise('owner-a', v1.id, 1, true);
    expect(v2.version).toBe(2);

    const v2Ref = v2.reference as unknown as BookStudyReference;
    expect(v2Ref.scope).toBe('book');
    expect(v2Ref.normalized).toBe('JON');

    const v2Reading = (v2 as unknown as { bookReading: BookStudyReading }).bookReading;
    expect(v2Reading).toBeDefined();
    expect(v2Reading.context.chapters).toHaveLength(4);
  });

  it('study listing and metadata return scope "book" and normalized "JON"', async () => {
    const mockReading = validJonahReading();

    const mockCanonBook: CanonicalBookStudyContent = {
      translationId: 'porbr2018',
      bookCode: 'JON',
      bookName: 'Jonas',
      chapters: jonahFixture.chapters,
      attribution: jonahFixture.attribution,
      licenseUrl: jonahFixture.licenseUrl,
    };

    const readingPort: StudyReadingPort = {
      generate: jest.fn(),
      ...({ generateBook: jest.fn().mockResolvedValue(mockReading) } as unknown as Record<string, unknown>),
    };

    const canonPort: StudyCanonPort = {
      load: jest.fn(),
      ...({ loadBook: jest.fn().mockResolvedValue(mockCanonBook) } as unknown as Record<string, unknown>),
    };

    const guidedBuilder = new GenerateStructuredStudy(canonPort, services.sourcePort, readingPort);
    library = new StudyLibrary(guidedBuilder, services.store, services.sourcePort);

    const created = await library.create('owner-a', 'porbr2018', 'JON', true);

    const meta = await services.store.metadata('owner-a', created.id);
    expect(meta).not.toBeNull();
    const metaRef = meta?.reference as unknown as BookStudyReference;
    expect(metaRef.scope).toBe('book');
    expect(metaRef.normalized).toBe('JON');

    const list = await services.store.list('owner-a', { limit: 10 });
    const found = list.find(s => s.id === created.id);
    expect(found).toBeDefined();
    const listRef = found?.reference as unknown as BookStudyReference;
    expect(listRef.scope).toBe('book');
    expect(listRef.normalized).toBe('JON');
  });

  it('failure without persistence: if generateBook throws, no study record is saved in PostgreSQL', async () => {
    const mockCanonBook: CanonicalBookStudyContent = {
      translationId: 'porbr2018',
      bookCode: 'JON',
      bookName: 'Jonas',
      chapters: jonahFixture.chapters,
      attribution: jonahFixture.attribution,
      licenseUrl: jonahFixture.licenseUrl,
    };

    const readingPort: StudyReadingPort = {
      generate: jest.fn(),
      ...({ generateBook: jest.fn().mockRejectedValue(new StudyGenerationUnavailableError('Service down')) } as unknown as Record<string, unknown>),
    };

    const canonPort: StudyCanonPort = {
      load: jest.fn(),
      ...({ loadBook: jest.fn().mockResolvedValue(mockCanonBook) } as unknown as Record<string, unknown>),
    };

    const guidedBuilder = new GenerateStructuredStudy(canonPort, services.sourcePort, readingPort);
    library = new StudyLibrary(guidedBuilder, services.store, services.sourcePort);

    await expect(library.create('owner-a', 'porbr2018', 'JON', true)).rejects.toThrow(StudyGenerationUnavailableError);

    const list = await services.store.list('owner-a', { limit: 10 });
    expect(list).toHaveLength(0);
  });

  it('owner isolation: another user cannot read or revise the book study', async () => {
    const mockReading = validJonahReading();

    const mockCanonBook: CanonicalBookStudyContent = {
      translationId: 'porbr2018',
      bookCode: 'JON',
      bookName: 'Jonas',
      chapters: jonahFixture.chapters,
      attribution: jonahFixture.attribution,
      licenseUrl: jonahFixture.licenseUrl,
    };

    const readingPort: StudyReadingPort = {
      generate: jest.fn(),
      ...({ generateBook: jest.fn().mockResolvedValue(mockReading) } as unknown as Record<string, unknown>),
    };

    const canonPort: StudyCanonPort = {
      load: jest.fn(),
      ...({ loadBook: jest.fn().mockResolvedValue(mockCanonBook) } as unknown as Record<string, unknown>),
    };

    const guidedBuilder = new GenerateStructuredStudy(canonPort, services.sourcePort, readingPort);
    library = new StudyLibrary(guidedBuilder, services.store, services.sourcePort);

    const created = await library.create('owner-a', 'porbr2018', 'JON', true);

    await expect(library.read('owner-b', created.id)).rejects.toThrow();
    await expect(library.revise('owner-b', created.id, 1, true)).rejects.toThrow();
  });

  it('coexists with legacy passage studies in the same database without schema regression', async () => {
    // 1. Create a regular passage study
    const passageStudy = await services.store.create('owner-a', studyContent());
    expect(passageStudy.content.reference.normalized).toBe('GEN 1:1');

    // 2. Create a book study
    const mockReading = validJonahReading();
    const mockCanonBook: CanonicalBookStudyContent = {
      translationId: 'porbr2018',
      bookCode: 'JON',
      bookName: 'Jonas',
      chapters: jonahFixture.chapters,
      attribution: jonahFixture.attribution,
      licenseUrl: jonahFixture.licenseUrl,
    };

    const readingPort: StudyReadingPort = {
      generate: jest.fn(),
      ...({ generateBook: jest.fn().mockResolvedValue(mockReading) } as unknown as Record<string, unknown>),
    };

    const canonPort: StudyCanonPort = {
      load: jest.fn(),
      ...({ loadBook: jest.fn().mockResolvedValue(mockCanonBook) } as unknown as Record<string, unknown>),
    };

    const guidedBuilder = new GenerateStructuredStudy(canonPort, services.sourcePort, readingPort);
    library = new StudyLibrary(guidedBuilder, services.store, services.sourcePort);

    const bookStudy = await library.create('owner-a', 'porbr2018', 'JON', true);
    expect(bookStudy.reference.normalized).toBe('JON');

    // 3. Both load correctly
    const loadedPassage = await services.store.find('owner-a', passageStudy.id);
    expect(loadedPassage?.content.reference.normalized).toBe('GEN 1:1');
    expect((loadedPassage?.content.reference as unknown as Record<string, unknown>).scope).toBeUndefined();

    const loadedBook = await services.store.find('owner-a', bookStudy.id);
    expect(loadedBook?.content.reference.normalized).toBe('JON');
    expect((loadedBook?.content.reference as unknown as BookStudyReference).scope).toBe('book');
  });
});
