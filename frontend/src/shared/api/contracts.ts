/**
 * Contratos de Dados e Tipos Normativos da API do Bíblia App
 * Derivados estritamente dos schemas Zod e DTOs do backend NestJS
 */

export type EpistemicClassification =
  | 'documented-fact'
  | 'inference'
  | 'tradition'
  | 'hypothesis'
  | 'insufficient-evidence';

export type SectionKind =
  | 'immediate-context'
  | 'book-argument'
  | 'history-culture'
  | 'authorship-audience-purpose'
  | 'comparison'
  | 'interpretations';

export type SectionStatus = 'available' | 'insufficient-evidence';

export type AvailabilityStatus = 'available' | 'restricted' | 'missing';

export type PermissionStatus = 'allowed' | 'pending' | 'denied';

export interface TranslationDto {
  id: string;
  name: string;
  language: string;
  canonId: string;
  sourceUrl: string;
  sourceSha256: string;
  retrievedAt: string;
  licenseId: string;
  licenseUrl: string;
  attribution: string;
}

export interface BookDto {
  code: string;
  name: string;
  order: number;
  chapterCount: number;
}

export interface VerseDto {
  number: number;
  text: string;
}

export interface PassageChapterDto {
  translationId: string;
  bookCode: string;
  chapter: number;
  verses: VerseDto[];
  previousChapter: { bookCode: string; chapter: number } | null;
  nextChapter: { bookCode: string; chapter: number } | null;
  attribution: string;
  licenseUrl: string;
}

export interface ResolvedReferenceDto {
  translationId: string;
  bookCode: string;
  chapter: number;
  fromVerse: number;
  toVerse: number;
  normalized: string;
  scope?: 'book';
}

export interface SourcePermissionsDto {
  ingest: PermissionStatus;
  store: PermissionStatus;
  index: PermissionStatus;
  display: PermissionStatus;
  quote: PermissionStatus;
  sendToAi: PermissionStatus;
}

export interface HistoricalSourceDto {
  id: string;
  title: string;
  author: string;
  translator: string | null;
  language: string;
  edition: string;
  kind: 'historical-work' | 'modern-study' | 'commentary';
  originUrl: string;
  snapshotSha256: string;
  retrievedAt: string;
  rightsStatement: string;
  rightsUrl: string;
  attribution: string;
  permissions: SourcePermissionsDto;
  limitations: string;
}

export interface SourceExcerptDto {
  id: string;
  sourceId: string;
  locator: string;
  order: number;
  text: string;
  textSha256: string;
  originUrl: string | null;
}

export interface StudySectionDto {
  kind: SectionKind;
  status: SectionStatus;
  text: string;
  evidenceIds: string[];
}

export interface StudyEvidenceDto {
  excerptId: string;
  sourceId: string;
  locator: string;
  quote: string | null;
  textSha256: string;
  attribution: string;
  rightsStatement: string;
  rightsUrl: string;
  availability: AvailabilityStatus;
  rightsSnapshot: SourcePermissionsDto;
}

export interface StudyInterpretationDto {
  classification: EpistemicClassification;
  text: string;
  evidenceIds: string[];
}

export interface StudyReadingDto {
  context: { verses: VerseDto[]; attribution: string; licenseUrl: string };
  answers: { kind: 'authorship' | 'context' | 'meaning' | 'god' | 'humanity' | 'application'; text: string; verseNumbers: number[] }[];
  modelId: string;
  promptVersion: string;
}

export interface StudyQuestionAnswerDto {
  question: string;
  text: string;
  basis: 'scripture' | 'authorship' | 'insufficient-context';
  references: { chapter: number; verse: number; text: string }[];
  modelId: string;
  promptVersion: string;
  authorship?: BookAuthorshipDto;
}

export interface BibleChatStudyDto { id: string; version: number; reference: string }
export interface BibleChatAnswerDto {
  question: string;
  text: string;
  references: { bookCode: string; chapter: number; verse: number; text: string }[];
  warnings: string[];
  modelId: string;
  promptVersion: string;
  study?: BibleChatStudyDto;
}

export interface StudyViewDto {
  id: string;
  version: number;
  createdAt: string;
  authorship?: BookAuthorshipDto;
  reference: ResolvedReferenceDto;
  passage: {
    verses: VerseDto[];
    attribution: string;
    licenseUrl: string;
  };
  sections: StudySectionDto[];
  evidence: StudyEvidenceDto[];
  interpretations: StudyInterpretationDto[];
  limitations: string[];
  reading?: StudyReadingDto;
  bookReading?: BookStudyReadingDto;
}

export interface BookAuthorshipDto {
  bookCode: string;
  summary: string;
  classification: 'traditional' | 'identified' | 'multiple' | 'unknown';
  sources: { title: string; url: string }[];
  catalogVersion: string;
}

export interface BookStudyReadingDto {
  context: { bookName: string; chapters: { number: number; verses: VerseDto[] }[]; attribution: string; licenseUrl: string };
  answers: { kind: StudyReadingDto['answers'][number]['kind']; text: string; references: { chapter: number; verse: number }[] }[];
  outline: { fromChapter: number; toChapter: number; title: string; text: string; references: { chapter: number; verse: number }[] }[];
  modelId: string;
  promptVersion: string;
}

export interface WorkspaceStudyItemDto {
  id: string;
  version: number;
  createdAt: string;
  reference: ResolvedReferenceDto;
}

export interface WorkspaceStudiesPageDto {
  items: WorkspaceStudyItemDto[];
  nextCursor: string | null;
}

export interface WorkspaceNoteDto {
  id: string;
  studyId: string;
  studyVersion: number;
  revision: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceNotesPageDto {
  items: WorkspaceNoteDto[];
  nextCursor: string | null;
}

export interface WorkspaceFavoriteDto {
  id: string;
  studyId: string;
  studyVersion: number;
  createdAt: string;
  reference: ResolvedReferenceDto;
}

export interface WorkspaceFavoritesPageDto {
  items: WorkspaceFavoriteDto[];
  nextCursor: string | null;
}

export interface AiAnalysisProvenanceDto {
  profileId: string;
  promptVersion: string;
  modelId: string | null;
  modelSha256: string | null;
  embeddingModelSha256: string | null;
  runtimeVersion: string | null;
  dimensions: 1024 | null;
  contextLimit: number;
  outputLimit: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  embeddingPromptTokens: number;
  consultedSegments: Array<{
    id: string;
    sourceId: string;
    excerptId: string;
    sourceDigest: string;
    textDigest: string;
    startOffset: number;
    endOffset: number;
  }>;
}

export interface AiAnalysisDto {
  id: string;
  studyId: string;
  studyVersion: number;
  createdAt: string;
  question: string;
  reference: ResolvedReferenceDto;
  status: 'supported' | 'insufficient-evidence' | 'restricted';
  evidence: Array<{
    sourceId: string;
    excerptId: string;
    locator: string;
    textSha256: string;
    startOffset: number;
    endOffset: number;
    quote: string;
    attribution: string;
    rightsStatement: string;
    rightsUrl: string;
  }>;
  limitations: string[];
  provenance: AiAnalysisProvenanceDto;
}

export interface ConversationTurnDto {
  number: number;
  question: string;
  analysisId: string;
  createdAt: string;
  contextTurnNumbers: number[];
  contextVersion: 'questions-v1' | 'questions-v2' | 'questions-v3';
  omittedTurns: number;
  revisesTurn: number | null;
  analysis: AiAnalysisDto | null;
  responseStatus: 'available' | 'unavailable';
}

export interface ConversationDto {
  id: string;
  studyId: string;
  studyVersion: number;
  createdAt: string;
  revision: number;
  turns: ConversationTurnDto[];
}

export interface ConversationsPageDto {
  items: Omit<ConversationDto, 'turns'>[];
  nextCursor: string | null;
}

export interface CrossReferenceRelationDto {
  id: string;
  from: ResolvedReferenceDto;
  to: ResolvedReferenceDto;
  type: 'citation' | 'allusion' | 'prophetic-relation' | 'thematic-parallel';
  reading: 'textual' | 'historical' | 'messianic' | 'eschatological';
  rationale: string;
  assessment: 'user-interpretation';
  createdAt: string;
  limitations: string[];
  evidence: Array<{
    sourceId: string;
    excerptId: string;
    locator: string;
    textSha256: string;
    startOffset: number;
    endOffset: number;
    availability: AvailabilityStatus;
    quote: string | null;
    attribution: string | null;
    rightsStatement: string | null;
    rightsUrl: string | null;
  }>;
}

export interface CrossReferencePageDto {
  items: CrossReferenceRelationDto[];
  nextCursor: string | null;
}
