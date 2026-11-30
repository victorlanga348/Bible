import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StudyView } from '../features/studies/study-view';
import { ToastProvider } from '../shared/ui/toast';
import { studyFixture, studyId } from './workflow-fixtures';
import type { StudyViewDto, StudyReadingDto, BookStudyReadingDto } from '../shared/api/contracts';
import fixture from './fixtures/jonah-book.json';

vi.mock('../shared/hooks/use-session', () => ({ useSession: () => ({ token: 'technical-token', isAuthenticated: true }) }));
const clients: QueryClient[] = [];
afterEach(() => { cleanup(); clients.forEach(client => client.clear()); clients.length = 0; vi.unstubAllGlobals(); });

it.each([false, true, 'classic'] as const)('passes reviewed authorship from the API to the actual study reader (format=%s)', async book => {
  const authorship = { bookCode: 'JON', summary: 'Jonas é o autor tradicionalmente associado ao livro.', classification: 'traditional' as const,
    catalogVersion: 'biblical-authorship-v1', sources: [{ title: 'Fonte verificada de autoria', url: 'https://www.biblegateway.com/resources/encyclopedia-of-the-bible/Book-Jonah' }] };
  const kinds = ['authorship', 'context', 'meaning', 'god', 'humanity', 'application'] as const;
  const reading: StudyReadingDto = { context: { verses: fixture.chapters[0]!.verses, attribution: fixture.attribution, licenseUrl: fixture.licenseUrl },
    answers: kinds.map(kind => ({ kind, text: `Historical generated answer: ${kind}`, verseNumbers: kind === 'authorship' ? [] : [1] })), modelId: 'technical-double', promptVersion: 'historical' };
  const bookReading: BookStudyReadingDto = { context: { bookName: fixture.bookName, chapters: fixture.chapters, attribution: fixture.attribution, licenseUrl: fixture.licenseUrl },
    answers: kinds.map(kind => ({ kind, text: `Historical generated answer: ${kind}`, references: kind === 'authorship' ? [] : [{ chapter: 4, verse: 11 }] })),
    outline: [{ fromChapter: 1, toChapter: 4, title: 'Technical block', text: 'Controlled fixture.', references: [{ chapter: 4, verse: 11 }] }], modelId: 'technical-double', promptVersion: 'historical' };
  const wholeBook = book === true;
  const study: StudyViewDto = studyFixture({ authorship, reference: { translationId: 'porbr2018', bookCode: 'JON', chapter: 1, fromVerse: 1,
    toVerse: wholeBook ? 17 : 1, normalized: wholeBook ? 'JON' : 'JON 1:1', ...(wholeBook ? { scope: 'book' as const } : {}) }, ...(book === 'classic' ? {} : wholeBook ? { bookReading } : { reading }) });
  vi.stubGlobal('fetch', vi.fn(async url => {
    const pathname = new URL(String(url)).pathname;
    if (pathname.endsWith('/books')) return Response.json({ books: [{ code: 'JON', name: 'Jonas', order: 32, chapterCount: 4 }] });
    if (pathname.endsWith('/verses')) return Response.json({ verses: fixture.chapters[0]!.verses });
    if (pathname === `/api/studies/${studyId}`) return Response.json(study);
    return Response.json({ items: [], nextCursor: null });
  }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); clients.push(client);
  render(<QueryClientProvider client={client}><ToastProvider><StudyView initialReference={study.reference.normalized} activeStudyId={studyId} activeStudyVersion={3} /></ToastProvider></QueryClientProvider>);
  await screen.findByText(authorship.summary);
  expect(screen.getByRole('link', { name: authorship.sources[0]!.title })).toHaveAttribute('href', authorship.sources[0]!.url);
  expect(screen.queryByText('Historical generated answer: authorship')).not.toBeInTheDocument();
});
