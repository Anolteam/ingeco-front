import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card } from './Card';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <Card surface="200" padding="lg" className="text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface-300 text-brand">
        <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h3 className="typo-h3 mt-3 text-ink">{title}</h3>
      <p className="typo-body-small mx-auto mt-1 max-w-md text-ink-muted">{description}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </Card>
  );
}
