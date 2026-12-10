import type { CanonicalStudyContent, CanonicalBookContent, StudyReadingPort } from '../modules/study/application/ports';
import type { StudyReading } from '../modules/study/domain/study';
import { StudyGenerationUnavailableError, StudyGenerationSetupError, StudyGenerationQuotaError, StudyGenerationBusyError, StudyGenerationInputError, StudyBookCapacityError } from '../modules/study/application/errors';
import { studyReadingContext, studyReadingMessages, studyReadingResponseFormat, decodeStudyReading } from './study-reading-prompt';
import { z } from 'zod';
import { bookStudyMessages, bookStudyResponseFormat, decodeBookStudy } from './book-study-prompt';
import type { StudyQuestionContext, StudyQuestionDraft } from '../modules/study/domain/study-question';
import { questionDraft, studyQuestionRequest } from './study-question-prompt';
import type { BibleChatContext, BibleChatDraft } from '../modules/ai-assistant/domain/bible-chat';
import { bibleChatDraft, bibleChatRequest } from './bible-chat-prompt';

export const FREE_STUDY_MODEL = 'nvidia/nemotron-3.5-super-vl:free';
const zero = z.string().regex(/^0(?:\.0+)?$/);
const freeModel = z.object({ id: z.literal(FREE_STUDY_MODEL), pricing: z.object({ prompt: zero, completion: zero, request: zero.optional() }),
  supported_parameters: z.array(z.string()).refine(values => values.includes('response_format')), context_length: z.number().int().positive().optional() });
const completion = z.object({
  model: z.string().refine(value => value === FREE_STUDY_MODEL || value === FREE_STUDY_MODEL.replace(/:free$/, '')),
  choices: z.array(z.object({ index: z.literal(0), finish_reason: z.literal('stop'), message: z.object({ role: z.literal('assistant'), content: z.string().min(1) }) })).length(1),
  usage: z.object({ cost: z.literal(0).optional() }).optional(),
});
const providerError = z.object({ code: z.number(), metadata: z.object({ provider_code: z.string().trim().min(1).max(128).optional(), provider_name: z.string().trim().min(1).max(128).optional() }).optional() });

function retryDelay(value: string | null): number | undefined {
  if (!value || value.length > 64) return undefined;
  const seconds = /^\d+$/.test(value) ? Number(value)
    : value.endsWith(' GMT') ? Math.ceil((Date.parse(value) - Date.now()) / 1000) : NaN;
  return Number.isSafeInteger(seconds) && seconds > 0 && seconds <= 86400 ? seconds : undefined;
}

async function readJson(response: Response, maximum: number): Promise<unknown> {
  if (Number(response.headers.get('content-length')) > maximum) { await response.body?.cancel(); throw new StudyGenerationUnavailableError(); }
  const reader = response.body?.getReader();
  if (!reader) throw new StudyGenerationUnavailableError();
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > maximum) { await reader.cancel(); throw new StudyGenerationUnavailableError(); }
      chunks.push(part.value);
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))) as unknown;
}

export class FreeStudyReading implements StudyReadingPort {
  private cooldown: { until: number; providerBusy: boolean } | undefined;
  constructor(private readonly apiKey: string, private readonly send: typeof fetch = fetch) {}
  async answerBible(context: BibleChatContext, signal?: AbortSignal): Promise<BibleChatDraft> {
    const request = bibleChatRequest(context);
    const content = await this.complete(request.messages, request.schema, Boolean(context.study && context.study.chapters.length > 1), 4096, signal);
    try { return { ...bibleChatDraft.parse(JSON.parse(content)), modelId: FREE_STUDY_MODEL, promptVersion: 'bible-chat-v1' }; }
    catch (cause) { throw new StudyGenerationUnavailableError('Invalid Bible chat response', { cause }); }
  }

  private limited(providerBusy: boolean, seconds?: number): StudyGenerationQuotaError | StudyGenerationBusyError {
    const error = providerBusy ? new StudyGenerationBusyError() : new StudyGenerationQuotaError();
    if (seconds !== undefined) error.retryAfterSeconds = seconds;
    return error;
  }

  private failure(response: Response, status: number, detail?: unknown): Error {
    if (status === 401 || status === 403) return new StudyGenerationSetupError();
    if (status !== 402 && status !== 429 && status !== 503) return new StudyGenerationUnavailableError();
    const parsed = providerError.safeParse(detail);
    const metadata = parsed.success ? parsed.data.metadata : undefined;
    const providerBusy = status === 503 || (status === 429 && response.headers.get('x-ratelimit-remaining') === null && Boolean(metadata?.provider_code || metadata?.provider_name));
    const seconds = status === 402 ? undefined : retryDelay(response.headers.get('retry-after'));
    if (seconds !== undefined) this.cooldown = { until: Date.now() + seconds * 1000, providerBusy };
    return this.limited(providerBusy, seconds);
  }
  async generate(canon: CanonicalStudyContent): Promise<StudyReading> {
    if (!/^[A-Za-z0-9_-]{32,512}$/.test(this.apiKey)) throw new StudyGenerationSetupError();
    const context = studyReadingContext(canon, true);
    const content = await this.complete(studyReadingMessages(canon, context, true), studyReadingResponseFormat(context, canon.passage));
    try { return decodeStudyReading(content, canon, context, FREE_STUDY_MODEL, 'six-questions-openrouter-v8'); }
    catch (cause) { throw new StudyGenerationUnavailableError('Invalid study response', { cause }); }
  }
  async generateBook(canon: CanonicalBookContent) {
    const content = await this.complete(bookStudyMessages(canon), bookStudyResponseFormat(canon), true);
    try { return decodeBookStudy(content, canon, FREE_STUDY_MODEL); }
    catch (cause) { throw new StudyGenerationUnavailableError('Invalid whole-book response', { cause }); }
  }
  async answer(context: StudyQuestionContext, question: string): Promise<StudyQuestionDraft> {
    const request = studyQuestionRequest(context, question);
    const content = await this.complete(request.messages, request.schema, context.reference.scope === 'book', 4096);
    try { return { ...questionDraft.parse(JSON.parse(content)), modelId: FREE_STUDY_MODEL, promptVersion: 'study-question-v2' }; }
    catch (cause) { throw new StudyGenerationUnavailableError('Invalid study question response', { cause }); }
  }
  private async complete(messages: { role: 'system' | 'user'; content: string }[], schema: unknown, wholeBook = false, outputTokens = wholeBook ? 16384 : 4096, signal?: AbortSignal): Promise<string> {
    if (!/^[A-Za-z0-9_-]{32,512}$/.test(this.apiKey)) throw new StudyGenerationSetupError();
    if (this.cooldown) {
      const seconds = Math.ceil((this.cooldown.until - Date.now()) / 1000);
      if (seconds > 0) throw this.limited(this.cooldown.providerBusy, seconds);
      this.cooldown = undefined;
    }
    if (wholeBook && Buffer.byteLength(JSON.stringify(messages), 'utf8') > 1000000) throw new StudyBookCapacityError();
    try {
      signal?.throwIfAborted();
      const deadline = (milliseconds: number) => signal ? AbortSignal.any([signal, AbortSignal.timeout(milliseconds)]) : AbortSignal.timeout(milliseconds);
      const modelsResponse = await this.send('https://openrouter.ai/api/v1/models', {
        method: 'GET', redirect: 'error', signal: deadline(90000), headers: { Accept: 'application/json' },
      });
      if (!modelsResponse.ok) {
        if (modelsResponse.status === 429 || modelsResponse.status === 503) {
          const body = await readJson(modelsResponse, 16384).catch(() => undefined);
          const detail = z.object({ error: z.unknown() }).safeParse(body);
          throw this.failure(modelsResponse, modelsResponse.status, detail.success ? detail.data.error : undefined);
        }
        await modelsResponse.body?.cancel(); throw new StudyGenerationUnavailableError();
      }
      const catalog = z.object({ data: z.array(z.object({ id: z.string() }).passthrough()) }).parse(await readJson(modelsResponse, 8388608));
      const model = freeModel.parse(catalog.data.find(model => model.id === FREE_STUDY_MODEL));
      const request = JSON.stringify({ model: FREE_STUDY_MODEL, messages,
        temperature: 0.2, max_tokens: outputTokens, reasoning: { effort: 'low', exclude: true },
        response_format: model.supported_parameters.includes('structured_outputs') ? schema : { type: 'json_object' },
        provider: { max_price: { prompt: 0, completion: 0, request: 0 }, require_parameters: true, allow_fallbacks: false },
      });
      if (wholeBook && (Buffer.byteLength(request, 'utf8') > 1000000 || !model.context_length || Buffer.byteLength(request, 'utf8') + outputTokens > model.context_length)) throw new StudyBookCapacityError();
      const response = await this.send('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST', redirect: 'error', signal: deadline(wholeBook ? 180000 : 90000),
        headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: request,
      });
      if (!response.ok) {
        const body = await readJson(response, 16384).catch(() => undefined);
        const detail = z.object({ error: z.unknown() }).safeParse(body);
        throw this.failure(response, response.status, detail.success ? detail.data.error : undefined);
      }
      const body: unknown = await readJson(response, 131072);
      const failure = z.object({ error: z.unknown().optional(), choices: z.array(z.object({ error: z.unknown().optional() })).optional() }).safeParse(body);
      const detail = failure.success ? failure.data.error ?? failure.data.choices?.[0]?.error : undefined;
      if (detail !== undefined && detail !== null) {
        const parsed = providerError.safeParse(detail);
        throw this.failure(response, parsed.success ? parsed.data.code : 502, detail);
      }
      const result = completion.parse(body);
      return result.choices[0]!.message.content;
    } catch (cause) {
      if (cause instanceof StudyGenerationSetupError || cause instanceof StudyGenerationQuotaError || cause instanceof StudyGenerationBusyError || cause instanceof StudyGenerationInputError) throw cause;
      // Upstream messages/headers may contain credentials; only our generic error crosses the boundary.
      throw new StudyGenerationUnavailableError('Free study generation unavailable', { cause });
    }
  }
}
