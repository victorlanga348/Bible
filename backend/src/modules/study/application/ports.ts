import type { WriteScope } from '../../../application/write-scope';
import type { PageWindow } from '../../../application/pagination';
import type { Study, StudyContent, StudyReference, PassageText, EvidenceProps, Availability, StudyReading } from '../domain/study';
import type { BookReadingContext, BookStudyReading } from '../domain/book-reading';
import type { BookAuthorship } from '../domain/book-authorship';
import type { StudyQuestionContext, StudyQuestionDraft } from '../domain/study-question';

export interface StudyAuthorshipPort { find(bookCode: string): BookAuthorship | undefined }

export interface CanonicalStudyContent { readonly reference: StudyReference; readonly passage: PassageText; readonly chapter: PassageText }
export interface CanonicalBookContent extends BookReadingContext { readonly translationId: string; readonly bookCode: string }
export interface CollectedStudyEvidence { readonly evidence: readonly EvidenceProps[]; readonly comparison: string; readonly limitations: readonly string[] }
export interface StudyCanonPort {
  load(translationId: string, reference: string): Promise<CanonicalStudyContent>;
  loadBook?(translationId: string, bookCode: string): Promise<CanonicalBookContent>;
}
export interface StudySourcesPort {
  collect(reference: StudyReference): Promise<CollectedStudyEvidence>;
  availability(evidence: readonly EvidenceProps[]): Promise<Readonly<Record<string, Availability>>>;
}
export const STUDY_READING = Symbol('study-reading');
export const STUDY_QUESTIONS = Symbol('study-questions');
export interface StudyQuestionsPort { answer(context: StudyQuestionContext, question: string): Promise<StudyQuestionDraft> }
export interface StudyReadingPort {
  generate(canon: CanonicalStudyContent): Promise<StudyReading>;
  generateBook?(canon: CanonicalBookContent): Promise<BookStudyReading>;
}
export interface StudyBuilderPort { execute(translationId: string, reference: string, guided?: boolean): Promise<StudyContent> }
export interface StudySummary { readonly id: string; readonly version: number; readonly createdAt: string; readonly reference: StudyReference }
export interface StudyStorePort {
  metadata(ownerId: string, id: string, version?: number): Promise<StudySummary | null>;
  list(ownerId: string, window: PageWindow): Promise<readonly StudySummary[]>;
  guardActive<T>(ownerId: string, id: string, write: (scope: WriteScope) => Promise<T>): Promise<T>;
  beginDelete(ownerId: string, id: string): Promise<void>;
  finishDelete(ownerId: string, id: string): Promise<void>;
  create(ownerId: string, content: StudyContent): Promise<Study>;
  find(ownerId: string, id: string, version?: number): Promise<Study | null>;
  append(ownerId: string, id: string, expectedVersion: number, content: StudyContent): Promise<Study>;
}
