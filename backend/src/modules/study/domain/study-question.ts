import type { StudyReference } from './study';
import type { BookChapter, BookVerseReference } from './book-reading';
import type { BookAuthorship } from './book-authorship';

export interface StudyQuestionContext {
  readonly reference: StudyReference;
  readonly chapters: readonly BookChapter[];
  readonly authorship?: BookAuthorship;
}
export interface StudyQuestionDraft {
  readonly text: string;
  readonly basis: 'scripture' | 'authorship' | 'insufficient-context';
  readonly references: readonly BookVerseReference[];
  readonly modelId: string;
  readonly promptVersion: string;
}
export interface StudyQuestionAnswer extends Omit<StudyQuestionDraft, 'references'> {
  readonly question: string;
  readonly references: readonly (BookVerseReference & { readonly text: string })[];
  readonly authorship?: BookAuthorship;
}
