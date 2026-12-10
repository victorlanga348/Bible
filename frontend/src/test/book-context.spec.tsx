import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppContent } from '../App';
import { AccountAccessProvider } from '../shared/ui/shell';
import { ThemeProvider } from '../shared/hooks/use-theme';
import { ToastProvider } from '../shared/ui/toast';
import type { StudyViewDto } from '../shared/api/contracts';
import { studyFixture } from './workflow-fixtures';

vi.mock('../shared/hooks/use-session', () => ({ useSession: () => ({ isAuthenticated: true, token: 'technical-token', ownerId: 'technical-owner', status: 'authenticated', version: 1, clearSession: vi.fn(), setSession: vi.fn() }) }));
vi.mock('../features/canon/reader-view', () => ({ ReaderView: () => <p>Technical reader probe</p> }));
vi.mock('../features/studies/study-view', () => ({ StudyView: ({ onStudyChange }: { onStudyChange: (study: StudyViewDto | null) => void }) => <button onClick={() => onStudyChange(studyFixture({ reference: { translationId: 'porbr2018', bookCode: 'JON', normalized: 'JON', scope: 'book', chapter: 1, fromVerse: 1, toVerse: 17 } }))}>Report whole-book scope</button> }));
const clients: QueryClient[] = [];
afterEach(() => { cleanup(); clients.forEach(client => client.clear()); clients.length = 0; vi.unstubAllGlobals(); });

it('propagates the loaded book scope, enables biblical questions, keeps notes and avoids passage-only historical investigations', async () => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
  const fetchMock = vi.fn(async () => Response.json({ items: [], nextCursor: null }));
  vi.stubGlobal('fetch', fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); clients.push(client);
  render(<QueryClientProvider client={client}><ThemeProvider><ToastProvider><AccountAccessProvider><AppContent /></AccountAccessProvider></ToastProvider></ThemeProvider></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Abrir ferramentas do estudo' }));
  fireEvent.click(screen.getByRole('button', { name: 'Estudar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Report whole-book scope' }));
  expect(screen.queryByLabelText('Pergunta bíblica')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Pergunta investigativa')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Referências' }));
  expect(screen.getByText(/Consulta as citações de cada resposta e do plano no estudo do livro/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Anotações' }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  fireEvent.click(screen.getByRole('button', { name: 'Assistente' }));
  expect(await screen.findByLabelText('Pergunta bíblica')).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Anexar estudo aberto' }));
  expect(await screen.findByText('JON · versão 3')).toBeVisible();
  for (const args of vi.mocked(fetch).mock.calls) {
    const path = new URL(String(args[0])).pathname;
    expect(path).not.toContain('/cross-references');
    expect(path).not.toContain('/conversations');
    expect(args[1]?.method).not.toBe('POST');
  }
});
