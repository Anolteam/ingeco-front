import { useMemo, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type {
  CreateDispositifMobiliteDTO,
  DispositifMobilite,
  TypeDispositifMobilite,
  UserGeoPosition,
} from '../../types/mobilite';
import { TYPE_DISPOSITIF_META, TYPE_DISPOSITIF_OPTIONS } from '../../utils/mobilite';
import {
  PROXIMITY_RADIUS_KM,
  computeMinDistanceToCommunes,
  formatDistanceKm,
  isWithinProximity,
} from '../../utils/proximity';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  SegmentedControl,
  SelectField,
  TextField,
  TextareaField,
} from '../ui';

export interface DispositifsSolidairesSectionProps {
  dispositifs: DispositifMobilite[];
  canPublish: boolean;
  pendingAction: boolean;
  userLocation?: UserGeoPosition | null;
  proximityRadiusKm?: number;
  onCreateDispositif: (dto: CreateDispositifMobiliteDTO) => Promise<DispositifMobilite | undefined>;
  onOpenDiagnostic: () => void;
  onOpenTransport: () => void;
}

export function DispositifsSolidairesSection({
  dispositifs,
  canPublish,
  pendingAction,
  userLocation = null,
  proximityRadiusKm = PROXIMITY_RADIUS_KM,
  onCreateDispositif,
  onOpenDiagnostic,
  onOpenTransport,
}: DispositifsSolidairesSectionProps) {
  const [typeFilter, setTypeFilter] = useState<TypeDispositifMobilite | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [titre, setTitre] = useState('');
  const [typeDispositif, setTypeDispositif] = useState<TypeDispositifMobilite>('aide_transport');
  const [organisme, setOrganisme] = useState('');
  const [montantAide, setMontantAide] = useState('');
  const [criteres, setCriteres] = useState('');
  const [description, setDescription] = useState('');

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return dispositifs.filter((d) => {
      if (typeFilter !== 'ALL' && d.type_dispositif !== typeFilter) return false;
      if (!needle) return true;
      return `${d.titre} ${d.organisme} ${d.description} ${d.criteres_eligibilite}`
        .toLowerCase()
        .includes(needle);
    });
  }, [dispositifs, typeFilter, search]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onCreateDispositif({
      titre: titre.trim(),
      type_dispositif: typeDispositif,
      organisme: organisme.trim(),
      montant_aide: montantAide.trim(),
      criteres_eligibilite: criteres.trim(),
      description: description.trim(),
      etapes_demande: ['Compléter le dossier avec votre référent·e INGECO.'],
      communes_couvertes: ['Tout le département 93'],
    });
    setTitre('');
    setOrganisme('');
    setMontantAide('');
    setCriteres('');
    setDescription('');
    setShowForm(false);
  };

  const { nearbyDispositifs, otherDispositifs } = useMemo(() => {
    if (!userLocation) {
      return {
        nearbyDispositifs: [] as Array<{ disp: DispositifMobilite; distanceKm: number | null }>,
        otherDispositifs: filtered.map((disp) => ({
          disp,
          distanceKm: null as number | null,
        })),
      };
    }
    const nearbyList: Array<{ disp: DispositifMobilite; distanceKm: number | null }> = [];
    const otherList: Array<{ disp: DispositifMobilite; distanceKm: number | null }> = [];
    for (const disp of filtered) {
      const distanceKm = computeMinDistanceToCommunes(userLocation, disp.communes_couvertes);
      if (distanceKm !== null && isWithinProximity(distanceKm, proximityRadiusKm)) {
        nearbyList.push({ disp, distanceKm });
      } else {
        otherList.push({ disp, distanceKm });
      }
    }
    nearbyList.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    return { nearbyDispositifs: nearbyList, otherDispositifs: otherList };
  }, [filtered, userLocation, proximityRadiusKm]);

  const renderDispositifCard = (
    disp: DispositifMobilite,
    distanceKm: number | null,
    isNearby: boolean,
  ) => {
    const meta = TYPE_DISPOSITIF_META[disp.type_dispositif];
    return (
      <li key={disp.id_dispositif}>
        <Card
          surface="200"
          padding="md"
          className={isNearby ? 'space-y-2.5 ring-1 ring-brand/40' : 'space-y-2.5'}
        >
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={meta.tone}>{meta.label}</Badge>
                {distanceKm !== null && (
                  <Badge tone={isNearby ? 'brand' : 'neutral'}>
                    {isNearby
                      ? `À proximité · ${formatDistanceKm(distanceKm)}`
                      : formatDistanceKm(distanceKm)}
                  </Badge>
                )}
              </div>
              <Badge tone="success">{disp.montant_aide}</Badge>
            </div>
            <CardTitle className="pt-1">{disp.titre}</CardTitle>
            <CardDescription>{disp.organisme}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <p className="typo-body-small text-ink">{disp.description}</p>
            <p className="text-xs text-ink-muted">
              <strong>Conditions :</strong> {disp.criteres_eligibilite}
            </p>
          </CardContent>
          <CardFooter>
            <Button variant="secondary" size="sm" onClick={onOpenDiagnostic}>
              Tester mon trajet
            </Button>
            <Button variant="cta" size="sm" onClick={onOpenTransport}>
              Réserver un trajet solidaire
            </Button>
          </CardFooter>
        </Card>
      </li>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[200px] flex-1">
          <TextField
            id="disp-search"
            type="search"
            label="Rechercher une aide mobilité"
            hideLabel
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher : permis, Navigo, Adie, garage"
          />
        </div>
        {canPublish && (
          <Button
            variant={showForm ? 'secondary' : 'cta'}
            size="sm"
            onClick={() => setShowForm((prev) => !prev)}
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            {showForm ? 'Fermer' : 'Publier un dispositif'}
          </Button>
        )}
      </div>

      {showForm && (
        <Card surface="200" padding="md">
          <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              id="disp-titre"
              label="Nom du dispositif"
              required
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
            />
            <SelectField
              id="disp-type"
              label="Type d'aide"
              value={typeDispositif}
              onChange={(e) => setTypeDispositif(e.target.value as TypeDispositifMobilite)}
              options={TYPE_DISPOSITIF_OPTIONS.map((opt) => ({
                value: opt,
                label: TYPE_DISPOSITIF_META[opt].label,
              }))}
            />
            <TextField
              id="disp-org"
              label="Organisme"
              required
              value={organisme}
              onChange={(e) => setOrganisme(e.target.value)}
            />
            <TextField
              id="disp-montant"
              label="Montant / Avantage"
              required
              value={montantAide}
              onChange={(e) => setMontantAide(e.target.value)}
            />
            <div className="sm:col-span-2">
              <TextField
                id="disp-crit"
                label="Qui peut en bénéficier ?"
                required
                value={criteres}
                onChange={(e) => setCriteres(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <TextareaField
                id="disp-desc"
                label="Explication simple"
                required
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" variant="cta" loading={pendingAction}>
                Publier le dispositif
              </Button>
            </div>
          </form>
        </Card>
      )}

      <SegmentedControl
        ariaLabel="Filtrer les dispositifs solidaires"
        value={typeFilter}
        onChange={setTypeFilter}
        options={[
          { value: 'ALL', label: 'Toutes les aides' },
          ...TYPE_DISPOSITIF_OPTIONS.map((opt) => ({
            value: opt,
            label: TYPE_DISPOSITIF_META[opt].label,
          })),
        ]}
      />

      {userLocation ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink">
                À proximité (≤ {proximityRadiusKm} km à vol d&apos;oiseau)
              </p>
              <Badge tone="brand">
                {nearbyDispositifs.length}{' '}
                {nearbyDispositifs.length > 1 ? 'aides' : 'aide'}
              </Badge>
            </div>
            {nearbyDispositifs.length > 0 ? (
              <ul className="grid grid-cols-1 gap-3">
                {nearbyDispositifs.map(({ disp, distanceKm }) =>
                  renderDispositifCard(disp, distanceKm, true),
                )}
              </ul>
            ) : (
              <p className="text-xs text-ink-muted">
                Aucune aide localisée à moins de {proximityRadiusKm} km pour ce filtre.
              </p>
            )}
          </div>

          {otherDispositifs.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-ink-muted">
                Autres dispositifs (&gt; {proximityRadiusKm} km)
              </p>
              <ul className="grid grid-cols-1 gap-3">
                {otherDispositifs.map(({ disp, distanceKm }) =>
                  renderDispositifCard(disp, distanceKm, false),
                )}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          {otherDispositifs.map(({ disp }) => renderDispositifCard(disp, null, false))}
        </ul>
      )}
    </div>
  );
}
