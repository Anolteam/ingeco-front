import type { ReactNode } from 'react';
import { ArrowRight, Navigation } from 'lucide-react';
import { FIGMA_ASSETS } from '../../assets/figma';
import type { PrimaryTabId } from '../layout/navigation';
import { Button } from '../ui';

export interface DesktopHeroBannerProps {
  onNavigateTab: (tab: PrimaryTabId) => void;
  searchSlot?: ReactNode;
}

/**
 * Presentation banner matching Figma "PC - Accueil" shown on desktop viewports (>= 1024px)
 * so mobile keeps an uncluttered, map-first main screen.
 */
export function DesktopHeroBanner({ onNavigateTab, searchSlot }: DesktopHeroBannerProps) {
  return (
    <section
      data-slot="desktop-hero-banner"
      aria-label="Présentation de l'initiative Ingeco Territoires"
      className="hidden lg:grid lg:grid-cols-12 lg:items-center lg:gap-10"
    >
      <div className="space-y-6 lg:col-span-7">
        <div className="space-y-3">
          <h2 className="text-4xl font-bold leading-tight tracking-tight text-ink xl:text-[42px]">
            Emploi, formation, aides et services près de chez vous
          </h2>
          <p className="max-w-2xl text-base leading-relaxed text-ink-muted">
            Un seul point d&apos;entrée pour les habitants de Seine-Saint-Denis, avec les
            partenaires de l&apos;insertion du territoire.
          </p>
        </div>

        {searchSlot}

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="cta" size="md" onClick={() => onNavigateTab('mobilite')}>
            <Navigation size={16} strokeWidth={1.75} aria-hidden="true" />
            Commander un trajet
          </Button>
          <Button variant="secondary" size="md" onClick={() => onNavigateTab('services')}>
            Explorer les services
            <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="lg:col-span-5">
        <div className="relative overflow-hidden rounded-[var(--radius-lg)] bg-surface-tint shadow-soft">
          <img
            src={FIGMA_ASSETS.authDesktopCard}
            alt="Habitants et territoire de Seine-Saint-Denis"
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
