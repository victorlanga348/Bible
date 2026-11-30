import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import fixture from './fixtures/jonah-book.json';
import jude from './fixtures/jude-book.json';
import { BookStudyReading } from '../features/studies/book-study-reading';
import type { BookStudyReadingDto } from '../shared/api/contracts';

const kinds = ['authorship', 'context', 'meaning', 'god', 'humanity', 'application'] as const;
const reading: BookStudyReadingDto = {
  context: { bookName: fixture.bookName, chapters: fixture.chapters, attribution: fixture.attribution, licenseUrl: fixture.licenseUrl },
  answers: kinds.map(kind => ({ kind, text: `Technical UI response: ${kind}`, references: kind === 'authorship' ? [] : [{ chapter: 4, verse: 11 }] })),
  outline: [{ fromChapter: 1, toChapter: 4, title: 'Technical reading block', text: 'Controlled UI fixture.', references: [{ chapter: 4, verse: 11 }] }],
  modelId: 'technical-double', promptVersion: 'technical-double',
};
afterEach(cleanup);

describe('Whole-book canonical text and citations', () => {
  it('renders the complete outline of a one-chapter book with a singular chapter heading', () => {
    const single: BookStudyReadingDto = {
      ...reading, context: { bookName: jude.bookName, chapters: jude.chapters, attribution: jude.attribution, licenseUrl: jude.licenseUrl },
      answers: kinds.map(kind => ({ kind, text: `Technical single-chapter response: ${kind}`, references: [{ chapter: 1, verse: 1 }] })),
      outline: [{ fromChapter: 1, toChapter: 1, title: 'Controlled one-chapter outline', text: 'Controlled UI fixture.', references: [{ chapter: 1, verse: 25 }] }],
    };
    render(<BookStudyReading reading={single} bookCode="JUD" />);
    expect(screen.getByRole('heading', { name: 'Capítulo 1: Controlled one-chapter outline' })).toBeInTheDocument();
    expect(screen.getByText('Ler base bíblica: JUD 1:25')).toBeInTheDocument();
    expect(screen.getByText('Capítulo 1 · 25 versículos')).toBeInTheDocument();
  });
  it('expands the final chapter on demand and removes its verse nodes when closed', async () => {
    render(<BookStudyReading reading={reading} bookCode="JON" />);
    const summary = screen.getByText('Capítulo 4 · 11 versículos');
    const chapter = summary.closest('details')!;
    expect(within(chapter).queryByText('JON 4:11', { exact: true })).not.toBeInTheDocument();
    fireEvent.click(summary);
    await waitFor(() => expect(within(chapter).getByText('JON 4:11', { exact: true })).toBeInTheDocument());
    expect(chapter).toHaveTextContent(fixture.chapters[3]!.verses[10]!.text.trim());
    fireEvent.click(summary);
    await waitFor(() => expect(within(chapter).queryByText('JON 4:11', { exact: true })).not.toBeInTheDocument());
  });

  it('shows canonical citation text and source credit without fabricating an authorship reference', () => {
    render(<BookStudyReading reading={reading} bookCode="JON" />);
    const authorship = screen.getByText('Technical UI response: authorship').closest('article')!;
    expect(within(authorship).queryByText(/Ler base bíblica/)).not.toBeInTheDocument();
    const context = screen.getByText('Technical UI response: context').closest('article')!;
    expect(within(context).getByText('Ler base bíblica: JON 4:11', { exact: true })).toBeInTheDocument();
    expect(within(context).getByText(fixture.chapters[3]!.verses[10]!.text.trim(), { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Licença da edição' })).toHaveAttribute('href', fixture.licenseUrl);
    expect(screen.getByRole('heading', { name: 'Capítulos 1–4: Technical reading block' })).toBeInTheDocument();
  });
});
