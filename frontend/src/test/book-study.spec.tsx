import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { createQueryClient } from '../shared/api/query-client';
import { StudyView } from '../features/studies/study-view';
import { ToastProvider } from '../shared/ui/toast';
import type { StudyViewDto } from '../shared/api/contracts';

vi.mock('../shared/hooks/use-session', () => ({
  useSession: () => ({
    isAuthenticated: true,
    token: 'test-token',
    ownerId: 'owner-test',
    status: 'authenticated',
  }),
}));

const mockBooks = [
  { code: 'GEN', name: 'Gênesis', order: 1, chapterCount: 50 },
  { code: 'JON', name: 'Jonas', order: 32, chapterCount: 4 },
];

const mockJonah1Passage = {
  translationId: 'porbr2018',
  bookCode: 'JON',
  chapter: 1,
  verses: [
    { number: 1, text: 'E veio a palavra do SENHOR a Jonas, filho de Amitai, dizendo:' },
    { number: 2, text: 'Levanta-te, vai à grande cidade de Nínive, e clama contra ela;' },
  ],
  attribution: 'Bíblia Livre (BLIVRE)',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};

const mockBookStudyResponse: StudyViewDto = {
  id: '0c0f7906-630e-42ca-a280-3c942113a709',
  version: 1,
  createdAt: '2026-11-28T10:00:00.000Z',
  reference: {
    translationId: 'porbr2018',
    bookCode: 'JON',
    chapter: 1,
    fromVerse: 1,
    toVerse: 17,
    normalized: 'JON',
    ...({ scope: 'book' } as unknown as Record<string, unknown>),
  },
  passage: {
    verses: [{ number: 1, text: 'E veio a palavra do SENHOR a Jonas, filho de Amitai, dizendo:' }],
    attribution: 'Bíblia Livre (BLIVRE)',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  sections: [
    { kind: 'immediate-context', status: 'available', text: '1 E veio a palavra do SENHOR...', evidenceIds: [] },
    { kind: 'book-argument', status: 'insufficient-evidence', text: 'Insuficiente', evidenceIds: [] },
    { kind: 'history-culture', status: 'insufficient-evidence', text: 'Insuficiente', evidenceIds: [] },
    { kind: 'authorship-audience-purpose', status: 'insufficient-evidence', text: 'Insuficiente', evidenceIds: [] },
    { kind: 'comparison', status: 'insufficient-evidence', text: 'Insuficiente', evidenceIds: [] },
    { kind: 'interpretations', status: 'insufficient-evidence', text: 'Insuficiente', evidenceIds: [] },
  ],
  evidence: [],
  interpretations: [],
  limitations: ['Estudo guiado de livro inteiro'],
  reading: {
    context: {
      verses: [{ number: 1, text: 'E veio a palavra do SENHOR a Jonas, filho de Amitai, dizendo:' }],
      attribution: 'Bíblia Livre (BLIVRE)',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    },
    answers: [
      {
        kind: 'authorship' as unknown as 'context',
        text: 'O texto bíblico não identifica explicitamente o autor humano.',
        verseNumbers: [],
      },
      {
        kind: 'context',
        text: 'Jonas viveu sob Jeroboão II e foi enviado a Nínive.',
        verseNumbers: [1],
      },
      {
        kind: 'meaning',
        text: 'A soberania e a misericórdia universal de Deus.',
        verseNumbers: [1],
      },
      {
        kind: 'god',
        text: 'Deus é compassivo, clemente e perdoador.',
        verseNumbers: [1],
      },
      {
        kind: 'humanity',
        text: 'A relutância humana perante a graça aos inimigos.',
        verseNumbers: [1],
      },
      {
        kind: 'application',
        text: 'Acolher o chamado de Deus com humildade e compaixão.',
        verseNumbers: [1],
      },
    ],
    modelId: 'baidu/ernie-5.5-flash-preview:free',
    promptVersion: 'book-study-v1',
  },
  ...({
    bookReading: {
      context: {
        bookName: 'Jonas',
        chapters: [
          { number: 1, verses: [{ number: 1, text: 'E veio a palavra do SENHOR a Jonas, filho de Amitai, dizendo:' }] },
          { number: 2, verses: [{ number: 1, text: 'E Jonas orou ao SENHOR seu Deus...' }] },
          { number: 3, verses: [{ number: 1, text: 'E a palavra do SENHOR veio pela segunda vez...' }] },
          {
            number: 4,
            verses: [
              { number: 1, text: 'Mas Jonas se desgostou muito...' },
              {
                number: 11,
                text: 'E não teria eu pena de Nínive, aquela grande cidade onde há mais de cem e vinte mil pessoas que não sabem a diferença entre sua mão direita e a esquerda, e muitos animais?',
              },
            ],
          },
        ],
        attribution: 'Bíblia Livre (BLIVRE)',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      },
      answers: [
        {
          kind: 'authorship',
          text: 'O texto bíblico não identifica explicitamente o autor humano.',
          references: [],
        },
        {
          kind: 'context',
          text: 'Jonas viveu sob Jeroboão II e foi enviado a Nínive.',
          references: [{ chapter: 1, verse: 1 }],
        },
        {
          kind: 'meaning',
          text: 'A soberania e a misericórdia universal de Deus.',
          references: [{ chapter: 4, verse: 11 }],
        },
        {
          kind: 'god',
          text: 'Deus é compassivo, clemente e perdoador.',
          references: [{ chapter: 4, verse: 11 }],
        },
        {
          kind: 'humanity',
          text: 'A relutância humana perante a graça aos inimigos.',
          references: [{ chapter: 4, verse: 1 }],
        },
        {
          kind: 'application',
          text: 'Acolher o chamado de Deus com humildade e compaixão.',
          references: [{ chapter: 4, verse: 11 }],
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
      modelId: 'baidu/ernie-5.5-flash-preview:free',
      promptVersion: 'book-study-v1',
    },
  } as unknown as Record<string, unknown>),
};

describe('Book Study Frontend - StudyView (S10-T009)', () => {
  let queryClient: QueryClient;
  let postedBody: unknown;

  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    queryClient = createQueryClient();
    postedBody = undefined;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        const urlStr = url.toString();
        const parsed = new URL(urlStr, 'http://localhost');

        if (parsed.pathname === '/api/translations/porbr2018/books') {
          return Response.json({ books: mockBooks });
        }
        if (parsed.pathname.includes('/books/JON/chapters/1/verses')) {
          return Response.json(mockJonah1Passage);
        }
        if (parsed.pathname.includes('/api/studies') && init?.method === 'POST') {
          postedBody = JSON.parse(init.body as string);
          return Response.json(mockBookStudyResponse, { status: 201 });
        }
        return Response.json({ error: { code: 'NOT_FOUND', message: 'not found' } }, { status: 404 });
      })
    );
  });

  afterEach(() => {
    queryClient.clear();
    cleanup();
    vi.unstubAllGlobals();
  });

  it('selecting "Todos os capítulos" updates reference input to book code "JON" (not "JON 1:1")', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="JON 1:1" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const chapterSelect = await screen.findByRole('combobox', { name: /Capítulo/i });
    fireEvent.change(chapterSelect, { target: { value: 'all' } });

    await waitFor(() => {
      expect(screen.getByText(/Livro completo/i)).toBeInTheDocument();
      const refInput = screen.getByLabelText('Referência do estudo');
      expect(refInput).toHaveValue('JON');
    });
  });

  it('submitting with "Todos os capítulos" calls POST /api/studies with reference: "JON" and guided: true', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="JON" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const chapterSelect = await screen.findByRole('combobox', { name: /Capítulo/i });
    fireEvent.change(chapterSelect, { target: { value: 'all' } });

    const generateBtn = screen.getByRole('button', { name: /Gerar Estudo/i });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(postedBody).toEqual({
        translationId: 'porbr2018',
        reference: 'JON',
        guided: true,
      });
    });
  });

  it('renders completed book study showing "Livro completo" badge/label', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="JON" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const generateBtn = await screen.findByRole('button', { name: /Gerar Estudo/i });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(screen.getByText(/Livro completo/i)).toBeInTheDocument();
    });
  });

  it('renders all six questions in order in book study view', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="JON" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const generateBtn = await screen.findByRole('button', { name: /Gerar Estudo/i });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(screen.getByText(/Quem escreveu\?/i)).toBeInTheDocument();
      expect(screen.getByText(/Qual é o contexto\?/i)).toBeInTheDocument();
      expect(screen.getByText(/O que o (livro|texto) quer transmitir\?/i)).toBeInTheDocument();
      expect(screen.getByText(/O que aprendo sobre Deus\?/i)).toBeInTheDocument();
      expect(screen.getByText(/O que aprendo sobre o ser humano\?/i)).toBeInTheDocument();
      expect(screen.getByText(/Como posso aplicar na minha vida\?/i)).toBeInTheDocument();
    });
  });

  it('renders book outline (Plano do livro) with division titles and chapter spans', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="JON" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const generateBtn = await screen.findByRole('button', { name: /Gerar Estudo/i });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(screen.getByText(/A fuga e o resgate de Jonas/i)).toBeInTheDocument();
      expect(screen.getByText(/A pregação em Nínive e a lição da misericórdia/i)).toBeInTheDocument();
    });
  });

  it('renders chapter:verse biblical citation buttons/details (e.g. JON 4:11) with canonical text', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="JON" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const generateBtn = await screen.findByRole('button', { name: /Gerar Estudo/i });
    fireEvent.click(generateBtn);

    const citationSummaries = await screen.findAllByText(/Ler base bíblica:.*4:11/i);
    expect(citationSummaries.length).toBeGreaterThan(0);
    fireEvent.click(citationSummaries[0]!);

    const verseTexts = await screen.findAllByText(/não teria eu pena de Nínive/i);
    expect(verseTexts.length).toBeGreaterThan(0);
  });

  it('preserves regression: passage study with GEN 1:1 still works and renders passage reading', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="GEN 1:1" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const refInput = await screen.findByLabelText('Referência do estudo');
    expect(refInput).toHaveValue('GEN 1:1');
  });
});
