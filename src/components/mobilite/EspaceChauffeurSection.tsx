import { Power } from 'lucide-react';
import type { ChauffeurMobiliteProfil, StatutActiviteChauffeur } from '../../types/mobilite';

export interface EspaceChauffeurSectionProps {
  profil: ChauffeurMobiliteProfil | null;
  pendingAction: boolean;
  onToggleDisponibilite: (
    statut: StatutActiviteChauffeur,
  ) => Promise<ChauffeurMobiliteProfil | undefined>;
}

/**
 * Minimal Uber Driver-style online/offline availability pill.
 */
export function EspaceChauffeurSection({
  profil,
  pendingAction,
  onToggleDisponibilite,
}: EspaceChauffeurSectionProps) {
  const isAvailable = (profil?.statut_activite ?? 'disponible') === 'disponible';

  return (
    <button
      type="button"
      disabled={pendingAction}
      aria-pressed={isAvailable}
      aria-label={
        isAvailable
          ? 'En ligne — passer hors ligne'
          : 'Hors ligne — passer en ligne'
      }
      onClick={() =>
        void onToggleDisponibilite(isAvailable ? 'hors_service' : 'disponible')
      }
      className={[
        'inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold',
        'transition-[background-color,border-color,color,opacity] duration-[var(--transition-duration)] ease-[var(--transition-easing)]',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
        'disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]',
        isAvailable
          ? 'border-brand bg-brand text-brand-ink'
          : 'border-border bg-surface-100 text-ink hover:bg-surface-200',
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={[
          'h-2.5 w-2.5 rounded-full',
          isAvailable ? 'bg-success' : 'bg-ink-muted',
        ].join(' ')}
      />
      <Power size={15} strokeWidth={1.75} aria-hidden="true" />
      <span>{isAvailable ? 'En ligne' : 'Hors ligne'}</span>
    </button>
  );
}
