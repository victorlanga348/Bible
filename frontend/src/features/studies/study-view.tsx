import { useState, useEffect, useRef, useMemo } from 'react';
import { useCreateStudy, useStudy, useReviseStudy, useBooks, usePassage } from '../../shared/api/hooks';
import { useSession } from '../../shared/hooks/use-session';
import { useToast } from '../../shared/ui/toast';
import { Button } from '../../shared/ui/button';
import { Input } from '../../shared/ui/input';
import { Badge, EpistemicBadge, type EpistemicClassification } from '../../shared/ui/badge';
import { StudyCardSkeleton } from '../../shared/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../../shared/ui/dialog';
import {
  Compass,
  Sparkles,
  BookOpen,
  Layers,
  History,
  FileCheck2,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import type { StudyEvidenceDto, StudyViewDto } from '../../shared/api/contracts';
import { ApiError } from '../../shared/api/http-client';
import { StudyReading } from './study-reading';
import { BookStudyReading } from './book-study-reading';
import { AuthorshipDetails } from './authorship-details';

interface StudyViewProps {
  initialReference?: string;
  activeStudyId?: string;
  activeStudyVersion?: number;
  onStudyChange?: (study: StudyViewDto | null) => void;
}

function parseRef(raw: string) {
  const match = /^([A-Za-z0-9]{3})(?:\s+([0-9]+)(?::([0-9]+)(?:-([0-9]+))?)?)?$/.exec(raw.trim());
  if (!match) return { book: 'GEN', chapter: 1 as number | 'all', verse: 'all' as number | 'all' };
  const book = match[1]!.toUpperCase();
  const ch: number | 'all' = match[2] ? Number(match[2]) : 'all';
  let v: number | 'all' = 'all';
  if (match[3]) {
    v = match[4] ? 'all' : Number(match[3]);
  }
  return { book, chapter: ch, verse: v };
}

export function StudyView({ initialReference = 'GEN 1:1-3', activeStudyId, activeStudyVersion, onStudyChange }: StudyViewProps) {
  const { token, isAuthenticated } = useSession();
  const { toast } = useToast();
  const initialParsed = useMemo(() => parseRef(initialReference), [initialReference]);
  const [selectedBook, setSelectedBook] = useState<string>(initialParsed.book);
  const [selectedChapter, setSelectedChapter] = useState<number | 'all'>(initialParsed.chapter);
  const [selectedVerse, setSelectedVerse] = useState<number | 'all'>(initialParsed.verse);

  const { data: books = [], isLoading: loadingBooks } = useBooks('porbr2018');
  const activeChapterNumber = typeof selectedChapter === 'number' ? selectedChapter : 1;
  const { data: passage } = usePassage('porbr2018', selectedBook, activeChapterNumber);

  const { oldTestament, newTestament } = useMemo(() => {
    return {
      oldTestament: books.filter((b) => b.order <= 39),
      newTestament: books.filter((b) => b.order > 39),
    };
  }, [books]);

  const currentBookObj = books.find((b) => b.code === selectedBook);
  const chapterCount = currentBookObj?.chapterCount ?? 50;

  const [referenceInput, setReferenceInput] = useState<string>(initialReference);
  const [activeStudy, setActiveStudy] = useState<StudyViewDto | null>(null);
  const [selectedEvidence, setSelectedEvidence] = useState<StudyEvidenceDto | null>(null);
  const [versionConflict, setVersionConflict] = useState(false);
  const [readLatest, setReadLatest] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);

  useEffect(() => {
    const totalVerses = passage?.verses?.length ?? 0;
    let ref = '';
    if (selectedChapter === 'all') {
      ref = selectedBook;
    } else if (selectedVerse === 'all') {
      ref = totalVerses > 0 ? `${selectedBook} ${selectedChapter}:1-${totalVerses}` : `${selectedBook} ${selectedChapter}:1`;
    } else {
      ref = `${selectedBook} ${selectedChapter}:${selectedVerse}`;
    }
    setReferenceInput(ref);
  }, [selectedBook, selectedChapter, selectedVerse, passage]);

  const handleReferenceInputChange = (val: string) => {
    setReferenceInput(val);
    const parsed = parseRef(val);
    if (parsed.book) setSelectedBook(parsed.book);
    if (parsed.chapter) setSelectedChapter(parsed.chapter);
    if (parsed.verse) setSelectedVerse(parsed.verse);
  };

  const handleBookChange = (code: string) => {
    setSelectedBook(code);
    setSelectedChapter(1);
    setSelectedVerse('all');
  };

  const handleChapterChange = (val: string) => {
    if (val === 'all') {
      setSelectedChapter('all');
      setSelectedVerse('all');
    } else {
      setSelectedChapter(Number(val));
      setSelectedVerse('all');
    }
  };

  const handleVerseChange = (val: string) => {
    setSelectedVerse(val === 'all' ? 'all' : Number(val));
  };

  const createStudyMutation = useCreateStudy();
  const reviseStudyMutation = useReviseStudy();

  const studyIdToFetch = activeStudyId || activeStudy?.id;

  // Se houver estudo ativo e quisermos consultar uma versão específica
  const {
    data: fetchedStudy,
    isLoading: loadingStudyDetail,
    error: studyError,
    refetch: reloadStudy,
  } = useStudy(studyIdToFetch, readLatest ? undefined : activeStudy?.version ?? activeStudyVersion);

  const study = activeStudy || fetchedStudy;
  const lastReported = useRef<string | null>(null);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);

  useEffect(() => {
    if (study) {
      const key = `${study.id}:${study.version}`;
      if (lastReported.current !== key) {
        lastReported.current = key;
        onStudyChange?.(study);
      }
    }
  }, [study, onStudyChange]);

  const sectionLabels: Record<string, string> = {
    'immediate-context': '1. Contexto Imediato',
    'book-argument': '2. Argumento do Livro',
    'history-culture': '3. História e Cultura',
    'authorship-audience-purpose': '4. Autoria, Destinatários e Propósito',
    'comparison': '5. Comparação Textual',
    'interpretations': '6. Interpretações Comparadas',
  };

  const handleGenerateStudy = async (refStr: string) => {
    if (!isAuthenticated || !token) {
      toast('Autenticação necessária', {
        description: 'Escolhe Entrar na conta para criar uma conta ou iniciar sessão com email e palavra-passe.',
        type: 'warning',
      });
      return;
    }

    const trimmed = refStr.trim();
    if (!trimmed || createStudyMutation.isPending || reviseStudyMutation.isPending) return;
    const requestGeneration = ++generation.current;
    setSetupRequired(false);
    onStudyChange?.(null);

    try {
      const result = await createStudyMutation.mutateAsync({
        translationId: 'porbr2018',
        reference: trimmed,
        guided: true,
      });
      if (requestGeneration !== generation.current) return;
      setActiveStudy(result);
      onStudyChange?.(result);
      toast(`Estudo criado para ${result.reference.normalized}`, { type: 'success' });
    } catch (err: unknown) {
      if (requestGeneration !== generation.current) return;
      onStudyChange?.(study ?? null);
      if (err instanceof ApiError && err.code === 'STUDY_SETUP_REQUIRED') setSetupRequired(true);
      const msg = err instanceof Error ? err.message : 'Falha ao processar o estudo.';
      toast('Erro ao gerar estudo', { description: msg, type: 'error' });
    }
  };

  const handleCreateNewVersion = async () => {
    if (!study || reviseStudyMutation.isPending) return;
    const requestGeneration = ++generation.current;
    setSetupRequired(false);
    onStudyChange?.(null);
    try {
      const nextStudy = await reviseStudyMutation.mutateAsync({
        studyId: study.id,
        expectedVersion: study.version,
        guided: true,
      });
      if (requestGeneration !== generation.current) return;
      setActiveStudy(nextStudy);
      setVersionConflict(false);
      onStudyChange?.(nextStudy);
      toast(`Versão ${nextStudy.version} criada para ${nextStudy.reference.normalized}`, { type: 'success' });
    } catch (err: unknown) {
      if (requestGeneration !== generation.current) return;
      if (err instanceof ApiError && err.code === 'STUDY_SETUP_REQUIRED') setSetupRequired(true);
      if (err instanceof ApiError && err.status === 409) setVersionConflict(true);
      onStudyChange?.(study);
      const msg = err instanceof Error ? err.message : 'Falha ao criar nova versão.';
      toast('Erro ao criar versão', { description: msg, type: 'error' });
    }
  };

  const openEvidenceModal = (evidenceId: string) => {
    if (!study) return;
    const ev = study.evidence.find((e) => e.excerptId === evidenceId);
    if (ev) {
      setSelectedEvidence(ev);
    } else {
      toast('Evidência não encontrada no estudo atual.', { type: 'warning' });
    }
  };

  return (
    <div className="flex flex-col h-full max-w-[min(100%,76ch)] mx-auto px-[1.25rem] py-[1.5rem]">
      {/* Cabeçalho da Seção de Estudo */}
      <div className="pb-[1.5rem] border-b border-[var(--border)] space-y-[1rem]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[0.75rem]">
          <div>
            <h1 className="font-editorial-heading font-semibold text-[clamp(1.5rem,1.35rem+0.8vw,2.2rem)] text-[var(--foreground)]">
              Estudo Bíblico Estruturado
            </h1>
            <p className="text-[0.8rem] text-[var(--foreground-muted)] font-ui">
              Compreende a passagem, reflete sobre o seu significado e aplica o que aprendeste.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-[0.5rem]" role="group" aria-label="Seletor de passagem bíblica">
            <select
              aria-label="Livro"
              value={selectedBook}
              disabled={createStudyMutation.isPending}
              onChange={(e) => handleBookChange(e.target.value)}
              className="h-[2.25rem] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-[0.625rem] py-[0.25rem] text-[0.825rem] font-ui font-medium text-[var(--foreground)] cursor-pointer focus:border-[var(--accent)]"
            >
              {loadingBooks ? (
                <option>A carregar livros...</option>
              ) : (
                <>
                  <optgroup label="Antigo Testamento">
                    {oldTestament.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Novo Testamento">
                    {newTestament.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </optgroup>
                </>
              )}
            </select>

            <select
              aria-label="Capítulo"
              value={selectedChapter}
              disabled={createStudyMutation.isPending}
              onChange={(e) => handleChapterChange(e.target.value)}
              className="h-[2.25rem] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-[0.625rem] py-[0.25rem] text-[0.825rem] font-ui font-medium text-[var(--foreground)] cursor-pointer focus:border-[var(--accent)]"
            >
              <option value="all">Todos os capítulos</option>
              {Array.from({ length: chapterCount }, (_, i) => i + 1).map((ch) => (
                <option key={ch} value={ch}>
                  Capítulo {ch}
                </option>
              ))}
            </select>

            <select
              aria-label="Versículo"
              aria-describedby={selectedChapter === 'all' ? 'study-verses-included' : undefined}
              value={selectedVerse}
              disabled={selectedChapter === 'all' || createStudyMutation.isPending}
              onChange={(e) => handleVerseChange(e.target.value)}
              className="h-[2.25rem] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-[0.625rem] py-[0.25rem] text-[0.825rem] font-ui font-medium text-[var(--foreground)] cursor-pointer focus:border-[var(--accent)] disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:text-[var(--foreground-muted)]"
            >
              <option value="all">Todos os versículos</option>
              {selectedChapter !== 'all' && (passage?.verses ?? []).map((v) => (
                <option key={v.number} value={v.number}>
                  Versículo {v.number}
                </option>
              ))}
            </select>

            <Input
              value={referenceInput}
              aria-label="Referência do estudo"
              disabled={createStudyMutation.isPending}
              onChange={(e) => handleReferenceInputChange(e.target.value)}
              placeholder="Ex: GEN 1:1-3, ROM 8:28"
              className="w-[8.5rem] h-[2.25rem] text-[0.825rem]"
            />

            {selectedChapter === 'all' && (
              <Badge classification="neutral" className="text-[0.7rem] px-[0.4rem] py-[0.15rem]">
                Livro completo
              </Badge>
            )}

            <Button
              size="sm"
              loading={createStudyMutation.isPending}
              onClick={() => handleGenerateStudy(referenceInput)}
              className="h-[2.25rem]"
            >
              <Sparkles className="w-[0.9rem] h-[0.9rem]" />
              Gerar Estudo
            </Button>
            {selectedChapter === 'all' && <p id="study-verses-included" className="w-full font-ui text-[0.8rem] text-[var(--foreground-muted)]">
              Todos os versículos deste livro já estão incluídos.
            </p>}
          </div>
        </div>
      </div>

      {/* Conteúdo do Estudo */}
      <div className="flex-1 py-[1.5rem]">
        {setupRequired && <section aria-label="Configurar estudo gratuito" className="mb-[1.5rem] space-y-[0.75rem] border-b border-[var(--border)] pb-[1.5rem] font-ui text-[0.875rem] leading-relaxed">
          <h2 className="font-editorial-heading text-[1.25rem] font-semibold">Ativar o estudo gratuito</h2>
          <p>Cria uma chave em <a href="https://openrouter.ai/settings/keys" target="_blank" rel="noreferrer" className="text-[var(--accent)] underline">openrouter.ai</a>, sem comprar créditos. No terminal desta pasta, executa:</p>
          <code className="block rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-[0.75rem] break-words">npm.cmd run configure:study</code>
          <p>A chave é introduzida de forma oculta no terminal e fica neste computador. Depois, tenta gerar o estudo novamente.</p>
        </section>}
        {versionConflict && <div role="alert" className="pb-[1rem]"><p>O estudo foi alterado. Consulte a versão atual antes de criar outra versão.</p><Button size="sm" onClick={() => { setActiveStudy(null); setReadLatest(true); setVersionConflict(false); }}>Carregar versão atual</Button></div>}
        {createStudyMutation.isPending || loadingStudyDetail ? (
          <div className="space-y-[1.25rem]" role="status">
            {createStudyMutation.isPending && <p role="status" className="font-ui text-[0.875rem]">{selectedChapter === 'all' ? 'A preparar o estudo de todos os capítulos do livro. Pode demorar alguns minutos.' : 'A preparar as seis respostas a partir da passagem. Aguarda a confirmação antes de repetir o pedido.'}</p>}
            <StudyCardSkeleton />
            <StudyCardSkeleton />
            <StudyCardSkeleton />
          </div>
        ) : studyError && !activeStudy ? (
          <div role="alert"><p>Não foi possível carregar o estudo.</p><Button onClick={() => void reloadStudy()}>Tentar carregar estudo</Button></div>
        ) : !isAuthenticated ? (
          <div className="p-[2rem] text-center rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] space-y-[1rem] my-[2rem]">
            <Compass className="w-[3rem] h-[3rem] mx-auto text-[var(--accent)] opacity-80" />
            <div className="space-y-[0.35rem]">
              <h3 className="font-editorial-heading text-[1.25rem] font-semibold text-[var(--foreground)]">
                Entra para guardar os teus estudos
              </h3>
              <p className="text-[0.85rem] text-[var(--foreground-muted)] font-ui max-w-[42ch] mx-auto leading-relaxed">
                Cria uma conta com email e palavra-passe ou entra na tua conta para criar e consultar estudos estruturados. Usa a opção Entrar na conta no menu da aplicação.
              </p>
            </div>
          </div>
        ) : study ? (
          <div className="space-y-[2.5rem]">
            {reviseStudyMutation.isPending && <p role="status" className="font-ui text-[0.875rem]">A preparar uma nova versão com as seis respostas…</p>}
            {/* Metadados da Passagem Estudada */}
            <header className="p-[1.25rem] rounded-[var(--radius-md)] bg-[var(--surface-muted)] border border-[var(--border)] space-y-[0.75rem]">
              <div className="flex flex-wrap items-center justify-between gap-[0.5rem]">
                <div className="flex items-center gap-[0.5rem]">
                  <BookOpen className="w-[1.125rem] h-[1.125rem] text-[var(--accent)]" />
                  <span className="font-editorial-heading text-[1.25rem] font-semibold text-[var(--foreground)]">
                    {study.bookReading ? `${study.bookReading.context.bookName} — livro completo` : study.reference.normalized}
                  </span>
                </div>
                <div className="flex items-center gap-[0.5rem]">
                  <Badge classification="neutral" className="gap-[0.25rem]">
                    <History className="w-[0.75rem] h-[0.75rem]" />
                    Versão {study.version}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCreateNewVersion}
                    loading={reviseStudyMutation.isPending}
                  >
                    Criar nova versão
                  </Button>
                  <span className="text-[0.75rem] text-[var(--foreground-muted)] font-ui">
                    {new Date(study.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </div>

              {/* Versículos do Estudo */}
              {study.bookReading ? <p className="font-ui text-[0.875rem] text-[var(--foreground-muted)]">{study.bookReading.context.chapters.length} capítulos · {study.bookReading.context.chapters.reduce((total, chapter) => total + chapter.verses.length, 0)} versículos incluídos</p> : <div className="pt-[0.5rem] border-t border-[var(--border)] text-[0.95rem] font-scripture italic text-[var(--foreground-muted)] leading-relaxed">
                {study.passage.verses.map((v) => (
                  <span key={v.number} className="mr-[0.35rem]">
                    <sup className="font-ui font-semibold text-[0.7rem] mr-[0.15rem]">{v.number}</sup>
                    {v.text}
                  </span>
                ))}
              </div>}
            </header>

            {study.bookReading ? <BookStudyReading reading={study.bookReading} bookCode={study.reference.bookCode} authorship={study.authorship} /> : study.reading ? <StudyReading reading={study.reading} reference={study.reference} authorship={study.authorship} /> : <>
              {study.authorship?.bookCode === study.reference.bookCode && <article className="space-y-[0.75rem] border-b border-[var(--border)] pb-[1.5rem]">
                <h2 className="font-editorial-heading text-[1.2rem] font-semibold">1. Quem escreveu?</h2>
                <p className="font-ui text-[0.95rem] leading-relaxed whitespace-pre-wrap break-words">{study.authorship.summary}</p>
                <AuthorshipDetails authorship={study.authorship} />
              </article>}
              <p className="font-ui text-[0.875rem] leading-relaxed text-[var(--foreground-muted)]">Este estudo usa o formato anterior. Escolhe Criar nova versão para obter as seis respostas, preservando esta versão.</p>
            </>}

            <details open={!study.reading && !study.bookReading} className="space-y-[1.25rem]">
              <summary className="cursor-pointer font-ui text-[0.9rem] text-[var(--accent)]">Consultar investigação complementar e cobertura das fontes</summary>

            {/* As 6 Seções Canônicas de Investigação */}
            <div className="space-y-[1.25rem]">
              <h2 className="flex items-center gap-[0.5rem] text-[0.85rem] uppercase tracking-wider font-semibold text-[var(--foreground-muted)] font-ui">
                <Layers className="w-[1rem] h-[1rem]" />
                Seções de Análise e Evidência
              </h2>

              <div className="grid gap-[1rem]">
                {study.sections.map((sec) => (
                  <section
                    key={sec.kind}
                    className="p-[1.25rem] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] space-y-[0.75rem] transition-all hover:border-[var(--accent)]/50"
                  >
                    <div className="flex items-center justify-between gap-[0.5rem]">
                      <h3 className="font-ui font-semibold text-[0.95rem] text-[var(--foreground)]">
                        {sectionLabels[sec.kind] || sec.kind}
                      </h3>
                      <Badge
                        classification={sec.status === 'available' ? 'documented-fact' : 'insufficient-evidence'}
                      >
                        {sec.status === 'available' ? 'Evidência Documentada' : 'Evidência Insuficiente'}
                      </Badge>
                    </div>

                    <p className="text-[0.9rem] font-ui leading-relaxed whitespace-pre-wrap break-words text-[var(--foreground)]">
                      {sec.text}
                    </p>

                    {sec.evidenceIds.length > 0 && (
                      <div className="pt-[0.5rem] border-t border-[var(--border)]/60 text-[0.75rem] text-[var(--foreground-muted)] font-ui flex items-center gap-[0.5rem] flex-wrap">
                        <span className="font-medium">Fontes documentadas:</span>
                        {sec.evidenceIds.map((evId) => (
                          <button
                            key={evId}
                            onClick={() => openEvidenceModal(evId)}
                            className="inline-flex items-center gap-[0.25rem] px-[0.45rem] py-[0.15rem] rounded-[var(--radius-sm)] bg-[var(--surface-muted)] text-[var(--accent)] hover:underline cursor-pointer"
                          >
                            <FileCheck2 className="w-[0.75rem] h-[0.75rem]" />
                            {evId}
                          </button>
                        ))}
                      </div>
                    )}
                  </section>
                ))}
              </div>
            </div>

            {/* Diferenciação Epistemológica de Interpretações */}
            {study.interpretations.length > 0 && (
              <div className="space-y-[1rem] pt-[1rem] border-t border-[var(--border)]">
                <h2 className="text-[0.85rem] uppercase tracking-wider font-semibold text-[var(--foreground-muted)] font-ui">
                  Classificação Epistemológica de Interpretações
                </h2>

                <div className="space-y-[0.75rem]">
                  {study.interpretations.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-[1rem] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] flex items-start gap-[0.75rem]"
                    >
                      <EpistemicBadge classification={item.classification as EpistemicClassification} />
                      <p className="text-[0.875rem] font-ui leading-relaxed text-[var(--foreground)] flex-1">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Limitações Hermenêuticas e Metodológicas */}
            {study.limitations.length > 0 && (
              <div className="p-[1rem] rounded-[var(--radius-md)] border border-[var(--warning-border)] bg-[var(--warning-bg)] text-[0.8rem] text-[var(--warning-foreground)] space-y-[0.35rem]">
                <div className="flex items-center gap-[0.35rem] font-medium text-[var(--warning-foreground)]">
                  <AlertCircle className="w-[0.95rem] h-[0.95rem]" />
                  Limitações do Estudo
                </div>
                <ul className="list-disc list-inside space-y-[0.2rem] pl-[0.25rem]">
                  {study.limitations.map((lim, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {lim}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            </details>
          </div>
        ) : (
          <div className="text-center py-[4rem] text-[var(--foreground-muted)] font-ui">
            Nenhum estudo ativo. Digite uma passagem e clique em "Gerar Estudo".
          </div>
        )}
      </div>

      {/* Modal de Detalhe de Evidência Histórica Documentada */}
      <Dialog open={!!selectedEvidence} onOpenChange={(open) => !open && setSelectedEvidence(null)}>
        <DialogContent>
          {selectedEvidence && (
            <>
              <DialogHeader>
                <DialogTitle>Evidência Histórica Documentada</DialogTitle>
                <DialogDescription>
                  Trecho extraído e auditado criptograficamente das fontes homologadas.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-[1rem] py-[0.5rem] font-ui text-[0.85rem]">
                <div className="p-[0.75rem] rounded-[var(--radius-md)] bg-[var(--surface-muted)] border border-[var(--border)] space-y-[0.35rem]">
                  <div className="text-[0.75rem] text-[var(--foreground-muted)]">Localizador na Obra:</div>
                  <div className="font-semibold text-[var(--foreground)]">{selectedEvidence.locator}</div>
                  <div className="text-[0.75rem] text-[var(--foreground-muted)] font-mono">
                    SHA-256: {selectedEvidence.textSha256.substring(0, 24)}...
                  </div>
                </div>

                {selectedEvidence.quote && (
                  <blockquote className="border-l-2 border-[var(--accent)] pl-[0.85rem] italic text-[0.9rem] font-serif text-[var(--foreground)] leading-relaxed">
                    "{selectedEvidence.quote}"
                  </blockquote>
                )}

                <div className="text-[0.8rem] text-[var(--foreground-muted)] space-y-[0.25rem]">
                  <p>
                    <strong>Atribuição:</strong> {selectedEvidence.attribution}
                  </p>
                  <p>
                    <strong>Direitos:</strong> {selectedEvidence.rightsStatement}
                  </p>
                </div>

                <div className="flex justify-between items-center pt-[0.5rem] border-t border-[var(--border)]">
                  <Badge classification="documented-fact" className="gap-[0.25rem]">
                    <ShieldCheck className="w-[0.8rem] h-[0.8rem]" />
                    Status: {selectedEvidence.availability}
                  </Badge>
                  <a
                    href={selectedEvidence.rightsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-[0.25rem] text-[var(--accent)] hover:underline text-[0.75rem]"
                  >
                    Ver Licença <ExternalLink className="w-[0.75rem] h-[0.75rem]" />
                  </a>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
