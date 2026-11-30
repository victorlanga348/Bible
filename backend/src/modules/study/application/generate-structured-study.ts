import type { StudyBuilderPort, StudyCanonPort, StudySourcesPort, StudyReadingPort } from './ports';
import type { StudyContent } from '../domain/study';
import { copyStudyReading } from '../domain/study';
import { copyBookReading } from '../domain/book-reading';
import { StudyGenerationInputError, StudyGenerationUnavailableError, StudyGenerationSetupError, StudyGenerationQuotaError, StudyGenerationBusyError } from './errors';

export class GenerateStructuredStudy implements StudyBuilderPort {
  constructor(private readonly canon: StudyCanonPort, private readonly sources: StudySourcesPort, private readonly reading?: StudyReadingPort) {}
  async execute(translationId: string, reference: string, guided = false): Promise<StudyContent> {
    if (/^[A-Za-z0-9]{3}$/.test(reference.trim())) return this.generateBook(translationId, reference.trim().toUpperCase(), guided);
    const canon = await this.canon.load(translationId, reference);
    let reading;
    if (guided) {
      if (!this.reading) throw new StudyGenerationUnavailableError();
      try {
        const generated = await this.reading.generate(canon);
        if (!generated.context.verses.every(verse => canon.chapter.verses.some(original => original.number === verse.number && original.text === verse.text))) throw new StudyGenerationUnavailableError();
        reading = copyStudyReading(generated, canon.passage);
      } catch (cause) {
        if (cause instanceof StudyGenerationInputError || cause instanceof StudyGenerationSetupError || cause instanceof StudyGenerationQuotaError || cause instanceof StudyGenerationBusyError) throw cause;
        throw new StudyGenerationUnavailableError('Study generation failed', { cause });
      }
    }
    const sources = await this.sources.collect(canon.reference);
    const insufficient = 'Não existe análise curada suficiente nesta biblioteca.';
    return {
      reference: canon.reference, passage: canon.passage,
      sections: [
        { kind: 'immediate-context', status: 'available', text: canon.chapter.verses.map(verse => `${verse.number} ${verse.text}`).join('\n'), evidenceIds: [] },
        { kind: 'book-argument', status: 'insufficient-evidence', text: insufficient, evidenceIds: [] },
        { kind: 'history-culture', status: 'insufficient-evidence', text: insufficient, evidenceIds: [] },
        { kind: 'authorship-audience-purpose', status: 'insufficient-evidence', text: insufficient, evidenceIds: [] },
        { kind: 'comparison', status: sources.evidence.length > 0 ? 'available' : 'insufficient-evidence',
          text: sources.evidence.length > 0 ? sources.comparison : insufficient, evidenceIds: sources.evidence.map(row => row.excerptId) },
        { kind: 'interpretations', status: 'insufficient-evidence', text: insufficient, evidenceIds: [] },
      ],
      evidence: sources.evidence, interpretations: [],
      ...(reading === undefined ? {} : { reading }),
      limitations: [reading ? 'As respostas são reflexões geradas a partir do texto bíblico; não certificam factos históricos.' : 'Estudo determinístico, sem geração por IA; as secções dependem da cobertura curada disponível.',
        'O contexto reproduz apenas os versículos disponíveis do capítulo nesta edição.', ...sources.limitations],
    };
  }
  private async generateBook(translationId: string, bookCode: string, guided: boolean): Promise<StudyContent> {
    if (!guided || !this.canon.loadBook || !this.reading?.generateBook) throw new StudyGenerationUnavailableError();
    const canon = await this.canon.loadBook(translationId, bookCode);
    if (canon.translationId !== translationId || canon.bookCode !== bookCode) throw new StudyGenerationUnavailableError();
    let bookReading;
    try {
      bookReading = copyBookReading(await this.reading.generateBook(canon));
      const context = bookReading.context;
      if (context.bookName !== canon.bookName || context.attribution !== canon.attribution || context.licenseUrl !== canon.licenseUrl
        || context.chapters.length !== canon.chapters.length || !context.chapters.every((chapter, index) => {
          const original = canon.chapters[index]!;
          return chapter.number === original.number && chapter.verses.length === original.verses.length
            && chapter.verses.every((verse, verseIndex) => verse.number === original.verses[verseIndex]!.number && verse.text === original.verses[verseIndex]!.text);
        })) throw new StudyGenerationUnavailableError();
    } catch (cause) {
      if (cause instanceof StudyGenerationInputError || cause instanceof StudyGenerationSetupError || cause instanceof StudyGenerationQuotaError || cause instanceof StudyGenerationBusyError) throw cause;
      throw new StudyGenerationUnavailableError('Whole-book study generation failed', { cause });
    }
    const first = canon.chapters[0]!;
    const unavailable = 'Esta investigação complementar ainda não está disponível para o livro inteiro.';
    return {
      reference: { translationId, bookCode, scope: 'book', chapter: 1, fromVerse: 1, toVerse: first.verses.length, normalized: bookCode },
      passage: { verses: first.verses, attribution: canon.attribution, licenseUrl: canon.licenseUrl },
      sections: [
        { kind: 'immediate-context', status: 'available', text: `Texto integral de ${canon.bookName}: ${canon.chapters.length} capítulos. Consulta o texto usado no estudo do livro.`, evidenceIds: [] },
        ...(['book-argument', 'history-culture', 'authorship-audience-purpose', 'comparison', 'interpretations'] as const)
          .map(kind => ({ kind, status: 'insufficient-evidence' as const, text: unavailable, evidenceIds: [] })),
      ], evidence: [], interpretations: [], bookReading,
      limitations: ['As seis respostas e o plano são reflexões sobre o livro integral; não certificam factos históricos.'],
    };
  }
}
