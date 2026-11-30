import { Spinner } from '@heroui/react';

export function LoadingScreen({ message = 'Cargando...' }: { message?: string }) {
  return (
    <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-3 bg-[var(--background)] text-[var(--foreground)]">
      <Spinner color="accent" size="lg" />
      <p className="text-sm font-medium text-[var(--muted)]">{message}</p>
    </div>
  );
}
