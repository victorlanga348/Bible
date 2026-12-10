import { useMutation } from '@tanstack/react-query';
import { useSession } from '../../shared/hooks/use-session';
import { request } from '../../shared/api/http-client';
import type { BibleChatAnswerDto } from '../../shared/api/contracts';

export function useBibleChat() {
  const { token } = useSession();
  return useMutation({ retry: false,
    mutationFn: ({ question, history, study, signal }: { question: string; history: { question: string; text: string }[]; study?: { id: string; version: number }; signal: AbortSignal }) =>
      request<BibleChatAnswerDto>('/assistant/questions', { method: 'POST', token, body: { question, history, ...(study ? { study } : {}) }, signal, timeoutMs: 300000 }),
  });
}
