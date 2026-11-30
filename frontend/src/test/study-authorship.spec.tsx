import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StudyReading } from '../features/studies/study-reading';
import { BookStudyReading } from '../features/studies/book-study-reading';
import type { BookStudyReadingDto, StudyReadingDto } from '../shared/api/contracts';
import fixture from './fixtures/jonah-book.json';
import { AuthorshipDetails } from '../features/studies/authorship-details';
import type { BookAuthorshipDto } from '../shared/api/contracts';

const authorship = {
  bookCode: 'JON', summary: 'Jonas, filho de Amitai, é o autor tradicionalmente associado ao livro.',
  classification: 'traditional' as const, catalogVersion: 'biblical-authorship-v1',
  sources: [{ title: 'Bible Gateway — Autoria de Jonas', url: 'https://www.biblegateway.com/resources/encyclopedia-of-the-bible/Book-Jonah' }],
};
const oldAnswer = 'O texto fornecido não identifica explicitamente quem escreveu este livro.';
const kinds = ['authorship', 'context', 'meaning', 'god', 'humanity', 'application'] as const;
afterEach(cleanup);

it('shows the reviewed author and bibliography in a passage study instead of its old generated disclaimer', () => {
  const reading: StudyReadingDto = {
    context: { verses: fixture.chapters[0]!.verses, attribution: fixture.attribution, licenseUrl: fixture.licenseUrl },
    answers: kinds.map(kind => ({ kind, text: kind === 'authorship' ? oldAnswer : `Technical answer: ${kind}`, verseNumbers: kind === 'authorship' ? [] : [1] })),
    modelId: 'technical-double', promptVersion: 'historical',
  };
  render(<StudyReading reading={reading} reference={{ translationId: 'porbr2018', bookCode: 'JON', chapter: 1, fromVerse: 1, toVerse: 1, normalized: 'JON 1:1' }} {...{ authorship }} />);
  expect(screen.getByText(authorship.summary)).toBeInTheDocument();
  expect(screen.queryByText(oldAnswer)).not.toBeInTheDocument();
  expect(screen.getByText(/^Autoria tradicional/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: authorship.sources[0]!.title })).toHaveAttribute('href', authorship.sources[0]!.url);
});

it('shows the same reviewed answer and source in a whole-book study, without an invented biblical authorship citation', () => {
  const reading: BookStudyReadingDto = {
    context: { bookName: fixture.bookName, chapters: fixture.chapters, attribution: fixture.attribution, licenseUrl: fixture.licenseUrl },
    answers: kinds.map(kind => ({ kind, text: kind === 'authorship' ? oldAnswer : `Technical answer: ${kind}`, references: [{ chapter: 1, verse: 1 }] })),
    outline: [{ fromChapter: 1, toChapter: 4, title: 'Technical block', text: 'Transport double.', references: [{ chapter: 4, verse: 11 }] }],
    modelId: 'technical-double', promptVersion: 'historical',
  };
  render(<BookStudyReading reading={reading} bookCode="JON" {...{ authorship }} />);
  const author = screen.getByRole('heading', { name: '1. Quem escreveu?' }).closest('article')!;
  expect(author).toHaveTextContent(authorship.summary);
  expect(author).not.toHaveTextContent(oldAnswer);
  expect(author).not.toHaveTextContent('Ler base bíblica');
  expect(screen.getByRole('link', { name: authorship.sources[0]!.title })).toHaveAttribute('rel', 'noreferrer');
});

it.each([
  ['traditional', 'Autoria tradicional'], ['identified', 'Identificação no texto'],
  ['multiple', 'Vários autores'], ['unknown', 'Autoria desconhecida'],
] as const)('explains the editorial classification %s without hiding the bibliography', (classification, label) => {
  render(<AuthorshipDetails authorship={{ ...authorship, classification }} />);
  expect(screen.getByText(new RegExp(label))).toBeInTheDocument();
  expect(screen.getByRole('link', { name: authorship.sources[0]!.title })).toHaveAttribute('target', '_blank');
});

it.each([false, true])('ignores editorial metadata for a different book (whole book=%s)', book => {
  const wrong: BookAuthorshipDto = { ...authorship, bookCode: 'NUM', summary: 'Wrong-book metadata must never replace the actual study.' };
  if (book) {
    render(<BookStudyReading bookCode="JON" authorship={wrong} reading={{
      context: { bookName: fixture.bookName, chapters: fixture.chapters, attribution: fixture.attribution, licenseUrl: fixture.licenseUrl },
      answers: kinds.map(kind => ({ kind, text: kind === 'authorship' ? oldAnswer : `Technical answer: ${kind}`, references: kind === 'authorship' ? [] : [{ chapter: 4, verse: 11 }] })),
      outline: [{ fromChapter: 1, toChapter: 4, title: 'Technical block', text: 'Controlled transport fixture.', references: [{ chapter: 4, verse: 11 }] }], modelId: 'technical-double', promptVersion: 'historical',
    }} />);
  } else {
    render(<StudyReading authorship={wrong} reference={{ translationId: 'porbr2018', bookCode: 'JON', chapter: 1, fromVerse: 1, toVerse: 1, normalized: 'JON 1:1' }} reading={{
      context: { verses: fixture.chapters[0]!.verses, attribution: fixture.attribution, licenseUrl: fixture.licenseUrl },
      answers: kinds.map(kind => ({ kind, text: kind === 'authorship' ? oldAnswer : `Technical answer: ${kind}`, verseNumbers: kind === 'authorship' ? [] : [1] })),
      modelId: 'technical-double', promptVersion: 'historical',
    }} />);
  }
  expect(screen.queryByText(wrong.summary)).not.toBeInTheDocument();
  expect(screen.getByText(oldAnswer)).toBeInTheDocument();
});
