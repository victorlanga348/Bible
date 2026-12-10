import { FreeStudyReading, FREE_STUDY_MODEL } from '../../src/infrastructure/free-study-reading';
import { StudyGenerationQuotaError, StudyGenerationUnavailableError } from '../../src/modules/study/application/errors';
import { configuredStudyReading } from '../../src/infrastructure/study-reading.module';
import { mkdtemp, writeFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { canonSnapshot } from '../helpers/canon';
import { studyProps } from '../helpers/study';
const draft = { text: 'Technical general Bible response.', references: [{ bookCode: 'NUM', chapter: 36, verse: 13 }] };
function setup(status = 200, paid = false, content: unknown = draft) {
  const send = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>().mockImplementation(async url => String(url).endsWith('/models')
    ? Response.json({ data: [{ id: FREE_STUDY_MODEL, pricing: { prompt: paid ? '1' : '0', completion: '0', request: '0' }, supported_parameters: ['response_format', 'structured_outputs'], context_length: 1024000 }] })
    : status !== 200 ? new Response(null, { status }) : Response.json({ model: FREE_STUDY_MODEL, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify(content) } }], usage: { cost: 0 } }));
  return { send, reader: new FreeStudyReading('a'.repeat(40), send) };
}
it('answers general questions without a study and allows biblical knowledge beyond an attachment', async () => {
  const { reader, send } = setup();
  expect(await reader.answerBible({ question: 'Como estudar a Bíblia?', history: [] })).toEqual({ ...draft, modelId: FREE_STUDY_MODEL, promptVersion: 'bible-chat-v1' });
  const request = JSON.parse(send.mock.calls[1]![1]!.body as string) as { messages: { content: string }[]; provider: unknown };
  expect(JSON.parse(request.messages[1]!.content)).toEqual({ question: 'Como estudar a Bíblia?', history: [] });
  expect(request.messages[0]!.content).toContain('Bíblia em geral');
  expect(request.messages[0]!.content).not.toContain('Não uses dados externos');
  expect(request.provider).toEqual({ max_price: { prompt: 0, completion: 0, request: 0 }, require_parameters: true, allow_fallbacks: false });
});
it('refuses paid advertisements, malformed answers and quota without automatic retry', async () => {
  const paid = setup(200, true); await expect(paid.reader.answerBible({ question: 'Q', history: [] })).rejects.toBeInstanceOf(StudyGenerationUnavailableError); expect(paid.send).toHaveBeenCalledTimes(1);
  const quota = setup(429); await expect(quota.reader.answerBible({ question: 'Q', history: [] })).rejects.toBeInstanceOf(StudyGenerationQuotaError); expect(quota.send).toHaveBeenCalledTimes(2);
  const invalid = setup(200, false, {}); await expect(invalid.reader.answerBible({ question: 'Q', history: [] })).rejects.toBeInstanceOf(StudyGenerationUnavailableError);
});
it('does not start inference for a cancelled question and forwards live cancellation to the transport', async () => {
  const stopped = setup(); const cancelled = new AbortController(); cancelled.abort();
  await expect(stopped.reader.answerBible({ question: 'Q', history: [] }, cancelled.signal)).rejects.toBeInstanceOf(StudyGenerationUnavailableError); expect(stopped.send).not.toHaveBeenCalled();
  const live = setup(); const controller = new AbortController();
  await live.reader.answerBible({ question: 'Q', history: [] }, controller.signal);
  const signal = live.send.mock.calls[1]![1]!.signal; expect(signal?.aborted).toBe(false); controller.abort(); expect(signal?.aborted).toBe(true);
});
it('refuses a missing price catalog without sending an inference', async () => {
  const send = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>().mockResolvedValue(new Response(null, { status: 500 }));
  await expect(new FreeStudyReading('a'.repeat(40), send).answerBible({ question: 'Q', history: [] })).rejects.toBeInstanceOf(StudyGenerationUnavailableError); expect(send).toHaveBeenCalledTimes(1);
});
it('continues rejecting an invalid whole-book document through the shared provider transport', async () => {
  const { reader } = setup(200, false, {}); const translation = canonSnapshot().translation;
  const { chapters } = JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/numbers-book.json', 'utf8'));
  await expect(reader.generateBook({ translationId: translation.id, bookCode: 'NUM', bookName: 'Números', chapters, attribution: translation.attribution, licenseUrl: translation.licenseUrl })).rejects.toBeInstanceOf(StudyGenerationUnavailableError);
});
it('uses the configured private-key reader for both Bible chat and the preserved study endpoint', async () => {
  const home = await mkdtemp(join(tmpdir(), 'bible-chat-technical-key-'));
  try {
    await writeFile(join(home, 'openrouter.key'), 'a'.repeat(40));
    const send = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>().mockImplementation(async (url, options) => {
      if (String(url).endsWith('/models')) return Response.json({ data: [{ id: FREE_STUDY_MODEL, pricing: { prompt: '0', completion: '0' }, supported_parameters: ['response_format', 'structured_outputs'] }] });
      const payload = JSON.parse(options!.body as string);
      const content = payload.response_format.json_schema.name === 'bible_chat' ? draft : { text: 'Technical study answer.', basis: 'insufficient-context', references: [] };
      return Response.json({ model: FREE_STUDY_MODEL, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify(content) } }], usage: { cost: 0 } });
    });
    const reader = configuredStudyReading(home, send); expect((await reader.answerBible({ question: 'Q', history: [] })).text).toBe(draft.text);
    const props = studyProps(); expect((await reader.answer({ reference: props.content.reference, chapters: [{ number: 1, verses: props.content.passage.verses }] }, 'Q')).text).toBe('Technical study answer.');
    expect(send).toHaveBeenCalledTimes(4);
  } finally { await unlink(join(home, 'openrouter.key')); await rmdir(home); }
});
