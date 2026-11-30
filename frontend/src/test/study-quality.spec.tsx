import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { StudyView } from '../features/studies/study-view';
import { ToastProvider } from '../shared/ui/toast';
import { studyFixture, studyId } from './workflow-fixtures';
import { evidence, excerptId } from './evidence-fixtures';
import type { StudyViewDto } from '../shared/api/contracts';

let authenticated = true, creationFails = false, revisionFails = false;
const clients: QueryClient[] = [];

vi.mock('../shared/hooks/use-session', () => ({
  useSession: () => ({ isAuthenticated: authenticated, token: authenticated ? 'technical-token' : null }),
}));

const mockBooks = [
  { code: 'GEN', name: 'Gênesis', order: 1, chapterCount: 50 },
  { code: 'EXO', name: 'Êxodo', order: 2, chapterCount: 40 },
  { code: 'MAT', name: 'Mateus', order: 40, chapterCount: 28 },
];

const mockPassage = {
  translationId: 'porbr2018',
  bookCode: 'GEN',
  chapter: 1,
  verses: [{ number: 1, text: 'No princípio criou Deus os céus e a terra. ' }],
  attribution: 'Bíblia Livre (BLIVRE), copyright © 2018 Diego Santos, Mario Sergio e Marcus',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};

const enriched = () => studyFixture({
  evidence: [evidence],
  sections: [
    { kind: 'history-culture', status: 'available', text: 'Fixture técnica: texto da fonte para leitura.', evidenceIds: [excerptId] },
    { kind: 'comparison', status: 'insufficient-evidence', text: 'Fixture técnica: secção sem evidência.', evidenceIds: ['technical-missing-excerpt'] },
  ],
  interpretations: [{ classification: 'hypothesis', text: 'Hipótese técnica de apresentação, não afirmação histórica.', evidenceIds: [] }],
  limitations: ['Fixture técnica; não representa consenso histórico.'],
});

function handleMockFetch(url: string, _options?: RequestInit, customStudy?: StudyViewDto) {
  const parsed = new URL(url);
  const path = parsed.pathname;

  if (path === '/api/translations/porbr2018/books') {
    return Response.json({ books: mockBooks });
  }
  if (path.includes('/chapters/') && path.endsWith('/verses')) {
    return Response.json(mockPassage);
  }
  if (path.endsWith('/versions')) {
    return revisionFails
      ? Response.json({ error: { code: 'STUDY_CONFLICT', message: 'Versão alterada.' } }, { status: 409 })
      : Response.json(customStudy ?? enriched());
  }
  if (path === '/api/studies' && creationFails) {
    return Response.json({ error: { code: 'UNAVAILABLE', message: 'Criação indisponível.' } }, { status: 503 });
  }
  if (path === `/api/studies/${studyId}` || path === '/api/studies') {
    const study = customStudy ?? enriched();
    return Response.json({
      ...study,
      version: path === `/api/studies/${studyId}` && !parsed.searchParams.has('version') ? 4 : (study.version ?? 3),
    });
  }
  return Response.json({ error: { code: 'NOT_FOUND', message: 'Not found' } }, { status: 404 });
}

beforeEach(() => {
  authenticated = true;
  creationFails = false;
  revisionFails = false;
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => handleMockFetch(url, options)));
});

afterEach(() => {
  cleanup();
  clients.forEach(client => client.clear());
  clients.length = 0;
  vi.unstubAllGlobals();
});

function mount(saved = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  const change = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <StudyView initialReference="GEN 1:1" activeStudyId={saved ? studyId : undefined} activeStudyVersion={saved ? 3 : undefined} onStudyChange={change} />
      </ToastProvider>
    </QueryClientProvider>
  );
  return change;
}

it('opens evidence with its rights and digest, preserves epistemic labels, and reports a missing reference', async () => {
  mount();
  await screen.findByText('Fixture técnica: texto da fonte para leitura.');
  fireEvent.click(screen.getByRole('button', { name: excerptId }));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByRole('link', { name: 'Ver Licença' })).toHaveAttribute('href', evidence.rightsUrl);
  expect(within(dialog).getByText(evidence.rightsStatement)).toBeInTheDocument();
  expect(within(dialog).getByText(`SHA-256: ${evidence.textSha256.slice(0, 24)}...`)).toBeInTheDocument();
  expect(within(dialog).getByText(`"${evidence.quote}"`)).toBeInTheDocument();
  expect(within(dialog).getByText(evidence.locator)).toBeInTheDocument();
  expect(within(dialog).getByText(`Status: ${evidence.availability}`)).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }));
  await screen.findByText('Hipótese técnica de apresentação, não afirmação histórica.');
  expect(screen.getByRole('heading', { name: '3. História e Cultura' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '5. Comparação Textual' })).toBeInTheDocument();
  const available = screen.getByRole('heading', { name: '3. História e Cultura' }).closest('section')!;
  const insufficient = screen.getByRole('heading', { name: '5. Comparação Textual' }).closest('section')!;
  expect(within(available).getByText('Evidência Documentada')).toBeInTheDocument();
  expect(within(available).queryByText('Evidência Insuficiente')).not.toBeInTheDocument();
  expect(within(insufficient).getByText('Evidência Insuficiente')).toBeInTheDocument();
  expect(screen.getByText('Limitações do Estudo')).toBeInTheDocument();
  expect(screen.getByText('Fixture técnica; não representa consenso histórico.')).toBeInTheDocument();
  expect(screen.getByText(studyFixture().passage.verses[0].text.trim())).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Carregar versão atual' })).not.toBeInTheDocument();
  expect(screen.queryByText('Entra para guardar os teus estudos')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'technical-missing-excerpt' }));
  await screen.findByText('Evidência não encontrada no estudo atual.');
});

it('omits empty evidence, interpretation and limitation sections rather than implying information exists', async () => {
  const emptyStudy = studyFixture({
    sections: [{ kind: 'immediate-context', status: 'insufficient-evidence', text: 'Fixture técnica sem contexto.', evidenceIds: [] }],
  });
  vi.mocked(fetch).mockImplementation(async (url: string | URL | Request, options?: RequestInit) =>
    handleMockFetch(String(url), options, emptyStudy)
  );
  mount();
  await screen.findByText('Versão 3');
  expect(screen.getByRole('heading', { name: '1. Contexto Imediato' })).toBeInTheDocument();
  expect(screen.queryByText('Fontes documentadas:')).not.toBeInTheDocument();
  expect(screen.queryByText('Classificação Epistemológica de Interpretações')).not.toBeInTheDocument();
  expect(screen.queryByText('Limitações do Estudo')).not.toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('keeps the study input after a failed creation and permits an explicit successful retry', async () => {
  mount(false);
  creationFails = true;
  fireEvent.change(screen.getByLabelText('Referência do estudo'), { target: { value: 'GEN 1:1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Gerar Estudo' }));
  await screen.findByText('Erro ao gerar estudo');
  expect(screen.getByLabelText('Referência do estudo')).toHaveValue('GEN 1:1');
  creationFails = false;
  fireEvent.click(screen.getByRole('button', { name: 'Gerar Estudo' }));
  await screen.findByText('Versão 3');
});

it('does not retry a version conflict and offers reading the actual latest version', async () => {
  revisionFails = true;
  const change = mount();
  await screen.findByText('Versão 3');
  fireEvent.click(screen.getByRole('button', { name: 'Criar nova versão' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Carregar versão atual' }));
  await screen.findByText('Versão 4');
  expect(vi.mocked(fetch).mock.calls.filter(([url]) => String(url).includes('/versions'))).toHaveLength(1);
  await waitFor(() => expect(change).toHaveBeenCalledWith(expect.objectContaining({ version: 4 })));
});

it('explains access requirements and refuses an unauthenticated write', async () => {
  authenticated = false;
  mount(false);
  await screen.findByText('Entra para guardar os teus estudos');
  fireEvent.click(screen.getByRole('button', { name: 'Gerar Estudo' }));
  await screen.findByText('Autenticação necessária');
  const writeCalls = vi.mocked(fetch).mock.calls.filter(([url, opts]) => {
    const path = new URL(String(url)).pathname;
    return opts?.method === 'POST' || path.startsWith('/api/studies');
  });
  expect(writeCalls).toHaveLength(0);
});
