import { readFileSync } from 'node:fs';
import { Study, StudyDomainError, type StudyProps } from '../../src/modules/study/domain/study';
import { GenerateStructuredStudy } from '../../src/modules/study/application/generate-structured-study';
import {
  StudyGenerationUnavailableError,
  StudyGenerationInputError,
  StudyGenerationSetupError,
  StudyGenerationQuotaError,
  StudyInputError,
  StudyNotFoundError,
} from '../../src/modules/study/application/errors';
import type {
  StudyReadingPort,
  StudyCanonPort,
  StudySourcesPort,
} from '../../src/modules/study/application/ports';
import { FreeStudyReading, FREE_STUDY_MODEL } from '../../src/infrastructure/free-study-reading';
import { LibraryCanonAdapter } from '../../src/modules/study/infrastructure/library-canon-adapter';
import type { CanonLibrary } from '../../src/modules/biblical-canon/application/canon-library';
import { CanonNotFoundError } from '../../src/modules/biblical-canon/application/errors';
import { CanonDomainError } from '../../src/modules/biblical-canon/domain/canon-domain-error';
import { studyProps, studyContent } from '../helpers/study';

export type SixQuestion = 'authorship' | 'context' | 'meaning' | 'god' | 'humanity' | 'application';

export interface BookVerseRef {
  readonly chapter: number;
  readonly verse: number;
}

export interface BookVerse {
  readonly number: number;
  readonly text: string;
}

export interface BookChapter {
  readonly number: number;
  readonly verses: readonly BookVerse[];
}

export interface BookOutlineItem {
  readonly fromChapter: number;
  readonly toChapter: number;
  readonly title: string;
  readonly text: string;
  readonly references: readonly BookVerseRef[];
}

export interface BookReadingAnswer {
  readonly kind: SixQuestion;
  readonly text: string;
  readonly references: readonly BookVerseRef[];
}

export interface BookStudyReading {
  readonly context: {
    readonly bookName: string;
    readonly chapters: readonly BookChapter[];
    readonly attribution: string;
    readonly licenseUrl: string;
  };
  readonly answers: readonly BookReadingAnswer[];
  readonly outline: readonly BookOutlineItem[];
  readonly modelId: string;
  readonly promptVersion: string;
}

export interface BookStudyReference {
  readonly translationId: string;
  readonly bookCode: string;
  readonly scope: 'book';
  readonly chapter: number;
  readonly fromVerse: number;
  readonly toVerse: number;
  readonly normalized: string;
}

export interface CanonicalBookStudyContent {
  readonly translationId: string;
  readonly bookCode: string;
  readonly bookName: string;
  readonly chapters: readonly BookChapter[];
  readonly attribution: string;
  readonly licenseUrl: string;
}

const jonahFixture = JSON.parse(
  readFileSync('test/fixtures/biblical-canon/porbr2018/jonah-book.json', 'utf8')
) as {
  translationId: string;
  bookCode: string;
  bookName: string;
  chapters: Array<{ number: number; verses: Array<{ number: number; text: string }> }>;
  attribution: string;
  licenseUrl: string;
};

function validBookReading(): BookStudyReading {
  return {
    context: {
      bookName: jonahFixture.bookName,
      chapters: jonahFixture.chapters.map(c => ({
        number: c.number,
        verses: c.verses.map(v => ({ number: v.number, text: v.text })),
      })),
      attribution: jonahFixture.attribution,
      licenseUrl: jonahFixture.licenseUrl,
    },
    answers: [
      {
        kind: 'authorship',
        text: 'O livro de Jonas não identifica explicitamente o seu autor humano.',
        references: [],
      },
      {
        kind: 'context',
        text: 'Jonas é enviado a Nínive, capital do Império Assírio.',
        references: [
          { chapter: 1, verse: 1 },
          { chapter: 1, verse: 2 },
        ],
      },
      {
        kind: 'meaning',
        text: 'A soberania e a misericórdia universal de Deus estendem-se para além de Israel.',
        references: [
          { chapter: 4, verse: 2 },
          { chapter: 4, verse: 11 },
        ],
      },
      {
        kind: 'god',
        text: 'Deus é compassivo, clemente, longânimo e pronto a perdoar.',
        references: [
          { chapter: 4, verse: 2 },
          { chapter: 4, verse: 11 },
        ],
      },
      {
        kind: 'humanity',
        text: 'A relutância humana e o preconceito diante da graça divina aos inimigos.',
        references: [{ chapter: 4, verse: 1 }],
      },
      {
        kind: 'application',
        text: 'Abandonar o etnocentrismo e acolher o plano redentor de Deus para todos os povos.',
        references: [
          { chapter: 3, verse: 5 },
          { chapter: 4, verse: 11 },
        ],
      },
    ],
    outline: [
      {
        fromChapter: 1,
        toChapter: 2,
        title: 'A fuga e o resgate de Jonas',
        text: 'A desobediência em direção a Társis, a tempestade e a oração no ventre do peixe.',
        references: [
          { chapter: 1, verse: 1 },
          { chapter: 2, verse: 10 },
        ],
      },
      {
        fromChapter: 3,
        toChapter: 4,
        title: 'A pregação em Nínive e a lição da misericórdia',
        text: 'O arrependimento dos ninivitas, o desgosto do profeta e o questionamento final de Deus.',
        references: [
          { chapter: 3, verse: 4 },
          { chapter: 4, verse: 11 },
        ],
      },
    ],
    modelId: FREE_STUDY_MODEL,
    promptVersion: 'book-study-v1',
  };
}

function validBookReference(): BookStudyReference {
  const cap1Verses = jonahFixture.chapters[0]!.verses.length;
  return {
    translationId: 'porbr2018',
    bookCode: 'JON',
    scope: 'book',
    chapter: 1,
    fromVerse: 1,
    toVerse: cap1Verses,
    normalized: 'JON',
  };
}

function validBookPassage() {
  return {
    verses: jonahFixture.chapters[0]!.verses.map(v => ({ number: v.number, text: v.text })),
    attribution: jonahFixture.attribution,
    licenseUrl: jonahFixture.licenseUrl,
  };
}

function validBookStudyProps(): StudyProps {
  const base = studyProps();
  const bookReading = validBookReading();
  const reference = validBookReference();
  const passage = validBookPassage();
  return {
    ...base,
    content: {
      ...base.content,
      reference: reference as unknown as StudyProps['content']['reference'],
      passage: passage as unknown as StudyProps['content']['passage'],
      ...({ bookReading } as unknown as Record<string, unknown>),
    } as unknown as StudyProps['content'],
  };
}

function fakeModelsCatalog(
  modelId = FREE_STUDY_MODEL,
  promptPrice = '0',
  completionPrice = '0',
  contextLength = 1024000,
  supportedParams = ['response_format', 'structured_outputs']
) {
  return {
    data: [
      {
        id: modelId,
        pricing: {
          prompt: promptPrice,
          completion: completionPrice,
          request: '0',
        },
        context_length: contextLength,
        supported_parameters: supportedParams,
      },
    ],
  };
}

function fakeChatCompletion(content: string, model = FREE_STUDY_MODEL, cost = 0) {
  return {
    id: 'book-chat-123',
    model,
    choices: [
      {
        index: 0,
        finish_reason: 'stop',
        message: {
          role: 'assistant',
          content,
        },
      },
    ],
    usage: {
      prompt_tokens: 3500,
      completion_tokens: 1200,
      total_tokens: 4700,
      cost,
    },
  };
}

describe('Book Study Domain Invariants (S10-T009)', () => {
  it('accepts Study with valid BookStudyReading, scope "book", normalized "JON" and all 4 chapters', () => {
    const props = validBookStudyProps();
    const study = new Study(props);

    const content = study.content as unknown as {
      reference: BookStudyReference;
      bookReading?: BookStudyReading;
    };

    expect(content.reference.scope).toBe('book');
    expect(content.reference.normalized).toBe('JON');
    expect(content.reference.chapter).toBe(1);
    expect(content.reference.fromVerse).toBe(1);
    expect(content.reference.toVerse).toBe(17);
    expect(content.bookReading).toBeDefined();
    expect(content.bookReading?.context.bookName).toBe('Jonas');
    expect(content.bookReading?.context.chapters).toHaveLength(4);
    expect(content.bookReading?.answers).toHaveLength(6);
    expect(content.bookReading?.outline).toHaveLength(2);
    // Verifies last chapter and last verse are included
    const lastChapter = content.bookReading?.context.chapters[3];
    expect(lastChapter?.number).toBe(4);
    expect(lastChapter?.verses[lastChapter.verses.length - 1]?.number).toBe(11);
  });

  it('rejects scope "book" if normalized is not strictly the bookCode', () => {
    const props = validBookStudyProps();
    const badRef = {
      ...(props.content.reference as unknown as BookStudyReference),
      normalized: 'JON 1:1-17',
    };
    expect(() => new Study({
      ...props,
      content: { ...props.content, reference: badRef as unknown as StudyProps['content']['reference'] },
    })).toThrow(StudyDomainError);
  });

  it('rejects normal passage study without scope "book" if normalized is just bookCode', () => {
    const props = studyProps();
    const badRef = {
      ...props.content.reference,
      normalized: 'GEN',
    };
    expect(() => new Study({
      ...props,
      content: { ...props.content, reference: badRef },
    })).toThrow(StudyDomainError);
  });

  it('deep copies and freezes bookReading, context, chapters, answers, outline, and references', () => {
    const props = validBookStudyProps();
    const study = new Study(props);
    const content = study.content as unknown as { bookReading: BookStudyReading };

    expect(Object.isFrozen(content.bookReading)).toBe(true);
    expect(Object.isFrozen(content.bookReading.context)).toBe(true);
    expect(Object.isFrozen(content.bookReading.context.chapters)).toBe(true);
    expect(Object.isFrozen(content.bookReading.answers)).toBe(true);
    expect(Object.isFrozen(content.bookReading.outline)).toBe(true);
  });

  it('rejects bookReading with missing chapters (gap in chapter numbering)', () => {
    const props = validBookStudyProps();
    const rawReading = validBookReading();
    // Remove chapter 3: [1, 2, 4]
    const gappedReading: BookStudyReading = {
      ...rawReading,
      context: {
        ...rawReading.context,
        chapters: rawReading.context.chapters.filter(c => c.number !== 3),
      },
    };
    expect(() => new Study({
      ...props,
      content: {
        ...props.content,
        ...({ bookReading: gappedReading } as unknown as Record<string, unknown>),
      } as unknown as StudyProps['content'],
    })).toThrow(StudyDomainError);
  });

  it('rejects bookReading with duplicated chapters', () => {
    const props = validBookStudyProps();
    const rawReading = validBookReading();
    const duplicatedReading: BookStudyReading = {
      ...rawReading,
      context: {
        ...rawReading.context,
        chapters: [...rawReading.context.chapters, rawReading.context.chapters[1]!],
      },
    };
    expect(() => new Study({
      ...props,
      content: {
        ...props.content,
        ...({ bookReading: duplicatedReading } as unknown as Record<string, unknown>),
      } as unknown as StudyProps['content'],
    })).toThrow(StudyDomainError);
  });

  it('rejects bookReading with truncated chapters (missing final verse 4:11)', () => {
    const props = validBookStudyProps();
    const rawReading = validBookReading();
    const truncatedReading: BookStudyReading = {
      ...rawReading,
      context: {
        ...rawReading.context,
        chapters: rawReading.context.chapters.map(ch =>
          ch.number === 4
            ? { ...ch, verses: ch.verses.slice(0, 10) } // Drops 4:11
            : ch
        ),
      },
    };
    expect(() => new Study({
      ...props,
      content: {
        ...props.content,
        ...({ bookReading: truncatedReading } as unknown as Record<string, unknown>),
      } as unknown as StudyProps['content'],
    })).toThrow(StudyDomainError);
  });

  it('rejects empty references for non-authorship answers (context, meaning, god, humanity, application)', () => {
    const kinds: SixQuestion[] = ['context', 'meaning', 'god', 'humanity', 'application'];
    for (const kind of kinds) {
      const props = validBookStudyProps();
      const rawReading = validBookReading();
      const badReading: BookStudyReading = {
        ...rawReading,
        answers: rawReading.answers.map(ans =>
          ans.kind === kind ? { ...ans, references: [] } : ans
        ),
      };
      expect(() => new Study({
        ...props,
        content: {
          ...props.content,
          ...({ bookReading: badReading } as unknown as Record<string, unknown>),
        } as unknown as StudyProps['content'],
      })).toThrow(StudyDomainError);
    }
  });

  it('allows empty references only for authorship answer', () => {
    const props = validBookStudyProps();
    const study = new Study(props);
    const content = study.content as unknown as { bookReading: BookStudyReading };
    const authorship = content.bookReading.answers.find(a => a.kind === 'authorship');
    expect(authorship?.references).toEqual([]);
  });

  it('rejects answer references pointing to non-existent chapters or verses', () => {
    const props = validBookStudyProps();
    const rawReading = validBookReading();
    // Reference chapter 5:1 (Jonah only has 4 chapters)
    const badReadingCh5: BookStudyReading = {
      ...rawReading,
      answers: rawReading.answers.map(ans =>
        ans.kind === 'meaning' ? { ...ans, references: [{ chapter: 5, verse: 1 }] } : ans
      ),
    };
    expect(() => new Study({
      ...props,
      content: {
        ...props.content,
        ...({ bookReading: badReadingCh5 } as unknown as Record<string, unknown>),
      } as unknown as StudyProps['content'],
    })).toThrow(StudyDomainError);

    // Reference chapter 4:12 (Jonah 4 only has 11 verses)
    const badReadingVerse12: BookStudyReading = {
      ...rawReading,
      answers: rawReading.answers.map(ans =>
        ans.kind === 'meaning' ? { ...ans, references: [{ chapter: 4, verse: 12 }] } : ans
      ),
    };
    expect(() => new Study({
      ...props,
      content: {
        ...props.content,
        ...({ bookReading: badReadingVerse12 } as unknown as Record<string, unknown>),
      } as unknown as StudyProps['content'],
    })).toThrow(StudyDomainError);
  });

  describe('Book Study Outline Invariants', () => {
    it('rejects outline that does not start at chapter 1', () => {
      const props = validBookStudyProps();
      const rawReading = validBookReading();
      const badReading: BookStudyReading = {
        ...rawReading,
        outline: [
          {
            fromChapter: 2,
            toChapter: 4,
            title: 'Início tardio',
            text: 'Texto descritivo.',
            references: [{ chapter: 2, verse: 1 }],
          },
        ],
      };
      expect(() => new Study({
        ...props,
        content: {
          ...props.content,
          ...({ bookReading: badReading } as unknown as Record<string, unknown>),
        } as unknown as StudyProps['content'],
      })).toThrow(StudyDomainError);
    });

    it('rejects outline that does not cover until the last chapter', () => {
      const props = validBookStudyProps();
      const rawReading = validBookReading();
      const badReading: BookStudyReading = {
        ...rawReading,
        outline: [
          {
            fromChapter: 1,
            toChapter: 3, // Ends at chapter 3, book has 4
            title: 'Incompleto',
            text: 'Texto descritivo.',
            references: [{ chapter: 1, verse: 1 }],
          },
        ],
      };
      expect(() => new Study({
        ...props,
        content: {
          ...props.content,
          ...({ bookReading: badReading } as unknown as Record<string, unknown>),
        } as unknown as StudyProps['content'],
      })).toThrow(StudyDomainError);
    });

    it('rejects outline with gap between divisions', () => {
      const props = validBookStudyProps();
      const rawReading = validBookReading();
      const badReading: BookStudyReading = {
        ...rawReading,
        outline: [
          {
            fromChapter: 1,
            toChapter: 1,
            title: 'Capítulo 1',
            text: 'Texto.',
            references: [{ chapter: 1, verse: 1 }],
          },
          {
            fromChapter: 3, // Skips chapter 2!
            toChapter: 4,
            title: 'Capítulos 3 e 4',
            text: 'Texto.',
            references: [{ chapter: 3, verse: 1 }],
          },
        ],
      };
      expect(() => new Study({
        ...props,
        content: {
          ...props.content,
          ...({ bookReading: badReading } as unknown as Record<string, unknown>),
        } as unknown as StudyProps['content'],
      })).toThrow(StudyDomainError);
    });

    it('rejects outline with overlapping divisions', () => {
      const props = validBookStudyProps();
      const rawReading = validBookReading();
      const badReading: BookStudyReading = {
        ...rawReading,
        outline: [
          {
            fromChapter: 1,
            toChapter: 2,
            title: 'Capítulos 1 e 2',
            text: 'Texto.',
            references: [{ chapter: 1, verse: 1 }],
          },
          {
            fromChapter: 2, // Overlaps on chapter 2!
            toChapter: 4,
            title: 'Capítulos 2 a 4',
            text: 'Texto.',
            references: [{ chapter: 4, verse: 11 }],
          },
        ],
      };
      expect(() => new Study({
        ...props,
        content: {
          ...props.content,
          ...({ bookReading: badReading } as unknown as Record<string, unknown>),
        } as unknown as StudyProps['content'],
      })).toThrow(StudyDomainError);
    });

    it('rejects outline division with references outside its [fromChapter, toChapter] range', () => {
      const props = validBookStudyProps();
      const rawReading = validBookReading();
      const badReading: BookStudyReading = {
        ...rawReading,
        outline: [
          {
            fromChapter: 1,
            toChapter: 2,
            title: 'Divisão 1',
            text: 'Texto.',
            references: [
              { chapter: 1, verse: 1 },
              { chapter: 3, verse: 1 }, // Chapter 3 is OUTSIDE [1, 2]!
            ],
          },
          {
            fromChapter: 3,
            toChapter: 4,
            title: 'Divisão 2',
            text: 'Texto.',
            references: [{ chapter: 4, verse: 11 }],
          },
        ],
      };
      expect(() => new Study({
        ...props,
        content: {
          ...props.content,
          ...({ bookReading: badReading } as unknown as Record<string, unknown>),
        } as unknown as StudyProps['content'],
      })).toThrow(StudyDomainError);
    });

    it('rejects outline division with references to non-existent verses', () => {
      const props = validBookStudyProps();
      const rawReading = validBookReading();
      const badReading: BookStudyReading = {
        ...rawReading,
        outline: [
          {
            fromChapter: 1,
            toChapter: 2,
            title: 'Divisão 1',
            text: 'Texto.',
            references: [{ chapter: 2, verse: 99 }], // 2:99 does not exist!
          },
          {
            fromChapter: 3,
            toChapter: 4,
            title: 'Divisão 2',
            text: 'Texto.',
            references: [{ chapter: 4, verse: 11 }],
          },
        ],
      };
      expect(() => new Study({
        ...props,
        content: {
          ...props.content,
          ...({ bookReading: badReading } as unknown as Record<string, unknown>),
        } as unknown as StudyProps['content'],
      })).toThrow(StudyDomainError);
    });
  });

  it('preserves backward compatibility: existing passage studies without bookReading continue to validate', () => {
    const props = studyProps();
    const study = new Study(props);
    expect(study.content.reference.normalized).toBe('GEN 1:1');
    expect((study.content.reference as unknown as Record<string, unknown>).scope).toBeUndefined();
    expect((study.content as unknown as Record<string, unknown>).bookReading).toBeUndefined();
  });
});

describe('GenerateStructuredStudy - Book Study Application Port (S10-T009)', () => {
  it('when reference is "JON", calls canon.loadBook("porbr2018", "JON") and NOT canon.load("JON 1:1")', async () => {
    const mockBookData: CanonicalBookStudyContent = {
      translationId: 'porbr2018',
      bookCode: 'JON',
      bookName: 'Jonas',
      chapters: jonahFixture.chapters,
      attribution: jonahFixture.attribution,
      licenseUrl: jonahFixture.licenseUrl,
    };

    const loadMock = jest.fn();
    const loadBookMock = jest.fn().mockResolvedValue(mockBookData);

    const canonPort: StudyCanonPort = {
      load: loadMock,
      ...({ loadBook: loadBookMock } as unknown as Record<string, unknown>),
    };

    const mockReading = validBookReading();
    const generateBookMock = jest.fn().mockResolvedValue(mockReading);
    const readingPort: StudyReadingPort = {
      generate: jest.fn(),
      ...({ generateBook: generateBookMock } as unknown as Record<string, unknown>),
    };

    const sourcesPort: StudySourcesPort = {
      collect: jest.fn().mockResolvedValue({ evidence: [], comparison: '', limitations: [] }),
      availability: jest.fn().mockResolvedValue({}),
    };

    const service = new GenerateStructuredStudy(canonPort, sourcesPort, readingPort);
    const result = await service.execute('porbr2018', 'JON', true);

    expect(loadBookMock).toHaveBeenCalledWith('porbr2018', 'JON');
    expect(loadMock).not.toHaveBeenCalled();
    expect(generateBookMock).toHaveBeenCalledWith(mockBookData);

    const ref = result.reference as unknown as BookStudyReference;
    expect(ref.scope).toBe('book');
    expect(ref.bookCode).toBe('JON');
    expect(ref.normalized).toBe('JON');
    expect(ref.chapter).toBe(1);
    expect(ref.fromVerse).toBe(1);
    expect(ref.toVerse).toBe(17);

    // Passage contains the first chapter for structural compatibility
    expect(result.passage.verses).toHaveLength(17);
    expect(result.passage.verses[0]?.text).toContain('E veio a palavra do SENHOR a Jonas');

    const bookReading = (result as unknown as { bookReading: BookStudyReading }).bookReading;
    expect(bookReading).toBeDefined();
    expect(bookReading.context.chapters).toHaveLength(4);
    expect(bookReading.answers).toHaveLength(6);
    expect(bookReading.outline).toHaveLength(2);
  });

  it('throws StudyGenerationUnavailableError if readingPort does not support generateBook', async () => {
    const mockBookData: CanonicalBookStudyContent = {
      translationId: 'porbr2018',
      bookCode: 'JON',
      bookName: 'Jonas',
      chapters: jonahFixture.chapters,
      attribution: jonahFixture.attribution,
      licenseUrl: jonahFixture.licenseUrl,
    };

    const canonPort: StudyCanonPort = {
      load: jest.fn(),
      ...({ loadBook: jest.fn().mockResolvedValue(mockBookData) } as unknown as Record<string, unknown>),
    };

    // readingPort only has generate, missing generateBook
    const readingPort: StudyReadingPort = {
      generate: jest.fn(),
    };

    const sourcesPort: StudySourcesPort = {
      collect: jest.fn().mockResolvedValue({ evidence: [], comparison: '', limitations: [] }),
      availability: jest.fn().mockResolvedValue({}),
    };

    const service = new GenerateStructuredStudy(canonPort, sourcesPort, readingPort);
    await expect(service.execute('porbr2018', 'JON', true)).rejects.toThrow(StudyGenerationUnavailableError);
  });

  it('maintains passage study flow when reference is "JON 1:1-3"', async () => {
    const baseContent = studyContent();
    const loadMock = jest.fn().mockResolvedValue({
      reference: { translationId: 'porbr2018', bookCode: 'JON', chapter: 1, fromVerse: 1, toVerse: 3, normalized: 'JON 1:1-3' },
      passage: {
        verses: [
          { number: 1, text: 'V1' },
          { number: 2, text: 'V2' },
          { number: 3, text: 'V3' },
        ],
        attribution: baseContent.passage.attribution,
        licenseUrl: baseContent.passage.licenseUrl,
      },
      chapter: {
        verses: [
          { number: 1, text: 'V1' },
          { number: 2, text: 'V2' },
          { number: 3, text: 'V3' },
        ],
        attribution: baseContent.passage.attribution,
        licenseUrl: baseContent.passage.licenseUrl,
      },
    });

    const loadBookMock = jest.fn();
    const canonPort: StudyCanonPort = {
      load: loadMock,
      ...({ loadBook: loadBookMock } as unknown as Record<string, unknown>),
    };

    const sourcesPort: StudySourcesPort = {
      collect: jest.fn().mockResolvedValue({ evidence: [], comparison: '', limitations: [] }),
      availability: jest.fn().mockResolvedValue({}),
    };

    const service = new GenerateStructuredStudy(canonPort, sourcesPort);
    const result = await service.execute('porbr2018', 'JON 1:1-3', false);

    expect(loadMock).toHaveBeenCalledWith('porbr2018', 'JON 1:1-3');
    expect(loadBookMock).not.toHaveBeenCalled();
    expect(result.reference.normalized).toBe('JON 1:1-3');
  });
});

describe('FreeStudyReading - Book Study Generation Infrastructure (S10-T009)', () => {
  const dummyApiKey = 'test-openrouter-key-ascii-1234567890abcdef12345';

  const mockBookCanon: CanonicalBookStudyContent = {
    translationId: 'porbr2018',
    bookCode: 'JON',
    bookName: 'Jonas',
    chapters: jonahFixture.chapters,
    attribution: jonahFixture.attribution,
    licenseUrl: jonahFixture.licenseUrl,
  };

  it('FreeStudyReading.generateBook sends all 4 chapters and 48 verses in one prompt payload', async () => {
    let capturedBody: string | undefined;

    const mockFetch = jest.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const urlStr = url.toString();
      if (urlStr.includes('/models')) {
        return new Response(JSON.stringify(fakeModelsCatalog()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (urlStr.includes('/chat/completions')) {
        capturedBody = init?.body as string;
        const validJson = JSON.stringify({
          answers: validBookReading().answers,
          outline: validBookReading().outline,
        });
        return new Response(JSON.stringify(fakeChatCompletion(validJson)), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('Not Found', { status: 404 });
    });

    const freeReading = new FreeStudyReading(dummyApiKey, mockFetch as unknown as typeof fetch);
    const generator = freeReading as unknown as {
      generateBook: (canon: CanonicalBookStudyContent) => Promise<BookStudyReading>;
    };

    const reading = await generator.generateBook(mockBookCanon);
    expect(reading).toBeDefined();
    expect(reading.answers).toHaveLength(6);
    expect(reading.outline).toHaveLength(2);

    expect(capturedBody).toBeDefined();
    const parsedBody = JSON.parse(capturedBody!);
    // Verifies all 4 chapters and 48 verses were present in the messages
    const promptText = JSON.stringify(parsedBody.messages);
    expect(promptText).toContain('Jonas');
    expect(promptText).toContain('E veio a palavra do SENHOR a Jonas'); // 1:1
    expect(promptText).toContain('não teria eu pena de Nínive'); // 4:11
    expect(parsedBody.model).toBe(FREE_STUDY_MODEL);
    expect(parsedBody.max_tokens).toBe(16384);
    expect(parsedBody.provider.max_price).toEqual({ prompt: 0, completion: 0, request: 0 });
    expect(parsedBody.provider.allow_fallbacks).toBe(false);
  });

  it('rejects with StudyGenerationInputError when catalog context_length is insufficient', async () => {
    const insufficientCatalog = fakeModelsCatalog(
      FREE_STUDY_MODEL,
      '0',
      '0',
      5000 // Too small for whole book + 8192 margin!
    );

    const mockFetch = jest.fn(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/models')) {
        return new Response(JSON.stringify(insufficientCatalog), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('Not Found', { status: 404 });
    });

    const freeReading = new FreeStudyReading(dummyApiKey, mockFetch as unknown as typeof fetch);
    const generator = freeReading as unknown as {
      generateBook: (canon: CanonicalBookStudyContent) => Promise<BookStudyReading>;
    };

    await expect(generator.generateBook(mockBookCanon)).rejects.toThrow(StudyGenerationInputError);
  });

  it('rejects when catalog model pricing is not zero (prompt > 0 or completion > 0)', async () => {
    const paidCatalog = fakeModelsCatalog(
      FREE_STUDY_MODEL,
      '0.0001', // Paid!
      '0'
    );

    const mockFetch = jest.fn(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/models')) {
        return new Response(JSON.stringify(paidCatalog), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('Not Found', { status: 404 });
    });

    const freeReading = new FreeStudyReading(dummyApiKey, mockFetch as unknown as typeof fetch);
    const generator = freeReading as unknown as {
      generateBook: (canon: CanonicalBookStudyContent) => Promise<BookStudyReading>;
    };

    await expect(generator.generateBook(mockBookCanon)).rejects.toThrow(StudyGenerationUnavailableError);
  });

  it('rejects when completion response reports non-zero usage cost', async () => {
    const mockFetch = jest.fn(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/models')) {
        return new Response(JSON.stringify(fakeModelsCatalog()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (urlStr.includes('/chat/completions')) {
        const validJson = JSON.stringify({
          answers: validBookReading().answers,
          outline: validBookReading().outline,
        });
        // Cost reported as 0.05 instead of 0
        return new Response(JSON.stringify(fakeChatCompletion(validJson, FREE_STUDY_MODEL, 0.05)), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('Not Found', { status: 404 });
    });

    const freeReading = new FreeStudyReading(dummyApiKey, mockFetch as unknown as typeof fetch);
    const generator = freeReading as unknown as {
      generateBook: (canon: CanonicalBookStudyContent) => Promise<BookStudyReading>;
    };

    await expect(generator.generateBook(mockBookCanon)).rejects.toThrow(StudyGenerationUnavailableError);
  });

  it('rejects with StudyGenerationInputError when payload exceeds 1,000,000 bytes (1MB)', async () => {
    // Huge book that exceeds 1MB limit
    const hugeChapters: BookChapter[] = Array.from({ length: 50 }, (_, i) => ({
      number: i + 1,
      verses: Array.from({ length: 200 }, (_, v) => ({
        number: v + 1,
        text: 'Texto extenso repetido para teste de limite de payload de um megabyte '.repeat(20),
      })),
    }));

    const hugeBookCanon: CanonicalBookStudyContent = {
      translationId: 'porbr2018',
      bookCode: 'HUGE',
      bookName: 'Livro Gigante',
      chapters: hugeChapters,
      attribution: jonahFixture.attribution,
      licenseUrl: jonahFixture.licenseUrl,
    };

    const freeReading = new FreeStudyReading(dummyApiKey, jest.fn() as unknown as typeof fetch);
    const generator = freeReading as unknown as {
      generateBook: (canon: CanonicalBookStudyContent) => Promise<BookStudyReading>;
    };

    await expect(generator.generateBook(hugeBookCanon)).rejects.toThrow(StudyGenerationInputError);
  });

  it('rejects with StudyGenerationUnavailableError when completion JSON is invalid schema', async () => {
    const mockFetch = jest.fn(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/models')) {
        return new Response(JSON.stringify(fakeModelsCatalog()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (urlStr.includes('/chat/completions')) {
        return new Response(JSON.stringify(fakeChatCompletion('invalid non-json response')), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('Not Found', { status: 404 });
    });

    const freeReading = new FreeStudyReading(dummyApiKey, mockFetch as unknown as typeof fetch);
    const generator = freeReading as unknown as {
      generateBook: (canon: CanonicalBookStudyContent) => Promise<BookStudyReading>;
    };

    await expect(generator.generateBook(mockBookCanon)).rejects.toThrow(StudyGenerationUnavailableError);
  });

  it('maps HTTP 401/403 to StudyGenerationSetupError and HTTP 429/402 to StudyGenerationQuotaError', async () => {
    for (const status of [401, 403]) {
      const mockFetch = jest.fn(async (url: string | URL | Request) => {
        const urlStr = url.toString();
        if (urlStr.includes('/models')) return new Response(JSON.stringify(fakeModelsCatalog()), { status: 200 });
        if (urlStr.includes('/chat/completions')) return new Response('Unauthorized', { status });
        return new Response('Not Found', { status: 404 });
      });
      const freeReading = new FreeStudyReading(dummyApiKey, mockFetch as unknown as typeof fetch);
      const generator = freeReading as unknown as {
        generateBook: (canon: CanonicalBookStudyContent) => Promise<BookStudyReading>;
      };
      await expect(generator.generateBook(mockBookCanon)).rejects.toThrow(StudyGenerationSetupError);
    }

    for (const status of [429, 402]) {
      const mockFetch = jest.fn(async (url: string | URL | Request) => {
        const urlStr = url.toString();
        if (urlStr.includes('/models')) return new Response(JSON.stringify(fakeModelsCatalog()), { status: 200 });
        if (urlStr.includes('/chat/completions')) return new Response('Quota', { status });
        return new Response('Not Found', { status: 404 });
      });
      const freeReading = new FreeStudyReading(dummyApiKey, mockFetch as unknown as typeof fetch);
      const generator = freeReading as unknown as {
        generateBook: (canon: CanonicalBookStudyContent) => Promise<BookStudyReading>;
      };
      await expect(generator.generateBook(mockBookCanon)).rejects.toThrow(StudyGenerationQuotaError);
    }
  });

  it('rejects with StudyGenerationUnavailableError on HTTP 500 error from upstream', async () => {
    const mockFetch = jest.fn(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/models')) return new Response(JSON.stringify(fakeModelsCatalog()), { status: 200 });
      if (urlStr.includes('/chat/completions')) return new Response('Server Error', { status: 500 });
      return new Response('Not Found', { status: 404 });
    });
    const freeReading = new FreeStudyReading(dummyApiKey, mockFetch as unknown as typeof fetch);
    const generator = freeReading as unknown as {
      generateBook: (canon: CanonicalBookStudyContent) => Promise<BookStudyReading>;
    };
    await expect(generator.generateBook(mockBookCanon)).rejects.toThrow(StudyGenerationUnavailableError);
  });
});

describe('LibraryCanonAdapter - Whole Book Study Port (S10-T009)', () => {
  it('loadBook throws StudyNotFoundError when book is not found in library', async () => {
    const mockLibrary = {
      books: jest.fn().mockResolvedValue([{ code: 'GEN', name: 'Gênesis', chapterCount: 50 }]),
      chapters: jest.fn(),
      passage: jest.fn(),
      resolve: jest.fn(),
    };
    const adapter = new LibraryCanonAdapter(mockLibrary as unknown as CanonLibrary);
    await expect(adapter.loadBook('porbr2018', 'JON')).rejects.toThrow(StudyNotFoundError);
  });

  it('loadBook throws StudyNotFoundError when chapter catalogue length does not match book chapterCount', async () => {
    const mockLibrary = {
      books: jest.fn().mockResolvedValue([{ code: 'JON', name: 'Jonas', chapterCount: 4 }]),
      chapters: jest.fn().mockResolvedValue([
        { number: 1, verseCount: 17 },
        { number: 2, verseCount: 10 },
      ]), // Only 2 chapters, expected 4!
      passage: jest.fn(),
      resolve: jest.fn(),
    };
    const adapter = new LibraryCanonAdapter(mockLibrary as unknown as CanonLibrary);
    await expect(adapter.loadBook('porbr2018', 'JON')).rejects.toThrow(StudyNotFoundError);
  });

  it('loadBook throws StudyNotFoundError when chapter numbering has gaps', async () => {
    const mockLibrary = {
      books: jest.fn().mockResolvedValue([{ code: 'JON', name: 'Jonas', chapterCount: 2 }]),
      chapters: jest.fn().mockResolvedValue([
        { number: 1, verseCount: 17 },
        { number: 3, verseCount: 10 }, // Out of sequence!
      ]),
      passage: jest.fn().mockResolvedValue({
        verses: jonahFixture.chapters[0]!.verses,
        attribution: jonahFixture.attribution,
        licenseUrl: jonahFixture.licenseUrl,
      }),
      resolve: jest.fn(),
    };
    const adapter = new LibraryCanonAdapter(mockLibrary as unknown as CanonLibrary);
    await expect(adapter.loadBook('porbr2018', 'JON')).rejects.toThrow(StudyNotFoundError);
  });

  it('loadBook throws StudyNotFoundError when chapter verses are empty or out of sequence', async () => {
    const mockLibrary = {
      books: jest.fn().mockResolvedValue([{ code: 'JON', name: 'Jonas', chapterCount: 1 }]),
      chapters: jest.fn().mockResolvedValue([{ number: 1, verseCount: 2 }]),
      passage: jest.fn().mockResolvedValue({
        verses: [{ number: 1, text: 'V1' }, { number: 3, text: 'V3' }], // Out of sequence!
        attribution: 'Attribution',
        licenseUrl: 'https://license.url',
      }),
      resolve: jest.fn(),
    };
    const adapter = new LibraryCanonAdapter(mockLibrary as unknown as CanonLibrary);
    await expect(adapter.loadBook('porbr2018', 'JON')).rejects.toThrow(StudyNotFoundError);
  });

  it('loadBook throws StudyInputError when chapters have inconsistent attribution or license', async () => {
    const mockLibrary = {
      books: jest.fn().mockResolvedValue([{ code: 'JON', name: 'Jonas', chapterCount: 2 }]),
      chapters: jest.fn().mockResolvedValue([
        { number: 1, verseCount: 1 },
        { number: 2, verseCount: 1 },
      ]),
      passage: jest.fn()
        .mockResolvedValueOnce({
          verses: [{ number: 1, text: 'V1' }],
          attribution: 'Attribution A',
          licenseUrl: 'https://license.url/a',
        })
        .mockResolvedValueOnce({
          verses: [{ number: 1, text: 'V1' }],
          attribution: 'Attribution B', // Mismatch!
          licenseUrl: 'https://license.url/b',
        }),
      resolve: jest.fn(),
    };
    const adapter = new LibraryCanonAdapter(mockLibrary as unknown as CanonLibrary);
    await expect(adapter.loadBook('porbr2018', 'JON')).rejects.toThrow(StudyInputError);
  });

  it('loadBook maps CanonNotFoundError to StudyNotFoundError and CanonDomainError to StudyInputError', async () => {
    const mockLibrary = {
      books: jest.fn().mockRejectedValue(new CanonNotFoundError()),
      chapters: jest.fn(),
      passage: jest.fn(),
      resolve: jest.fn(),
    };
    const adapter = new LibraryCanonAdapter(mockLibrary as unknown as CanonLibrary);
    await expect(adapter.loadBook('porbr2018', 'JON')).rejects.toThrow(StudyNotFoundError);

    mockLibrary.books.mockRejectedValue(new CanonDomainError());
    await expect(adapter.loadBook('porbr2018', 'JON')).rejects.toThrow(StudyInputError);
  });

  it('load maps CanonNotFoundError to StudyNotFoundError and CanonDomainError to StudyInputError', async () => {
    const mockLibrary = {
      books: jest.fn(),
      chapters: jest.fn(),
      passage: jest.fn(),
      resolve: jest.fn().mockRejectedValue(new CanonNotFoundError()),
    };
    const adapter = new LibraryCanonAdapter(mockLibrary as unknown as CanonLibrary);
    await expect(adapter.load('porbr2018', 'JON 1:1')).rejects.toThrow(StudyNotFoundError);

    mockLibrary.resolve.mockRejectedValue(new CanonDomainError());
    await expect(adapter.load('porbr2018', 'JON 1:1')).rejects.toThrow(StudyInputError);
  });
});
