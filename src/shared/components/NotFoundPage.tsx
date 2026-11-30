import { Button, Card } from '@heroui/react';
import { ArrowLeft, Compass, Home } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';

export function NotFoundPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isAdmin } = useAuth();

  const homePath = !isAuthenticated ? '/login' : isAdmin ? '/admin' : '/dashboard';
  const homeLabel = !isAuthenticated ? 'Ir al inicio de sesión' : isAdmin ? 'Ir al panel admin' : 'Ir a mi inicio';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 py-12 text-[var(--foreground)]">
      <Card className="w-full max-w-md border border-[var(--border)] bg-[var(--surface)] shadow-md">
        <Card.Content className="flex flex-col items-center space-y-5 p-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFC93C] text-[#2B2D31] shadow-sm">
            <Compass className="h-8 w-8" />
          </div>

          <div className="space-y-1.5">
            <span className="inline-block rounded-full bg-[#FFC93C]/20 px-3 py-0.5 font-mono text-xs font-bold tracking-wider text-[#2B2D31] dark:text-[#FFC93C]">
              ERROR 404
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Página no encontrada</h1>
            <p className="text-sm text-[var(--muted)]">
              La ruta que solicitaste no existe o fue movida dentro de GestoPago.
            </p>
          </div>

          <code className="w-full truncate rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-2 font-mono text-xs text-[var(--muted)]">
            {location.pathname}
          </code>

          <div className="flex w-full flex-col gap-2.5 pt-1 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              fullWidth
              onPress={() => navigate(-1)}
            >
              <ArrowLeft className="h-4 w-4" />
              Volver atrás
            </Button>
            <Button
              type="button"
              variant="primary"
              fullWidth
              onPress={() => navigate(homePath, { replace: true })}
            >
              <Home className="h-4 w-4" />
              {homeLabel}
            </Button>
          </div>
        </Card.Content>
      </Card>
    </div>
  );
}
