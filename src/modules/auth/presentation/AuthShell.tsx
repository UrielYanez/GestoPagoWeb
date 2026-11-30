import type { ReactNode } from 'react';
import { ThemeToggleButton } from '@/shared/components/ThemeToggleButton';

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)]">
      <div className="mx-auto flex max-w-4xl items-center justify-between pb-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFC93C] text-base font-black text-[#2B2D31] shadow-sm">
            GP
          </span>
          <div>
            <p className="text-lg font-bold leading-none">GestoPago</p>
            <p className="text-xs text-[var(--muted)]">Plataforma Financiera y Pagos de Servicios</p>
          </div>
        </div>
        <ThemeToggleButton />
      </div>

      <div className="mx-auto w-full max-w-xl">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
