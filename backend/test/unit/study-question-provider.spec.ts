import { readFileSync } from 'node:fs';
import { FreeStudyReading, FREE_STUDY_MODEL } from '../../src/infrastructure/free-study-reading';
import { StudyGenerationQuotaError, StudyGenerationUnavailableError } from '../../src/modules/study/application/errors';
import { studyProps } from '../helpers/study';
import type { BookChapter } from '../../src/modules/study/domain/book-reading';

const chapters = (JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/numbers-book.json', 'utf8')) as { chapters: BookChapter[] }).chapters;
const context = { reference: { ...studyProps().content.reference, bookCode: 'NUM', normalized: 'NUM', scope: 'book' as const }, chapters };
const generated = { text: 'Technical transport response.', basis: 'scripture', references: [{ chapter: 36, verse: 13 }] };

function setup(status = 200, paid = false, invalid = false) {
  const send = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>().mockImplementation(async url => String(url).endsWith('/models')
    ? Response.json({ data: [{ id: FREE_STUDY_MODEL, pricing: { prompt: paid ? '1' : '0', completion: '0', request: '0' }, supported_parameters: ['response_format', 'structured_outputs'], context_length: 1024000 }] })
    : status !== 200 ? new Response(null, { status }) : Response.json({ model: FREE_STUDY_MODEL, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: invalid ? '{}' : JSON.stringify(generated) } }], usage: { cost: 0 } }));
  const reader = new FreeStudyReading('a'.repeat(40), send) as FreeStudyReading & { answer(input: typeof context, question: string): Promise<typeof generated> };
  return { reader, send };
}

it('uses the configured free provider once for a whole-book question and includes the final chapter/verse', async () => {
  const { reader, send } = setup();
  expect(await reader.answer(context, 'O que acontece no final?')).toMatchObject({ ...generated, promptVersion: 'study-question-v2' });
  expect(send).toHaveBeenCalledTimes(2);
  const payload = JSON.parse(send.mock.calls[1]![1]!.body as string) as { model: string; messages: { content: string }[]; provider: unknown; max_tokens: number };
  expect(payload.model).toBe(FREE_STUDY_MODEL);
  expect(payload.provider).toEqual({ max_price: { prompt: 0, completion: 0, request: 0 }, require_parameters: true, allow_fallbacks: false });
  expect(payload.max_tokens).toBe(4096);
  expect(payload.messages.map(message => message.content).join('\n')).toContain(chapters[35]!.verses.at(-1)!.text);
  expect(payload.messages.map(message => message.content).join('\n')).toContain('O que acontece no final?');
});

it('does not send a question if the advertised model is paid', async () => {
  const { reader, send } = setup(200, true);
  await expect(reader.answer(context, 'Pergunta?')).rejects.toBeInstanceOf(StudyGenerationUnavailableError);
  expect(send).toHaveBeenCalledTimes(1);
});

it('preserves quota errors without retry or paid fallback', async () => {
  const { reader, send } = setup(429);
  await expect(reader.answer(context, 'Pergunta?')).rejects.toBeInstanceOf(StudyGenerationQuotaError);
  expect(send).toHaveBeenCalledTimes(2);
});

it('rejects malformed provider output', async () => {
  const { reader } = setup(200, false, true);
  await expect(reader.answer(context, 'Pergunta?')).rejects.toBeInstanceOf(StudyGenerationUnavailableError);
});
