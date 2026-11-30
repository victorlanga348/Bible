import { readFileSync } from 'node:fs';
import { StudyLibrary } from '../../src/modules/study/application/study-library';
import { Study } from '../../src/modules/study/domain/study';
import { StudyInputError, StudyNotFoundError, StudyGenerationUnavailableError, StudyGenerationBusyError } from '../../src/modules/study/application/errors';
import { CuratedBookAuthorship } from '../../src/modules/study/infrastructure/curated-book-authorship';
import { bookOutlineRanges } from '../../src/infrastructure/book-study-prompt';
import { studyProps } from '../helpers/study';
import type { BookChapter } from '../../src/modules/study/domain/book-reading';

const chapters = (JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/numbers-book.json', 'utf8')) as { chapters: BookChapter[] }).chapters;
const kinds = ['authorship', 'context', 'meaning', 'god', 'humanity', 'application'] as const;
type Reply = { question: string; text: string; basis: string; references: { chapter: number; verse: number; text: string }[]; authorship?: { summary: string } };

function setup(book = false) {
  const props = studyProps();
  const stored = new Study(book ? { ...props, content: { ...props.content,
    reference: { translationId: 'porbr2018', bookCode: 'NUM', normalized: 'NUM', scope: 'book', chapter: 1, fromVerse: 1, toVerse: chapters[0]!.verses.length },
    passage: { ...props.content.passage, verses: chapters[0]!.verses },
    sections: props.content.sections.map(section => ({ ...section, status: 'insufficient-evidence', evidenceIds: [] })), evidence: [], interpretations: [],
    bookReading: { context: { ...props.content.passage, bookName: 'Números', chapters },
      answers: kinds.map(kind => ({ kind, text: `Technical fixture: ${kind}`, references: kind === 'authorship' ? [] : [{ chapter: 1, verse: 1 }] })),
      outline: bookOutlineRanges(chapters.length).map(range => ({ ...range, title: 'Technical block', text: 'Transport fixture.', references: [{ chapter: range.toChapter, verse: 1 }] })),
      modelId: 'technical-double', promptVersion: 'technical-v1' },
  } } : props);
  const builder = { execute: jest.fn() };
  const store = { find: jest.fn(async (): Promise<Study | null> => stored), create: jest.fn(), append: jest.fn() };
  const reply = { text: 'Technical response grounded in the supplied verse.', basis: 'scripture', references: [{ chapter: 1, verse: 1 }], modelId: 'technical-double', promptVersion: 'question-v1' };
  const questions = { answer: jest.fn<Promise<typeof reply>, [unknown, string]>(async () => reply) };
  const library = Reflect.construct(StudyLibrary, [builder, store, { availability: async () => ({}) }, new CuratedBookAuthorship(), questions]) as StudyLibrary & {
    ask(owner: string, id: string, version: number, question: string): Promise<Reply>;
  };
  return { library, stored, builder, store, questions, reply };
}

it('answers a whole-book question using every stored chapter and verse, without exposing account data or creating a new study', async () => {
  const { library, stored, builder, store, questions } = setup(true);
  const result = await library.ask(stored.ownerId, stored.id, 1, 'Qual é o contexto deste livro?');
  expect(store.find).toHaveBeenCalledWith(stored.ownerId, stored.id, 1);
  const context = questions.answer.mock.calls[0]![0] as { chapters: BookChapter[] };
  expect(context.chapters).toEqual(chapters);
  expect(context.chapters.flatMap(chapter => chapter.verses)).toHaveLength(1288);
  expect(context).not.toHaveProperty('ownerId'); expect(context).not.toHaveProperty('id'); expect(context).not.toHaveProperty('notes');
  expect(result.references).toEqual([{ chapter: 1, verse: 1, text: chapters[0]!.verses[0]!.text }]);
  expect(result.question).toBe('Qual é o contexto deste livro?');
  expect(builder.execute).not.toHaveBeenCalled(); expect(store.create).not.toHaveBeenCalled(); expect(store.append).not.toHaveBeenCalled();
});

it('preserves the provider busy classification and wait instead of wrapping it as a generic question failure', async () => {
  const { library, stored, questions } = setup(true);
  const error = Object.assign(new StudyGenerationBusyError(), { retryAfterSeconds: 30 });
  questions.answer.mockRejectedValue(error);
  await expect(library.ask(stored.ownerId, stored.id, 1, 'Pergunta?')).rejects.toBe(error);
});

it.each(['', '   ', 'á'.repeat(251), '\ud800', 'a\u0000b'])('rejects an invalid question before reading data or calling a provider (%j)', async question => {
  const { library, stored, store, questions } = setup();
  await expect(library.ask(stored.ownerId, stored.id, 1, question)).rejects.toBeInstanceOf(StudyInputError);
  expect(store.find).not.toHaveBeenCalled(); expect(questions.answer).not.toHaveBeenCalled();
});

it('keeps ownership/version checks and never calls the model for a missing study', async () => {
  const { library, stored, store, questions } = setup(); store.find.mockResolvedValue(null);
  await expect(library.ask('other-owner', stored.id, 2, 'O que significa?')).rejects.toBeInstanceOf(StudyNotFoundError);
  expect(store.find).toHaveBeenCalledWith('other-owner', stored.id, 2); expect(questions.answer).not.toHaveBeenCalled();
});

it('rejects a model citation outside the stored context', async () => {
  const { library, stored, reply } = setup(); reply.references = [{ chapter: 999, verse: 1 }];
  await expect(library.ask(stored.ownerId, stored.id, 1, 'O que significa?')).rejects.toBeInstanceOf(StudyGenerationUnavailableError);
});

it('uses reviewed catalog authorship instead of accepting a fabricated author from the model', async () => {
  const { library, stored, reply } = setup(true); reply.basis = 'authorship'; reply.text = 'Wrong author from a technical double'; reply.references = [];
  const result = await library.ask(stored.ownerId, stored.id, 1, 'Quem escreveu?');
  expect(result.text).toBe(new CuratedBookAuthorship().find('NUM')!.summary);
  expect(result.authorship?.summary).toBe(result.text);
  expect(result.references).toEqual([]);
});

it.each([
  { basis: 'scripture', references: [] },
  { basis: 'insufficient-context', references: [{ chapter: 1, verse: 1 }] },
  { basis: 'authorship', references: [{ chapter: 1, verse: 1 }] },
  { basis: 'unknown-basis', references: [] },
  { references: [{ chapter: 1, verse: 1 }, { chapter: 1, verse: 1 }] },
  { text: '   ' }, { text: 'a'.repeat(6001) }, { modelId: '' }, { promptVersion: '' },
])('rejects an invalid or unsupported answer draft (%j)', async changes => {
  const { library, stored, reply } = setup(true); Object.assign(reply, changes);
  await expect(library.ask(stored.ownerId, stored.id, 1, 'Pergunta?')).rejects.toBeInstanceOf(StudyGenerationUnavailableError);
});

it('returns an explicit context limitation without fabricating citations', async () => {
  const { library, stored, reply } = setup(); Object.assign(reply, { basis: 'insufficient-context', references: [], text: 'O texto fornecido não contém essa informação.' });
  expect(await library.ask(stored.ownerId, stored.id, 1, 'Pergunta fora do texto?')).toMatchObject({ basis: 'insufficient-context', references: [], text: reply.text });
});
