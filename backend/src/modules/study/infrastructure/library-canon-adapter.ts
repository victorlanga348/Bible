import type { CanonLibrary } from '../../biblical-canon/application/canon-library';
import { CanonNotFoundError } from '../../biblical-canon/application/errors';
import { CanonDomainError } from '../../biblical-canon/domain/canon-domain-error';
import { StudyInputError, StudyNotFoundError } from '../application/errors';
import type { StudyCanonPort, CanonicalStudyContent, CanonicalBookContent } from '../application/ports';

export class LibraryCanonAdapter implements StudyCanonPort {
  constructor(private readonly library: CanonLibrary) {}
  async loadBook(translationId: string, code: string): Promise<CanonicalBookContent> {
    try {
      const bookCode = code.toUpperCase();
      const book = (await this.library.books(translationId)).find(row => row.code === bookCode);
      if (!book) throw new StudyNotFoundError();
      const catalogue = await this.library.chapters(translationId, bookCode);
      if (catalogue.length === 0 || catalogue.length !== book.chapterCount) throw new StudyNotFoundError();
      const chapters = [];
      let attribution = '', licenseUrl = '';
      for (const [index, row] of catalogue.entries()) {
        if (row.number !== index + 1) throw new StudyNotFoundError();
        const chapter = await this.library.passage(translationId, bookCode, row.number);
        if (chapter.verses.length === 0 || chapter.verses.length !== row.verseCount || !chapter.verses.every((verse, verseIndex) => verse.number === verseIndex + 1)) throw new StudyNotFoundError();
        if (index > 0 && (chapter.attribution !== attribution || chapter.licenseUrl !== licenseUrl)) throw new StudyInputError();
        attribution = chapter.attribution; licenseUrl = chapter.licenseUrl;
        chapters.push({ number: row.number, verses: chapter.verses.map(verse => ({ number: verse.number, text: verse.text })) });
      }
      return { translationId, bookCode, bookName: book.name, chapters, attribution, licenseUrl };
    } catch (error) {
      if (error instanceof CanonNotFoundError) throw new StudyNotFoundError();
      if (error instanceof CanonDomainError) throw new StudyInputError();
      throw error;
    }
  }
  async load(translationId: string, reference: string): Promise<CanonicalStudyContent> {
    try {
      const selection = await this.library.resolve(translationId, reference);
      const passage = await this.library.passage(translationId, selection.bookCode, selection.chapter, selection.fromVerse, selection.toVerse);
      const chapter = await this.library.passage(translationId, selection.bookCode, selection.chapter);
      return {
        reference: { translationId, bookCode: selection.bookCode, chapter: selection.chapter, fromVerse: selection.fromVerse, toVerse: selection.toVerse, normalized: selection.toString() },
        passage: { verses: passage.verses, attribution: passage.attribution, licenseUrl: passage.licenseUrl },
        chapter: { verses: chapter.verses, attribution: chapter.attribution, licenseUrl: chapter.licenseUrl },
      };
    } catch (error) {
      if (error instanceof CanonNotFoundError) throw new StudyNotFoundError();
      if (error instanceof CanonDomainError) throw new StudyInputError();
      throw error;
    }
  }
}
