import { useState } from 'react';
import { FileText, Link2 } from 'lucide-react';
import { CrossRefPanel } from '../cross-ref/cross-ref-panel';
import { StudyNotes } from './study-notes';

interface ContextPanelProps {
  activeStudyId?: string;
  activeStudyVersion?: number;
  activeStudyScope?: 'book';
  activeReference?: string;
  onNavigateToPassage?: (reference: string) => void;
}

type ContextTab = 'notes' | 'links';

export function ContextPanel(props: ContextPanelProps) {
  return <ContextPanelContent key={`${props.activeStudyId}:${props.activeStudyVersion}`} {...props} />;
}

function ContextPanelContent({ activeStudyId, activeStudyVersion = 1, activeStudyScope, activeReference = 'GEN 1:1-3', onNavigateToPassage }: ContextPanelProps) {
  const [tab, setTab] = useState<ContextTab>('notes');

  return <div className="flex h-full min-w-0 w-full flex-col space-y-[1.25rem] p-[1.25rem]">
    <div role="tablist" aria-label="Ferramentas do estudo" className="flex flex-wrap gap-[0.5rem] border-b border-[var(--border)] pb-[0.5rem]">
      <ContextTabButton id="tab-notes" active={tab === 'notes'} onClick={() => setTab('notes')} icon={<FileText className="h-[0.85rem] w-[0.85rem]" />}>Anotações</ContextTabButton>
      <ContextTabButton id="tab-links" active={tab === 'links'} onClick={() => setTab('links')} icon={<Link2 className="h-[0.85rem] w-[0.85rem]" />}>Referências</ContextTabButton>
    </div>
    <div className="min-w-0 flex-1 overflow-y-auto">
      <section role="tabpanel" id="panel-notes" aria-labelledby="tab-notes" hidden={tab !== 'notes'} className="space-y-[0.75rem]">
        {tab === 'notes' && (activeStudyId ? <StudyNotes studyId={activeStudyId} studyVersion={activeStudyVersion} /> : <p className="text-[0.8rem] text-[var(--foreground-muted)]">Entra na tua conta e abre um estudo para consultar as anotações.</p>)}
      </section>
      <section role="tabpanel" id="panel-links" aria-labelledby="tab-links" hidden={tab !== 'links'} className="space-y-[0.75rem]">
        {tab === 'links' && <>
          <p className="font-ui text-[0.8rem] text-[var(--foreground-muted)]">Passagens paralelas e referências cruzadas vinculadas:</p>
          {activeStudyScope === 'book' ? <p className="font-ui text-[0.875rem] text-[var(--foreground-muted)]">Consulta as citações e o plano no estudo do livro. As referências cruzadas estão disponíveis para estudos de passagens.</p> : <CrossRefPanel reference={activeReference} onNavigateToPassage={onNavigateToPassage} />}
        </>}
      </section>
    </div>
  </div>;
}

function ContextTabButton({ id, active, onClick, icon, children }: { id: string; active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return <button type="button" role="tab" id={id} aria-selected={active} tabIndex={active ? 0 : -1} onClick={onClick} className={`flex cursor-pointer items-center gap-[0.35rem] rounded-[var(--radius-sm)] px-[0.75rem] py-[0.35rem] text-[0.8rem] font-ui font-medium ${active ? 'bg-[var(--surface-muted)] font-semibold text-[var(--foreground)]' : 'text-[var(--foreground-muted)] hover:text-[var(--foreground)]'}`}>
    {icon}{children}
  </button>;
}
