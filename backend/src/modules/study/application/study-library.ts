import type { WriteScope } from '../../../application/write-scope';
import type { PageWindow, PageCursor } from '../../../application/pagination';
import type { StudySummary } from './ports';
import type { StudyBuilderPort, StudySourcesPort, StudyStorePort, StudyAuthorshipPort, StudyQuestionsPort } from './ports';
import { authorshipReadings } from './apply-authorship';
import type { Study, StudyView } from '../domain/study';
import { StudyConflictError, StudyNotFoundError, StudyInputError, StudyGenerationSetupError, StudyGenerationUnavailableError, StudyQuestionUnavailableError, StudyGenerationBusyError } from './errors';
import type { StudyQuestionContext, StudyQuestionAnswer } from '../domain/study-question';
import { reviewQuestionAnswer } from './review-question-answer';

export class StudyLibrary {
  constructor(private readonly builder: StudyBuilderPort, private readonly store: StudyStorePort, private readonly sources: StudySourcesPort, private readonly authorship?: StudyAuthorshipPort, private readonly questions?: StudyQuestionsPort) {}
  async ask(ownerId: string, id: string, version: number, question: string): Promise<StudyQuestionAnswer> {
    const trimmed = question.trim();
    if (!trimmed || !Number.isSafeInteger(version) || version < 1 || /[\uD800-\uDFFF]|\p{Cc}/u.test(trimmed) || new TextEncoder().encode(trimmed).byteLength > 500) throw new StudyInputError();
    const study = await this.read(ownerId, id, version);
    if (!this.questions) throw new StudyGenerationSetupError();
    const context: StudyQuestionContext = Object.freeze({ reference: study.reference,
      chapters: study.bookReading?.context.chapters ?? Object.freeze([Object.freeze({ number: study.reference.chapter, verses: study.reading?.context.verses ?? study.passage.verses })]),
      ...(study.authorship ? { authorship: study.authorship } : {}),
    });
    try { return reviewQuestionAnswer(context, trimmed, await this.questions.answer(context, trimmed)); }
    catch (cause) {
      if (cause instanceof StudyGenerationBusyError) throw cause;
      if (cause instanceof StudyGenerationUnavailableError) throw new StudyQuestionUnavailableError('Study question unavailable', { cause });
      throw cause;
    }
  }
  async metadata(ownerId: string, id: string, version?: number): Promise<StudySummary> {
    const summary = await this.store.metadata(ownerId, id, version);
    if (!summary) throw new StudyNotFoundError();
    return summary;
  }
  async list(ownerId: string, window: PageWindow): Promise<{ items: readonly StudySummary[]; nextCursor: PageCursor | null }> {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(ownerId) || !Number.isSafeInteger(window.limit) || window.limit < 1 || window.limit > 50) throw new StudyInputError();
    if (window.cursor !== undefined && (!window.cursor || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(window.cursor.id) || !Number.isFinite(Date.parse(window.cursor.createdAt)) || new Date(window.cursor.createdAt).toISOString() !== window.cursor.createdAt)) throw new StudyInputError();
    const rows = await this.store.list(ownerId, window); const items = rows.slice(0, window.limit); const last = items.at(-1);
    return { items, nextCursor: rows.length > window.limit && last ? { id: last.id, createdAt: last.createdAt } : null };
  }
  async guardActive<T>(ownerId: string, id: string, write: (scope: WriteScope) => Promise<T>): Promise<T> { return this.store.guardActive(ownerId, id, write); }
  async beginDelete(ownerId: string, id: string): Promise<void> { await this.store.beginDelete(ownerId, id); }
  async finishDelete(ownerId: string, id: string): Promise<void> { await this.store.finishDelete(ownerId, id); }
  private async deliver(study: Study): Promise<StudyView> {
    const view = study.forDelivery(await this.sources.availability(study.content.evidence));
    const authorship = this.authorship?.find(view.reference.bookCode);
    return authorship === undefined ? view : Object.freeze({ ...view, authorship, ...authorshipReadings(view, authorship) });
  }
  async create(ownerId: string, translationId: string, reference: string, guided = false): Promise<StudyView> {
    const generated = guided ? await this.builder.execute(translationId, reference, true) : await this.builder.execute(translationId, reference);
    const authorship = this.authorship?.find(generated.reference.bookCode);
    const content = authorship === undefined ? generated : { ...generated, ...authorshipReadings(generated, authorship) };
    return this.deliver(await this.store.create(ownerId, content));
  }
  async read(ownerId: string, id: string, version?: number): Promise<StudyView> {
    const study = await this.store.find(ownerId, id, version);
    if (study === null) throw new StudyNotFoundError();
    return this.deliver(study);
  }
  async revise(ownerId: string, id: string, expectedVersion: number, guided = false): Promise<StudyView> {
    const study = await this.store.find(ownerId, id);
    if (study === null) throw new StudyNotFoundError();
    if (study.version !== expectedVersion || expectedVersion === Number.MAX_SAFE_INTEGER) throw new StudyConflictError();
    const generated = guided ? await this.builder.execute(study.content.reference.translationId, study.content.reference.normalized, true)
      : await this.builder.execute(study.content.reference.translationId, study.content.reference.normalized);
    const authorship = this.authorship?.find(generated.reference.bookCode);
    const content = authorship === undefined ? generated : { ...generated, ...authorshipReadings(generated, authorship) };
    let revised: Study;
    try { revised = await this.store.append(ownerId, id, expectedVersion, content); }
    catch (cause) { if (cause instanceof StudyConflictError && await this.store.find(ownerId, id) === null) throw new StudyNotFoundError(); throw cause; }
    return this.deliver(revised);
  }
}
