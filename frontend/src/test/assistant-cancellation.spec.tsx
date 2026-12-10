import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ContextPanel } from '../features/assistant/context-panel';
import { ToastProvider } from '../shared/ui/toast';
import * as httpClient from '../shared/api/http-client';
import * as sessionHook from '../shared/hooks/use-session';

vi.mock('../shared/api/http-client', async () => {
  const actual = await vi.importActual<typeof httpClient>('../shared/api/http-client');
  return {
    ...actual,
    request: vi.fn(),
  };
});

describe('S10-T003: Assistente de IA — Cancelamento e Sinal de Abort', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    vi.clearAllMocks();
    vi.spyOn(sessionHook, 'useSession').mockReturnValue({
      isAuthenticated: true,
      token: 'fake-jwt-token',
      ownerId: 'operator-1',
      status: 'authenticated',
      setSession: vi.fn(),
      clearSession: vi.fn(),
      version: 1,
    });
  });

  it('encaminha o AbortSignal para a requisição de inferência e trata o cancelamento limpo pelo operador', async () => {
    let capturedSignal: AbortSignal | undefined;

    vi.mocked(httpClient.request).mockImplementation((url, options) => {
      if (!url.endsWith('/ai-analyses')) return Promise.resolve({ items: [], nextCursor: null });
      capturedSignal = options?.signal ?? undefined;
      return new Promise((_resolve, reject) => {
        if (capturedSignal) {
          capturedSignal.addEventListener('abort', () => {
            const err = new Error('The operation was aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }
      });
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <ContextPanel activeStudyId="study-123" activeStudyVersion={1} />
        </ToastProvider>
      </QueryClientProvider>
    );

    expect(screen.queryByRole('button', { name: 'Anexar estudo aberto' })).not.toBeInTheDocument();

    const input = screen.getByPlaceholderText(/O que Josefo relata/i);
    fireEvent.change(input, { target: { value: 'Qual a evidência histórica para este relato?' } });

    const submitBtn = screen.getByRole('button', { name: 'Enviar pergunta' });
    fireEvent.click(submitBtn);

    // Deve estar em progresso e exibir o botão de interrupção (Stop)
    await waitFor(() => {
      expect(vi.mocked(httpClient.request).mock.calls.filter(([url]) => url.endsWith('/ai-analyses'))).toHaveLength(1);
    });

    // O sinal deve ter sido capturado e estar ativo (não abortado ainda)
    expect(capturedSignal).toBeDefined();
    expect(capturedSignal?.aborted).toBe(false);

    // Clicar no botão de parada
    const stopButton = screen.getByRole('button', { name: 'Cancelar pesquisa' });
    fireEvent.click(stopButton);

    expect(capturedSignal?.aborted).toBe(true);

    // Deve voltar ao estado pronto sem exibir erro de servidor
    await waitFor(() => {
      expect(screen.queryByText('A procurar uma resposta nos textos de Josefo…')).not.toBeInTheDocument();
      expect(screen.queryByText(/Não foi possível concluir a pesquisa/i)).not.toBeInTheDocument();
    });
  });
});
