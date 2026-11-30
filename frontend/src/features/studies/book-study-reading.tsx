import { useState } from 'react';
import type { BookStudyReadingDto, BookAuthorshipDto } from '../../shared/api/contracts';
import { AuthorshipDetails } from './authorship-details';

const questions = {
  authorship: 'Quem escreveu?', context: 'Qual é o contexto?', meaning: 'O que o livro quer transmitir?',
  god: 'O que aprendo sobre Deus?', humanity: 'O que aprendo sobre o ser humano?', application: 'Como posso aplicar na minha vida?',
};
type Reference = BookStudyReadingDto['answers'][number]['references'][number];

function BiblicalReferences({ references, reading, bookCode }: { references: Reference[]; reading: BookStudyReadingDto; bookCode: string }) {
  if (references.length === 0) return null;
  return <details className="font-ui text-[0.85rem] leading-relaxed">
    <summary className="cursor-pointer text-[var(--accent)]">Ler base bíblica: {references.map(ref => `${bookCode} ${ref.chapter}:${ref.verse}`).join('; ')}</summary>
    <div className="space-y-[0.75rem] pt-[0.75rem]">
      {references.map(ref => <blockquote className="font-scripture" key={`${ref.chapter}:${ref.verse}`}>
        <span className="font-ui font-semibold">{bookCode} {ref.chapter}:{ref.verse} </span>
        {reading.context.chapters.find(chapter => chapter.number === ref.chapter)?.verses.find(verse => verse.number === ref.verse)?.text}
      </blockquote>)}
    </div>
  </details>;
}

function ChapterText({ chapter, bookCode }: { chapter: BookStudyReadingDto['context']['chapters'][number]; bookCode: string }) {
  const [open, setOpen] = useState(false);
  return <details className="border-b border-[var(--border)] py-[0.75rem]" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer font-ui text-[var(--accent)]">Capítulo {chapter.number} · {chapter.verses.length} versículos</summary>
    {open && <div className="space-y-[0.5rem] pt-[0.75rem]">
      {chapter.verses.map(verse => <p className="font-scripture" key={verse.number}><strong className="font-ui">{bookCode} {chapter.number}:{verse.number} </strong>{verse.text}</p>)}
    </div>}
  </details>;
}

export function BookStudyReading({ reading, bookCode, authorship }: { reading: BookStudyReadingDto; bookCode: string; authorship?: BookAuthorshipDto }) {
  const reviewed = authorship?.bookCode === bookCode ? authorship : undefined;
  const answers: BookStudyReadingDto['answers'] = reviewed ? [{ kind: 'authorship', text: reviewed.summary, references: [] }, ...reading.answers.filter(answer => answer.kind !== 'authorship')] : reading.answers;
  return <section aria-label="Estudo do livro inteiro" className="space-y-[2rem]">
    <div className="space-y-[0.5rem]">
      <h2 className="font-editorial-heading text-[1.5rem] font-semibold">Estudo pelas seis perguntas</h2>
      <p className="font-ui text-[0.875rem] leading-relaxed text-[var(--foreground-muted)]">Reflexões sobre {reading.context.bookName}, considerando todos os {reading.context.chapters.length} capítulos. Consulta a base bíblica de cada resposta.</p>
    </div>
    {answers.map((answer, index) => <article key={answer.kind} className="space-y-[0.75rem] border-b border-[var(--border)] pb-[1.5rem]">
      <h3 className="font-editorial-heading text-[1.2rem] font-semibold">{index + 1}. {questions[answer.kind]}</h3>
      <p className="font-ui text-[0.95rem] leading-relaxed whitespace-pre-wrap break-words">{answer.text}</p>
      {answer.kind === 'authorship' && reviewed && <AuthorshipDetails authorship={reviewed} />}
      <BiblicalReferences references={answer.references} reading={reading} bookCode={bookCode} />
    </article>)}
    <section aria-label="Plano do livro" className="space-y-[1.5rem]">
      <h2 className="font-editorial-heading text-[1.5rem] font-semibold">Plano do livro</h2>
      <p className="font-ui text-[0.875rem] leading-relaxed text-[var(--foreground-muted)]">Blocos de leitura que percorrem todos os capítulos, com os temas e a base bíblica de cada intervalo.</p>
      {reading.outline.map(part => <article key={part.fromChapter} className="space-y-[0.75rem] border-b border-[var(--border)] pb-[1.5rem]">
        <h3 className="font-editorial-heading text-[1.15rem] font-semibold">{part.fromChapter === part.toChapter ? `Capítulo ${part.fromChapter}` : `Capítulos ${part.fromChapter}–${part.toChapter}`}: {part.title}</h3>
        <p className="font-ui text-[0.95rem] leading-relaxed whitespace-pre-wrap break-words">{part.text}</p>
        <BiblicalReferences references={part.references} reading={reading} bookCode={bookCode} />
      </article>)}
    </section>
    <details className="font-ui text-[0.85rem] leading-relaxed">
      <summary className="cursor-pointer text-[var(--accent)]">Ler o texto integral usado no estudo</summary>
      <div className="pt-[0.75rem]">{reading.context.chapters.map(chapter => <ChapterText chapter={chapter} bookCode={bookCode} key={chapter.number} />)}</div>
      <p className="pt-[0.75rem] text-[0.75rem] text-[var(--foreground-muted)]">{reading.context.attribution} <a className="text-[var(--accent)] underline" href={reading.context.licenseUrl} target="_blank" rel="noreferrer">Licença da edição</a></p>
    </details>
  </section>;
}
