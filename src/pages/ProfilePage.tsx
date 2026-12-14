import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ClipboardList,
  Download,
  LogOut,
  Navigation,
  Scale,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  AlertBanner,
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
  SelectField,
  TextField,
  TextareaField,
} from '../components/ui';
import {
  STATUT_DEMARCHE_LABELS,
  TYPE_DEMARCHE_LABELS,
  type DemarcheEntry,
} from '../hooks/useDemarches';
import { roleRequestService } from '../services/roleRequestService';
import type {
  RoleDemande,
  RoleRequestRead,
  StatutRoleRequest,
  TypeProfil,
  UserRead,
} from '../types/auth';
import type { FavoriRead } from '../types/favori';

const ROLE_META: Record<TypeProfil, { label: string; tone: 'brand' | 'accent' | 'success' | 'neutral' }> = {
  usager: { label: 'Usager du territoire', tone: 'neutral' },
  chauffeur: { label: 'Chauffeur solidaire', tone: 'brand' },
  partenaire: { label: 'Partenaire territorial', tone: 'accent' },
  moderateur: { label: 'Modérateur·rice', tone: 'accent' },
  admin: { label: 'Administrateur & Chauffeur', tone: 'brand' },
};

const ROLE_REQUEST_STATUS_META: Record<
  StatutRoleRequest,
  { label: string; tone: 'brand' | 'success' | 'danger' }
> = {
  en_attente: { label: 'En attente de validation', tone: 'brand' },
  approuvee: { label: 'Approuvée', tone: 'success' },
  refusee: { label: 'Refusée', tone: 'danger' },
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
  token?: string | null;
  demarches: DemarcheEntry[];
  favoris: FavoriRead[];
  onBack: () => void;
  onOpenWorkspace: () => void;
  onOpenMobilite: () => void;
  onOpenModeration?: () => void;
  onOpenPrivacy?: () => void;
  canInstallApp?: boolean;
  onInstallApp?: () => Promise<unknown>;
  onLogout?: () => void;
}

export function ProfilePage({
  user,
  token = null,
  demarches,
  favoris,
  onBack,
  onOpenWorkspace,
  onOpenMobilite,
  onOpenModeration,
  onOpenPrivacy,
  canInstallApp = false,
  onInstallApp,
  onLogout,
}: ProfilePageProps) {
  const initials = `${user.prenom.charAt(0)}${user.nom.charAt(0)}`.toUpperCase();
  const roleInfo = ROLE_META[user.type_profil];
  const hasDedicatedWorkspace =
    user.type_profil === 'chauffeur' || user.type_profil === 'admin';
  const hasModerationWorkspace =
    user.type_profil === 'moderateur' || user.type_profil === 'admin';
  const completionPct = Math.min(100, 80 + Math.min(20, demarches.length * 10));

  const [roleRequests, setRoleRequests] = useState<RoleRequestRead[]>([]);
  const [roleRequestsError, setRoleRequestsError] = useState<string | null>(null);
  const [roleSouhaite, setRoleSouhaite] = useState<RoleDemande>('chauffeur');
  const [motivation, setMotivation] = useState('');
  const [offreProposee, setOffreProposee] = useState('');
  const [structureNom, setStructureNom] = useState('');
  const [submittingRoleRequest, setSubmittingRoleRequest] = useState(false);
  const [roleSubmitSuccess, setRoleSubmitSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!token || user.type_profil !== 'usager') return;
    let cancelled = false;
    roleRequestService
      .listMine(token)
      .then((list) => {
        if (!cancelled) {
          setRoleRequests(list);
          setRoleRequestsError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setRoleRequestsError(
            err instanceof Error
              ? err.message
              : "Impossible de charger vos demandes d'évolution de rôle.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token, user.type_profil]);

  const handleSubmitRoleRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;
    setRoleRequestsError(null);
    setRoleSubmitSuccess(null);
    setSubmittingRoleRequest(true);
    try {
      const created = await roleRequestService.submit(token, {
        role_souhaite: roleSouhaite,
        motivation: motivation.trim(),
        offre_proposee: offreProposee.trim(),
        structure_nom: structureNom.trim() ? structureNom.trim() : undefined,
      });
      setRoleRequests((prev) => [created, ...prev]);
      setMotivation('');
      setOffreProposee('');
      setStructureNom('');
      setRoleSubmitSuccess(
        'Votre demande a bien été transmise à un modérateur. Vous serez notifié dès validation.',
      );
    } catch (err: unknown) {
      setRoleRequestsError(
        err instanceof Error ? err.message : "Impossible d'envoyer votre demande.",
      );
    } finally {
      setSubmittingRoleRequest(false);
    }
  };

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

              {hasModerationWorkspace && onOpenModeration && (
                <Button variant="secondary" fullWidth onClick={onOpenModeration}>
                  <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
                  Espace modération
                </Button>
              )}

              {onOpenPrivacy && (
                <Button variant="secondary" fullWidth onClick={onOpenPrivacy}>
                  <Scale size={16} strokeWidth={1.75} aria-hidden="true" />
                  Mes droits RGPD &amp; Cookies
                </Button>
              )}

              {canInstallApp && onInstallApp && (
                <Button variant="primary" fullWidth onClick={() => void onInstallApp()}>
                  <Download size={16} strokeWidth={1.75} aria-hidden="true" />
                  Installer l&apos;application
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

          {user.type_profil === 'usager' && token && (
            <div className="space-y-3">
              <SectionHeader title="Devenir Chauffeur solidaire ou Partenaire" />
              <Card surface="100" padding="lg" className="space-y-4">
                <CardHeader className="space-y-1 p-0">
                  <CardTitle>Demander une évolution de rôle</CardTitle>
                  <CardDescription>
                    Expliquez votre motivation et ce que vous souhaitez proposer au territoire
                    (trajets solidaires, offres d&apos;emploi, formations ou actions locales).
                  </CardDescription>
                </CardHeader>

                <CardContent className="mt-0 space-y-4 p-0">
                  {roleRequestsError && (
                    <AlertBanner tone="danger">{roleRequestsError}</AlertBanner>
                  )}
                  {roleSubmitSuccess && (
                    <AlertBanner tone="success">{roleSubmitSuccess}</AlertBanner>
                  )}

                  <form
                    onSubmit={(event) => void handleSubmitRoleRequest(event)}
                    className="space-y-3"
                  >
                    <SelectField
                      id="role-request-role"
                      label="Rôle souhaité"
                      value={roleSouhaite}
                      onChange={(e) => setRoleSouhaite(e.target.value as RoleDemande)}
                      options={[
                        { value: 'chauffeur', label: 'Chauffeur solidaire' },
                        { value: 'partenaire', label: 'Partenaire territorial / Recruteur' },
                      ]}
                    />
                    <TextareaField
                      id="role-request-motivation"
                      label="Pourquoi souhaitez-vous ce rôle ?"
                      required
                      minLength={15}
                      rows={3}
                      placeholder="Décrivez votre motivation et votre engagement sur le territoire..."
                      value={motivation}
                      onChange={(e) => setMotivation(e.target.value)}
                    />
                    <TextareaField
                      id="role-request-offre"
                      label="Ce que vous avez à offrir"
                      required
                      minLength={10}
                      rows={3}
                      placeholder="Ex. Disponibilités et secteur pour des trajets, ou types d'offres / ateliers proposés..."
                      value={offreProposee}
                      onChange={(e) => setOffreProposee(e.target.value)}
                    />
                    <TextField
                      id="role-request-structure"
                      label="Structure ou organisme (optionnel)"
                      placeholder="Ex. Association locale, Entreprise, Indépendant..."
                      value={structureNom}
                      onChange={(e) => setStructureNom(e.target.value)}
                    />
                    <Button type="submit" variant="primary" loading={submittingRoleRequest}>
                      <Send size={15} strokeWidth={1.75} aria-hidden="true" />
                      Envoyer ma demande
                    </Button>
                  </form>

                  {roleRequests.length > 0 && (
                    <div className="space-y-2 border-t border-border pt-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        Mes demandes envoyées ({roleRequests.length})
                      </h3>
                      <ul className="space-y-2">
                        {roleRequests.map((req) => {
                          const statusMeta = ROLE_REQUEST_STATUS_META[req.statut];
                          return (
                            <li
                              key={req.id_demande}
                              className="rounded-[var(--radius-sm)] border border-border bg-surface-200/60 p-3 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-ink">
                                  Rôle demandé :{' '}
                                  {req.role_souhaite === 'chauffeur'
                                    ? 'Chauffeur solidaire'
                                    : 'Partenaire territorial'}
                                </span>
                                <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                              </div>
                              <p className="mt-1 text-ink-muted">{req.motivation}</p>
                              <p className="mt-0.5 text-ink">Offre proposée : {req.offre_proposee}</p>
                              {req.commentaire_moderation && (
                                <p className="mt-1 font-medium text-ink">
                                  Réponse modérateur : {req.commentaire_moderation}
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
