import { Global, Module, type DynamicModule } from '@nestjs/common';
import type { RuntimeConfig } from '../config/runtime-config';
import { STUDY_READING, STUDY_QUESTIONS, type StudyReadingPort, type StudyQuestionsPort } from '../modules/study/application/ports';
import { StudyGenerationSetupError } from '../modules/study/application/errors';
import type { InstalledRuntimeProfile } from '../modules/ai-assistant/infrastructure/profile';
import { lstat, readFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { FreeStudyReading } from './free-study-reading';
import { BIBLE_CHAT, type BibleChatPort } from '../modules/ai-assistant/application/bible-chat-ports';

export function configuredStudyReading(home?: string, send: typeof fetch = fetch): StudyReadingPort & StudyQuestionsPort & BibleChatPort {
  let configured: { key: string; reader: FreeStudyReading } | undefined;
  async function reader(): Promise<FreeStudyReading> {
    if (!home || !isAbsolute(home)) throw new StudyGenerationSetupError();
    let key: string;
    try {
      const file = join(home, 'openrouter.key');
      const metadata = await lstat(file);
      if (!metadata.isFile() || metadata.size < 1 || metadata.size > 1024) throw new StudyGenerationSetupError();
      key = (await readFile(file, 'utf8')).trim();
    } catch { throw new StudyGenerationSetupError(); }
    if (!configured || configured.key !== key) configured = { key, reader: new FreeStudyReading(key, send) };
    return configured.reader;
  }
  return { generate: async canon => (await reader()).generate(canon), generateBook: async canon => (await reader()).generateBook(canon), answer: async (context, question) => (await reader()).answer(context, question), answerBible: async (context, signal) => (await reader()).answerBible(context, signal) };
}

export function studyReadingProfile(base: InstalledRuntimeProfile): InstalledRuntimeProfile {
  return { ...base, id: 'local-study-reading-v1', promptVersion: 'six-questions-v1',
    generation: { ...base.generation, sampling: { ...base.generation.sampling, temperature: 0.2, presence_penalty: 0 } },
    limits: { ...base.limits, generationContextTokens: 4096, generationOutputTokens: 900, readinessSeconds: 120, inferenceSeconds: 120, operationSeconds: 300 } };
}

@Global()
@Module({})
export class StudyReadingModule {
  static register(config: RuntimeConfig): DynamicModule {
    return { module: StudyReadingModule, providers: [{ provide: STUDY_READING, useFactory: () => configuredStudyReading(config.aiHome) }, { provide: STUDY_QUESTIONS, useExisting: STUDY_READING }, { provide: BIBLE_CHAT, useExisting: STUDY_READING }], exports: [STUDY_READING, STUDY_QUESTIONS, BIBLE_CHAT] };
  }
}
