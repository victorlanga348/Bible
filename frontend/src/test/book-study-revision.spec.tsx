import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import fixture from './fixtures/jonah-book.json';
import { StudyView } from '../features/studies/study-view';
import { ToastProvider } from '../shared/ui/toast';
import type { StudyViewDto } from '../shared/api/contracts';

vi.mock('../shared/hooks/use-session', () => ({ useSession: () => ({ isAuthenticated: true, token: 'technical-token' }) }));
const clients: QueryClient[] = [];
afterEach(() => { cleanup(); clients.forEach(client => client.clear()); clients.length = 0; vi.unstubAllGlobals(); });

it.each([
  { operation: 'revision', status: 201 }, { operation: 'revision', status: 429 },
  { operation: 'creation', status: 429 }, { operation: 'creation', status: 503 },
])('preserves the selected whole-book context after $operation status $status and prevents simultaneous writes', async ({ operation, status }) => {
  const kinds = ['authorship', 'context', 'meaning', 'god', 'humanity', 'application'] as const;
  const study: StudyViewDto = {
    id: '10000000-0000-4000-8000-000000000009', version: 1, createdAt: '2026-11-28T00:00:00.000Z',
    reference: { translationId: fixture.translationId, bookCode: fixture.bookCode, scope: 'book', normalized: fixture.bookCode, chapter: 1, fromVerse: 1, toVerse: fixture.chapters[0]!.verses.length },
    passage: { verses: fixture.chapters[0]!.verses, attribution: fixture.attribution, licenseUrl: fixture.licenseUrl },
    sections: [], evidence: [], interpretations: [], limitations: [],
    bookReading: { context: { bookName: fixture.bookName, chapters: fixture.chapters, attribution: fixture.attribution, licenseUrl: fixture.licenseUrl },
      answers: kinds.map(kind => ({ kind, text: `Technical saved-book response: ${kind}`, references: kind === 'authorship' ? [] : [{ chapter: 4, verse: 11 }] })),
      outline: [{ fromChapter: 1, toChapter: 4, title: 'Technical reading outline', text: 'Controlled transport double.', references: [{ chapter: 4, verse: 11 }] }], modelId: 'technical-double', promptVersion: 'technical-double' },
  };
  let finishRevision!: (response: Response) => void;
  const pending = new Promise<Response>(resolve => { finishRevision = resolve; });
  const writes: { path: string; body: unknown }[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    if (init?.method === 'POST') { writes.push({ path: url.pathname, body: JSON.parse(init.body as string) }); return pending; }
    if (url.pathname.endsWith('/books')) return Response.json({ books: [{ code: fixture.bookCode, name: fixture.bookName, order: 32, chapterCount: fixture.chapters.length }] });
    if (url.pathname.endsWith('/verses')) return Response.json({ ...study.passage, translationId: fixture.translationId, bookCode: fixture.bookCode, chapter: 1 });
    return Response.json(study);
  }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); clients.push(client);
  const changed = vi.fn();
  render(<QueryClientProvider client={client}><ToastProvider><StudyView initialReference="JON" activeStudyId={study.id} activeStudyVersion={1} onStudyChange={changed} /></ToastProvider></QueryClientProvider>);
  await screen.findByText('Jonas — livro completo');
  expect(screen.getByLabelText('Referência do estudo')).toHaveValue('JON');
  fireEvent.click(screen.getByRole('button', { name: operation === 'revision' ? 'Criar nova versão' : 'Gerar Estudo' }));
  await waitFor(() => expect(writes).toHaveLength(1));
  fireEvent.click(screen.getByRole('button', { name: 'Gerar Estudo' }));
  if (operation === 'revision') {
    expect(writes).toEqual([{ path: `/api/studies/${study.id}/versions`, body: { expectedVersion: 1, guided: true } }]);
  } else {
    expect(writes[0]?.path).toBe('/api/studies');
    expect(changed).toHaveBeenLastCalledWith(null);
  }
  if (status === 201) {
    finishRevision(Response.json({ ...study, version: 2 }));
    await screen.findByText('Versão 2');
    await waitFor(() => expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ version: 2, reference: expect.objectContaining({ scope: 'book', normalized: 'JON' }) })));
  } else {
    finishRevision(Response.json({ error: { code: 'STUDY_FREE_QUOTA', message: 'Controlled quota rejection' } }, { status }));
    await screen.findByText('Controlled quota rejection');
    expect(screen.getByText('Versão 1')).toBeVisible();
    expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ version: 1, reference: expect.objectContaining({ scope: 'book', normalized: 'JON' }) }));
  }
  expect(writes).toHaveLength(1);
});
