import {
  ArrowLeft,
  Bookmark,
  ClipboardList,
  LogOut,
  Navigation,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ListRowCard,
  SectionHeader,
} from '../components/ui';
import {
  STATUT_DEMARCHE_LABELS,
  TYPE_DEMARCHE_LABELS,
  type DemarcheEntry,
} from '../hooks/useDemarches';
import type { TypeProfil, UserRead } from '../types/auth';
import type { FavoriRead } from '../types/favori';

const ROLE_META: Record<TypeProfil, { label: string; tone: 'brand' | 'accent' | 'success' | 'neutral' }> = {
  usager: { label: 'Usager du territoire', tone: 'neutral' },
  chauffeur: { label: 'Chauffeur solidaire', tone: 'brand' },
  partenaire: { label: 'Partenaire territorial', tone: 'accent' },
  admin: { label: 'Administrateur & Chauffeur', tone: 'brand' },
};

const FAVORIS_LABELS: Record<FavoriRead['type_entite'], string> = {
  emploi: "Offre d'emploi",
  formation: 'Formation',
  evenement: 'Événement',
  atelier: 'Atelier',
  guide_pratique: 'Guide pratique',
};

function getDemarcheStepState(statut: DemarcheEntry['statut_demarche']) {
  if (statut === 'validee' || statut === 'terminee') {
    return [
      { label: 'Demande envoyée', state: 'done' as const },
      { label: 'Étude du dossier', state: 'done' as const },
      { label: statut === 'terminee' ? 'Terminée' : 'Validée', state: 'done' as const },
    ];
  }
  if (statut === 'en_cours') {
    return [
      { label: 'Demande envoyée', state: 'done' as const },
      { label: 'En cours de traitement', state: 'current' as const },
      { label: 'Décision finale', state: 'todo' as const },
    ];
  }
  if (statut === 'rejetee') {
    return [
      { label: 'Demande envoyée', state: 'done' as const },
      { label: 'Étude terminée', state: 'done' as const },
      { label: 'Non retenue', state: 'error' as const },
    ];
  }
  return [
    { label: 'Demande envoyée', state: 'done' as const },
    { label: 'En attente de validation', state: 'current' as const },
    { label: 'Finalisation', state: 'todo' as const },
  ];
}

export interface ProfilePageProps {
  user: UserRead;
  demarches: DemarcheEntry[];
  favoris: FavoriRead[];
  onBack: () => void;
  onOpenWorkspace: () => void;
  onOpenMobilite: () => void;
  onLogout?: () => void;
}

export function ProfilePage({
  user,
  demarches,
  favoris,
  onBack,
  onOpenWorkspace,
  onOpenMobilite,
  onLogout,
}: ProfilePageProps) {
  const initials = `${user.prenom.charAt(0)}${user.nom.charAt(0)}`.toUpperCase();
  const roleInfo = ROLE_META[user.type_profil];
  const hasDedicatedWorkspace =
    user.type_profil === 'chauffeur' || user.type_profil === 'admin';
  const completionPct = Math.min(100, 80 + Math.min(20, demarches.length * 10));

  return (
    <section
      data-slot="user-profile-page"
      aria-labelledby="profile-heading"
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="profile-heading" className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Mon espace
        </h1>
        <Button variant="secondary" size="sm" onClick={onBack}>
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          Retour
        </Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Colonne gauche : carte identité + progression Figma */}
        <div className="space-y-4 lg:col-span-4">
          <Card surface="100" padding="lg" className="space-y-5">
            <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left lg:flex-col lg:text-center">
              <div
                aria-hidden="true"
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-surface-300 text-xl font-bold text-ink"
              >
                {initials}
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-ink">
                  {user.prenom} {user.nom}
                </h2>
                <p className="text-sm text-ink-muted">{user.email}</p>
                <div className="flex justify-center sm:justify-start lg:justify-center">
                  <Badge tone={roleInfo.tone}>{roleInfo.label}</Badge>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-ink-muted">Profil complété</span>
                <span className="font-bold tabular-nums text-ink">{completionPct} %</span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={completionPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progression du profil"
                className="h-2.5 w-full overflow-hidden rounded-full bg-surface-300"
              >
                <div
                  className="h-full rounded-full bg-brand transition-[width] duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {hasDedicatedWorkspace ? (
                <Button variant="cta" fullWidth onClick={onOpenWorkspace}>
                  <Navigation size={16} strokeWidth={1.75} aria-hidden="true" />
                  Accéder à mon espace
                </Button>
              ) : (
                <Button variant="secondary" fullWidth onClick={onOpenMobilite}>
                  Aller vers Mobilité inclusive
                </Button>
              )}

              {onLogout && (
                <Button variant="ghost" fullWidth onClick={onLogout}>
                  <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
                  Se déconnecter
                </Button>
              )}
            </div>
          </Card>
        </div>

        {/* Colonne droite : Mes démarches (timeline Figma) + Mes favoris */}
        <div className="space-y-6 lg:col-span-8">
          <div className="space-y-3">
            <SectionHeader title={`Mes démarches (${demarches.length})`} />

            {demarches.length === 0 ? (
              <Card surface="100" padding="md">
                <EmptyState
                  icon={ClipboardList}
                  title="Aucune démarche enregistrée"
                  description="Vos candidatures, préinscriptions et réservations apparaîtront ici."
                />
              </Card>
            ) : (
              <div className="space-y-3">
                {demarches.map((item) => {
                  const steps = getDemarcheStepState(item.statut_demarche);
                  return (
                    <Card key={item.id_demarche} surface="100" padding="md" className="space-y-4">
                      <CardHeader className="flex flex-wrap items-start justify-between gap-2 space-y-0">
                        <div className="space-y-0.5">
                          <CardTitle>
                            {item.label ?? TYPE_DEMARCHE_LABELS[item.type_demarche]}
                          </CardTitle>
                          <CardDescription className="tabular-nums">
                            Mise à jour : {item.date_mise_a_jour.slice(0, 10)}
                          </CardDescription>
                        </div>
                        <Badge tone={item.statut_demarche === 'validee' ? 'success' : 'brand'}>
                          {STATUT_DEMARCHE_LABELS[item.statut_demarche]}
                        </Badge>
                      </CardHeader>

                      <CardContent className="mt-0">
                        <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          {steps.map((step) => (
                            <li key={step.label} className="flex items-center gap-2.5 text-xs">
                              <span
                                aria-hidden="true"
                                className={[
                                  'h-3.5 w-3.5 shrink-0 rounded-full',
                                  step.state === 'done'
                                    ? 'bg-brand'
                                    : step.state === 'current'
                                      ? 'border-4 border-brand bg-surface-100'
                                      : step.state === 'error'
                                        ? 'bg-danger'
                                        : 'border-2 border-border bg-surface-100',
                                ].join(' ')}
                              />
                              <span
                                className={
                                  step.state === 'todo' ? 'text-ink-muted' : 'font-medium text-ink'
                                }
                              >
                                {step.label}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <SectionHeader title={`Mes favoris (${favoris.length})`} />

            {favoris.length === 0 ? (
              <Card surface="100" padding="md">
                <EmptyState
                  icon={Bookmark}
                  title="Aucun favori pour le moment"
                  description="Enregistrez une offre d'emploi ou une fiche service pour la retrouver ici."
                />
              </Card>
            ) : (
              <ul className="space-y-2.5">
                {favoris.map((fav) => (
                  <li key={fav.id_favori}>
                    <ListRowCard
                      icon={Bookmark}
                      title={`${FAVORIS_LABELS[fav.type_entite]} #${fav.id_entite}`}
                      subtitle={`Ajouté le ${fav.date_ajout.slice(0, 10)}`}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
