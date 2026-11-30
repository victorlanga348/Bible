import type { Database } from '../../src/infrastructure/database';
import { StudyLibrary } from '../../src/modules/study/application/study-library';
import { StudyGenerationUnavailableError } from '../../src/modules/study/application/errors';
import type { StudyReadingPort } from '../../src/modules/study/application/ports';
import type { StudyReading, ReadingAnswer } from '../../src/modules/study/domain/study';
import { cleanCanon, seedCanon } from '../helpers/canon';
import { cleanSourceTestData, openSourceTestDatabase, seedCuratedSource } from '../helpers/source-library';
import { cleanStudyTestData } from '../helpers/study-database';
import { seedPassageLink } from '../helpers/passage-links';
import { createStudyTestServices } from '../helpers/study-runtime';
import { GenerateStructuredStudy } from '../../src/modules/study/application/generate-structured-study';
import { studyContent } from '../helpers/study';

describe('Study reading guided integration with real persistence (S10-T008)', () => {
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

  it('persists and restores reading object with 6 answers in study JSONB without partial writes on failure', async () => {
    const base = studyContent();
    const mockReading: StudyReading = {
      context: {
        verses: base.passage.verses.map(v => ({ number: v.number, text: v.text })),
        attribution: base.passage.attribution,
        licenseUrl: base.passage.licenseUrl,
      },
      answers: [
        { kind: 'authorship' as unknown as ReadingAnswer['kind'], text: 'O texto bíblico não identifica explicitamente o autor de Gênesis.', verseNumbers: [] },
        { kind: 'context', text: 'Contexto de Gênesis 1.', verseNumbers: [1] },
        { kind: 'meaning', text: 'Criação inicial ex nihilo.', verseNumbers: [1] },
        { kind: 'god', text: 'Deus como Criador soberano.', verseNumbers: [1] },
        { kind: 'humanity', text: 'Humanidade inserida na ordem criada.', verseNumbers: [1] },
        { kind: 'application', text: 'Reconhecer o senhorio de Deus na vida.', verseNumbers: [1] },
      ] as unknown as ReadingAnswer[],
      modelId: 'qwen3-0.5b',
      promptVersion: 'local-study-reading-v1/six-questions-v1',
    };

    const readingPort: StudyReadingPort = {
      generate: jest.fn().mockResolvedValue(mockReading),
    };

    const guidedBuilder = new GenerateStructuredStudy(services.canonPort, services.sourcePort, readingPort);
    library = new StudyLibrary(guidedBuilder, services.store, services.sourcePort);

    // Create guided study
    const created = await library.create('owner-a', 'porbr2018', 'GEN 1:1', true);
    expect(created.reading).toBeDefined();
    expect(created.reading?.answers).toHaveLength(6);
    expect((created.reading?.answers[0] as unknown as { kind: string })?.kind).toBe('authorship');
    expect(created.reading?.answers[0]?.verseNumbers).toEqual([]);
    expect((created.reading?.answers[1] as unknown as { kind: string })?.kind).toBe('context');
    expect((created.reading?.answers[5] as unknown as { kind: string })?.kind).toBe('application');

    // Read back from persistence
    const reloaded = await library.read('owner-a', created.id);
    expect(reloaded.reading).toEqual(created.reading);
  });

  it('preserves and restores legacy study reading with 5 answers from persistence', async () => {
    const base = studyContent();
    const mockLegacyReading: StudyReading = {
      context: {
        verses: base.passage.verses.map(v => ({ number: v.number, text: v.text })),
        attribution: base.passage.attribution,
        licenseUrl: base.passage.licenseUrl,
      },
      answers: [
        { kind: 'context', text: 'Contexto de Gênesis 1.', verseNumbers: [1] },
        { kind: 'meaning', text: 'Criação inicial ex nihilo.', verseNumbers: [1] },
        { kind: 'god', text: 'Deus como Criador soberano.', verseNumbers: [1] },
        { kind: 'humanity', text: 'Humanidade inserida na ordem criada.', verseNumbers: [1] },
        { kind: 'application', text: 'Reconhecer o senhorio de Deus na vida.', verseNumbers: [1] },
      ],
      modelId: 'qwen3-0.5b',
      promptVersion: 'local-study-reading-v1/five-questions-v1',
    };

    const readingPort: StudyReadingPort = {
      generate: jest.fn().mockResolvedValue(mockLegacyReading),
    };

    const guidedBuilder = new GenerateStructuredStudy(services.canonPort, services.sourcePort, readingPort);
    library = new StudyLibrary(guidedBuilder, services.store, services.sourcePort);

    const created = await library.create('owner-a', 'porbr2018', 'GEN 1:1', true);
    expect(created.reading).toBeDefined();
    expect(created.reading?.answers).toHaveLength(5);
    expect(created.reading?.answers[0]?.kind).toBe('context');

    const reloaded = await library.read('owner-a', created.id);
    expect(reloaded.reading).toEqual(created.reading);
  });

  it('fails cleanly without partial record when generation port fails', async () => {
    const failingPort: StudyReadingPort = {
      generate: jest.fn().mockRejectedValue(new Error('Local inference server unavailable')),
    };

    const guidedBuilder = new GenerateStructuredStudy(services.canonPort, services.sourcePort, failingPort);
    library = new StudyLibrary(guidedBuilder, services.store, services.sourcePort);

    const initialCount = await database.client.studyRecord.count();

    await expect(library.create('owner-a', 'porbr2018', 'GEN 1:1', true))
      .rejects.toThrow(StudyGenerationUnavailableError);

    // Verify no partial record created
    const finalCount = await database.client.studyRecord.count();
    expect(finalCount).toBe(initialCount);
  });
});
