import { readFileSync } from 'node:fs';
import { LocalStudyReading } from '../../src/infrastructure/local-study-reading';
import { studyReadingProfile } from '../../src/infrastructure/study-reading.module';
import type { InstalledRuntimeProfile } from '../../src/modules/ai-assistant/infrastructure/profile';
import type { ModelRuntimePort, ModelSession, ModelKind, ModelEndpoint } from '../../src/modules/ai-assistant/infrastructure/session';
import { StudyGenerationUnavailableError, StudyGenerationInputError } from '../../src/modules/study/application/errors';
import type { CanonicalStudyContent } from '../../src/modules/study/application/ports';
import { studyContent } from '../helpers/study';

// Fixture helpers
const canonManifest = JSON.parse(readFileSync('test/fixtures/biblical-canon/porbr2018/manifest.json', 'utf8')) as {
  translation: { attribution: string; licenseUrl: string };
};

function getBaseProfile(): InstalledRuntimeProfile {
  return {
    id: 'test-profile',
    promptVersion: 'local-study-reading-v1/six-questions-v1',
    messagesPrefix: [],
    embedding: {
      id: 'bge-m3',
      sha256: 'a'.repeat(64),
      dimensions: 1024,
      queryPrefix: '',
      file: 'bge-m3.gguf',
      bytes: 1000,
    },
    generation: {
      id: 'biblia-generation',
      sha256: 'b'.repeat(64),
      sampling: { temperature: 0.1, top_p: 0.9, top_k: 40, min_p: 0.05, presence_penalty: 0, seed: 42 },
      enableThinking: false,
      file: 'qwen.gguf',
      bytes: 2000,
    },
    limits: {
      generationOutputTokens: 900,
      generationContextTokens: 4096,
      embeddingContextTokens: 512,
      readinessSeconds: 120,
      inferenceSeconds: 120,
      operationSeconds: 300,
    },
    runtime: {
      executable: 'llama-server',
      engineCommit: 'abc',
      files: [],
      environmentAllowlist: [],
    },
  };
}

function validCanonicalContent(): CanonicalStudyContent {
  const base = studyContent();
  const genVerses = [
    { number: 1, text: 'No princípio criou Deus os céus e a terra. ' },
    { number: 2, text: 'E a terra estava desordenada e vazia, e as trevas estavam sobre a face do abismo, e o Espírito de Deus se movia sobre a face das águas. ' },
  ];

  return {
    reference: base.reference,
    passage: {
      verses: [{ number: 1, text: genVerses[0]!.text }],
      attribution: canonManifest.translation.attribution,
      licenseUrl: canonManifest.translation.licenseUrl,
    },
    chapter: {
      verses: genVerses,
      attribution: canonManifest.translation.attribution,
      licenseUrl: canonManifest.translation.licenseUrl,
    },
  };
}

function fakeCompletionEnvelope(content: string, finishReason: 'stop' | 'length' = 'stop') {
  return {
    id: 'chatcmpl-test',
    object: 'chat.completion',
    created: 1700000000,
    model: 'biblia-generation',
    choices: [
      {
        index: 0,
        finish_reason: finishReason,
        message: {
          role: 'assistant',
          content,
        },
      },
    ],
    usage: {
      prompt_tokens: 250,
      completion_tokens: 350,
      total_tokens: 600,
    },
  };
}

function validSixJsonAnswers() {
  return JSON.stringify({
    answers: [
      { kind: 'authorship', text: 'O texto bíblico fornecido não identifica explicitamente o autor de Gênesis.', verseNumbers: [] },
      { kind: 'context', text: 'Contexto de Gênesis 1 no princípio de tudo.', verseNumbers: [1] },
      { kind: 'meaning', text: 'Deus cria os céus e a terra do nada.', verseNumbers: [1] },
      { kind: 'god', text: 'Deus é o Criador soberano e transcendente.', verseNumbers: [1] },
      { kind: 'humanity', text: 'A humanidade é criatura dependente de Deus.', verseNumbers: [1] },
      { kind: 'application', text: 'Reconhecer e adorar o Criador na vida diária.', verseNumbers: [1] },
    ],
  });
}

function legacyFiveJsonAnswers() {
  return JSON.stringify({
    answers: [
      { kind: 'context', text: 'Contexto de Gênesis 1 no princípio de tudo.', verseNumbers: [1] },
      { kind: 'meaning', text: 'Deus cria os céus e a terra do nada.', verseNumbers: [1] },
      { kind: 'god', text: 'Deus é o Criador soberano e transcendente.', verseNumbers: [1] },
      { kind: 'humanity', text: 'A humanidade é criatura dependente de Deus.', verseNumbers: [1] },
      { kind: 'application', text: 'Reconhecer e adorar o Criador na vida diária.', verseNumbers: [1] },
    ],
  });
}

// Double: FakeModelRuntime that executes callback with isolated ModelSession fake
class FakeModelRuntime implements ModelRuntimePort {
  public lastEndpointCalled?: string;
  public lastBodyPosted?: unknown;
  public postedBodies: { endpoint: ModelEndpoint; body: unknown }[] = [];

  constructor(private readonly postHandler: (endpoint: ModelEndpoint, body: unknown) => Promise<unknown>) {}

  async run<T>(kind: ModelKind, execute: (session: ModelSession) => Promise<T>): Promise<T> {
    if (kind !== 'generation') {
      throw new Error(`Unexpected model kind in study reading: ${kind}`);
    }
    const fakeSession: ModelSession = {
      runtimeVersion: '1.0.0-test',
      post: async (endpoint: ModelEndpoint, body: unknown, maxResponseBytes: number) => {
        void maxResponseBytes;
        this.lastEndpointCalled = endpoint;
        this.lastBodyPosted = body;
        this.postedBodies.push({ endpoint, body });
        return this.postHandler(endpoint, body);
      },
    };
    return execute(fakeSession);
  }
}

describe('LocalStudyReading unit tests (S10-T008)', () => {
  const profile = studyReadingProfile(getBaseProfile());

  describe('Happy path & immutability', () => {
    it('produces StudyReading with 6 answers, citations, modelId, promptVersion and immutable context credits', async () => {
      const canon = validCanonicalContent();
      const rawJson = validSixJsonAnswers();

      const runtime = new FakeModelRuntime(async (endpoint, _body) => {
        void _body;
        if (endpoint === '/apply-template') {
          return { prompt: 'Fake formatted prompt with Portuguese questions' };
        }
        if (endpoint === '/tokenize') {
          return { tokens: [1, 2, 3] };
        }
        if (endpoint === '/v1/chat/completions') {
          return fakeCompletionEnvelope(rawJson, 'stop');
        }
        throw new Error(`Unexpected endpoint: ${endpoint}`);
      });

      const readingService = new LocalStudyReading(profile, runtime);
      const result = await readingService.generate(canon);

      expect(result).toBeDefined();
      expect(result.modelId).toBe(profile.generation.id);
      expect(result.promptVersion).toBe('six-questions-v1');
      expect(result.answers).toHaveLength(6);
      expect(result.answers.map(a => a.kind)).toEqual(['authorship', 'context', 'meaning', 'god', 'humanity', 'application']);
      expect(result.answers[0]?.verseNumbers).toEqual([]);

      // Context and credits strictly immutable matching canon
      expect(result.context.attribution).toBe(canon.passage.attribution);
      expect(result.context.licenseUrl).toBe(canon.passage.licenseUrl);
      expect(result.context.verses).toEqual(canon.chapter.verses);

      // Immutability: frozen objects
      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.answers)).toBe(true);
      expect(Object.isFrozen(result.context)).toBe(true);
    });
  });

  describe('Model call errors mapped to StudyGenerationUnavailableError', () => {
    it('rejects upstream completion returning legacy 5 answers with StudyGenerationUnavailableError', async () => {
      const canon = validCanonicalContent();
      const rawJson = legacyFiveJsonAnswers();

      const runtime = new FakeModelRuntime(async (endpoint) => {
        if (endpoint === '/apply-template') return { prompt: 'prompt' };
        if (endpoint === '/tokenize') return { tokens: [1, 2] };
        if (endpoint === '/v1/chat/completions') {
          return fakeCompletionEnvelope(rawJson, 'stop');
        }
        return {};
      });

      const readingService = new LocalStudyReading(profile, runtime);
      await expect(readingService.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
    });

    it('throws StudyGenerationUnavailableError on truncated response (finish_reason === length)', async () => {
      const canon = validCanonicalContent();
      const rawJson = validSixJsonAnswers();

      const runtime = new FakeModelRuntime(async (endpoint) => {
        if (endpoint === '/apply-template') return { prompt: 'prompt' };
        if (endpoint === '/tokenize') return { tokens: [1, 2] };
        if (endpoint === '/v1/chat/completions') {
          return fakeCompletionEnvelope(rawJson, 'length');
        }
        return {};
      });

      const readingService = new LocalStudyReading(profile, runtime);
      await expect(readingService.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
    });

    it('throws StudyGenerationUnavailableError on invalid JSON payload from assistant', async () => {
      const canon = validCanonicalContent();

      const runtime = new FakeModelRuntime(async (endpoint) => {
        if (endpoint === '/apply-template') return { prompt: 'prompt' };
        if (endpoint === '/tokenize') return { tokens: [1, 2] };
        if (endpoint === '/v1/chat/completions') {
          return fakeCompletionEnvelope('Non-json response string here', 'stop');
        }
        return {};
      });

      const readingService = new LocalStudyReading(profile, runtime);
      await expect(readingService.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
    });

    it('throws StudyGenerationUnavailableError if answer cites nonexistent verse number (e.g. 999)', async () => {
      const canon = validCanonicalContent();
      const jsonWithInvalidRef = JSON.stringify({
        answers: [
          { kind: 'authorship', text: 'Autor desconhecido.', verseNumbers: [999] },
          { kind: 'context', text: 'Contexto de Gênesis 1.', verseNumbers: [1] },
          { kind: 'meaning', text: 'Deus cria os céus e a terra.', verseNumbers: [1] },
          { kind: 'god', text: 'Deus é o Criador soberano.', verseNumbers: [1] },
          { kind: 'humanity', text: 'A humanidade é dependente.', verseNumbers: [1] },
          { kind: 'application', text: 'Reconhecer o Criador.', verseNumbers: [1] },
        ],
      });

      const runtime = new FakeModelRuntime(async (endpoint) => {
        if (endpoint === '/apply-template') return { prompt: 'prompt' };
        if (endpoint === '/tokenize') return { tokens: [1, 2] };
        if (endpoint === '/v1/chat/completions') {
          return fakeCompletionEnvelope(jsonWithInvalidRef, 'stop');
        }
        return {};
      });

      const readingService = new LocalStudyReading(profile, runtime);
      await expect(readingService.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
    });

    it('throws StudyGenerationUnavailableError if non-authorship answer has empty verseNumbers: []', async () => {
      const canon = validCanonicalContent();
      const jsonWithEmptyVerse = JSON.stringify({
        answers: [
          { kind: 'authorship', text: 'Autor desconhecido.', verseNumbers: [] },
          { kind: 'context', text: 'Contexto de Gênesis 1.', verseNumbers: [] }, // Invalid: empty citations on context
          { kind: 'meaning', text: 'Deus cria os céus e a terra.', verseNumbers: [1] },
          { kind: 'god', text: 'Deus é o Criador soberano.', verseNumbers: [1] },
          { kind: 'humanity', text: 'A humanidade é dependente.', verseNumbers: [1] },
          { kind: 'application', text: 'Reconhecer o Criador.', verseNumbers: [1] },
        ],
      });

      const runtime = new FakeModelRuntime(async (endpoint) => {
        if (endpoint === '/apply-template') return { prompt: 'prompt' };
        if (endpoint === '/tokenize') return { tokens: [1, 2] };
        if (endpoint === '/v1/chat/completions') {
          return fakeCompletionEnvelope(jsonWithEmptyVerse, 'stop');
        }
        return {};
      });

      const readingService = new LocalStudyReading(profile, runtime);
      await expect(readingService.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
    });

    it('throws StudyGenerationUnavailableError if answers have identical texts', async () => {
      const canon = validCanonicalContent();
      const identicalTextJson = JSON.stringify({
        answers: [
          { kind: 'authorship', text: 'Texto idêntico repetido para todas as perguntas.', verseNumbers: [] },
          { kind: 'context', text: 'Texto idêntico repetido para todas as perguntas.', verseNumbers: [1] },
          { kind: 'meaning', text: 'Texto idêntico repetido para todas as perguntas.', verseNumbers: [1] },
          { kind: 'god', text: 'Texto idêntico repetido para todas as perguntas.', verseNumbers: [1] },
          { kind: 'humanity', text: 'Texto idêntico repetido para todas as perguntas.', verseNumbers: [1] },
          { kind: 'application', text: 'Texto idêntico repetido para todas as perguntas.', verseNumbers: [1] },
        ],
      });

      const runtime = new FakeModelRuntime(async (endpoint) => {
        if (endpoint === '/apply-template') return { prompt: 'prompt' };
        if (endpoint === '/tokenize') return { tokens: [1, 2] };
        if (endpoint === '/v1/chat/completions') {
          return fakeCompletionEnvelope(identicalTextJson, 'stop');
        }
        return {};
      });

      const readingService = new LocalStudyReading(profile, runtime);
      await expect(readingService.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
    });
  });

  describe('Input validation before runtime (StudyGenerationInputError)', () => {
    it('throws StudyGenerationInputError BEFORE calling runtime if selection has more than 10 verses', async () => {
      const canon = validCanonicalContent();
      const elevenVerses = Array.from({ length: 11 }, (_, i) => ({
        number: i + 1,
        text: `Versículo ${i + 1} de teste.`,
      }));

      const invalidCanon: CanonicalStudyContent = {
        ...canon,
        passage: {
          ...canon.passage,
          verses: elevenVerses,
        },
      };

      const runtimeRunMock = jest.fn();
      const runtime: ModelRuntimePort = { run: runtimeRunMock };

      const readingService = new LocalStudyReading(profile, runtime);
      await expect(readingService.generate(invalidCanon)).rejects.toThrow(StudyGenerationInputError);
      expect(runtimeRunMock).not.toHaveBeenCalled();
    });

    it('throws StudyGenerationInputError BEFORE calling runtime if selection exceeds 6000 bytes', async () => {
      const canon = validCanonicalContent();
      const largeText = 'A'.repeat(6001);
      const invalidCanon: CanonicalStudyContent = {
        ...canon,
        passage: {
          ...canon.passage,
          verses: [{ number: 1, text: largeText }],
        },
      };

      const runtimeRunMock = jest.fn();
      const runtime: ModelRuntimePort = { run: runtimeRunMock };

      const readingService = new LocalStudyReading(profile, runtime);
      await expect(readingService.generate(invalidCanon)).rejects.toThrow(StudyGenerationInputError);
      expect(runtimeRunMock).not.toHaveBeenCalled();
    });
  });

  describe('Prompt isolation and Portuguese questions check', () => {
    it('captures /apply-template messages: userJSON includes 6 questions with Quem escreveu? first and separates textoPrincipal from contextoImediato', async () => {
      const canon = validCanonicalContent();
      const rawJson = validSixJsonAnswers();

      const captured: { templateBody?: { messages?: { role: string; content: string }[] } } = {};

      const runtime = new FakeModelRuntime(async (endpoint, reqBody) => {
        if (endpoint === '/apply-template') {
          captured.templateBody = reqBody as { messages?: { role: string; content: string }[] };
          return { prompt: 'Formatted prompt text' };
        }
        if (endpoint === '/tokenize') return { tokens: [1, 2] };
        if (endpoint === '/v1/chat/completions') {
          return fakeCompletionEnvelope(rawJson, 'stop');
        }
        return {};
      });

      const readingService = new LocalStudyReading(profile, runtime);
      await readingService.generate(canon);

      expect(captured.templateBody).toBeDefined();
      const bodyWithMessages = captured.templateBody!;
      const userMessage = bodyWithMessages.messages?.find((m: { role: string; content: string }) => m.role === 'user');
      expect(userMessage).toBeDefined();

      const userPayload = JSON.parse(userMessage!.content);
      expect(userPayload.textoPrincipal).toBeDefined();
      expect(userPayload.textoPrincipal).toEqual(canon.passage.verses);
      expect(userPayload.contextoImediato).toBeDefined();

      // Verify 6 questions in user payload with authorship first
      expect(userPayload.perguntas).toHaveLength(6);
      expect(userPayload.perguntas[0]).toEqual({ kind: 'authorship', pergunta: 'Quem escreveu?' });
    });

    it('rejects output when meaning or application cites only neighbor verses even if present in context', async () => {
      const canon = validCanonicalContent();
      const neighborOnlyJson = JSON.stringify({
        answers: [
          { kind: 'authorship', text: 'Autor não identificado explicitamente.', verseNumbers: [] },
          { kind: 'context', text: 'Contexto de Gênesis 1 no princípio de tudo.', verseNumbers: [1] },
          { kind: 'meaning', text: 'Significado focado apenas no versículo vizinho.', verseNumbers: [2] },
          { kind: 'god', text: 'Deus é o Criador soberano e transcendente.', verseNumbers: [1] },
          { kind: 'humanity', text: 'A humanidade é criatura dependente de Deus.', verseNumbers: [1] },
          { kind: 'application', text: 'Reconhecer e adorar o Criador na vida diária.', verseNumbers: [1] },
        ],
      });

      const runtime = new FakeModelRuntime(async (endpoint) => {
        if (endpoint === '/apply-template') return { prompt: 'Fake prompt' };
        if (endpoint === '/tokenize') return { tokens: [1, 2] };
        if (endpoint === '/v1/chat/completions') {
          return fakeCompletionEnvelope(neighborOnlyJson, 'stop');
        }
        return {};
      });

      const readingService = new LocalStudyReading(profile, runtime);
      await expect(readingService.generate(canon)).rejects.toThrow(StudyGenerationUnavailableError);
    });

    it('prompt contains only biblical text and Portuguese questions, never Josephus or secret environment variables', async () => {
      const canon = validCanonicalContent();
      const rawJson = validSixJsonAnswers();

      let templateMessages: unknown = null;

      const runtime = new FakeModelRuntime(async (endpoint, reqBody) => {
        if (endpoint === '/apply-template') {
          templateMessages = reqBody;
          return { prompt: 'Formatted prompt text' };
        }
        if (endpoint === '/tokenize') return { tokens: [1, 2] };
        if (endpoint === '/v1/chat/completions') {
          return fakeCompletionEnvelope(rawJson, 'stop');
        }
        return {};
      });

      const readingService = new LocalStudyReading(profile, runtime);
      await readingService.generate(canon);

      const postedStr = JSON.stringify(templateMessages ?? runtime.postedBodies);
      expect(postedStr).not.toContain('Josephus');
      expect(postedStr).not.toContain('Josefo');
      expect(postedStr).not.toContain('password');
      expect(postedStr).not.toContain('SECRET');
      expect(postedStr).not.toContain('DATABASE_URL');
      expect(postedStr.toLowerCase()).toMatch(/escreveu|autor|contexto|significado|deus|humano|aplica/);
    });
  });
});
