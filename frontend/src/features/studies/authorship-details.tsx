import type { BookAuthorshipDto } from '../../shared/api/contracts';

const labels: Record<BookAuthorshipDto['classification'], string> = {
  traditional: 'Autoria tradicional', identified: 'Identificação no texto',
  multiple: 'Vários autores', unknown: 'Autoria desconhecida',
};

export function AuthorshipDetails({ authorship }: { authorship: BookAuthorshipDto }) {
  return <div aria-label="Fontes de autoria" className="space-y-[0.5rem] font-ui text-[0.85rem] leading-relaxed">
    <p className="text-[var(--foreground-muted)]">{labels[authorship.classification]} · Informação de autoria revista</p>
    <ul className="space-y-[0.25rem]">
      {authorship.sources.map(source => <li key={source.url}>
        <a href={source.url} target="_blank" rel="noreferrer" className="text-[var(--accent)] underline underline-offset-2 break-words">{source.title}</a>
      </li>)}
    </ul>
  </div>;
}
