import { Button } from '@heroui/react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/core/theme/ThemeContext';

export function ThemeToggleButton({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      isIconOnly={compact}
      onPress={toggleTheme}
      aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      className="border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)]"
    >
      {isDark ? <Sun className="h-4 w-4 text-[#FFC93C]" /> : <Moon className="h-4 w-4 text-[#2B2D31]" />}
      {!compact && <span className="hidden sm:inline">{isDark ? 'Claro' : 'Oscuro'}</span>}
    </Button>
  );
}
