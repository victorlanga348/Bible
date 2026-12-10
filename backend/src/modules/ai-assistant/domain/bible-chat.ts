export interface BibleChatTurn { readonly question: string; readonly text: string }
export function validChatText(value: unknown, maximum: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && new TextEncoder().encode(value).byteLength <= maximum
    && !/\p{Cs}/u.test(value) && !/\p{Cc}/u.test(value.replace(/[\t\n\r]/g, ''));
}
export interface BibleChatInput {
  readonly question: string;
  readonly history?: readonly BibleChatTurn[];
  readonly study?: { readonly id: string; readonly version: number };
}
export interface BibleChatStudy {
  readonly id: string;
  readonly version: number;
  readonly reference: string;
  readonly chapters: readonly { readonly number: number; readonly verses: readonly { readonly number: number; readonly text: string }[] }[];
  readonly answers: readonly { readonly kind: string; readonly text: string }[];
  readonly authorship?: { readonly summary: string; readonly classification: string };
}
export interface BibleChatContext {
  readonly question: string;
  readonly history: readonly BibleChatTurn[];
  readonly study?: Omit<BibleChatStudy, 'id' | 'version'>;
}
export interface BibleChatCitation { readonly bookCode: string; readonly chapter: number; readonly verse: number }
export interface BibleChatDraft {
  readonly text: string;
  readonly references: readonly BibleChatCitation[];
  readonly modelId: string;
  readonly promptVersion: string;
}
export interface BibleChatAnswer extends Omit<BibleChatDraft, 'references'> {
  readonly question: string;
  readonly references: readonly (BibleChatCitation & { readonly text: string })[];
  readonly warnings: readonly string[];
  readonly study?: { readonly id: string; readonly version: number; readonly reference: string };
}
