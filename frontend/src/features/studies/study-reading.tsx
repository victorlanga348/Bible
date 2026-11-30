import type { StudyReadingDto, StudyViewDto, BookAuthorshipDto } from '../../shared/api/contracts';
import { AuthorshipDetails } from './authorship-details';

const questions: Record<StudyReadingDto['answers'][number]['kind'], string> = {
  authorship: 'Quem escreveu?',
  context: 'Qual é o contexto?',
  meaning: 'O que o texto quer transmitir?',
  god: 'O que aprendo sobre Deus?',
  humanity: 'O que aprendo sobre o ser humano?',
  application: 'Como posso aplicar na minha vida?',
};

export function StudyReading({ reading, reference, authorship }: { reading: StudyReadingDto; reference: StudyViewDto['reference']; authorship?: BookAuthorshipDto }) {
  const location = `${reference.bookCode} ${reference.chapter}`;
  const reviewed = authorship?.bookCode === reference.bookCode ? authorship : undefined;
  const answers: StudyReadingDto['answers'] = reviewed ? [{ kind: 'authorship', text: reviewed.summary, verseNumbers: [] }, ...reading.answers.filter(answer => answer.kind !== 'authorship')] : reading.answers;
  const title = answers.some(answer => answer.kind === 'authorship') ? 'Estudo pelas seis perguntas' : 'Estudo pelas cinco perguntas';
  return <section aria-label={title} className="space-y-[1.75rem]">
    <div className="space-y-[0.5rem]">
      <h2 className="font-editorial-heading text-[1.5rem] font-semibold">{title}</h2>
      <p className="font-ui text-[0.875rem] leading-relaxed text-[var(--foreground-muted)]">
        Reflexões sobre a passagem e o seu contexto. Confere a base bíblica de cada resposta; as interpretações e sugestões de aplicação precisam da tua avaliação.
      </p>
    </div>
    {answers.map((answer, index) => <article key={answer.kind} className="space-y-[0.75rem] border-b border-[var(--border)] pb-[1.5rem]">
      <h3 className="font-editorial-heading text-[1.2rem] font-semibold">{index + 1}. {questions[answer.kind]}</h3>
      <p className="font-ui text-[0.95rem] leading-relaxed whitespace-pre-wrap break-words">{answer.text}</p>
      {answer.kind === 'authorship' && reviewed && <AuthorshipDetails authorship={reviewed} />}
      {answer.verseNumbers.length > 0 && <details className="font-ui text-[0.85rem] leading-relaxed">
        <summary className="cursor-pointer text-[var(--accent)]">Ler base bíblica: {location}:{answer.verseNumbers.join(', ')}</summary>
        <div className="pt-[0.75rem] space-y-[0.5rem]">
          {answer.verseNumbers.map(number => <blockquote key={number} className="font-scripture">
            <span className="font-ui font-semibold">{location}:{number} </span>
            {reading.context.verses.find(verse => verse.number === number)?.text}
          </blockquote>)}
        </div>
      </details>}
    </article>)}
    <details className="font-ui text-[0.85rem] leading-relaxed">
      <summary className="cursor-pointer text-[var(--accent)]">Ler o contexto usado no estudo</summary>
      <div className="pt-[0.75rem] space-y-[0.5rem]">
        {reading.context.verses.map(verse => <p key={verse.number} className="font-scripture"><strong className="font-ui">{location}:{verse.number} </strong>{verse.text}</p>)}
        <p className="text-[0.75rem] text-[var(--foreground-muted)]">{reading.context.attribution} <a href={reading.context.licenseUrl} target="_blank" rel="noreferrer" className="text-[var(--accent)] underline">Licença da edição</a></p>
      </div>
    </details>
  </section>;
}
