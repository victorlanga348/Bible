import { BibleChatLibrary, BibleChatInputError, BibleChatUnavailableError } from '../../../src/modules/ai-assistant/application/bible-chat-library';
import { validChatText, type BibleChatDraft, type BibleChatStudy, type BibleChatAnswer } from '../../../src/modules/ai-assistant/domain/bible-chat';

// Explicit unit doubles; no provider inference or database integration claimed.
const draft: BibleChatDraft = { text: 'Technical answer for conversation contracts.', references: [], modelId: 'technical-double', promptVersion: 'technical-v1' };
const study: BibleChatStudy = { id: '00000000-0000-4000-8000-000000000001', version: 2, reference: 'NUM', chapters: [], answers: [{ kind: 'context', text: 'Technical saved study content.' }] };
function setup() {
  const answerBible = jest.fn<Promise<BibleChatDraft>, [unknown, AbortSignal?]>(async () => draft);
  const read = jest.fn(async () => study);
  const verse = jest.fn<Promise<BibleChatAnswer['references'][number] | null>, [BibleChatDraft['references'][number]]>(async () => null);
  return { answerBible, read, verse, library: new BibleChatLibrary({ answerBible }, { study: read, verse }) };
}
describe('general Bible conversation with an optional private study', () => {
  it('answers without reading or requiring any study and passes bounded conversation history', async () => {
    const h = setup();
    const history = [{ question: 'Technical earlier question', text: 'Technical earlier reply' }];
    const result = await h.library.ask('owner', { question: '  Como estudar a Bíblia? 📖\nPor onde começar?  ', history });
    expect(result).toEqual({ ...draft, question: 'Como estudar a Bíblia? 📖\nPor onde começar?', warnings: [] });
    expect(h.read).not.toHaveBeenCalled();
    expect(h.answerBible).toHaveBeenCalledWith({ question: result.question, history }, undefined);
  });
  it('reads the exact owner and version but sends no identity metadata to the provider', async () => {
    const h = setup();
    const result = await h.library.ask('owner', { question: 'E sobre outro livro?', study: { id: study.id, version: 2 } });
    expect(h.read).toHaveBeenCalledWith('owner', study.id, 2);
    expect(h.answerBible).toHaveBeenCalledWith({ question: 'E sobre outro livro?', history: [], study: { reference: 'NUM', chapters: [], answers: study.answers } }, undefined);
    expect(result.study).toEqual({ id: study.id, version: 2, reference: 'NUM' });
  });
  it('refuses a missing or foreign attachment before any provider call', async () => {
    const h = setup(); const refused = new Error('Not found'); h.read.mockRejectedValueOnce(refused);
    await expect(h.library.ask('other-owner', { question: 'Pergunta', study: { id: study.id, version: 2 } })).rejects.toBe(refused);
    expect(h.answerBible).not.toHaveBeenCalled();
  });
  it.each(['', '  ', 'á'.repeat(1001), '\u0000', '\ud800'])('rejects invalid question %p before inference', async question => {
    const h = setup(); await expect(h.library.ask('owner', { question })).rejects.toBeInstanceOf(BibleChatInputError);
    expect(h.answerBible).not.toHaveBeenCalled();
  });
  it('rejects excessive history, invalid turns and unsafe attachment versions', async () => {
    const h = setup();
    for (const input of [{ question: 'Q', history: Array.from({ length: 5 }, () => ({ question: 'Q', text: 'A' })) }, { question: 'Q', history: [{ question: 'Q', text: '\u0000' }] }, { question: 'Q', study: { id: study.id, version: 0 } }]) {
      await expect(h.library.ask('owner', input)).rejects.toBeInstanceOf(BibleChatInputError);
    }
    expect(h.answerBible).not.toHaveBeenCalled();
  });
  it('only returns server-verified citations; missing references produce an explicit warning', async () => {
    const h = setup(); const citation = { bookCode: 'NUM', chapter: 36, verse: 13 };
    h.answerBible.mockResolvedValueOnce({ ...draft, references: [citation] });
    const result = await h.library.ask('owner', { question: 'Pergunta geral' });
    expect(h.verse).toHaveBeenCalledWith(citation);
    expect(result.references).toEqual([]); expect(result.warnings).toHaveLength(1);
  });
  it('propagates infrastructure/provider failures and does not misrepresent them as an empty answer', async () => {
    const h = setup(); const unavailable = new Error('Technical infrastructure failure'); h.answerBible.mockRejectedValueOnce(unavailable);
    await expect(h.library.ask('owner', { question: 'Pergunta' })).rejects.toBe(unavailable);
    h.answerBible.mockResolvedValueOnce({ ...draft, text: ' ' });
    await expect(h.library.ask('owner', { question: 'Pergunta' })).rejects.toBeInstanceOf(BibleChatUnavailableError);
  });
  it('keeps confirmed server citations, removes duplicates and forwards cancellation', async () => {
    const h = setup(); const citation = { bookCode: 'GEN', chapter: 1, verse: 1 };
    const canonical = { ...citation, text: 'Explicit technical canonical port double.' };
    h.verse.mockResolvedValue(canonical); h.answerBible.mockResolvedValue({ ...draft, references: [citation, citation] });
    const signal = new AbortController().signal;
    expect((await h.library.ask('owner', { question: 'Q' }, signal)).references).toEqual([canonical]); expect(h.verse).toHaveBeenCalledTimes(1);
    expect(h.answerBible.mock.calls[0]![1]).toBe(signal);
  });
  it.each([2000, 2001])('has an exact byte boundary %i and rejects invalid metadata/history', async length => {
    const h = setup(); const result = h.library.ask('owner', { question: 'a'.repeat(length) });
    if (length === 2000) await expect(result).resolves.toMatchObject({ text: draft.text }); else await expect(result).rejects.toBeInstanceOf(BibleChatInputError);
  });
  it.each([null, 1, '', ' ', '\u0000', '\ud800'])('does not accept invalid chat text %p', value => {
    expect(validChatText(value, 2000)).toBe(false);
  });
  it('does not turn a database failure during citation verification into missing evidence', async () => {
    const h = setup(); h.answerBible.mockResolvedValueOnce({ ...draft, references: [{ bookCode: 'GEN', chapter: 1, verse: 1 }] });
    const failed = new Error('Technical database failure'); h.verse.mockRejectedValueOnce(failed);
    await expect(h.library.ask('owner', { question: 'Q' })).rejects.toBe(failed);
  });
  it('accepts four earlier turns, rejects malformed history/attachment metadata and limits warnings', async () => {
    const h = setup(); const turn = { question: 'Earlier', text: 'Earlier answer' };
    await expect(h.library.ask('owner', { question: 'Q', history: Array.from({ length: 4 }, () => turn) })).resolves.toMatchObject({ text: draft.text });
    for (const input of [{ question: 'Q', history: [{ ...turn, question: '' }] }, { question: 'Q', history: [{ ...turn, text: 'a'.repeat(12001) }] },
      { question: 'Q', study: { id: 'invalid', version: 1 } }, { question: 'Q', study: { id: study.id, version: 1.5 } }]) await expect(h.library.ask('owner', input)).rejects.toBeInstanceOf(BibleChatInputError);
    h.answerBible.mockResolvedValueOnce({ ...draft, references: [{ bookCode: 'GEN', chapter: 999, verse: 1 }, { bookCode: 'JHN', chapter: 999, verse: 1 }] });
    const result = await h.library.ask('owner', { question: 'Q' }); expect(result.warnings).toHaveLength(1); expect(h.verse).toHaveBeenCalledTimes(2);
  });
  it.each([{ text: 'a'.repeat(12001) }, { modelId: '' }, { promptVersion: '' }, { references: Array.from({ length: 9 }, () => ({ bookCode: 'GEN', chapter: 1, verse: 1 })) }])('rejects invalid provider metadata or bounds %p', async patch => {
    const h = setup(); h.answerBible.mockResolvedValueOnce({ ...draft, ...patch });
    await expect(h.library.ask('owner', { question: 'Q' })).rejects.toBeInstanceOf(BibleChatUnavailableError); expect(h.verse).not.toHaveBeenCalled();
  });
});
