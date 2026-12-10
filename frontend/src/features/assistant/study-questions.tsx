import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../shared/ui/button';
import { useSession } from '../../shared/hooks/use-session';
import { useStudyQuestion } from '../../shared/api/hooks';
import type { StudyQuestionAnswerDto } from '../../shared/api/contracts';
import { AuthorshipDetails } from '../studies/authorship-details';
import { queryKeys } from '../../shared/api/query-client';

interface QuestionSession { question: string; answers: StudyQuestionAnswerDto[] }

export function StudyQuestions({ studyId, studyVersion, reference, onOpenHistory }: {
  studyId?: string; studyVersion: number; reference: string; onOpenHistory?: () => void;
}) {
  const { isAuthenticated } = useSession();
  const cache = useQueryClient();
  const key = queryKeys.studies.questions(studyId ?? 'unselected', studyVersion);
  const { data: session = { question: '', answers: [] } } = useQuery<QuestionSession>({
    queryKey: key, queryFn: async () => ({ question: '', answers: [] }), initialData: { question: '', answers: [] }, enabled: false, gcTime: Infinity,
  });
  const { answers } = session;
  const [question, setDraft] = useState(() => cache.getQueryData<QuestionSession>(key)?.question ?? '');
  const setQuestion = (question: string) => {
    setDraft(question);
    cache.setQueryData<QuestionSession>(key, previous => ({ question, answers: previous?.answers ?? [] }));
  };
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const mutation = useStudyQuestion();
  const bytes = new TextEncoder().encode(question.trim()).byteLength;
  useEffect(() => () => { pending.current?.abort(); pending.current = null; }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!studyId || !isAuthenticated || !bytes || bytes > 500 || pending.current) return;
    const controller = new AbortController(); pending.current = controller; setBusy(true); setError('');
    try {
      const answer = await mutation.mutateAsync({ studyId, studyVersion, question: question.trim(), signal: controller.signal });
      if (controller.signal.aborted || pending.current !== controller) return;
      cache.setQueryData<QuestionSession>(key, previous => ({ question: '', answers: [...(previous?.answers ?? []), answer] }));
      setDraft('');
    } catch (failure) {
      if (controller.signal.aborted || pending.current !== controller) return;
      setError(failure instanceof Error ? failure.message : 'Não foi possível responder. Tenta novamente mais tarde.');
    } finally {
      if (pending.current === controller) { pending.current = null; setBusy(false); }
    }
  }
  function cancel() {
    pending.current?.abort(); pending.current = null; setBusy(false); setError('Pedido cancelado. A pergunta foi preservada.');
  }

  return <section aria-label="Perguntas sobre o estudo" className="space-y-[0.75rem] font-ui text-[0.875rem] leading-relaxed">
    <h3 className="font-editorial-heading text-[1.25rem] font-semibold">Perguntas sobre o estudo</h3>
    <p id="study-question-context" className="text-[var(--foreground-muted)]">
      {studyId ? `Pergunta sobre ${reference}, versão ${studyVersion}, incluindo o livro inteiro quando selecionado.` : 'Abre um estudo guardado ou gera um estudo para fazer perguntas sobre o seu texto.'}
    </p>
    {!isAuthenticated && <p className="text-[var(--foreground-muted)]">Entra na tua conta para enviar perguntas.</p>}
    {!studyId && onOpenHistory && <Button size="sm" variant="outline" onClick={onOpenHistory}>Abrir os meus estudos</Button>}
    <form onSubmit={event => void submit(event)} className="space-y-[0.5rem]">
      <label htmlFor="study-question" className="font-medium">Pergunta sobre o estudo</label>
      <textarea id="study-question" value={question} onChange={event => { setQuestion(event.target.value); setError(''); }} disabled={busy}
        aria-describedby="study-question-context study-question-limit" placeholder="Ex.: O que este livro ensina sobre Deus?"
        className="w-full min-h-[6rem] resize-y rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-[0.625rem] text-[var(--foreground)] focus:border-[var(--accent)]" />
      <p id="study-question-limit" className="text-[0.75rem] text-[var(--foreground-muted)]">{bytes} de 500 bytes. Letras acentuadas podem ocupar mais de um byte. Serviço gratuito · Perguntas desta sessão</p>
      {bytes > 500 && <p role="alert">Encurta a pergunta para até500bytes.</p>}
      <div className="flex flex-wrap gap-[0.5rem]">
        <Button type="submit" size="sm" disabled={!studyId || !isAuthenticated || !bytes || bytes > 500 || busy}>Perguntar ao estudo</Button>
        {busy && <Button type="button" size="sm" variant="outline" onClick={cancel}>Cancelar pergunta</Button>}
      </div>
    </form>
    {busy && <p role="status">A preparar a resposta com o texto do estudo. Aguarda antes de enviar novamente.</p>}
    {error && <p role="alert" className="break-words">{error}</p>}
    {answers.map((answer, index) => <article key={index} className="space-y-[0.75rem] border-t border-[var(--border)] pt-[1rem] break-words">
      <h4 className="font-semibold">{answer.question}</h4>
      <p className="whitespace-pre-wrap">{answer.text}</p>
      {answer.basis === 'insufficient-context' && <p className="text-[var(--foreground-muted)]">Informação insuficiente no texto deste estudo.</p>}
      {answer.references.map(verse => <blockquote key={`${verse.chapter}:${verse.verse}`} className="border-l border-[var(--accent)] pl-[0.75rem] font-scripture">
        <p className="font-ui text-[0.75rem] font-semibold">{reference.split(' ')[0]} {verse.chapter}:{verse.verse}</p>
        <p>{verse.text}</p>
      </blockquote>)}
      {answer.authorship && <AuthorshipDetails authorship={answer.authorship} />}
      <p className="text-[0.75rem] text-[var(--foreground-muted)]">Confere a resposta com o texto e as fontes apresentados.</p>
    </article>)}
  </section>;
}

