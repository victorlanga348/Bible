import React, { createContext, useContext, useCallback, useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Compass,
  Library,
  Clock,
  MessageCircle,
  PanelRightOpen,
  Sun,
  Moon,
  KeyRound,
  Menu,
  X,
  ChevronRight,
  Minimize2,
} from 'lucide-react';
import { useTheme } from '../hooks/use-theme';
import { useSession } from '../hooks/use-session';
import { Button } from './button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from './dialog';
import { GoogleSignIn } from '../auth/google-sign-in';
import { PasswordSignIn } from '../auth/password-sign-in';

export type NavTab = 'reader' | 'study' | 'assistant' | 'sources' | 'history';

const AccountAccessContext = createContext<((returnFocusId: string) => void) | null>(null);

function useAccountAccess() {
  const openAccount = useContext(AccountAccessContext);
  if (!openAccount) throw new Error('AppShell requires AccountAccessProvider');
  return openAccount;
}

// A page can offer account access directly; isolated component previews may
// intentionally render outside the application shell.
export function AccountAccessButton() {
  const openAccount = useContext(AccountAccessContext);
  const id = React.useId();
  if (!openAccount) return null;
  return <Button id={id} onClick={() => openAccount(id)}>Entrar na conta</Button>;
}

// Access feedback survives replacement of the private UI/cache generation.
export function AccountAccessProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, clearSession } = useSession();
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const returnFocusId = useRef('account-access-trigger');
  const closeAuth = useCallback(() => {
    setAuthDialogOpen(false);
  }, []);
  const openAuth = useCallback((triggerId: string) => {
    returnFocusId.current = triggerId;
    setAuthDialogOpen(true);
  }, []);

  return <AccountAccessContext.Provider value={openAuth}>
    {children}
    <Dialog open={authDialogOpen} onOpenChange={setAuthDialogOpen}>
      <DialogContent onCloseAutoFocus={event => {
        event.preventDefault();
        // A session change can replace the shell; resolve its current button.
        const target = document.getElementById(returnFocusId.current) ?? document.getElementById('main-content');
        target?.focus();
      }}>
        <DialogHeader>
          <DialogTitle>{isAuthenticated ? 'A tua conta' : 'Entrar na conta'}</DialogTitle>
          <DialogDescription>
            {isAuthenticated ? 'A sessão termina ao fechar esta página ou ao sair da conta.' : 'Guarda os teus estudos, anotações e favoritos.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-[1rem] py-[0.5rem]">
          {authDialogOpen && !isAuthenticated && <PasswordSignIn onAccess={closeAuth} />}
          {!isAuthenticated && <p className="border-t border-[var(--border)] pt-[1rem] text-[0.8rem] text-[var(--foreground-muted)]">Ou entra com Google</p>}
          {authDialogOpen && !isAuthenticated && <GoogleSignIn onAccess={closeAuth} />}
        </div>
        {isAuthenticated && <DialogFooter>
          <Button variant="ghost" onClick={() => { clearSession(); closeAuth(); }}>Sair da conta</Button>
        </DialogFooter>}
      </DialogContent>
    </Dialog>
  </AccountAccessContext.Provider>;
}

interface ShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  children: React.ReactNode;
  contextPanel?: React.ReactNode;
  isContextOpen?: boolean;
  onToggleContext?: () => void;
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
}

export function AppShell({
  activeTab,
  onTabChange,
  children,
  contextPanel,
  isContextOpen = true,
  onToggleContext,
  isFocusMode = false,
  onToggleFocusMode,
}: ShellProps) {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, status } = useSession();
  const openAccount = useAccountAccess();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023px)');
    const changed = (event: MediaQueryListEvent) => setNarrow(event.matches);
    media.addEventListener?.('change', changed);
    return () => media.removeEventListener?.('change', changed);
  }, []);

  // Atalhos de teclado para acessibilidade e navegação fluida
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape: sai do modo foco se ativo
      if (e.key === 'Escape' && isFocusMode && onToggleFocusMode) {
        onToggleFocusMode();
      }
      // Ctrl+Shift+F: alternar modo foco
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'F' || e.key === 'f')) {
        e.preventDefault();
        onToggleFocusMode?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFocusMode, onToggleFocusMode]);

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'reader', label: 'Bíblia', icon: <BookOpen className="w-[1.125rem] h-[1.125rem]" /> },
    { id: 'study', label: 'Estudar', icon: <Compass className="w-[1.125rem] h-[1.125rem]" /> },
    { id: 'assistant', label: 'Assistente', icon: <MessageCircle className="w-[1.125rem] h-[1.125rem]" /> },
    { id: 'sources', label: 'Fontes históricas', icon: <Library className="w-[1.125rem] h-[1.125rem]" /> },
    { id: 'history', label: 'Meus estudos', icon: <Clock className="w-[1.125rem] h-[1.125rem]" /> },
  ];

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--background)] text-[var(--foreground)] relative">
      {/* Skip to Main Content Link (Acessibilidade WCAG 2.2) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-[1rem] focus:left-[1rem] z-50 px-[1rem] py-[0.5rem] bg-[var(--accent)] text-[var(--accent-foreground)] rounded-[var(--radius-md)] text-[0.85rem] font-ui shadow-lg outline-none"
      >
        Ir para o conteúdo principal
      </a>

      {/* 1. Região Esquerda — Navegação Desktop (Oculta em Modo Foco) */}
      {!isFocusMode && (
        <aside
          role="navigation"
          aria-label="Navegação Principal"
          className="hidden lg:flex flex-col w-[14rem] shrink-0 border-r border-[var(--border)] bg-[var(--surface)] p-[1rem] justify-between overflow-y-auto z-20"
        >
          <div className="space-y-[1.5rem]">
            {/* Logo e Identidade */}
            <div className="flex items-center gap-[0.75rem] px-[0.5rem] py-[0.25rem]">
              <div className="flex items-center justify-center w-[2rem] h-[2rem] rounded-[var(--radius-md)] bg-[var(--accent)] text-[var(--accent-foreground)] font-serif font-bold text-[1.125rem]">
                <BookOpen className="size-[1.25rem]" aria-hidden="true" />
              </div>
              <div>
                <span className="font-editorial-heading font-semibold text-[1.05rem] tracking-tight block leading-tight text-[var(--foreground)]">
                  Bíblia App
                </span>
                <span className="text-[0.7rem] text-[var(--foreground-muted)] tracking-wide uppercase font-medium">
                  Leitura e estudo
                </span>
              </div>
            </div>

            {/* Menus de Navegação */}
            <nav className="space-y-[0.35rem]">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center justify-between px-[0.875rem] py-[0.625rem] rounded-[var(--radius-md)] text-[0.875rem] font-medium font-ui transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-[var(--surface-muted)] text-[var(--foreground)] font-semibold shadow-xs'
                        : 'text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)]/60 hover:text-[var(--foreground)]'
                    }`}
                  >
                    <div className="flex items-center gap-[0.75rem]">
                      <span className={active ? 'text-[var(--accent)]' : 'text-current'}>{item.icon}</span>
                      {item.label}
                    </div>
                    {active && <ChevronRight className="w-[0.9rem] h-[0.9rem] text-[var(--accent)]" />}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Rodapé da Sidebar: Sessão & Tema */}
          <div className="space-y-[0.75rem] pt-[1rem] border-t border-[var(--border)]">
            {/* Estado de Sessão */}
            <div className="flex items-center justify-between px-[0.5rem]">
              <div className="flex items-center gap-[0.5rem]">
                <span
                  className={`w-[0.5rem] h-[0.5rem] rounded-full ${
                    isAuthenticated ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span className="text-[0.75rem] text-[var(--foreground-muted)] font-ui">
                  {isAuthenticated ? 'Conta ligada' : status === 'validating' ? 'A confirmar acesso…' : 'Leitura livre'}
                </span>
              </div>
              <button
                id="account-access-trigger"
                onClick={() => openAccount('account-access-trigger')}
                aria-label={isAuthenticated ? 'Gerir conta' : 'Entrar na conta'}
                title={isAuthenticated ? 'Gerir conta' : 'Entrar na conta'}
                className="min-w-[2.75rem] min-h-[2.75rem] flex items-center justify-center text-[var(--foreground-muted)] hover:text-[var(--foreground)] rounded-[var(--radius-sm)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <KeyRound className="w-[0.95rem] h-[0.95rem]" />
              </button>
            </div>

            {/* Toggle de Tema */}
            <div className="flex items-center justify-between px-[0.5rem]">
              <span className="text-[0.75rem] text-[var(--foreground-muted)] font-ui">
                {theme === 'dark' ? 'Modo Escuro' : 'Modo Claro'}
              </span>
              <button
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
                className="min-w-[2.75rem] min-h-[2.75rem] flex items-center justify-center rounded-[var(--radius-md)] text-[var(--foreground-muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] cursor-pointer transition-colors"
              >
                {theme === 'dark' ? (
                  <Sun className="w-[1rem] h-[1rem]" />
                ) : (
                  <Moon className="w-[1rem] h-[1rem]" />
                )}
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* 2. Região Central & Superior (Mobile Header + Conteúdo) */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        {isFocusMode && onToggleFocusMode && (
          <header className="flex shrink-0 justify-end border-b border-[var(--border)] bg-[var(--surface)] px-[1rem] py-[0.5rem]">
            <button
              onClick={onToggleFocusMode}
              title="Sair do modo de leitura (Esc)"
              className="flex max-w-full items-center gap-[0.35rem] px-[0.75rem] py-[0.4rem] rounded-[var(--radius-md)] text-[var(--foreground)] border border-[var(--border)] text-[0.8rem] font-ui hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <Minimize2 className="w-[0.9rem] h-[0.9rem] shrink-0" aria-hidden="true" />
              <span>Sair do modo de leitura</span>
            </button>
          </header>
        )}
        {/* Top Header Mobile (Oculto em Modo Foco) */}
        {!isFocusMode && (
          <header className="lg:hidden flex items-center justify-between px-[1rem] py-[0.75rem] border-b border-[var(--border)] bg-[var(--surface)] z-30">
            <div className="flex items-center gap-[0.5rem]">
              <div className="w-[1.75rem] h-[1.75rem] rounded-[var(--radius-sm)] bg-[var(--accent)] text-[var(--accent-foreground)] font-serif font-bold text-[0.9rem] flex items-center justify-center">
                <BookOpen className="size-[1.125rem]" aria-hidden="true" />
              </div>
              <span className="font-editorial-heading font-semibold text-[1rem]">Bíblia App</span>
            </div>
            <div className="flex items-center gap-[0.5rem]">
              {onToggleContext && (
                <button
                  onClick={onToggleContext}
                  aria-label="Ferramentas do estudo"
                  className="min-w-[2.75rem] min-h-[2.75rem] flex items-center justify-center rounded-[var(--radius-md)] text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)]"
                >
                  <PanelRightOpen className="w-[1.125rem] h-[1.125rem] text-[var(--accent)]" />
                </button>
              )}
              <button
                id="mobile-navigation-toggle"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? 'Fechar Menu' : 'Abrir Menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation"
                className="min-w-[2.75rem] min-h-[2.75rem] flex items-center justify-center rounded-[var(--radius-md)] text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)]"
              >
                {mobileMenuOpen ? <X className="w-[1.25rem] h-[1.25rem]" /> : <Menu className="w-[1.25rem] h-[1.25rem]" />}
              </button>
            </div>
          </header>
        )}

        {/* Menu Dropdown Mobile */}
        {mobileMenuOpen && !isFocusMode && (
          <div id="mobile-navigation" className="lg:hidden max-h-[calc(100dvh-5rem)] overflow-y-auto border-b border-[var(--border)] bg-[var(--surface)] px-[1rem] py-[0.75rem] space-y-[0.5rem] z-20">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onTabChange(item.id);
                  setMobileMenuOpen(false);
                }}
                aria-current={activeTab === item.id ? 'page' : undefined}
                className={`w-full flex items-center gap-[0.75rem] px-[0.75rem] py-[0.5rem] rounded-[var(--radius-md)] text-[0.875rem] font-ui ${
                  activeTab === item.id
                    ? 'bg-[var(--surface-muted)] text-[var(--foreground)] font-semibold'
                    : 'text-[var(--foreground-muted)]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
            <div className="pt-[0.5rem] border-t border-[var(--border)] flex justify-between items-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAccount('mobile-navigation-toggle');
                }}
              >
                <KeyRound className="w-[0.85rem] h-[0.85rem]" />
                Conta e acesso
              </Button>
              <button
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
                className="min-w-[2.75rem] min-h-[2.75rem] flex items-center justify-center rounded-[var(--radius-md)] text-[var(--foreground-muted)]"
              >
                {theme === 'dark' ? <Sun className="w-[1rem] h-[1rem]" /> : <Moon className="w-[1rem] h-[1rem]" />}
              </button>
            </div>
          </div>
        )}

        {/* Área Principal de Conteúdo e Painel Contextual */}
        <div className="flex flex-1 min-w-0 h-full overflow-hidden">
          {/* Palco Central (Leitor / Estudo / Fontes) */}
          <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 min-h-0 h-full overflow-y-auto scroll-pt-[4.25rem] [overflow-wrap:anywhere]">
            {!narrow && contextPanel && !isFocusMode && onToggleContext && (
              <div className="sticky top-0 z-10 flex justify-end bg-[var(--background)] px-[1.25rem] py-[0.75rem]">
                <Button variant="outline" size="sm" onClick={onToggleContext} aria-expanded={isContextOpen}>
                  {isContextOpen ? <X className="w-[1rem] h-[1rem]" aria-hidden="true" /> : <PanelRightOpen className="w-[1rem] h-[1rem]" aria-hidden="true" />}
                  {isContextOpen ? 'Fechar ferramentas do estudo' : 'Abrir ferramentas do estudo'}
                </Button>
              </div>
            )}
            {children}
          </main>

          {/* 3. Região Direita — Ferramentas do estudo (Oculto em Modo Foco) */}
          {contextPanel && isContextOpen && !isFocusMode && (
            <aside
              role="complementary"
              aria-label="Ferramentas do estudo"
              className="hidden lg:flex flex-col w-[min(30vw,24rem)] shrink-0 border-l border-[var(--border)] bg-[var(--surface)] h-full overflow-y-auto z-10"
            >
              {!narrow && contextPanel}
            </aside>
          )}
        </div>
      </div>

      {narrow && contextPanel && <Dialog open={isContextOpen && !isFocusMode} onOpenChange={open => { if (!open) onToggleContext?.(); }}>
        <DialogContent className="w-[min(96vw,32rem)] max-h-[90dvh] overflow-y-auto p-[1rem]">
          <DialogHeader><DialogTitle>Painel de investigação</DialogTitle><DialogDescription>Anotações e referências do estudo aberto.</DialogDescription></DialogHeader>
          {contextPanel}
        </DialogContent>
      </Dialog>}

    </div>
  );
}
