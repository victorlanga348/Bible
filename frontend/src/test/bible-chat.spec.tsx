import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ContextPanel } from '../features/assistant/context-panel';
import { BibleChat } from '../features/assistant/bible-chat';
import { ToastProvider } from '../shared/ui/toast';

vi.mock('../shared/hooks/use-session', () => ({ useSession: () => ({ isAuthenticated: true, token: 'technical-token', ownerId: 'technical-owner' }) }));
const clients: QueryClient[] = [];
afterEach(() => { cleanup(); clients.forEach(client => client.clear()); clients.length = 0; vi.unstubAllGlobals(); });
function mount(panel = false, onOpenAssistant?: () => void) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }); clients.push(client);
  return render(<QueryClientProvider client={client}><ToastProvider>{panel ? <ContextPanel activeStudyVersion={1} activeStudyScope="book" activeReference="GEN" onOpenAssistant={onOpenAssistant} /> : <BibleChat studyVersion={1} reference="GEN" />}</ToastProvider></QueryClientProvider>);
}
it('sends general Bible questions without opening or attaching a study', async () => {
  const send = vi.fn(async () => Response.json({ question: 'Como estudar a Bíblia?', text: 'Technical general answer.', references: [], warnings: [], modelId: 'technical-double', promptVersion: 'technical-v1' }));
  vi.stubGlobal('fetch', send); mount();
  fireEvent.change(screen.getByLabelText('Pergunta bíblica'), { target: { value: 'Como estudar a Bíblia?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pergunta bíblica' }));
  await screen.findByText('Technical general answer.');
  expect(send).toHaveBeenCalledTimes(1);
  const [url, options] = send.mock.calls[0] as unknown as [string, RequestInit];
  expect(new URL(url).pathname).toMatch(/\/assistant\/questions$/);
  expect(JSON.parse(options.body as string)).toEqual({ question: 'Como estudar a Bíblia?', history: [] });
});

it('keeps the online conversation out of the contextual study panel', () => {
  const open = vi.fn(); vi.stubGlobal('fetch', vi.fn()); mount(true, open);
  expect(screen.queryByLabelText('Pergunta bíblica')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Abrir conversa bíblica' }));
  expect(open).toHaveBeenCalledTimes(1);
});
it('explains an oversized question without exposing an implementation counter', () => {
  mount();
  expect(screen.queryByText(/2000 bytes/)).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Pergunta bíblica'), { target: { value: 'á'.repeat(1001) } });
  expect(screen.getByRole('alert')).toHaveTextContent('A pergunta é demasiado longa. Encurta o texto para enviar.');
  expect(screen.getByLabelText('Pergunta bíblica')).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('button', { name: 'Enviar pergunta bíblica' })).toBeDisabled();
});
