import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ReaderView } from '../features/canon/reader-view';
import { ToastProvider } from '../shared/ui/toast';
import { reference, studyFixture } from './workflow-fixtures';
import { ReadingPreferences } from '../features/canon/reading-preferences';

// HTTP double with authentic verse excerpts copied from admitted porbr2018 test fixtures.
const john = [
  { number: 16, text: 'Porque Deus amou ao mundo de tal maneira, que deu o seu Filho unigênito; para que todo aquele que nele crê não pereça, mas tenha a vida eterna. ' },
  { number: 17, text: 'Porque Deus não mandou seu Filho ao mundo para que condenasse ao mundo; mas sim para que o mundo por ele fosse guardado; ' },
];
let failPassage = false, failSearch = false;
const clients: QueryClient[] = [];
beforeEach(() => {
  failPassage = false; failSearch = false;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const path = new URL(url).pathname;
    // Catalogue metadata copied from admitted backend/data/biblical-canon/porbr2018/inventory.json.
    if (path.endsWith('/books')) return Response.json({ books: [{ code: 'GEN', name: 'Gênesis', chapterCount: 50, order: 1 }, { code: 'EXO', name: 'Êxodo', chapterCount: 40, order: 2 }, { code: 'MAL', name: 'Malaquias', chapterCount: 4, order: 39 }, { code: 'MAT', name: 'Mateus', chapterCount: 28, order: 40 }, { code: 'JHN', name: 'João', chapterCount: 21, order: 43 }] });
    if (path.endsWith('/resolve')) return failSearch ? Response.json({ error: { code: 'INVALID_REFERENCE', message: 'Referência não reconhecida.' } }, { status: 400 }) : Response.json({ ...reference, bookCode: 'JHN', chapter: 3, fromVerse: 16, toVerse: 17, normalized: 'JHN 3:16-17' });
    if (failPassage) return Response.json({ error: { code: 'NOT_FOUND', message: 'Leitura indisponível.' } }, { status: 404 });
    const chapter = Number(path.match(/chapters\/(\d+)/)?.[1] ?? 1);
    const bookCode = path.includes('/JHN/') ? 'JHN' : 'GEN';
    return Response.json({ ...studyFixture().passage, chapter, bookCode,
      verses: bookCode === 'JHN' && chapter === 3 ? john : bookCode === 'GEN' && chapter === 1 ? studyFixture().passage.verses : [],
      previousChapter: chapter > 1 ? { bookCode, chapter: chapter - 1 } : null, nextChapter: { bookCode, chapter: chapter + 1 } });
  }));
});
afterEach(() => { cleanup(); clients.forEach(client => client.clear()); clients.length = 0; vi.unstubAllGlobals(); });
function mount(targetReference?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); clients.push(client);
  const study = vi.fn(), focus = vi.fn();
  render(<QueryClientProvider client={client}><ToastProvider><ReaderView targetReference={targetReference} onSelectPassageForStudy={study} onToggleFocusMode={focus} /></ToastProvider></QueryClientProvider>);
  return { study, focus };
}
it('changes books, chapters, next and previous using actual navigation metadata', async () => {
  mount(); await screen.findByRole('heading', { name: 'Gênesis 1' });
  expect(screen.getByTitle('Capítulo Anterior')).toBeDisabled();
  fireEvent.click(screen.getByTitle('Próximo Capítulo')); await screen.findByRole('heading', { name: 'Gênesis 2' });
  fireEvent.click(screen.getByTitle('Capítulo Anterior')); await screen.findByRole('heading', { name: 'Gênesis 1' });
  fireEvent.change(screen.getByLabelText('Livro'), { target: { value: 'JHN' } });
  await screen.findByRole('heading', { name: 'João 1' });
  fireEvent.change(screen.getByLabelText('Capítulo'), { target: { value: '3' } });
  await screen.findByRole('heading', { name: 'João 3' });
  expect(screen.getByText(john[0].text.trim())).toBeInTheDocument();
});
it('keeps the last Old Testament book and the first New Testament book in their own groups', async () => {
  mount(); await screen.findByRole('heading', { name: 'Gênesis 1' });
  const values = (name: string) => within(screen.getByRole('group', { name })).getAllByRole('option').map(option => (option as HTMLOptionElement).value);
  expect(values('Antigo Testamento')).toEqual(['GEN', 'EXO', 'MAL']);
  expect(values('Novo Testamento')).toEqual(['MAT', 'JHN']);
});
it('resets the chapter after changing books and offers the real inclusive chapter range', async () => {
  mount(); await screen.findByRole('heading', { name: 'Gênesis 1' });
  fireEvent.change(screen.getByLabelText('Livro'), { target: { value: 'JHN' } });
  fireEvent.change(await screen.findByLabelText('Capítulo'), { target: { value: '3' } });
  await screen.findByRole('heading', { name: 'João 3' });
  fireEvent.change(screen.getByLabelText('Livro'), { target: { value: 'GEN' } });
  await screen.findByRole('heading', { name: 'Gênesis 1' });
  const chapters = within(screen.getByLabelText('Capítulo')).getAllByRole('option');
  expect(chapters).toHaveLength(50); expect(chapters[0]).toHaveValue('1'); expect(chapters[49]).toHaveValue('50');
});
it('follows server navigation across book boundaries in both directions', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (url, options) => {
    const path = new URL(String(url)).pathname;
    if (path.includes('/GEN/chapters/50/')) return Response.json({ ...studyFixture().passage, verses: [], bookCode: 'GEN', chapter: 50, previousChapter: { bookCode: 'GEN', chapter: 49 }, nextChapter: { bookCode: 'EXO', chapter: 1 } });
    if (path.includes('/EXO/chapters/1/')) return Response.json({ ...studyFixture().passage, verses: [], bookCode: 'EXO', chapter: 1, previousChapter: { bookCode: 'GEN', chapter: 50 }, nextChapter: { bookCode: 'EXO', chapter: 2 } });
    return original(url, options);
  });
  mount(); await screen.findByRole('heading', { name: 'Gênesis 1' });
  fireEvent.change(screen.getByLabelText('Capítulo'), { target: { value: '50' } });
  await screen.findByRole('heading', { name: 'Gênesis 50' });
  fireEvent.click(screen.getByTitle('Próximo Capítulo')); await screen.findByRole('heading', { name: 'Êxodo 1' });
  fireEvent.click(screen.getByTitle('Capítulo Anterior')); await screen.findByRole('heading', { name: 'Gênesis 50' });
});
it('shows pending external resolution and selects every verse of the resulting range', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!;
  let resolve!: (response: Response) => void;
  vi.mocked(fetch).mockImplementation((url, options) => String(url).endsWith('/references/resolve') ? new Promise<Response>(done => { resolve = done; }) : original(url, options));
  mount('JHN 3:16-17'); expect(screen.getByRole('status')).toHaveTextContent('A abrir a passagem…');
  await waitFor(() => expect(resolve).toBeDefined());
  await act(async () => resolve(Response.json({ ...reference, bookCode: 'JHN', chapter: 3, fromVerse: 16, toVerse: 17, normalized: 'JHN 3:16-17' })));
  await screen.findByRole('heading', { name: 'João 3' });
  expect(screen.getByRole('button', { name: /Versículo 16/ })).toHaveAttribute('aria-pressed', 'true');
  const second = screen.getByRole('button', { name: /Versículo 17/ });
  expect(second).toHaveAttribute('aria-pressed', 'true');
  const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
  fireEvent(second, event); expect(event.defaultPrevented).toBe(true);
  expect(second).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(screen.getByRole('button', { name: 'Copiar' }));
  await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith(`João 3:16\n16. ${john[0].text}\n(Bíblia Livre — porbr2018)`));
});
it('resolves a range, copies its authentic text with attribution, and studies the chosen verses', async () => {
  const { study } = mount(); await screen.findByRole('heading', { name: 'Gênesis 1' });
  const search = screen.getByPlaceholderText(/Ir para passagem/);
  fireEvent.change(search, { target: { value: ' Jo 3:16-17 ' } }); fireEvent.submit(search.closest('form')!);
  await screen.findByRole('heading', { name: 'João 3' });
  expect(screen.getByText('2 versículos selecionados')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Copiar' }));
  await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining(john[0].text)));
  expect(vi.mocked(navigator.clipboard.writeText).mock.calls[0][0]).toContain('Bíblia Livre');
  expect(vi.mocked(navigator.clipboard.writeText).mock.calls[0][0]).toBe(`João 3:16,17\n16. ${john[0].text}\n17. ${john[1].text}\n(Bíblia Livre — porbr2018)`);
  await screen.findByText('Versículos copiados com a referência.');
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 2050)); });
  expect(screen.getByRole('button', { name: 'Copiar' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Estudar passagem' })); expect(study).toHaveBeenCalledWith('JHN 3:16-17');
  fireEvent.keyDown(screen.getByRole('button', { name: /Versículo 16/ }), { key: ' ' });
  fireEvent.click(screen.getByRole('button', { name: 'Estudar passagem' })); expect(study).toHaveBeenLastCalledWith('JHN 3:17');
  expect(search).toHaveValue('');
});
it('supports a single resolved verse, chapter-only searches and stable sorted selections', async () => {
  const original = vi.mocked(fetch).getMockImplementation()!; let bounds: { fromVerse?: number; toVerse?: number } = { fromVerse: 17 };
  vi.mocked(fetch).mockImplementation(async (url, options) => String(url).endsWith('/references/resolve')
    ? Response.json({ translationId: 'porbr2018', bookCode: 'JHN', chapter: 3, normalized: 'JHN 3:17', ...bounds }) : original(url, options));
  const { study } = mount(); await screen.findByRole('heading', { name: 'Gênesis 1' });
  const search = screen.getByPlaceholderText(/Ir para passagem/);
  const resolve = () => { fireEvent.change(search, { target: { value: 'Jo 3:17' } }); fireEvent.submit(search.closest('form')!); };
  resolve(); await screen.findByText('1 versículo selecionado');
  fireEvent.click(await screen.findByRole('button', { name: /Versículo 16/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Estudar passagem' })); expect(study).toHaveBeenLastCalledWith('JHN 3:16-17');
  bounds = {}; resolve(); await waitFor(() => expect(screen.queryByText(/versículos? selecionad/)).not.toBeInTheDocument());
  expect(screen.queryByRole('button', { name: 'Copiar' })).not.toBeInTheDocument();
  const first = screen.getByRole('button', { name: /Versículo 16/ });
  fireEvent.keyDown(first, { key: 'a' }); expect(first).toHaveAttribute('aria-pressed', 'false');
});
it('offers restoring the reader when focus mode is already enabled', () => {
  const toggle = vi.fn(); render(<ReadingPreferences fontSize="md" readerWidth="normal" isFocusMode onToggleFocusMode={toggle} onFontSizeChange={vi.fn()} onReaderWidthChange={vi.fn()} />);
  fireEvent.click(screen.getByTitle('Restaurar interface (Esc)')); expect(toggle).toHaveBeenCalledOnce();
  expect(screen.getByText('Restaurar interface')).toBeInTheDocument(); expect(screen.queryByText('Modo de leitura')).not.toBeInTheDocument();
});
it('ignores blank search and recovers from invalid references without changing passage', async () => {
  mount(); await screen.findByRole('heading', { name: 'Gênesis 1' });
  const search = screen.getByPlaceholderText(/Ir para passagem/);
  fireEvent.submit(search.closest('form')!);
  expect(vi.mocked(fetch).mock.calls.some(([url]) => String(url).includes('/references/resolve'))).toBe(false);
  failSearch = true; fireEvent.change(search, { target: { value: 'invalid technical input' } }); fireEvent.submit(search.closest('form')!);
  await screen.findByText('Referência inválida'); expect(search).toHaveValue('invalid technical input');
  expect(screen.getByRole('heading', { name: 'Gênesis 1' })).toBeInTheDocument();
  failSearch = false; fireEvent.submit(search.closest('form')!); await screen.findByRole('heading', { name: 'João 3' });
});
it('changes reading size and width without losing selection and exposes focus action', async () => {
  const { focus } = mount(); await screen.findByRole('heading', { name: 'Gênesis 1' });
  const verse = screen.getByRole('button', { name: /Versículo 1/ }); fireEvent.click(verse);
  for (const size of ['Texto pequeno', 'Texto grande', 'Texto muito grande', 'Texto médio']) fireEvent.click(screen.getByRole('button', { name: size }));
  for (const width of ['Estreito', 'Amplo', 'Padrão']) fireEvent.click(screen.getByRole('button', { name: width }));
  expect(verse).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByTitle('Modo de leitura')); expect(focus).toHaveBeenCalledOnce();
});
it('reports API read errors instead of rendering invented scripture', async () => {
  failPassage = true; mount(); await screen.findByText('Não foi possível carregar a passagem');
  expect(screen.getByText('Verifica a ligação e tenta novamente.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Versículo 1/ })).not.toBeInTheDocument();
});
it('recovers from a failed chapter load without reloading the application', async () => {
  failPassage = true; mount();
  const retry = await screen.findByRole('button', { name: 'Tentar carregar passagem' });
  expect(screen.getByRole('alert')).toBeInTheDocument();
  failPassage = false; fireEvent.click(retry);
  await screen.findByRole('heading', { name: 'Gênesis 1' });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('lets a cross-reference navigation recover after reference resolution fails', async () => {
  failSearch = true; mount('JHN 3:16-17'); const retry = await screen.findByRole('button', { name: 'Tentar novamente' });
  expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  failSearch = false; fireEvent.click(retry); await screen.findByRole('heading', { name: 'João 3' });
  expect(screen.getByText('2 versículos selecionados')).toBeInTheDocument();
});
