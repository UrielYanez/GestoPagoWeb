import { Card } from '@heroui/react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Card className="border border-dashed border-[var(--border)] bg-[var(--surface)]">
      <Card.Content className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        {icon && <div className="rounded-full bg-[var(--surface-secondary)] p-3 text-[var(--muted)]">{icon}</div>}
        <h3 className="text-base font-semibold text-[var(--foreground)]">{title}</h3>
        <p className="max-w-md text-sm text-[var(--muted)]">{description}</p>
        {action && <div className="mt-2">{action}</div>}
      </Card.Content>
    </Card>
  );
}
