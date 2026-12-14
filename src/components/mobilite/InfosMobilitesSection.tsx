import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Accessibility, Clock, LocateFixed, MapPin, Navigation, Plus } from 'lucide-react';
import type {
  CategoriePointMobilite,
  CreatePointMobiliteDTO,
  PointMobilite,
  ProposePointMobiliteDTO,
  StatutValidationPoint,
  UserGeoPosition,
} from '../../types/mobilite';
import { CATEGORIE_POINT_META, CATEGORIE_POINT_OPTIONS } from '../../utils/mobilite';
import {
  PROXIMITY_RADIUS_KM,
  computeDistanceKm,
  formatDistanceKm,
  isWithinProximity,
  partitionByProximity,
} from '../../utils/proximity';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CheckboxField,
  SegmentedControl,
  SelectField,
  TextField,
  TextareaField,
} from '../ui';
import { MobiliteMap } from './MobiliteMap';

const VALIDATION_STATUS_META: Record<
  StatutValidationPoint,
  { label: string; tone: 'brand' | 'success' | 'danger' }
> = {
  en_attente: { label: 'En attente de validation', tone: 'brand' },
  valide: { label: 'Validé', tone: 'success' },
  refuse: { label: 'Refusé', tone: 'danger' },
};

export interface InfosMobilitesSectionProps {
  points: PointMobilite[];
  loading: boolean;
  canPublish: boolean;
  canPropose?: boolean;
  myProposedPoints?: PointMobilite[];
  pendingAction: boolean;
  showMap?: boolean;
  selectedPoint?: PointMobilite | null;
  userLocation?: UserGeoPosition | null;
  proximityRadiusKm?: number;
  onRequestLocation?: () => void;
  onLoginRequest?: () => void;
  onFilteredPointsChange?: (points: PointMobilite[]) => void;
  onSelectPoint?: (point: PointMobilite) => void;
  onChooseDestination?: (address: string) => void;
  onCreatePoint: (dto: CreatePointMobiliteDTO) => Promise<PointMobilite | undefined>;
  onProposePoint?: (dto: ProposePointMobiliteDTO) => Promise<PointMobilite | undefined>;
}

export function InfosMobilitesSection({
  points,
  loading,
  canPublish,
  canPropose = false,
  myProposedPoints = [],
  pendingAction,
  showMap = true,
  selectedPoint: controlledSelection,
  userLocation = null,
  proximityRadiusKm = PROXIMITY_RADIUS_KM,
  onRequestLocation,
  onLoginRequest,
  onFilteredPointsChange,
  onSelectPoint,
  onChooseDestination,
  onCreatePoint,
  onProposePoint,
}: InfosMobilitesSectionProps) {
  const [categorie, setCategorie] = useState<CategoriePointMobilite | 'ALL'>('ALL');
  const [pmrOnly, setPmrOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [internalSelectedPoint, setInternalSelectedPoint] = useState<PointMobilite | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [nom, setNom] = useState('');
  const [newCategorie, setNewCategorie] = useState<CategoriePointMobilite>('transport_commun');
  const [adresse, setAdresse] = useState('');
  const [commune, setCommune] = useState('');
  const [codePostal, setCodePostal] = useState('93200');
  const [description, setDescription] = useState('');
  const [accessiblePmr, setAccessiblePmr] = useState(true);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return points.filter((pt) => {
      if (categorie !== 'ALL' && pt.categorie !== categorie) return false;
      if (pmrOnly && !pt.accessible_pmr) return false;
      if (!needle) return true;
      return `${pt.nom} ${pt.description} ${pt.adresse} ${pt.commune}`
        .toLowerCase()
        .includes(needle);
    });
  }, [points, categorie, pmrOnly, search]);

  const partitioned = useMemo(
    () =>
      partitionByProximity(
        filtered,
        userLocation,
        (pt) => ({ latitude: pt.latitude, longitude: pt.longitude }),
        proximityRadiusKm,
      ),
    [filtered, userLocation, proximityRadiusKm],
  );

  const orderedPoints = useMemo(
    () =>
      userLocation
        ? [
            ...partitioned.nearby.map((entry) => entry.item),
            ...partitioned.other.map((entry) => entry.item),
          ]
        : filtered,
    [userLocation, partitioned, filtered],
  );

  useEffect(() => {
    onFilteredPointsChange?.(orderedPoints);
  }, [orderedPoints, onFilteredPointsChange]);

  const currentSelection = controlledSelection ?? internalSelectedPoint;
  const activeSelection = useMemo(
    () =>
      orderedPoints.find((p) => p.id_point === currentSelection?.id_point) ??
      orderedPoints[0] ??
      null,
    [orderedPoints, currentSelection],
  );

  const activeSelectionDistanceKm =
    activeSelection && userLocation ? computeDistanceKm(userLocation, activeSelection) : null;
  const activeSelectionIsNearby =
    activeSelectionDistanceKm !== null &&
    isWithinProximity(activeSelectionDistanceKm, proximityRadiusKm);

  const handleSelect = (pt: PointMobilite) => {
    setInternalSelectedPoint(pt);
    onSelectPoint?.(pt);
  };

  const canShowFormToggle = canPublish || (canPropose && Boolean(onProposePoint));

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canPublish) {
      await onCreatePoint({
        nom: nom.trim(),
        categorie: newCategorie,
        description: description.trim(),
        adresse: adresse.trim(),
        commune: commune.trim(),
        code_postal: codePostal.trim(),
        latitude: userLocation?.latitude ?? 48.915,
        longitude: userLocation?.longitude ?? 2.435,
        accessible_pmr: accessiblePmr,
      });
    } else if (onProposePoint) {
      await onProposePoint({
        nom: nom.trim(),
        categorie: newCategorie,
        description: description.trim() ? description.trim() : undefined,
        adresse: adresse.trim(),
        commune: commune.trim(),
        code_postal: codePostal.trim(),
        ...(userLocation
          ? { latitude: userLocation.latitude, longitude: userLocation.longitude }
          : {}),
        accessible_pmr: accessiblePmr,
      });
    }
    setNom('');
    setAdresse('');
    setCommune('');
    setDescription('');
    setShowForm(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex-1 min-w-[200px]">
          <TextField
            id="mobilite-points-search"
            type="search"
            label="Rechercher une solution de mobilité"
            hideLabel
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer : gare, Vélib, garage, Navigo"
          />
        </div>
        <CheckboxField
          label="Accessible PMR uniquement"
          checked={pmrOnly}
          onChange={setPmrOnly}
        />
        {canShowFormToggle ? (
          <Button
            variant={showForm ? 'secondary' : 'cta'}
            size="sm"
            onClick={() => setShowForm((prev) => !prev)}
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            {showForm
              ? 'Fermer le formulaire'
              : canPublish
                ? 'Ajouter un point mobilité'
                : "Proposer un point d'intérêt"}
          </Button>
        ) : (
          onLoginRequest && (
            <Button variant="secondary" size="sm" onClick={onLoginRequest}>
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
              Proposer un point d&apos;intérêt
            </Button>
          )
        )}
      </div>

      {showForm && (
        <Card surface="200" padding="md">
          <form onSubmit={(e) => void handleCreate(e)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <p className="text-xs text-ink-muted">
                {canPublish
                  ? 'Le point sera publié immédiatement sur la carte.'
                  : 'Votre proposition sera examinée par un modérateur avant publication. La description est facultative.'}
              </p>
            </div>
            <TextField
              id="pt-nom"
              label="Nom du point"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
            />
            <SelectField
              id="pt-cat"
              label="Catégorie"
              value={newCategorie}
              onChange={(e) => setNewCategorie(e.target.value as CategoriePointMobilite)}
              options={CATEGORIE_POINT_OPTIONS.map((opt) => ({
                value: opt,
                label: CATEGORIE_POINT_META[opt].label,
              }))}
            />
            <TextField
              id="pt-adr"
              label="Adresse"
              required
              value={adresse}
              onChange={(e) => setAdresse(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <TextField
                id="pt-com"
                label="Commune"
                required
                value={commune}
                onChange={(e) => setCommune(e.target.value)}
              />
              <TextField
                id="pt-cp"
                label="Code postal"
                required
                pattern="\d{5}"
                value={codePostal}
                onChange={(e) => setCodePostal(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <TextareaField
                id="pt-desc"
                label="Description (optionnelle)"
                rows={2}
                placeholder="Horaires, repère d'accès ou précision utile (facultatif)..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <CheckboxField
                label="Accessible PMR (fauteuil roulant)"
                checked={accessiblePmr}
                onChange={setAccessiblePmr}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" variant="cta" loading={pendingAction}>
                {canPublish ? 'Enregistrer le point mobilité' : 'Envoyer la proposition'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <SegmentedControl
        ariaLabel="Filtrer les points de mobilité"
        value={categorie}
        onChange={setCategorie}
        options={[
          { value: 'ALL', label: 'Toutes les solutions' },
          ...CATEGORIE_POINT_OPTIONS.map((opt) => ({
            value: opt,
            label: CATEGORIE_POINT_META[opt].label,
          })),
        ]}
      />

      {loading ? (
        <p role="status" className="typo-body-small text-ink-muted">
          Chargement des solutions…
        </p>
      ) : (
        <>
          {showMap && (
            <MobiliteMap
              points={orderedPoints}
              selectedPoint={activeSelection}
              userLocation={userLocation}
              proximityRadiusKm={proximityRadiusKm}
              onSelectPoint={handleSelect}
            />
          )}

          {userLocation ? (
            <div data-testid="nearby-points-section" className="space-y-2.5">
              <div className="rounded-[var(--radius-sm)] border border-brand/40 bg-brand-soft/45 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    À proximité (≤ {proximityRadiusKm} km à vol d&apos;oiseau)
                  </span>
                  <Badge tone="brand">
                    {partitioned.nearby.length}{' '}
                    {partitioned.nearby.length > 1 ? 'points' : 'point'}
                  </Badge>
                </div>

                {partitioned.nearby.length === 0 ? (
                  <p className="text-xs text-ink-muted">
                    Aucun point dans un rayon de {proximityRadiusKm} km à vol d&apos;oiseau pour ce
                    filtre.
                  </p>
                ) : (
                  <ul className="grid auto-rows-fr grid-cols-1 gap-2 sm:grid-cols-2">
                    {partitioned.nearby.map(({ item: pt, distanceKm }) => {
                      const meta = CATEGORIE_POINT_META[pt.categorie];
                      const isSelected = activeSelection?.id_point === pt.id_point;
                      return (
                        <li key={pt.id_point} className="h-full">
                          <button
                            type="button"
                            onClick={() => handleSelect(pt)}
                            aria-pressed={isSelected}
                            className={[
                              'flex h-full min-h-[88px] w-full flex-col justify-between gap-2 rounded-[var(--radius-sm)] border p-2.5 text-left transition-colors duration-[var(--transition-duration)]',
                              isSelected
                                ? 'border-brand bg-surface-100 shadow-soft'
                                : 'border-brand/30 bg-surface-100/90 hover:bg-surface-100',
                            ].join(' ')}
                          >
                            <div className="flex w-full items-start justify-between gap-2">
                              <span title={pt.nom} className="line-clamp-2 text-xs font-semibold text-ink">
                                {pt.nom}
                              </span>
                              <Badge tone="brand" className="shrink-0">
                                {formatDistanceKm(distanceKm)}
                              </Badge>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                              <Badge tone={meta.tone}>{meta.label}</Badge>
                              <span className="truncate">{pt.commune}</span>
                              {pt.accessible_pmr && (
                                <span className="inline-flex items-center gap-0.5 font-medium text-ink">
                                  <Accessibility size={11} strokeWidth={1.75} aria-hidden="true" />
                                  PMR
                                </span>
                              )}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {partitioned.other.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-ink-muted">
                    Au-delà de {proximityRadiusKm} km ({partitioned.other.length})
                  </p>
                  <ul className="grid auto-rows-fr grid-cols-1 gap-2 sm:grid-cols-2">
                    {partitioned.other.map(({ item: pt, distanceKm }) => {
                      const isSelected = activeSelection?.id_point === pt.id_point;
                      return (
                        <li key={pt.id_point} className="h-full">
                          <button
                            type="button"
                            onClick={() => handleSelect(pt)}
                            aria-pressed={isSelected}
                            className={[
                              'flex h-full min-h-[60px] w-full flex-col justify-between rounded-[var(--radius-sm)] border p-2 text-left transition-colors duration-[var(--transition-duration)]',
                              isSelected
                                ? 'border-brand bg-brand-soft'
                                : 'border-border bg-surface-100 hover:bg-surface-200',
                            ].join(' ')}
                          >
                            <div className="flex w-full items-start justify-between gap-2">
                              <span title={pt.nom} className="line-clamp-2 text-xs font-medium text-ink">
                                {pt.nom}
                              </span>
                              {distanceKm !== null && (
                                <Badge tone="neutral" className="shrink-0">
                                  {formatDistanceKm(distanceKm)}
                                </Badge>
                              )}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {onRequestLocation && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-border bg-surface-200 px-3 py-2 text-xs text-ink-muted">
                  <span>
                    Activez votre position pour afficher tous les points dans un rayon de{' '}
                    {proximityRadiusKm} km à vol d&apos;oiseau.
                  </span>
                  <Button variant="secondary" size="sm" onClick={onRequestLocation}>
                    <LocateFixed size={14} strokeWidth={1.75} aria-hidden="true" />
                    Me localiser
                  </Button>
                </div>
              )}
              {!showMap && filtered.length > 0 && (
                <ul className="grid auto-rows-fr grid-cols-1 gap-2 sm:grid-cols-2">
                  {filtered.map((pt) => {
                    const meta = CATEGORIE_POINT_META[pt.categorie];
                    const isSelected = activeSelection?.id_point === pt.id_point;
                    return (
                      <li key={pt.id_point} className="h-full">
                        <button
                          type="button"
                          onClick={() => handleSelect(pt)}
                          aria-pressed={isSelected}
                          className={[
                            'flex h-full min-h-[60px] w-full flex-col justify-between rounded-[var(--radius-sm)] border p-2 text-left transition-colors duration-[var(--transition-duration)]',
                            isSelected
                              ? 'border-brand bg-brand-soft'
                              : 'border-border bg-surface-100 hover:bg-surface-200',
                          ].join(' ')}
                        >
                          <div className="flex w-full items-start justify-between gap-2">
                            <span title={pt.nom} className="line-clamp-2 text-xs font-semibold text-ink">
                              {pt.nom}
                            </span>
                            <Badge tone={meta.tone} className="shrink-0">
                              {meta.label}
                            </Badge>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {activeSelection && (
            <Card
              as="article"
              surface="200"
              padding="md"
              aria-label={`Détails de ${activeSelection.nom}`}
            >
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{activeSelection.nom}</CardTitle>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeSelectionDistanceKm !== null && (
                      <Badge tone={activeSelectionIsNearby ? 'brand' : 'neutral'}>
                        {activeSelectionIsNearby
                          ? `À proximité · ${formatDistanceKm(activeSelectionDistanceKm)}`
                          : formatDistanceKm(activeSelectionDistanceKm)}
                      </Badge>
                    )}
                    <Badge tone={CATEGORIE_POINT_META[activeSelection.categorie].tone}>
                      {CATEGORIE_POINT_META[activeSelection.categorie].label}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {activeSelection.description && (
                  <p className="typo-body-small text-ink">{activeSelection.description}</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={14} strokeWidth={1.75} aria-hidden="true" />
                      {activeSelection.adresse}, {activeSelection.code_postal}{' '}
                      {activeSelection.commune}
                    </span>
                    {activeSelection.horaires && (
                      <span className="inline-flex items-center gap-1">
                        <Clock size={14} strokeWidth={1.75} aria-hidden="true" />
                        {activeSelection.horaires}
                      </span>
                    )}
                  </div>
                  {onChooseDestination && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        onChooseDestination(
                          `${activeSelection.adresse}, ${activeSelection.code_postal} ${activeSelection.commune}`,
                        )
                      }
                    >
                      <Navigation size={14} strokeWidth={1.75} aria-hidden="true" />
                      Y aller
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
      {myProposedPoints.length > 0 && (
        <Card surface="200" padding="md" className="space-y-2">
          <CardHeader className="p-0">
            <CardTitle>Mes points d&apos;intérêt proposés ({myProposedPoints.length})</CardTitle>
          </CardHeader>
          <CardContent className="mt-0 p-0">
            <ul className="space-y-2">
              {myProposedPoints.map((pt) => {
                const status = pt.statut_validation ?? 'en_attente';
                const statusMeta = VALIDATION_STATUS_META[status];
                return (
                  <li
                    key={pt.id_point}
                    className="rounded-[var(--radius-sm)] border border-border bg-surface-100 p-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{pt.nom}</span>
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </div>
                    <p className="mt-0.5 text-ink-muted">
                      {pt.adresse}, {pt.code_postal} {pt.commune}
                    </p>
                    {pt.motif_moderation && (
                      <p className="mt-1 font-medium text-ink">
                        Note de modération : {pt.motif_moderation}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
