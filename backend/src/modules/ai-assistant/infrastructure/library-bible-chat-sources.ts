import type { BibleChatSourcesPort } from '../application/bible-chat-ports';
import type { BibleChatCitation, BibleChatStudy } from '../domain/bible-chat';
import type { CanonLibrary } from '../../biblical-canon/application/canon-library';
import { CanonNotFoundError } from '../../biblical-canon/application/errors';
import { CanonDomainError } from '../../biblical-canon/domain/canon-domain-error';
import type { StudyLibrary } from '../../study/application/study-library';

export class LibraryBibleChatSources implements BibleChatSourcesPort {
  constructor(private readonly canon: CanonLibrary, private readonly studies: StudyLibrary) {}
  async study(owner: string, id: string, version: number): Promise<BibleChatStudy> {
    const study = await this.studies.read(owner, id, version);
    return { id: study.id, version: study.version, reference: study.reference.normalized,
      chapters: study.bookReading?.context.chapters ?? [{ number: study.reference.chapter, verses: study.reading?.context.verses ?? study.passage.verses }],
      answers: (study.bookReading?.answers ?? study.reading?.answers ?? []).map(({ kind, text }) => ({ kind, text })),
      ...(study.authorship ? { authorship: { summary: study.authorship.summary, classification: study.authorship.classification } } : {}),
    };
  }
  async verse(reference: BibleChatCitation) {
    try {
      const passage = await this.canon.passage('porbr2018', reference.bookCode, reference.chapter, reference.verse, reference.verse);
      return { ...reference, bookCode: passage.bookCode, text: passage.verses[0]!.text };
    } catch (error) {
      if (error instanceof CanonNotFoundError || error instanceof CanonDomainError) return null;
      throw error;
    }
  }
}
