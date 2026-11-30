export interface BookChapter {
  readonly number: number;
  readonly verses: readonly { readonly number: number; readonly text: string }[];
}
export interface BookReadingContext {
  readonly bookName: string; readonly chapters: readonly BookChapter[]; readonly attribution: string; readonly licenseUrl: string;
}
export interface BookVerseReference { readonly chapter: number; readonly verse: number }
export interface BookReadingAnswer {
  readonly kind: 'authorship' | 'context' | 'meaning' | 'god' | 'humanity' | 'application';
  readonly text: string; readonly references: readonly BookVerseReference[];
}
export interface BookOutlinePart {
  readonly fromChapter: number; readonly toChapter: number; readonly title: string; readonly text: string;
  readonly references: readonly BookVerseReference[];
}
export interface BookStudyReading {
  readonly context: BookReadingContext; readonly answers: readonly BookReadingAnswer[];
  readonly outline: readonly BookOutlinePart[]; readonly modelId: string; readonly promptVersion: string;
}
export class BookReadingDomainError extends Error {}

function requireValue(condition: boolean): asserts condition { if (!condition) throw new BookReadingDomainError('Invalid whole-book study'); }
function positive(value: number): void { requireValue(Number.isSafeInteger(value) && value > 0); }
function text(value: string): void { requireValue(typeof value === 'string' && value.trim().length > 0); }

export function copyBookReading(input: BookStudyReading): BookStudyReading {
  requireValue(input !== null && typeof input === 'object');
  text(input.modelId); text(input.promptVersion);
  const context = input.context;
  requireValue(context !== null && typeof context === 'object');
  text(context.bookName); text(context.attribution); text(context.licenseUrl);
  requireValue(URL.canParse(context.licenseUrl) && ['http:', 'https:'].includes(new URL(context.licenseUrl).protocol));
  requireValue(Array.isArray(context.chapters) && context.chapters.length > 0);
  const chapters = context.chapters.map((chapter: BookChapter, index: number) => {
    requireValue(chapter.number === index + 1 && Array.isArray(chapter.verses) && chapter.verses.length > 0);
    const verses = chapter.verses.map((verse: BookChapter['verses'][number], verseIndex: number) => {
      requireValue(verse.number === verseIndex + 1); text(verse.text);
      return Object.freeze({ number: verse.number, text: verse.text });
    });
    return Object.freeze({ number: chapter.number, verses: Object.freeze(verses) });
  });
  function references(values: readonly BookVerseReference[], empty = false, from = 1, to = chapters.length): readonly BookVerseReference[] {
    requireValue(Array.isArray(values) && (empty || values.length > 0) && values.length <= 12);
    const seen = new Set<string>();
    return Object.freeze(values.map(value => {
      positive(value.chapter); positive(value.verse);
      requireValue(value.chapter >= from && value.chapter <= to && chapters[value.chapter - 1]?.verses[value.verse - 1]?.number === value.verse);
      const key = `${value.chapter}:${value.verse}`; requireValue(!seen.has(key)); seen.add(key);
      return Object.freeze({ chapter: value.chapter, verse: value.verse });
    }));
  }
  const kinds = ['authorship', 'context', 'meaning', 'god', 'humanity', 'application'];
  requireValue(Array.isArray(input.answers) && input.answers.length === kinds.length);
  const answers = input.answers.map((answer, index) => {
    requireValue(answer.kind === kinds[index]); text(answer.text); requireValue(answer.text.length <= 2000);
    return Object.freeze({ kind: answer.kind, text: answer.text.trim(), references: references(answer.references, answer.kind === 'authorship') });
  });
  requireValue(new Set(answers.map(answer => answer.text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' '))).size === kinds.length);
  requireValue(Array.isArray(input.outline) && input.outline.length > 0 && input.outline.length <= 12);
  let nextChapter = 1;
  const outline = input.outline.map(part => {
    positive(part.fromChapter); positive(part.toChapter);
    requireValue(part.fromChapter === nextChapter && part.toChapter >= part.fromChapter && part.toChapter <= chapters.length);
    text(part.title); text(part.text); requireValue(part.title.length <= 200 && part.text.length <= 2000);
    nextChapter = part.toChapter + 1;
    return Object.freeze({ fromChapter: part.fromChapter, toChapter: part.toChapter, title: part.title.trim(), text: part.text.trim(),
      references: references(part.references, false, part.fromChapter, part.toChapter) });
  });
  requireValue(nextChapter === chapters.length + 1);
  return Object.freeze({ context: Object.freeze({ bookName: context.bookName, chapters: Object.freeze(chapters), attribution: context.attribution, licenseUrl: context.licenseUrl }),
    answers: Object.freeze(answers), outline: Object.freeze(outline), modelId: input.modelId, promptVersion: input.promptVersion });
}
