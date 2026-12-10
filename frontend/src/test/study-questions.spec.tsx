import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BibleChat } from '../features/assistant/bible-chat';

const auth = vi.hoisted(() => ({ enabled: true, version: 1 }));
vi.mock('../shared/hooks/use-session', () => ({ useSession: () => ({ isAuthenticated: auth.enabled, token: auth.enabled ? 'technical-token' : null, ownerId: auth.enabled ? 'technical-owner' : null, version: auth.version }) }));
const clients: QueryClient[] = [];
const studyId = '00000000-0000-4000-8000-000000000001';
const reply = { question: 'O que significa?', text: 'Technical reply.', references: [{ bookCode: 'NUM', chapter: 36, verse: 13, text: 'Transport fixture; not asserted as biblical content.' }], warnings: [], modelId: 'technical-double', promptVersion: 'bible-chat-v1' };
afterEach(() => { cleanup(); clients.forEach(client => client.clear()); clients.length = 0; auth.enabled = true; auth.version = 1; vi.unstubAllGlobals(); });
function view(client: QueryClient) { return <QueryClientProvider client={client}><BibleChat studyId={studyId} studyVersion={3} reference="NUM" /></QueryClientProvider>; }
function mount() { const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }); clients.push(client); return { client, ...render(view(client)) }; }
const type = (value = 'O que significa?') => fireEvent.change(screen.getByLabelText('Pergunta bíblica'), { target: { value } });
const send = () => fireEvent.click(screen.getByRole('button', { name: 'Enviar pergunta bíblica' }));

it('shows six recent turns, folds older replies and reveals earlier messages without losing context', async () => {
  const fetch = vi.fn(async (_url: string, _options?: RequestInit) => Response.json({ ...reply, question: 'Nova pergunta', text: 'Nova resposta técnica.' }));
  vi.stubGlobal('fetch', fetch);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); clients.push(client);
  const answers = Array.from({ length: 8 }, (_, i) => ({ ...reply, question: `Pergunta técnica ${i + 1}`, text: `Resposta técnica ${i + 1}` }));
  client.setQueryData(['assistant', 'bible-chat', 'technical-owner', 1], { question: '', answers });
  render(view(client));
  const messages = screen.getByRole('region', { name: 'Mensagens da conversa' });
  expect(messages.querySelectorAll('details')).toHaveLength(6);
  expect(screen.queryByText('Pergunta técnica 1')).not.toBeInTheDocument();
  expect(screen.getByText('Resposta técnica 7')).not.toBeVisible();
  expect(screen.getByText('Resposta técnica 8')).toBeVisible();
  fireEvent.click(screen.getByText('Pergunta técnica 7'));
  expect(screen.getByText('Resposta técnica 7')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Mostrar mensagens anteriores (2)' }));
  expect(screen.getByText('Pergunta técnica 1')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Mostrar só as recentes' }));
  expect(screen.queryByText('Pergunta técnica 1')).not.toBeInTheDocument();
  type('Nova pergunta'); send(); await screen.findByText('Nova resposta técnica.');
  expect(JSON.parse(fetch.mock.calls[0]![1]!.body as string).history).toEqual(answers.slice(-4).map(({ question, text }) => ({ question, text })));
  expect(screen.getByText('Resposta técnica 8')).not.toBeVisible();
  expect(client.getQueryData<{ answers: unknown[] }>(['assistant', 'bible-chat', 'technical-owner', 1])?.answers).toHaveLength(9);
});

it('attaches the open study explicitly, preserves the reply book and sends exact study/version', async () => {
  const fetch = vi.fn(async (_url: string, _options?: RequestInit) => Response.json(reply)); vi.stubGlobal('fetch', fetch); mount();
  fireEvent.click(screen.getByRole('button', { name: 'Anexar estudo aberto' })); type(); send(); await screen.findByText(reply.text);
  expect(screen.getByText('NUM 36:13')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Bíblia Livre' })).toHaveAttribute('href', 'https://ebible.org/porbr2018/');
  expect(screen.getByRole('link', { name: 'CC BY 4.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/');
  expect(JSON.parse(fetch.mock.calls[0]![1]!.body as string)).toEqual({ question: 'O que significa?', history: [], study: { id: studyId, version: 3 } });
});
it('preserves the draft and attachment on quota failure without automatic retry', async () => {
  const fetch = vi.fn(async () => Response.json({ error: { code: 'STUDY_FREE_QUOTA', message: 'Limite temporário do serviço gratuito.' } }, { status: 429 })); vi.stubGlobal('fetch', fetch); mount();
  fireEvent.click(screen.getByRole('button', { name: 'Anexar estudo aberto' })); type(); send(); await screen.findByText('Limite temporário do serviço gratuito.');
  expect(screen.getByLabelText('Pergunta bíblica')).toHaveValue('O que significa?'); expect(screen.getByRole('button', { name: 'Remover estudo anexado' })).toBeVisible();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar pergunta bíblica' })).toBeEnabled()); expect(fetch).toHaveBeenCalledTimes(1);
});
it('enforces the longer UTF-8 limit and allows paragraphs and valid emoji', () => {
  const fetch = vi.fn(); vi.stubGlobal('fetch', fetch); mount(); type('á'.repeat(1001));
  expect(screen.getByRole('button', { name: 'Enviar pergunta bíblica' })).toBeDisabled(); expect(screen.getByRole('alert')).toHaveTextContent('Encurta o texto');
  type('á'.repeat(300) + '\nOutra questão 📖'); expect(screen.getByRole('button', { name: 'Enviar pergunta bíblica' })).toBeEnabled(); expect(fetch).not.toHaveBeenCalled();
});
it('cancels and ignores late answers after removing an attachment, preserving the draft', async () => {
  let complete: (response: Response) => void = () => {}; let signal: AbortSignal | undefined;
  vi.stubGlobal('fetch', vi.fn((_url: string, options?: RequestInit) => { signal = options?.signal ?? undefined; return new Promise<Response>(resolve => { complete = resolve; }); })); mount();
  fireEvent.click(screen.getByRole('button', { name: 'Anexar estudo aberto' })); type(); send(); await waitFor(() => expect(signal).toBeDefined());
  fireEvent.click(screen.getByRole('button', { name: 'Remover estudo anexado' })); expect(signal?.aborted).toBe(true); await act(async () => { complete(Response.json(reply)); });
  expect(screen.queryByText(reply.text)).not.toBeInTheDocument(); expect(screen.getByLabelText('Pergunta bíblica')).toHaveValue('O que significa?');
});
it('preserves replies and draft across layouts and supplies previous turns for follow-ups', async () => {
  const fetch = vi.fn(async (_url: string, _options?: RequestInit) => Response.json(reply)); vi.stubGlobal('fetch', fetch); const rendered = mount(); type(); send(); await screen.findByText(reply.text); type('E como aplicar?');
  rendered.unmount(); render(view(rendered.client)); expect(screen.getByText(reply.text)).toBeVisible(); expect(screen.getByLabelText('Pergunta bíblica')).toHaveValue('E como aplicar?');
  send(); await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2)); expect(JSON.parse(fetch.mock.calls[1]![1]!.body as string).history).toEqual([{ question: reply.question, text: reply.text }]);
});
it('requires authentication without submitting anonymously or offering redundant navigation', () => {
  auth.enabled = false; const fetch = vi.fn(); vi.stubGlobal('fetch', fetch); mount(); type();
  expect(screen.getByText('Entra para enviar perguntas.')).toBeVisible(); expect(screen.getByRole('button', { name: 'Enviar pergunta bíblica' })).toBeDisabled();
  fireEvent.submit(screen.getByLabelText('Pergunta bíblica').closest('form')!);
  expect(screen.queryByRole('button', { name: 'Abrir os meus estudos' })).not.toBeInTheDocument(); expect(fetch).not.toHaveBeenCalled();
});
it('selects a saved study and removes it before sending a general question', async () => {
  const fetch = vi.fn(async (_url: string, options?: RequestInit) => options?.method === 'POST' ? Response.json(reply) : Response.json({ items: [{ id: studyId, version: 4, reference: { normalized: 'JUD' } }], nextCursor: null })); vi.stubGlobal('fetch', fetch); mount();
  fireEvent.click(screen.getByRole('button', { name: 'Anexar estudo' })); fireEvent.change(await screen.findByLabelText('Estudo para anexar'), { target: { value: studyId } });
  expect(screen.getByText('JUD · versão 4')).toBeVisible(); fireEvent.click(screen.getByRole('button', { name: 'Remover estudo anexado' })); type(); send(); await screen.findByText(reply.text);
  expect(JSON.parse(fetch.mock.calls.at(-1)![1]!.body as string)).not.toHaveProperty('study');
});
it('starts a new conversation and clears visible private content when the session changes', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(reply))); const rendered = mount(); type(); send(); await screen.findByText(reply.text);
  fireEvent.click(screen.getByRole('button', { name: 'Nova conversa' })); await waitFor(() => expect(screen.queryByText(reply.text)).not.toBeInTheDocument()); type(); send(); await screen.findByText(reply.text);
  auth.version++; rendered.rerender(view(rendered.client)); expect(screen.queryByText(reply.text)).not.toBeInTheDocument(); expect(screen.getByLabelText('Pergunta bíblica')).toHaveValue('');
});
it('recovers the study picker after a server error, pages through saved studies and closes selection', async () => {
  const fetch = vi.fn(async (url: string) => url.includes('cursor=next') ? Response.json({ items: [], nextCursor: null }) : Response.json({ items: [{ id: studyId, version: 1, reference: { normalized: 'GEN 1:1' } }], nextCursor: 'next' }));
  fetch.mockResolvedValueOnce(Response.json({ error: { code: 'UNAVAILABLE', message: 'Technical failure.' } }, { status: 503 })); vi.stubGlobal('fetch', fetch); mount();
  fireEvent.click(screen.getByRole('button', { name: 'Anexar estudo' })); fireEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Mais estudos' })); await screen.findByRole('option', { name: 'Ainda não tens estudos guardados' });
  fireEvent.click(screen.getByRole('button', { name: 'Primeiros estudos' })); await screen.findByRole('option', { name: 'GEN 1:1 · versão 1' });
  fireEvent.click(screen.getByRole('button', { name: 'Fechar seleção' })); expect(screen.queryByLabelText('Estudo para anexar')).not.toBeInTheDocument();
});
it('renders the used attachment and reference warning without falsely showing unverified quotations', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ ...reply, study: { id: studyId, version: 3, reference: 'NUM' }, warnings: ['Referência não confirmada.'], references: [] }))); mount();
  fireEvent.click(screen.getByRole('button', { name: 'Anexar estudo aberto' })); type(); send(); await screen.findByText('Referência não confirmada.');
  expect(screen.getByText('Estudo usado: NUM · versão 3')).toBeVisible(); expect(document.querySelector('blockquote')).not.toBeInTheDocument();
});
it('prevents duplicate requests and cancels with the explicit button while preserving the draft', async () => {
  const fetch = vi.fn(() => new Promise<Response>(() => {})); vi.stubGlobal('fetch', fetch); mount();
  fireEvent.submit(screen.getByLabelText('Pergunta bíblica').closest('form')!); expect(fetch).not.toHaveBeenCalled(); type(); send();
  fireEvent.submit(screen.getByLabelText('Pergunta bíblica').closest('form')!); await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar pergunta' })); expect(screen.getByRole('alert')).toHaveTextContent('Pedido cancelado'); expect(screen.getByLabelText('Pergunta bíblica')).toHaveValue('O que significa?');
});
