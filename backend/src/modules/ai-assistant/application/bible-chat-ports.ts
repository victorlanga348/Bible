import type { BibleChatContext, BibleChatDraft, BibleChatStudy, BibleChatCitation } from '../domain/bible-chat';

export const BIBLE_CHAT = Symbol('bible-chat');
export interface BibleChatPort { answerBible(context: BibleChatContext, signal?: AbortSignal): Promise<BibleChatDraft> }
export interface BibleChatSourcesPort {
  study(owner: string, id: string, version: number): Promise<BibleChatStudy>;
  verse(reference: BibleChatCitation): Promise<(BibleChatCitation & { readonly text: string }) | null>;
}
