import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { configuredStudyReading } from '../../src/infrastructure/study-reading.module';
import { FREE_STUDY_MODEL } from '../../src/infrastructure/free-study-reading';
import { StudyGenerationSetupError } from '../../src/modules/study/application/errors';
import type { CanonicalBookContent } from '../../src/modules/study/application/ports';
import { LibraryStudyContextAdapter } from '../../src/modules/ai-assistant/infrastructure/library-study-adapter';
import type { StudyLibrary } from '../../src/modules/study/application/study-library';
import { AiUnavailableError } from '../../src/modules/ai-assistant/application/errors';

describe('Configured whole-book reader and passage-only follow-up boundary', () => {
  let home: string;
  let canon: CanonicalBookContent;
  beforeAll(async () => { canon = JSON.parse(await readFile('test/fixtures/biblical-canon/porbr2018/jonah-book.json', 'utf8')) as CanonicalBookContent; });
  beforeEach(async () => { home = await mkdtemp(join(tmpdir(), 'bible-book-test-')); });
  afterEach(async () => {
    if (dirname(resolve(home)) !== resolve(tmpdir()) || !home.startsWith(join(tmpdir(), 'bible-book-test-'))) throw new Error('Unsafe test cleanup');
    await rm(home, { recursive: true, force: true });
  });

  it('loads only the explicitly configured test key and delegates the whole book without losing the final chapter', async () => {
    const dummyKey = 'technical-book-key-012345678901234567890123456789';
    await writeFile(join(home, 'openrouter.key'), dummyKey);
    const kinds = ['authorship', 'context', 'meaning', 'god', 'humanity', 'application'];
    const send: typeof fetch = jest.fn(async (url, init) => {
      if (String(url).endsWith('/models')) return Response.json({ data: [{ id: FREE_STUDY_MODEL, pricing: { prompt: '0', completion: '0' }, supported_parameters: ['response_format'], context_length: 1024000 }] });
      expect((init?.headers as Record<string, string>).Authorization).toBe(`Bearer ${dummyKey}`);
      const body = JSON.parse(init?.body as string) as { messages: { role: string; content: string }[] };
      const input = JSON.parse(body.messages.find(message => message.role === 'user')!.content) as { capitulos: CanonicalBookContent['chapters'] };
      expect(input.capitulos).toEqual(canon.chapters);
      return Response.json({ model: FREE_STUDY_MODEL, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify({
        answers: kinds.map(kind => ({ kind, text: `Technical response for ${kind}`, references: kind === 'authorship' ? [] : [{ chapter: 4, verse: 11 }] })),
        outline: [{ fromChapter: 1, toChapter: 4, title: 'Technical outline', text: 'Controlled transport double, not a semantic evaluation.', references: [{ chapter: 4, verse: 11 }] }],
      }) } }], usage: { cost: 0 } });
    });
    const reader = configuredStudyReading(home, send);
    const reading = await reader.generateBook!(canon);
    expect(reading.context.chapters).toEqual(canon.chapters);
    expect(reading.answers).toHaveLength(6);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it.each([undefined, 'relative-home'])('rejects unavailable configuration %s before making any request', async unavailable => {
    const send = jest.fn() as unknown as typeof fetch;
    await expect(configuredStudyReading(unavailable, send).generateBook!(canon)).rejects.toThrow(StudyGenerationSetupError);
    expect(send).not.toHaveBeenCalled();
  });

  it('rejects a configured directory without a key before making any request', async () => {
    const send = jest.fn() as unknown as typeof fetch;
    await expect(configuredStudyReading(home, send).generateBook!(canon)).rejects.toThrow(StudyGenerationSetupError);
    expect(send).not.toHaveBeenCalled();
  });

  it('does not feed a whole-book reference into the existing passage-only investigative assistant', async () => {
    const read = jest.fn().mockResolvedValue({ reference: { scope: 'book' } });
    const adapter = new LibraryStudyContextAdapter({ read } as unknown as StudyLibrary);
    await expect(adapter.read('technical-owner', 'technical-study', 1)).rejects.toThrow(AiUnavailableError);
    expect(read).toHaveBeenCalledWith('technical-owner', 'technical-study', 1);
  });
});
