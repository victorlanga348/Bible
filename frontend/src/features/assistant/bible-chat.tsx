import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Paperclip, X } from 'lucide-react';
import { Button } from '../../shared/ui/button';
import { useSession } from '../../shared/hooks/use-session';
import { useWorkspaceStudies } from '../../shared/api/hooks';
import { useBibleChat } from './bible-chat-api';
import { AccountAccessButton } from '../../shared/ui/shell';
import type { BibleChatAnswerDto, BibleChatStudyDto } from '../../shared/api/contracts';

interface ChatSession { question: string; answers: BibleChatAnswerDto[]; study?: BibleChatStudyDto }
interface Props { studyId?: string; studyVersion: number; reference: string }
const empty: ChatSession = { question: '', answers: [] };
const messagePageSize = 6;

function StudyPicker({ onSelect, onClose }: { onSelect: (study: BibleChatStudyDto) => void; onClose: () => void }) {
  const [cursor, setCursor] = useState<string | null>(null);
  const studies = useWorkspaceStudies(cursor);
  return <div className="space-y-[0.5rem] border border-[var(--border)] rounded-[var(--radius-sm)] p-[0.75rem]">
    <label htmlFor="chat-study" className="block font-medium">Estudo para anexar</label>
    {studies.isPending && <p role="status">A carregar os teus estudos…</p>}
    {studies.error && <p role="alert">Não foi possível carregar os estudos. <button type="button" className="underline" onClick={() => void studies.refetch()}>Tentar novamente</button></p>}
    {studies.data && <>
      <select id="chat-study" value="" onChange={event => {
        const study = studies.data.items.find(item => item.id === event.target.value);
        if (study) onSelect({ id: study.id, version: study.version, reference: study.reference.normalized });
      }} className="w-full min-h-[2.75rem] rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-[0.5rem]">
        <option value="">{studies.data.items.length ? 'Escolhe um estudo' : 'Ainda não tens estudos guardados'}</option>
        {studies.data.items.map(study => <option key={study.id} value={study.id}>{study.reference.normalized} · versão {study.version}</option>)}
      </select>
      {studies.data.nextCursor && <Button type="button" size="sm" variant="outline" onClick={() => setCursor(studies.data.nextCursor)}>Mais estudos</Button>}
      {cursor && <Button type="button" size="sm" variant="outline" onClick={() => setCursor(null)}>Primeiros estudos</Button>}
    </>}
    <Button type="button" size="sm" variant="ghost" onClick={onClose}>Fechar seleção</Button>
  </div>;
}

export function BibleChat(props: Props) {
  const { ownerId, version } = useSession();
  return <BibleChatSession key={`${ownerId}:${version}`} {...props} />;
}
function BibleChatSession({ studyId, studyVersion, reference }: Props) {
  const { isAuthenticated, ownerId, version } = useSession();
  const cache = useQueryClient();
  const key = ['assistant', 'bible-chat', ownerId, version] as const;
  const { data: session = empty } = useQuery<ChatSession>({ queryKey: key, queryFn: async () => empty, initialData: empty, enabled: false, gcTime: Infinity });
  const [question, setDraft] = useState(() => cache.getQueryData<ChatSession>(key)?.question ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [visibleCount, setVisibleCount] = useState(messagePageSize);
  const pending = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement | null>(null);
  const messages = useRef<HTMLDivElement | null>(null);
  const mutation = useBibleChat();
  const bytes = new TextEncoder().encode(question.trim()).byteLength;
  const { answers, study } = session;
  const hiddenCount = Math.max(0, answers.length - visibleCount);
  useEffect(() => {
    if (messages.current) messages.current.scrollTop = messages.current.scrollHeight;
  }, [answers.length]);
  useEffect(() => () => { pending.current?.abort(); pending.current = null; }, []);
  const setQuestion = (value: string) => {
    setDraft(value);
    cache.setQueryData<ChatSession>(key, previous => ({ ...(previous ?? empty), question: value }));
  };
  function cancel() {
    pending.current?.abort(); pending.current = null; setBusy(false);
  }
  function attach(study?: BibleChatStudyDto) {
    cancel(); setError(''); setPicking(false);
    cache.setQueryData<ChatSession>(key, previous => ({ question: previous?.question ?? question, answers: previous?.answers ?? [], ...(study ? { study } : {}) }));
    input.current?.focus();
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!isAuthenticated || !bytes || bytes > 2000 || pending.current) return;
    const controller = new AbortController(); pending.current = controller; setBusy(true); setError('');
    try {
      const answer = await mutation.mutateAsync({ question: question.trim(), history: answers.slice(-4).map(({ question, text }) => ({ question, text })),
        ...(study ? { study: { id: study.id, version: study.version } } : {}), signal: controller.signal });
      if (controller.signal.aborted || pending.current !== controller) return;
      cache.setQueryData<ChatSession>(key, previous => ({ ...(previous ?? empty), question: '', answers: [...(previous?.answers ?? []), answer] }));
      setDraft('');
    } catch (failure) {
      if (controller.signal.aborted || pending.current !== controller) return;
      setError(failure instanceof Error ? failure.message : 'Não foi possível responder. Tenta novamente mais tarde.');
    } finally { if (pending.current === controller) { pending.current = null; setBusy(false); } }
  }
  return <section aria-label="Conversa bíblica" className="flex flex-1 min-h-0 flex-col gap-[0.75rem] font-ui text-[1rem] leading-relaxed">
    <div className="shrink-0 space-y-[0.5rem]">
    <p id="bible-chat-context" className="text-[var(--foreground-muted)]">Faz uma pergunta sobre a Bíblia ou anexa um estudo.</p>
    {!isAuthenticated && <div className="flex flex-wrap items-center gap-[0.5rem]"><p>Entra para enviar perguntas.</p><AccountAccessButton /></div>}
    </div>
    <div ref={messages} role="region" tabIndex={0} aria-label="Mensagens da conversa" className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-[1rem] border-y border-[var(--border)] py-[1rem] pr-[0.5rem] [overflow-wrap:anywhere]">
      {answers.length === 0 && <p className="text-[var(--foreground-muted)]">As respostas aparecem aqui.</p>}
      {hiddenCount > 0 && <Button type="button" variant="outline" onClick={() => setVisibleCount(count => count + messagePageSize)}>Mostrar mensagens anteriores ({hiddenCount})</Button>}
      {visibleCount > messagePageSize && answers.length > messagePageSize && <Button type="button" variant="ghost" onClick={() => setVisibleCount(messagePageSize)}>Mostrar só as recentes</Button>}
      {answers.slice(hiddenCount).map((answer, offset) => {
        const index = hiddenCount + offset;
        return <details key={index} open={index === answers.length - 1} className="border-b border-[var(--border)] pb-[1rem]">
        <summary className="cursor-pointer font-semibold whitespace-pre-wrap py-[0.5rem]">{answer.question}</summary>
        <div className="space-y-[0.75rem] pt-[0.5rem]">
        {answer.study && <p className="text-[0.75rem] text-[var(--foreground-muted)]">Estudo usado: {answer.study.reference} · versão {answer.study.version}</p>}
        <p className="whitespace-pre-wrap">{answer.text}</p>
        {answer.references.map(verse => <blockquote key={`${verse.bookCode}:${verse.chapter}:${verse.verse}`} className="border-l border-[var(--accent)] pl-[0.75rem] font-scripture">
          <p className="font-ui text-[0.75rem] font-semibold">{verse.bookCode} {verse.chapter}:{verse.verse}</p><p>{verse.text}</p>
        </blockquote>)}
        {answer.references.length > 0 && <p className="text-[0.875rem] text-[var(--foreground-muted)]">
          Versículos da <a className="underline" href="https://ebible.org/porbr2018/" target="_blank" rel="noreferrer">Bíblia Livre</a> (2018), Diego Santos, Mario Sérgio e Marco Teles. <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Texto preservado.
        </p>}
        {answer.warnings.map(warning => <p key={warning} className="text-[var(--foreground-muted)]">{warning}</p>)}
        </div>
      </details>;
      })}
    </div>
    <div className="shrink-0 max-h-[55%] overflow-y-auto space-y-[0.5rem] [overflow-wrap:anywhere]">
    {study && <div className="flex items-center justify-between gap-[0.5rem] rounded-[var(--radius-sm)] bg-[var(--surface-muted)] px-[0.75rem] py-[0.5rem]">
      <span className="min-w-0 break-words"><Paperclip className="inline size-[0.9rem]" aria-hidden="true" /> {study.reference} · versão {study.version}</span>
      <Button type="button" size="icon" variant="ghost" aria-label="Remover estudo anexado" onClick={() => attach()}><X className="size-[1rem]" aria-hidden="true" /></Button>
    </div>}
    {picking && <StudyPicker onSelect={attach} onClose={() => setPicking(false)} />}
    <form onSubmit={event => void submit(event)} className="space-y-[0.5rem]">
      <label htmlFor="bible-question" className="font-medium">Pergunta bíblica</label>
      <textarea ref={input} id="bible-question" value={question} onChange={event => { setQuestion(event.target.value); setError(''); }} disabled={busy}
        aria-describedby="bible-chat-context bible-question-limit" aria-invalid={bytes > 2000 || undefined} placeholder="Ex.: Qual é a diferença entre fé e obras?"
        rows={2} className="block w-full min-h-[3.5rem] max-h-[8rem] resize-y rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-[0.625rem] text-[var(--foreground)] focus:border-[var(--accent)]" />
      <p id="bible-question-limit" className="text-[0.8rem] text-[var(--foreground-muted)]">A conversa fica disponível enquanto esta página estiver aberta.</p>
      {bytes > 2000 && <p role="alert">A pergunta é demasiado longa. Encurta o texto para enviar.</p>}
      <div className="flex flex-wrap gap-[0.5rem]">
        <Button type="submit" size="sm" disabled={!isAuthenticated || !bytes || bytes > 2000 || busy}>Enviar pergunta bíblica</Button>
        {busy && <Button type="button" size="sm" variant="outline" onClick={() => { cancel(); setError('Pedido cancelado. A pergunta foi preservada.'); }}>Cancelar pergunta</Button>}
        <Button type="button" size="sm" variant="outline" disabled={!isAuthenticated} onClick={() => setPicking(value => !value)}><Paperclip className="size-[0.9rem]" aria-hidden="true" />Anexar estudo</Button>
        {studyId && <Button type="button" size="sm" variant="ghost" disabled={!isAuthenticated} onClick={() => attach({ id: studyId, version: studyVersion, reference })}>Anexar estudo aberto</Button>}
        {answers.length > 0 && <Button type="button" size="sm" variant="ghost" onClick={() => { cancel(); cache.setQueryData(key, empty); setDraft(''); setError(''); setPicking(false); setVisibleCount(messagePageSize); input.current?.focus(); }}>Nova conversa</Button>}
      </div>
    </form>
    {busy && <p role="status">A preparar a resposta. Podes cancelar sem perder a pergunta.</p>}
    {error && <p role="alert" className="break-words">{error}</p>}
    <p className="text-[0.875rem] text-[var(--foreground-muted)]">A IA pode errar. Confere as interpretações e as referências no texto bíblico.</p>
    </div>
  </section>;
}
