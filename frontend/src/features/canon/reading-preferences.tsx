import { Type, Maximize2, Minimize2 } from 'lucide-react';
import { Button } from '../../shared/ui/button';

export type FontSizeOption = 'sm' | 'md' | 'lg' | 'xl';
export type ReaderWidthOption = 'compact' | 'normal' | 'wide';

export interface ReadingPreferencesProps {
  fontSize: FontSizeOption;
  onFontSizeChange: (size: FontSizeOption) => void;
  readerWidth: ReaderWidthOption;
  onReaderWidthChange: (width: ReaderWidthOption) => void;
  isFocusMode: boolean;
  onToggleFocusMode: () => void;
}

export function ReadingPreferences({
  fontSize,
  onFontSizeChange,
  readerWidth,
  onReaderWidthChange,
  isFocusMode,
  onToggleFocusMode,
}: ReadingPreferencesProps) {
  const fontSizes: FontSizeOption[] = ['sm', 'md', 'lg', 'xl'];
  const fontLabels: Record<FontSizeOption, string> = { sm: 'Pequeno', md: 'Médio', lg: 'Grande', xl: 'Muito grande' };
  const widths: Array<{ id: ReaderWidthOption; label: string }> = [
    { id: 'compact', label: 'Estreito' },
    { id: 'normal', label: 'Padrão' },
    { id: 'wide', label: 'Amplo' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-[0.75rem] text-[0.8rem] font-ui text-[var(--foreground-muted)]">
      {/* Seletor de Tamanho de Fonte */}
      <div className="flex items-center gap-[0.25rem] bg-[var(--surface-muted)] p-[0.2rem] rounded-[var(--radius-md)] border border-[var(--border)]">
        <Type className="w-[0.85rem] h-[0.85rem] ml-[0.35rem] text-[var(--foreground-muted)]" />
        {fontSizes.map((size) => (
          <button
            key={size}
            onClick={() => onFontSizeChange(size)}
            aria-pressed={fontSize === size}
            aria-label={`Texto ${fontLabels[size].toLowerCase()}`}
            title={fontLabels[size]}
            className="px-[0.5rem] py-[0.15rem] rounded-[var(--radius-sm)] text-[0.75rem] font-medium transition-colors cursor-pointer text-[var(--foreground-muted)] hover:text-[var(--foreground)] aria-pressed:bg-[var(--surface)] aria-pressed:text-[var(--foreground)] aria-pressed:shadow-xs aria-pressed:font-semibold"
          >
            <span aria-hidden="true" style={{ fontSize: { sm: '0.75rem', md: '0.875rem', lg: '1rem', xl: '1.125rem' }[size] }}>A</span>
          </button>
        ))}
      </div>

      {/* Seletor de Largura da Linha */}
      <div className="hidden sm:flex items-center gap-[0.25rem] bg-[var(--surface-muted)] p-[0.2rem] rounded-[var(--radius-md)] border border-[var(--border)]">
        {widths.map((w) => (
          <button
            key={w.id}
            onClick={() => onReaderWidthChange(w.id)}
            aria-pressed={readerWidth === w.id}
            className="px-[0.5rem] py-[0.15rem] rounded-[var(--radius-sm)] text-[0.75rem] font-medium transition-colors cursor-pointer text-[var(--foreground-muted)] hover:text-[var(--foreground)] aria-pressed:bg-[var(--surface)] aria-pressed:text-[var(--foreground)] aria-pressed:shadow-xs aria-pressed:font-semibold"
          >
            {w.label}
          </button>
        ))}
      </div>

      {/* Modo Foco / Zen */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onToggleFocusMode}
        aria-label={isFocusMode ? 'Restaurar interface' : 'Modo de leitura'}
        title={isFocusMode ? 'Restaurar interface (Esc)' : 'Modo de leitura'}
        className="h-[1.9rem] px-[0.6rem] gap-[0.35rem] text-[0.75rem]"
      >
        {isFocusMode ? (
          <>
            <Minimize2 className="w-[0.85rem] h-[0.85rem]" />
            <span className="hidden sm:inline">Restaurar interface</span>
          </>
        ) : (
          <>
            <Maximize2 className="w-[0.85rem] h-[0.85rem]" />
            <span className="hidden sm:inline">Modo de leitura</span>
          </>
        )}
      </Button>
    </div>
  );
}
