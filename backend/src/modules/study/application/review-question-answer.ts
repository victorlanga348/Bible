import type { StudyQuestionAnswer, StudyQuestionContext, StudyQuestionDraft } from '../domain/study-question';
import { StudyQuestionUnavailableError } from './errors';

export function reviewQuestionAnswer(context: StudyQuestionContext, question: string, draft: StudyQuestionDraft): StudyQuestionAnswer {
  if (!draft.text.trim() || draft.text.length > 6000 || !draft.modelId.trim() || !draft.promptVersion.trim() || draft.references.length > 12) throw new StudyQuestionUnavailableError();
  const references = draft.references.map(reference => {
    const verse = context.chapters.find(chapter => chapter.number === reference.chapter)?.verses.find(verse => verse.number === reference.verse);
    if (!verse) throw new StudyQuestionUnavailableError();
    return Object.freeze({ chapter: reference.chapter, verse: reference.verse, text: verse.text });
  });
  if (new Set(references.map(reference => `${reference.chapter}:${reference.verse}`)).size !== references.length) throw new StudyQuestionUnavailableError();
  if (draft.basis === 'scripture') {
    if (!references.length) throw new StudyQuestionUnavailableError();
  } else if (draft.basis === 'authorship') {
    if (!context.authorship || references.length) throw new StudyQuestionUnavailableError();
  } else if (draft.basis !== 'insufficient-context' || references.length) throw new StudyQuestionUnavailableError();
  return Object.freeze({ question, text: draft.basis === 'authorship' ? context.authorship!.summary : draft.text.trim(),
    basis: draft.basis, references: Object.freeze(references), modelId: draft.modelId, promptVersion: draft.promptVersion,
    ...(draft.basis === 'authorship' ? { authorship: context.authorship! } : {}),
  });
}
