import { BackCircleButton, Card } from '../components/ui';
import type { PrimaryTabId, ServiceSubId } from '../components/layout/navigation';
import { DepannageView } from '../components/services/DepannageView';
import { EntrepreneuriatView } from '../components/services/EntrepreneuriatView';
import { FormationView } from '../components/services/FormationView';
import { JeunesseView } from '../components/services/JeunesseView';
import { NumeriqueView } from '../components/services/NumeriqueView';
import { SPACES_CATALOG } from '../components/services/spacesCatalog';
import type { TypeDemarche } from '../types/demarche';
import type { PointMobilite, UserGeoPosition } from '../types/mobilite';

export interface ServicesPageProps {
  activeService: ServiceSubId | null;
  onSelectService: (service: ServiceSubId | null) => void;
  onNavigateTab: (tab: PrimaryTabId) => void;
  onOpenProfileOrAuth: () => void;
  onSubmitDemarche: (
    type: TypeDemarche,
    labelLocal: string,
    referenceId?: number,
  ) => Promise<void>;
  userLocation?: UserGeoPosition | null;
  points?: PointMobilite[];
  onLocateUser?: () => void;
}

export function ServicesPage({
  activeService,
  onSelectService,
  onNavigateTab,
  onOpenProfileOrAuth,
  onSubmitDemarche,
  userLocation = null,
  points = [],
  onLocateUser,
}: ServicesPageProps) {
  if (activeService) {
    const activeSpace = SPACES_CATALOG.find((space) => space.serviceId === activeService);

    return (
      <section aria-label="Détail du service" className="space-y-5">
        <div className="flex items-center gap-3">
          <BackCircleButton label="Tous les espaces" onClick={() => onSelectService(null)} />
          <span className="text-sm font-medium text-ink-muted">Tous les espaces</span>
        </div>

        {activeSpace && (
          <Card surface="100" padding="md" className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-surface-tint p-2">
              <img
                src={activeSpace.image}
                alt={activeSpace.title}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="space-y-1 text-center sm:text-left">
              <h2 className="text-2xl font-bold tracking-tight text-ink">{activeSpace.title}</h2>
              <p className="text-sm text-ink-muted">{activeSpace.summary}</p>
            </div>
          </Card>
        )}

        {activeService === 'formation' && <FormationView onSubmitDemarche={onSubmitDemarche} />}
        {activeService === 'jeunesse' && <JeunesseView onSubmitDemarche={onSubmitDemarche} />}
        {activeService === 'numerique' && <NumeriqueView onSubmitDemarche={onSubmitDemarche} />}
        {activeService === 'depannage' && (
          <DepannageView
            onSubmitDemarche={onSubmitDemarche}
            userLocation={userLocation}
            points={points}
            onLocateUser={onLocateUser}
          />
        )}
        {activeService === 'entrepreneuriat' && (
          <EntrepreneuriatView onSubmitDemarche={onSubmitDemarche} />
        )}
      </section>
    );
  }

  return (
    <section aria-labelledby="services-heading" className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 id="services-heading" className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Espaces
        </h1>
        <button
          type="button"
          onClick={onOpenProfileOrAuth}
          className="text-sm font-medium text-brand hover:text-brand-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          Mon espace personnel
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {SPACES_CATALOG.map((space) => {
          const handleOpen = () => {
            if (space.serviceId) {
              onSelectService(space.serviceId);
            } else if (space.targetTab === 'profil') {
              onOpenProfileOrAuth();
            } else if (space.targetTab) {
              onNavigateTab(space.targetTab);
            }
          };

          return (
            <button
              key={space.id}
              type="button"
              onClick={handleOpen}
              className="group flex h-full flex-col justify-between rounded-[var(--card-radius)] bg-surface-100 p-4 text-left shadow-soft transition-transform duration-[var(--transition-duration)] hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              <div className="mb-3 flex aspect-square w-full items-center justify-center overflow-hidden rounded-[var(--radius-sm)] bg-surface-tint/60 p-2">
                <img
                  src={space.image}
                  alt=""
                  className="h-full w-full max-h-40 object-contain transition-transform duration-[var(--transition-duration)] group-hover:scale-[1.03]"
                />
              </div>
              <span className="text-sm font-medium leading-snug text-ink sm:text-base">
                {space.title}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
