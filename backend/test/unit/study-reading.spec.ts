import { Study, StudyDomainError, type StudyReading, type ReadingAnswer } from '../../src/modules/study/domain/study';
import { GenerateStructuredStudy } from '../../src/modules/study/application/generate-structured-study';
import { StudyLibrary } from '../../src/modules/study/application/study-library';
import { StudyGenerationUnavailableError, StudyGenerationSetupError, StudyGenerationQuotaError } from '../../src/modules/study/application/errors';
import type { StudyReadingPort, StudyCanonPort, StudySourcesPort, StudyStorePort, CanonicalStudyContent } from '../../src/modules/study/application/ports';
import { studyContent, studyProps } from '../helpers/study';

type SixReadingQuestion = 'authorship' | 'context' | 'meaning' | 'god' | 'humanity' | 'application';
type SixReadingAnswer = { readonly kind: SixReadingQuestion; readonly text: string; readonly verseNumbers: readonly number[] };

function validSixReadingAnswers(authorshipVerses: number[] = []): SixReadingAnswer[] {
  return [
    { kind: 'authorship', text: 'O texto bíblico fornecido não identifica explicitamente o autor deste livro.', verseNumbers: authorshipVerses },
    { kind: 'context', text: 'Contexto imediato do versículo.', verseNumbers: [1] },
    { kind: 'meaning', text: 'Significado central do texto.', verseNumbers: [1] },
    { kind: 'god', text: 'O que revela sobre o caráter de Deus.', verseNumbers: [1] },
    { kind: 'humanity', text: 'O que reflete sobre a condição humana.', verseNumbers: [1] },
    { kind: 'application', text: 'Aplicação prática para a vida diária.', verseNumbers: [1] },
  ];
}

function validLegacyFiveReadingAnswers(): ReadingAnswer[] {
  return [
    { kind: 'context', text: 'Contexto imediato do versículo.', verseNumbers: [1] },
    { kind: 'meaning', text: 'Significado central do texto.', verseNumbers: [1] },
    { kind: 'god', text: 'O que revela sobre o caráter de Deus.', verseNumbers: [1] },
    { kind: 'humanity', text: 'O que reflete sobre a condição humana.', verseNumbers: [1] },
    { kind: 'application', text: 'Aplicação prática para a vida diária.', verseNumbers: [1] },
  ];
}

function validSixReading(authorshipVerses: number[] = []): StudyReading {
  const base = studyContent();
  return {
    context: {
      verses: base.passage.verses.map(v => ({ number: v.number, text: v.text })),
      attribution: base.passage.attribution,
      licenseUrl: base.passage.licenseUrl,
    },
    answers: validSixReadingAnswers(authorshipVerses) as unknown as ReadingAnswer[],
    modelId: 'qwen3-0.5b',
    promptVersion: 'local-study-reading-v1/six-questions-v1',
  };
}

function validLegacyReading(): StudyReading {
  const base = studyContent();
  return {
    context: {
      verses: base.passage.verses.map(v => ({ number: v.number, text: v.text })),
      attribution: base.passage.attribution,
      licenseUrl: base.passage.licenseUrl,
    },
    answers: validLegacyFiveReadingAnswers(),
    modelId: 'qwen3-0.5b',
    promptVersion: 'local-study-reading-v1/five-questions-v1',
  };
}

describe('Study domain - reading invariants (S10-T008)', () => {
  it('accepts Study with valid new 6-question reading and authorship first', () => {
    const props = studyProps();
    const reading = validSixReading();
    const study = new Study({
      ...props,
      content: {
        ...props.content,
        reading,
      },
    });

    expect(study.content.reading).toBeDefined();
    expect(study.content.reading?.answers).toHaveLength(6);
    expect((study.content.reading?.answers[0] as unknown as SixReadingAnswer)?.kind).toBe('authorship');
    expect(study.content.reading?.answers[0]?.verseNumbers).toEqual([]);
    expect((study.content.reading?.answers[1] as unknown as SixReadingAnswer)?.kind).toBe('context');
    expect((study.content.reading?.answers[5] as unknown as SixReadingAnswer)?.kind).toBe('application');
    expect(study.content.reading?.modelId).toBe('qwen3-0.5b');
    expect(study.content.reading?.promptVersion).toBe('local-study-reading-v1/six-questions-v1');
  });

  it('accepts authorship citing valid verses from context', () => {
    const props = studyProps();
    const reading = validSixReading([1]);
    const study = new Study({
      ...props,
      content: { ...props.content, reading },
    });

    expect(study.content.reading?.answers[0]?.verseNumbers).toEqual([1]);
  });

  it('preserves backwards compatibility when reading has legacy 5 answers', () => {
    const props = studyProps();
    const reading = validLegacyReading();
    const study = new Study({
      ...props,
      content: {
        ...props.content,
        reading,
      },
    });

    expect(study.content.reading).toBeDefined();
    expect(study.content.reading?.answers).toHaveLength(5);
    expect(study.content.reading?.answers[0]?.kind).toBe('context');
    expect(study.content.reading?.promptVersion).toBe('local-study-reading-v1/five-questions-v1');
  });

  it('preserves backwards compatibility when reading is absent/undefined', () => {
    const props = studyProps();
    const study = new Study(props);
    expect(study.content.reading).toBeUndefined();
  });

  it('rejects reading when answers count is neither 5 nor 6 (e.g. 4 or 7 answers)', () => {
    const props = studyProps();
    const reading = validSixReading();
    const fourAnswers = { ...reading, answers: reading.answers.slice(0, 4) };
    const sevenAnswers = {
      ...reading,
      answers: [
        ...reading.answers,
        { kind: 'extra' as unknown as ReadingAnswer['kind'], text: 'Extra', verseNumbers: [1] } as unknown as ReadingAnswer,
      ],
    };

    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: fourAnswers },
    })).toThrow(StudyDomainError);

    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: sevenAnswers },
    })).toThrow(StudyDomainError);
  });

  it('rejects 6 answers when not in strict order: authorship, context, meaning, god, humanity, application', () => {
    const props = studyProps();
    const reading = validSixReading();
    // Swap authorship (0) and context (1)
    const swapped = [...reading.answers];
    swapped[0] = reading.answers[1]!;
    swapped[1] = reading.answers[0]!;

    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: { ...reading, answers: swapped } },
    })).toThrow(StudyDomainError);

    // Place authorship at the end
    const authorshipAtEnd = [...reading.answers.slice(1), reading.answers[0]!];
    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: { ...reading, answers: authorshipAtEnd } },
    })).toThrow(StudyDomainError);
  });

  it('rejects 6 answers when any non-authorship question has empty verseNumbers: []', () => {
    const props = studyProps();
    const baseAnswers = validSixReadingAnswers();

    // Index 1 (context) through 5 (application) must each fail if verseNumbers is []
    for (let i = 1; i <= 5; i++) {
      const invalidAnswers = baseAnswers.map((a, idx) => idx === i ? { ...a, verseNumbers: [] } : a);
      expect(() => new Study({
        ...props,
        content: { ...props.content, reading: { ...validSixReading(), answers: invalidAnswers as unknown as ReadingAnswer[] } },
      })).toThrow(StudyDomainError);
    }
  });

  it('rejects reading when authorship text is empty or only whitespace', () => {
    const props = studyProps();
    const reading = validSixReading();
    const emptyAuthorship = reading.answers.map((a, i) => i === 0 ? { ...a, text: '   ' } : a);

    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: { ...reading, answers: emptyAuthorship } },
    })).toThrow(StudyDomainError);
  });

  it('rejects reading when any other answer text is empty or only whitespace', () => {
    const props = studyProps();
    const reading = validSixReading();
    const emptyTextAnswers = reading.answers.map((a, i) => i === 3 ? { ...a, text: '   ' } : a);

    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: { ...reading, answers: emptyTextAnswers } },
    })).toThrow(StudyDomainError);
  });

  it('rejects reading when answer texts are repeated (including authorship)', () => {
    const props = studyProps();
    const reading = validSixReading();
    const repeated = reading.answers.map(a => ({ ...a, text: 'Texto idêntico repetido.' }));

    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: { ...reading, answers: repeated } },
    })).toThrow(StudyDomainError);
  });

  it('rejects reading when verseNumbers contain references not present in context verses', () => {
    const props = studyProps();
    const reading = validSixReading();

    // Invalid verse in authorship
    const invalidVerseAuthorship = reading.answers.map((a, i) => i === 0 ? { ...a, verseNumbers: [999] } : a);
    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: { ...reading, answers: invalidVerseAuthorship } },
    })).toThrow(StudyDomainError);

    // Invalid verse in context answer
    const invalidVerseContext = reading.answers.map((a, i) => i === 1 ? { ...a, verseNumbers: [999] } : a);
    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: { ...reading, answers: invalidVerseContext } },
    })).toThrow(StudyDomainError);
  });

  it('rejects reading when verseNumbers contain duplicates or non-positive integers', () => {
    const props = studyProps();
    const reading = validSixReading();

    const duplicates = reading.answers.map((a, i) => i === 0 ? { ...a, verseNumbers: [1, 1] } : a);
    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: { ...reading, answers: duplicates } },
    })).toThrow(StudyDomainError);

    const nonPositive = reading.answers.map((a, i) => i === 0 ? { ...a, verseNumbers: [0] } : a);
    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: { ...reading, answers: nonPositive } },
    })).toThrow(StudyDomainError);
  });

  it('rejects reading when context does not contain all selected verses from passage', () => {
    const props = studyProps();
    const reading = validSixReading();
    const incompleteContext = {
      ...reading,
      context: {
        ...reading.context,
        verses: [],
      },
    };

    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: incompleteContext },
    })).toThrow(StudyDomainError);
  });

  it('rejects reading when context attribution or licenseUrl are invalid or missing', () => {
    const props = studyProps();
    const reading = validSixReading();
    const badAttribution = {
      ...reading,
      context: { ...reading.context, attribution: '' },
    };

    expect(() => new Study({
      ...props,
      content: { ...props.content, reading: badAttribution },
    })).toThrow(StudyDomainError);
  });

  describe('rejection of reading when meaning or application cite only neighbors (S10-T008 v2)', () => {
    const gen11 = { number: 1, text: 'No princípio criou Deus os céus e a terra. ' };
    const gen12 = { number: 2, text: 'E a terra estava desordenada e vazia, e as trevas estavam sobre a face do abismo, e o Espírito de Deus se movia sobre a face das águas. ' };

    const baseContent = studyContent();
    const twoVerseContext = {
      verses: [gen11, gen12],
      attribution: baseContent.passage.attribution,
      licenseUrl: baseContent.passage.licenseUrl,
    };

    it.each(['meaning', 'application'] as const)('rejects when %s cites only neighbor verses in 6-question reading', kindUnderTest => {
      const props = studyProps();
      const baseAnswers = validSixReadingAnswers();
      const modifiedAnswers = baseAnswers.map(ans => {
        if (ans.kind === kindUnderTest) {
          return { ...ans, verseNumbers: [2] }; // Verse 2 is in context, but NOT in passage (selection is [1])
        }
        return ans;
      });

      const reading: StudyReading = {
        context: twoVerseContext,
        answers: modifiedAnswers as unknown as ReadingAnswer[],
        modelId: 'qwen3-0.5b',
        promptVersion: 'local-study-reading-v1/six-questions-v1',
      };

      expect(() => new Study({
        ...props,
        content: { ...props.content, reading },
      })).toThrow(StudyDomainError);
    });
  });
});

describe('GenerateStructuredStudy application - guided parameter & reading port (S10-T008)', () => {
  const base = studyContent();
  const dummyCanon: CanonicalStudyContent = {
    reference: { translationId: 'porbr2018', bookCode: 'GEN', chapter: 1, fromVerse: 1, toVerse: 1, normalized: 'GEN 1:1' },
    passage: {
      verses: base.passage.verses.map(v => ({ number: v.number, text: v.text })),
      attribution: base.passage.attribution,
      licenseUrl: base.passage.licenseUrl,
    },
    chapter: {
      verses: base.passage.verses.map(v => ({ number: v.number, text: v.text })),
      attribution: base.passage.attribution,
      licenseUrl: base.passage.licenseUrl,
    },
  };

  const canonPort: StudyCanonPort = {
    load: jest.fn().mockResolvedValue(dummyCanon),
  };

  const sourcesPort: StudySourcesPort = {
    collect: jest.fn().mockResolvedValue({ evidence: [], comparison: '', limitations: [] }),
    availability: jest.fn().mockResolvedValue({}),
  };

  it('defaults guided to false and produces deterministic study without reading', async () => {
    const readingPort: StudyReadingPort = {
      generate: jest.fn(),
    };
    const generator = new GenerateStructuredStudy(canonPort, sourcesPort, readingPort);
    const content = await generator.execute('porbr2018', 'GEN 1:1');

    expect(content.reading).toBeUndefined();
    expect(readingPort.generate).not.toHaveBeenCalled();
  });

  it('calls readingPort.generate and populates reading with 6 answers when guided is true', async () => {
    const readingPort: StudyReadingPort = {
      generate: jest.fn().mockResolvedValue(validSixReading()),
    };
    const generator = new GenerateStructuredStudy(canonPort, sourcesPort, readingPort);
    const content = await generator.execute('porbr2018', 'GEN 1:1', true);

    expect(readingPort.generate).toHaveBeenCalledWith(dummyCanon);
    expect(content.reading).toBeDefined();
    expect(content.reading?.answers).toHaveLength(6);
    expect((content.reading?.answers[0] as unknown as SixReadingAnswer)?.kind).toBe('authorship');
    expect(content.reading?.answers[0]?.verseNumbers).toEqual([]);
    expect((content.reading?.answers[1] as unknown as SixReadingAnswer)?.kind).toBe('context');
  });

  it('throws StudyGenerationUnavailableError when guided is true but readingPort is unavailable or throws', async () => {
    const readingPort: StudyReadingPort = {
      generate: jest.fn().mockRejectedValue(new Error('Model timeout or offline')),
    };
    const generator = new GenerateStructuredStudy(canonPort, sourcesPort, readingPort);

    await expect(generator.execute('porbr2018', 'GEN 1:1', true)).rejects.toThrow(StudyGenerationUnavailableError);
  });

  it('throws StudyGenerationUnavailableError when guided is true and readingPort is not provided', async () => {
    const generator = new GenerateStructuredStudy(canonPort, sourcesPort);

    await expect(generator.execute('porbr2018', 'GEN 1:1', true)).rejects.toThrow(StudyGenerationUnavailableError);
  });

  it('preserves StudyGenerationSetupError without wrapping into StudyGenerationUnavailableError when readingPort throws it', async () => {
    const readingPort: StudyReadingPort = {
      generate: jest.fn().mockRejectedValue(new StudyGenerationSetupError('Missing API key')),
    };
    const generator = new GenerateStructuredStudy(canonPort, sourcesPort, readingPort);

    await expect(generator.execute('porbr2018', 'GEN 1:1', true)).rejects.toThrow(StudyGenerationSetupError);
  });

  it('preserves StudyGenerationQuotaError without wrapping into StudyGenerationUnavailableError when readingPort throws it', async () => {
    const readingPort: StudyReadingPort = {
      generate: jest.fn().mockRejectedValue(new StudyGenerationQuotaError('Quota exceeded')),
    };
    const generator = new GenerateStructuredStudy(canonPort, sourcesPort, readingPort);

    await expect(generator.execute('porbr2018', 'GEN 1:1', true)).rejects.toThrow(StudyGenerationQuotaError);
  });
});

describe('StudyLibrary application - guided parameter forwarding (S10-T008)', () => {
  it('forwards guided parameter to builder.execute on create and revise', async () => {
    const builder = {
      execute: jest.fn().mockResolvedValue(studyContent()),
    };
    const store: StudyStorePort = {
      metadata: jest.fn(),
      list: jest.fn(),
      guardActive: jest.fn(),
      beginDelete: jest.fn(),
      finishDelete: jest.fn(),
      create: jest.fn().mockResolvedValue(new Study(studyProps())),
      find: jest.fn().mockResolvedValue(new Study(studyProps())),
      append: jest.fn().mockResolvedValue(new Study(studyProps())),
    };
    const sourcesPort: StudySourcesPort = {
      collect: jest.fn(),
      availability: jest.fn().mockResolvedValue({}),
    };

    const library = new StudyLibrary(builder, store, sourcesPort);

    await library.create('owner-a', 'porbr2018', 'GEN 1:1', true);
    expect(builder.execute).toHaveBeenCalledWith('porbr2018', 'GEN 1:1', true);

    await library.revise('owner-a', '0c0f7906-630e-42ca-a280-3c942113a701', 1, true);
    expect(builder.execute).toHaveBeenCalledWith('porbr2018', 'GEN 1:1', true);
  });
});
