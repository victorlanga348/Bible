import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { createQueryClient } from '../shared/api/query-client';
import { StudyView } from '../features/studies/study-view';
import { ToastProvider } from '../shared/ui/toast';

vi.mock('../shared/hooks/use-session', () => ({
  useSession: () => ({
    isAuthenticated: true,
    token: 'test-token',
    ownerId: 'owner-test',
    status: 'authenticated',
  }),
}));

const mockBooks = [
  { code: 'GEN', name: 'Gênesis', order: 1, chapterCount: 50 },
  { code: 'EXO', name: 'Êxodo', order: 2, chapterCount: 40 },
  { code: 'MAT', name: 'Mateus', order: 40, chapterCount: 28 },
];

const mockGen1Passage = {
  translationId: 'porbr2018',
  bookCode: 'GEN',
  chapter: 1,
  verses: Array.from({ length: 31 }, (_, i) => ({
    number: i + 1,
    text: `Versículo ${i + 1}`,
  })),
  attribution: 'BLIVRE',
  licenseUrl: 'https://creativecommons.org',
};

describe('StudyView - Structured Canonical Selector (S10-T008 / S10-T009)', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    queryClient = createQueryClient();
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const parsed = new URL(url);
      if (parsed.pathname === '/api/translations/porbr2018/books') {
        return Response.json({ books: mockBooks });
      }
      if (parsed.pathname.includes('/books/GEN/chapters/1/verses')) {
        return Response.json(mockGen1Passage);
      }
      return Response.json({ error: { code: 'NOT_FOUND', message: 'not found' } }, { status: 404 });
    }));
  });

  afterEach(() => {
    queryClient.clear();
    cleanup();
    vi.unstubAllGlobals();
  });

  it('preserves a manually typed reference while the catalogue and passage settle', async () => {
    render(<QueryClientProvider client={queryClient}><ToastProvider><StudyView /></ToastProvider></QueryClientProvider>);
    await screen.findByRole('option', { name: /Gênesis/ });
    const input = screen.getByRole('textbox', { name: 'Referência do estudo' });
    fireEvent.change(input, { target: { value: '' } });
    expect(input).toHaveValue('');
    for (const text of ['E', 'EX', 'EXO', 'EXO ', 'EXO 2', 'EXO 2:3-5']) {
      fireEvent.change(input, { target: { value: text } });
      expect(input).toHaveValue(text);
    }
    await waitFor(() => expect(input).toHaveValue('EXO 2:3-5'));
    expect(screen.getByRole('combobox', { name: 'Livro' })).toHaveValue('EXO');
    fireEvent.change(screen.getByRole('combobox', { name: 'Capítulo' }), { target: { value: '3' } });
    await waitFor(() => expect(input).toHaveValue('EXO 3:1'));
  });

  it('preserves a verse range opened from the reader after the chapter loads', async () => {
    render(<QueryClientProvider client={queryClient}><ToastProvider><StudyView initialReference="GEN 1:1-3" /></ToastProvider></QueryClientProvider>);
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Livro' })).toHaveTextContent('Gênesis'));
    await waitFor(() => expect(vi.mocked(fetch).mock.calls.some(([url]) => String(url).includes('/chapters/1/verses'))).toBe(true));
    expect(screen.getByRole('textbox', { name: 'Referência do estudo' })).toHaveValue('GEN 1:1-3');
  });

  it('resets chapter and verse when choosing another book after a manual reference', async () => {
    render(<QueryClientProvider client={queryClient}><ToastProvider><StudyView initialReference="GEN 3:7" /></ToastProvider></QueryClientProvider>);
    await screen.findByRole('option', { name: 'Êxodo' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Livro' }), { target: { value: 'EXO' } });
    expect(screen.getByRole('combobox', { name: 'Capítulo' })).toHaveValue('1');
    expect(screen.getByRole('combobox', { name: 'Versículo' })).toHaveValue('all');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Referência do estudo' })).toHaveValue('EXO 1:1'));
    expect(screen.getByRole('combobox', { name: 'Capítulo' }).querySelectorAll('option')).toHaveLength(41);
  });

  it('renders Livro, Capítulo, and Versículo select blocks with "Todos" option', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="GEN 1:1" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const bookSelect = await screen.findByRole('combobox', { name: /Livro/i });
    const chapterSelect = screen.getByRole('combobox', { name: /Capítulo/i });
    const verseSelect = screen.getByRole('combobox', { name: /Versículo/i });

    expect(bookSelect).toBeInTheDocument();
    expect(chapterSelect).toBeInTheDocument();
    expect(verseSelect).toBeInTheDocument();

    // Verify option 'Todos os capítulos' and 'Todos os versículos'
    expect(screen.getByRole('option', { name: /Todos os capítulos/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Todos os versículos/i })).toBeInTheDocument();
  });

  it('calculates full chapter reference when "Todos os versículos" is selected', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="GEN 1:1" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const verseSelect = await screen.findByRole('combobox', { name: /Versículo/i });
    fireEvent.change(verseSelect, { target: { value: 'all' } });

    await waitFor(() => {
      const refInput = screen.getByLabelText('Referência do estudo');
      expect(refInput).toHaveValue('GEN 1:1-31');
    });
  });

  it('displays "Livro completo" and sets reference to book code when "Todos os capítulos" is selected', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StudyView initialReference="GEN 1:1" />
        </ToastProvider>
      </QueryClientProvider>
    );

    const chapterSelect = await screen.findByRole('combobox', { name: /Capítulo/i });
    fireEvent.change(chapterSelect, { target: { value: 'all' } });

    await waitFor(() => {
      expect(screen.getByText(/Livro completo/i)).toBeInTheDocument();
      const refInput = screen.getByLabelText('Referência do estudo');
      expect(refInput).toHaveValue('GEN');
    });
  });

  it('locks verses to a single all-verses option when selecting every chapter', async () => {
    render(<QueryClientProvider client={queryClient}><ToastProvider><StudyView initialReference="GEN 1:7" /></ToastProvider></QueryClientProvider>);
    await screen.findByRole('option', { name: 'Versículo 31' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Capítulo' }), { target: { value: 'all' } });

    const verses = screen.getByRole('combobox', { name: 'Versículo' });
    expect(verses).toBeDisabled();
    expect(verses).toHaveValue('all');
    expect(verses.querySelectorAll('option')).toHaveLength(1);
    expect(verses).toHaveAccessibleDescription('Todos os versículos deste livro já estão incluídos.');
    expect(screen.getByLabelText('Referência do estudo')).toHaveValue('GEN');
  });

  it('keeps the same verse lock when opening with a whole-book reference', async () => {
    render(<QueryClientProvider client={queryClient}><ToastProvider><StudyView initialReference="GEN" /></ToastProvider></QueryClientProvider>);
    await screen.findByRole('option', { name: /Gênesis/ });

    const verses = screen.getByRole('combobox', { name: 'Versículo' });
    expect(verses).toBeDisabled();
    expect(verses).toHaveValue('all');
    expect(verses).toHaveAccessibleDescription('Todos os versículos deste livro já estão incluídos.');
  });

  it('restores individual verses when returning from the whole book to a chapter', async () => {
    render(<QueryClientProvider client={queryClient}><ToastProvider><StudyView initialReference="GEN 1:7" /></ToastProvider></QueryClientProvider>);
    await screen.findByRole('option', { name: 'Versículo 31' });
    const chapter = screen.getByRole('combobox', { name: 'Capítulo' });
    fireEvent.change(chapter, { target: { value: 'all' } });
    expect(screen.getByRole('combobox', { name: 'Versículo' })).toBeDisabled();
    fireEvent.change(chapter, { target: { value: '1' } });

    const verses = screen.getByRole('combobox', { name: 'Versículo' });
    expect(verses).toBeEnabled();
    expect(verses).toHaveValue('all');
    expect(verses).not.toHaveAccessibleDescription();
    fireEvent.change(verses, { target: { value: '7' } });
    expect(verses).toHaveValue('7');
    expect(screen.getByLabelText('Referência do estudo')).toHaveValue('GEN 1:7');
  });
});
