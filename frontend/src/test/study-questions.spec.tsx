import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ContextPanel } from '../features/assistant/context-panel';
import { ToastProvider } from '../shared/ui/toast';

const auth = vi.hoisted(() => ({ enabled: true }));
vi.mock('../shared/hooks/use-session', () => ({ useSession: () => ({ isAuthenticated: auth.enabled, token: auth.enabled ? 'technical-token' : null, ownerId: 'technical-owner' }) }));
const clients: QueryClient[] = [];
afterEach(() => { cleanup(); clients.forEach(client => client.clear()); clients.length = 0; auth.enabled = true; vi.unstubAllGlobals(); });
function mount(id: string | null = '00000000-0000-4000-8000-000000000001', onOpenHistory?: () => void) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }); clients.push(client);
  return render(<QueryClientProvider client={client}><ToastProvider><ContextPanel activeStudyId={id ?? undefined} activeStudyVersion={3} activeStudyScope="book" activeReference="NUM" onOpenHistory={onOpenHistory} /></ToastProvider></QueryClientProvider>);
}

it('allows a question on an opened whole-book study and displays the actual cited verse', async () => {
  const send = vi.fn(async () => Response.json({ question: 'O que significa?', text: 'Technical reply.', basis: 'scripture', references: [{ chapter: 36, verse: 13, text: 'Texto canónico controlado da fixture de transporte.' }], modelId: 'technical-double', promptVersion: 'study-question-v1' }));
  vi.stubGlobal('fetch', send); mount();
  fireEvent.change(screen.getByLabelText('Pergunta sobre o estudo'), { target: { value: 'O que significa?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Perguntar ao estudo' }));
  await screen.findByText('Technical reply.');
  expect(send).toHaveBeenCalledTimes(1);
  const [url, options] = send.mock.calls[0] as unknown as [string, RequestInit];
  expect(new URL(url).pathname).toMatch(/\/studies\/.+\/questions$/);
  expect(JSON.parse(options.body as string)).toEqual({ studyVersion: 3, question: 'O que significa?' });
  expect(screen.getByText('Texto canónico controlado da fixture de transporte.')).toBeInTheDocument();
});

it('shows a quota error and preserves the question without automatically retrying', async () => {
  const send = vi.fn(async () => Response.json({ error: { code: 'STUDY_FREE_QUOTA', message: 'Limite temporário do serviço gratuito.' } }, { status: 429 }));
  vi.stubGlobal('fetch', send); mount();
  fireEvent.change(screen.getByLabelText('Pergunta sobre o estudo'), { target: { value: 'Qual é o contexto?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Perguntar ao estudo' }));
  await screen.findByText('Limite temporário do serviço gratuito.');
  expect(screen.getByLabelText('Pergunta sobre o estudo')).toHaveValue('Qual é o contexto?');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Perguntar ao estudo' })).toBeEnabled());
  expect(send).toHaveBeenCalledTimes(1);
});

it('keeps a visible writable field when no study is open and explains the required context', () => {
  const send = vi.fn(); vi.stubGlobal('fetch', send); mount(null);
  expect(screen.getByLabelText('Pergunta sobre o estudo')).toBeVisible();
  fireEvent.change(screen.getByLabelText('Pergunta sobre o estudo'), { target: { value: 'Quem escreveu?' } });
  expect(screen.getByText(/Abre um estudo guardado ou gera um estudo/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Perguntar ao estudo' })).toBeDisabled();
  fireEvent.submit(screen.getByLabelText('Pergunta sobre o estudo').closest('form')!);
  expect(send).not.toHaveBeenCalled();
});

it('enforces the UTF-8 byte limit before making a request', () => {
  const send = vi.fn(); vi.stubGlobal('fetch', send); mount();
  fireEvent.change(screen.getByLabelText('Pergunta sobre o estudo'), { target: { value: 'á'.repeat(251) } });
  expect(screen.getByRole('button', { name: 'Perguntar ao estudo' })).toBeDisabled();
  expect(screen.getByRole('alert')).toHaveTextContent('Encurta a pergunta');
  expect(send).not.toHaveBeenCalled();
});

it('cancels the request and ignores a late answer while preserving the draft', async () => {
  let complete: (response: Response) => void = () => {};
  let signal: AbortSignal | undefined;
  const send = vi.fn((_url: string, options?: RequestInit) => { signal = options?.signal ?? undefined; return new Promise<Response>(resolve => { complete = resolve; }); });
  vi.stubGlobal('fetch', send); mount();
  fireEvent.change(screen.getByLabelText('Pergunta sobre o estudo'), { target: { value: 'O que significa?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Perguntar ao estudo' }));
  await waitFor(() => expect(signal).toBeDefined());
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar pergunta' }));
  expect(signal?.aborted).toBe(true);
  await act(async () => { complete(Response.json({ question: 'O que significa?', text: 'Late answer', references: [], basis: 'insufficient-context' })); });
  expect(screen.queryByText('Late answer')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Pergunta sobre o estudo')).toHaveValue('O que significa?');
});

it('preserves answers and the next draft when the sidebar remounts during a responsive layout change', async () => {
  const send = vi.fn(async () => Response.json({ question: 'Pergunta anterior', text: 'Reply preserved across layouts', basis: 'insufficient-context', references: [], modelId: 'technical-double', promptVersion: 'technical-v1' }));
  vi.stubGlobal('fetch', send);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }); clients.push(client);
  const view = () => <QueryClientProvider client={client}><ToastProvider><ContextPanel activeStudyId="00000000-0000-4000-8000-000000000001" activeStudyVersion={3} activeStudyScope="book" activeReference="NUM" /></ToastProvider></QueryClientProvider>;
  const rendered = render(view());
  fireEvent.change(screen.getByLabelText('Pergunta sobre o estudo'), { target: { value: 'Pergunta anterior' } });
  fireEvent.click(screen.getByRole('button', { name: 'Perguntar ao estudo' }));
  await screen.findByText('Reply preserved across layouts');
  fireEvent.change(screen.getByLabelText('Pergunta sobre o estudo'), { target: { value: 'Próxima pergunta' } });
  rendered.unmount(); render(view());
  expect(screen.getByText('Reply preserved across layouts')).toBeInTheDocument();
  expect(screen.getByLabelText('Pergunta sobre o estudo')).toHaveValue('Próxima pergunta');
  expect(send).toHaveBeenCalledTimes(1);
});

it('explains authentication and offers opening studies without sending an anonymous question', () => {
  auth.enabled = false; const send = vi.fn(), open = vi.fn(); vi.stubGlobal('fetch', send); mount(null, open);
  expect(screen.getByText('Entra na tua conta para enviar perguntas.')).toBeInTheDocument();
  expect(screen.getByLabelText('Pergunta sobre o estudo')).toBeEnabled();
  fireEvent.change(screen.getByLabelText('Pergunta sobre o estudo'), { target: { value: 'Quem escreveu?' } });
  fireEvent.submit(screen.getByLabelText('Pergunta sobre o estudo').closest('form')!);
  fireEvent.click(screen.getByRole('button', { name: 'Abrir os meus estudos' }));
  expect(open).toHaveBeenCalledTimes(1); expect(send).not.toHaveBeenCalled();
});

it('shows reviewed authorship sources without presenting an invented biblical quotation', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ question: 'Quem escreveu?', text: 'Moisés é tradicionalmente reconhecido como autor de Números.', basis: 'authorship', references: [], modelId: 'technical-double', promptVersion: 'technical-v1',
    authorship: { bookCode: 'NUM', summary: 'Moisés é tradicionalmente reconhecido como autor de Números.', classification: 'traditional', catalogVersion: 'biblical-authorship-v1', sources: [{ title: 'Crossway — ESV Global Study Bible', url: 'https://www.esv.org/resources/esv-global-study-bible/introduction-to-numbers/' }] },
  })));
  mount(); fireEvent.change(screen.getByLabelText('Pergunta sobre o estudo'), { target: { value: 'Quem escreveu?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Perguntar ao estudo' }));
  await screen.findByText('Moisés é tradicionalmente reconhecido como autor de Números.');
  expect(screen.getByRole('link', { name: 'Crossway — ESV Global Study Bible' })).toHaveAttribute('href', 'https://www.esv.org/resources/esv-global-study-bible/introduction-to-numbers/');
  expect(document.querySelector('blockquote')).not.toBeInTheDocument();
});
