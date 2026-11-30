import { readFileSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { FreeStudyReading, FREE_STUDY_MODEL } from '../../src/infrastructure/free-study-reading';
import { configuredStudyReading } from '../../src/infrastructure/study-reading.module';
import {
  StudyGenerationUnavailableError,
  StudyGenerationSetupError,
  StudyGenerationQuotaError,
} from '../../src/modules/study/application/errors';
import type { CanonicalStudyContent } from '../../src/modules/study/application/ports';
import { canonVerses } from '../helpers/canon';
import { studyContent } from '../helpers/study';

const canonManifest = JSON.parse(
  readFileSync('test/fixtures/biblical-canon/porbr2018/manifest.json', 'utf8'),
) as { translation: { attribution: string; licenseUrl: string } };

function validCanonicalContent(): CanonicalStudyContent {
  const base = studyContent();
  const genVerses = canonVerses
    .filter(v => v.bookCode === 'GEN' && v.chapter === 1)
    .sort((a, b) => a.number - b.number);

  return {
    reference: base.reference,
    passage: {
      verses: [{ number: 1, text: genVerses.find(v => v.number === 1)!.text }],
      attribution: canonManifest.translation.attribution,
      licenseUrl: canonManifest.translation.licenseUrl,
    },
    chapter: {
      verses: genVerses.map(v => ({ number: v.number, text: v.text })),
      attribution: canonManifest.translation.attribution,
      licenseUrl: canonManifest.translation.licenseUrl,
    },
  };
}

function fakeModelsResponse(modelId = FREE_STUDY_MODEL, promptPrice = '0', completionPrice = '0', supportedParams = ['tools', 'response_format']) {
  return {
    data: [
      {
        id: modelId,
        pricing: {
          prompt: promptPrice,
          completion: completionPrice,
          request: '0',
          image: '0',
        },
        supported_parameters: supportedParams,
      },
    ],
  };
}

function fakeChatResponse(answersJson: string, modelName = FREE_STUDY_MODEL, cost = 0) {
  return {
    id: 'gen-test-123',
    model: modelName,
    choices: [
      {
        index: 0,
        finish_reason: 'stop',
        message: {
          role: 'assistant',
          content: answersJson,
        },
      },
    ],
    usage: {
      prompt_tokens: 150,
      completion_tokens: 200,
      total_tokens: 350,
      cost,
    },
  };
}

function validSixJsonAnswers() {
  return JSON.stringify({
    answers: [
      { kind: 'authorship', text: 'O texto bíblico fornecido não identifica explicitamente o autor deste livro.', verseNumbers: [] },
      { kind: 'context', text: 'Contexto de Gênesis 1.', verseNumbers: [1] },
      { kind: 'meaning', text: 'Deus cria os céus e a terra.', verseNumbers: [1] },
      { kind: 'god', text: 'Deus é Criador soberano.', verseNumbers: [1] },
      { kind: 'humanity', text: 'Humanidade dependente.', verseNumbers: [1] },
      { kind: 'application', text: 'Adorar o Criador no dia a dia.', verseNumbers: [1] },
    ],
  });
}

function legacyFiveJsonAnswers() {
  return JSON.stringify({
    answers: [
      { kind: 'context', text: 'Contexto de Gênesis 1.', verseNumbers: [1] },
      { kind: 'meaning', text: 'Deus cria os céus e a terra.', verseNumbers: [1] },
      { kind: 'god', text: 'Deus é Criador soberano.', verseNumbers: [1] },
      { kind: 'humanity', text: 'Humanidade dependente.', verseNumbers: [1] },
      { kind: 'application', text: 'Adorar o Criador no dia a dia.', verseNumbers: [1] },
    ],
  });
}

type SchemaVariant = {
  type: string;
  properties: {
    kind: { type: string; enum: [string] };
    text: { type: string; minLength: number; maxLength: number };
    verseNumbers: { type: string; minItems?: number; items: { type: string; enum: number[] } };
  };
  required: string[];
  additionalProperties: boolean;
};

describe('FreeStudyReading unit tests (S10-T008)', () => {
  const dummyApiKey = 'test-openrouter-key-ascii-1234567890abcdef12345';

  it('successful flow: GET models confirms free pricing & response_format, POST completions receives 6 answers and populates StudyReading', async () => {
    const canon = validCanonicalContent();
    const calls: { url: string; init?: RequestInit | undefined }[] = [];

    const fakeSend: typeof fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });

      if (url === 'https://openrouter.ai/api/v1/models') {
        return new Response(JSON.stringify(fakeModelsResponse()), { status: 200 });
      }
      if (url === 'https://openrouter.ai/api/v1/chat/completions') {
        return new Response(JSON.stringify(fakeChatResponse(validSixJsonAnswers())), { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    });

    const reader = new FreeStudyReading(dummyApiKey, fakeSend);
    const reading = await reader.generate(canon);

    expect(reading).toBeDefined();
    expect(reading.answers).toHaveLength(6);
    expect(reading.answers.map(a => a.kind)).toEqual(['authorship', 'context', 'meaning', 'god', 'humanity', 'application']);
    expect(reading.answers[0]?.verseNumbers).toEqual([]);
    expect(reading.promptVersion).toBe('six-questions-openrouter-v8');
    expect(reading.context.attribution).toBe(canon.passage.attribution);

    // Verify GET models call: no auth header, redirect: error
    expect(calls[0]?.url).toBe('https://openrouter.ai/api/v1/models');
    expect((calls[0]?.init?.headers as Record<string, string>)?.Authorization).toBeUndefined();
    expect(calls[0]?.init?.redirect).toBe('error');

    // Verify POST completions call: auth Bearer, key in header only, redirect: error, no retries
    expect(calls[1]?.url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect((calls[1]?.init?.headers as Record<string, string>)?.Authorization).toBe(`Bearer ${dummyApiKey}`);
    expect(calls[1]?.init?.redirect).toBe('error');

    const body = JSON.parse(calls[1]?.init?.body as string);
    expect(body.model).toBe(FREE_STUDY_MODEL);
    expect(body.provider).toEqual({
      max_price: { prompt: 0, completion: 0, request: 0 },
      require_parameters: true,
      allow_fallbacks: false,
    });
    expect(body.response_format).toEqual({ type: 'json_object' });

    // The user message must contain the JSON schema in 'formatoDaResposta' using items.anyOf with 6 variants
    const userMessage = body.messages.find((m: { role: string }) => m.role === 'user');
    expect(userMessage).toBeDefined();
    const userContent = JSON.parse(userMessage.content);

    // Verify 6 questions sent in user content with authorship first
    expect(userContent.perguntas).toHaveLength(6);
    expect(userContent.perguntas[0]).toEqual({ kind: 'authorship', pergunta: 'Quem escreveu?' });

    expect(userContent.formatoDaResposta).toBeDefined();
    expect(userContent.formatoDaResposta.type).toBe('object');
    expect(userContent.formatoDaResposta.properties.answers.minItems).toBe(6);
    expect(userContent.formatoDaResposta.properties.answers.maxItems).toBe(6);

    const userVariants = userContent.formatoDaResposta.properties.answers.items.anyOf as SchemaVariant[];
    expect(Array.isArray(userVariants)).toBe(true);
    expect(userVariants).toHaveLength(6);
    const userVariantByKind = Object.fromEntries(userVariants.map(v => [v.properties.kind.enum[0], v]));

    // Authorship variant allows empty verseNumbers (minItems is 0 or undefined)
    expect(userVariantByKind.authorship?.properties.verseNumbers.minItems ?? 0).toBe(0);
    expect(userVariantByKind.authorship?.properties.verseNumbers.items.enum).toEqual(canon.chapter.verses.map(v => v.number));

    // Other questions require at least 1 verse number
    expect(userVariantByKind.context?.properties.verseNumbers.minItems).toBe(1);
    expect(userVariantByKind.meaning?.properties.verseNumbers.minItems).toBe(1);
    expect(userVariantByKind.meaning?.properties.verseNumbers.items.enum).toEqual([1]);
    expect(userVariantByKind.application?.properties.verseNumbers.items.enum).toEqual([1]);
    expect(userVariantByKind.context?.properties.verseNumbers.items.enum).toEqual(canon.chapter.verses.map(v => v.number));

    expect(body.models).toBeUndefined();
    expect(body.plugins).toBeUndefined();
    expect(body.tools).toBeUndefined();
  });

  it('successful flow with structured_outputs: GET models announces structured_outputs and POST completions uses strict json_schema with 6 anyOf variants', async () => {
    const base = validCanonicalContent();
    const verse1Text = base.passage.verses[0]!.text;
    const verse2Text = 'E a terra estava desordenada e vazia, e as trevas estavam sobre a face do abismo, e o Espírito de Deus se movia sobre a face das águas. ';

    const canon: CanonicalStudyContent = {
      reference: base.reference,
      passage: {
        verses: [{ number: 1, text: verse1Text }],
        attribution: canonManifest.translation.attribution,
        licenseUrl: canonManifest.translation.licenseUrl,
      },
      chapter: {
        verses: [
          { number: 1, text: verse1Text },
          { number: 2, text: verse2Text },
        ],
        attribution: canonManifest.translation.attribution,
        licenseUrl: canonManifest.translation.licenseUrl,
      },
    };

    const calls: { url: string; init?: RequestInit | undefined }[] = [];

    const fakeSend: typeof fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });

      if (url === 'https://openrouter.ai/api/v1/models') {
        return new Response(
          JSON.stringify(fakeModelsResponse(FREE_STUDY_MODEL, '0', '0', ['tools', 'response_format', 'structured_outputs'])),
          { status: 200 },
        );
      }
      if (url === 'https://openrouter.ai/api/v1/chat/completions') {
        return new Response(JSON.stringify(fakeChatResponse(validSixJsonAnswers())), { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    });

    const reader = new FreeStudyReading(dummyApiKey, fakeSend);
    const reading = await reader.generate(canon);

    expect(reading).toBeDefined();
    expect(reading.answers).toHaveLength(6);
    expect(reading.answers.map(a => a.kind)).toEqual(['authorship', 'context', 'meaning', 'god', 'humanity', 'application']);
    expect(reading.promptVersion).toBe('six-questions-openrouter-v8');

    const body = JSON.parse(calls[1]?.init?.body as string);
    const responseSchema = body.response_format?.json_schema?.schema;
    expect(body.response_format?.type).toBe('json_schema');
    expect(body.response_format?.json_schema?.strict).toBe(true);
    expect(responseSchema).toBeDefined();
    expect(responseSchema.properties.answers.minItems).toBe(6);
    expect(responseSchema.properties.answers.maxItems).toBe(6);

    const variants = responseSchema.properties.answers.items.anyOf as SchemaVariant[];
    expect(Array.isArray(variants)).toBe(true);
    expect(variants).toHaveLength(6);

    const variantByKind = Object.fromEntries(variants.map(v => [v.properties.kind.enum[0], v]));
    expect(variantByKind.authorship?.properties.verseNumbers.minItems ?? 0).toBe(0);
    expect(variantByKind.meaning?.properties.verseNumbers.items.enum).toEqual([1]);
    expect(variantByKind.application?.properties.verseNumbers.items.enum).toEqual([1]);
    expect(variantByKind.context?.properties.verseNumbers.items.enum).toEqual([1, 2]);
    expect(variantByKind.god?.properties.verseNumbers.items.enum).toEqual([1, 2]);
    expect(variantByKind.humanity?.properties.verseNumbers.items.enum).toEqual([1, 2]);

    for (const kind of ['context', 'meaning', 'god', 'humanity', 'application']) {
      const v = variantByKind[kind];
      expect(v).toBeDefined();
      expect(v?.properties.verseNumbers.minItems).toBe(1);
    }
  });

  it('rejects upstream completion returning legacy 5 answers with StudyGenerationUnavailableError', async () => {
    const canon = validCanonicalContent();

    const fakeSend: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse()), { status: 200 });
      if (url.includes('/chat/completions')) {
        return new Response(JSON.stringify(fakeChatResponse(legacyFiveJsonAnswers())), { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    });

    const reader = new FreeStudyReading(dummyApiKey, fakeSend);
    await expect(reader.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
  });

  it('rejects upstream completion when authorship cites verse not present in context with StudyGenerationUnavailableError', async () => {
    const canon = validCanonicalContent();
    const badVerseJson = JSON.stringify({
      answers: [
        { kind: 'authorship', text: 'Autor desconhecido.', verseNumbers: [999] },
        { kind: 'context', text: 'Contexto de Gênesis 1.', verseNumbers: [1] },
        { kind: 'meaning', text: 'Deus cria os céus e a terra.', verseNumbers: [1] },
        { kind: 'god', text: 'Deus é Criador soberano.', verseNumbers: [1] },
        { kind: 'humanity', text: 'Humanidade dependente.', verseNumbers: [1] },
        { kind: 'application', text: 'Adorar o Criador no dia a dia.', verseNumbers: [1] },
      ],
    });

    const fakeSend: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse()), { status: 200 });
      if (url.includes('/chat/completions')) {
        return new Response(JSON.stringify(fakeChatResponse(badVerseJson)), { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    });

    const reader = new FreeStudyReading(dummyApiKey, fakeSend);
    await expect(reader.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
  });

  it('rejects upstream completion when non-authorship question has empty verseNumbers with StudyGenerationUnavailableError', async () => {
    const canon = validCanonicalContent();
    const emptyContextVerseJson = JSON.stringify({
      answers: [
        { kind: 'authorship', text: 'Autor desconhecido.', verseNumbers: [] },
        { kind: 'context', text: 'Contexto de Gênesis 1.', verseNumbers: [] }, // Invalid: empty citations on context
        { kind: 'meaning', text: 'Deus cria os céus e a terra.', verseNumbers: [1] },
        { kind: 'god', text: 'Deus é Criador soberano.', verseNumbers: [1] },
        { kind: 'humanity', text: 'Humanidade dependente.', verseNumbers: [1] },
        { kind: 'application', text: 'Adorar o Criador no dia a dia.', verseNumbers: [1] },
      ],
    });

    const fakeSend: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse()), { status: 200 });
      if (url.includes('/chat/completions')) {
        return new Response(JSON.stringify(fakeChatResponse(emptyContextVerseJson)), { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    });

    const reader = new FreeStudyReading(dummyApiKey, fakeSend);
    await expect(reader.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
  });

  it('accepts whole chapter selection (> 10 verses) in FreeStudyReading (S10-T008)', async () => {
    const base = validCanonicalContent();
    const fifteenVerses = Array.from({ length: 15 }, (_, i) => ({
      number: i + 1,
      text: `Versículo ${i + 1} de Gênesis 1 para teste de capítulo integral.`,
    }));
    const wholeChapterCanon: CanonicalStudyContent = {
      ...base,
      reference: {
        ...base.reference,
        fromVerse: 1,
        toVerse: 15,
        normalized: 'GEN 1:1-15',
      },
      chapter: {
        ...base.chapter,
        verses: fifteenVerses,
      },
      passage: {
        verses: fifteenVerses,
        attribution: base.chapter.attribution,
        licenseUrl: base.chapter.licenseUrl,
      },
    };

    const fakeSend: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === 'https://openrouter.ai/api/v1/models') {
        return new Response(JSON.stringify(fakeModelsResponse()), { status: 200 });
      }
      if (url === 'https://openrouter.ai/api/v1/chat/completions') {
        return new Response(JSON.stringify(fakeChatResponse(validSixJsonAnswers())), { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    });

    const reader = new FreeStudyReading(dummyApiKey, fakeSend);
    const reading = await reader.generate(wholeChapterCanon);
    expect(reading).toBeDefined();
    expect(reading.answers).toHaveLength(6);
    expect(reading.answers[0]?.kind).toBe('authorship');
  });

  it('privacy sentinel: verifies omission of extra private fields from canon and credentials in payload', async () => {
    const baseCanon = validCanonicalContent();
    const canonWithPrivates = {
      ...baseCanon,
      userToken: 'SECRET_USER_JWT_123',
      ownerEmail: 'user@private.domain',
      databaseUrl: 'postgresql://user:pass@localhost:5432/db',
    } as unknown as CanonicalStudyContent;

    let postBodyStr = '';
    const fakeSend: typeof fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse()), { status: 200 });
      if (url.includes('/chat/completions')) {
        postBodyStr = String(init?.body);
        return new Response(JSON.stringify(fakeChatResponse(validSixJsonAnswers())), { status: 200 });
      }
      return new Response('ok', { status: 200 });
    });

    const reader = new FreeStudyReading(dummyApiKey, fakeSend);
    await reader.generate(canonWithPrivates);

    expect(postBodyStr).not.toContain(dummyApiKey);
    expect(postBodyStr).not.toContain('SECRET_USER_JWT_123');
    expect(postBodyStr).not.toContain('user@private.domain');
    expect(postBodyStr).not.toContain('postgresql');
  });

  it('rejects with StudyGenerationSetupError and zero fetch calls when apiKey is empty, whitespace, or invalid format', async () => {
    const canon = validCanonicalContent();
    const fakeSend = jest.fn();

    for (const badKey of ['', '   ', 'short', 'key with spaces 123456789012345678901234567890']) {
      const reader = new FreeStudyReading(badKey, fakeSend as unknown as typeof fetch);
      await expect(reader.generate(canon)).rejects.toThrow(StudyGenerationSetupError);
    }
    expect(fakeSend).not.toHaveBeenCalled();
  });

  it.each([
    [401, StudyGenerationSetupError],
    [403, StudyGenerationSetupError],
    [402, StudyGenerationQuotaError],
    [429, StudyGenerationQuotaError],
  ] as const)('maps HTTP %s to %s without retrying', async (statusCode, expectedError) => {
    const canon = validCanonicalContent();
    let postCalls = 0;

    const fakeSend: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse()), { status: 200 });
      if (url.includes('/chat/completions')) {
        postCalls++;
        return new Response('Auth or Quota failure', { status: statusCode });
      }
      return new Response('Not found', { status: 404 });
    });

    const reader = new FreeStudyReading(dummyApiKey, fakeSend);
    await expect(reader.generate(canon)).rejects.toThrow(expectedError);
    expect(postCalls).toBe(1);
  });

  it('strict pricing checks: paid pricing or missing response_format causes zero POST calls', async () => {
    const canon = validCanonicalContent();
    let postAttempted = false;

    // 1. Paid prompt price
    const paidPromptSend: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse(FREE_STUDY_MODEL, '0.001', '0')), { status: 200 });
      if (url.includes('/chat/completions')) {
        postAttempted = true;
        return new Response('{}', { status: 200 });
      }
      return new Response('ok', { status: 200 });
    });

    const readerPaidPrompt = new FreeStudyReading(dummyApiKey, paidPromptSend);
    await expect(readerPaidPrompt.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
    expect(postAttempted).toBe(false);

    // 2. Paid completion price
    const paidCompletionSend: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse(FREE_STUDY_MODEL, '0', '0.002')), { status: 200 });
      if (url.includes('/chat/completions')) {
        postAttempted = true;
        return new Response('{}', { status: 200 });
      }
      return new Response('ok', { status: 200 });
    });

    const readerPaidCompletion = new FreeStudyReading(dummyApiKey, paidCompletionSend);
    await expect(readerPaidCompletion.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
    expect(postAttempted).toBe(false);

    // 3. Missing response_format in supported_parameters
    const missingFormatSend: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse(FREE_STUDY_MODEL, '0', '0', ['tools'])), { status: 200 });
      if (url.includes('/chat/completions')) {
        postAttempted = true;
        return new Response('{}', { status: 200 });
      }
      return new Response('ok', { status: 200 });
    });

    const readerMissingFormat = new FreeStudyReading(dummyApiKey, missingFormatSend);
    await expect(readerMissingFormat.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
    expect(postAttempted).toBe(false);
  });

  it('rejects with StudyGenerationUnavailableError if chat completions cost > 0 or unexpected model returned', async () => {
    const canon = validCanonicalContent();

    // Non-zero cost in usage
    const fakeSendCost: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse()), { status: 200 });
      if (url.includes('/chat/completions')) {
        return new Response(JSON.stringify(fakeChatResponse(validSixJsonAnswers(), FREE_STUDY_MODEL, 0.05)), { status: 200 });
      }
      return new Response('ok', { status: 200 });
    });

    const readerCost = new FreeStudyReading(dummyApiKey, fakeSendCost);
    await expect(readerCost.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);

    // Unexpected model returned
    const fakeSendModel: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse()), { status: 200 });
      if (url.includes('/chat/completions')) {
        return new Response(JSON.stringify(fakeChatResponse(validSixJsonAnswers(), 'anthropic/claude-3-haiku')), { status: 200 });
      }
      return new Response('ok', { status: 200 });
    });

    const readerModel = new FreeStudyReading(dummyApiKey, fakeSendModel);
    await expect(readerModel.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
  });
});

describe('Free provider recovery without automatic retries', () => {
  const key = 'technical-provider-recovery-key-01234567890123456789';
  afterEach(() => { jest.restoreAllMocks(); });
  const sendFailure = (status: number, retryAfter?: string, metadata: object = {}) => jest.fn(async (input: RequestInfo | URL) =>
    String(input).endsWith('/models') ? Response.json(fakeModelsResponse())
      : Response.json({ error: { code: status, message: 'Private upstream text', metadata } }, { status, headers: retryAfter === undefined ? {} : { 'Retry-After': retryAfter } }));

  it('distinguishes a provider limit from the platform quota without leaking its metadata', async () => {
    const send = sendFailure(429, '30', { provider_code: 'rate_limited', provider_name: key, raw: key });
    const error: unknown = await new FreeStudyReading(key, send).generate(validCanonicalContent()).catch(error => error as unknown);
    expect(error).toBeInstanceOf(StudyGenerationUnavailableError);
    expect(error).not.toBeInstanceOf(StudyGenerationQuotaError);
    expect(error).toMatchObject({ retryAfterSeconds: 30 });
    expect(JSON.stringify(error)).not.toContain(key);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('rejects actions locally during the stated wait and only resumes on an explicit action after it expires', async () => {
    let now = Date.parse('2026-11-30T00:00:00Z'); jest.spyOn(Date, 'now').mockImplementation(() => now);
    let posts = 0;
    const send = jest.fn(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/models')) return Response.json(fakeModelsResponse());
      posts++;
      return posts === 1 ? Response.json({ error: { code: 429 } }, { status: 429, headers: { 'Retry-After': '30' } }) : Response.json(fakeChatResponse(validSixJsonAnswers()));
    });
    const reader = new FreeStudyReading(key, send);
    await expect(reader.generate(validCanonicalContent())).rejects.toMatchObject({ retryAfterSeconds: 30 });
    now += 1000;
    await expect(reader.generate(validCanonicalContent())).rejects.toMatchObject({ retryAfterSeconds: 29 });
    expect(send).toHaveBeenCalledTimes(2);
    now += 30000;
    expect(posts).toBe(1);
    await expect(reader.generate(validCanonicalContent())).resolves.toMatchObject({ answers: expect.any(Array) as unknown });
    expect(posts).toBe(2); expect(send).toHaveBeenCalledTimes(4);
  });

  it('retains a safe delay for the original platform quota classification', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-11-30T00:00:00Z'));
    const reader = new FreeStudyReading(key, sendFailure(429, '45'));
    await expect(reader.generate(validCanonicalContent())).rejects.toBeInstanceOf(StudyGenerationQuotaError);
    await expect(reader.generate(validCanonicalContent())).rejects.toMatchObject({ retryAfterSeconds: 45 });
  });

  it('accepts a future HTTP date without passing the raw header to application errors', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-11-30T00:00:00Z'));
    const reader = new FreeStudyReading(key, sendFailure(503, 'Mon, 30 Nov 2026 00:00:30 GMT'));
    await expect(reader.generate(validCanonicalContent())).rejects.toMatchObject({ retryAfterSeconds: 30 });
  });

  it.each(['0', '-1', '3.5', 'NaN', 'Infinity', '9999999999', 'not-a-date'])('does not copy an unsafe Retry-After value %s or block future explicit actions', async header => {
    const send = sendFailure(429, header); const reader = new FreeStudyReading(key, send);
    const error: unknown = await reader.generate(validCanonicalContent()).catch(error => error as unknown);
    expect(error).toBeInstanceOf(StudyGenerationQuotaError);
    expect(error).not.toHaveProperty('retryAfterSeconds', expect.anything());
    await expect(reader.generate(validCanonicalContent())).rejects.toBeInstanceOf(StudyGenerationQuotaError);
    expect(send).toHaveBeenCalledTimes(4);
  });

  it.each(['top', 'choice'])('recognizes a mid-generation error in a200 response (%s) instead of accepting partial content', async position => {
    const error = { code: 429, metadata: { provider_code: 'rate_limited' } };
    const send = jest.fn(async (input: RequestInfo | URL) => String(input).endsWith('/models') ? Response.json(fakeModelsResponse())
      : Response.json(position === 'top' ? { error } : { choices: [{ error }] }, { headers: { 'Retry-After': '12' } }));
    await expect(new FreeStudyReading(key, send).generate(validCanonicalContent())).rejects.toMatchObject({ retryAfterSeconds: 12 });
  });

  it('keeps successful completions with an explicit null choice error readable', async () => {
    const value = fakeChatResponse(validSixJsonAnswers()); Object.assign(value.choices[0]!, { error: null });
    const send = jest.fn(async (input: RequestInfo | URL) => Response.json(String(input).endsWith('/models') ? fakeModelsResponse() : value));
    await expect(new FreeStudyReading(key, send).generate(validCanonicalContent())).resolves.toHaveProperty('answers');
  });

  it('honors a temporary catalogue limit without attempting a completion', async () => {
    const send = jest.fn(async () => Response.json({ error: { code: 503 } }, { status: 503, headers: { 'Retry-After': '15' } }));
    const reader = new FreeStudyReading(key, send);
    await expect(reader.generate(validCanonicalContent())).rejects.toMatchObject({ retryAfterSeconds: 15 });
    await expect(reader.generate(validCanonicalContent())).rejects.toMatchObject({ retryAfterSeconds: 15 });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it.each([1, 86400])('accepts the valid retry boundary %i', async seconds => {
    await expect(new FreeStudyReading(key, sendFailure(429, String(seconds))).generate(validCanonicalContent())).rejects.toMatchObject({ retryAfterSeconds: seconds });
  });
});

describe('configuredStudyReading lazy key loader (S10-T008)', () => {
  const tmpRoot = resolve(tmpdir());

  it('preserves the wait across configured calls but reloads a deliberately changed key', async () => {
    const tempDir = resolve(tmpRoot, `test-recovery-study-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    expect(resolve(tempDir, '..')).toBe(tmpRoot); mkdirSync(tempDir);
    const first = 'technical-first-reader-key-01234567890123456789', second = 'technical-second-reader-key-01234567890123456789';
    const authorizations: string[] = [];
    const send = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith('/models')) return Response.json(fakeModelsResponse());
      authorizations.push(new Headers(init?.headers).get('Authorization')!);
      return Response.json({ error: { code: 429 } }, { status: 429, headers: { 'Retry-After': '30' } });
    });
    try {
      writeFileSync(join(tempDir, 'openrouter.key'), first); const reader = configuredStudyReading(tempDir, send);
      await expect(reader.generate(validCanonicalContent())).rejects.toBeInstanceOf(StudyGenerationQuotaError);
      await expect(reader.generate(validCanonicalContent())).rejects.toBeInstanceOf(StudyGenerationQuotaError);
      expect(authorizations).toEqual(['Bearer ' + first]);
      writeFileSync(join(tempDir, 'openrouter.key'), second);
      await expect(reader.generate(validCanonicalContent())).rejects.toBeInstanceOf(StudyGenerationQuotaError);
      expect(authorizations).toEqual(['Bearer ' + first, 'Bearer ' + second]);
    } finally { expect(resolve(tempDir, '..')).toBe(tmpRoot); rmSync(tempDir, { recursive: true, force: true }); }
  });

  it('happy path with isolated temp key file', async () => {
    const tempDir = resolve(join(tmpRoot, `test-happy-study-${Date.now()}-${Math.random().toString(36).slice(2)}`));
    expect(tempDir.startsWith(tmpRoot)).toBe(true);
    mkdirSync(tempDir, { recursive: true });

    try {
      const validKey = 'sk-or-v1-valid-ascii-openrouter-key-1234567890abcdef123';
      writeFileSync(join(tempDir, 'openrouter.key'), validKey, 'utf8');

      const fakeSend: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/models')) return new Response(JSON.stringify(fakeModelsResponse()), { status: 200 });
        if (url.includes('/chat/completions')) return new Response(JSON.stringify(fakeChatResponse(validSixJsonAnswers())), { status: 200 });
        return new Response('ok', { status: 200 });
      });

      const canon = validCanonicalContent();
      const reader = configuredStudyReading(tempDir, fakeSend);
      const res = await reader.generate(canon);
      expect(res.answers).toHaveLength(6);
      expect(res.answers[0]?.kind).toBe('authorship');
      expect(res.promptVersion).toBe('six-questions-openrouter-v8');
    } finally {
      if (existsSync(tempDir)) {
        rmSync(tempDir, { recursive: true, force: true });
      }
    }
  });

  it('throws StudyGenerationSetupError on missing home, missing key, directory-as-file, or oversized key without network calls', async () => {
    const canon = validCanonicalContent();
    const fakeSend = jest.fn();

    // 1. Undefined home
    const readerNoHome = configuredStudyReading(undefined, fakeSend as unknown as typeof fetch);
    await expect(readerNoHome.generate(canon)).rejects.toThrow(StudyGenerationSetupError);
    expect(fakeSend).not.toHaveBeenCalled();

    // 2. Relative home path (must be absolute)
    const readerRelative = configuredStudyReading('relative/path/home', fakeSend as unknown as typeof fetch);
    await expect(readerRelative.generate(canon)).rejects.toThrow(StudyGenerationSetupError);
    expect(fakeSend).not.toHaveBeenCalled();

    // 3. Isolated temp dir where openrouter.key is a directory instead of file
    const tempDirIsDirectory = resolve(join(tmpRoot, `test-dir-key-${Date.now()}-${Math.random().toString(36).slice(2)}`));
    expect(tempDirIsDirectory.startsWith(tmpRoot)).toBe(true);
    mkdirSync(join(tempDirIsDirectory, 'openrouter.key'), { recursive: true });

    try {
      const readerDir = configuredStudyReading(tempDirIsDirectory, fakeSend as unknown as typeof fetch);
      await expect(readerDir.generate(canon)).rejects.toThrow(StudyGenerationSetupError);
      expect(fakeSend).not.toHaveBeenCalled();
    } finally {
      if (existsSync(tempDirIsDirectory)) {
        rmSync(tempDirIsDirectory, { recursive: true, force: true });
      }
    }

    // 4. Isolated temp dir where openrouter.key is oversized (> 1024 bytes)
    const tempDirOversized = resolve(join(tmpRoot, `test-oversized-key-${Date.now()}-${Math.random().toString(36).slice(2)}`));
    expect(tempDirOversized.startsWith(tmpRoot)).toBe(true);
    mkdirSync(tempDirOversized, { recursive: true });

    try {
      writeFileSync(join(tempDirOversized, 'openrouter.key'), 'A'.repeat(1025), 'utf8');
      const readerOversized = configuredStudyReading(tempDirOversized, fakeSend as unknown as typeof fetch);
      await expect(readerOversized.generate(canon)).rejects.toThrow(StudyGenerationSetupError);
      expect(fakeSend).not.toHaveBeenCalled();
    } finally {
      if (existsSync(tempDirOversized)) {
        rmSync(tempDirOversized, { recursive: true, force: true });
      }
    }
  });
});
