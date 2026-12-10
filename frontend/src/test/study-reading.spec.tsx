import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { createQueryClient } from '../shared/api/query-client';
import { StudyView } from '../features/studies/study-view';
import { ToastProvider } from '../shared/ui/toast';
import type { StudyViewDto } from '../shared/api/contracts';

// Double session
vi.mock('../shared/hooks/use-session', () => ({
  useSession: () => ({
    isAuthenticated: true,
    token: 'test-token',
    ownerId: 'owner-test',
    status: 'authenticated',
  }),
}));

const GEN1_1_TEXT = 'No princípio criou Deus os céus e a terra. ';
const PORBR2018_ATTRIBUTION = 'Bíblia Livre (BLIVRE), copyright © 2018 Diego Santos, Mario Sérgio e Marco Teles. https://ebible.org/porbr2018/ . CC BY 4.0. Aviso editorial 2022-03-08; snapshot identificado pelo SHA-256 da fonte.';
const PORBR2018_LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';

const mockStudyWithSixReading: StudyViewDto = {
  id: '0c0f7906-630e-42ca-a280-3c942113a701',
  version: 1,
  createdAt: '2026-11-26T10:00:00.000Z',
  reference: {
    translationId: 'porbr2018',
    bookCode: 'GEN',
    chapter: 1,
    fromVerse: 1,
    toVerse: 1,
    normalized: 'GEN 1:1',
  },
  passage: {
    verses: [{ number: 1, text: GEN1_1_TEXT }],
    attribution: PORBR2018_ATTRIBUTION,
    licenseUrl: PORBR2018_LICENSE_URL,
  },
  sections: [
    { kind: 'immediate-context', status: 'available', text: '1 No princípio...', evidenceIds: [] },
    { kind: 'book-argument', status: 'insufficient-evidence', text: 'Insuficiente', evidenceIds: [] },
    { kind: 'history-culture', status: 'insufficient-evidence', text: 'Insuficiente', evidenceIds: [] },
    { kind: 'authorship-audience-purpose', status: 'insufficient-evidence', text: 'Insuficiente', evidenceIds: [] },
    { kind: 'comparison', status: 'insufficient-evidence', text: 'Insuficiente', evidenceIds: [] },
    { kind: 'interpretations', status: 'insufficient-evidence', text: 'Insuficiente', evidenceIds: [] },
  ],
  evidence: [],
  interpretations: [],
  limitations: ['Estudo guiado'],
  reading: {
    context: {
      verses: [{ number: 1, text: GEN1_1_TEXT }],
      attribution: PORBR2018_ATTRIBUTION,
      licenseUrl: PORBR2018_LICENSE_URL,
    },
    answers: [
      {
        kind: 'authorship' as unknown as 'context',
        text: 'O texto fornecido não identifica explicitamente o autor da passagem.',
        verseNumbers: [],
      },
      {
        kind: 'context',
        text: 'A criação dos céus e da terra marca o início da narrativa bíblica.',
        verseNumbers: [1],
      },
      {
        kind: 'meaning',
        text: 'O texto transmite a soberania absoluta do Criador sobre toda a matéria.',
        verseNumbers: [1],
      },
      {
        kind: 'god',
        text: 'Aprendemos que Deus é eterno, anterior ao cosmos e todo-poderoso.',
        verseNumbers: [1],
      },
      {
        kind: 'humanity',
        text: 'O ser humano encontra-se inserido numa criação ordenada com propósito.',
        verseNumbers: [1],
      },
      {
        kind: 'application',
        text: 'Descansar na soberania de Deus perante as incertezas da vida.',
        verseNumbers: [1],
      },
    ],
    modelId: 'qwen3-0.5b',
    promptVersion: 'local-study-reading-v1/six-questions-v1',
  },
};

const mockStudyWithLegacyFiveReading: StudyViewDto = {
  ...mockStudyWithSixReading,
  id: '0c0f7906-630e-42ca-a280-3c942113a702',
  reading: {
    context: {
      verses: [{ number: 1, text: GEN1_1_TEXT }],
      attribution: PORBR2018_ATTRIBUTION,
      licenseUrl: PORBR2018_LICENSE_URL,
    },
    answers: [
      {
        kind: 'context',
        text: 'A criação dos céus e da terra marca o início da narrativa bíblica.',
        verseNumbers: [1],
      },
      {
        kind: 'meaning',
        text: 'O texto transmite a soberania absoluta do Criador sobre toda a matéria.',
        verseNumbers: [1],
      },
      {
        kind: 'god',
        text: 'Aprendemos que Deus é eterno, anterior ao cosmos e todo-poderoso.',
        verseNumbers: [1],
      },
      {
        kind: 'humanity',
        text: 'O ser humano encontra-se inserido numa criação ordenada com propósito.',
        verseNumbers: [1],
      },
      {
        kind: 'application',
        text: 'Descansar na soberania de Deus perante as incertezas da vida.',
        verseNumbers: [1],
      },
    ],
    modelId: 'qwen3-0.5b',
    promptVersion: 'local-study-reading-v1/five-questions-v1',
  },
};

describe('StudyView - Six Questions Reading Display & Guided Flag (S10-T008)', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    queryClient = createQueryClient();
  });

  afterEach(() => {
    queryClient.clear();
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders all 6 exact questions from spec with title "Estudo pelas seis perguntas", authorship first, and no false citation for authorship', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const path = new URL(url).pathname;
      if (path === `/api/studies/${mockStudyWithSixReading.id}`) {
        return Response.json(mockStudyWithSixReading);
      }
      return Response.json({ error: { code: 'NOT_FOUND', message: 'not found' } }, { status: 404 });
    }));

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView activeStudyId={mockStudyWithSixReading.id} activeStudyVersion={1} />
        </ToastProvider>
      </QueryClientProvider>
    );

    // Verify title updated for 6 questions
    expect(await screen.findByRole('heading', { level: 2, name: /Estudo pelas seis perguntas/i })).toBeInTheDocument();

    // Keep the complete source accessible without repeating it above the answers.
    const studyHeader = document.querySelector('header');
    expect(studyHeader).toBeInTheDocument();
    expect(studyHeader).not.toHaveTextContent(GEN1_1_TEXT.trim());
    const contextSummary = screen.getByText('Ler o contexto usado no estudo', { exact: true });
    const contextDetails = contextSummary.closest('details');
    expect(contextDetails).not.toHaveAttribute('open');
    expect(contextDetails).toHaveTextContent(GEN1_1_TEXT.trim());
    expect(contextDetails).toHaveTextContent(PORBR2018_ATTRIBUTION);
    fireEvent.click(contextSummary);
    expect(contextDetails).toHaveAttribute('open');
    expect(screen.getByRole('link', { name: 'Licença da edição' })).toHaveAttribute('href', PORBR2018_LICENSE_URL);

    // Verify 6 questions in order with authorship first and renumbered 1..6
    expect(screen.getByText(/1\.\s+Quem escreveu\?/i)).toBeInTheDocument();
    expect(screen.getByText(/2\.\s+Qual é o contexto\?/i)).toBeInTheDocument();
    expect(screen.getByText(/3\.\s+O que o texto quer transmitir\?/i)).toBeInTheDocument();
    expect(screen.getByText(/4\.\s+O que aprendo sobre Deus\?/i)).toBeInTheDocument();
    expect(screen.getByText(/5\.\s+O que aprendo sobre o ser humano\?/i)).toBeInTheDocument();
    expect(screen.getByText(/6\.\s+Como posso aplicar na minha vida\?/i)).toBeInTheDocument();

    // Verify answers texts
    expect(screen.getByText(/O texto fornecido não identifica explicitamente o autor da passagem/i)).toBeInTheDocument();
    expect(screen.getByText(/A criação dos céus e da terra marca o início/i)).toBeInTheDocument();
    expect(screen.getByText(/O texto transmite a soberania absoluta/i)).toBeInTheDocument();
    expect(screen.getByText(/Aprendemos que Deus é eterno/i)).toBeInTheDocument();
    expect(screen.getByText(/O ser humano encontra-se inserido/i)).toBeInTheDocument();
    expect(screen.getByText(/Descansar na soberania de Deus/i)).toBeInTheDocument();

    // Verify citation details: authorship has verseNumbers: [] so it must NOT render false citation / empty base bíblica
    const authorshipHeading = screen.getByText(/1\.\s+Quem escreveu\?/i);
    const authorshipArticle = authorshipHeading.closest('article');
    expect(authorshipArticle).toBeInTheDocument();
    expect(authorshipArticle).not.toHaveTextContent(/Ler base bíblica/i);

    // Other questions with verseNumbers: [1] must render base bíblica
    const contextHeading = screen.getByText(/2\.\s+Qual é o contexto\?/i);
    const contextArticle = contextHeading.closest('article');
    expect(contextArticle).toHaveTextContent(/Ler base bíblica:\s*GEN 1:1/i);
  });

  it('preserves backwards compatibility: displays title "Estudo pelas cinco perguntas" with 5 numbered questions for legacy reading', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const path = new URL(url).pathname;
      if (path === `/api/studies/${mockStudyWithLegacyFiveReading.id}`) {
        return Response.json(mockStudyWithLegacyFiveReading);
      }
      return Response.json({ error: { code: 'NOT_FOUND', message: 'not found' } }, { status: 404 });
    }));

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView activeStudyId={mockStudyWithLegacyFiveReading.id} activeStudyVersion={1} />
        </ToastProvider>
      </QueryClientProvider>
    );

    // Verify legacy title
    expect(await screen.findByRole('heading', { level: 2, name: /Estudo pelas cinco perguntas/i })).toBeInTheDocument();

    // Verify 5 questions numbered 1..5
    expect(screen.getByText(/1\.\s+Qual é o contexto\?/i)).toBeInTheDocument();
    expect(screen.getByText(/2\.\s+O que o texto quer transmitir\?/i)).toBeInTheDocument();
    expect(screen.getByText(/3\.\s+O que aprendo sobre Deus\?/i)).toBeInTheDocument();
    expect(screen.getByText(/4\.\s+O que aprendo sobre o ser humano\?/i)).toBeInTheDocument();
    expect(screen.getByText(/5\.\s+Como posso aplicar na minha vida\?/i)).toBeInTheDocument();

    // Verify "Quem escreveu?" is absent from legacy 5-question reading
    expect(screen.queryByText(/Quem escreveu\?/i)).not.toBeInTheDocument();
  });

  it('preserves backwards compatibility and displays legacy sections when reading is absent', async () => {
    const legacyStudy: StudyViewDto = {
      ...mockStudyWithSixReading,
      reading: undefined,
    };

    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const path = new URL(url).pathname;
      if (path === `/api/studies/${legacyStudy.id}`) {
        return Response.json(legacyStudy);
      }
      return Response.json({ error: { code: 'NOT_FOUND', message: 'not found' } }, { status: 404 });
    }));

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView activeStudyId={legacyStudy.id} activeStudyVersion={1} />
        </ToastProvider>
      </QueryClientProvider>
    );

    // Old sections should still be present, and reading 6 questions not present
    expect(await screen.findByText(/1 No princípio.../i)).toBeInTheDocument();
    expect(screen.queryByText(/Quem escreveu\?/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Qual é o contexto\?/i)).not.toBeInTheDocument();
  });

  it('sends guided: true in payload when generating or revising study', async () => {
    const fetchMock = vi.fn(async (_url: string, options?: RequestInit) => {
      if (options?.method === 'POST') {
        return Response.json(mockStudyWithSixReading);
      }
      return Response.json(mockStudyWithSixReading);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="GEN 1:1" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const generateBtn = screen.getByRole('button', { name: /Criar estudo/i });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      const postCalls = fetchMock.mock.calls.filter(([_, opt]) => opt?.method === 'POST');
      expect(postCalls.length).toBeGreaterThan(0);
      const requestBody = JSON.parse(String(postCalls[0]?.[1]?.body));
      expect(requestBody).toMatchObject({ guided: true });
    });
  });

  it('displays persistent setup guidance on 503 STUDY_SETUP_REQUIRED with command and link, without key input, disappearing after success', async () => {
    let callCount = 0;
    const fetchMock = vi.fn(async (_url: string, options?: RequestInit) => {
      if (options?.method === 'POST') {
        callCount++;
        if (callCount === 1) {
          return Response.json(
            {
              error: {
                code: 'STUDY_SETUP_REQUIRED',
                message: 'Configuração de chave necessária.',
              },
            },
            { status: 503 }
          );
        }
        return Response.json(mockStudyWithSixReading);
      }
      return Response.json(mockStudyWithSixReading);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="GEN 1:1" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const generateBtn = screen.getByRole('button', { name: /Criar estudo/i });
    fireEvent.click(generateBtn);

    // 1. Guidance must appear with exact CLI command and exact link
    expect(await screen.findByText(/npm\.cmd run configure:study/i)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /openrouter\.ai/i });
    expect(link).toHaveAttribute('href', 'https://openrouter.ai/settings/keys');

    // 2. Never an input field for API keys in the frontend
    expect(screen.queryByPlaceholderText(/key|chave|token|sk-/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/chave|api key/i)).not.toBeInTheDocument();

    // 3. Repeat Criar estudo successfully -> guidance disappears
    await waitFor(() => expect(generateBtn).not.toBeDisabled());
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(screen.queryByText(/npm\.cmd run configure:study/i)).not.toBeInTheDocument();
      expect(screen.getByText(/Quem escreveu\?/i)).toBeInTheDocument();
    });
  });
});
