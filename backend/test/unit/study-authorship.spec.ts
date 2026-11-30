import { readFileSync } from 'node:fs';
import { Study } from '../../src/modules/study/domain/study';
import { StudyLibrary } from '../../src/modules/study/application/study-library';
import type { StudyBuilderPort, StudyStorePort, StudySourcesPort } from '../../src/modules/study/application/ports';
import { studyProps } from '../helpers/study';
import { authorshipReadings } from '../../src/modules/study/application/apply-authorship';
import { CuratedBookAuthorship } from '../../src/modules/study/infrastructure/curated-book-authorship';
import type { BookStudyReading } from '../../src/modules/study/domain/book-reading';

const fixture = JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/numbers-book.json', 'utf8')) as {
  chapters: { number: number; verses: { number: number; text: string }[] }[];
};
const firstVerse = fixture.chapters[0]!.verses[0]!;
const kinds = ['authorship', 'context', 'meaning', 'god', 'humanity', 'application'] as const;
const previousAnswer = 'O trecho e o contexto fornecidos não identificam quem escreveu este livro.';
const authorship = {
  bookCode: 'NUM', summary: 'Moisés é tradicionalmente reconhecido como autor de Números, um dos cinco livros do Pentateuco.',
  classification: 'traditional', catalogVersion: 'biblical-authorship-v1',
  sources: [{ title: 'Crossway — Introdução a Números', url: 'https://www.esv.org/resources/esv-global-study-bible/introduction-to-numbers/' }],
};

function setup(legacyFive = false, catalogAvailable = true) {
  const props = studyProps();
  const content = { ...props.content,
    reference: { ...props.content.reference, bookCode: 'NUM', normalized: 'NUM 1:1' },
    passage: { ...props.content.passage, verses: [{ number: 1, text: firstVerse.text }] },
    reading: {
      context: { ...props.content.passage, verses: [{ number: 1, text: firstVerse.text }] },
      answers: kinds.filter(kind => !legacyFive || kind !== 'authorship').map(kind => ({ kind,
        text: kind === 'authorship' ? previousAnswer : `Technical transport response: ${kind}.`,
        verseNumbers: kind === 'authorship' ? [] : [1] })),
      modelId: 'technical-double', promptVersion: 'historical-reading',
    },
  };
  const stored = new Study({ ...props, content });
  const builder = { execute: jest.fn(async () => content) };
  const store = {
    find: jest.fn(async () => stored),
    create: jest.fn(async (_owner: string, generated: typeof content) => new Study({ ...props, content: generated })),
    append: jest.fn(async (_owner: string, _id: string, _version: number, generated: typeof content) => new Study({ ...props, version: 2, content: generated })),
  };
  const sources = { availability: jest.fn(async () => ({})) };
  const catalog = { find: jest.fn(() => catalogAvailable ? authorship : undefined) };
  // Reflect keeps the RED executable against the existing three-argument class:
  // failure must be the missing authored response, never a TypeScript error.
  const library: StudyLibrary = Reflect.construct(StudyLibrary, [builder as StudyBuilderPort,
    store as unknown as StudyStorePort, sources as unknown as StudySourcesPort, catalog]);
  return { library, stored, builder, store, catalog, content };
}

it('corrects Numbers authorship on an existing study without inference, writes or changing its stored version', async () => {
  const { library, stored, builder, store, catalog } = setup();
  const view = await library.read(stored.ownerId, stored.id, 1);
  expect(view.reading!.answers[0]!.text).toBe(authorship.summary);
  expect(view.reading!.answers[0]!.verseNumbers).toEqual([]);
  expect(view).toMatchObject({ authorship, id: stored.id, version: 1, createdAt: stored.createdAt });
  expect(catalog.find).toHaveBeenCalledWith('NUM');
  expect(stored.content.reading!.answers[0]!.text).toBe(previousAnswer);
  expect(view.reading!.answers.slice(1)).toEqual(stored.content.reading!.answers.slice(1));
  expect(builder.execute).not.toHaveBeenCalled(); expect(store.create).not.toHaveBeenCalled(); expect(store.append).not.toHaveBeenCalled();
});

it('stores the curated first answer when creating a new study', async () => {
  const { library, stored, store } = setup();
  const view = await library.create(stored.ownerId, 'porbr2018', 'NUM 1:1', true);
  expect(view.reading!.answers[0]!.text).toBe(authorship.summary);
  expect(store.create.mock.calls[0]![1].reading.answers[0]!.text).toBe(authorship.summary);
  expect(view).toMatchObject({ authorship });
});

it('uses the same authored answer for a new version while retaining the historical document', async () => {
  const { library, stored, store } = setup();
  const view = await library.revise(stored.ownerId, stored.id, 1, true);
  expect(view.version).toBe(2);
  expect(store.append.mock.calls[0]![3].reading.answers[0]!.text).toBe(authorship.summary);
  expect(stored.content.reading!.answers[0]!.text).toBe(previousAnswer);
});

it('adds authorship before the five historical questions without rewriting their answers', async () => {
  const { library, stored } = setup(true);
  const view = await library.read(stored.ownerId, stored.id, 1);
  expect(view.reading!.answers.map(answer => answer.kind)).toEqual(kinds);
  expect(view.reading!.answers[0]!.text).toBe(authorship.summary);
  expect(view.reading!.answers.slice(1)).toEqual(stored.content.reading!.answers);
  expect(stored.content.reading!.answers).toHaveLength(5);
});

it('preserves the existing response when there is no catalog entry', async () => {
  const { library, stored } = setup(false, false);
  const view = await library.read(stored.ownerId, stored.id, 1);
  expect(view.reading).toEqual(stored.content.reading);
  expect(view).not.toHaveProperty('authorship');
});

it('corrects a whole-book reading without carrying its old biblical authorship citations into the editorial answer', () => {
  const chapters = fixture.chapters;
  const reading: BookStudyReading = {
    context: { bookName: 'Números', chapters, attribution: 'Technical source credit', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
    answers: kinds.map(kind => ({ kind, text: kind === 'authorship' ? previousAnswer : `Technical answer: ${kind}`,
      references: [{ chapter: 1, verse: 1 }] })),
    outline: [{ fromChapter: 1, toChapter: 36, title: 'Technical block', text: 'Technical transport fixture.', references: [{ chapter: 36, verse: 1 }] }],
    modelId: 'technical-double', promptVersion: 'historical',
  };
  const reviewed = new CuratedBookAuthorship().find('NUM')!;
  const result = authorshipReadings({ bookReading: reading }, reviewed).bookReading!;
  expect(result.answers[0]).toEqual({ kind: 'authorship', text: authorship.summary, references: [] });
  expect(result.answers.slice(1)).toEqual(reading.answers.slice(1));
  expect(result.context).toBe(reading.context); expect(result.outline).toBe(reading.outline);
  expect(reading.answers[0]!.text).toBe(previousAnswer);
  expect(Object.isFrozen(result)).toBe(true); expect(Object.isFrozen(result.answers)).toBe(true);
  expect(Object.isFrozen(result.answers[0])).toBe(true);
});

it('keeps a study without generated readings unchanged when enriching editorial metadata', () => {
  expect(authorshipReadings({}, new CuratedBookAuthorship().find('NUM')!)).toEqual({});
});
