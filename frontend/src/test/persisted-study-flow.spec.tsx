import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AppContent } from '../App';
import { createQueryClient } from '../shared/api/query-client';
import { ThemeProvider } from '../shared/hooks/use-theme';
import { ToastProvider } from '../shared/ui/toast';
import { AccountAccessProvider } from '../shared/ui/shell';
import { HistoryView } from '../features/workspace/history-view';
import { createdAt, noteFixture, reference, secondStudyId, studyFixture, studyId } from './workflow-fixtures';

// Transport/session doubles isolate UI orchestration. Native PG/browser proof is separate.
vi.mock('../shared/hooks/use-session', () => ({ useSession: () => ({ isAuthenticated: true, token: 'technical-token', ownerId: 'technical-owner', status: 'authenticated', version: 1, clearSession: vi.fn(), setSession: vi.fn() }) }));
vi.mock('../features/canon/reader-view', () => ({ ReaderView: ({ onSelectPassageForStudy }: { onSelectPassageForStudy: (reference: string) => void }) => <button onClick={() => onSelectPassageForStudy('GEN 1:1')}>Start selected passage</button> }));
vi.mock('../features/assistant/context-panel', () => ({ ContextPanel: ({ activeStudyId, activeStudyVersion }: { activeStudyId?: string; activeStudyVersion?: number }) => <p data-testid="active-context">{activeStudyId ? `${activeStudyId}:${activeStudyVersion}` : 'none'}</p> }));
const clients: ReturnType<typeof createQueryClient>[] = [];
const calls = () => vi.mocked(fetch).mock.calls.map(([url, options]) => ({ path: new URL(String(url)).pathname, options }));
beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
    const path = new URL(url).pathname;
    if (path === '/api/workspace/studies') return Response.json({ items: [studyFixture()], nextCursor: null });
    if (path === '/api/workspace/favorites') return Response.json({ items: [], nextCursor: null });
    if (path.endsWith('/notes')) return Response.json(options?.method === 'POST' ? noteFixture() : { items: [], nextCursor: null });
    if (path === '/api/studies' && options?.method === 'POST') return Response.json(studyFixture({ id: secondStudyId, version: 1 }));
    if (path.endsWith('/versions')) return Response.json(studyFixture({ version: 4 }));
    if (path === `/api/studies/${studyId}`) return Response.json(studyFixture());
    return Response.json({ error: { code: 'NOT_FOUND', message: 'technical route not found' } }, { status: 404 });
  }));
});
afterEach(() => { cleanup(); clients.forEach(client => client.clear()); clients.length = 0; vi.unstubAllGlobals(); });
function mount(view: React.ReactNode = <AppContent />) {
  const client = createQueryClient(); clients.push(client);
  const rendered = render(<QueryClientProvider client={client}><ThemeProvider><ToastProvider><AccountAccessProvider>{view}</AccountAccessProvider></ToastProvider></ThemeProvider></QueryClientProvider>);
  const tools = screen.queryByRole('button', { name: 'Abrir ferramentas do estudo' });
  if (tools) fireEvent.click(tools);
  return rendered;
}

it('does not create a private study merely by navigating to the study screen', async () => {
  mount(); fireEvent.click(screen.getByRole('button', { name: 'Estudar' }));
  await screen.findByRole('button', { name: /Criar estudo/i });
  await new Promise(resolve => setTimeout(resolve, 25));
  expect(calls().filter(call => call.options?.method === 'POST')).toHaveLength(0);
});
it('reopens the saved id/version without POST and keeps it active across navigation', async () => {
  mount(); fireEvent.click(screen.getByRole('button', { name: 'Meus estudos' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir' }));
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent(`${studyId}:3`));
  expect(calls().some(call => call.path === `/api/studies/${studyId}`)).toBe(true);
  expect(calls().filter(call => call.options?.method === 'POST')).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Bíblia' }));
  fireEvent.click(screen.getByRole('button', { name: 'Estudar' }));
  expect(await screen.findByText('Versão 3')).toBeInTheDocument();
  expect(calls().filter(call => call.options?.method === 'POST')).toHaveLength(0);
});
it('creates a new version with the saved version as CAS precondition and updates the assistant', async () => {
  mount(); fireEvent.click(screen.getByRole('button', { name: 'Meus estudos' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Criar nova versão' }));
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent(`${studyId}:4`));
  await screen.findByText('Versão 4 criada para GEN 1:1');
  const request = calls().find(call => call.path.endsWith('/versions'));
  expect(request?.options?.method).toBe('POST'); expect(JSON.parse(String(request?.options?.body))).toEqual({ expectedVersion: 3, guided: true });
});
it('requests the saved version explicitly even when the server has a newer version', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (url, options) => {
    const parsed = new URL(String(url));
    if (parsed.pathname === `/api/studies/${studyId}`) return Response.json(studyFixture({ version: parsed.searchParams.get('version') === '3' ? 3 : 4 }));
    return original(url, options);
  });
  mount(); fireEvent.click(screen.getByRole('button', { name: 'Meus estudos' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir' }));
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent(`${studyId}:3`));
  expect(await screen.findByText('Versão 3')).toBeInTheDocument();
  expect(vi.mocked(fetch).mock.calls.some(([url]) => new URL(String(url)).searchParams.get('version') === '3')).toBe(true);
});
it('writes a note against the selected version instead of silently using version one', async () => {
  mount(<HistoryView />); fireEvent.click(screen.getByRole('button', { name: 'Anotações' }));
  await screen.findByRole('option', { name: 'GEN 1:1 (v3)' });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: studyId } });
  fireEvent.change(await screen.findByPlaceholderText(/Escreve uma nova anotação/), { target: { value: 'Nota técnica de teste.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar Nota' }));
  await waitFor(() => expect(calls().some(call => call.path.endsWith('/notes') && call.options?.method === 'POST')).toBe(true));
  const request = calls().find(call => call.path.endsWith('/notes') && call.options?.method === 'POST');
  expect(JSON.parse(String(request?.options?.body))).toEqual({ studyVersion: 3, content: 'Nota técnica de teste.' });
});
it('does not treat a favorite of an older version as a favorite of the latest one', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (url, options) => new URL(String(url)).pathname === '/api/workspace/favorites'
    ? Response.json({ items: [{ id: '30000000-0000-4000-8000-000000000001', studyId, studyVersion: 1, createdAt, reference }], nextCursor: null }) : original(url, options));
  mount(<HistoryView />);
  expect(await screen.findByRole('button', { name: 'Marcar favorito' })).toBeInTheDocument();
});
it('does not treat a favorite of another study at the same version as this study', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (url, options) => new URL(String(url)).pathname === '/api/workspace/favorites'
    ? Response.json({ items: [{ id: '30000000-0000-4000-8000-000000000001', studyId: secondStudyId, studyVersion: 3, createdAt, reference }], nextCursor: null }) : original(url, options));
  mount(<HistoryView />);
  expect(await screen.findByRole('button', { name: 'Marcar favorito' })).toBeInTheDocument();
});

it('clears active study when a new passage is started from the reader and updates input', async () => {
  mount(); fireEvent.click(screen.getByRole('button', { name: 'Meus estudos' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir' }));
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent(`${studyId}:3`));
  fireEvent.click(screen.getByRole('button', { name: 'Bíblia' }));
  fireEvent.click(screen.getByText('Start selected passage'));
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent('none'));
  expect(await screen.findByDisplayValue('GEN 1:1')).toBeInTheDocument();
});

it('clears the assistant when the active study is deleted from the workspace', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (url, options) => options?.method === 'DELETE' ? new Response(null, { status: 204 }) : original(url, options));
  mount(); fireEvent.click(screen.getByRole('button', { name: 'Meus estudos' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir' }));
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent(`${studyId}:3`));
  fireEvent.click(screen.getByRole('button', { name: 'Meus estudos' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Eliminar estudo' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Eliminar definitivamente' }));
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent('none'));
});

it('does not connect a failed saved selection and restores it after an explicit read retry', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (url, options) => new URL(String(url)).pathname === `/api/studies/${studyId}`
    ? Response.json({ error: { code: 'STUDY_NOT_FOUND', message: 'Estudo indisponível.' } }, { status: 404 }) : original(url, options));
  mount(); fireEvent.click(screen.getByRole('button', { name: 'Meus estudos' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir' }));
  await screen.findByRole('button', { name: /Criar estudo/i });
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent('none'));
  vi.mocked(fetch).mockImplementation(original);
  fireEvent.click(screen.getByRole('button', { name: 'Tentar carregar estudo' }));
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent(`${studyId}:3`));
  expect(calls().filter(call => call.options?.method === 'POST')).toHaveLength(0);
});

it('disconnects the old assistant while another study is being created', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  let complete: (response: Response) => void = () => {};
  vi.mocked(fetch).mockImplementation(async (url, options) => new URL(String(url)).pathname === '/api/studies' && options?.method === 'POST'
    ? new Promise<Response>(resolve => { complete = resolve; }) : original(url, options));
  mount(); fireEvent.click(screen.getByRole('button', { name: 'Meus estudos' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir' }));
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent(`${studyId}:3`));
  fireEvent.click(screen.getByRole('button', { name: /Criar estudo/i }));
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent('none'));
  await act(async () => { complete(Response.json(studyFixture({ id: secondStudyId, version: 1 }))); });
  await waitFor(() => expect(screen.getByTestId('active-context')).toHaveTextContent(`${secondStudyId}:1`));
  await screen.findByText('Estudo criado para GEN 1:1');
});
