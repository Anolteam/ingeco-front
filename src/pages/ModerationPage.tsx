import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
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
  SegmentedControl,
  TextField,
} from '../components/ui';
import { mobiliteService } from '../services/mobiliteService';
import { roleRequestService } from '../services/roleRequestService';
import type { RoleRequestRead, StatutRoleRequest, UserRead } from '../types/auth';
import type { PointMobilite, StatutValidationPoint } from '../types/mobilite';
import type { Offer, UpdateOfferDTO } from '../types/offer';

type ModerationTab = 'points' | 'offres' | 'roles';

export interface ModerationPageProps {
  token: string;
  currentUser: UserRead;
  offers: Offer[];
  onUpdateOffer: (id: number, dto: UpdateOfferDTO) => Promise<void>;
  onDeleteOffer: (id: number) => Promise<void>;
  onRefreshMobilityCatalog?: () => Promise<void>;
  onBack: () => void;
}

const POINT_STATUS_META: Record<
  StatutValidationPoint,
  { label: string; tone: 'brand' | 'success' | 'danger' }
> = {
  en_attente: { label: 'En attente', tone: 'brand' },
  valide: { label: 'Validé', tone: 'success' },
  refuse: { label: 'Refusé', tone: 'danger' },
};

const ROLE_STATUS_META: Record<
  StatutRoleRequest,
  { label: string; tone: 'brand' | 'success' | 'danger' }
> = {
  en_attente: { label: 'En attente', tone: 'brand' },
  approuvee: { label: 'Approuvée', tone: 'success' },
  refusee: { label: 'Refusée', tone: 'danger' },
};

export function ModerationPage({
  token,
  currentUser,
  offers,
  onUpdateOffer,
  onDeleteOffer,
  onRefreshMobilityCatalog,
  onBack,
}: ModerationPageProps) {
  const isAllowed =
    currentUser.type_profil === 'moderateur' || currentUser.type_profil === 'admin';

  const [tab, setTab] = useState<ModerationTab>('points');
  const [points, setPoints] = useState<PointMobilite[]>([]);
  const [roleRequests, setRoleRequests] = useState<RoleRequestRead[]>([]);
  const [loading, setLoading] = useState(isAllowed);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [pointNotes, setPointNotes] = useState<Record<number, string>>({});
  const [roleNotes, setRoleNotes] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadModerationQueues = useCallback(async () => {
    if (!isAllowed) return;
    try {
      setLoading(true);
      setError(null);
      const [pts, reqs] = await Promise.all([
        mobiliteService.getPointsForModeration(token),
        roleRequestService.listAll(token),
      ]);
      setPoints(pts);
      setRoleRequests(reqs);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Impossible de charger les files de modération.',
      );
    } finally {
      setLoading(false);
    }
  }, [isAllowed, token]);

  useEffect(() => {
    void loadModerationQueues();
  }, [loadModerationQueues]);

  const handleModeratePoint = async (
    pointId: number,
    statut_validation: 'valide' | 'refuse',
  ) => {
    setError(null);
    setSuccessMessage(null);
    setPendingKey(`point-${pointId}`);
    try {
      const updated = await mobiliteService.moderatePoint(
        pointId,
        {
          statut_validation,
          motif_moderation: pointNotes[pointId]?.trim() || undefined,
        },
        token,
      );
      setPoints((prev) => prev.map((pt) => (pt.id_point === pointId ? updated : pt)));
      await onRefreshMobilityCatalog?.();
      setSuccessMessage(
        statut_validation === 'valide'
          ? 'Point d’intérêt validé et publié sur la carte.'
          : 'Proposition refusée.',
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Impossible de modérer ce point.');
    } finally {
      setPendingKey(null);
    }
  };

  const handleDeletePoint = async (pointId: number) => {
    setError(null);
    setSuccessMessage(null);
    setPendingKey(`point-del-${pointId}`);
    try {
      await mobiliteService.deletePoint(pointId, token);
      setPoints((prev) => prev.filter((pt) => pt.id_point !== pointId));
      await onRefreshMobilityCatalog?.();
      setSuccessMessage('Point mobilité supprimé.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Impossible de supprimer ce point.');
    } finally {
      setPendingKey(null);
    }
  };

  const handleDecideRoleRequest = async (
    requestId: number,
    statut: 'approuvee' | 'refusee',
  ) => {
    setError(null);
    setSuccessMessage(null);
    setPendingKey(`role-${requestId}`);
    try {
      const updated = await roleRequestService.decide(token, requestId, {
        statut,
        commentaire_moderation: roleNotes[requestId]?.trim() || undefined,
      });
      setRoleRequests((prev) =>
        prev.map((item) => (item.id_demande === requestId ? updated : item)),
      );
      setSuccessMessage(
        statut === 'approuvee'
          ? 'Demande approuvée : le rôle du compte a été mis à jour.'
          : 'Demande refusée.',
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Impossible de traiter cette demande.');
    } finally {
      setPendingKey(null);
    }
  };

  const handleToggleOfferActive = async (offer: Offer) => {
    setError(null);
    setSuccessMessage(null);
    setPendingKey(`offer-${offer.id_offre}`);
    const isCurrentlyActive = offer.statut === 'active';
    try {
      await onUpdateOffer(offer.id_offre, { statut: isCurrentlyActive ? 'closed' : 'active' });
      setSuccessMessage(
        isCurrentlyActive ? 'Offre suspendue par la modération.' : 'Offre réactivée.',
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Impossible de modifier cette offre.');
    } finally {
      setPendingKey(null);
    }
  };

  const handleDeleteOfferModeration = async (offerId: number) => {
    setError(null);
    setSuccessMessage(null);
    setPendingKey(`offer-del-${offerId}`);
    try {
      await onDeleteOffer(offerId);
      setSuccessMessage("Offre d'emploi supprimée par la modération.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Impossible de supprimer cette offre.');
    } finally {
      setPendingKey(null);
    }
  };

  if (!isAllowed) {
    return (
      <section aria-labelledby="moderation-denied" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h1 id="moderation-denied" className="text-2xl font-bold text-ink">
            Espace modération
          </h1>
          <Button variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            Retour
          </Button>
        </div>
        <AlertBanner tone="danger">
          Accès réservé aux comptes Modérateur ou Administrateur.
        </AlertBanner>
      </section>
    );
  }

  const pendingPointsCount = points.filter(
    (pt) => (pt.statut_validation ?? 'en_attente') === 'en_attente',
  ).length;
  const pendingRolesCount = roleRequests.filter((r) => r.statut === 'en_attente').length;

  return (
    <section aria-labelledby="moderation-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck size={22} strokeWidth={1.75} className="text-brand" aria-hidden="true" />
            <h1 id="moderation-heading" className="text-3xl font-bold tracking-tight text-ink">
              Espace modération
            </h1>
          </div>
          <p className="text-sm text-ink-muted">
            Validez les points d&apos;intérêt proposés par les usagers, modérez les offres
            d&apos;emploi et traitez les demandes Chauffeur / Partenaire.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={onBack}>
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          Retour
        </Button>
      </div>

      {error && (
        <AlertBanner tone="danger" onDismiss={() => setError(null)}>
          {error}
        </AlertBanner>
      )}
      {successMessage && (
        <AlertBanner tone="success" onDismiss={() => setSuccessMessage(null)}>
          {successMessage}
        </AlertBanner>
      )}

      <SegmentedControl
        ariaLabel="Catégories de modération"
        value={tab}
        onChange={setTab}
        options={[
          {
            value: 'points',
            label: `Points d'intérêt (${pendingPointsCount} en attente)`,
            icon: MapPin,
          },
          {
            value: 'offres',
            label: `Offres d'emploi (${offers.length})`,
            icon: Briefcase,
          },
          {
            value: 'roles',
            label: `Demandes de rôle (${pendingRolesCount} en attente)`,
            icon: UserCheck,
          },
        ]}
      />

      {loading ? (
        <p role="status" className="text-sm text-ink-muted">
          Chargement des éléments à modérer…
        </p>
      ) : (
        <>
          {tab === 'points' && (
            <div className="space-y-3">
              {points.length === 0 ? (
                <Card surface="100" padding="md">
                  <EmptyState
                    icon={MapPin}
                    title="Aucun point d'intérêt à modérer"
                    description="Les propositions soumises par les usagers apparaîtront ici."
                  />
                </Card>
              ) : (
                points.map((pt) => {
                  const status = pt.statut_validation ?? 'valide';
                  const statusMeta = POINT_STATUS_META[status];
                  return (
                    <Card key={pt.id_point} surface="100" padding="md" className="space-y-3">
                      <CardHeader className="flex flex-wrap items-start justify-between gap-2 space-y-0 p-0">
                        <div>
                          <CardTitle>{pt.nom}</CardTitle>
                          <CardDescription>
                            {pt.adresse}, {pt.code_postal} {pt.commune}
                          </CardDescription>
                        </div>
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </CardHeader>
                      <CardContent className="mt-0 space-y-3 p-0 text-sm">
                        {pt.description && <p className="text-ink">{pt.description}</p>}
                        <TextField
                          id={`point-note-${pt.id_point}`}
                          label="Motif ou note de modération (optionnel)"
                          value={pointNotes[pt.id_point] ?? ''}
                          onChange={(e) =>
                            setPointNotes((prev) => ({
                              ...prev,
                              [pt.id_point]: e.target.value,
                            }))
                          }
                          placeholder="Précision en cas de refus ou consigne..."
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="cta"
                            size="sm"
                            loading={pendingKey === `point-${pt.id_point}`}
                            onClick={() => void handleModeratePoint(pt.id_point, 'valide')}
                          >
                            <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
                            Valider
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={pendingKey === `point-${pt.id_point}`}
                            onClick={() => void handleModeratePoint(pt.id_point, 'refuse')}
                          >
                            <XCircle size={15} strokeWidth={1.75} aria-hidden="true" />
                            Refuser
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={pendingKey === `point-del-${pt.id_point}`}
                            onClick={() => void handleDeletePoint(pt.id_point)}
                          >
                            <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                            Supprimer
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {tab === 'offres' && (
            <div className="space-y-3">
              {offers.length === 0 ? (
                <Card surface="100" padding="md">
                  <EmptyState
                    icon={Briefcase}
                    title="Aucune offre disponible"
                    description="Les offres d'emploi publiées sur la plateforme s'affichent ici."
                  />
                </Card>
              ) : (
                offers.map((offer) => (
                  <Card key={offer.id_offre} surface="100" padding="md" className="space-y-3">
                    <CardHeader className="flex flex-wrap items-start justify-between gap-2 space-y-0 p-0">
                      <div>
                        <CardTitle>{offer.intitule_poste}</CardTitle>
                        <CardDescription>
                          {offer.nom_entreprise} · {offer.localisation} · {offer.type_contrat}
                        </CardDescription>
                      </div>
                      <Badge tone={offer.statut === 'active' ? 'success' : 'neutral'}>
                        {offer.statut === 'active' ? 'Active' : 'Fermée'}
                      </Badge>
                    </CardHeader>
                    <CardContent className="mt-0 space-y-3 p-0 text-sm">
                      <p className="line-clamp-3 text-ink-muted">{offer.description}</p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={pendingKey === `offer-${offer.id_offre}`}
                          onClick={() => void handleToggleOfferActive(offer)}
                        >
                          {offer.statut === 'active' ? 'Fermer l’offre' : 'Réactiver l’offre'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={pendingKey === `offer-del-${offer.id_offre}`}
                          onClick={() => void handleDeleteOfferModeration(offer.id_offre)}
                        >
                          <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                          Supprimer
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}

          {tab === 'roles' && (
            <div className="space-y-3">
              {roleRequests.length === 0 ? (
                <Card surface="100" padding="md">
                  <EmptyState
                    icon={UserCheck}
                    title="Aucune demande de rôle"
                    description="Les demandes pour devenir chauffeur solidaire ou partenaire apparaîtront ici."
                  />
                </Card>
              ) : (
                roleRequests.map((req) => {
                  const statusMeta = ROLE_STATUS_META[req.statut];
                  return (
                    <Card
                      key={req.id_demande}
                      surface="100"
                      padding="md"
                      className="space-y-3"
                    >
                      <CardHeader className="flex flex-wrap items-start justify-between gap-2 space-y-0 p-0">
                        <div>
                          <CardTitle>
                            {req.nom_utilisateur} →{' '}
                            {req.role_souhaite === 'chauffeur'
                              ? 'Chauffeur solidaire'
                              : 'Partenaire territorial'}
                          </CardTitle>
                          <CardDescription>
                            {req.email_utilisateur}
                            {req.structure_nom ? ` · Structure : ${req.structure_nom}` : ''}
                          </CardDescription>
                        </div>
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </CardHeader>
                      <CardContent className="mt-0 space-y-2.5 p-0 text-sm">
                        <p className="text-ink">
                          <span className="font-semibold">Motivation : </span>
                          {req.motivation}
                        </p>
                        <p className="text-ink">
                          <span className="font-semibold">Ce qu&apos;il/elle propose : </span>
                          {req.offre_proposee}
                        </p>
                        <TextField
                          id={`role-note-${req.id_demande}`}
                          label="Commentaire de modération (optionnel)"
                          value={roleNotes[req.id_demande] ?? ''}
                          onChange={(e) =>
                            setRoleNotes((prev) => ({
                              ...prev,
                              [req.id_demande]: e.target.value,
                            }))
                          }
                          placeholder="Message transmis au demandeur..."
                        />
                        {req.statut === 'en_attente' && (
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="cta"
                              size="sm"
                              loading={pendingKey === `role-${req.id_demande}`}
                              onClick={() =>
                                void handleDecideRoleRequest(req.id_demande, 'approuvee')
                              }
                            >
                              <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
                              Approuver
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              loading={pendingKey === `role-${req.id_demande}`}
                              onClick={() =>
                                void handleDecideRoleRequest(req.id_demande, 'refusee')
                              }
                            >
                              <XCircle size={15} strokeWidth={1.75} aria-hidden="true" />
                              Refuser
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
