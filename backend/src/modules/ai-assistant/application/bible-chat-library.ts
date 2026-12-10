import type { BibleChatPort, BibleChatSourcesPort } from './bible-chat-ports';
import { validChatText, type BibleChatInput, type BibleChatAnswer } from '../domain/bible-chat';

export class BibleChatInputError extends Error {}
export class BibleChatUnavailableError extends Error {}
export class BibleChatLibrary {
  constructor(private readonly provider: BibleChatPort, private readonly sources: BibleChatSourcesPort) {}
  async ask(owner: string, input: BibleChatInput, signal?: AbortSignal): Promise<BibleChatAnswer> {
    const history = input.history ?? [];
    if (!validChatText(input.question?.trim(), 2000) || !Array.isArray(history) || history.length > 4
      || history.some(turn => !validChatText(turn.question, 2000) || !validChatText(turn.text, 12000))
      || input.study && (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.study.id) || !Number.isSafeInteger(input.study.version) || input.study.version < 1)) throw new BibleChatInputError();
    const question = input.question.trim();
    const study = input.study ? await this.sources.study(owner, input.study.id, input.study.version) : undefined;
    const context = study ? { reference: study.reference, chapters: study.chapters, answers: study.answers, ...(study.authorship ? { authorship: study.authorship } : {}) } : undefined;
    const draft = await this.provider.answerBible({ question, history, ...(context ? { study: context } : {}) }, signal);
    if (!validChatText(draft.text, 12000) || !validChatText(draft.modelId, 256) || !validChatText(draft.promptVersion, 256) || draft.references.length > 8) throw new BibleChatUnavailableError();
    const references: BibleChatAnswer['references'][number][] = [];
    const warnings: string[] = [];
    const seen = new Set<string>();
    for (const citation of draft.references) {
      const key = `${citation.bookCode}:${citation.chapter}:${citation.verse}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const verse = await this.sources.verse(citation);
      if (verse) references.push(verse);
      else if (!warnings.length) warnings.push('Algumas referências da resposta não puderam ser confirmadas no texto bíblico e foram omitidas. Confere essas afirmações.');
    }
    return { question, text: draft.text.trim(), references, warnings, modelId: draft.modelId, promptVersion: draft.promptVersion,
      ...(study ? { study: { id: study.id, version: study.version, reference: study.reference } } : {}) };
  }
}
