import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../shared/hooks/use-theme';
import { SessionProvider } from '../shared/hooks/use-session';
import { AccountAccessProvider, AppShell } from '../shared/ui/shell';
import { useState } from 'react';
beforeEach(() => {
  localStorage.clear(); vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it('opens the contextual tools in an accessible dialog on a narrow viewport', () => {
  vi.stubGlobal('matchMedia', vi.fn((query: string) => ({ matches: query === '(max-width: 1023px)', addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  const close = vi.fn();
  render(wrap(<AppShell activeTab="reader" onTabChange={() => {}} isContextOpen onToggleContext={close} contextPanel={<p>Technical contextual tools</p>}>Technical reader</AppShell>));
  expect(screen.getByRole('dialog', { name: 'Painel de investigação' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' })); expect(close).toHaveBeenCalled();
});
const wrap = (view: React.ReactNode) => <ThemeProvider><SessionProvider><AccountAccessProvider>{view}</AccountAccessProvider></SessionProvider></ThemeProvider>;
it('names the mobile theme action in both themes and restores account focus to the menu launcher', async () => {
  render(wrap(<AppShell activeTab="reader" onTabChange={() => {}}>Reader</AppShell>));
  const launcher = screen.getByRole('button', { name: 'Abrir Menu' });
  fireEvent.click(launcher);
  const menu = screen.getByRole('button', { name: 'Conta e acesso' }).parentElement!;
  fireEvent.click(within(menu).getByRole('button', { name: 'Ativar Modo Claro' }));
  fireEvent.click(within(menu).getByRole('button', { name: 'Ativar Modo Escuro' }));
  fireEvent.click(within(menu).getByRole('button', { name: 'Conta e acesso' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  await vi.waitFor(() => expect(launcher).toHaveFocus());
});
it('reopens contextual tools on desktop after closing the mobile drawer', () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', vi.fn(() => media));
  function ResponsiveShell() {
    const [open, setOpen] = useState(true);
    return <AppShell activeTab="study" onTabChange={() => {}} isContextOpen={open} onToggleContext={() => setOpen(value => !value)} contextPanel={<p>Preserved study tools</p>}>Study content</AppShell>;
  }
  render(wrap(<ResponsiveShell />));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fechar' }));
  act(() => { media.matches = false; media.dispatchEvent(Object.assign(new Event('change'), { matches: false })); });
  expect(screen.queryByText('Preserved study tools')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reabrir assistente e anotações' }));
  expect(screen.getByText('Preserved study tools')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Reabrir assistente e anotações' })).not.toBeInTheDocument();
});
it('requires account controls to live outside the private application generation', () => {
  expect(() => render(<ThemeProvider><SessionProvider><AppShell activeTab="reader" onTabChange={() => {}}>Public</AppShell></SessionProvider></ThemeProvider>))
    .toThrow('AppShell requires AccountAccessProvider');
});
it('supports desktop/mobile navigation, account entry and both theme states', () => {
  const navigate = vi.fn();
  render(wrap(<AppShell activeTab="reader" onTabChange={navigate}>Technical public content</AppShell>));
  fireEvent.click(screen.getByRole('button', { name: 'Ativar Modo Claro' }));
  expect(screen.getByText('Modo Claro')).toBeInTheDocument();
  expect(document.documentElement).not.toHaveClass('dark');
  fireEvent.click(screen.getByRole('button', { name: 'Ativar Modo Escuro' }));
  expect(screen.getByText('Modo Escuro')).toBeInTheDocument();
  expect(document.documentElement).toHaveClass('dark');
  fireEvent.click(screen.getByRole('button', { name: 'Abrir Menu' }));
  fireEvent.click(screen.getAllByRole('button', { name: 'Fontes Históricas' }).at(-1)!);
  expect(navigate).toHaveBeenCalledWith('sources');
  expect(screen.queryByRole('button', { name: 'Fechar Menu' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Abrir Menu' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fechar Menu' }));
  fireEvent.click(screen.getByRole('button', { name: 'Abrir Menu' }));
  fireEvent.click(screen.getByRole('button', { name: 'Conta e acesso' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Fechar Menu' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
it('honors focus keyboard shortcuts and optional callbacks without intercepting ordinary keys', () => {
  const focus = vi.fn(), context = vi.fn();
  const { rerender } = render(wrap(<AppShell activeTab="reader" onTabChange={() => {}} onToggleFocusMode={focus} onToggleContext={context} contextPanel={<span>Context</span>}>Public</AppShell>));
  fireEvent.keyDown(window, { key: 'F' });
  fireEvent.keyDown(window, { key: 'F', ctrlKey: true });
  fireEvent.keyDown(window, { key: 'x', ctrlKey: true, shiftKey: true });
  fireEvent.keyDown(window, { key: 'Escape' }); expect(focus).not.toHaveBeenCalled();
  fireEvent.keyDown(window, { key: 'F', ctrlKey: true, shiftKey: true });
  fireEvent.keyDown(window, { key: 'f', metaKey: true, shiftKey: true }); expect(focus).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole('button', { name: 'Abrir Painel Contextual de IA' })); expect(context).toHaveBeenCalledTimes(1);
  rerender(wrap(<AppShell activeTab="study" onTabChange={() => {}} isFocusMode onToggleFocusMode={focus}>Focused</AppShell>));
  fireEvent.keyDown(window, { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: /Sair do Modo Foco/ })); expect(focus).toHaveBeenCalledTimes(4);
  rerender(wrap(<AppShell activeTab="history" onTabChange={() => {}}>No focus callback</AppShell>));
  fireEvent.keyDown(window, { key: 'f', ctrlKey: true, shiftKey: true }); expect(focus).toHaveBeenCalledTimes(4);
});
it('marks only the active desktop destination and provides a keyboard focus target for the skip link', () => {
  const { rerender } = render(wrap(<AppShell activeTab="reader" onTabChange={() => {}}>Public</AppShell>));
  const navigation = screen.getByRole('navigation', { name: 'Navegação Principal' });
  expect(within(navigation).getByRole('button', { name: 'Bíblia' })).toHaveAttribute('aria-current', 'page');
  expect(within(navigation).getByRole('button', { name: 'Fontes Históricas' })).not.toHaveAttribute('aria-current');
  expect(navigation.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1');
  expect(screen.queryByRole('button', { name: /Sair do Modo Foco/ })).not.toBeInTheDocument();
  rerender(wrap(<AppShell activeTab="sources" onTabChange={() => {}}>Sources</AppShell>));
  expect(within(navigation).getByRole('button', { name: 'Fontes Históricas' })).toHaveAttribute('aria-current', 'page');
  expect(within(navigation).getByRole('button', { name: 'Bíblia' })).not.toHaveAttribute('aria-current');
});
it('shows the contextual content by default and removes it when explicitly closed', () => {
  const { rerender } = render(wrap(<AppShell activeTab="reader" onTabChange={() => {}} contextPanel={<p>Contextual content</p>}>Public</AppShell>));
  expect(screen.getByText('Contextual content')).toBeInTheDocument();
  rerender(wrap(<AppShell activeTab="reader" onTabChange={() => {}} contextPanel={<p>Contextual content</p>} isContextOpen={false}>Public</AppShell>));
  expect(screen.queryByText('Contextual content')).not.toBeInTheDocument();
});
it('prevents the browser default only for the complete focus shortcut', () => {
  const focus = vi.fn(); render(wrap(<AppShell activeTab="reader" onTabChange={() => {}} onToggleFocusMode={focus}>Public</AppShell>));
  const shortcut = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, shiftKey: true, cancelable: true });
  expect(window.dispatchEvent(shortcut)).toBe(false); expect(focus).toHaveBeenCalledTimes(1);
  expect(window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, cancelable: true }))).toBe(true);
  expect(focus).toHaveBeenCalledTimes(1);
});

it('moves contextual tools between desktop and mobile after a real media change and releases its subscription', () => {
  const media = Object.assign(new EventTarget(), { matches: false });
  const remove = vi.spyOn(media, 'removeEventListener');
  vi.stubGlobal('matchMedia', vi.fn((query: string) => query === '(max-width: 1023px)' ? media : { matches: false }));
  const view = render(wrap(<AppShell activeTab="reader" onTabChange={() => {}} isContextOpen contextPanel={<p>Contextual resize tools</p>}>Reader</AppShell>));
  expect(within(screen.getByRole('complementary')).getByText('Contextual resize tools')).toBeInTheDocument();
  const change = (matches: boolean) => {
    media.matches = matches; const event = new Event('change'); Object.defineProperty(event, 'matches', { value: matches });
    act(() => { media.dispatchEvent(event); });
  };
  change(true); expect(within(screen.getByRole('dialog')).getByText('Contextual resize tools')).toBeInTheDocument();
  change(false); expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(within(screen.getByRole('complementary')).getByText('Contextual resize tools')).toBeInTheDocument();
  view.unmount(); expect(remove).toHaveBeenCalledWith('change', expect.any(Function));
});
